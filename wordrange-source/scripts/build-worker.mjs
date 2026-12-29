import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';
const dir=process.cwd();const source=path.join(dir,'dist');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mp3':'audio/mpeg','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.txt':'text/plain; charset=utf-8'};
const assets={};function walk(folder){for(let name of fs.readdirSync(folder)){if(name==='server'||name==='.openai')continue;let p=path.join(folder,name),stat=fs.statSync(p);if(stat.isDirectory())walk(p);else{let rel='/'+path.relative(source,p).replaceAll(path.sep,'/');assets[rel]=[mime[path.extname(name)]||'application/octet-stream',fs.readFileSync(p).toString('base64')]}}}walk(source);
const words=fs.readFileSync(path.join(source,'words.js'),'utf8').replace('export const WORDS','const WORDS');
const packs=fs.readFileSync('dist/packs.js','utf8').replaceAll('export ','');
const api=fs.readFileSync('worker/api.js','utf8');
const layout=fs.readFileSync('dist/arena-layout.js','utf8').replaceAll('export ','');
const live=fs.readFileSync('worker/live.js','utf8');
const code=words+'\n'+packs+'\n'+layout+'\n'+api+'\n'+live+'\nconst ASSETS='+JSON.stringify(assets)+';\n'+`
export default {async fetch(request,env){
 const url=new URL(request.url);if(url.pathname.startsWith('/api/'))return handleApi(request,env);
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const name=url.pathname==='/'?'/index.html':url.pathname;const entry=ASSETS[name];
 if(!entry)return new Response('Not found',{status:404});
 const bytes=Uint8Array.from(atob(entry[1]),c=>c.charCodeAt(0));
 const headers={'content-type':entry[0],'content-length':String(bytes.length),'cache-control':(/\.(html|js|css)$/.test(name))?'no-cache':'public,max-age=3600','x-content-type-options':'nosniff','accept-ranges':'bytes'};
 const range=request.headers.get('range');if(range&&entry[0].startsWith('audio/')){let m=/^bytes=(\\d+)-(\\d*)$/.exec(range);if(m){let start=Number(m[1]),end=m[2]?Math.min(Number(m[2]),bytes.length-1):bytes.length-1;if(start<0||start>end||start>=bytes.length)return new Response(null,{status:416,headers:{'content-range':'bytes */'+bytes.length}});headers['content-range']='bytes '+start+'-'+end+'/'+bytes.length;headers['content-length']=String(end-start+1);return new Response(request.method==='HEAD'?null:bytes.slice(start,end+1),{status:206,headers})}}
 return new Response(request.method==='HEAD'?null:bytes,{headers});
}};
`;
fs.mkdirSync('dist/server',{recursive:true});fs.writeFileSync('dist/server/index.js',code);fs.mkdirSync('dist/.openai',{recursive:true});fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Worker assets:',Object.keys(assets).length,'bundle:',Buffer.byteLength(code),'gzip:',zlib.gzipSync(code).length);

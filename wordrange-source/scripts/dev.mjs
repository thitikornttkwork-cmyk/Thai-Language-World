import {createServer} from 'node:http';
import worker from '../dist/server/index.js';
import {localDb} from './local-db.mjs';
const DB=localDb(), port=Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:(process.env.PORT||4173));
createServer(async (req,res)=>{try{let buf=[];for await(const chunk of req)buf.push(chunk);let answer=await worker.fetch(new Request('http://localhost:'+port+req.url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(buf)})}),{DB});res.writeHead(answer.status,Object.fromEntries(answer.headers));res.end(Buffer.from(await answer.arrayBuffer()));}catch(e){res.writeHead(500);res.end(String(e))}}).listen(port,'0.0.0.0',()=>console.log('WordRange preview on port '+port));

import * as T from './vendor/three.module.min.js';
// Authored procedural scanned-material approximation. All pixels are generated at runtime,
// with independent colour, height and roughness channels. No game assets are copied.
const cache=new Map(),clamp=(v,a=0,b=255)=>Math.max(a,Math.min(b,v));
function hash(x,y){let h=Math.imul(x+971,374761393)^Math.imul(y+101,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function noise(x,y,scale){let a=x/scale,b=y/scale,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
function canvas(size){let c=document.createElement('canvas');c.width=c.height=size;return c}
function tex(c,color=false){let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function applySurface(m,kind='metal',original=m.color.getHex()){
 const key=kind+':'+original;if(!cache.has(key)){
  const size=256,base=new T.Color(original),rgb=[Math.round((base.r<=.0031308?base.r*12.92:1.055*Math.pow(base.r,1/2.4)-.055)*255),Math.round((base.g<=.0031308?base.g*12.92:1.055*Math.pow(base.g,1/2.4)-.055)*255),Math.round((base.b<=.0031308?base.b*12.92:1.055*Math.pow(base.b,1/2.4)-.055)*255)];
  const c=canvas(size),h=canvas(size),r=canvas(size),normal=canvas(size),g=c.getContext('2d'),hg=h.getContext('2d'),rg=r.getContext('2d'),a=g.createImageData(size,size),b=hg.createImageData(size,size),d=rg.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let n=hash(x,y)-.5,large=noise(x,y,53)-.5,mid=noise(x,y,13)-.5,fine=noise(x,y,3)-.5,v=1,relative=[1,1,1],height=128,rough=160;
   if(kind==='camo'){
    const cam=noise(x+noise(x,y,19)*30,y+noise(y,x,19)*25,25)*.74+noise(x,y,9)*.26;
    relative=cam<.30?[.63,.71,.65]:cam<.46?[.86,.92,.83]:cam<.64?[1.18,1.13,1.01]:[1.42,1.33,1.09];
    let weave=(x%3===0?-.12:.05)+(y%3===0?-.10:.035);v=1+large*.18+mid*.07+weave+n*.08;height=129+weave*165+n*14+mid*25;rough=216+n*25;
   }else if(kind==='cloth'){let weave=(x%4===0?-.16:.05)+(y%3===0?-.10:.045);v=1+large*.23+weave+n*.17;height=128+weave*210+mid*27;rough=223+n*18}
   else if(kind==='metal'){let brush=(hash(1,y)-.5)*.24,scuff=Math.pow(Math.max(0,noise(x,y,21)-.5)*2,3)*.65;v=1+large*.42+mid*.22+brush+n*.13+scuff;height=128+brush*85+n*10+scuff*52;rough=86+mid*45+scuff*80+n*23}
   else if(kind==='wood'){let grain=Math.sin(x*.23+noise(x,y,48)*5)*.09+Math.sin(x*.83+noise(x,y,15)*3)*.045;v=1+grain+large*.4+mid*.18+n*.07;height=128+grain*240+mid*19;rough=185+grain*65}
   else {let pin=n>.49?.76:1;v=(1+large*.30+mid*.20+fine*.12+n*.095)*pin;height=130+mid*46+fine*57+n*31;rough=220+mid*25+fine*18}
   let k=(y*size+x)*4;a.data.set([clamp(rgb[0]*v*relative[0]),clamp(rgb[1]*v*relative[1]),clamp(rgb[2]*v*relative[2]),255],k);height=clamp(height);rough=clamp(rough);b.data.set([height,height,height,255],k);d.data.set([rough,rough,rough,255],k)
  }
  g.putImageData(a,0,0);hg.putImageData(b,0,0);rg.putImageData(d,0,0);
  // Tangent-space normal map from the independently authored surface height.
  const ng=normal.getContext('2d'),nd=ng.createImageData(size,size);
  const elevation=(x,y)=>b.data[(((y+size)%size)*size+(x+size)%size)*4]/255;
  const normalStrength=kind==='metal'?1.1:kind==='wood'?1.9:kind==='concrete'?1.45:1.38;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){let dx=(elevation(x-1,y)-elevation(x+1,y))*normalStrength,dy=(elevation(x,y+1)-elevation(x,y-1))*normalStrength,inv=1/Math.hypot(dx,dy,1),k=(y*size+x)*4;nd.data.set([127.5+dx*inv*127.5,127.5+dy*inv*127.5,127.5+inv*127.5,255],k)}ng.putImageData(nd,0,0);
  if(kind==='metal'){g.lineWidth=.65;for(let i=0;i<32;i++){let x=hash(i,52)*size,y=hash(i,93)*size;g.strokeStyle=i%3===0?'rgba(242,239,221,.28)':'rgba(5,12,15,.19)';g.beginPath();g.moveTo(x,y);g.lineTo(x+11+hash(i,77)*38,y+hash(i,15)*3);g.stroke()}}
  // Sample a tiny palette for the CPU/mobile fallback rather than uploading a full texture per triangle.
  const palette=[];for(let y=0;y<16;y++)for(let x=0;x<16;x++){let k=((y*16+8)*size+x*16+8)*4;palette.push([a.data[k],a.data[k+1],a.data[k+2]])}
  cache.set(key,{map:tex(c,true),height:tex(h),rough:tex(r),normal:tex(normal),palette})
 }
 let maps=cache.get(key);m.userData.baseColor=new T.Color(original).getHexString();m.userData.surfacePalette=maps.palette;m.userData.surfaceKind=kind;m.color.set(0xffffff);m.map=maps.map;m.normalMap=maps.normal;m.normalScale.setScalar(kind==='metal'?.62:kind==='wood'?.82:.68);m.bumpMap=null;m.roughnessMap=maps.rough;m.needsUpdate=true;return m
}
export function glowTexture(){let c=canvas(96),g=c.getContext('2d'),r=g.createRadialGradient(48,48,0,48,48,46);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.93)');r.addColorStop(.42,'rgba(255,255,255,.43)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,96,96);return tex(c,true)}
export function dustTexture(){let c=canvas(128),g=c.getContext('2d');for(let i=0;i<15;i++){let x=64+(hash(i,7)-.5)*70,y=64+(hash(i,19)-.5)*70,r=20+hash(i,32)*25,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.22)');q.addColorStop(.6,'rgba(255,255,255,.10)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}return tex(c,true)}

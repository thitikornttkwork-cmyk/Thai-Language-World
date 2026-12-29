// Perspective software renderer: keeps the same scene, camera, collision tests and gameplay
// when WebGL is unavailable. Texture plates use canvas affine projection.
import * as T from './vendor/three.module.min.js';
export class SoftwareRenderer {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas unavailable');this.capabilities={getMaxAnisotropy:()=>1};this.shadowMap={};this.pr=1;this.width=1;this.height=1;this.software=true;this.tmpM=new T.Matrix4();this.tmpV=new T.Vector3();this.maxFps=30;this.lastDraw=0}
 getContext(){return this.ctx}
 setClearColor(){}
 setPixelRatio(r){this.pr=Math.min(1.15,r)}
 setSize(w,h){this.width=w;this.height=h;this.canvas.width=Math.max(1,Math.floor(w*this.pr));this.canvas.height=Math.max(1,Math.floor(h*this.pr))}
 render(scene,cam){
  const now=performance.now();if(now-this.lastDraw<1000/this.maxFps)return;this.lastDraw=now;
  scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);let ctx=this.ctx,W=this.width,H=this.height,f=H/2/Math.tan(cam.fov*Math.PI/360),cx=W/2,cy=H/2,near=.10;
  ctx.setTransform(this.pr,0,0,this.pr,0,0);let bg=ctx.createLinearGradient(0,0,0,H);if(this.backgroundColors){bg.addColorStop(0,this.backgroundColors[0]);bg.addColorStop(.6,this.backgroundColors[1]);bg.addColorStop(1,this.backgroundColors[2])}else{bg.addColorStop(0,'#78a9b7');bg.addColorStop(.47,'#e2d5b0');bg.addColorStop(.53,'#a5a58d');bg.addColorStop(1,'#86866e')}ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);if(this.backgroundImage){let img=this.backgroundImage,scale=Math.max(W/img.width,H/img.height),iw=img.width*scale,ih=img.height*scale;ctx.drawImage(img,(W-iw)/2,(H-ih)/2,iw,ih)}
  let faces=[],viewmodel=false,v=new T.Vector3(),matrix=this.tmpM,view=cam.matrixWorldInverse;
  const project=p=>[cx+p[0]*f/-p[2],cy-p[1]*f/-p[2]];
  function clipped(poly){
   let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ina=a[2]<-near,inb=b[2]<-near;if(ina)out.push(a);if(ina!==inb){let t=(-near-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,-near])}}return out
  }
  function polygon(poly,m,texture=null,skipCull=false){
   if(poly.every(p=>p[2]>=-near))return;
   if(poly.some(p=>p[2]>=-near)){if(texture)return;poly=clipped(poly)}if(poly.length<3)return;
   const ps=poly.map(project);if(ps.every(p=>p[0]<0)||ps.every(p=>p[0]>W)||ps.every(p=>p[1]<0)||ps.every(p=>p[1]>H))return;
   let a=ps[0],b=ps[1],c=ps[2],area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(!skipCull&&m.side!==T.DoubleSide&&area>=0)return;
   let z=poly.reduce((s,p)=>s+p[2],0)/poly.length,opacity=m.opacity??1;if(opacity<=0.01)return;
   let color=m.userData?.baseColor||m.color?.getHexString()||'879b86',r=parseInt(color.slice(0,2),16),g=parseInt(color.slice(2,4),16),b2=parseInt(color.slice(4,6),16);
   let a3=poly[0],b3=poly[1],c3=poly[2],ux=b3[0]-a3[0],uy=b3[1]-a3[1],uz=b3[2]-a3[2],vx=c3[0]-a3[0],vy=c3[1]-a3[1],vz=c3[2]-a3[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,nl=Math.hypot(nx,ny,nz)||1;
   let light=m.isMeshBasicMaterial?1:(.65+.40*Math.max(-.4,(nx*-.46+ny*.81+nz*.26)/nl));if(m.emissiveIntensity>1&&m.emissive?.getHex()>0)light=1.13;
   let fog=Math.min(.72,Math.max(0,(-z-19)/110)),mix=(x,c)=>Math.round(Math.min(255,x*light)*(1-fog)+c*fog);let fill='rgb('+mix(r,178)+','+mix(g,196)+','+mix(b2,178)+')';
   faces.push({ps,z,fill,texture,opacity,viewmodel})
  }
  scene.traverseVisible(o=>{
   if(!(o.isMesh||o.isLine)||o.isInstancedMesh||o.material?.isShaderMaterial||o.material?.opacity===0||!o.geometry?.attributes?.position)return;
   viewmodel=false;for(let p=o;p;p=p.parent){if(p.userData?.viewmodel){viewmodel=true;break}}let m=o.material;if(Array.isArray(m))m=m[0];matrix.multiplyMatrices(view,o.matrixWorld);let geom=o.geometry,attr=geom.attributes.position,ind=geom.index;
   // Fast projected bounding sphere rejection.
   if(!geom.boundingSphere)geom.computeBoundingSphere();let bs=geom.boundingSphere;if(bs){v.copy(bs.center).applyMatrix4(matrix);let e=matrix.elements,s=bs.radius*Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]));if(v.z-s>-.1)return;let d=Math.max(.1,-v.z);if(v.z+s<-.1&&(Math.abs(v.x) > d*W/(2*f)+s*1.8||Math.abs(v.y)>d*H/(2*f)+s*1.8))return}
   let p=[];for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i).applyMatrix4(matrix);p.push([v.x,v.y,v.z])}
   if(o.isLine){if(p.length>=2&&p.every(a=>a[2]<-near)){let a=project(p[0]),b=project(p[1]);faces.push({z:(p[0][2]+p[1][2])/2,line:[a,b],fill:'#'+m.color.getHexString(),opacity:m.opacity??1})}return}
   if(geom.type==='PlaneGeometry'&&m.map?.image&&geom.parameters.width<15&&p.length===4){
     if(!m.transparent)polygon([p[0],p[2],p[3],p[1]],m,null,true);
     if(p.every(a=>a[2]<-near)){const ps=[project(p[0]),project(p[1]),project(p[2]),project(p[3])];if(!ps.every(a=>a[0]<0)&&!ps.every(a=>a[0]>W)&&!ps.every(a=>a[1]<0)&&!ps.every(a=>a[1]>H))faces.push({z:p.reduce((s,a)=>s+a[2],0)/4+.002,ps,texture:m.map.image,opacity:m.opacity??1,viewmodel})}return
   }
   if(geom.type==='BoxGeometry'&&attr.count===24){for(let i=0;i<24;i+=4)polygon([p[i],p[i+2],p[i+3],p[i+1]],m);return}
   if(geom.type==='PlaneGeometry'&&p.length===4){polygon([p[0],p[2],p[3],p[1]],m,null,true);return}
   if(ind){for(let i=0;i<ind.count;i+=3)polygon([p[ind.getX(i)],p[ind.getX(i+1)],p[ind.getX(i+2)]],m)}
   else for(let i=0;i<p.length;i+=3)polygon([p[i],p[i+1],p[i+2]],m)
  });
  faces.sort((a,b)=>Number(!!a.viewmodel)-Number(!!b.viewmodel)||a.z-b.z);
  for(let q of faces){ctx.globalAlpha=q.opacity;if(q.line){ctx.strokeStyle=q.fill;ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(...q.line[0]);ctx.lineTo(...q.line[1]);ctx.stroke();continue}
   if(q.texture){let [a,b,c,d]=q.ps,img=q.texture;ctx.save();ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...d);ctx.lineTo(...c);ctx.closePath();ctx.clip();ctx.transform((b[0]-a[0])/img.width,(b[1]-a[1])/img.width,(c[0]-a[0])/img.height,(c[1]-a[1])/img.height,a[0],a[1]);ctx.drawImage(img,0,0);ctx.restore();continue}
   ctx.fillStyle=q.fill;ctx.beginPath();ctx.moveTo(...q.ps[0]);for(let i=1;i<q.ps.length;i++)ctx.lineTo(...q.ps[i]);ctx.closePath();ctx.fill();if(q.opacity===1){ctx.strokeStyle=q.fill;ctx.lineWidth=.3;ctx.stroke()}
  }ctx.globalAlpha=1;
 }
}

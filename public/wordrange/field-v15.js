import * as T from './vendor/three.module.min.js';
// Tiled concrete surface: individual UV islands remain readable in both renderers.
// The panel positions are decorative and don't modify the shared arena collision data.
export function tiledFloor(parent,material,x,z,w,d,y,cols,rows){
 const pos=[],uv=[],idx=[],normal=[];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  let x0=x-w*.5+i*w/cols,x1=x-w*.5+(i+1)*w/cols,z0=z-d*.5+j*d/rows,z1=z-d*.5+(j+1)*d/rows,n=pos.length/3;
  pos.push(x0,y,z0,x0,y,z1,x1,y,z0,x1,y,z1);
  const flip=(i+j)%2;uv.push(...(flip?[1,1,1,0,0,1,0,0]:[0,0,0,1,1,0,1,1]));
  for(let k=0;k<4;k++)normal.push(0,1,0);
  idx.push(n,n+1,n+2,n+2,n+1,n+3);
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setIndex(idx);
 let m=new T.Mesh(g,material);m.userData.fieldTiles=true;m.receiveShadow=true;parent.add(m);return m
}
export function contactTexture(){
 const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),r=g.createRadialGradient(48,48,5,48,48,47);
 r.addColorStop(0,'rgba(12,20,23,.98)');r.addColorStop(.4,'rgba(12,20,23,.65)');r.addColorStop(1,'rgba(12,20,23,0)');g.fillStyle=r;g.fillRect(0,0,96,96);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx
}

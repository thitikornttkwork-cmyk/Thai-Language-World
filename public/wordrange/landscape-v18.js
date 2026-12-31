// Original high-detail evergreen silhouette cards, generated offline in-browser.
// All scenery is outside the playable rectangle; no collider or learning changes.
import * as T from './vendor/three.module.min.js';
export function createLandscape(scene,mobile=false){
 let seed=718926;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const cvs=document.createElement('canvas');cvs.width=512;cvs.height=768;const ctx=cvs.getContext('2d');
 const branch=(x,y,dx,dy,width,col)=>{ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke()};
 branch(256,740,0,-715,12,'#63574a');
 for(let row=0;row<31;row++){
  const y=75+row*20.4,wide=8+row*7.2;
  for(let side of [-1,1]){
   let x=256+(rand()-.5)*12,dx=side*wide*(.68+rand()*.34),dy=19+rand()*19;
   branch(x,y,dx,dy,3.2,'#4b5040');
   for(let i=0;i<27;i++){
    const t=i/27,bx=x+dx*t,by=y+dy*t,ln=(25+rand()*25)*(1-t*.58);
    branch(bx,by,side*ln*(.35+rand()*.5),-ln*(.4+rand()*.5),1.5+rand()*2.4,['#263f36','#355243','#3d604b','#4b6b50','#678568'][Math.floor(rand()*5)]);
    for(let j=0;j<5;j++){let ang=rand()*6.283,rad=rand()*ln*.7;branch(bx+Math.cos(ang)*rad,by+Math.sin(ang)*rad,side*(3+rand()*7),-3-rand()*8,1+rand()*1.4,['#42634a','#6b8a68','#304a3a'][Math.floor(rand()*3)])}
   }
  }
 }
 const map=new T.CanvasTexture(cvs);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map,alphaTest:.40,side:T.DoubleSide,roughness:.95,color:0xd6e5d1,metalness:0});
 const group=new T.Group();group.name='Alpine forest • original detailed scenery';scene.add(group);
 const positions=[];for(let side of [-1,1])for(let i=0;i<(mobile?30:47);i++){let x=side*(15+rand()*33),z=-66+rand()*87;positions.push([x,z,3.8+rand()*7.4])}
 for(let i=0;i<(mobile?20:32);i++)positions.push([-36+rand()*72,-36-rand()*38,4+rand()*8]);
 const instances=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,positions.length*3),dummy=new T.Object3D();
 let k=0;for(const [x,z,h] of positions){const rot=rand()*Math.PI;for(let j=0;j<3;j++){dummy.position.set(x,h*.5,z);dummy.rotation.set(0,rot+j*Math.PI/3,0);dummy.scale.set(h*.64,h,1);dummy.updateMatrix();instances.setMatrixAt(k,dummy.matrix);let c=new T.Color().setRGB(.78+rand()*.22,.79+rand()*.21,.73+rand()*.24);instances.setColorAt(k++,c)}}
 group.add(instances);instances.computeBoundingSphere();
 // Smaller fern-like ground foliage: triangles with per-instance color, all on exterior.
 let vs=[];for(let i=0;i<7;i++){const a=i*2.39996,h=.16+rand()*.19,dx=Math.cos(a),dz=Math.sin(a);vs.push(0,0,0,dx*.15-.035*dz,h*.57,dz*.15+.035*dx,dx*.26,h,dz*.26,0,0,0,dx*.26,h,dz*.26,dx*.15+.035*dz,h*.55,dz*.15-.035*dx)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.computeVertexNormals();const count=mobile?280:520;
 const shrubs=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0xb6c4a6,roughness:1,side:T.DoubleSide}),count);
 for(let i=0;i<count;i++){let sign=rand()<.5?-1:1,x=sign*(14.55+rand()*22),z=-37+rand()*51;dummy.position.set(x,.03,z);dummy.rotation.set(0,rand()*6.28,0);dummy.scale.setScalar(.4+rand()*1.3);dummy.updateMatrix();shrubs.setMatrixAt(i,dummy.matrix);shrubs.setColorAt(i,new T.Color(['#56754e','#779269','#a5a682','#536a55'][i%4]))}group.add(shrubs);shrubs.computeBoundingSphere();
 return group;
}

// Continuous mountain terrain rather than single geometric peaks.
// Smoothed normals, multi-scale ridges and elevation/slope tint are baked in.
export function createMountainRange(group,mobile=false){
 const nx=mobile?100:155,nz=mobile?23:34;
 const waves=(x,z)=>Math.sin(x*.122+z*.19)*.47+Math.cos(x*.189-z*.23)*.26+Math.sin(x*.43+z*.37)*.16+Math.cos(x*.87-z*.58)*.08+Math.sin(x*1.53+z*.72)*.03;
 const c0=new T.Color('#526e6f'),c1=new T.Color('#819295'),snow=new T.Color('#d5e0df');
 for(let layer=0;layer<3;layer++){
  const vs=[],cs=[],indices=[],h0=layer===0?37:layer===1?29:22,center=-121+layer*22;
  const getH=(x,z)=>{const ridge=Math.exp(-Math.pow((z-center)/15,2)),range=.57+.30*waves(x,layer*9)+.14*Math.abs(Math.sin(x*.071+layer));return Math.max(-.3,5+ridge*h0*range+(waves(x,z)*3.2+Math.abs(Math.sin(x*.48+z*.29))*1.5)*ridge)};
  for(let iz=0;iz<=nz;iz++)for(let ix=0;ix<=nx;ix++){let x=-120+ix/nx*240,z=center-23+iz/nz*47,y=getH(x,z),sl=Math.abs(getH(x+.6,z)-y)+Math.abs(getH(x,z+.6)-y);
   vs.push(x,y,z);let c=c0.clone().lerp(c1,Math.max(0,Math.min(1,(y+h0*.12)/h0+.1*waves(x,z))));let frost=Math.max(0,Math.min(1,(y-h0*.64)/5))*(1-Math.min(.75,sl*.24));c.lerp(snow,frost);c.lerp(new T.Color('#b1c9ca'),(2-layer)*.13);cs.push(c.r,c.g,c.b);
   if(ix<nx&&iz<nz){let a=iz*(nx+1)+ix,b=a+1,d=a+nx+1,e=d+1;indices.push(a,d,b,b,d,e)}
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vs,3));geometry.setAttribute('color',new T.Float32BufferAttribute(cs,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  group.add(new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,metalness:0})));
 }
}

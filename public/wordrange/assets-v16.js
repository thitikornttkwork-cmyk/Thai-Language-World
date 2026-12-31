import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {clone as skeletonClone} from './vendor/SkeletonUtils.js';
import {swordPose,solveArm,gripFromHand} from './poses-v17.js';
const path='./assets/v16/', models=new Map(), surfaces=new Map();
const kinds=['olive','slate','webbing','glove','polymer','steel','black','bronze','skin'];
const modelNames=['atlas','atlas-lod','lyra','lyra-lod','carbine','precision','compact','blade-v17'];
const matKey={UniformOlive:'olive',UniformSlate:'slate',Webbing:'webbing',Glove:'glove',Polymer:'polymer',Steel:'steel',BlackSteel:'black',Bronze:'bronze',Skin:'skin',Blade:'steel'};
const gltf=new GLTFLoader(), tl=new T.TextureLoader();
function url(name){return new URL(path+name,import.meta.url).href}
async function loadSurface(k){
 const [map,normal,orm]=await Promise.all(['-base.jpg','-normal.jpg','-orm.png'].map(x=>tl.loadAsync(url(k+x))));
 for(const t of [map,normal,orm]){t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true}
 map.colorSpace=T.SRGBColorSpace;const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(map.image,0,0,16,16);const data=x.getImageData(0,0,16,16).data,palette=[],sum=[0,0,0];
 for(let i=0;i<data.length;i+=4){const a=[data[i],data[i+1],data[i+2]];palette.push(a);a.forEach((n,j)=>sum[j]+=n)}
 const base=sum.map(n=>Math.round(n/256).toString(16).padStart(2,'0')).join('');
 surfaces.set(k,{map,normal,orm,palette,base})
}
function assign(m,k){const t=surfaces.get(k);if(!t)return;m.map=t.map;m.normalMap=t.normal;m.normalScale.set(k==='olive'||k==='slate'||k==='webbing'||k==='glove'?.65:.32,k==='olive'||k==='slate'||k==='webbing'||k==='glove'?.65:.32);m.aoMap=t.orm;m.aoMapIntensity=.8;m.roughnessMap=t.orm;m.metalnessMap=t.orm;m.color.setHex(0xffffff);m.roughness=1;m.metalness=1;m.userData.baseColor=t.base;m.userData.surfacePalette=t.palette;m.userData.surfaceKind=k==='olive'||k==='slate'?'camo':'asset';m.userData.gltfUV=true;m.needsUpdate=true}
async function loadModel(name){const r=await fetch(url(name+'.glb.gz'));if(!r.ok)throw Error('Missing model '+name);const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();const g=await gltf.parseAsync(b,url(''));g.scene.traverse(o=>{if(o.isMesh){const m=o.material,k=matKey[m.name];if(k)assign(m,k);if(m.name==='BladeCore'){m.color.setHex(0xd4dde0);m.roughness=.30;m.metalness=.80;m.userData.baseColor='84979d'}if(m.name==='BladeEdge'){m.userData.baseColor='cad7dd';m.envMapIntensity=1.2}o.castShadow=true;o.receiveShadow=true;o.frustumCulled=!o.isSkinnedMesh}});models.set(name,g.scene)}
export async function prepareAssets({software=false}={}){
 await Promise.all(kinds.map(loadSurface));await Promise.all(modelNames.map(loadModel));
}
export function createViewRig(weapon=0,female=false){
 const root=models.get(modelNames[4+weapon]).clone(true);
 if(female)root.traverse(o=>{if(o.isMesh&&o.material.name==='UniformOlive'){o.material=o.material.clone();assign(o.material,'slate')}});
 return {root,muzzle:root.getObjectByName('Muzzle'),magazine:root.getObjectByName('Magazine'),support:root.getObjectByName('Support'),blade:root.getObjectByName('BladeRig'),rightForearm:root.getObjectByName('RightForearm'),leftForearm:root.getObjectByName('LeftForearm'),rightWrist:root.getObjectByName('RightWrist'),leftWrist:root.getObjectByName('LeftWrist')};
}
const axisX=new T.Vector3(1,0,0),axisZ=new T.Vector3(0,0,1),tmpQ=new T.Quaternion();
export function createAegis(parent,{female=false,team=null,software=false,preview=false}={}){
 const root=new T.Group();parent.add(root);const name=female?'lyra':'atlas',high=software&&!preview?null:skeletonClone(models.get(name)),low=skeletonClone(models.get(name+'-lod'));if(high)root.add(high);root.add(low);
 const skeletons=[high,low].filter(Boolean).map(model=>{let bones={};model.traverse(o=>{if(o.isBone)bones[o.name]={node:o,rest:o.quaternion.clone()}});root.updateWorldMatrix(true,true);let q=root.getWorldQuaternion(new T.Quaternion()).invert();const restHands={};for(const side of ['L','R'])restHands[side]=q.clone().multiply(bones['hand_'+side].node.getWorldQuaternion(new T.Quaternion()));return {model,bones,restHands}});
 const guns=modelNames.slice(4).map((n,i)=>{const source=models.get(n).getObjectByName(i===3?'BladeProp':'Rifle');const prop=source.clone(true);prop.scale.setScalar(i===3?.66:.54);prop.position.set(.020,1.275,-.36);prop.visible=i===0;root.add(prop);return prop});
 const badge=new T.Mesh(new T.PlaneGeometry(.11,.04),new T.MeshStandardMaterial({color:team===0?0x249bda:team===1?0xd45739:0xa8995d,roughness:.9,side:T.DoubleSide}));badge.position.set(0,1.31,-.223);root.add(badge);
 let lod=software;function setDistance(d){lod=software&&!preview||d>12;if(high)high.visible=!lod;low.visible=lod}
 setDistance(0);
 function pose({move=0,phase=0,weapon=0,guard=false,parry=0,slash=0,variant=0,flash=0,reload=0,clock=0}={}){
  const blade=weapon===3,sw=blade?swordPose({slash,parry:parry||(+guard*.75),variant,phase,move,clock}):null;
  const prop=guns[weapon];guns.forEach((g,i)=>g.visible=i===weapon);
  const rq=root.getWorldQuaternion(new T.Quaternion());
  const vec=(x,y,z)=>new T.Vector3(x,y,z),world=v=>root.localToWorld(v),bob=Math.abs(Math.sin(phase))*move*.018;
  if(blade){prop.position.set(.145,1.20+bob,-.34);prop.position.addScaledVector(sw.offset,.58);prop.quaternion.copy(sw.quaternion)}
  else{prop.position.set(.02,1.275+bob-reload*.08,-.36+reload*.04);prop.rotation.set(flash*.045+reload*.24,0,-reload*.20);const m=prop.getObjectByName('Magazine');if(m)m.position.set(0,-reload*.34,reload*.10)}
  for(const {model,bones,restHands} of skeletons){if(!model.visible)continue;
   for(const b of Object.values(bones))b.node.quaternion.copy(b.rest);
   const rotate=(name,a,axis=axisX)=>{const b=bones[name];if(b)b.node.quaternion.copy(b.rest).multiply(tmpQ.setFromAxisAngle(axis,a))};
   const stride=Math.sin(phase)*Math.min(1,move)*.45;
   rotate('thigh_L',stride);rotate('thigh_R',-stride);rotate('shin_L',Math.max(0,-stride)*.86);rotate('shin_R',Math.max(0,stride)*.86);rotate('foot_L',-stride*.28);rotate('foot_R',stride*.28);rotate('spine',Math.sin(phase*2)*move*.025+(blade?sw.offset.x*.14:0),axisZ);rotate('head',Math.sin(phase)*move*.025,axisZ);
   root.updateWorldMatrix(true,true);
   const rightDir=prop.quaternion, leftDir=blade?new T.Quaternion().setFromEuler(new T.Euler(-.22,.08,-.18)):prop.quaternion;
   const rightPalm=blade?prop.position.clone():prop.localToWorld(vec(.044,-.19,.016));
   const leftPalm=blade?world(vec(-.17,1.17+bob+Math.abs(sw.offset.x)*.07,-.27)):prop.localToWorld(vec(-.105,-.12,weapon===2?-.65:-.69));
   const RQ=rq.clone().multiply(rightDir).multiply(restHands.R),LQ=rq.clone().multiply(leftDir).multiply(restHands.L);
   const rp=blade?world(rightPalm):rightPalm;
   const wrist=(p,q)=>p.clone().sub(vec(0,.075,0).applyQuaternion(q));
   const rHand=solveArm(bones,'R',wrist(rp,RQ),RQ,world(vec(.40,1.03,.03)));
   solveArm(bones,'L',wrist(leftPalm,LQ),LQ,world(vec(-.42,1.01,.02)));
   if(blade&&rHand){const grip=gripFromHand(rHand,root,restHands.R);prop.position.copy(grip.position);prop.quaternion.copy(grip.quaternion)}
  }
 }

 return {root,pose,setDistance}
}
export function hdrEnvironment(renderer){
 const w=256,h=128,data=new Uint16Array(w*h*4),sun=new T.Vector3(-.46,.72,.36).normalize();
 for(let y=0;y<h;y++){const theta=(y+.5)/h*Math.PI;const up=Math.cos(theta),r=Math.sin(theta);for(let x=0;x<w;x++){const phi=(x+.5)/w*Math.PI*2,dir=new T.Vector3(-r*Math.cos(phi),up,r*Math.sin(phi)),dot=dir.dot(sun),disc=Math.exp((dot-1)*105)*10,sky=Math.max(0,up),horizon=Math.pow(1-Math.abs(up),4)*.42;const rgb=up>0?[.28+sky*.35+horizon+disc,.38+sky*.36+horizon+disc*.80,.53+sky*.43+horizon+disc*.58]:[.14+horizon,.13+horizon,.10+horizon];const i=(y*w+x)*4;for(let j=0;j<3;j++)data[i+j]=T.DataUtils.toHalfFloat(rgb[j]);data[i+3]=T.DataUtils.toHalfFloat(1)}}
 const e=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);e.mapping=T.EquirectangularReflectionMapping;e.needsUpdate=true;const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromEquirectangular(e);e.dispose();pmrem.dispose();return env.texture
}

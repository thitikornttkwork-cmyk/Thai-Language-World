import * as T from './vendor/three.module.min.js';
import {sculpt,bevel,createVanguard,mergeRigid} from './models-v7.js?v=7.1';
// Original "Aegis" operators. Continuous tailored sleeves and trousers deform along
// explicit shoulder/elbow/hand and hip/knee/foot points in both renderers.
const V=(x,y,z)=>new T.Vector3(x,y,z);
const mat=(color,roughness=.62,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
const mesh=(p,g,m,x=0,y=0,z=0)=>{let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
function ell(p,m,x,y,z,rx,ry,rz,steps=16){let o=mesh(p,new T.SphereGeometry(1,steps,10),m,x,y,z);o.scale.set(rx,ry,rz);return o}
function group(p,x=0,y=0,z=0){let o=new T.Group();o.position.set(x,y,z);p.add(o);return o}
function shell(p,m,rings,steps=20){return mesh(p,sculpt(rings,steps),m)}
function ribbon(p,m,points,width){let a=[];for(let i=0;i<points.length;i++){const [x,y,z]=points[i];a.push(x-width/2,y,z,x+width/2,y,z)}let idx=[];for(let i=0;i<points.length-1;i++)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,m)}
function limb(p,m,radii,steps=12){
 const n=radii.length,geo=new T.BufferGeometry(),arr=new Float32Array(n*steps*3),indices=[];for(let i=0;i<n-1;i++)for(let j=0;j<steps;j++){let a=i*steps+j,b=i*steps+(j+1)%steps,c=a+steps,d=b+steps;indices.push(a,b,c,b,d,c)}geo.setIndex(indices);const attr=new T.BufferAttribute(arr,3);attr.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',attr);const o=mesh(p,geo,m);o.frustumCulled=false;
 return {mesh:o,update(A,B,C){const centers=[];for(let i=0;i<n;i++){let t=i/(n-1);let q=t<.5?A.clone().lerp(B,t*2):B.clone().lerp(C,(t-.5)*2);if(i===Math.floor(n/2))q=A.clone().lerp(B,.88).lerp(B.clone().lerp(C,.12),.5);centers.push(q)}for(let i=0;i<n;i++){let tang=centers[Math.min(n-1,i+1)].clone().sub(centers[Math.max(0,i-1)]).normalize(),u=V(1,0,0);if(Math.abs(tang.dot(u))>.9)u=V(0,0,1);u.addScaledVector(tang,-u.dot(tang)).normalize();let v=new T.Vector3().crossVectors(tang,u);for(let j=0;j<steps;j++){let a=j/steps*Math.PI*2,r=radii[i],pt=centers[i].clone().addScaledVector(u,Math.cos(a)*r).addScaledVector(v,Math.sin(a)*r*.87),k=(i*steps+j)*3;arr[k]=pt.x;arr[k+1]=pt.y;arr[k+2]=pt.z}}attr.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()}}
}
export function createAegis(parent,{female=false,team=null,software=false}={}){
 const root=group(parent),w=female?.91:1.045,cloth=mat(female?0x263e58:0x263b46,.84),armor=mat(female?0x667e9a:0x536c78,.36,.46),carbon=mat(0x182631,.87),trim=mat(0xa9bec6,.36,.55),accent=mat(team===0?0x50caff:team===1?0xff795f:female?0x61e5d2:0xf5bf69,.36,.34),skin=mat(female?0xd5a185:0xc69b78,.77),hair=mat(female?0x32283f:0x303039,.75),visor=mat(0x172d3e,.20,.62),lit=new T.MeshBasicMaterial({color:accent.color}),both=accent.clone();both.side=T.DoubleSide;cloth.side=T.DoubleSide;
 const trunk=group(root);trunk.scale.x=w;
 shell(trunk,cloth,[[.74,.04,.055],[.79,.17,.113],[.85,.195,.135],[.93,.179,.119],[1.02,.154,.116],[1.12,.168,.135],[1.25,.218,.143],[1.39,.242,.129],[1.46,.20,.104],[1.50,.11,.078],[1.54,.066,.065]]);
 // Tapered cuirass, raised chest flutes, high collar and flowing panel seams.
 shell(trunk,armor,[[1.023,.157,.123],[1.09,.178,.14],[1.19,.205,.157],[1.31,.235,.161],[1.39,.233,.14],[1.44,.195,.115],[1.46,.11,.083]],24);
 for(let s of [-1,1]){
  let p=ell(trunk,armor,s*.109,1.30,-.131,.116,.123,.065);p.rotation.z=s*.20;
  ribbon(trunk,both,[[s*.05,1.405,-.157],[s*.126,1.37,-.173],[s*.179,1.32,-.159],[s*.155,1.27,-.171]],.024);
  for(let i=0;i<3;i++){let r=ell(trunk,carbon,s*.115,1.075+i*.046,-.135-i*.009,.072,.021,.018,12);r.rotation.z=-s*.14}
  let hip=ell(trunk,armor,s*.167,.833,-.03,.062,.104,.112);hip.rotation.z=s*.15;
 }
 shell(trunk,carbon,[[.886,.182,.132],[.901,.186,.137],[.933,.181,.13]],18);
 bevel(trunk,trim,0,.908,-.139,.081,.044,.02,.005);
 bevel(trunk,accent,0,1.285,-.198,.038,.090,.012,.004);
 let back=ell(trunk,armor,0,1.29,.128,.173,.20,.062);back.rotation.x=-.05;
 ribbon(trunk,both,[[-.12,1.405,.176],[0,1.367,.194],[.12,1.405,.176]],.023);
 shell(trunk,carbon,[[1.47,.103,.085],[1.515,.098,.084],[1.565,.077,.075]],18);
 // Stylized human jaw under a sculpted helmet and broad wrap-around visor.
 shell(trunk,skin,[[1.555,.014,.02,-.025],[1.58,.052,.065,-.018],[1.63,.088,.088,-.010],[1.69,.106,.101],[1.77,.108,.108],[1.84,.080,.091],[1.88,.008,.01]],24);
 shell(trunk,armor,[[1.69,.109,.105,.018],[1.74,.119,.115,.012],[1.80,.12,.116,.009],[1.85,.091,.092,.012],[1.895,.044,.047,.014],[1.906,.001,.001,.014]],24);
 let glass=ell(trunk,visor,0,1.735,-.080,.111,.046,.054,24);glass.rotation.x=-.09;
 let gleam=ell(trunk,lit,0,1.751,-.127,.092,.008,.009,20);gleam.rotation.x=-.05;
 for(const s of [-1,1]){
  ell(trunk,carbon,s*.107,1.723,.008,.029,.056,.041);
  ell(trunk,accent,s*.125,1.724,.006,.014,.026,.025);
  let jaw=ell(trunk,armor,s*.069,1.631,-.025,.044,.049,.058);jaw.rotation.z=s*.32;
 }
 ell(trunk,skin,0,1.681,-.105,.018,.027,.017);
 let mouth=ell(trunk,mat(0x83584d),0,1.621,-.077,.030,.006,.008,10);
 if(female){
  for(let i=0;i<5;i++){let q=ell(trunk,hair,-.070+i*.035,1.836,-.079,.027,.048,.044,12);q.rotation.z=-.44}
  let pony=ell(trunk,hair,.045,1.65,.155,.063,.15,.065);pony.rotation.z=-.25;
  ell(trunk,accent,.022,1.763,.14,.047,.027,.041)
 }else{let crest=ell(trunk,carbon,0,1.87,.009,.057,.045,.086);crest.rotation.x=.12}
 const arms=[],legs=[],limbParent=root;
 for(const s of [-1,1]){
  let arm=limb(limbParent,cloth,[.055,.077,.08,.065,.059,.063,.065,.051,.04]),pad=ell(limbParent,armor,0,0,0,.088,.105,.084),guard=ell(limbParent,armor,0,0,0,.058,.12,.053),hand=group(limbParent);
  ell(hand,carbon,0,0,0,.047,.067,.043);ell(hand,armor,0,-.002,.027,.035,.045,.014);
  for(let i=0;i<3;i++){let finger=ell(hand,carbon,-.024+i*.024,-.035,-.014,.012,.032,.014,8);finger.rotation.x=-.65}
  arms.push({s,arm,pad,guard,hand});
  let leg=limb(limbParent,cloth,[.079,.104,.109,.090,.069,.074,.080,.061,.045]),knee=ell(limbParent,armor,0,0,0,.070,.089,.05),shin=ell(limbParent,armor,0,0,0,.064,.125,.044),boot=group(limbParent);
  ell(boot,carbon,0,.06,-.040,.078,.070,.132);ell(boot,armor,0,.115,.006,.068,.095,.071);
  ell(boot,carbon,0,.012,-.042,.080,.021,.137);ell(boot,trim,0,.061,-.144,.059,.036,.024);
  legs.push({s,leg,knee,shin,boot})
 }
 const prop=group(root,.10,1.246,-.27),weapons=[];
 for(let i=0;i<3;i++){
  const g=group(prop),long=i===1,len=long?.66:i===2?.40:.51,b=mat(long?0x536876:i===2?0x3c5969:0x535c61,.38,.6);
  bevel(g,b,0,.055,-.10,.103,.105,.35,.012);bevel(g,carbon,0,.026,.13,.084,.092,.22,.014);
  bevel(g,armor,0,.071,-.27,.092,.077,long?.24:.17,.009);
  const barrel=mesh(g,new T.CylinderGeometry(.023,.024,len*.50,12),carbon,0,.067,-.31-len*.16);barrel.rotation.x=Math.PI/2;
  let optic=mesh(g,new T.CylinderGeometry(long?.049:.035,long?.049:.035,long?.23:.12,16),visor,0,.144,-.08);optic.rotation.x=Math.PI/2;
  ell(g,accent,0,.143,-.08-(long?.115:.06),.031,.031,.007);
  let grip=bevel(g,carbon,0,-.027,.01,.063,.13,.071,.006);grip.rotation.x=-.22;
  let mag=bevel(g,b,0,-.055,-.13,.078,.135,.092,.007);mag.rotation.x=.17;
  bevel(g,accent,0,.111,-.10,.086,.014,.24,.004);
  for(let j=0;j<4;j++)bevel(g,trim,0,.082,-.21-j*.034,.10,.014,.018,.003);
  if(!software)mergeRigid(g);weapons.push(g)
 }
 const flash=mesh(prop,new T.OctahedronGeometry(.095),new T.MeshBasicMaterial({color:0xffd891}),0,.067,-.60);flash.visible=false;
 const sword=createVanguard(root,{metal:trim,amber:accent,accent,rubber:carbon},.77);
 if(!software)mergeRigid(trunk);
 function pose({move=0,phase=0,weapon=0,guard=false,slash=0,flash:shot=0}={}){
  const bob=Math.abs(Math.sin(phase))*move*.025;trunk.position.y=bob;
  for(const a of legs){let angle=phase+(a.s>0?Math.PI:0),stride=Math.sin(angle)*move*.18,lift=Math.max(0,Math.cos(angle))*move*.10;
   const hip=V(a.s*.104*w,.82+bob,0),ankle=V(a.s*.118,.113+lift,stride),k=V(a.s*.121,.45+lift*.38,stride*.47-.085*move-.018);
   a.leg.update(hip,k,ankle);a.knee.position.copy(k);a.knee.position.z-=.049;a.shin.position.copy(k).lerp(ankle,.48);a.shin.position.z-=.049;a.shin.quaternion.setFromUnitVectors(V(0,1,0),k.clone().sub(ankle).normalize());a.boot.position.set(ankle.x,lift,ankle.z);a.boot.rotation.x=lift*.60;
  }
  prop.position.set(.105,1.23+bob,-.285);prop.rotation.x=shot>0?-.06:0;weapons.forEach((g,i)=>g.visible=i===weapon);prop.visible=weapon!==3;flash.visible=shot>0;
  sword.visible=weapon===3;const sw=Math.sin(Math.min(1,slash)*Math.PI);
  sword.position.set(guard?.11:.225-sw*.13,1.14+bob+(guard?.13:sw*.08),-.31-sw*.13);
  sword.rotation.set(guard?-.20:-.58+sw*.50,0,guard?1.19:-.51+sw*2.45);
  for(const a of arms){
   const shoulder=V(a.s*.235*w,1.424+bob,0),elbow=weapon===3?(a.s>0?V(.29,1.17+bob,-.11):V(-.285,1.17+bob,-.10)):V(a.s*(a.s>0?.245:.208),1.145+bob,a.s>0?-.055:-.23);
   const wrist=weapon===3?(a.s>0?sword.position.clone():guard?V(.02,1.28+bob,-.37):V(-.24,1.08+bob,-.18)):(a.s>0?V(.105,1.19+bob,-.277):V(.067,1.25+bob,-.50));
   a.arm.update(shoulder,elbow,wrist);a.pad.position.copy(shoulder).lerp(elbow,.18);a.pad.quaternion.setFromUnitVectors(V(0,1,0),shoulder.clone().sub(elbow).normalize());a.guard.position.copy(elbow).lerp(wrist,.48);a.guard.quaternion.setFromUnitVectors(V(0,1,0),elbow.clone().sub(wrist).normalize());a.hand.position.copy(wrist);a.hand.quaternion.setFromUnitVectors(V(0,-1,0),wrist.clone().sub(elbow).normalize());
  }
 }
 pose();return {root,pose};
}

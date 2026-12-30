import * as T from './vendor/three.module.min.js';
import {applySurface,glowTexture,dustTexture} from './materials-v10.js?v=15.1';
import {WORDS} from './words.js';
import {PACKS,packWords} from './packs.js';
import {makeLiveWorld} from './live-world.js?v=15.1';
import {ARENA,arenaSegmentOpen} from './arena-layout.js';
import {SoftwareRenderer} from './software.js?v=15.1';
import {createAegis} from './operator-v8.js?v=15.1';
import {createVanguard,sleeveBetween,bevel,mergeRigid,setModelDetail} from './models-v7.js?v=15';
import {tiledFloor,contactTexture} from './field-v15.js?v=15';
import {createGraphics,addBeams} from './render-v15.js?v=15';
const $=id=>document.getElementById(id), canvas=$('scene'), clamp=(v,min,max)=>Math.max(min,Math.min(max,v)), lerp=(a,b,t)=>a+(b-a)*t;
const rng=(()=>{let a=92371;return()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296}})();
const random=(a,b)=>a+(b-a)*rng(), shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const settings={mode:'listen',motion:'pop',level:'all',pack:'all',operator:'male',weapon:0,audio:true,speed:1,graphics:'auto'};
let liveSession=null,liveState=null,liveTimer=null,liveInFlight=false,livePending=[],liveGeneration=0,liveEventNo=0,liveSpawnNo=0,liveStatusNow='waiting',liveDeadline=0,liveToastTimer=null,liveResultWait=false,lastLiveUI=0;
let selectedPlay='practice',rankedRun=null,rankDeadline=0,rankBusy=false,rankComplete=false,rankExpired=false,boardScope='today',boardPoll=null,boardWasPlaying=false;
const MAG_CAP=[30,5,30,0],RELOAD_MS=[1680,2100,1480,0];
let localMagazines=MAG_CAP.slice(0,3),localReload=null,liveAmmoReceivedAt=0,magRig=null,supportRig=null,firePointer=null;
const types=[
 {name:'AR-4',type:'POWER CARBINE',glyph:'◇',color:0xf7d193,body:0x4a514f,energy:0xffd28a,shot:'ar',kick:.095,cool:.18,curve:.10,zoom:34,optic:'2× OPTIC'},
 {name:'AW-7',type:'PRECISION RIFLE',glyph:'⊕',color:0xd2d9ac,body:0x6f8060,energy:0xffcc77,shot:'sniper',kick:.16,cool:.90,curve:.18,zoom:20,optic:'4× SCOPE'},
 {name:'G-36',type:'RAPID CARBINE',glyph:'△',color:0xaccad7,body:0x414a50,energy:0xffd09a,shot:'g36',kick:.046,cool:.115,curve:.10,zoom:34,optic:'2× OPTIC'},
 {name:'VANGUARD',type:'AEGIS BLADE',glyph:'⚔',color:0x9dddf5,energy:0xb6f9ff,shot:'sword',kick:0,cool:.48,curve:0,zoom:64,optic:'GUARD'}
];
let fireHeld=false,utilityIndex=0,deflectUntil=0;const utilityKinds=['smoke','flash','burst'],utilityNames=['SMOKE','FLASH','BURST'],utilityIcons=['◉','✧','✹'];
let scopeActive=false,scopeEase=0,baseFov=64,guarding=false,slashUntil=-1,swordRig=null,swordLight=null;let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});if(!renderer.getContext())throw Error('no WebGL')}catch(e){try{renderer=new SoftwareRenderer(canvas);document.documentElement.dataset.renderer='software'}catch(error){$('fatal').classList.remove('hidden');throw error}}
const mobileGPU=matchMedia('(pointer:coarse)').matches;setModelDetail(!renderer.software);
renderer.setClearColor(0xcee7d2);renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.5:1.75));renderer.shadowMap.enabled=!renderer.software;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.96;
const scene=new T.Scene();scene.background=new T.Color(0xb6cfc4);scene.fog=new T.FogExp2(0xb6c6cb,.0105);
const camera=new T.PerspectiveCamera(61,1,.06,210);camera.position.set(0,2.25,5.6);scene.add(camera);
const hemi=new T.HemisphereLight(0xc8def9,0x726b58,1.05);scene.add(hemi);
const sun=new T.DirectionalLight(0xffdfb6,3.1);sun.position.set(-18,28,9);sun.castShadow=true;sun.shadow.mapSize.set(matchMedia('(pointer:coarse)').matches?1024:2048,matchMedia('(pointer:coarse)').matches?1024:2048);sun.shadow.camera.left=-19;sun.shadow.camera.right=19;sun.shadow.camera.top=22;sun.shadow.camera.bottom=-22;sun.shadow.camera.near=.1;sun.shadow.camera.far=68;sun.shadow.bias=-.0004;sun.shadow.normalBias=.018;sun.shadow.radius=3;sun.target.position.set(0,1,-10);scene.add(sun,sun.target);
const fill=new T.DirectionalLight(0xa9d5ff,.65);fill.position.set(15,7,-10);scene.add(fill);
const mat=(color,roughness=.86,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const wood=mat(0x555f63,.86),woodLight=mat(0x8b928e,.88),woodDark=mat(0x39484e,.88),steel=mat(0x253b44,.32,.68),steelLight=mat(0x7e99a3,.29,.68),black=mat(0x101e26,.52,.35),cream=mat(0xc9d0cc,.85),green=mat(0x507368),stone=mat(0x778382,.98),gold=mat(0xe3b764,.45,.48);
const boxGeo=new T.BoxGeometry(1,1,1), cylinderGeom=new T.CylinderGeometry(1,1,1,12), sphereGeo=new T.SphereGeometry(1,renderer.software?12:32,renderer.software?8:22);
function box(parent,x,y,z,w,h,d,m,shadow=true){let o=new T.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
function cyl(parent,x,y,z,rt,rb,h,m,segments=10,shadow=true){let o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,segments),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
function ball(parent,x,y,z,s,m){const b=new T.Mesh(sphereGeo,m);b.position.set(x,y,z);b.scale.setScalar(s);parent.add(b);return b}
function pipe(parent,a,b,r,m){a=new T.Vector3(...a);b=new T.Vector3(...b);let v=b.clone().sub(a),o=new T.Mesh(cylinderGeom,m);o.position.copy(a).add(b).multiplyScalar(.5);o.scale.set(r,v.length(),r);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.castShadow=true;parent.add(o);return o}
function mesh(parent,geo,m,x,y,z){let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function texture(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d');draw(g,w,h);let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return tx}
// Actual PBR surface textures: concrete pores, brushed alloy and fine-grain roughness.
function surface(base,kind){let col=new T.Color(base),rgb=col.getHexString(),tx=texture(384,384,(g,w,h)=>{g.fillStyle='#'+rgb;g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){let x=rng()*w,y=rng()*h,light=rng()>.5;g.globalAlpha=random(.015,.12);g.fillStyle=light?'#fff':'#000';if(kind==='metal')g.fillRect(x,y,random(10,65),.7);else if(kind==='cloth')g.fillRect(x,y,2.3,.6);else g.fillRect(x,y,random(.5,3.5),random(.5,2.9))}g.globalAlpha=1;for(let i=0;i<30;i++){let x=rng()*w,y=rng()*h;g.strokeStyle=kind==='metal'?'rgba(255,255,255,.045)':'rgba(27,30,30,.10)';g.beginPath();g.moveTo(x,y);g.lineTo(x+random(-12,25),y+random(1,15));g.stroke()}});tx.wrapS=tx.wrapT=T.RepeatWrapping;return tx}
function pbr(m,kind){return applySurface(m,kind)}
[steel,steelLight,black,gold].forEach(m=>pbr(m,'metal'));[wood,woodLight,woodDark,stone].forEach(m=>pbr(m,'concrete'));
const plankWood=pbr(mat(0x625242,.86),'wood'),plankLight=pbr(mat(0x837362,.86),'wood');
if(!renderer.software){try{const cubeImages=[];for(let side=0;side<6;side++){let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),v=g.createLinearGradient(0,0,0,128);v.addColorStop(0,side===2?'#eef4ff':'#879fb6');v.addColorStop(.48,'#c5c6bd');v.addColorStop(1,'#333b3a');g.fillStyle=v;g.fillRect(0,0,128,128);if(side===0||side===4){let r=g.createRadialGradient(34,22,2,34,22,54);r.addColorStop(0,'#fff8de');r.addColorStop(.38,'#f8dec1');r.addColorStop(1,'rgba(255,242,217,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}cubeImages.push(c)}let cub=new T.CubeTexture(cubeImages);cub.colorSpace=T.SRGBColorSpace;cub.needsUpdate=true;scene.environment=cub;scene.environmentIntensity=1.1}catch{}}
const sky=new T.Mesh(new T.SphereGeometry(160,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(0x7fbdcc)},horizon:{value:new T.Color(0xf3d7ad)}},vertexShader:'varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 vP;uniform vec3 top;uniform vec3 horizon;void main(){float h=normalize(vP).y;vec3 c=mix(horizon,top,smoothstep(-.03,.76,h));gl_FragColor=vec4(c,1.);}' }));scene.add(sky);
const groundTex=texture(512,512,(g,w,h)=>{g.fillStyle='#9b967b';g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){let x=rng()*w,y=rng()*h;g.fillStyle=['#7f8065','#9d9d7a','#bdb28c','#b2a380','#676d54'][Math.floor(rng()*5)];g.globalAlpha=random(.17,.50);g.fillRect(x,y,random(1,4),random(1,3))}g.globalAlpha=1});groundTex.wrapS=groundTex.wrapT=T.RepeatWrapping;groundTex.repeat.set(33,33);
const terrain=new T.Mesh(new T.PlaneGeometry(200,180),new T.MeshStandardMaterial({map:groundTex,roughness:1,color:0xb4b198}));terrain.rotation.x=-Math.PI/2;terrain.position.set(0,-.04,-27);terrain.receiveShadow=true;terrain.userData.baseTerrain=true;scene.add(terrain);
const grassMat=mat(0x587467,1),dryPatch=pbr(mat(0x97958d,.89),'concrete'), gravelMat=pbr(mat(0x717b7e,.95),'concrete');
const slab=box(scene,0,.018,-11,19,.04,28,dryPatch,false);slab.visible=!renderer.software;box(scene,0,.028,3.25,11,.06,6.3,gravelMat,false);tiledFloor(scene,dryPatch,0,-11,19,28,.040,10,14);
const laneMat=mat(0xffd37d,1),laneDark=mat(0x455d67,1);
for(let x=-8;x<=8;x+=4){box(scene,x,.07,-11,.065,.025,24,laneMat,false)}
for(let z=-3;z>=-23;z-=5){box(scene,0,.065,z,18,.018,.07,laneDark,false)}
// Scuffed wooden shooting deck and fence: player is always behind this divider.
const deck=new T.Group();scene.add(deck);const softShadow=new T.MeshBasicMaterial({color:0x101b1e,map:contactTexture(),transparent:true,opacity:.55,depthWrite:false});function contact(parent,x,z,rx,rz){let sh=new T.Mesh(new T.PlaneGeometry(2,2),softShadow);sh.rotation.x=-Math.PI/2;sh.position.set(x,.085,z);sh.scale.set(rx,rz,1);parent.add(sh);return sh}
for(let i=0;i<23;i++){let plank=box(deck,-5.28+i*.48,.145,4.25,.46,.23,5.9,i%3===0?plankLight:plankWood);plank.castShadow=false}
for(let x=-5.6;x<=5.7;x+=1.86){box(deck,x,.69,.89,.16,1.15,.18,steel);box(deck,x,1.25,.89,.23,.1,.23,steelLight);contact(deck,x,.89,.47,.29)}
for(let i=0;i<2;i++){box(deck,0,.48+i*.53,.9,11.52,.13,.13,woodLight)}
box(deck,0,1.14,.9,11.6,.07,.21,woodDark);
for(let side of [-1,1]){for(let z=1;z<7.15;z+=1.5){box(deck,side*5.6,.69,z,.17,1.15,.17,woodDark);box(deck,side*5.6,1.25,z,.23,.1,.23,woodLight)}box(deck,side*5.6,.95,4.05,.14,.12,6.3,woodLight);box(deck,side*5.6,.47,4.05,.14,.12,6.3,woodLight)}
// Target range retaining walls with steel shade structure, signage, and perimeter.
for(let side of [-1,1]){
 for(let z=-1;z>-29;z-=2.45){box(scene,side*10.3,.82,z,.16,1.7,.17,woodDark);box(scene,side*10.3,1.68,z,.25,.1,.25,woodLight)}
 box(scene,side*10.3,.65,-15,.18,.18,28.5,wood);box(scene,side*10.3,1.36,-15,.18,.18,28.5,woodLight);
}
for(let x=-10;x<=10;x+=1.15){box(scene,x,1.65,-27,1.08,3.3,.27,x%2?wood:woodDark);box(scene,x+.52,1.65,-26.79,.033,3.2,.025,steelLight,false)}
box(scene,0,3.45,-27,22.2,.28,.65,steel);box(scene,0,.36,-26.64,21.7,.3,.6,steel);
for(let x=-9;x<=9;x+=3){box(scene,x,1.66,-26.7,.16,3.6,.4,steel);box(scene,x,1.45,-26.43,.12,2.0,.07,steelLight)}
const lightStrip=new T.MeshStandardMaterial({color:0xfbd99c,emissive:0xfccb79,emissiveIntensity:1.5,roughness:.32});box(scene,0,3.31,-26.61,21,.055,.045,lightStrip,false);for(let z=-1;z>=-25;z-=6){for(let s of [-1,1]){box(scene,s*10.16,1.29,z,.06,.09,2.6,lightStrip,false)}}
function sign(parent,txt,sub,x,y,z,w,h){
 let tex=texture(768,256,(g,W,H)=>{g.fillStyle='#172d28';g.fillRect(0,0,W,H);g.strokeStyle='#a1c491';g.lineWidth=8;g.strokeRect(8,8,W-16,H-16);g.textAlign='center';g.fillStyle='#dbe8ba';g.font='900 63px system-ui';g.fillText(txt,W/2,105);g.fillStyle='#a2bba7';g.font='600 26px system-ui';g.fillText(sub,W/2,161);g.fillStyle='#9fd197';for(let n=0;n<5;n++)g.fillRect(258+n*54,205,36,6)});let p=mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z);p.castShadow=false;return p
}
sign(scene,'WORDRANGE','ALPINE FIELD  /  ENGLISH ACADEMY',0,4.34,-26.75,6.3,1.78);
for(let s of [-1,1]){box(scene,s*10.0,1.80,-14,.18,3.6,.25,steel);box(scene,s*10.0,3.62,-14,.32,.18,.4,gold);box(scene,s*5.2,.18,1.25,.22,.06,.75,gold,false)}
for(let s of [-1,1]){const hut=new T.Group();scene.add(hut);let x=s*12,z=-17;box(hut,x,1.48,z,2.3,2.95,3.3,woodLight);box(hut,x,3.03,z,2.7,.25,3.75,steel);box(hut,x,1.58,z+1.67,1.37,1.2,.07,black);box(hut,x,1.58,z+1.72,1.04,.89,.1,steelLight);box(hut,x,1.06,z+1.81,1.65,.13,.31,woodDark)}
// Set dressing: crates, benches, track motors, range lights.
for(let side of [-1,1]){
for(let i=0;i<3;i++){let x=side*(6.35+i*1.1),z=4.5-i*1.1;box(scene,x,.47,z,1,.93,1.1,woodLight);for(let o of [-1,1]){box(scene,x+o*.4,.48,z+.57,.11,.92,.045,woodDark);box(scene,x,.47+o*.34,z+.58,.98,.09,.05,woodDark)}}
let x=side*7.8;box(scene,x,.85,4.6,1.8,.16,.66,woodLight);for(let n of [-1,1])box(scene,x+n*.64,.43,4.6,.13,.8,.13,steel);
for(let z of [-8,-20]){const pole=cyl(scene,side*9.1,2.6,z,.065,.09,5.2,steel,9);box(scene,side*9.1,5.1,z,.78,.18,.55,black);box(scene,side*9.1,5.02,z,.62,.055,.44,new T.MeshBasicMaterial({color:0xefefc2}),false)}
}
for(let i=0;i<45;i++){let x=random(-32,32),z=random(-45,12);if(Math.abs(x)<12&&z>-29)continue;let rock=mesh(scene,new T.DodecahedronGeometry(random(.22,.80),0),stone,x,.24,z);rock.rotation.set(rng(),rng()*4,rng());rock.scale.y=random(.42,.85)}
// Recessed structural panels and weathered perimeter decking.
 const rangeDressing=new T.Group();scene.add(rangeDressing);
 for(let side of [-1,1]){
  for(let z=-4;z>=-25;z-=5.5){
   box(rangeDressing,side*10.38,2.15,z,.26,4.3,.24,steel);
   box(rangeDressing,side*10.37,4.38,z,.42,.18,.40,steelLight);
   box(rangeDressing,side*10.14,2.34,z,.10,.60,.46,woodDark,false);
   for(let k=0;k<4;k++)box(rangeDressing,side*10.07,2.12+k*.13,z,.055,.040,.43,steelLight,false);
  }
  for(let z=-3;z>-24;z-=7){
   box(rangeDressing,side*9.66,.11,z,.65,.13,1.9,stone,false);
   box(rangeDressing,side*9.65,.183,z,.66,.024,1.7,gold,false);
  }
 }
 for(let z=-6;z>=-26;z-=10){
  for(const side of [-1,1]){
   box(rangeDressing,side*10.25,2.53,z,.27,5.06,.31,steel);
   box(rangeDressing,side*10.25,4.87,z,.43,.24,.44,steelLight);
   pipe(rangeDressing,[side*10.25,4.22,z],[side*9.18,5.10,z],.078,steel);
  }
  box(rangeDressing,0,5.15,z,20.9,.31,.42,steel);box(rangeDressing,0,5.32,z,20.9,.065,.48,steelLight,false);
  for(let x=-9;x<=9;x+=3)box(rangeDressing,x,5.12,z+.225,.36,.14,.018,gold,false);
 }
 // Layered mountain fallback is replaced with an original atmospheric background.
const mountains=new T.Group();scene.add(mountains);
function mountain(x,z,w,h,d,color,peakOffset=0){
 const geo=new T.BufferGeometry();let verts=[];let points=[];const count=15;for(let i=0;i<count;i++){let a=i/count*Math.PI*2;points.push([x+Math.cos(a)*w*random(.73,1.13),-.3,z+Math.sin(a)*d*random(.72,1.15)])}
 let top=[x+peakOffset,h,z+random(-d*.18,d*.18)],ring=points.map(p=>[lerp(top[0],p[0],.4),h*random(.40,.70),lerp(top[2],p[2],.42)]);
 for(let i=0;i<count;i++){let j=(i+1)%count;verts.push(...points[i],...points[j],...ring[i],...ring[i],...points[j],...ring[j],...ring[i],...ring[j],...top)}
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:1,flatShading:true,side:T.DoubleSide}));mountains.add(m);
}
for(let i=0;i<13;i++)mountain(-85+i*14,random(-117,-89),random(15,29),random(16,36),random(18,31),i%3===0?0x8ba8a2:0x9fb4a2,random(-5,5));
for(let i=0;i<10;i++)mountain(-67+i*15,random(-76,-59),random(10,22),random(12,25),random(13,22),i%3===0?0x647f77:0x82998a,random(-5,5));
const backdrop=new Image();backdrop.onload=()=>{mountains.visible=false;sky.visible=false;let c=document.createElement('canvas');c.width=backdrop.width;c.height=backdrop.height;let g=c.getContext('2d');g.filter='none';g.drawImage(backdrop,0,0);g.filter='none';if(renderer.software)renderer.backgroundImage=c;else {let skyPhoto=new T.CanvasTexture(c);skyPhoto.colorSpace=T.SRGBColorSpace;scene.background=skyPhoto}};backdrop.src='./alpine.webp';
const pineTrunk=mat(0x675447),pines=[mat(0x426655),mat(0x55765e),mat(0x285949),mat(0x66846b)];
for(let i=0;i<(renderer.software?28:60);i++){let x=random(-43,43),z=random(-56,17);if(Math.abs(x)<13&&z>-30)continue;if(Math.abs(x)<7&&z>0)continue;let h=random(2.7,7.4),r=h*.22;let p=new T.Group();scene.add(p);p.position.set(x,0,z);cyl(p,0,h*.32,0,h*.039,h*.068,h*.64,pineTrunk,6,false);for(let n=0;n<3;n++){let o=mesh(p,new T.ConeGeometry(r*(1-n*.25),h*.48,7),pines[(i+n)%4],0,h*(.45+n*.19),0);o.castShadow=false;o.rotation.y=rng()*Math.PI}}
// Ground plants arranged outside the clear lanes.
const blade=new T.ConeGeometry(.08,.30,3),grassMeshes=new T.InstancedMesh(blade,grassMat,350),dummy=new T.Object3D();let gi=0;for(let i=0;i<350;i++){let x=random(-22,22),z=random(-40,16);if(Math.abs(x)<10&&z>-28){x=(x<0?-1:1)*random(11,22)}dummy.position.set(x,.13,z);dummy.rotation.set(random(-.35,.35),rng()*6.28,random(-.35,.35));dummy.scale.set(random(.5,1.7),random(.7,2.5),random(.6,1.4));dummy.updateMatrix();grassMeshes.setMatrixAt(gi++,dummy.matrix)}scene.add(grassMeshes);
// Original stylized non-functional game props: distinct rifle silhouettes and optics.
const flashTexture=glowTexture(),puffTexture=dustTexture();
const weapon=new T.Group();weapon.userData.viewmodel=true;camera.add(weapon);let muzzle=new T.Object3D(),weaponAccent,muzzleFlash,muzzleLight;
const rifleMats={metal:pbr(mat(0x343d3f,.31,.72),'metal'),dark:pbr(mat(0x141e23,.42,.54),'metal'),rubber:mat(0x222d32,.9),olive:pbr(mat(0x59684c,.56,.45),'metal'),tan:pbr(mat(0x827c5c,.55,.42),'metal'),gunGrey:pbr(mat(0x626d71,.34,.66),'metal'),lens:new T.MeshStandardMaterial({color:0x387885,roughness:.15,metalness:.55,emissive:0x144647,emissiveIntensity:.2}),amber:mat(0x786a42,.61,.18),glove:pbr(mat(0x292e29,.88),'cloth'),male:pbr(mat(0x676b55,.91),'camo'),female:pbr(mat(0x4f6169,.89),'camo'),strap:mat(0x171f24,.84)};
function buildWeapon(){
 for(const child of [...weapon.children]){child.traverse(o=>{if(o.geometry&&![boxGeo,cylinderGeom,sphereGeo].includes(o.geometry))o.geometry.dispose()});weapon.remove(child)}
 const type=types[settings.weapon],m=rifleMats;weaponAccent=null;swordRig=null;swordLight=null;muzzleFlash=null;muzzleLight=null;
 magRig=null;supportRig=null;
 let body=settings.weapon===1?m.olive:settings.weapon===2?m.metal:m.gunGrey, dark=m.dark,grip=m.rubber,sleeve=m[settings.operator],glove=m.glove;
 weapon.position.set(.52,-.45,-1.1);weapon.scale.setScalar(.64);
 function shell(x,y,z,w,h,d,material){let c=Math.min(w,h)*.21,shape=new T.Shape();shape.moveTo(-w/2+c,-h/2);shape.lineTo(w/2-c,-h/2);shape.lineTo(w/2,-h/2+c);shape.lineTo(w/2,h/2-c);shape.lineTo(w/2-c,h/2);shape.lineTo(-w/2+c,h/2);shape.lineTo(-w/2,h/2-c);shape.lineTo(-w/2,-h/2+c);shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:renderer.software?1:4,steps:1});g.translate(0,0,-d/2);return mesh(weapon,g,material,x,y,z)}
 function tube(x,y,z,r,h,material){let c=cyl(weapon,x,y,z,r,r,h,material,renderer.software?12:32,false);c.rotation.x=Math.PI/2;return c}
 function scope(z,long){let length=long?.47:.26,r=long?.084:.067;box(weapon,0,.23,z,.12,.10,.20,dark);tube(0,.32,z,r,length,dark);tube(0,.32,z-length*.45,r*1.22,.07,m.metal);tube(0,.32,z+length*.45,r*1.12,.065,dark);tube(0,.32,z+length*.53,r*.84,.013,m.lens);tube(0,.32,z-length*.53,r*.92,.013,m.lens);if(long)cyl(weapon,0,.40,z,.038,.038,.055,m.gunGrey,12,false)}
 function rail(z,length){box(weapon,0,.215,z,.15,.045,length,dark);for(let i=0;i<Math.floor(length/.075);i++)box(weapon,0,.246,z-length/2+.035+i*.075,.18,.025,.037,m.metal,false)}
 function rib(z,w){box(weapon,0,.14,z,w,.035,.045,m.metal,false)}
 if(settings.weapon===3){
  swordRig=createVanguard(weapon,{...m,accent:m.amber});swordRig.position.set(.05,-.05,-.35);swordRig.rotation.set(-.32,0,-.43);swordLight=new T.PointLight(0x78dbff,0,4,2);swordLight.position.set(0,.72,0);swordRig.add(swordLight);
  sleeveBetween(weapon,[.11,-.20,-.16],[.31,-.63,.52],.133,m[settings.operator],m.gunGrey,m.strap);
  const hand=ball(swordRig,.012,-.093,.015,.1,m.glove);hand.scale.set(.082,.125,.082);for(let i=0;i<4;i++){let finger=ball(swordRig,-.018,-.025-i*.043,-.028,.024,m.glove);finger.scale.set(.054,.024,.040)}
  sleeveBetween(weapon,[-.30,-.17,-.38],[-.41,-.65,.28],.115,m[settings.operator],m.gunGrey,m.strap);
  let fist=ball(weapon,-.29,-.14,-.40,.095,m.glove);fist.scale.set(.083,.103,.088);
  muzzle=new T.Object3D();swordRig.add(muzzle);muzzle.position.set(0,1.2,0);
  updateWeaponUI();return
 }
 let endZ,supportZ;
 function captureMagazine(draw){const before=new Set(weapon.children);draw();const parts=weapon.children.filter(o=>!before.has(o));magRig=new T.Group();weapon.add(magRig);for(const o of parts)magRig.add(o)}
 if(settings.weapon===0){
  shell(0,.08,-.25,.25,.27,.61,body);shell(0,.016,-.19,.24,.19,.48,dark);shell(0,.07,-.72,.21,.21,.51,dark);rail(-.43,.79);
  for(let i=0;i<7;i++){let z=-.49-i*.065;for(let x of [-.112,.112])box(weapon,x,.08,z,.027,.11,.035,m.gunGrey,false)}
  tube(0,.08,-1.10,.036,.45,m.metal);tube(0,.08,-1.32,.052,.16,dark);endZ=-1.42;supportZ=-.73;
  shell(0,.05,.25,.19,.19,.40,dark);shell(0,.02,.47,.21,.25,.12,grip);box(weapon,0,-.07,.20,.11,.13,.24,dark);
  captureMagazine(()=>{let mag=shell(0,-.245,-.32,.15,.33,.21,m.metal);mag.rotation.x=-.17;box(weapon,0,-.40,-.35,.17,.045,.21,dark)});
  scope(-.15,false);
 }else if(settings.weapon===1){
  shell(0,.035,-.21,.24,.21,.85,body);shell(0,-.03,.22,.22,.27,.54,body);shell(0,.03,.48,.19,.23,.11,grip);
  shell(0,.09,-.23,.18,.17,.53,m.metal);shell(0,.04,-.73,.23,.14,.44,body);tube(0,.092,-1.20,.038,.68,m.metal);tube(0,.092,-1.56,.066,.16,dark);endZ=-1.65;supportZ=-.76;
  captureMagazine(()=>{shell(0,-.18,-.36,.15,.18,.24,dark);box(weapon,0,-.27,-.36,.18,.035,.25,m.metal)});
  rail(-.22,.55);scope(-.22,true);for(let i=0;i<4;i++)rib(-.55-i*.07,.22);
 }else{
  shell(0,.055,-.30,.25,.31,.74,body);shell(0,.04,-.79,.24,.23,.41,dark);for(let i=0;i<5;i++){let z=-.67-i*.07;for(let x of [-.128,.128])box(weapon,x,.055,z,.023,.105,.045,m.gunGrey,false)}
  tube(0,.065,-1.10,.036,.35,m.metal);tube(0,.065,-1.28,.047,.095,dark);endZ=-1.35;supportZ=-.79;
  shell(0,.04,.30,.17,.17,.42,dark);box(weapon,0,.11,.34,.15,.07,.43,m.metal);shell(0,.02,.52,.19,.25,.11,grip);
  box(weapon,0,.26,-.13,.12,.11,.50,dark);box(weapon,0,.32,-.14,.15,.055,.54,m.metal);box(weapon,0,.20,-.36,.13,.15,.07,dark);
  captureMagazine(()=>{let mag=shell(0,-.23,-.30,.17,.37,.22,m.amber);mag.rotation.x=-.11;for(let i=0;i<3;i++)box(weapon,.088,-.14-i*.075,-.33,.02,.037,.18,dark,false)});
  scope(-.12,false);
 }
 // Gloved arms and sleeves change with the chosen operator.
 box(weapon,0,-.16,-.035,.13,.29,.16,grip).rotation.x=.25;
 const hand=ball(weapon,.035,-.20,-.005,.105,glove);hand.scale.set(.105,.125,.098);let knuckle=bevel(weapon,m.strap,.103,-.15,-.019,.044,.133,.12,.016);knuckle.rotation.x=-.23;for(let i=0;i<4;i++)pipe(weapon,[.075,-.16-i*.036,-.045],[-.038,-.165-i*.036,-.085],.023,glove);
 sleeveBetween(weapon,[.05,-.26,.035],[.30,-.62,.51],settings.operator==='female'?.115:.142,sleeve,m.gunGrey,m.strap);
 box(weapon,.06,-.29,.075,.19,.105,.15,m.strap).rotation.x=.28;
 supportRig=new T.Group();weapon.add(supportRig);sleeveBetween(supportRig,[-.16,-.18,supportZ],[-.37,-.57,.09],settings.operator==='female'?.108:.132,sleeve,m.gunGrey,m.strap);
 let hand2=ball(supportRig,-.12,-.095,supportZ,.12,glove);hand2.scale.set(.12,.095,.13);let knuckle2=bevel(supportRig,m.strap,-.192,-.085,supportZ,.042,.104,.143,.014);knuckle2.rotation.z=-.2;for(let i=0;i<4;i++)pipe(supportRig,[-.19+i*.039,-.10,supportZ-.055],[-.17+i*.039,-.015,supportZ-.075],.024,glove);
 // Sculpted knuckle armor and fabric stitch lines. Decorative fictional detailing only.
 const stitching=mat(0xaaa69a,.96),rubberRib=mat(0x454a43,.85);
 for(let j=0;j<4;j++){let nail=bevel(weapon,rubberRib,.097,-.102-j*.037,-.065,.032,.023,.064,.006);nail.rotation.x=-.25;let pad=bevel(supportRig,rubberRib,-.18+j*.036,-.018,supportZ-.04,.029,.029,.065,.007);pad.rotation.x=.4}
 for(let j=0;j<8;j++){let u=j/7;pipe(weapon,[.091+u*.14,-.29-u*.26,.095+u*.40],[.106+u*.14,-.295-u*.26,.107+u*.40],.0032,stitching);pipe(supportRig,[-.26-u*.12,-.24-u*.27,supportZ+.07+u*.67],[-.254-u*.12,-.25-u*.27,supportZ+.088+u*.67],.003,stitching)}
 const cover=bevel(weapon,body,0,.126,-.03,.264,.169,.38,.021);cover.rotation.x=-.018;
 for(let side of [-1,1]){for(let i=0;i<5;i++)bevel(weapon,m.dark,side*.14,.091,-.29+i*.045,.018,.022,.028,.002);
  let inset=bevel(weapon,m.dark,side*.15,.041,-.05,.021,.05,.185,.005);inset.rotation.x=-.08;
  for(let i=0;i<3;i++){let bolt=cyl(weapon,side*.176,.125,-.18+i*.106,.012,.012,.012,m.gunGrey,10,false);bolt.rotation.z=Math.PI/2}
 }
 // Beveled original equipment panels, recessed hardware and luminous inlays.
 for(let side of [-1,1]){
   let shield=bevel(weapon,m.metal,side*.13,.09,-.11,.055,.17,.34,.012);shield.rotation.y=side*.04;
   for(let i=0;i<3;i++){let screw=cyl(weapon,side*.165,.11,-.22+i*.10,.017,.017,.014,m.gunGrey,12,false);screw.rotation.z=Math.PI/2}
   const accentMat=settings.weapon===2?m.lens:settings.weapon===1?m.olive:m.amber;bevel(weapon,accentMat,side*.166,.045,-.10,.019,.023,.16,.004);bevel(weapon,accentMat,side*.139,.116,-.23,.023,.031,.21,.006);
 }
 for(let j=0;j<3;j++){let e=bevel(weapon,m.strap,.25-j*.018,-.47+j*.04,.32-j*.065,.11,.021,.095,.005);e.rotation.z=-.25}const sightRing=bevel(weapon,m.gunGrey,0,.23,-.13,.18,.027,.26,.005);
 // Surface relief, engraved original markings and glove seams.
 const engraving=texture(256,96,(ctx,w,h)=>{ctx.clearRect(0,0,w,h);ctx.fillStyle='#b7b8ad';ctx.font='bold 18px monospace';ctx.fillText('AEGIS // '+type.name,12,27);ctx.font='11px monospace';ctx.fillText('WORDRANGE  •  FIELD EDITION',12,48);ctx.fillRect(12,61,104,2);for(let i=0;i<8;i++)ctx.fillRect(12+i*12,69,5,8)});
 const badgeMat=new T.MeshBasicMaterial({map:engraving,transparent:true,depthWrite:false,opacity:.8});
 const insignia=mesh(weapon,new T.PlaneGeometry(.22,.08),badgeMat,.194,.07,-.075);insignia.rotation.y=Math.PI/2;
 for(const side of [-1,1]){for(let i=0;i<3;i++){let trimPlate=bevel(weapon,m.gunGrey,side*.142,.135,-.55-i*.086,.028,.049,.059,.006);trimPlate.rotation.z=side*.05}}
 for(let j=0;j<8;j++){let seam=bevel(supportRig,m.strap,-.15+j*.01,-.02,supportZ+.038,.008,.01,.074,.002);seam.rotation.y=.45}
 if(!renderer.software)mergeRigid(weapon);
 muzzle=new T.Object3D();muzzle.position.set(0,.075,endZ);weapon.add(muzzle);muzzleFlash=new T.Group();muzzle.add(muzzleFlash);let glow=new T.MeshBasicMaterial({color:0xffe7ae,transparent:true,opacity:.86,depthWrite:false});let flare=new T.Mesh(new T.OctahedronGeometry(.11,0),glow);flare.scale.set(1.5,1.25,2.6);muzzleFlash.add(flare);for(let i=0;i<6;i++){let f=new T.Mesh(new T.ConeGeometry(.036,.25,4),glow);f.rotation.z=i*Math.PI/3;f.position.set(Math.cos(i*Math.PI/3)*.08,Math.sin(i*Math.PI/3)*.08,-.02);muzzleFlash.add(f)}let halo=new T.Mesh(new T.PlaneGeometry(.68,.68),new T.MeshBasicMaterial({map:flashTexture,color:0xffbd62,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));halo.rotation.y=.15;halo.position.z=-.02;muzzleFlash.add(halo);muzzleFlash.visible=false;muzzleLight=new T.PointLight(0xffd38b,0,5,2);muzzle.add(muzzleLight);
 updateWeaponUI()
}
function updateWeaponUI(){if(!renderer.software)scene.traverse(o=>{if(o.isLight)o.layers.enable(1)});weapon.traverse(o=>{if(!renderer.software){o.layers.set(1);if(o.isLight)o.layers.enable(0)}if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});const type=types[settings.weapon],sword=settings.weapon===3;
 $('weaponGlyph').textContent=type.glyph;$('weaponGlyph').style.color='#'+new T.Color(type.color).getHexString();$('weaponName').textContent=type.name;$('weaponType').textContent=type.type;$('ammoText').textContent=sword?'AUTO PARRY · FRONT':MAG_CAP[settings.weapon]+' / ∞';$('reload').hidden=sword;
 $('scopeCaption').textContent=type.optic;$('touchAim').textContent=sword?'⛨':'◎';$('fire').querySelector('span').textContent=sword?'SLASH':'FIRE';
 $('touchAim').setAttribute('aria-label',sword?'Hold to guard / กดค้างป้องกัน':'Toggle scope');$('scopeToggle').textContent=sword?'⛨':'◎';$('scopeToggle').setAttribute('aria-label',sword?'Automatic parry / ปัดอัตโนมัติ':'Toggle scope / เปิดกล้องเล็ง');$('app').classList.toggle('sword-equipped',sword);
 $('weaponSelect').querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',i===settings.weapon);b.setAttribute('aria-pressed',String(i===settings.weapon))});
}

buildWeapon();
// Projected target boards on tracks. Canvas textures remain readable at distance, including Thai.
const targetRoot=new T.Group();scene.add(targetRoot);let targets=[],current=null,roundWords=[],playing=false,paused=true,transitioning=false,round=0,score=0,streak=0,correct=0,shots=0,misses=0,review=[],generation=0,roundTime=0,lastShot=-99,clock=0,recoil=0,recoilVel=0,muzzleUntil=-1,hitUntil=0,feedbackUntil=0,flashUntil=0;
if(!renderer.software){for(const g of scene.children.filter(o=>o.isGroup&&o!==camera))mergeRigid(g,o=>!o.material.map||o.geometry.type!=='PlaneGeometry');mergeRigid(scene,o=>o.geometry.type==='BoxGeometry')};
const practiceBeamRoot=new T.Group();scene.add(practiceBeamRoot);const animatePracticeBeams=renderer.software?()=>{}:addBeams(practiceBeamRoot,[[-9.1,2.65,-8],[9.1,2.65,-20]],camera,mobileGPU);
const liveWorld=makeLiveWorld({software:!!renderer.software,scene,camera,terrain,sky,mountains,targetRoot,box,cyl,ball,pipe,mat,pbr,sign,steel,steelLight,wood,woodDark,woodLight,black,gold,dryPatch,contact});
const graphics=createGraphics(renderer,scene,camera,mobileGPU);
const targetMaterial=pbr(mat(0x273f49,.38,.67),'metal'),targetStand=pbr(mat(0x52727a,.58,.48),'metal'),statusOff=mat(0x96ba76,.4,.3),statusHit=new T.MeshBasicMaterial({color:0xb9ff83}),statusWrong=new T.MeshBasicMaterial({color:0xf58b66}),plateGeo=new T.PlaneGeometry(2.65,1.46);
function targetTexture(label,index,lv,mode){return texture(1024,576,(g,w,h)=>{
 let gradient=g.createLinearGradient(0,0,0,h);gradient.addColorStop(0,'#20343e');gradient.addColorStop(1,'#0d2028');g.fillStyle=gradient;g.fillRect(0,0,w,h);
 g.strokeStyle='#efcb7a';g.lineWidth=10;g.strokeRect(10,10,w-20,h-20);g.strokeStyle='#537d89';g.lineWidth=3;g.strokeRect(25,25,w-50,h-50);
 g.fillStyle='#f0d995';g.font='800 38px system-ui';g.textAlign='left';g.fillText('TARGET '+String(index+1).padStart(2,'0'),51,83);g.textAlign='right';g.fillText(lv,w-52,83);
 g.fillStyle='#608b6d';for(let i=0;i<7;i++)g.fillRect(55+i*35,120,22,7);
 g.textAlign='center';g.textBaseline='middle';let sz=176;g.font='900 '+sz+'px system-ui,sans-serif';while(g.measureText(label).width>w-120&&sz>36){sz-=3;g.font='900 '+sz+'px system-ui,sans-serif'}g.fillStyle='#fff7e5';g.fillText(label,w/2,h*.51);
 g.textBaseline='alphabetic';g.font='700 29px system-ui';g.fillStyle='#9ab6a0';g.fillText('WORDRANGE  /  '+(mode==='translate'?'THAI MEANING':'ENGLISH'),w/2,h-74);
 g.strokeStyle='#a6d490';g.lineWidth=9;for(let x of [39,w-39]){g.beginPath();g.moveTo(x,155);g.lineTo(x,128);g.lineTo(x+(x<100?25:-25),128);g.stroke()}g.fillStyle='#a9da8b';for(let j=0;j<4;j++)g.fillRect(w/2-68+j*38,h-34,24,8)
})}
function disposeTarget(t){t.tex.dispose();t.face.material.dispose();t.ray.material.dispose();targetRoot.remove(t.group);t.hud.remove()}
function createTarget(item,index,x,z,answer,motion,row=0){
 let group=new T.Group(),head=new T.Group();targetRoot.add(group);group.add(head);group.position.set(x,0,z);contact(group,0,0,1.6,.62);
 box(group,0,.14,0,2.22,.27,.78,targetStand);box(group,0,.33,0,1.73,.18,.59,black);box(group,-.61,.37,0,.17,.15,.88,steel);box(group,.61,.37,0,.17,.15,.88,steel);
 for(let n of [-1,1]){box(group,n*.73,.18,0,.35,.18,1.03,steel);box(group,n*.73,.16,.51,.23,.17,.05,black)}
 head.position.set(0,row*1.97,0);
 box(head,0,1.04,0,.16,1.4,.2,steel);box(head,0,1.35,.0,.82,.12,.11,steelLight);box(head,0,2.18,0,2.87,1.66,.18,targetMaterial);
 box(head,0,2.18,-.09,2.75,1.55,.08,black);box(head,-1.445,2.18,.02,.075,1.67,.24,steelLight);box(head,1.445,2.18,.02,.075,1.67,.24,steelLight);
 let light=box(head,0,3.05,.01,.51,.08,.18,statusOff,false);let label=settings.mode==='translate'?item.thai:item.word;
 const tex=targetTexture(label,index,item.level,settings.mode);
 let face=new T.Mesh(plateGeo,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));face.position.set(0,2.18,.107);head.add(face);
 // Invisible interaction surface covers the full target plate, including the frame.
 const ray=new T.Mesh(new T.PlaneGeometry(3.0,1.82),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));ray.position.set(0,2.18,.13);head.add(ray);
 let hud=document.createElement('span');let textWidth=0;
 let t={group,head,face,ray,light,item,label,answer,tex,hud,textWidth,row,baseX:x,baseZ:z,motion,offset:random(0,6.28),delay:random(.03,.48),rise:0,hit:0,fall:0};ray.userData.target=t;targets.push(t);return t
}
function clearTargets(){for(const t of targets)disposeTarget(t);targets=[]}
const isTouchHUD=()=>matchMedia('(pointer:coarse),(max-width:800px),(max-height:520px)').matches;
const labelMeasure=document.createElement("canvas").getContext("2d");const isPortrait=()=>innerWidth<650&&innerHeight>innerWidth;
function makeTargets(question,demo=false){
 clearTargets();let pool=WORDS.filter(w=>w.level===question.level&&w.word!==question.word&&w.thai!==question.thai),items;
 if((rankedRun||liveSession?.mode==='race')&&playing&&!demo){items=(rankedRun||liveSession).questions[round].options.map(w=>WORDS.find(x=>x.word===w)).filter(Boolean)}
 else {const eligible=w=>w.word!==question.word&&w.thai!==question.thai;const preferred=packWords(WORDS,settings.pack,settings.level).filter(eligible);const otherPack=packWords(WORDS,settings.pack,'all').filter(w=>eligible(w)&&!preferred.includes(w));const wrong=[...shuffle(preferred),...shuffle(otherPack),...shuffle(pool.filter(w=>!preferred.includes(w)&&!otherPack.includes(w))),...shuffle(WORDS.filter(w=>eligible(w)&&!preferred.includes(w)&&!otherPack.includes(w)&&!pool.includes(w)))];let choices=[];for(const w of wrong){if(!choices.some(x=>x.thai===w.thai)&&choices.length<3)choices.push(w)}items=shuffle([question,...choices])}
 for(let i=0;i<items.length;i++){let portrait=isPortrait(),touch=isTouchHUD(),row=portrait?Math.floor(i/2):0,x=portrait?(i%2===0?-1.85:1.85):(i-1.5)*(touch?3.65:4.22),z=portrait?(row?-8.7:-7.5):touch?-8.5:-13.4,motion=settings.motion==='mix'?(i%2===0?'rush':'pop'):settings.motion;if(settings.weapon===3&&!rankedRun){row=0;x=i%2===0?-1.48:1.48;z=i<2?3.35:1.10;motion='steady'}let t=createTarget(items[i],i,x,z,items[i].word===question.word,motion,row);if(settings.weapon===3&&!rankedRun){t.group.scale.setScalar(.59);t.group.position.y=.80;}if(demo){t.rise=1;t.head.position.y=row*1.97}}
}
let lastAim=new T.Vector2(0,0),yaw=0,pitch=-.003,playerX=0,playerZ=5.6,aimCenter=false,drag=null,keys={},joy=new T.Vector2(),joyPointer=null,walkPhase=0,moving=0;
const crosshair=$('crosshair'),raycaster=new T.Raycaster(),rayPoint=new T.Vector3(),project=new T.Vector3();
function aimAt(clientX,clientY){let rect=canvas.getBoundingClientRect();lastAim.set((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1);crosshair.style.left=clientX+'px';crosshair.style.top=(clientY-rect.top)+'px'}
function setScope(v){scopeActive=!!v&&playing&&!paused&&settings.weapon!==3;$('scopeMask').classList.toggle('active',scopeActive);$('scopeMask').classList.toggle('precision',settings.weapon===1);document.getElementById('app').classList.toggle('scoped',scopeActive);$('scopeToggle').setAttribute('aria-pressed',String(scopeActive));$('touchAim').setAttribute('aria-pressed',String(scopeActive));aimCenter=scopeActive||mouseMode;centerAim();}
function toggleScope(){if(settings.weapon===3)return;setScope(!scopeActive)}
function setGuard(v){v=false;if(guarding===v)return;guarding=v;$('guardIndicator').hidden=!v;$('touchAim').setAttribute('aria-pressed',String(v));$('scopeToggle').setAttribute('aria-pressed',String(v));if(liveSession)scheduleLive(0)}
function slashSound(){ensureAudio();noiseBurst(.16,.12,3900);tone(210,.19,0,.08,'triangle',780)}
function slash(ndc){
 if(!playing||paused||battleVoting()||transitioning||clock-lastShot<.48||liveSession&&(liveStatusNow!=='running'||liveSelf()?.respawn||liveSelf()?.blinded||livePending.length>=8))return;
 ensureAudio();lastShot=clock;slashUntil=clock+.42;slashSound();const fx=$('slashFx');fx.classList.remove('active');void fx.offsetWidth;fx.classList.add('active');
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);raycaster.setFromCamera(ndc,camera);
 if(!liveSession){shots++;const hit=raycaster.intersectObjects(targets.filter(t=>t.rise>.8&&t.hit!==1).map(t=>t.ray),false).find(h=>h.distance<=2.85);finishShot({gen:generation,target:hit?.object.userData.target,end:hit?.point||raycaster.ray.at(2,new T.Vector3()),color:0xb6f9ff});return}
 const hit=raycaster.intersectObjects([...(isFighting()?liveWorld.hitObjects():[]),...liveWorld.wordHits()],false).find(h=>{let id=h.object.userData.livePlayer,w=h.object.userData.liveWord,t=w?liveWorld.words.get(w)?.data:liveWorld.find(id)?.root.position;return t&&Math.hypot(t.x-playerX,t.z-playerZ)<=2.8&&arenaSegmentOpen(playerX,playerZ,t.x,t.z)});
 const id=hit?.object.userData.livePlayer,w=hit?.object.userData.liveWord,end=hit?.point||raycaster.ray.at(2,new T.Vector3());
 if(id&&liveSelf()?.team!=null&&liveWorld.find(id)?.data.team===liveSelf().team)return;
 const gen=liveGeneration;queueLiveAction({kind:w?'word-slash':'slash',target:w||id}).then(a=>{if(gen!==liveGeneration)return;const k=a.result.kind;if(k==='block'){showFeedback('GUARDED · ถูกป้องกัน',true);tone(390,.16,0,.15,'triangle',180);impact(end,0xa3dfff,false)}else if(a.result.ok){marker(end);impact(end,0xc2ebff,true);hitSound(true);showFeedback(k==='word'?'✓ '+a.result.word+' · '+(a.result.solution||a.result.thai)+' +100':k==='eliminate'?'✓ Elimination':'✓ Blade hit',false);if(k==='word'&&settings.audio&&!isBattle()){manualAudioAt=performance.now();speakWord(a.result.word);autoDue=performance.now()+5200}}else if(k==='wrong'){showFeedback(isBattle()?'✗ '+(a.result.choice||'')+' · ลองข้ออื่น −25':'✗ '+a.result.word+' · '+(a.result.solution||a.result.thai)+' · −25',true);hitSound(false)}else if(k==='retry')showFeedback('ลองคำตอบข้ออื่น · Try another choice',true,.85);else if(k==='claimed')showFeedback('Target already claimed',true);else showFeedback('Move closer · เข้าใกล้เป้า',true,.7)}).catch(()=>{})
}
// Shared server magazines online; the local range uses the same game capacities.
function resetMagazines(){localMagazines=MAG_CAP.slice(0,3);localReload=null;liveAmmoReceivedAt=0;firePointer=null;fireHeld=false;updateAmmoHUD()}
function ammoStatus(now=Date.now()){
 const gear=settings.weapon,cap=MAG_CAP[gear];if(!cap)return {cap:0,count:0,loading:false,progress:0};
 if(!liveSession){
  if(localReload&&now>=localReload.end){localMagazines[localReload.gear]=MAG_CAP[localReload.gear];localReload=null}
  const loading=localReload?.gear===gear;return {cap,count:localMagazines[gear],loading,progress:loading?clamp(1-(localReload.end-now)/RELOAD_MS[gear],0,1):0};
 }
 const me=liveSelf(),pending=livePending.filter(p=>p.action.seq>(liveState?.last_action||0)&&p.action.gear===gear);
 const queuedReload=pending.find(p=>p.action.kind==='reload'),loading=!!queuedReload||me?.reload_gear===gear&&me.reload_ms>0;
 const remaining=queuedReload?RELOAD_MS[gear]-(now-queuedReload.when):Math.max(0,(me?.reload_ms||0)-(now-liveAmmoReceivedAt));
 const count=Math.max(0,(me?.magazines?.[gear]??cap)-pending.filter(p=>p.action.kind==='shot'||p.action.kind==='word').length);
 return {cap,count,loading,progress:loading?clamp(1-remaining/RELOAD_MS[gear],0,.99):0};
}
function updateAmmoHUD(){
 const a=ammoStatus(),el=$('ammoText'),button=$('reload');if(!a.cap){if(!button.hidden)button.hidden=true;return a}
 if(button.hidden)button.hidden=false;button.classList.toggle('reloading',a.loading);const disabled=a.loading||a.count>=a.cap;if(button.disabled!==disabled)button.disabled=disabled;const fill=Math.round(a.progress*100)+'%';if(button.style.getPropertyValue('--reload-fill')!==fill)button.style.setProperty('--reload-fill',fill);
 el.classList.toggle('low-ammo',a.count<=Math.ceil(a.cap*.17));const caption=a.loading?'RELOAD '+Math.floor(a.progress*100)+'%':a.count+' / '+a.cap+'  ·  ∞';if(el.textContent!==caption)el.textContent=caption;return a;
}
function reloadSound(){ensureAudio();noiseBurst(.07,.13,1700);tone(280,.085,0,.07,'triangle',130);noiseBurst(.06,.11,2700,.42);tone(560,.065,.78,.065,'triangle',390)}
function requestReload(){
 if(!playing||paused||battleVoting()||liveSession&&(liveStatusNow!=='running'||liveSelf()?.respawn))return false;
 const a=ammoStatus();if(!a.cap||a.loading||a.count>=a.cap||livePending.length>=8)return false;
 if(liveSession){queueLiveAction({kind:'reload'}).catch(()=>{})}else localReload={gear:settings.weapon,end:Date.now()+RELOAD_MS[settings.weapon]};
 setScope(false);reloadSound();updateAmmoHUD();return true;
}
function consumeRound(){
 const a=ammoStatus();if(!a.cap)return true;if(a.loading)return false;if(a.count<=0){requestReload();return false}
 if(!liveSession)localMagazines[settings.weapon]--;return true;
}
function reloadPose(a){
 const t=a.loading?a.progress:0,dip=a.loading?Math.min(1,t/.16,(1-t)/.18):0;
 if(magRig){const away=a.loading?Math.max(0,Math.min(1,(t-.13)/.23,(.86-t)/.24)):0;magRig.position.set(-.16*away,-.52*away,.16*away);magRig.rotation.z=-.23*away;magRig.visible=!(a.loading&&t>.41&&t<.56)}
 if(supportRig){const grab=a.loading?Math.min(1,t/.22,(1-t)/.20):0;supportRig.position.set(.12*grab,-.14*grab,.39*grab);supportRig.rotation.z=-.22*grab}
 if(a.loading){weapon.position.x-=.13*dip;weapon.position.y-=.12*dip;weapon.rotation.x+=.42*dip;weapon.rotation.z-=.42*dip}
}
function updateUtility(){const me=liveSelf(),on=isFighting()&&playing,kind=utilityKinds[utilityIndex];if(on&&settings.weapon===3){const energy=me?.guardEnergy??100;$('guardIndicator').textContent='AUTO PARRY '+energy+'%'+(energy<18?' · พักฟื้น':' · ด้านหน้า');$('guardIndicator').hidden=deflectUntil<clock;$('ammoText').textContent='AUTO PARRY '+energy+'% · FRONT'}$('utilityDock').hidden=!on;$('app').classList.toggle('utilities',on);if(!on){$('utilityFlash').style.opacity='0';$('smokeScreen').style.opacity='0';return}let inv=me?.utility?.[kind]??1;$('utilityCycle').textContent=utilityIcons[utilityIndex]+' '+utilityNames[utilityIndex]+' ▾';$('utilityThrow').textContent='THROW '+inv;$('utilityThrow').disabled=!inv||!!me?.respawn||!!me?.blinded||liveStatusNow!=='running';$('utilityFlash').style.opacity=me?.blinded?String(Math.min(.82,me.blinded/1200)):0;let smoky=(liveState?.zones||[]).some(z=>z.type==='smoke'&&Math.hypot(z.x-playerX,z.z-playerZ)<2.9);$('smokeScreen').style.opacity=smoky?'.82':'0'}
function cycleUtility(){utilityIndex=(utilityIndex+1)%3;updateUtility()}
function throwUtility(){if(!isFighting()||paused||!playing||battleVoting()||liveStatusNow!=='running'||liveSelf()?.respawn||liveSelf()?.blinded||livePending.length>=8)return;const kind=utilityKinds[utilityIndex];if(!(liveSelf()?.utility?.[kind]??1))return;let x=playerX,z=playerZ;for(let d=7;d>1;d-=.5){let nx=playerX-Math.sin(yaw)*d,nz=playerZ-Math.cos(yaw)*d;if(liveWorld.canMove(nx,nz)&&arenaSegmentOpen(playerX,playerZ,nx,nz)){x=nx;z=nz;break}}
 ensureAudio();tone(330,.12,0,.09,'triangle',160);$('utilityThrow').disabled=true;const gen=liveGeneration;queueLiveAction({kind:'utility',utility:kind,x,z}).then(a=>{if(gen!==liveGeneration)return;showFeedback(a.result.ok?'✦ '+kind.toUpperCase()+' DEPLOYED':'UTILITY UNAVAILABLE',!a.result.ok,1);updateUtility()}).catch(()=>{updateUtility()});
 let m=new T.MeshStandardMaterial({color:kind==='smoke'?0x6ba8b7:kind==='flash'?0xd7eff7:0xe5a759,roughness:.4,metalness:.4});let obj=new T.Mesh(new T.CapsuleGeometry(.10,.21,3,10),m);let start=camera.getWorldPosition(new T.Vector3()),end=new T.Vector3(x,.15,z),beg=performance.now();scene.add(obj);function arc(now){let t=Math.min(1,(now-beg)/330);obj.position.lerpVectors(start,end,t);obj.position.y+=Math.sin(t*Math.PI)*.9;obj.rotation.x=t*7;if(t<1&&gen===liveGeneration)requestAnimationFrame(arc);else{scene.remove(obj);obj.geometry.dispose();m.dispose()}}requestAnimationFrame(arc);
}
function touchTarget(ndc){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);raycaster.setFromCamera(ndc,camera);
 const blade=settings.weapon===3;
 if(!liveSession)return raycaster.intersectObjects(targets.filter(t=>t.rise>.8&&t.hit!==1).map(t=>t.ray),false).some(h=>!blade||h.distance<=2.85);
 return raycaster.intersectObjects([...(isFighting()?liveWorld.hitObjects():[]),...liveWorld.wordHits()],false).some(h=>{let word=h.object.userData.liveWord,id=h.object.userData.livePlayer,t=word?liveWorld.words.get(word)?.data:liveWorld.find(id)?.root.position;return t&&Math.hypot(t.x-playerX,t.z-playerZ)<=(blade?2.8:word?(isBattle()?9:20):30)&&arenaSegmentOpen(playerX,playerZ,t.x,t.z)});
}
function centerAim(){lastAim.set(0,0);crosshair.style.left='50%';crosshair.style.top='50%'}
let audioContext=null;
function ensureAudio(){try{if(!audioContext){const A=window.AudioContext||window.webkitAudioContext;audioContext=new A()}if(audioContext.state==='suspended')audioContext.resume()}catch{}}
function tone(freq,duration,delay=0,volume=.12,type='sine',end=null){if(!settings.audio||!audioContext)return;let t=audioContext.currentTime+delay,o=audioContext.createOscillator(),g=audioContext.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(volume,t+.009);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g).connect(audioContext.destination);o.start(t);o.stop(t+duration+.02)}
let noiseBuffer=null;function noiseBurst(duration,volume,cut,delay=0){if(!settings.audio||!audioContext)return;if(!noiseBuffer){noiseBuffer=audioContext.createBuffer(1,Math.floor(audioContext.sampleRate*.28),audioContext.sampleRate);let a=noiseBuffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)}let t=audioContext.currentTime+delay,n=audioContext.createBufferSource(),f=audioContext.createBiquadFilter(),g=audioContext.createGain();n.buffer=noiseBuffer;f.type='lowpass';f.frequency.value=cut;g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);n.connect(f).connect(g).connect(audioContext.destination);n.start(t);n.stop(t+duration)}
let shotSamples=['ar-4','aw-7','g-36'].map(name=>{const a=new Audio('./sfx/'+name+'.mp3');a.preload='metadata';return a});function shotSound(){if(!settings.audio)return;const sample=shotSamples[settings.weapon];if(sample&&sample.readyState>=2){try{sample.currentTime=0;sample.volume=.72;sample.play().catch(()=>{});return}catch{}}const sniper=settings.weapon===1,compact=settings.weapon===2;noiseBurst(.055,sniper?.34:.26,compact?6800:4200);noiseBurst(sniper?.24:.15,.18,900,.012);noiseBurst(.28,.075,570,.075);tone(sniper?93:145,.18,0,.17,'triangle',38);noiseBurst(.035,.07,5600,.065);noiseBurst(.22,.03,1700,.18);tone(430,.045,.10,.035,'triangle',220)}


function hitSound(good){if(good){tone(520,.16,0,.14,'sine',700);tone(780,.2,.09,.11,'triangle',1060);tone(1040,.18,.18,.08)}else{tone(180,.25,0,.11,'triangle',87);tone(100,.18,.05,.08,'sine',65)}}
const synth=window.speechSynthesis, spokenAudio=$('wordAudio');spokenAudio.preload='auto';let audioToken=0,autoKey='',autoDue=0,autoChanged=0,autoCandidate=null,manualAudioAt=-Infinity,activeAudioBoard=null;
function unlockSpeech(){if(!settings.audio)return;spokenAudio.src="data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA";spokenAudio.play().catch(()=>{})}
function stopSpeech(){audioToken++;spokenAudio.pause();synth?.cancel()}
function speakWord(text,lang='en-US'){
 if(!text)return;
 stopSpeech();let id=audioToken;
 let word=lang==='en-US'&&WORDS.find(w=>w.word===text),sentence=lang==='en-US'&&WORDS.find(w=>w.sentence.replace('___','blank')===text);
 let item=word||sentence;
 // The included US-English synthesized recordings work without system voices.
 if(item){spokenAudio.src='./audio/'+encodeURIComponent(item.word)+(word?'-word.mp3':'-sentence.mp3');spokenAudio.currentTime=0;
  spokenAudio.play().catch(()=>{if(id!==audioToken)return;let voice=(synth?.getVoices()||[]).find(v=>v.lang==='en-US')||(synth?.getVoices()||[]).find(v=>v.lang.startsWith('en'));if(synth){let u=new SpeechSynthesisUtterance(text);if(voice)u.voice=voice;u.lang=voice?.lang||'en-US';u.rate=.87;synth.speak(u)}else if(settings.mode==='listen')showFeedback('Tap Listen to enable audio',false,3)});return}
 if(synth){try{let u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=.87;synth.speak(u)}catch{}}
}
synth?.getVoices();
function promptSpeech(t){
 if(!t)return null;
 if(t.task==='listen')return {text:t.audioWord,lang:'en-US'};
 if(t.task==='sentence')return {text:t.question.replace('___','blank'),lang:'en-US'};
 if(t.task==='reverse'||t.task==='spelling')return {text:t.question,lang:'th-TH'};
 return {text:t.question||t.word,lang:'en-US'};
}
function practiceSpeech(){
 if(!current)return null;
 if(settings.mode==='meaning')return {text:current.thai,lang:'th-TH'};
 if(settings.mode==='sentence')return {text:current.sentence.replace('___','blank'),lang:'en-US'};
 return {text:current.word,lang:'en-US'};
}
function audioBoard(){
 const aim=focusedWord();if(aim)return aim;
 // A listening board near the crosshair becomes the active audio prompt; never play multiple boards.
 const forward=new T.Vector3();camera.getWorldDirection(forward);
 let best=null,score=-Infinity;
 for(const w of liveWorld.words.values()){
  const t=w.data,dx=t.x-playerX,dz=t.z-playerZ,dist=Math.hypot(dx,dz);if(t.task!=='listen'||dist>15||dist<.2||!arenaSegmentOpen(playerX,playerZ,t.x,t.z))continue;
  const dot=(forward.x*dx+forward.z*dz)/dist;if(dot<.87)continue;
  const value=dot-dist*.014;if(value>score){best=t;score=value}
 }
 return best;
}
function resetAutoSpeech(){autoKey='';autoDue=0;autoChanged=0;autoCandidate=null;activeAudioBoard=null;manualAudioAt=-Infinity}
function playPrompt(p,manual=false){if(!p?.text)return;if(manual)manualAudioAt=performance.now();speakWord(p.text,p.lang);autoDue=performance.now()+5200}
function updateAutoSpeech(now,force=false){
 if(!playing||paused||document.hidden||transitioning||!settings.audio){activeAudioBoard=null;return}
 if(liveSession&&(liveStatusNow!=='running'||(!isBattle()&&liveSelf()?.respawn)||liveSession.mode==='fight'||battleVoting())){activeAudioBoard=null;return}
 let t=liveSession?(liveState?.battle?.phase==='question'?liveState.battle:audioBoard()):null,p=liveSession?promptSpeech(t):practiceSpeech(),key=liveSession?t?.id:'round-'+generation;
 activeAudioBoard=t;
 if(!p||!key){autoCandidate=null;autoKey='';return}
 if(key!==autoCandidate){autoCandidate=key;autoChanged=now}
 if(!force&&now-autoChanged<240)return;
 if(key!==autoKey){autoKey=key;autoDue=now}
 if(force||now>=autoDue&&now-manualAudioAt>1250&&(spokenAudio.paused||spokenAudio.ended)&&!synth?.speaking){playPrompt(p,force)}
 const countdown=(!spokenAudio.paused&&!spokenAudio.ended)||synth?.speaking?'♪ Playing':'↻ '+Math.max(0,Math.ceil((autoDue-now)/1000))+'s · L';if($('replay').textContent!==countdown)$('replay').textContent=countdown
}

function showFeedback(text,bad=false,secs=1.1){const el=$('feedback');el.textContent=text;el.classList.toggle('bad',bad);el.classList.add('show');feedbackUntil=clock+secs}
let particles=[],projectiles=[];const glowGeo=new T.SphereGeometry(.065,9,6),particleGeo=new T.IcosahedronGeometry(.045,0),ringGeo=new T.TorusGeometry(.1,.015,5,26);
const puffGeo=new T.PlaneGeometry(.5,.5);
function impact(pos,color,good){
 if(particles.length>170)return;
 for(let i=0;i<(good?28:13);i++){let m=new T.MeshBasicMaterial({color:i%4===0?0xfff0bc:color,transparent:true,opacity:1,depthWrite:false}),p=new T.Mesh(particleGeo,m);p.position.copy(pos);p.scale.set(random(.25,.7),random(.8,2.8),random(.25,.7));scene.add(p);let life=random(.25,.6);let v=new T.Vector3(random(-3.1,3.1),random(.6,4.2),random(-2.4,2.4));p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());particles.push({m:p,v,life,max:life,kind:'spark'})}
 let ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false}));ring.position.copy(pos);scene.add(ring);particles.push({m:ring,v:new T.Vector3(),life:.44,max:.44,kind:'ring'});
 for(let i=0;i<3;i++){let p=new T.Mesh(puffGeo,new T.MeshBasicMaterial({map:i===0?flashTexture:puffTexture,color:i===0?color:0xbac7c4,transparent:true,opacity:.6,depthWrite:false,blending:i===0?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide}));p.position.copy(pos).add(new T.Vector3(random(-.18,.18),random(-.08,.17),random(-.10,.10)));scene.add(p);let life=i===0?.18:random(.48,.84);particles.push({m:p,v:new T.Vector3(random(-.24,.24),random(.3,.8),random(-.2,.2)),life,max:life,kind:i===0?'bloom':'dust'})}
}
let touchShot=false;
function launch(start,end,t,gen){
 const type=types[settings.weapon],color=type.energy,body=new T.Mesh(glowGeo,new T.MeshBasicMaterial({color}));body.position.copy(start);scene.add(body);
 const tracer=new T.Line(new T.BufferGeometry().setFromPoints([start,start]),new T.LineBasicMaterial({color,transparent:true,opacity:.88}));scene.add(tracer);
 projectiles.push({m:body,line:tracer,start:start.clone(),end:end.clone(),t:0,duration:clamp(start.distanceTo(end)/95,.12,.27),target:t,gen,color,curve:touchShot||lastPointerKind==='touch'||lastPointerKind==='pen'?0:type.curve})
}
function marker(pos,bad=false){let v=pos.clone().project(camera),m=$('hitMarker');m.style.left=(v.x*.5+.5)*100+'%';m.style.top=(-v.y*.5+.5)*100+'%';m.classList.toggle('bad',bad);m.classList.remove('show');void m.offsetWidth;m.classList.add('show');hitUntil=clock+.26}
async function callApi(path,body){
 let options=body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'};let res=await fetch((location.pathname.startsWith('/wordrange/')?'/wordrange-api/':'/api/')+path,options),data=await res.json();if(!res.ok||!data.ok)throw Object.assign(Error(data.error||'Online service unavailable'),{status:res.status});return data;
}
// Small-room multiplayer. The server owns the common clock, results, shield/respawn and score.
function isLiveMode(v){return ['race','fight','battle'].includes(v)}
function isFighting(){return !!liveSession&&liveSession.mode!=='race'}
function isArena(){return !!liveSession}
function isBattle(){return liveSession?.mode.startsWith('battle')}
function liveModeName(mode=liveSession?.mode){return mode==='fight'?'FIGHTING':mode==='race'?'LIVE RACE':mode?.includes('-team')?'TEAM BATTLE':'WORD BATTLE'}
function roomPace(){return liveState?.pace||(!rankedRun?settings.speed:1)}
let boardFingerprint='',battlePhaseKey='',battleDeadline=0,battleQuestionKey='',votePending=null;
const BATTLE_MODES={match:['Translation','อังกฤษ → ไทย','เลือกคำแปลภาษาไทย'],reverse:['Thai → English','ไทย → อังกฤษ','เลือกคำภาษาอังกฤษ'],synonym:['Synonyms','คำเหมือน','เลือกคำที่มีความหมายใกล้เคียง'],antonym:['Antonyms','คำตรงข้าม','เลือกคำที่มีความหมายตรงข้าม'],spelling:['Spelling','สะกดคำ','เลือกคำที่สะกดถูกต้อง'],sentence:['Fill the gap','เติมคำ','เลือกคำให้เหมาะกับประโยค'],listen:['Listening','ฟังเสียง','ฟังแล้วเลือกความหมายภาษาไทย']};
const battleVoting=()=>!!(liveSession&&liveState?.battle?.phase==='vote');
function hideBattleUI(){$('battleVote').hidden=true;$('battleChoices').hidden=true;$('app').classList.remove('battle-voting','battle-round');battlePhaseKey='';battleQuestionKey='';votePending=null}
function showBattleVote(b){
 const panel=$('battleVote'),visible=!paused&&playing&&battleVoting();panel.hidden=!visible;$('app').classList.toggle('battle-voting',visible);if(!visible)return;
 const remaining=Math.max(0,battleDeadline-Date.now());$('battleVoteTime').textContent=Math.ceil(remaining/1000)+'s';$('battleVoteProgress').style.width=clamp(remaining/b.duration_ms*100,0,100)+'%';
 const result=b.result,mode=BATTLE_MODES[b.task]||BATTLE_MODES.match;$('battleVoteResult').textContent='ROUND '+b.number+' / '+b.stages+' · '+mode[0];$('battleVoteAnswer').textContent=(result?.solved||0)+' / '+(result?.questions||0)+' · คำถามที่ตอบสำเร็จทั้งห้อง';$('battleVoteMeaning').textContent='รอบถัดไป 3 นาที · Next round: 3 min';
 const vote=b.myVote,counts=b.votes||{},modes=b.modes||Object.keys(BATTLE_MODES),total=Object.values(counts).reduce((a,c)=>a+c,0);
 $('battleVotesStatus').textContent=votePending?.id===b.id?'กำลังส่งโหวต… · Sending vote':vote?'โหวตแล้ว · เปลี่ยนได้ก่อนหมดเวลา':total?'รวม '+total+' โหวต':'ถ้าไม่เลือก ระบบจะสุ่ม';
 if($('battleVoteModes').dataset.round!==b.id){const box=$('battleVoteModes');box.dataset.round=b.id;box.replaceChildren();for(const [task,[en,th]] of Object.entries(BATTLE_MODES)){let button=cell('button','vote-mode');button.type='button';button.dataset.task=task;button.append(cell('strong','',en),cell('span','',th),cell('small','vote-count','0 โหวต'));box.append(button)}}
 for(const button of $('battleVoteModes').children){const task=button.dataset.task,count=counts[task]||0;button.disabled=!modes.includes(task)||remaining<=0||!!votePending;button.classList.toggle('selected',task===vote||votePending?.task===task);button.setAttribute('aria-pressed',String(task===vote));button.querySelector('.vote-count').textContent=count+' โหวต'+(task===vote?' · คุณ':'')}
}
function voteBattle(task){const b=liveState?.battle;if(!battleVoting()||paused||votePending||!b.modes.includes(task)||Date.now()>=battleDeadline)return;votePending={id:b.id,task};showBattleVote(b);queueLiveAction({kind:'vote',task,roundId:b.id}).then(({result})=>{if(votePending?.id!==b.id)return;votePending=null;if(battleVoting())showBattleVote(liveState.battle)}).catch(()=>{if(votePending?.id===b.id)votePending=null;if(battleVoting())showBattleVote(liveState.battle)})}
$('battleVoteModes').addEventListener('click',e=>{let button=e.target.closest('[data-task]');if(button)voteBattle(button.dataset.task)});
function applyBattlePhase(state){
 const b=state.battle;if(!b)return;battleDeadline=Date.now()+b.remaining_ms;
 if(b.id!==battleQuestionKey){battleQuestionKey=b.id;stopSpeech();resetAutoSpeech()}
 const key=b.number+':'+b.phase;if(key===battlePhaseKey)return;const old=battlePhaseKey;battlePhaseKey=key;votePending=null;
 if(b.phase==='vote'){firePointer=null;fireHeld=false;keys={};joy.set(0,0);$('knob').style.transform='';setGuard(false);setScope(false);releaseMouseLock();stopSpeech()}
 else{$('battleVote').hidden=true;$('app').classList.remove('battle-voting');if(old&&mouseDesktop()&&lastPointerKind==='mouse'&&!paused){setMouseMode(true);liveNotice('ROUND '+b.number+' · คลิกสนามเพื่อจับเมาส์')}}
}
function updateBattlePrompt(b){$('app').classList.add('battle-round');$('battleChoices').hidden=true;
 const remaining=Math.max(0,battleDeadline-Date.now());$('progressPrompt').textContent=formatTime(remaining);$('progressBar').style.width=clamp(remaining/b.duration_ms*100,0,100)+'%';
 if(b.phase==='vote'){$('modeBadge').textContent='ROUND '+b.number+' · VOTING';$('question').textContent='Next round';$('instruction').textContent='โหวตโหมดถัดไป';$('replay').hidden=true;showBattleVote(b);return}
 $('battleVote').hidden=true;$('app').classList.remove('battle-voting');const mode=BATTLE_MODES[b.task]||BATTLE_MODES.match;
 $('modeBadge').textContent='ROUND '+b.number+'/'+b.stages+' · '+mode[0].toUpperCase();$('question').textContent=b.question;$('instruction').textContent=mode[2]+' · เดินหาเป้า';$('replay').hidden=false;
}

function liveSelf(){return liveState?.players.find(p=>p.id===liveSession?.id)}
function liveNotice(message){$('matchToast').textContent=message;$('matchToast').hidden=false;clearTimeout(liveToastTimer);liveToastTimer=setTimeout(()=>$('matchToast').hidden=true,2600)}
function renderMatchRows(el,state){el.replaceChildren();if(!state)return;
 if(state.teams?.length){let summary=cell('div','team-total');for(const team of state.teams){let v=cell('span',team.team===0?'azure':'ember',team.name+' '+team.score);summary.append(v)}el.append(summary)}
 for(const [i,p] of state.players.entries()){let r=cell('div','live-row'+(p.id===liveSession?.id?' mine':'')+(!p.online?' offline':'')+(p.team===0?' azure':p.team===1?' ember':''));r.append(cell('span','live-place',i===0?'♛':String(i+1)),cell('span','live-name',p.name+(p.id===liveSession?.id?' · YOU':'')+(!p.online?' · offline':'')+(state.mode==='fight'?'':' · '+(p.words||0)+'W')),cell('strong','',p.score.toLocaleString()));el.append(r)}
}
function liveStatLabels(fight=false){$('scoreLabel').textContent=fight&&!isBattle()?'ELIMS':'SCORE';$('streakLabel').textContent=fight?'SHIELD':'STREAK';$('roundLabel').textContent=fight&&!isBattle()?'DEATHS':'WORDS';$('accLabel').textContent='ACCURACY'}
function updateLiveHUD(state){if(!state||!liveSession)return;const me=liveSelf();if(!me)return;
 $('liveTitle').textContent=liveModeName();$('liveConnection').textContent=state.active+' human'+(state.active===1?'':'s')+(state.bots?' + '+state.bots+' bots':'')+' · '+(state.status==='waiting'?'Waiting for players':state.status==='countdown'?'Get ready':state.status==='running'?'LIVE':'Finished')+' · '+state.pace+'×';
 const fp=JSON.stringify([state.teams,state.players.map(p=>[p.id,p.online,p.score,p.words,p.team])]);if(fp!==boardFingerprint){boardFingerprint=fp;renderMatchRows($('liveScores'),state)}
 $('score').textContent=String(me.score).padStart(3,'0');$('streak').textContent=isFighting()?me.hp+'%':'×'+(me.words||0);$('round').textContent=String(state.mode==='fight'?me.deaths:me.words||0).padStart(2,'0');$('accuracy').textContent=me.shots?Math.round(me.correct/me.shots*100)+'%':'—';$('streak').style.color=isFighting()&&me.hp<35?'#ff977d':'';
}
function updateLivePrompt(){if(!liveSession||!liveState)return;let me=liveSelf(),status=liveState.status,now=Date.now();$('modeBadge').textContent=liveModeName();
 if(status==='waiting'||status==='countdown'){
  $('battleChoices').hidden=true;$('battleVote').hidden=true;$('progressPrompt').textContent=liveState.active+'/8';$('question').textContent=status==='waiting'?'Waiting for players…':'Starts in '+Math.max(0,Math.ceil((liveDeadline-now)/1000));$('instruction').textContent=status==='waiting'?'ชวนเพื่อนเข้าห้อง · Share the link':'เตรียมตัว · Get ready';$('replay').hidden=true;$('progressBar').style.width='0%';return
 }
 if(isBattle()&&liveState.battle){updateBattlePrompt(liveState.battle);return}
 $('progressPrompt').textContent=formatTime(Math.max(0,liveDeadline-now));$('question').textContent=me?.respawn?'Respawning…':liveState.mode==='fight'?'ALPINE ARENA':isBattle()?'MIXED LANGUAGE CHALLENGES':'MATCH THE WORD PAIR';
 $('instruction').textContent=me?.respawn?'เกิดใหม่โดยอัตโนมัติ':liveState.mode==='fight'?'ยิงคู่แข่ง · Highest eliminations wins':(isBattle()?'โจทย์สุ่ม 7 แบบ · ตอบถูก +100 · คู่แข่ง +50':'ยิงคู่ศัพท์ที่แปลตรงกัน +100')+' · '+(PACKS.find(p=>p.id===liveState.pack)?.en||'All words');
 if((isBattle()||liveState.mode==='race')&&!me?.respawn){const aim=activeAudioBoard||focusedWord();if(aim){let types={match:'แปลคำ',reverse:'ไทย → EN',spelling:'สะกดคำ',sentence:'เติมประโยค',synonym:'คำเหมือน',antonym:'คำตรงข้าม',listen:'ฟังเสียง'};$('question').textContent=aim.question||aim.word;$('instruction').textContent=(types[aim.task]||'คำแปล')+' · '+(aim.hint?aim.hint+' · ':'')+(aim.answer||aim.thai)+' · +100';}}
 $('replay').hidden=liveState.mode==='fight';if(!activeAudioBoard)$('replay').textContent='▶ Listen · L';$('progressBar').style.width=clamp(isFighting()?me?.hp||0:(liveDeadline-now)/180000*100,0,100)+'%';
}
const radar=$('radarCanvas').getContext('2d');
function drawRadar(){if(!liveState||!liveSession||!radar)return;let w=128,h=144;radar.clearRect(0,0,w,h);radar.fillStyle='#0d222d';radar.fillRect(0,0,w,h);let point=(x,z)=>[(x-ARENA.minX)/(ARENA.maxX-ARENA.minX)*w,(z-ARENA.minZ)/(ARENA.maxZ-ARENA.minZ)*h];radar.fillStyle='#50646a';for(const b of ARENA.blocks){const [x,z]=point(b.x-b.w/2,b.z-b.d/2);radar.fillRect(x,z,b.w/26*w,b.d/29*h)}for(const t of liveState.targets||[]){let [x,z]=point(t.x,t.z);radar.fillStyle='#f0cb7a';radar.beginPath();radar.arc(x,z,t.letter?3.9:3.1,0,Math.PI*2);radar.fill();}const [x,z]=point(playerX,playerZ);radar.fillStyle='#9df8db';radar.save();radar.translate(x,z);radar.rotate(-yaw);radar.beginPath();radar.moveTo(0,-6);radar.lineTo(4,5);radar.lineTo(-4,5);radar.closePath();radar.fill();radar.restore()}
function applyLiveState(state,first=false){if(!liveSession||state.room!==liveSession.room)return;let oldStatus=liveStatusNow,oldMe=liveSelf();liveState=state;liveAmmoReceivedAt=Date.now();liveStatusNow=state.status;liveDeadline=Date.now()+state.remaining_ms;const me=liveSelf();
 if(!me){liveNotice('Session ended. Rejoin from menu.');finishLiveMatch(true);return}
 if(first||me.spawn!==liveSpawnNo){liveSpawnNo=me.spawn;firePointer=null;fireHeld=false;playerX=me.x;playerZ=me.z;yaw=me.yaw;pitch=0;keys={};joy.set(0,0);centerAim();if(!first&&isFighting())liveNotice('Respawn · shield active')}
 else if(Math.hypot(playerX-me.x,playerZ-me.z)>2.8){playerX=me.x;playerZ=me.z}
 liveWorld.sync(state,liveSession.id);if(isBattle()&&state.status==='running')applyBattlePhase(state);updateLiveHUD(state);updateUtility();
 if(oldMe&&me.hp<oldMe.hp&&isFighting()){$('flash').classList.add('bad');$('flash').style.opacity='.5';flashUntil=clock+.32;if(me.hp===0){setGuard(false);setScope(false);liveNotice('Eliminated · respawn in 3 seconds')}}
 for(const ev of state.events){if(ev.n<=liveEventNo)continue;liveEventNo=ev.n;if(ev.from!==liveSession.id&&['tag','word','wrong','eliminate','slash','block','deflect'].includes(ev.kind))liveWorld.fire(ev.from,ev.kind);if(ev.kind==='deflect'&&ev.to===liveSession.id){deflectUntil=clock+.7;showFeedback('✦ AUTO PARRY · ปัดกระสุนอัตโนมัติ',false,.7);tone(560,.18,0,.12,'triangle',230)}if(ev.kind==='utility'){if(ev.kind&&ev.type==='burst')noiseBurst(.23,.13,1200);else if(ev.type==='flash')tone(1040,.12,0,.08);else noiseBurst(.25,.08,500)}if(ev.kind==='block'&&ev.to===liveSession.id){deflectUntil=clock+.42;showFeedback('✦ BLOCKED · ป้องกันสำเร็จ');tone(420,.14,0,.11,'triangle',190)}if(ev.kind==='eliminate'){if(ev.from!==liveSession.id&&ev.to!==liveSession.id)liveNotice(ev.fromName+' eliminated '+ev.toName)}else if(ev.kind==='word'&&ev.from!==liveSession.id&&!isTouchHUD())liveNotice(ev.fromName+' claimed '+ev.word+' +100')}
 updateAmmoHUD();
 if(first||oldStatus!=='running'&&state.status==='running'){
  if(state.status==='running')liveNotice('MATCH START · เริ่มแข่งขัน');
 }
 if(state.status==='finished'){finishLiveMatch(false);return}
 updateLivePrompt();
 const done=livePending.filter(p=>state.last_action>=p.action.seq);livePending=livePending.filter(p=>state.last_action<p.action.seq);for(const p of done){p.resolve({state,me,result:state.action_results?.find(r=>r.seq===p.action.seq)||(state.last_action===p.action.seq?state.last_result:null)||{ok:false,kind:'miss'}})}
}
function scheduleLive(delay=530){clearTimeout(liveTimer);if(liveSession)liveTimer=setTimeout(pollLive,delay)}
async function pollLive(){if(!liveSession||liveInFlight)return;const session=liveSession,g=liveGeneration;liveInFlight=true;const sentAt=performance.now();
 let body={mode:session.mode,room:session.room,id:session.id,token:session.token,x:playerX,z:playerZ,yaw,weapon:settings.weapon,guard:guarding,focus:scopeActive};if(livePending.length)body.actions=livePending.map(p=>p.action);
 try{let state=await callApi('live/sync',body);if(liveSession!==session||g!==liveGeneration)return;applyLiveState(state)}
 catch(e){if(liveSession!==session||g!==liveGeneration)return;$('liveConnection').textContent='Reconnecting · กำลังเชื่อมต่ออีกครั้ง';if([401,410].includes(e.status)){liveNotice('Room ended · Please rejoin');finishLiveMatch(true)}}
 finally{if(g===liveGeneration){liveInFlight=false;if(liveSession)scheduleLive(livePending.length?15:document.hidden?1600:liveStatusNow==='running'?Math.max(35,(moving>.05?125:210)-(performance.now()-sentAt)):350)}}
}
function queueLiveAction(action){if(!liveSession||livePending.length>=8||liveStatusNow!=='running')return Promise.reject(Error('Match not ready'));return new Promise((resolve,reject)=>{action.seq=Math.max(liveState.last_action||0,livePending.at(-1)?.action.seq||0)+1;action.gear=settings.weapon;action.focus=scopeActive;livePending.push({action,resolve,reject,when:Date.now()});if(!liveInFlight)scheduleLive(0)})}
function hideLiveVisuals(){hideBattleUI();fireHeld=false;$('utilityDock').hidden=true;$('app').classList.remove('utilities');$('utilityFlash').style.opacity='0';$('smokeScreen').style.opacity='0';setGuard(false);liveWorld.clear();renderer.shadowMap.needsUpdate=true;$('miniRadar').hidden=true;boardFingerprint='';$('livePanel').hidden=true;$('exitMatchMenu').hidden=true;$('matchToast').hidden=true;document.getElementById('app').classList.remove('live-mode');liveStatLabels(false);$('streak').style.color='';$('resultScore').hidden=false;$('resultGrid').hidden=false;$('matchResults').hidden=true;$('result').querySelector('h1').textContent='Range Report';targetRoot.visible=true}
function stopLive(leave=true,keepState=false){
 hideBattleUI();resetAutoSpeech();stopSpeech();
 const session=liveSession;liveGeneration++;clearTimeout(liveTimer);liveTimer=null;liveInFlight=false;for(const p of livePending)p.reject(Error('Session ended'));livePending=[];fireHeld=false;$('utilityDock').hidden=true;$('app').classList.remove('utilities');$('utilityFlash').style.opacity='0';$('smokeScreen').style.opacity='0'
 if(session&&leave)callApi('live/leave',{mode:session.mode,room:session.room,id:session.id,token:session.token}).catch(()=>{});
 liveSession=null;if(!keepState)liveState=null;liveStatusNow='waiting';liveEventNo=0;liveSpawnNo=0;liveResultWait=false;rankBusy=false;
}
function finishLiveMatch(disconnected=false){paused=true;releaseMouseLock();
 if(!liveSession)return;setScope(false);const state=liveState,me=liveSelf(),fight=liveState?.mode==='fight';
 $('result').querySelector('h1').textContent=disconnected?'Connection ended':'Match Results';
 $('resultScore').hidden=true;$('resultGrid').hidden=true;$('matchResults').hidden=false;renderMatchRows($('matchResults'),state);
 $('rankedResult').textContent=disconnected?'ห้องถูกตัดการเชื่อมต่อ · Rejoin to play again':((state?.teams?.length?(state.teams[0].score===state.teams[1].score?'Draw! ':state.teams[me?.team]?.score===Math.max(...state.teams.map(t=>t.score))?'Team victory! ':''):(state?.players[0]?.id===me?.id?'Winner! ':''))+(fight?'Eliminations: ':'Score: ')+(me?.score||0)+' · '+(fight?'Deaths: '+(me?.deaths||0):'Words: '+(me?.words||0)+' · PvP: '+(me?.tags||0)));
 $('reviewList').replaceChildren();$('resultBoard').hidden=true;$('again').textContent='Join next match';$('backMenu').textContent='Back to menu';
 playing=false;paused=true;generation++;stopSpeech();stopLive(false,true);$('miniRadar').hidden=true;$('livePanel').hidden=true;$('menu').classList.add('hidden');$('leaderboard').classList.add('hidden');$('result').classList.remove('hidden');clearTargets();
}
async function startLive(){
 let name=$('liveName').value.trim();if(name.length<2){$('connectionNote').textContent='กรอกชื่อเล่นอย่างน้อย 2 ตัวอักษร';$('liveName').focus();return}
 
 const mode=selectedPlay==='battle'?'battle'+($('battleTeams').value==='team'?'-team':'')+($('battleBots').value==='yes'?'-bots':''):selectedPlay;stopLive(true);unlockSpeech();hideLiveVisuals();rankedRun=null;rankComplete=false;rankExpired=false;rankBusy=false;$('start').disabled=true;$('again').disabled=true;$('start').textContent='JOINING…';$('connectionNote').textContent='';
 try{
  const state=await callApi('live/join',{mode,name,operator:settings.operator,weapon:settings.weapon,pack:$('livePack').value,pace:settings.speed});liveSession={mode,room:state.room,id:state.me,token:state.token,questions:state.questions};liveState=null;liveGeneration++;liveEventNo=state.events.at(-1)?.n||0;liveSpawnNo=0;liveStatusNow='waiting';liveResultWait=false;
  generation++;round=score=streak=correct=shots=misses=0;review=[];settings.mode='meaning';settings.motion='pop';settings.level='all';current=null;roundWords=[];clearTargets();
  liveWorld.toggleFight(true);renderer.shadowMap.needsUpdate=true;liveStatLabels(mode!=='race');$('miniRadar').hidden=false;$('livePanel').hidden=false;$('livePanel').classList.remove('expanded');$('livePanel').classList.add('collapsed');$('collapseLive').textContent='+';$('exitMatchMenu').hidden=false;document.getElementById('app').classList.add('live-mode');$('result').classList.add('hidden');$('menu').classList.add('hidden');$('leaderboard').classList.add('hidden');$('resume').hidden=true;playing=true;paused=false;transitioning=false;pendingAdvance=false;keys={};joy.set(0,0);setScope(false);lastShot=-99;resetMagazines();applyLiveState(state,true);scheduleLive(180);
  try{localStorage.setItem('wordrange-live-name',name)}catch{}
 }catch(e){$('connectionNote').textContent=e.message||'Unable to join room.';$('rankedResult').textContent=e.message||'Unable to join room.';if(!$('menu').classList.contains('hidden')){}else{$('result').classList.add('hidden');$('menu').classList.remove('hidden')}}
 finally{$('start').disabled=false;$('again').disabled=false;$('start').textContent='JOIN PUBLIC MATCH'}
}
function leaveLiveToMenu(){paused=true;releaseMouseLock();stopLive(true);playing=false;paused=true;generation++;clearTargets();setScope(false);hideLiveVisuals();$('result').classList.add('hidden');$('menu').classList.remove('hidden');$('resume').hidden=true;$('again').textContent='Play again';$('backMenu').textContent='Change training';makeTargets(WORDS[0],true);playerX=0;playerZ=5.6;yaw=0;pitch=-.003}
$('leaveLive').addEventListener('click',leaveLiveToMenu);$('exitMatchMenu').addEventListener('click',leaveLiveToMenu);
function toggleLiveBoard(){let panel=$('livePanel'),open=!panel.classList.contains('expanded');panel.classList.toggle('expanded',open);panel.classList.toggle('collapsed',!open);$('collapseLive').textContent=open?'−':'+'}
$('collapseLive').addEventListener('click',toggleLiveBoard);
try{$('liveName').value=localStorage.getItem('wordrange-live-name')||localStorage.getItem('wordrange-ranked-name')||''}catch{}
window.addEventListener('pagehide',()=>{if(liveSession){let a=liveSession;fetch((location.pathname.startsWith('/wordrange/')?'/wordrange-api/':'/api/')+'live/leave',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode:a.mode,room:a.room,id:a.id,token:a.token}),keepalive:true}).catch(()=>{})}});
async function finishShot(p){
 if(p.m&&p.line){scene.remove(p.m,p.line);p.m.material.dispose();p.line.material.dispose();p.line.geometry.dispose()}
 if(p.gen!==generation||!playing||transitioning||p.kind==='pvp'||p.kind==='cosmetic')return;
 let t=p.target;if(t&&!targets.includes(t))return;let good=!!t?.answer,delta=0;
 if(rankedRun){rankBusy=true;let gen=generation,old=score,state;
  try{state=await callApi('answer',{id:rankedRun.id,token:rankedRun.token,seq:shots,round,choice:t?t.item.word:null});if(gen!==generation||!playing)return;good=state.round>round;score=state.score;streak=state.streak;shots=state.shots;correct=state.correct;rankComplete=state.finished;rankDeadline=Date.now()+state.remaining_ms;delta=score-old;}
  catch(e){if(gen!==generation||!playing)return;if(e.status===410){rankExpired=true;endGame();return}showFeedback('Online response unavailable · shoot again',true,2.2);return}finally{rankBusy=false}
 }else{
  if(good){correct++;streak++;delta=100+Math.min(streak-1,10)*15;score+=delta}else{streak=0;misses++}
 }
 if(good&&!transitioning){transitioning=true;if(t){t.hit=1;t.light.material=statusHit;t.fall=0}impact(p.end,p.color,true);marker(p.end);hitSound(true);showFeedback('✓ '+current.word+' · '+current.thai+'  +'+delta,false,1.5);flashUntil=clock+.22;$('flash').classList.remove('bad');$('flash').style.opacity='.45';crosshair.classList.add('hit');updateStats();
  if(settings.audio)speakWord(current.word);let token=generation;setTimeout(()=>{if(token===generation&&playing&&!paused){advance()}else if(token===generation&&playing){pendingAdvance=true}},rankedRun?720:920/settings.speed);
 }else if(!transitioning){if(!review.some(r=>r.word===current.word))review.push(current);if(t){t.hit=-1;t.light.material=statusWrong;impact(p.end,0xf18971,false);marker(p.end,true);showFeedback('✗ '+t.label+' · Try again',true,1.05);setTimeout(()=>{if(targets.includes(t)&&t.hit<0){t.hit=0;t.light.material=statusOff}},475)}else{showFeedback('Miss · Try a word target',true);impact(p.end,0xf5dca1,false)}
 hitSound(false);$('flash').classList.add('bad');$('flash').style.opacity='.34';flashUntil=clock+.18;updateStats();}
}
function shootFight(ndc){
 if(!liveSession||battleVoting()||liveStatusNow!=='running'||liveSelf()?.respawn||liveSelf()?.blinded||livePending.length>=8||clock-lastShot<types[settings.weapon].cool||!consumeRound())return;
 ensureAudio();lastShot=clock;recoilVel+=8.5;recoil=Math.min(recoil+.30,.9);muzzleUntil=clock+.095;shotSound();
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);raycaster.setFromCamera(ndc,camera);
 let hits=raycaster.intersectObjects([...(isFighting()?liveWorld.hitObjects():[]),...liveWorld.wordHits()],false).filter(h=>{let word=h.object.userData.liveWord,id=h.object.userData.livePlayer;if(word){let t=liveWorld.words.get(word)?.data;return t&&Math.hypot(t.x-playerX,t.z-playerZ)<=(isBattle()?9:20)&&arenaSegmentOpen(playerX,playerZ,t.x,t.z)}let r=liveWorld.find(id);return r&&arenaSegmentOpen(playerX,playerZ,r.root.position.x,r.root.position.z)});
 const hit=hits[0],word=hit?.object.userData.liveWord,id=hit?.object.userData.livePlayer,end=hit?.point.clone()||raycaster.ray.at(24,new T.Vector3()),start=muzzle.getWorldPosition(new T.Vector3());launch(start,end,null,generation);projectiles.at(-1).kind='pvp';
 if(renderer.software&&!scopeActive)impact(start,types[settings.weapon].energy,false);
 
 if(id&&liveSelf()?.team!=null&&liveWorld.find(id)?.data.team===liveSelf().team)showFeedback('Teammate · Same team',true,.9);
 let g=liveGeneration;queueLiveAction({kind:word?'word':'shot',target:word||id}).then(a=>{if(g!==liveGeneration||!playing)return;let k=a.result.kind;
   if(a.result.ok){impact(end,0x84ead0,true);marker(end);hitSound(true);showFeedback(k==='word'?'✓ '+a.result.word+' · '+(a.result.solution||a.result.thai)+' +100':k==='eliminate'?'✓ Elimination +'+(isBattle()?50:1):'✓ Shield hit',false,1.4);if(k==='word'&&settings.audio&&!isBattle()){manualAudioAt=performance.now();speakWord(a.result.word);autoDue=performance.now()+5200}}
   else if(k==='wrong'){marker(end,true);hitSound(false);showFeedback(isBattle()?'✗ '+(a.result.choice||'')+' · ลองข้ออื่น −25':'✗ '+a.result.word+' · '+(a.result.solution||a.result.thai)+' · −25',true,1.7)}else if(k==='retry')showFeedback('ลองคำตอบข้ออื่น · Try another choice',true,.85);else if(k==='claimed')showFeedback('Target already claimed · เป้าถูกแย่งแล้ว',true,.95);else if(k==='deflect')showFeedback('✦ DEFLECTED · ดาบปัดกระสุน',true,.7);else if(k==='smoke')showFeedback('SMOKE · ถูกควันบดบัง',true,.7);else if(word||id)showFeedback('No hit · move closer',true,.75)
 }).catch(()=>{});updateAmmoHUD();
}
function shoot(ndc=lastAim){
 if(battleVoting())return;if(settings.weapon===3){slash(ndc);return}
 if(scopeActive&&Math.hypot(ndc.x*innerWidth/2,ndc.y*innerHeight/2)>Math.min(innerWidth*.33,innerHeight*.35))return;
 if(!playing||paused)return;if(liveSession){if(liveStatusNow!=='running'||liveResultWait)return;shootFight(ndc);return}
 if(!playing||paused||clock-lastShot<types[settings.weapon].cool||!consumeRound())return;
 const cosmetic=transitioning||!!rankedRun&&(rankBusy||projectiles.some(p=>p.gen===generation&&p.kind!=='cosmetic'));
 ensureAudio();lastShot=clock;if(!rankedRun&&!liveSession)shots++;recoilVel+=8.5;recoil=Math.min(recoil+.30,.9);muzzleUntil=clock+.095;shotSound();camera.updateMatrixWorld(true);raycaster.setFromCamera(ndc,camera);let active=targets.filter(t=>t.rise>.8&&t.hit!==1).map(t=>t.ray);scene.updateMatrixWorld(true);let hits=raycaster.intersectObjects(active,false);let target=hits[0]?.object.userData.target||null;
 let end=hits[0]?.point.clone()||raycaster.ray.at(38,new T.Vector3());let start=muzzle.getWorldPosition(new T.Vector3());launch(start,end,cosmetic?null:target,generation);if(cosmetic)projectiles.at(-1).kind='cosmetic';updateAmmoHUD();
 // Short luminous muzzle puff and tiny camera kick.
 if(renderer.software&&!scopeActive)impact(start,types[settings.weapon].energy,false);updateStats()
}
function updateStats(){if(isArena())return; $('score').textContent=String(score).padStart(4,'0');$('streak').textContent='×'+streak;$('round').textContent=String(Math.min(round+1,roundWords.length||15)).padStart(2,'0');$('accuracy').textContent=shots?Math.round(correct/shots*100)+'%':'—';$('progressPrompt').textContent=Math.min(round+1,roundWords.length||15)+' / '+(roundWords.length||15)+(rankedRun?' · '+formatTime(Math.max(0,rankDeadline-Date.now())):'');$('progressBar').style.width=(Math.min(round+1,roundWords.length||15)/(roundWords.length||15)*100)+'%'; }
function setPrompt() {
 const mode=settings.mode, labels={listen:'LISTEN & SELECT',meaning:'THAI → ENGLISH',translate:'ENGLISH → THAI',sentence:'FILL THE GAP'};
 $('modeBadge').textContent=liveSession?'LIVE RACE · TH → EN':rankedRun?'DAILY RANKED · TH → EN':labels[mode];$('rangeTag').textContent=rankedRun?'ONLINE RANKED':settings.pack==='all'?'ALPINE RANGE':(PACKS.find(p=>p.id===settings.pack)?.en||'ALPINE RANGE').toUpperCase();$('rankTimer').hidden=!rankedRun;$('motionTag').textContent={pop:'POP-UP',rush:'APPROACH',mix:'MIXED'}[settings.motion];
 if(mode==='listen'){$('question').textContent='Listen carefully';$('instruction').textContent='ฟังเสียง แล้วเลือกคำที่ได้ยิน'}
 if(mode==='meaning'){$('question').textContent=current.thai;$('instruction').textContent='Choose the English word'}
 if(mode==='translate'){$('question').textContent=current.word;$('instruction').textContent='เลือกความหมายภาษาไทย'}
 if(mode==='sentence'){$('question').textContent=current.sentence;$('instruction').textContent='Hint: '+current.thai}
 $('replay').textContent=mode==='sentence'?'▶ Sentence':'▶ Listen';$('replay').hidden=false;
}
let pendingAdvance=false;
function nextRound(){
 generation++;transitioning=false;current=roundWords[round];roundTime=0;makeTargets(current);setPrompt();updateStats();resetAutoSpeech();updateAutoSpeech(performance.now(),true);
}
function advance(){if(!playing)return;round++;if(round>=roundWords.length){if(liveSession){liveResultWait=true;transitioning=false;clearTargets();current=null;updateLivePrompt()}else endGame()}else nextRound()}
function formatTime(ms){let sec=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}
async function startGame(){
 ensureAudio();if(isLiveMode(selectedPlay)){await startLive();return}if(selectedPlay==='ranked'&&settings.weapon===3){settings.weapon=0;buildWeapon()}if(liveSession)stopLive(true);hideLiveVisuals();$('again').textContent='Play again';$('backMenu').textContent='Change training';$('connectionNote').textContent='';
 if(selectedPlay==='ranked'){
  let name=$('playerName').value.trim();if(name.length<2){$('connectionNote').textContent='Enter a nickname with at least 2 characters.';$('playerName').focus();return}
  $('start').disabled=true;$('again').disabled=true;$('start').textContent='CONNECTING…';
  unlockSpeech();try{rankedRun=await callApi('start',{player:name});rankDeadline=Date.now()+rankedRun.remaining_ms;rankComplete=false;rankExpired=false;settings.mode='meaning';settings.motion='mix';settings.level='all';roundWords=rankedRun.questions.map(x=>WORDS.find(w=>w.word===x.word));if(roundWords.some(w=>!w))throw Error('Daily word set unavailable');try{localStorage.setItem('wordrange-ranked-name',name)}catch{}}
  catch(e){$('connectionNote').textContent=e.message||'Unable to connect. Try Practice.';rankedRun=null;return}
  finally{$('start').disabled=false;$('again').disabled=false;$('start').textContent='START DAILY RANKED'}
 }else{rankedRun=null;rankComplete=rankExpired=false;settings.mode=$('modeSelect').querySelector('.active')?.dataset.mode||'listen';settings.motion=$('motionSelect').querySelector('.active')?.dataset.motion||'pop';settings.level=$('level').value;settings.pack=$('wordPack').value;let pool=packWords(WORDS,settings.pack,settings.level);if(!pool.length){$('connectionNote').textContent='No words at this level. Select another pack or level.';return}roundWords=shuffle(pool).slice(0,15)}
 setScope(false);rankBusy=false;round=score=streak=correct=shots=misses=0;review=[];generation++;paused=false;playing=true;transitioning=false;pendingAdvance=false;lastShot=-99;resetMagazines();playerX=0;playerZ=5.6;yaw=0;pitch=isPortrait()?.035:-.003;keys={};joy.set(0,0);centerAim();
 $('menu').classList.add('hidden');$('result').classList.add('hidden');$('leaderboard').classList.add('hidden');$('resume').hidden=true;nextRound();$('tutorial').classList.remove('hidden');setTimeout(()=>$('tutorial').classList.add('hidden'),5000);
}
function getBest(){try{return Number(localStorage.getItem('wordrange-best')||0)}catch{return 0}}
function endGame(){paused=true;releaseMouseLock();setScope(false);playing=false;paused=true;generation++;transitioning=false;stopSpeech();$('result').classList.remove('hidden');$('resultScore').textContent=score.toLocaleString();$('rankedResult').textContent=rankedRun?(rankComplete?'✓ Score verified and saved to online ranking':rankExpired?'Time expired · Complete all 15 questions to rank.':'Ranked run incomplete · Not posted.'):'Practice score · personal best on this device';$('resultBoard').hidden=!rankedRun;$('resultGrid').innerHTML='<div><small>Correct</small><strong>'+correct+'/'+roundWords.length+'</strong></div><div><small>Accuracy</small><strong>'+Math.round(correct/Math.max(1,shots)*100)+'%</strong></div><div><small>Shots</small><strong>'+shots+'</strong></div>';let best=rankedRun?getBest():Math.max(score,getBest());if(!rankedRun)try{localStorage.setItem('wordrange-best',best)}catch{}$('highScore').textContent='PERSONAL BEST · '+best;let r=$('reviewList');r.replaceChildren();let title=document.createElement('p');title.textContent=review.length?'Review these words':'Perfect vocabulary recall!';r.append(title);for(let w of review){let row=document.createElement('p'),b=document.createElement('b');b.textContent=w.word;row.append(b,' · '+w.thai);r.append(row)}}
function pauseGame(){$('battleVote').hidden=true;$('app').classList.remove('battle-voting');paused=true;releaseMouseLock();fireHeld=false;setGuard(false);setScope(false);paused=true;keys={};joy.set(0,0);$('knob').style.transform='';stopSpeech();$('menu').classList.remove('hidden');$('resume').hidden=!playing;$('start').textContent=isLiveMode(selectedPlay)?(liveSession?'JOIN NEW MATCH':'JOIN PUBLIC MATCH'):selectedPlay==='ranked'?'START DAILY RANKED':playing?'NEW TRAINING':'ENTER THE RANGE';if(rankedRun&&playing)$('connectionNote').textContent='Ranked timer continues while paused.';$('highScore').textContent='PERSONAL BEST · '+getBest()}
function resumeGame(){if(!playing)return;paused=false;$('menu').classList.add('hidden');if(pendingAdvance){pendingAdvance=false;advance()}else if(!transitioning){resetAutoSpeech();updateAutoSpeech(performance.now(),true)}}
function choosePlay(v){selectedPlay=v;$('practiceSettings').hidden=v!=='practice';$('rankedSettings').hidden=v!=='ranked';$('liveSettings').hidden=!isLiveMode(v);
 if(isLiveMode(v)){let fight=v==='fight',battle=v==='battle';$('battleSettings').hidden=!battle;$('livePackLabel').hidden=fight;$('liveModeTitle').textContent=fight?'Fighting · ยิงต่อสู้':battle?'Word Battle · แย่งเป้า + ต่อสู้':'Live Race · แย่งเป้าคำศัพท์';$('liveModeLabel').textContent=fight?'FIGHTING ARENA':battle?'WORD BATTLE':'LIVE RACE';$('liveModeDescription').textContent=fight?'ต่อสู้กับตัวละครผู้เล่นจริงในสนามเดียว ไม่มีทีม':battle?'3 รอบ × 3 นาที · เดินหาเป้าคำตอบที่สุ่มเกิดในสนาม · ทุกคนได้โจทย์เดียวกัน · โหวตเมื่อครบเวลา':'ทุกคนเห็นเป้าคู่คำศัพท์เดียวกัน ยิงคู่แปลถูกก่อนจะเคลม +100 คะแนน เป้าจะเกิดใหม่ทั้งห้อง';$('liveDurationMeta').textContent=battle?'3 × 03:00':'03:00';$('liveRuleMeta').textContent=battle?'1–8 WITH BOTS / 2–8 HUMAN':'2–8 PLAYERS'}
 $('playSelect').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.play===v));$('start').textContent=isLiveMode(v)?'JOIN PUBLIC MATCH':v==='ranked'?'START DAILY RANKED':'ENTER THE RANGE';if(playing)$('resume').hidden=liveSession?(v==='battle'?!liveSession.mode.startsWith('battle'):liveSession.mode!==v):!!rankedRun!==(v==='ranked')||isLiveMode(v)}
$('playSelect').addEventListener('click',e=>{let p=e.target.closest('[data-play]');if(p)choosePlay(p.dataset.play)});
try{$('playerName').value=localStorage.getItem('wordrange-ranked-name')||''}catch{}
function emptyRow(text){let r=document.createElement('div');r.className='empty-state';r.textContent=text;return r}
function cell(tag,cls,text){let el=document.createElement(tag);el.className=cls;el.textContent=text;return el}
async function fetchRankings(){
 let status=$('boardStatus');status.textContent='Refreshing…';try{let data=await callApi('leaderboard?scope='+boardScope);$('boardDate').textContent='Challenge · '+data.day+' (ICT)';$('livePlayers').textContent=data.active.length+' playing now';status.textContent='Ranked scores · ties by accuracy, then time';
 let rows=$('boardRows');rows.replaceChildren();if(!data.leaders.length)rows.append(emptyRow('ยังไม่มีผู้ทำสถิติ · Be the first!'));
 for(let [i,r] of data.leaders.entries()){let row=document.createElement('div');row.className='ranking-row';let name=cell('span','rank-name',r.player);name.append(cell('small','rank-detail',formatTime(r.duration_ms)+(boardScope==='all'?' · '+r.day:'')));row.append(cell('span','place',i===0?'♛':'#'+(i+1)),name,cell('strong','rank-score',r.score.toLocaleString()),cell('span','rank-accuracy',r.accuracy+'%'));rows.append(row)}
 let active=$('activeRows');active.replaceChildren();if(!data.active.length)active.append(emptyRow('No active competitors at the moment.'));for(let r of data.active){let row=document.createElement('div');row.className='active-row';row.append(cell('span','',r.player),cell('small','','Round '+Math.min(r.round+1,15)+'/15'),cell('b','',r.score));active.append(row)}
 }catch(e){status.textContent=e.message||'Online ranking unavailable. Practice still works.';$('livePlayers').textContent='Offline';}}
function openBoard(){if(liveSession){toggleLiveBoard();return}setScope(false);boardWasPlaying=playing&&!paused;if(boardWasPlaying){paused=true;releaseMouseLock();stopSpeech();keys={};joy.set(0,0)}$('leaderboard').classList.remove('hidden');fetchRankings();clearInterval(boardPoll);boardPoll=setInterval(fetchRankings,6000)}
function closeBoard(){clearInterval(boardPoll);boardPoll=null;$('leaderboard').classList.add('hidden');if(boardWasPlaying&&playing){paused=false;requestMouseLock();if(pendingAdvance){pendingAdvance=false;advance()}else if(!transitioning){resetAutoSpeech();updateAutoSpeech(performance.now(),true)}}boardWasPlaying=false}
for(let id of ['openBoard','menuBoard','resultBoard'])$(id).addEventListener('click',openBoard);
$('closeBoard').addEventListener('click',closeBoard);$('refreshBoard').addEventListener('click',fetchRankings);
$('leaderboard').addEventListener('click',e=>{let b=e.target.closest('[data-scope]');if(b){boardScope=b.dataset.scope;$('leaderboard').querySelectorAll('[data-scope]').forEach(x=>x.classList.toggle('active',x===b));fetchRankings()}});
choosePlay('practice');
$('modeSelect').addEventListener('click',e=>{let b=e.target.closest('[data-mode]');if(!b)return;settings.mode=b.dataset.mode;for(const btn of $('modeSelect').querySelectorAll('button'))btn.classList.toggle('active',btn===b);if(playing){$('resume').hidden=true;}})
$('motionSelect').addEventListener('click',e=>{let b=e.target.closest('[data-motion]');if(!b)return;settings.motion=b.dataset.motion;for(const btn of $('motionSelect').querySelectorAll('button'))btn.classList.toggle('active',btn===b);if(playing)$('resume').hidden=true;})
const packSelect=$('wordPack');
for(const p of PACKS){let o=document.createElement('option');o.value=p.id;o.textContent=p.en+' · '+p.th;$('livePack').append(o)}
// Fixed responsive sharpness and game pace: no user tuning required.
settings.speed=1;settings.graphics='auto';
function applyGraphics(){const mobile=matchMedia('(pointer:coarse)').matches;renderer.setPixelRatio(renderer.software?1:Math.min(devicePixelRatio||1,mobile?1.8:2));renderer.shadowMap.enabled=!renderer.software;sun.castShadow=!renderer.software;sun.shadow.mapSize.set(mobile?1536:2048,mobile?1536:2048);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;if(renderer.software)renderer.maxFps=30;renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)}
applyGraphics();

for(const p of PACKS){const o=document.createElement('option');o.value=p.id;o.textContent=p.en+' · '+p.th+' ('+packWords(WORDS,p.id).length+')';packSelect.append(o)}
function packInfo(){let pack=packSelect.value||'all',n=packWords(WORDS,pack,$('level').value).length;if(!n){$('level').value='all';n=packWords(WORDS,pack).length}for(const o of $('level').options){let count=packWords(WORDS,pack,o.value).length;o.disabled=!count;o.textContent=({all:'All levels',A1:'A1 Beginner',A2:'A2 Elementary',B1:'B1 Intermediate',B2:'B2 Upper intermediate'}[o.value])+' · '+count} $('packCount').textContent=n+' words · '+Math.min(15,n)+' questions per round / คำศัพท์ '+n+' คำ'}
try{packSelect.value=localStorage.getItem('wordrange-pack')||'all';if(!packSelect.value)packSelect.value='all'}catch{}
packInfo();
packSelect.addEventListener('change',()=>{packInfo();try{localStorage.setItem('wordrange-pack',packSelect.value)}catch{}if(playing)$('resume').hidden=true});
$('level').addEventListener('change',()=>{packInfo();if(playing)$('resume').hidden=true});
function chooseOperator(v){settings.operator=v==='female'?'female':'male';$('operatorName').textContent=settings.operator==='male'?'ATLAS':'LYRA';$('operatorPortrait').className='portrait '+settings.operator;for(const b of $('operatorSelect').querySelectorAll('button')){const on=b.dataset.operator===settings.operator;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}buildWeapon();try{localStorage.setItem('wordrange-operator',settings.operator)}catch{}}
$('operatorSelect').addEventListener('click',e=>{const b=e.target.closest('[data-operator]');if(b)chooseOperator(b.dataset.operator)});
try{chooseOperator(localStorage.getItem('wordrange-operator')||'male')}catch{chooseOperator('male')}

$('weaponSelect').addEventListener('click',e=>{let b=e.target.closest('[data-weapon]');if(b){if(livePending.length||ammoStatus().loading){showFeedback('Wait for reload / shots · รอสักครู่',true,.7);return}setGuard(false);settings.weapon=Number(b.dataset.weapon);buildWeapon();try{localStorage.setItem('wordrange-weapon',String(settings.weapon))}catch{}}})
try{let w=Number(localStorage.getItem('wordrange-weapon'));if(Number.isInteger(w)&&w>=0&&w<types.length){settings.weapon=w;buildWeapon()}}catch{}
$('switchWeapon').addEventListener('click',()=>{if(livePending.length||ammoStatus().loading){showFeedback('Wait for reload / shots · รอสักครู่',true,.7);return}setGuard(false);const previous=settings.weapon;fireHeld=false;settings.weapon=(settings.weapon+1)%(rankedRun?3:types.length);buildWeapon();if(playing&&!liveSession&&current&&!transitioning&&(previous===3||settings.weapon===3)){generation++;makeTargets(current);roundTime=0}setScope(false);try{localStorage.setItem('wordrange-weapon',String(settings.weapon))}catch{}tone(660,.12,0,.07,'triangle',380)})
$('start').addEventListener('click',()=>{startGame().then(()=>{if(playing&&!paused&&!isLocked())requestMouseLock()});if(playing&&!paused)requestMouseLock()});$('resume').addEventListener('click',()=>{resumeGame();requestMouseLock()});$('again').addEventListener('click',()=>{startGame().then(()=>{if(playing&&!paused)requestMouseLock()});if(playing&&!paused)requestMouseLock()});$('backMenu').addEventListener('click',()=>{if(liveState||liveSession){leaveLiveToMenu();liveState=null;return}$('result').classList.add('hidden');pauseGame()});$('pause').addEventListener('click',()=>paused&&playing&&!$('resume').hidden?resumeGame():pauseGame());$('dismissTip').addEventListener('click',()=>$('tutorial').classList.add('hidden'));
$('audioToggle').addEventListener('click',()=>{settings.audio=!settings.audio;$('audioToggle').textContent=settings.audio?'♪':'♩';$('audioToggle').setAttribute('aria-pressed',String(!settings.audio));if(settings.audio){ensureAudio();tone(600,.12);resetAutoSpeech();updateAutoSpeech(performance.now(),true)}else stopSpeech()});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else showFeedback('Fullscreen depends on your browser',true,2)}catch{showFeedback('Fullscreen unavailable',true,2)}});
function focusedWord(){camera.updateMatrixWorld(true);raycaster.setFromCamera(lastAim,camera);let hit=raycaster.intersectObjects(liveWorld.wordHits(),false)[0],t=liveWorld.words.get(hit?.object.userData.liveWord)?.data;return t&&arenaSegmentOpen(playerX,playerZ,t.x,t.z)?t:null}
function listenBattle(){if(!liveState||liveSession?.mode==='fight'||battleVoting())return;const t=liveState.battle||audioBoard();if(t){activeAudioBoard=t;autoKey=t.id;playPrompt(promptSpeech(t),true);return}showFeedback('Aim at a word board · เล็งป้ายคำศัพท์',false,1.6)}
$('replay').addEventListener('click',()=>{if(liveSession){listenBattle();return}playPrompt(practiceSpeech(),true)});
window.addEventListener('keydown',e=>{if(battleVoting()&&!paused){if(!e.repeat&&/^Digit[1-7]$/.test(e.code)){e.preventDefault();voteBattle(Object.keys(BATTLE_MODES)[Number(e.code.slice(-1))-1])}else if(e.code==='Escape'){e.preventDefault();pauseGame()}return}let k={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',Space:' ',KeyV:'v',KeyQ:'q',KeyE:'e'}[e.code]||e.key.toLowerCase();if(playing&&!paused&&!e.repeat&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)){if(/^Digit[1-4]$/.test(e.code)){e.preventDefault();const n=Number(e.code.slice(-1))-1;if(n!==settings.weapon&&!livePending.length&&!ammoStatus().loading&&!(rankedRun&&n===3)){const prev=settings.weapon;setGuard(false);fireHeld=false;settings.weapon=n;buildWeapon();setScope(false);if(!liveSession&&current&&!transitioning&&(prev===3||n===3)){generation++;makeTargets(current);roundTime=0}if(mouseMode){aimCenter=true;centerAim()}}return}if(e.code==='KeyR'){e.preventDefault();requestReload();return}if(e.code==='KeyL'){e.preventDefault();if(liveSession)listenBattle();else playPrompt(practiceSpeech(),true);return}if(e.code==='Tab'&&liveSession){e.preventDefault();toggleLiveBoard();return}}if((e.code==='KeyG'||e.code==='KeyH')&&!e.repeat&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)){e.code==='KeyG'?throwUtility():cycleUtility();return}if(k==='v'&&!e.repeat&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)){if(settings.weapon===3)setGuard(true);else toggleScope();return}if(['q','e','w','a','s','d','arrowup','arrowleft','arrowdown','arrowright',' ','escape'].includes(k)){if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;if(playing&&!paused)e.preventDefault();if(k==='escape'){if(performance.now()-lockLostAt<300)return;if(!paused)pauseGame();return}if(!paused){keys[k]=true;if(k===' '&&!e.repeat){fireHeld=true;if(aimCenter||mouseMode)centerAim();shoot()}}}});
window.addEventListener('keyup',e=>{if(e.code==='KeyV')setGuard(false);if(e.code==='Space')fireHeld=false;keys[{KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyQ:'q',KeyE:'e',Space:' '}[e.code]||e.key.toLowerCase()]=false});window.addEventListener('blur',()=>{firePointer=null;fireHeld=false;setGuard(false);keys={};joy.set(0,0);$('knob').style.transform='';if(playing&&!paused&&!liveSession)pauseGame()});document.addEventListener('visibilitychange',()=>{if(document.hidden){firePointer=null;fireHeld=false;setGuard(false);stopSpeech()}else resetAutoSpeech();if(document.hidden&&playing&&!paused&&!liveSession)pauseGame()});
const mouseDesktop=()=>matchMedia('(any-pointer:fine) and (any-hover:hover)').matches;
let mouseMode=false,mouseWasLocked=false,lockLostAt=0,lockRequested=false,lastPointerKind=mouseDesktop()?'mouse':'touch',fallbackAt=0;document.addEventListener('pointerdown',e=>{if(e.pointerType)lastPointerKind=e.pointerType},{capture:true});
const isLocked=()=>document.pointerLockElement===canvas;
function setMouseMode(on){mouseMode=on;$('app').classList.toggle('mouse-active',on);if(on){aimCenter=true;centerAim()}}
function requestMouseLock(){if(lastPointerKind!=='mouse'||!mouseDesktop()||!playing||paused||battleVoting())return;setMouseMode(true);if(isLocked()||lockRequested||typeof canvas.requestPointerLock!=='function')return;lockRequested=true;try{const result=canvas.requestPointerLock();if(result?.catch)result.catch(()=>{lockRequested=false;showFeedback('Mouse look active · click to capture',false,.9)})}catch{lockRequested=false}setTimeout(()=>lockRequested=false,900)}
function releaseMouseLock(){lockRequested=false;setMouseMode(false);firePointer=null;fireHeld=false;if(isLocked())document.exitPointerLock?.()}
document.addEventListener('pointerlockchange',()=>{lockRequested=false;if(isLocked()){mouseWasLocked=true;setMouseMode(true);centerAim()}else if(mouseWasLocked){mouseWasLocked=false;lockLostAt=performance.now();fireHeld=false;setGuard(false);if(playing&&!paused&&!battleVoting())pauseGame()}});
document.addEventListener('pointerlockerror',()=>{lockRequested=false;if(playing&&!paused)setMouseMode(true)});
function rotateTouch(dx,dy){const scale=scopeActive?.0025:.0042;yaw=Math.atan2(Math.sin(yaw-dx*scale),Math.cos(yaw-dx*scale));pitch=clamp(pitch-dy*scale,-.85,.72);centerAim()}
function rotateMouse(dx,dy){const scale=(scopeActive?.00155:.0028);yaw=Math.atan2(Math.sin(yaw-dx*scale),Math.cos(yaw-dx*scale));pitch=clamp(pitch-dy*scale,-.85,.72);centerAim()}
document.addEventListener('mousemove',e=>{if(!playing||paused||!mouseMode)return;if(isLocked()){rotateMouse(e.movementX||0,e.movementY||0)}else if(e.target===canvas||fireHeld){const n=performance.now(),recent=n-fallbackAt<400;fallbackAt=n;if(recent)rotateMouse(clamp(e.movementX||0,-110,110),clamp(e.movementY||0,-110,110))}});
canvas.addEventListener('pointerdown',e=>{if(!playing||paused||battleVoting())return;e.preventDefault();ensureAudio();if(e.pointerType==='mouse'){setMouseMode(true);if(e.button===2){if(settings.weapon===3)setGuard(true);else toggleScope();return}if(e.button!==0)return;if(!isLocked())requestMouseLock();fireHeld=true;centerAim();shoot(lastAim);return}if(e.button===2)return;setMouseMode(false);if(drag)return;canvas.setPointerCapture?.(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,at:performance.now(),mouse:false,fired:false}});
canvas.addEventListener('pointermove',e=>{if(!playing||paused||e.pointerType==='mouse')return;if(drag&&drag.id===e.pointerId){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;if(drag.moved)rotateTouch(dx,dy)}});
canvas.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'){if(e.button===0)fireHeld=false;if(e.button===2)setGuard(false);return}if(drag?.id!==e.pointerId)return;if(!fireHeld&&!isBattle()&&!drag.moved&&performance.now()-drag.at<=320&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<=10&&document.elementFromPoint(e.clientX,e.clientY)===canvas&&!paused&&!battleVoting()){aimAt(e.clientX,e.clientY);if(touchTarget(lastAim)){touchShot=true;try{shoot(lastAim)}finally{touchShot=false}}centerAim()}drag=null});canvas.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)drag=null;if(e.pointerType==='mouse')fireHeld=false});canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null});canvas.addEventListener('contextmenu',e=>e.preventDefault());
$('fire').addEventListener('pointerdown',e=>{
 if(!playing||paused||battleVoting()||firePointer||e.button===2)return;e.preventDefault();e.stopPropagation();if(e.pointerType!=='mouse')setMouseMode(false);
 firePointer={id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY};$('fire').setPointerCapture?.(e.pointerId);fireHeld=true;centerAim();touchShot=e.pointerType!=='mouse';try{shoot()}finally{touchShot=false}
});
$('fire').addEventListener('pointermove',e=>{
 if(firePointer?.id!==e.pointerId||e.pointerType==='mouse'||paused||battleVoting())return;e.preventDefault();e.stopPropagation();const dx=e.clientX-firePointer.x,dy=e.clientY-firePointer.y;firePointer.x=e.clientX;firePointer.y=e.clientY;rotateTouch(dx,dy);
});
function releaseFire(e){if(firePointer?.id===e.pointerId){firePointer=null;fireHeld=false}}
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('fire').addEventListener(event,releaseFire);
$('reload').addEventListener('pointerdown',e=>e.stopPropagation());$('reload').addEventListener('click',e=>{e.preventDefault();requestReload()});
$('utilityCycle').addEventListener('click',cycleUtility);$('utilityThrow').addEventListener('click',throwUtility);for(const id of ['touchAim','scopeToggle']){const el=$(id);let touchScopeAt=0;el.addEventListener('pointerdown',e=>{if(settings.weapon===3){e.preventDefault();el.setPointerCapture?.(e.pointerId);setGuard(true)}else if(e.pointerType==='touch'){e.preventDefault();touchScopeAt=performance.now();toggleScope()}});for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,()=>{if(settings.weapon===3)setGuard(false)});el.addEventListener('click',e=>{if(settings.weapon!==3&&(e.detail===0||performance.now()-touchScopeAt>450))toggleScope()})}
window.addEventListener('pointerup',e=>{releaseFire(e);if(e.pointerType==='mouse'&&e.button===0)fireHeld=false;if(e.button===2)setGuard(false)});window.addEventListener('pointercancel',releaseFire);
function moveJoystick(e){const rect=$('joystick').getBoundingClientRect(),dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2),max=rect.width*.32,len=Math.hypot(dx,dy),f=Math.min(1,max/Math.max(1,len));joy.set(dx*f/max,dy*f/max);$('knob').style.transform='translate('+dx*f+'px,'+dy*f+'px)'}
$('joystick').addEventListener('pointerdown',e=>{e.preventDefault();joyPointer=e.pointerId;$('joystick').setPointerCapture(e.pointerId);moveJoystick(e)});
$('joystick').addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)moveJoystick(e)});
for(let event of ['pointerup','pointercancel','lostpointercapture'])$('joystick').addEventListener(event,e=>{if(e.pointerId===joyPointer){joyPointer=null;joy.set(0,0);$('knob').style.transform=''}});
function clearInputs(){drag=null;firePointer=null;fireHeld=false;joyPointer=null;keys={};joy.set(0,0);$('knob').style.transform='';setGuard(false)}
for(const ev of ['gesturestart','gesturechange','gestureend'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
// Touch-action on each game control permits simultaneous joystick, aim and fire; gesture events suppress zoom.
document.addEventListener('touchmove',e=>{if(e.touches.length>1&&!e.target.closest('#menu .menu-scroll,#battleVote .vote-card,input,textarea,select'))e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(!e.target.closest('input,textarea,select'))e.preventDefault()},{passive:false});document.addEventListener('selectstart',e=>{if(!e.target.closest('input,textarea,select'))e.preventDefault()});document.addEventListener('dblclick',e=>{if(!e.target.closest('input,textarea,select'))e.preventDefault()},{passive:false});
window.addEventListener('orientationchange',()=>{clearInputs();centerAim();setTimeout(resize,180)});
let previewRenderer,previewScene,previewCamera,previewModel,previewRAF=0,previewYaw=2.65,previewChoice='male',previewGear=0,previewDrag=null,previewTime=0;
function selectPreview(){if(previewModel){previewScene.remove(previewModel.root);previewModel.root.traverse(o=>{o.geometry?.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()})}previewModel=createAegis(previewScene,{female:previewChoice==='female',software:!!previewRenderer.software});previewModel.pose({weapon:previewGear});$('previewName').textContent=previewChoice==='female'?'LYRA · RECON':'ATLAS · STRIKE';$('previewGear').textContent=types[previewGear].name;$('previewOperator').textContent=previewChoice==='female'?'VIEW ATLAS':'VIEW LYRA'}
function openPreview(){releaseMouseLock();const c=$('modelCanvas');$('modelPreview').hidden=false;previewChoice=settings.operator;previewGear=settings.weapon;previewYaw=2.65;if(!previewRenderer){try{if(renderer.software)throw Error('software');previewRenderer=new T.WebGLRenderer({canvas:c,antialias:true});previewRenderer.outputColorSpace=T.SRGBColorSpace;previewRenderer.toneMapping=T.ACESFilmicToneMapping}catch{previewRenderer=new SoftwareRenderer(c);previewRenderer.backgroundColors=['#162b37','#53656a','#14252c']}previewRenderer.setPixelRatio(Math.min(devicePixelRatio,1.5));previewScene=new T.Scene();previewScene.background=new T.Color(0x1e292d);if(!previewRenderer.software){previewScene.environment=scene.environment;previewScene.environmentIntensity=1.05;}previewCamera=new T.PerspectiveCamera(35,1,.05,20);previewScene.add(new T.HemisphereLight(0xe3efff,0x736e5d,2.1));const l=new T.DirectionalLight(0xffdeb0,3.1);l.position.set(-2,4,-4);previewScene.add(l);const rim=new T.DirectionalLight(0x9befec,2);rim.position.set(2,2,3);previewScene.add(rim);const platform=new T.Mesh(new T.CylinderGeometry(.83,.91,.12,40),new T.MeshStandardMaterial({color:0x3c4c54,roughness:.65,metalness:.3}));platform.position.y=-.075;previewScene.add(platform)}selectPreview();function loop(now){if($('modelPreview').hidden)return;previewRAF=requestAnimationFrame(loop);if(now-previewTime<(previewRenderer.software?100:33))return;previewTime=now;const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;let aspect=w/h;if(Math.abs(previewCamera.aspect-aspect)>.002||!previewRenderer.__set){previewRenderer.__set=true;previewRenderer.setSize(w,h,false);previewCamera.aspect=aspect;previewCamera.updateProjectionMatrix()}if(!previewDrag)previewYaw+=.005;const d=Math.max(3.45,3.45/Math.min(1.0,aspect));previewCamera.position.set(Math.sin(previewYaw)*d,1.2,Math.cos(previewYaw)*d);previewCamera.lookAt(0,1.06,0);previewRenderer.render(previewScene,previewCamera)}cancelAnimationFrame(previewRAF);previewRAF=requestAnimationFrame(loop)}
$('inspectModel').addEventListener('click',openPreview);$('closePreview').addEventListener('click',()=>{$('modelPreview').hidden=true;cancelAnimationFrame(previewRAF)});$('previewOperator').addEventListener('click',()=>{previewChoice=previewChoice==='male'?'female':'male';selectPreview()});$('previewNext').addEventListener('click',()=>{previewGear=(previewGear+1)%types.length;selectPreview()});$('modelCanvas').addEventListener('pointerdown',e=>{e.preventDefault();previewDrag={id:e.pointerId,x:e.clientX};e.currentTarget.setPointerCapture(e.pointerId)});$('modelCanvas').addEventListener('pointermove',e=>{if(previewDrag?.id===e.pointerId){previewYaw-=(e.clientX-previewDrag.x)*.012;previewDrag.x=e.clientX}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('modelCanvas').addEventListener(ev,()=>previewDrag=null);
let wasPortrait=isPortrait();
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;baseFov=w/h<.85?80:68;camera.fov=scopeActive?types[settings.weapon].zoom:baseFov;camera.updateProjectionMatrix();if(wasPortrait!==isPortrait()){wasPortrait=isPortrait();if(current&&!isArena()&&!transitioning&&!rankBusy&&!projectiles.some(p=>p.gen===generation)){generation++;makeTargets(current,!playing);roundTime=0}}}
window.addEventListener('resize',resize);resize();$('highScore').textContent='PERSONAL BEST · '+getBest();
makeTargets(WORDS[0],true);$('tutorial').classList.add('hidden');
let last=performance.now();let frames=0,lastRender=0,lastShadows=0;
let lastAudioCheck=0,perfFrames=0,perfAt=performance.now();
function frame(now){
 requestAnimationFrame(frame);if(playing&&rankedRun&&!rankComplete){let remaining=Math.max(0,rankDeadline-Date.now());$('rankTimer').textContent=formatTime(remaining);$('progressPrompt').textContent=Math.min(round+1,15)+' / 15 · '+formatTime(remaining);if(remaining<=0){rankExpired=true;$('menu').classList.add('hidden');$('leaderboard').classList.add('hidden');clearInterval(boardPoll);endGame()}}let dt=clamp((now-last)/1000,0,.065);last=now;clock+=dt;frames++;if(playing&&!paused&&!renderer.software&&!document.hidden){perfFrames++;if(now-perfAt>3000){const fps=perfFrames*1000/(now-perfAt),ratio=renderer.getPixelRatio();graphics?.adapt(fps);if(fps<35&&ratio>1){renderer.setPixelRatio(Math.max(1,ratio*.88));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)}perfAt=now;perfFrames=0}}else{perfAt=now;perfFrames=0}
 if(!paused&&playing&&!battleVoting()){roundTime+=dt*(rankedRun||liveSession?1:settings.speed);let vx=joy.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),vz=joy.y+(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);let len=Math.hypot(vx,vz);if(len>1){vx/=len;vz/=len}moving=lerp(moving,Math.min(1,len),dt*9);if(keys.q||keys.e)yaw=Math.atan2(Math.sin(yaw+((keys.q?1:0)-(keys.e?1:0))*dt*1.8),Math.cos(yaw+((keys.q?1:0)-(keys.e?1:0))*dt*1.8));
 let dx=(vx*Math.cos(yaw)+vz*Math.sin(yaw))*dt*(isArena()?4.2*roomPace()*(guarding?.72:1):3.15*(rankedRun?1:settings.speed)),dz=(-vx*Math.sin(yaw)+vz*Math.cos(yaw))*dt*(isArena()?4.2*roomPace()*(guarding?.72:1):2.7*(rankedRun?1:settings.speed));
 if(isArena()){if(!liveSelf()?.respawn){if(liveWorld.canMove(playerX+dx,playerZ))playerX+=dx;if(liveWorld.canMove(playerX,playerZ+dz))playerZ+=dz}}else{let limit=liveSession?4.6:3.15;playerX=clamp(playerX+dx,-limit,limit);playerZ=clamp(playerZ+dz,2.0,6.55)}walkPhase+=dt*(4+moving*8);
 for(let t of targets){
  if(roundTime>t.delay)t.rise=Math.min(1,t.rise+dt*3.0*(rankedRun?1:settings.speed));let ease=t.rise*t.rise*(3-2*t.rise),active=t.hit!==1;
  const bob=t.motion==='pop'?Math.max(0,Math.sin(roundTime*1.12+t.offset)-.85)*.65:Math.sin(roundTime*1.7+t.offset)*.07;
  t.head.position.y=t.row*1.97-lerp(t.row?1.40:2.05,0,ease)+bob;
  if(t.hit===1){t.fall=Math.min(1,t.fall+dt*2.8);let fall=t.fall*t.fall*(3-2*t.fall);t.head.rotation.x=-fall*1.15;t.head.position.y-=fall*.55;t.head.rotation.z=.08*Math.sin(t.fall*Math.PI)}else{t.head.rotation.x=lerp(t.head.rotation.x,0,dt*12)}
  if(t.motion==='rush'&&active){let z=t.baseZ+Math.min(settings.motion==='mix'?1.4:3.1,roundTime*.36);t.group.position.z=z;t.group.position.x=t.baseX+Math.sin(roundTime*.9+t.offset)*.10}
  else if(t.motion==='pop'&&active){t.group.position.x=t.baseX+Math.sin(roundTime*.75+t.offset)*.08}
  t.group.rotation.y=clamp((playerX-t.group.position.x)*.020,-.2,.2);
 }
 }
 scopeEase=lerp(scopeEase,scopeActive?1:0,Math.min(1,dt*15));let desiredFov=lerp(baseFov,types[settings.weapon].zoom,scopeEase);if(Math.abs(camera.fov-desiredFov)>.02){camera.fov=desiredFov;camera.updateProjectionMatrix()}weapon.visible=scopeEase<.85&&(!isFighting()||!liveSelf()?.respawn);
 camera.position.set(playerX,(isArena()?1.68:2.28)+Math.sin(walkPhase*2)*moving*.027,playerZ);camera.rotation.set(pitch+recoil*.006,yaw,Math.sin(walkPhase)*moving*.003,'YXZ');
 recoilVel+=(-recoil*155-recoilVel*19)*dt;recoil+=recoilVel*dt;weapon.position.x=lerp(isPortrait()?.35:.52,0,scopeEase)+Math.sin(walkPhase)*moving*.018;weapon.position.y=lerp(isPortrait()?-.62:-.54,-.24,scopeEase)+Math.cos(walkPhase*2)*moving*.011-recoil*.024;weapon.position.z=-1.10+recoil*types[settings.weapon].kick;weapon.rotation.set(-recoil*.11+Math.cos(walkPhase)*moving*.01,Math.sin(walkPhase)*moving*.015,Math.sin(walkPhase*.5)*moving*.012);
 const ammo=updateAmmoHUD();reloadPose(ammo);
 if(playing&&!paused&&!battleVoting()){
  if(ammo.cap&&ammo.count===0&&!ammo.loading)requestReload();
  if((settings.weapon===0||settings.weapon===2)&&fireHeld&&!ammo.loading){touchShot=!!firePointer&&firePointer.type!=='mouse';try{shoot(lastAim)}finally{touchShot=false}}
 }
 if(swordRig){const autoPose=isFighting()&&deflectUntil>clock;let phase=slashUntil>clock?1-(slashUntil-clock)/.42:1,sw=phase<1?Math.sin(phase*Math.PI):0;swordRig.rotation.x=lerp(swordRig.rotation.x,autoPose?-.15:-.36+sw*.95,dt*20);swordRig.rotation.z=lerp(swordRig.rotation.z,autoPose?1.28:-.5+sw*2.9,dt*20);weapon.position.x+=autoPose?-.27:.06;weapon.position.y+=autoPose?.04:-.08;if(swordLight)swordLight.intensity=autoPose?9:Math.max(sw*15,deflectUntil>clock?9:0)}

 if(weaponAccent)weaponAccent.emissiveIntensity=1.5+Math.max(0,recoil)*2.8;if(muzzleFlash){muzzleFlash.visible=playing&&!paused&&clock<muzzleUntil;muzzleFlash.scale.setScalar(.5+Math.max(0,(muzzleUntil-clock))*10);muzzleLight.intensity=playing&&!paused&&clock<muzzleUntil?14*Math.max(0,(muzzleUntil-clock)/.10):0}
 // Stylized projectile trail with a visible game-like curved drop, not firearm ballistics.
 for(let i=projectiles.length-1;i>=0;i--){let p=projectiles[i];if(paused&&playing)continue;p.t+=dt;let u=clamp(p.t/p.duration,0,1);p.m.position.lerpVectors(p.start,p.end,u);p.m.position.y+=Math.sin(u*Math.PI)*p.curve;let prev=Math.max(0,u-.20),tail=p.start.clone().lerp(p.end,prev);tail.y+=Math.sin(prev*Math.PI)*p.curve;p.line.geometry.setFromPoints([tail,p.m.position]);if(u>=1){projectiles.splice(i,1);finishShot(p)}}
 for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=dt;if(p.kind==='spark'){p.m.position.addScaledVector(p.v,dt);p.v.y-=dt*6.2;p.m.rotation.x+=dt*5}else{let progress=1-p.life/p.max;p.m.scale.setScalar(p.kind==='ring'?1+progress*12:p.kind==='bloom'?1+progress*3:.5+progress*3);if(p.kind==='dust')p.m.position.addScaledVector(p.v,dt);p.m.lookAt(camera.position)}p.m.material.opacity=Math.max(0,p.life/p.max)*(p.kind==='dust'?.55:1);if(p.life<=0){scene.remove(p.m);p.m.material.dispose();particles.splice(i,1)}}
 if(feedbackUntil<clock)$('feedback').classList.remove('show');if(flashUntil<clock){$('flash').style.opacity='0';crosshair.classList.remove('hit')}
 camera.updateMatrixWorld(true);if(practiceBeamRoot.visible)animatePracticeBeams(clock);
 if(now-lastAudioCheck>180){lastAudioCheck=now;updateAutoSpeech(now)}
 if(liveSession){liveWorld.frame(dt,playerX,playerZ,clock);const until=Math.max(0,liveDeadline-Date.now());if(now-lastLiveUI>150)$('liveClock').textContent=liveStatusNow==='waiting'?'WAITING':liveStatusNow==='countdown'?'00:'+String(Math.ceil(until/1000)).padStart(2,'0'):formatTime(isBattle()&&liveState?.battle?Math.max(0,battleDeadline-Date.now()):until);if(now-lastLiveUI>150){lastLiveUI=now;drawRadar();if(liveStatusNow==='countdown'||liveStatusNow==='running')updateLivePrompt()}if(livePending.length&&Date.now()-livePending[0].when>12000){for(const p of livePending)p.reject(Error('Connection timed out'));livePending=[];showFeedback('Connection timed out · reconnecting',true,2)}if(now-lastLiveUI<30)updateUtility();$('deflectFx').classList.toggle('active',deflectUntil>clock);}
 if(clock>hitUntil)$('hitMarker').classList.remove('show');
 if($('modelPreview').hidden&&!document.hidden&&(now-lastRender>(paused?100:renderer.software?32:12))){lastRender=now;if(!renderer.software&&playing&&!paused&&now-lastShadows>185){renderer.shadowMap.needsUpdate=true;lastShadows=now}if(renderer.software)renderer.render(scene,camera);else graphics.render(now,isArena())}
}
requestAnimationFrame(frame);
window.addEventListener('webglcontextlost',e=>{e.preventDefault();$('fatal').classList.remove('hidden')});

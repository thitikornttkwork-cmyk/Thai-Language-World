import * as T from './vendor/three.module.min.js';
import {ARENA,arenaOpen,arenaSegmentOpen} from './arena-layout.js';
import {mergeRigid} from './models-v7.js?v=15';
import {createAegis} from './assets-v16.js?v=17';
import {tiledFloor} from './field-v15.js?v=15';
import {volume,addBeams} from './render-v15.js?v=15';
export function makeLiveWorld({software=false,scene,camera,terrain,sky,mountains,landscape,targetRoot,box,cyl,ball,pipe,mat,pbr,sign,steel,steelLight,wood,woodDark,woodLight,black,gold,dryPatch,contact}){
 const rangeStatics=scene.children.filter(o=>o!==camera&&o!==terrain&&o!==sky&&o!==mountains&&o!==landscape&&o!==targetRoot&&!o.isLight), saved=new Map();
 const arena=new T.Group(),remoteRoot=new T.Group();scene.add(arena,remoteRoot);arena.visible=false;
 const paint=mat(0xdaba76,.78),dark=mat(0x122631,.65,.45),panel=pbr(mat(0x797d6e,.87),'concrete'),stripe=mat(0xb69a69,.48,.4),blue=pbr(mat(0x58676a,.83),'concrete'),sand=pbr(mat(0x97846c,.86),'concrete');
 box(arena,0,.02,-9.5,27,.05,30,dryPatch,false).visible=!software;tiledFloor(arena,dryPatch,0,-9.5,27,30,.048,14,15);
 const jointPaint=mat(0x626964,.95);for(let x=-12;x<=12;x+=4)box(arena,x,.052,-9.5,.026,.012,29.5,jointPaint,false);for(let z=-23;z<=5;z+=4)box(arena,0,.053,z,26.5,.012,.025,jointPaint,false);
 // A single original alpine training arena, enclosed by low industrial perimeter walls.
 for(let side of [-1,1]){
   box(arena,side*13.7,1.65,-9.5,.5,3.3,30.5,woodDark);
   box(arena,side*13.42,.25,-9.5,.09,.35,30.4,gold,false);for(let j=0;j<12;j++){let z=-23.8+j*2.5;box(arena,side*13.39,1.57,z,.095,2.65,.04,steel,false)}
   box(arena,side*13.45,3.28,-9.5,.7,.16,30.5,steel);
   for(let j=0;j<7;j++){let z=-24+j*4.8;box(arena,side*13.35,1.7,z,.35,3.4,.33,steel);box(arena,side*13.05,2.7,z,.15,.37,1.12,lightMaterial(),false)}
 }
 for(let z of [-24.7,5.7]){
   box(arena,0,1.65,z,27.5,3.3,.5,woodDark);
   box(arena,0,.25,z+(z<0?.3:-.3),27.4,.35,.09,gold,false);
   box(arena,0,3.28,z,27.5,.16,.7,steel);
   for(let x=-12;x<=12;x+=4)box(arena,x,1.7,z+(z<0?.24:-.24),.35,3.4,.36,steel);
 }
 sign(arena,'ALPINE ARENA','TTK LEXIFIELD  /  LIVE MATCH',0,2.18,-24.37,6.5,1.4);
 // Landmark and durable colorful obstacle blocks.
 ARENA.blocks.forEach((b,i)=>{
   let material=i===0?panel:i%2?blue:sand;
   box(arena,b.x,b.h/2,b.z,b.w,b.h,b.d,material);
   for(let x of [-1,1])for(let z of [-1,1]){
    box(arena,b.x+x*(b.w/2-.06),b.h/2,b.z+z*(b.d/2-.06),.12,b.h+.05,.12,steel);
    box(arena,b.x+x*(b.w/2-.12),b.h-.17,b.z+z*(b.d/2-.12),.28,.21,.28,stripe);
   }
   box(arena,b.x,b.h-.15,b.z,b.w+.05,.16,b.d+.05,steel);
   for(let j=1;j<=3;j++)for(let side of [-1,1])box(arena,b.x,b.h*j/4,b.z+side*b.d/2,b.w*.78,.055,.035,woodDark,false);
   contact(arena,b.x,b.z,b.w*.6,b.d*.6)
 });
 for(let i=0;i<15;i++){let z=-23+i*1.9;box(arena,0,.065,z,.07,.025,.62,paint,false)}
 for(let x of [-11.8,11.8])box(arena,x,.065,-9.5,.06,.02,27,paint,false);
 for(let x of [-11.8,11.8])for(let z of [-21,2]){cyl(arena,x,2.7,z,.07,.09,5.4,steel,10);box(arena,x,5.4,z,1,.18,.7,black);box(arena,x,5.28,z,.85,.055,.55,lightMaterial(),false)}
 function lightMaterial(){return new T.MeshBasicMaterial({color:0xffd8a0})}
 // Aegis character mesh uses a continuous articulated pose, not detached joint blocks.
 // Original rail trim, weathered industrial surfaces and overhead lanterns.
 const warmWood=pbr(mat(0x8a7256,.85),'wood'), darkWood=pbr(mat(0x524331,.9),'wood');
 for(const b of ARENA.blocks){if(b.h<1.6)continue;for(let side of [-1,1]){for(let i=0;i<4;i++)box(arena,b.x+(i-1.5)*b.w*.19,b.h*.48,b.z+side*(b.d*.5+.014),b.w*.16,b.h*.57,.045,warmWood,false);box(arena,b.x,b.h*.79,b.z+side*(b.d*.5+.036),b.w*.83,.10,.067,darkWood,false)}}
 const frameMetal=pbr(mat(0x343b3c,.52,.55),'metal'),trim=pbr(mat(0xa5a398,.70),'concrete');
 for(let side of [-1,1])for(let z=-22.2;z<5;z+=4.8){box(arena,side*13.05,1.15,z,.13,1.8,2.2,trim,false);box(arena,side*12.95,1.15,z,.09,1.65,2.08,frameMetal,false);for(let j=0;j<5;j++)box(arena,side*12.88,.48+j*.28,z,.075,.06,1.91,trim,false)}
 for(const b of ARENA.blocks){for(let side of [-1,1]){box(arena,b.x,b.h*.16,b.z+side*(b.d*.5+.025),b.w*.88,.13,.055,frameMetal,false);box(arena,b.x,b.h*.85,b.z+side*(b.d*.5+.025),b.w*.88,.08,.055,trim,false)}}
 // Surface-only wayfinding panels: no added collision or gameplay obstruction.
 for(let side of [-1,1])for(let j=0;j<5;j++){let z=-21+j*5.1;box(arena,side*13.08,.38,z,.04,.67,2.2,frameMetal,false);box(arena,side*13.045,.68,z,.045,.06,2.2,paint,false);box(arena,side*13.04,.13,z,.04,.07,2.2,paint,false);for(let k=0;k<5;k++)box(arena,side*13.01,.4,z-.8+k*.4,.025,.045,.24,steelLight,false)}
 for(let x=-10;x<=10;x+=5){box(arena,x,3.37,-24.46,.68,.10,.15,gold,false);box(arena,x,3.37,5.46,.68,.10,.15,gold,false)}
 if(!software)mergeRigid(arena,o=>o.geometry.type==='BoxGeometry');
 const empty=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),avatarGeo=new T.CapsuleGeometry(.38,1.13,3,8),remotes=new Map();
 const sharedSphere=new T.SphereGeometry(1,software?10:18,software?7:12);
 function ell(parent,x,y,z,sx,sy,sz,m){const o=new T.Mesh(sharedSphere,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o}
 function joint(parent,x,y,z){let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function createAvatar(data){
   const root=joint(remoteRoot,data.x,0,data.z),model=createAegis(root,{female:data.operator==='female',team:data.team,software});model.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});let shadow=contact(root,0,0,.47,.31);
   const hitBox=new T.Mesh(avatarGeo,empty);hitBox.position.set(0,.965,0);hitBox.userData.livePlayer=data.id;root.add(hitBox);
   const label=document.createElement('div');label.className='player-label'+(data.team===0?' team-azure':data.team===1?' team-ember':'');label.append(document.createTextNode(data.name));const health=document.createElement('i'),hbar=document.createElement('b');health.append(hbar);label.append(health);document.getElementById('playerLabels').append(label);
   root.rotation.y=data.yaw;return {root,model,shadow,fallAt:0,slashTime:0,parryTime:0,variant:-1,hitBox,label,hbar,health,desired:new T.Vector3(data.x,0,data.z),yaw:data.yaw,vx:0,vz:0,snapAt:0,snapServer:0,data,phase:0,flashTime:0,poseAt:-1}
 }
 const mobile=matchMedia('(pointer:coarse)').matches,beamFrame=software?()=>{}:addBeams(arena,[[-11.8,2.85,-21],[11.8,2.85,2]],camera,mobile);
 const zoneRoot=joint(arena,0,0,0),zones=new Map(),sphere=new T.SphereGeometry(1,software?10:16,software?6:10),ringGeo=new T.RingGeometry(.88,1,32),cloudPlane=new T.PlaneGeometry(3.8,3.8);
 const cloud=(()=>{let canvas=document.createElement('canvas');canvas.width=canvas.height=192;let ctx=canvas.getContext('2d');for(let i=0;i<24;i++){let a=i*2.39996,rad=22+(i%5)*9,x=96+Math.cos(a)*rad,y=96+Math.sin(a)*rad,sz=37+(i%4)*7,gradient=ctx.createRadialGradient(x,y,0,x,y,sz);gradient.addColorStop(0,'rgba(157,174,183,.48)');gradient.addColorStop(.4,'rgba(137,157,170,.30)');gradient.addColorStop(1,'rgba(130,148,161,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,192,192)}let t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t})();
 function syncZones(state){
 let ids=new Set();for(let z of state.zones||[]){
 ids.add(z.id);if(zones.has(z.id))continue;
 let root=joint(zoneRoot,z.x,.03,z.z),life=Math.max(100,z.end-state.now),o={root,z,life,until:performance.now()+life,meshes:[]};zones.set(z.id,o);
 const smoke=z.type==='smoke',flash=z.type==='flash',color=flash?0xf1f9ff:0xffa04b;
 // bounded 3D density, depth-tested by the arena. CPU fallback uses layered cloud planes.
 if(!software&&!flash){o.vol=volume(root,{kind:smoke?'smoke':'fire',y:smoke?1.35:.95,rx:smoke?2.6:1.2,ry:smoke?1.9:1.1,rz:smoke?2.6:1.2,mobile,seed:(z.x*3+z.z*.7+40)%7})}
 if(smoke&&software){for(let i=0;i<12;i++){let a=i*2.39996,m=new T.MeshBasicMaterial({color:0xffffff,map:cloud,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide});let p=new T.Mesh(cloudPlane,m);p.position.set(Math.cos(a)*(i%3)*.76,.65+(i%4)*.51,Math.sin(a)*(i%3)*.76);p.scale.setScalar(.8+(i%3)*.18);root.add(p);o.meshes.push(p)}}
 if(!smoke){
  for(let i=0;i<(software?9:18);i++){let a=i*2.39996,m=new T.MeshBasicMaterial({color:i%4===0?0xffefb8:color,transparent:true,opacity:1,depthWrite:false});let p=new T.Mesh(sphere,m);p.scale.set(.025,.045,.11);root.add(p);o.meshes.push(p);p.userData.velocity=new T.Vector3(Math.cos(a)*(1.2+(i%5)*.7),1+(i%6)*.5,Math.sin(a)*(1.2+(i%5)*.7));}
  if(flash||software){let p=new T.Mesh(cloudPlane,new T.MeshBasicMaterial({map:cloud,color,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));p.position.y=.9;p.userData.halo=true;root.add(p);o.meshes.push(p)}
  if(!software){o.light=new T.PointLight(color,50,10,2);o.light.position.y=.9;root.add(o.light)}
 }
 }
 for(const [id,o] of zones)if(!ids.has(id)){o.vol?.dispose();zoneRoot.remove(o.root);o.meshes.forEach(m=>m.material.dispose());zones.delete(id)}
 }
 function zoneFrame(clock){
 beamFrame(clock);let now=performance.now();for(const o of zones.values()){
 let t=Math.max(0,Math.min(1,(o.until-now)/o.life)),age=1-t;o.root.visible=t>0;
 if(o.z.type==='smoke'){
  if(o.vol){let grow=Math.min(1,.35+age*8);o.vol.mesh.position.y=1.35*grow;o.vol.update(Math.min(1.8,t*3)*grow,age*2.4,camera,{rx:2.65*grow,ry:1.72*grow,rz:2.65*grow})}
  else o.meshes.forEach((m,i)=>{m.material.opacity=Math.min(.92,t*2);m.position.y=.65+(i%4)*.51+Math.sin(clock*.9+i)*.14;m.quaternion.copy(camera.quaternion)})
 }else{
  if(o.vol){let r=.55+2.05*Math.sqrt(age);o.vol.mesh.position.y=.6+age*.9;o.vol.update(t*1.55,age,camera,{rx:r,ry:r*.85,rz:r})}
  o.meshes.forEach(m=>{if(m.userData.halo){m.quaternion.copy(camera.quaternion);m.scale.setScalar(.3+age*1.5);m.material.opacity=t*.75}else{const v=m.userData.velocity,sec=age*1.15;m.position.set(v.x*sec,.55+v.y*sec-2.5*sec*sec,v.z*sec);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.clone().normalize());m.material.opacity=t*t}});
  if(o.light)o.light.intensity=t*t*50
 }
 }
 }
 // Each shared target is a lightweight physical board with texture text, not a floating DOM label.
 const wordRoot=joint(arena,0,0,0),words=new Map(),boardGeo=new T.PlaneGeometry(2.35,1.34),boardRayGeo=new T.PlaneGeometry(2.5,1.48),boardMaterial=mat(0x203c45,.65),pedestal=mat(0x42595e,.62);
 const boardStyles={match:['TRANSLATION / แปลคำ','#7fe4d0'],reverse:['TH → EN / แปลเป็นอังกฤษ','#a8cbff'],spelling:['SPELLING / สะกดคำ','#ffd48b'],sentence:['FILL IN / เติมประโยค','#c8b5ff'],synonym:['SYNONYM / คำใกล้เคียง','#9de39a'],antonym:['ANTONYM / คำตรงข้าม','#ffb0a4'],listen:['LISTEN / ฟังเสียง','#e7bcff']};
 function wordTexture(t){let c=document.createElement('canvas');c.width=768;c.height=438;let g=c.getContext('2d'),[title,color]=boardStyles[t.task||'match']||boardStyles.match;let grad=g.createLinearGradient(0,0,0,438);grad.addColorStop(0,'#18333f');grad.addColorStop(1,'#0a1d25');g.fillStyle=grad;g.fillRect(0,0,768,438);g.strokeStyle=color;g.lineWidth=8;g.strokeRect(9,9,750,420);g.fillStyle=color;g.fillRect(12,12,744,62);g.fillStyle='#10252e';g.font='900 30px system-ui';g.textAlign='center';g.fillText(title+'  ·  '+t.level,384,53);
   function fit(str,y,max=690,size=74){g.font='800 '+size+'px system-ui, sans-serif';while(g.measureText(str).width>max&&size>26){size-=2;g.font='800 '+size+'px system-ui, sans-serif'}g.fillText(str,384,y)}
   function wrap(str,y){let words=str.split(' '),out=[],line='';g.font='800 40px system-ui';for(let w of words){if(g.measureText(line+' '+w).width>660&&line){out.push(line);line=w}else line+=(line?' ':'')+w}if(line)out.push(line);out.slice(0,3).forEach((l,i)=>fit(l,y+i*43,690,40))}
   if(t.letter){g.fillStyle='#fff9e9';fit(t.answer,247,690,92);g.fillStyle=color;g.font='bold 25px system-ui';g.fillText('WORD TARGET · เป้าคำศัพท์',384,386);let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx}
   g.fillStyle='#fff9e9';if(t.task==='sentence')wrap(t.question,125);else fit(t.question||t.word,168,690,t.task==='listen'?56:78);
   g.strokeStyle='#426773';g.lineWidth=3;g.beginPath();g.moveTo(46,259);g.lineTo(722,259);g.stroke();if(t.hint){g.fillStyle='#aac2ba';fit(t.hint,243,670,34)}
   g.fillStyle='#f7f8f2';fit(t.answer||t.thai,338,692,69);g.fillStyle=color;g.font='bold 23px system-ui';g.fillText(t.task==='listen'?'AUTO AUDIO  •  ฟังเสียงอัตโนมัติ':'IS THIS CORRECT?  •  ยิงเฉพาะข้อที่ถูก',384,398);
   let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
 }
 function createWord(t){let root=joint(wordRoot,t.x,0,t.z),board=joint(root,0,1.50,0);
  ell(root,0,.09,0,.43,.105,.37,pedestal);cyl(root,0,.63,0,.059,.09,1.12,pedestal,8,false);box(board,0,0,0,2.5,1.48,.10,boardMaterial,false);
  let tex=wordTexture(t),face=new T.Mesh(boardGeo,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));face.position.z=.065;face.userData.wordPlate=true;board.add(face);
  let ray=new T.Mesh(boardRayGeo,empty);ray.position.z=.087;ray.userData.liveWord=t.id;board.add(ray);
  return {root,board,tex,face,ray,data:t,born:performance.now()}
 }
 function syncWords(state){let ids=new Set();for(const t of state.targets||[]){ids.add(t.id);if(!words.has(t.id))words.set(t.id,createWord(t))}for(const [id,w] of words)if(!ids.has(id)){wordRoot.remove(w.root);w.tex.dispose();w.face.material.dispose();words.delete(id)}}
 function clearWords(){for(const w of words.values()){wordRoot.remove(w.root);w.tex.dispose();w.face.material.dispose()}words.clear()}
 function wordHits(){return [...words.values()].filter(w=>w.root.visible).map(w=>w.ray)}
 let isFight=false;
 function toggleFight(v){if(v===isFight)return;isFight=v;arena.visible=v;targetRoot.visible=!v;if(v){for(let o of rangeStatics){saved.set(o,o.visible);o.visible=false}}else{for(let [o,visible] of saved)o.visible=visible;saved.clear()}}
 function clear(){for(const r of remotes.values()){remoteRoot.remove(r.root);r.label.remove()}remotes.clear();clearWords();syncZones({zones:[]});toggleFight(false)}
 function sync(state,self){if(!state)return;syncWords(state);syncZones(state);let seen=new Set();for(const p of state.players){if(p.id===self)continue;seen.add(p.id);let r=remotes.get(p.id);if(!r){r=createAvatar(p);remotes.set(p.id,r)}
   const teleport=r.data.spawn!==p.spawn;const gap=(state.now-r.snapServer)/1000;if(!teleport&&r.snapServer&&gap>.01&&gap<1.2){r.vx=(p.x-r.desired.x)/gap;r.vz=(p.z-r.desired.z)/gap;const speed=Math.hypot(r.vx,r.vz),cap=5.2*(state.pace||1);if(speed>cap){r.vx*=cap/speed;r.vz*=cap/speed}}else{r.vx=r.vz=0}r.snapAt=performance.now();r.snapServer=state.now;if(teleport){r.root.position.set(p.x,0,p.z);r.fallAt=0;r.model.root.rotation.set(0,0,0);r.model.root.position.y=0}if(p.respawn&&!r.data.respawn)r.fallAt=performance.now();r.desired.set(p.x,0,p.z);r.yaw=p.yaw;r.data=p;r.root.visible=p.online&&(!p.respawn||r.fallAt&&performance.now()-r.fallAt<1250);r.label.style.opacity=p.online?'1':'0';r.hbar.style.width=p.hp+'%';r.health.hidden=state.mode==='race';
 }
 for(const [id,r] of remotes){if(!seen.has(id)){remoteRoot.remove(r.root);r.label.remove();remotes.delete(id)}}
 }
 function fire(id,kind){let r=remotes.get(id);if(r){if(kind==='slash'||r.data.weapon===3){r.slashTime=.42;r.variant=(r.variant+1)%3}else r.flashTime=.13}}
 function parry(id){let r=remotes.get(id);if(r)r.parryTime=.7}
 const projected=new T.Vector3();
 function frame(dt,x,z,clock){zoneFrame(clock);const labelRects=[];for(const w of words.values()){w.board.rotation.y=Math.atan2(x-w.root.position.x,z-w.root.position.z);w.board.position.y=1.50+Math.sin(clock*1.8+w.data.slot)*.035;let a=Math.min(1,(performance.now()-w.born)/280);w.board.scale.setScalar(.45+.55*a)}for(const r of remotes.values()){
   let age=Math.min(.14,Math.max(0,(performance.now()-r.snapAt)/1000));let px=r.desired.x+r.vx*age,pz=r.desired.z+r.vz*age;if(!arenaSegmentOpen(r.desired.x,r.desired.z,px,pz)){px=r.desired.x;pz=r.desired.z}let dist=Math.hypot(px-r.root.position.x,pz-r.root.position.z),gain=1-Math.exp(-dt*15);r.root.position.x+=(px-r.root.position.x)*gain;r.root.position.z+=(pz-r.root.position.z)*gain;const turn=Math.atan2(Math.sin(r.yaw-r.root.rotation.y),Math.cos(r.yaw-r.root.rotation.y));r.root.rotation.y+=turn*Math.min(1,dt*11);
   if(r.data.respawn){let t=Math.min(1,(performance.now()-r.fallAt)/650);r.model.root.rotation.x=-Math.PI*.49*t*t;r.model.root.rotation.z=.13*t;r.model.root.position.y=.22*t;r.root.visible=!!r.fallAt&&performance.now()-r.fallAt<1250; r.label.classList.remove('active');continue}
   let move=Math.min(1,Math.max(dist*3,Math.hypot(r.vx,r.vz)/3.2));r.phase+=dt*(4+move*8);r.slashTime=Math.max(0,r.slashTime-dt);r.parryTime=Math.max(0,r.parryTime-dt);r.flashTime=Math.max(0,r.flashTime-dt);
   if(r.root.visible&&clock-r.poseAt>(software?.065:.032)){r.poseAt=clock;r.model.setDistance(camera.position.distanceTo(r.root.position));r.model.pose({move,phase:r.phase,weapon:r.data.weapon,guard:r.data.guard,slash:r.slashTime/.42,parry:r.parryTime/.7,variant:r.variant,clock,flash:r.flashTime,reload:r.data.reload_ms>0?Math.min(1,r.data.reload_ms/240,Math.max(0,([1680,2100,1480][r.data.weapon]||0)-r.data.reload_ms)/240):0})}
   projected.copy(r.root.position);projected.y=2.08;projected.project(camera);const mobile=matchMedia('(pointer:coarse),(max-width:800px),(max-height:520px)').matches;const sx=(projected.x*.5+.5)*innerWidth,sy=(-projected.y*.5+.5)*innerHeight;const reserved=mobile?(innerHeight>innerWidth?165:85):90;let vis=r.root.visible&&sx>16&&sx<innerWidth-16&&sy>reserved&&sy<innerHeight-100&&Math.abs(projected.x)<.98&&Math.abs(projected.y)<.96&&projected.z<1&&(!isFight||arenaSegmentOpen(x,z,r.root.position.x,r.root.position.z));if(vis){vis=!labelRects.some(([lx,ly])=>Math.abs(lx-sx)<105&&Math.abs(ly-sy)<26);if(vis)labelRects.push([sx,sy])}r.label.classList.toggle('active',vis&&(!document.querySelector('.live-panel.expanded')));if(vis){r.label.style.left=(projected.x*.5+.5)*100+'%';r.label.style.top=(-projected.y*.5+.5)*100+'%'}
 }}
 function hitObjects(){return [...remotes.values()].filter(r=>r.root.visible&&!r.data.respawn).map(r=>r.hitBox)}
 function canMove(x,z){return arenaOpen(x,z)}
 return {sync,clear,toggleFight,frame,fire,parry,canMove,hitObjects,wordHits,words,find:id=>remotes.get(id),remotes};
}

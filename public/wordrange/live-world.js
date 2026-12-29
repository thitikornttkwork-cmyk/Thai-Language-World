import * as T from './vendor/three.module.min.js';
import {ARENA,arenaOpen,arenaSegmentOpen} from './arena-layout.js';
import {mergeRigid} from './models-v7.js?v=7.1';
import {createAegis} from './operator-v8.js?v=9.0';
export function makeLiveWorld({software=false,scene,camera,terrain,sky,mountains,targetRoot,box,cyl,ball,pipe,mat,pbr,sign,steel,steelLight,wood,woodDark,woodLight,black,gold,dryPatch,contact}){
 const rangeStatics=scene.children.filter(o=>o!==camera&&o!==terrain&&o!==sky&&o!==mountains&&o!==targetRoot&&!o.isLight), saved=new Map();
 const arena=new T.Group(),remoteRoot=new T.Group();scene.add(arena,remoteRoot);arena.visible=false;
 const paint=mat(0xdaba76,.78),dark=mat(0x122631,.65,.45),panel=pbr(mat(0x797d6e,.87),'concrete'),stripe=mat(0xb69a69,.48,.4),blue=pbr(mat(0x58676a,.83),'concrete'),sand=pbr(mat(0x97846c,.86),'concrete');
 box(arena,0,.02,-9.5,27,.05,30,dryPatch,false);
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
 sign(arena,'ALPINE ARENA','WORDRANGE  /  LIVE MATCH',0,2.18,-24.37,6.5,1.4);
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
 if(!software)mergeRigid(arena,o=>o.geometry.type==='BoxGeometry');
 const empty=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),avatarGeo=new T.CapsuleGeometry(.38,1.13,3,8),remotes=new Map();
 const sharedSphere=new T.SphereGeometry(1,software?10:18,software?7:12);
 function ell(parent,x,y,z,sx,sy,sz,m){const o=new T.Mesh(sharedSphere,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o}
 function joint(parent,x,y,z){let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function createAvatar(data){
   const root=joint(remoteRoot,data.x,0,data.z),model=createAegis(root,{female:data.operator==='female',team:data.team,software});
   const hitBox=new T.Mesh(avatarGeo,empty);hitBox.position.set(0,.965,0);hitBox.userData.livePlayer=data.id;root.add(hitBox);
   const label=document.createElement('div');label.className='player-label'+(data.team===0?' team-azure':data.team===1?' team-ember':'');label.append(document.createTextNode(data.name));const health=document.createElement('i'),hbar=document.createElement('b');health.append(hbar);label.append(health);document.getElementById('playerLabels').append(label);
   root.rotation.y=data.yaw;return {root,model,slashTime:0,hitBox,label,hbar,health,desired:new T.Vector3(data.x,0,data.z),yaw:data.yaw,data,phase:0,flashTime:0,poseAt:-1}
 }
 const zoneRoot=joint(arena,0,0,0),zones=new Map(),sphere=new T.SphereGeometry(1,software?10:16,software?6:10),ringGeo=new T.RingGeometry(.88,1,32),cloudPlane=new T.PlaneGeometry(3.8,3.8);
 const cloud=(()=>{let canvas=document.createElement('canvas');canvas.width=canvas.height=192;let ctx=canvas.getContext('2d');for(let i=0;i<24;i++){let a=i*2.39996,rad=22+(i%5)*9,x=96+Math.cos(a)*rad,y=96+Math.sin(a)*rad,sz=37+(i%4)*7,gradient=ctx.createRadialGradient(x,y,0,x,y,sz);gradient.addColorStop(0,'rgba(157,174,183,.48)');gradient.addColorStop(.4,'rgba(137,157,170,.30)');gradient.addColorStop(1,'rgba(130,148,161,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,192,192)}let t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t})();
 function syncZones(state){let ids=new Set();for(let z of state.zones||[]){ids.add(z.id);if(zones.has(z.id))continue;let root=joint(zoneRoot,z.x,.03,z.z),life=Math.max(100,z.end-state.now),o={root,z,life,until:performance.now()+life,meshes:[]};zones.set(z.id,o);if(z.type==='smoke'){for(let i=0;i<12;i++){let a=i*2.39996,m=new T.MeshBasicMaterial({color:0xffffff,map:cloud,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide});let p=new T.Mesh(cloudPlane,m);p.position.set(Math.cos(a)*(i%3)*.76,.65+(i%4)*.51,Math.sin(a)*(i%3)*.76);p.scale.setScalar(.8+(i%3)*.18);root.add(p);o.meshes.push(p)}}else{let color=z.type==='flash'?0xe8f7ff:0xffb253,m=new T.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide}),r=new T.Mesh(ringGeo,m);r.rotation.x=-Math.PI/2;root.add(r);o.meshes.push(r);let core=new T.Mesh(sphere,new T.MeshBasicMaterial({color,transparent:true,opacity:.7,depthWrite:false}));core.position.y=.48;root.add(core);o.meshes.push(core);if(!software){o.light=new T.PointLight(color,28,8,2);o.light.position.y=.8;root.add(o.light)}}}for(let [id,o] of zones)if(!ids.has(id)){zoneRoot.remove(o.root);o.meshes.forEach(m=>m.material.dispose());zones.delete(id)}}
 function zoneFrame(clock){let now=performance.now();for(const o of zones.values()){let t=Math.max(0,Math.min(1,(o.until-now)/o.life));o.root.visible=t>0;if(o.z.type==='smoke'){o.meshes.forEach((m,i)=>{m.material.opacity=Math.min(.92,t*2);m.position.y=.65+(i%4)*.51+Math.sin(clock*.9+i)*.14;m.quaternion.copy(camera.quaternion)})}else{o.meshes[0].scale.setScalar((1-t)*3.7+.3);o.meshes[0].material.opacity=t*.85;o.meshes[1].scale.setScalar(.4+(1-t)*1.45);o.meshes[1].material.opacity=t*.55;if(o.light)o.light.intensity=t*t*28}}}
 // Each shared target is a lightweight physical board with texture text, not a floating DOM label.
 const wordRoot=joint(arena,0,0,0),words=new Map(),boardGeo=new T.PlaneGeometry(2.35,1.34),boardRayGeo=new T.PlaneGeometry(2.5,1.48),boardMaterial=mat(0x203c45,.65),pedestal=mat(0x42595e,.62);
 function wordTexture(t){let c=document.createElement('canvas');c.width=512;c.height=288;let g=c.getContext('2d');g.fillStyle='#102931';g.fillRect(0,0,512,288);g.strokeStyle='#79d6bf';g.lineWidth=6;g.strokeRect(8,8,496,272);
   g.fillStyle='#79d6bf';g.font='bold 22px system-ui';g.textAlign='center';g.fillText('MATCH?  •  '+t.level,256,39);
   let en=t.word;g.font='900 72px system-ui';while(g.measureText(en).width>450)g.font='900 '+(parseInt(g.font.match(/\d+px/)[0])-3)+'px system-ui';g.fillStyle='#fff7e5';g.fillText(en,256,118);
   g.strokeStyle='#527b7f';g.beginPath();g.moveTo(35,144);g.lineTo(477,144);g.stroke();g.fillStyle='#d8e4df';let size=52;g.font='bold '+size+'px system-ui, sans-serif';while(g.measureText(t.thai).width>466&&size>13){size-=2;g.font='bold '+size+'px system-ui, sans-serif'}g.fillText(t.thai,256,207);
   g.fillStyle='#8bb6af';g.font='bold 17px system-ui';g.fillText('WORDRANGE  •  SHARED TARGET',256,260);let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
 }
 function createWord(t){let root=joint(wordRoot,t.x,0,t.z),board=joint(root,0,1.50,0);
  ell(root,0,.09,0,.43,.105,.37,pedestal);cyl(root,0,.63,0,.059,.09,1.12,pedestal,8,false);box(board,0,0,0,2.5,1.48,.10,boardMaterial,false);
  let tex=wordTexture(t),face=new T.Mesh(boardGeo,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));face.position.z=.065;board.add(face);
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
   if(r.data.spawn!==p.spawn)r.root.position.set(p.x,0,p.z);r.desired.set(p.x,0,p.z);r.yaw=p.yaw;r.data=p;r.root.visible=p.online&&!p.respawn;r.label.style.opacity=p.online?'1':'0';r.hbar.style.width=p.hp+'%';r.health.hidden=state.mode==='race';
 }
 for(const [id,r] of remotes){if(!seen.has(id)){remoteRoot.remove(r.root);r.label.remove();remotes.delete(id)}}
 }
 function fire(id,kind){let r=remotes.get(id);if(r){if(kind==='slash'||kind==='block'||r.data.weapon===3)r.slashTime=.36;else r.flashTime=.13}}
 const projected=new T.Vector3();
 function frame(dt,x,z,clock){zoneFrame(clock);const labelRects=[];for(const w of words.values()){w.board.rotation.y=Math.atan2(x-w.root.position.x,z-w.root.position.z);w.board.position.y=1.50+Math.sin(clock*1.8+w.data.slot)*.035;let a=Math.min(1,(performance.now()-w.born)/280);w.board.scale.setScalar(.45+.55*a)}for(const r of remotes.values()){
   let dist=r.root.position.distanceTo(r.desired);r.root.position.lerp(r.desired,Math.min(1,dt*10));const turn=Math.atan2(Math.sin(r.yaw-r.root.rotation.y),Math.cos(r.yaw-r.root.rotation.y));r.root.rotation.y+=turn*Math.min(1,dt*11);
   let move=Math.min(1,dist*4);r.phase+=dt*(4+move*8);r.slashTime=Math.max(0,r.slashTime-dt);r.flashTime=Math.max(0,r.flashTime-dt);
   if(r.root.visible&&clock-r.poseAt>(software?.065:.032)){r.poseAt=clock;r.model.pose({move,phase:r.phase,weapon:r.data.weapon,guard:r.data.guard,slash:r.slashTime/.36,flash:r.flashTime})}
   projected.copy(r.root.position);projected.y=2.08;projected.project(camera);const mobile=matchMedia('(pointer:coarse),(max-width:800px),(max-height:520px)').matches;const sx=(projected.x*.5+.5)*innerWidth,sy=(-projected.y*.5+.5)*innerHeight;const reserved=mobile?(innerHeight>innerWidth?165:85):90;let vis=r.root.visible&&sx>16&&sx<innerWidth-16&&sy>reserved&&sy<innerHeight-100&&Math.abs(projected.x)<.98&&Math.abs(projected.y)<.96&&projected.z<1&&(!isFight||arenaSegmentOpen(x,z,r.root.position.x,r.root.position.z));if(vis){vis=!labelRects.some(([lx,ly])=>Math.abs(lx-sx)<105&&Math.abs(ly-sy)<26);if(vis)labelRects.push([sx,sy])}r.label.classList.toggle('active',vis&&(!document.querySelector('.live-panel.expanded')));if(vis){r.label.style.left=(projected.x*.5+.5)*100+'%';r.label.style.top=(-projected.y*.5+.5)*100+'%'}
 }}
 function hitObjects(){return [...remotes.values()].filter(r=>r.root.visible).map(r=>r.hitBox)}
 function canMove(x,z){return arenaOpen(x,z)}
 return {sync,clear,toggleFight,frame,fire,canMove,hitObjects,wordHits,words,find:id=>remotes.get(id),remotes};
}

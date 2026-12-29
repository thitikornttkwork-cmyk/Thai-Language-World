import * as T from './vendor/three.module.min.js';
import {ARENA,arenaOpen,arenaSegmentOpen} from './arena-layout.js';
import {sculpt,bevel,createVanguard,mergeRigid} from './models-v7.js?v=7.1';
export function makeLiveWorld({software=false,scene,camera,terrain,sky,mountains,targetRoot,box,cyl,ball,pipe,mat,pbr,sign,steel,steelLight,wood,woodDark,woodLight,black,gold,dryPatch,contact}){
 const rangeStatics=scene.children.filter(o=>o!==camera&&o!==terrain&&o!==sky&&o!==mountains&&o!==targetRoot&&!o.isLight), saved=new Map();
 const arena=new T.Group(),remoteRoot=new T.Group();scene.add(arena,remoteRoot);arena.visible=false;
 const paint=mat(0xdaba76,.78),dark=mat(0x122631,.65,.45),panel=mat(0x54666d,.82),stripe=mat(0xe3bd73,.48,.4),blue=mat(0x567788,.65),sand=mat(0x8c795c,.65);
 box(arena,0,.02,-9.5,27,.05,30,dryPatch,false);
 // A single original alpine training arena, enclosed by low industrial perimeter walls.
 for(let side of [-1,1]){
   box(arena,side*13.7,1.65,-9.5,.5,3.3,30.5,woodDark);
   box(arena,side*13.42,.25,-9.5,.09,.35,30.4,gold,false);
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
 // Rounded, proportioned original character meshes. Shared geometry and materials keep the draw budget small.
 if(!software)mergeRigid(arena,o=>o.geometry.type==='BoxGeometry');
 const bodyMaterials={
   male:{cloth:pbr(mat(0x344953,.83),'concrete'),armor:pbr(mat(0x25323c,.55,.28),'metal'),accent:mat(0xdbb66b,.54),skin:mat(0xc39370,.87),hair:mat(0x302722,.93)},
   female:{cloth:pbr(mat(0x435e79,.82),'concrete'),armor:pbr(mat(0x26384e,.53,.34),'metal'),accent:mat(0x8bdbc7,.5),skin:mat(0xd3a181,.85),hair:mat(0x28252d,.93)}
 };
 const empty=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),avatarGeo=new T.CapsuleGeometry(.38,1.13,3,8),boot=mat(0x1b282f,.83),metal=mat(0x2c3e45,.43,.45),darkFabric=mat(0x17272f,.93),eyeWhite=mat(0xe8e2d5,.66),eyeDark=mat(0x263439,.65),lip=mat(0x99664f,.9),azure=mat(0x51b9fe,.45),ember=mat(0xff876e,.45);
 const remotes=new Map(),sharedSphere=new T.SphereGeometry(1,software?10:18,software?7:12),smallSphere=new T.SphereGeometry(1,8,5);
 function ell(parent,x,y,z,sx,sy,sz,m,detail=false){const o=new T.Mesh(detail?smallSphere:sharedSphere,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=false;parent.add(o);return o}
 // Profile rings are sculpted into curved cloth, chin, jaw, calf and forearm silhouettes.
 function profile(rings,steps=14){return sculpt(rings,software?Math.max(10,steps):Math.max(18,steps))}
 const torsoGeo=profile([[.75,.10,.09],[.79,.17,.11],[.84,.207,.142],[.98,.177,.133],[1.07,.181,.14],[1.18,.208,.16],[1.32,.246,.153],[1.41,.232,.126],[1.47,.174,.112],[1.52,.073,.070],[1.54,.001,.001]],18);
 const vestGeo=profile([[.97,.17,.13],[1.0,.19,.15],[1.23,.225,.178],[1.40,.227,.148],[1.45,.15,.11],[1.46,.001,.001]],12);
 const headGeo=profile([[1.59,.010,.018,-.018],[1.61,.045,.057,-.018],[1.635,.077,.077,-.013],[1.66,.090,.088,-.006],[1.70,.104,.095],[1.735,.106,.103],[1.775,.107,.106,.004],[1.81,.106,.10,.006],[1.86,.075,.08,.012],[1.891,.001,.001,.016]],20);
 const hairGeo=profile([[1.71,.099,.084,.031],[1.77,.118,.118,.012],[1.83,.119,.113,.014],[1.89,.085,.085,.017],[1.912,.001,.001,.016]],12);
 const thighGeo=profile([[0,.092,.100],[-.10,.103,.108],[-.25,.089,.090],[-.40,.063,.068]],10);
 const calfGeo=profile([[0,.066,.069],[-.09,.084,.079],[-.23,.071,.065],[-.36,.047,.047]],10);
 const armGeo=profile([[0,.073,.073],[-.11,.086,.082],[-.22,.066,.068],[-.29,.053,.055]],10);
 const foreGeo=profile([[0,.056,.054],[-.09,.070,.060],[-.19,.048,.045],[-.23,.043,.041]],10);
 function part(parent,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=false;parent.add(o);return o}
 function joint(parent,x,y,z){let o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function createAvatar(data){
   let root=joint(remoteRoot,data.x,0,data.z),body=joint(root,0,0,0),female=data.operator==='female',m=bodyMaterials[female?'female':'male'],width=female?.92:1.04,team=data.team===0?azure:data.team===1?ember:m.accent;
   body.scale.x=width;
   part(body,torsoGeo,m.cloth);part(body,vestGeo,m.armor);
   // Segmented armor, fitted seams, waist straps and luminous team insignia.
   for(let side of [-1,1]){
    let chest=bevel(body,m.armor,side*.107,1.31,-.15,.185,.205,.065,.024);chest.rotation.y=side*.28;chest.rotation.z=side*.10;
    let band=bevel(body,darkFabric,side*.117,1.168,-.169,.17,.037,.043,.010);band.rotation.z=side*.1;
    for(let i=0;i<3;i++){let rib=bevel(body,i===1?team:metal,side*.141,1.02+i*.044,-.148,.096,.025,.04,.005);rib.rotation.y=side*.25}
    let hip=bevel(body,m.armor,side*.178,.825,-.035,.085,.155,.17,.016);hip.rotation.z=side*.15;
   }
   bevel(body,metal,0,1.25,-.192,.048,.21,.035,.008);
   bevel(body,team,0,1.355,-.211,.055,.052,.022,.008);
   bevel(body,m.armor,0,1.39,.173,.25,.205,.11,.022);
   for(let i=0;i<3;i++)bevel(body,metal,0,1.23+i*.054,.245,.17,.021,.021,.006);
   // Sculpted hips, belt, layered chest harness, back pack and shoulder insignia.
   ell(body,0,.81,0,.20,.13,.14,m.cloth);
   ell(body,0,.89,0,.205,.045,.146,darkFabric);
   box(body,0,.89,-.149,.09,.062,.035,metal,false);
   for(let side of [-1,1]){
    let strap=ell(body,side*.132,1.307,-.151,.035,.171,.024,darkFabric);strap.rotation.z=side*.11;
    ell(body,side*.115,1.10,-.17,.068,.090,.042,m.cloth);
    box(body,side*.115,1.17,-.205,.108,.020,.02,team,false);
    ell(body,side*.176,.88,.011,.04,.074,.086,m.armor);
   }
   ell(body,0,1.334,.155,.166,.174,.064,m.armor);
   box(body,0,1.41,.219,.13,.035,.025,team,false);
   ell(body,0,1.557,.001,.066,.080,.063,m.skin);
   part(body,headGeo,m.skin);part(body,hairGeo,m.hair);
   const details=joint(body,0,0,0);
   // Eyes, eyebrows, nose and mouth remain visible at conversational distances.
   for(let side of [-1,1]){
    ell(details,side*.106,1.714,.002,.025,.042,.018,m.skin,true);
    ell(details,side*.043,1.746,-.093,.029,.013,.011,eyeWhite,true);
    ell(details,side*.043,1.746,-.102,.012,.011,.006,eyeDark,true);
    let brow=ell(details,side*.043,1.769,-.096,.032,.006,.008,m.hair,true);brow.rotation.z=side*.10;
   }
   ell(details,0,1.716,-.098,.022,.033,.022,m.skin,true);
   ell(details,0,1.668,-.089,.032,.006,.008,lip,true);
   let fringe=ell(body,female?-.048:.024,1.821,-.071,.073,.043,.046,m.hair);fringe.rotation.z=female?-.40:.27;
   // Distinct stylized swept locks, sculpted ear protection and facial plane details.
   for(let i=0;i<5;i++){const l=ell(body,-.077+i*.033,1.831+(i%2)*.013,-.075,.030,.058,.042,m.hair);l.rotation.z=female?-.40:-.20+i*.12}
   for(let side of [-1,1]){ell(body,side*.111,1.724,.017,.035,.049,.036,metal);ell(body,side*.128,1.725,.016,.010,.025,.021,team,true);ell(details,side*.051,1.701,-.085,.046,.018,.014,m.skin,true)}
   if(!female){let band=ell(body,0,1.764,-.095,.102,.025,.018,metal);band.rotation.x=-.08;for(let side of [-1,1])ell(body,side*.052,1.751,-.106,.046,.025,.014,darkFabric,true)}
   else {let scarf=ell(body,0,1.56,0,.087,.037,.078,m.armor);scarf.rotation.x=.11}

   if(female){ell(body,0,1.71,.126,.060,.063,.053,m.hair);let pony=ell(body,.038,1.57,.145,.069,.147,.067,m.hair);pony.rotation.z=-.20;ell(body,.014,1.685,.134,.055,.035,.043,team)}
   const legs=[],arms=[];
   for(let side of [-1,1]){
    const leg=joint(body,side*.104,.80,0);part(leg,thighGeo,m.cloth);const knee=joint(leg,0,-.40,0);part(knee,calfGeo,m.cloth);ell(knee,0,0,-.059,.074,.079,.047,m.armor);bevel(knee,metal,0,-.05,-.086,.093,.12,.023,.014);for(let i=0;i<2;i++)bevel(knee,m.armor,0,-.15-i*.055,-.052,.082,.033,.032,.008);ell(knee,0,-.30,0,.068,.089,.067,boot);ell(knee,0,-.348,-.046,.080,.056,.137,boot);ell(knee,0,-.386,-.048,.082,.018,.135,darkFabric);legs.push({leg,knee});
    const arm=joint(body,side*.244,1.43,0);arm.rotation.z=side*.15;arm.rotation.x=-.74;part(arm,armGeo,m.cloth);ell(arm,0,-.054,0,.097,.105,.092,m.armor);let shoulder=bevel(arm,m.armor,side*.039,-.059,-.041,.12,.135,.10,.018);shoulder.rotation.z=side*.25;ell(arm,side*.076,-.07,-.026,.021,.063,.051,team);
    const elbow=joint(arm,0,-.27,0);elbow.rotation.x=-1.22;part(elbow,foreGeo,m.cloth);ell(elbow,0,-.102,-.014,.063,.080,.047,m.armor);bevel(elbow,metal,0,-.13,-.055,.086,.11,.035,.014);ell(elbow,0,-.228,0,.048,.050,.052,boot);arms.push({arm,elbow});
   }
   const prop=joint(body,.097,1.247,-.32);box(prop,0,0,-.085,.092,.086,.35,metal,false);ell(prop,0,0,-.37,.036,.035,.18,darkFabric);box(prop,0,.064,-.056,.085,.04,.12,team,false);ell(prop,0,-.069,-.02,.038,.068,.045,boot);box(prop,0,0,.12,.10,.075,.13,metal,false);
   const sword=createVanguard(body,{metal,amber:team,accent:team,rubber:darkFabric},.65);sword.position.set(.24,1.11,-.25);sword.rotation.set(-.20,0,-.65);sword.visible=data.weapon===3;prop.visible=!sword.visible;
   if(!software){for(let j of [body,details,...legs.flatMap(x=>[x.leg,x.knee]),...arms.flatMap(x=>[x.arm,x.elbow]),prop,sword])mergeRigid(j)}
   const flash=new T.Mesh(new T.OctahedronGeometry(.09),new T.MeshBasicMaterial({color:0xffd891}));flash.position.set(0,0,-.54);prop.add(flash);flash.visible=false;
   const hitBox=new T.Mesh(avatarGeo,empty);hitBox.position.set(0,.965,0);hitBox.userData.livePlayer=data.id;root.add(hitBox);
   const label=document.createElement('div');label.className='player-label'+(data.team===0?' team-azure':data.team===1?' team-ember':'');label.append(document.createTextNode(data.name));const health=document.createElement('i'),hbar=document.createElement('b');health.append(hbar);label.append(health);document.getElementById('playerLabels').append(label);
   root.rotation.y=data.yaw;return {root,body,details,legs,arms,prop,sword,slashTime:0,flash,hitBox,label,hbar,health,desired:new T.Vector3(data.x,0,data.z),yaw:data.yaw,data,phase:0,flashTime:0}
 }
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
 function clear(){for(const r of remotes.values()){remoteRoot.remove(r.root);r.label.remove()}remotes.clear();clearWords();toggleFight(false)}
 function sync(state,self){if(!state)return;syncWords(state);let seen=new Set();for(const p of state.players){if(p.id===self)continue;seen.add(p.id);let r=remotes.get(p.id);if(!r){r=createAvatar(p);remotes.set(p.id,r)}
   if(r.data.spawn!==p.spawn)r.root.position.set(p.x,0,p.z);r.desired.set(p.x,0,p.z);r.yaw=p.yaw;r.data=p;r.root.visible=p.online&&!p.respawn;r.label.style.opacity=p.online?'1':'0';r.hbar.style.width=p.hp+'%';r.health.hidden=state.mode==='race';
 }
 for(const [id,r] of remotes){if(!seen.has(id)){remoteRoot.remove(r.root);r.label.remove();remotes.delete(id)}}
 }
 function fire(id,kind){let r=remotes.get(id);if(r){if(kind==='slash'||kind==='block'||r.data.weapon===3)r.slashTime=.36;else r.flashTime=.13}}
 const projected=new T.Vector3();
 function frame(dt,x,z,clock){const labelRects=[];for(const w of words.values()){w.board.rotation.y=Math.atan2(x-w.root.position.x,z-w.root.position.z);w.board.position.y=1.50+Math.sin(clock*1.8+w.data.slot)*.035;let a=Math.min(1,(performance.now()-w.born)/280);w.board.scale.setScalar(.45+.55*a)}for(const r of remotes.values()){
   let dist=r.root.position.distanceTo(r.desired);r.root.position.lerp(r.desired,Math.min(1,dt*10));const turn=Math.atan2(Math.sin(r.yaw-r.root.rotation.y),Math.cos(r.yaw-r.root.rotation.y));r.root.rotation.y+=turn*Math.min(1,dt*11);
   let move=Math.min(1,dist*4);r.phase+=dt*(4+move*8);r.legs.forEach(({leg,knee},i)=>{let a=Math.sin(r.phase+(i?Math.PI:0));leg.rotation.x=a*.52*move;knee.rotation.x=Math.max(0,-a)*.65*move});r.body.position.y=Math.abs(Math.sin(r.phase))*move*.035;for(let i=0;i<r.arms.length;i++)r.arms[i].arm.rotation.x=-.74+Math.sin(r.phase+i*Math.PI)*.035*move;r.details.visible=r.root.position.distanceTo(camera.position)<11;
   r.prop.visible=r.data.weapon!==3;r.sword.visible=r.data.weapon===3;r.slashTime=Math.max(0,r.slashTime-dt);if(r.sword.visible){const sw=Math.sin(r.slashTime/.36*Math.PI);r.sword.rotation.z=r.data.guard?1.0:-.65+sw*2.3;r.sword.rotation.x=r.data.guard?-.1:-.50+sw*.7;r.arms[1].arm.rotation.x=r.data.guard?-1.25:-.9-sw*.3;r.arms[0].arm.rotation.x=r.data.guard?-1.1:-.3;r.arms[1].elbow.rotation.x=-.75;r.arms[0].elbow.rotation.x=-.65}else{for(let arm of r.arms)arm.elbow.rotation.x=-1.22}
   r.flashTime=Math.max(0,r.flashTime-dt);r.flash.visible=r.flashTime>0;
   projected.copy(r.root.position);projected.y=2.08;projected.project(camera);const mobile=matchMedia('(pointer:coarse),(max-width:800px),(max-height:520px)').matches;const sx=(projected.x*.5+.5)*innerWidth,sy=(-projected.y*.5+.5)*innerHeight;const reserved=mobile?(innerHeight>innerWidth?165:85):90;let vis=r.root.visible&&sx>16&&sx<innerWidth-16&&sy>reserved&&sy<innerHeight-100&&Math.abs(projected.x)<.98&&Math.abs(projected.y)<.96&&projected.z<1&&(!isFight||arenaSegmentOpen(x,z,r.root.position.x,r.root.position.z));if(vis){vis=!labelRects.some(([lx,ly])=>Math.abs(lx-sx)<105&&Math.abs(ly-sy)<26);if(vis)labelRects.push([sx,sy])}r.label.classList.toggle('active',vis&&(!document.querySelector('.live-panel.expanded')));if(vis){r.label.style.left=(projected.x*.5+.5)*100+'%';r.label.style.top=(-projected.y*.5+.5)*100+'%'}
 }}
 function hitObjects(){return [...remotes.values()].filter(r=>r.root.visible).map(r=>r.hitBox)}
 function canMove(x,z){return arenaOpen(x,z)}
 return {sync,clear,toggleFight,frame,fire,canMove,hitObjects,wordHits,words,find:id=>remotes.get(id),remotes};
}

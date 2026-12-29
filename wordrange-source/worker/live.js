// Shared, anonymous arcade rooms. The room revision is the authority for every claim.
const LIVE_MAX=8,LIVE_MS=180000,LIVE_COUNTDOWN=5000,LIVE_HOLD=12000,LIVE_STALE=15000,LIVE_SCHEMA=3;
const liveClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const liveAngle=n=>Math.atan2(Math.sin(n),Math.cos(n));
const liveMode=s=>['race','fight','battle','battle-team','battle-bots','battle-team-bots'].includes(s);
const wordMode=s=>s!=='fight',teamMode=s=>s.includes('-team'),botMode=s=>s.includes('-bots');
const paceValue=n=>[.8,1,1.2].includes(Number(n))?Number(n):1;
const packValue=p=>PACKS.some(x=>x.id===p)?p:'all';
// All values are fictional arcade tuning, not real-world equipment specs.
const WR_LOADOUT=[{interval:170,damage:34,burst:3},{interval:850,damage:65,burst:1},{interval:105,damage:22,burst:4},{interval:460,damage:40,burst:1}];
const WR_UTIL={smoke:{life:5500,ring:3.0},flash:{life:1900,ring:4.0},burst:{life:850,ring:3.2}};
const newUtilities=()=>({smoke:1,flash:1,burst:1});
const TEAM_NAMES=['Azure','Ember'];
function makeRoom(mode,now,opts={}){return {schema:LIVE_SCHEMA,id:crypto.randomUUID(),mode,created:now,start:0,end:0,players:[],events:[],event:0,targets:[],targetSerial:0,pack:packValue(opts.pack),pace:paceValue(opts.pace),botAt:0,zones:[]}}
function liveAwake(p,now){return !p.left&&(p.bot||now-p.seen<LIVE_STALE)}
function liveHumans(s,now){return s.players.filter(p=>!p.bot&&liveAwake(p,now))}
function liveStatus(s,now){return s.end&&now>=s.end?'finished':s.start?(now<s.start?'countdown':'running'):'waiting'}
function liveSpawn(s,p,now){let others=s.players.filter(q=>q.id!==p.id&&liveAwake(q,now)&&!q.respawn);let best=-1,chosen;
 for(const a of ARENA.spawns){let dis=others.length?Math.min(...others.map(q=>Math.hypot(q.x-a[0],q.z-a[1]))):0;if(dis>best){best=dis;chosen=a}}
 p.x=chosen[0];p.z=chosen[1];p.yaw=p.z<-13?Math.PI:0;p.hp=100;p.guard=false;p.utility=newUtilities();p.blinded=0;p.credit=1;p.creditAt=now;p.creditGear=p.weapon;p.respawn=0;p.shield=now+2500;p.spawn=(p.spawn||0)+1;p.moveAt=now;
}
function liveTeam(s,now){if(!teamMode(s.mode))return null;const n=[0,0];for(const p of s.players)if(liveAwake(p,now))n[p.team]++;return n[0]<=n[1]?0:1}
function makePlayer(s,now,opts){let p={id:opts.id,hash:opts.hash||'',name:opts.name,operator:opts.operator==='female'?'female':'male',weapon:Number.isInteger(opts.weapon)?liveClamp(opts.weapon,0,3):0,guard:false,bot:!!opts.bot,team:liveTeam(s,now),seen:now,left:false,score:0,round:0,shots:0,correct:0,words:0,streak:0,tags:0,deaths:0,action:0,lastShot:0,result:null,results:[],spawn:0,think:now+1000};liveSpawn(s,p,now);return p}
const choose=(a,r)=>a[Math.floor(r()*a.length)];
function spawnWord(s,slot,now){const r=seeded(s.id+'-target-'+(++s.targetSerial));let pool=packWords(WORDS,s.pack);if(pool.length<2)pool=WORDS;let word=choose(pool,r),match=r()<.68;let wrong=pool.filter(x=>x.thai!==word.thai);let th=match?word.thai:choose(wrong,r).thai;
 // Coordinates are generated once, persisted, and sent to everybody.
 let x,z;for(let i=0;i<100;i++){x=Math.round((-11.5+r()*23)*10)/10;z=Math.round((-22+r()*25)*10)/10;if(arenaOpen(x,z,1.0)&&s.targets.every(t=>t.slot===slot||Math.hypot(t.x-x,t.z-z)>3.5))break}
 if(!arenaOpen(x,z,.75)) [x,z]=ARENA.spawns[slot%ARENA.spawns.length];
 return {id:s.id.slice(0,8)+'-'+s.targetSerial,slot,x,z,word:word.word,thai:th,correct:match,level:word.level,ready:now+650};
}
function liveEvent(s,kind,p,q,now,extra={}){s.events.push({n:++s.event,kind,from:p.id,to:q?.id||null,fromName:p.name,toName:q?.name||null,at:now,...extra});if(s.events.length>32)s.events.shift()}
function claim(s,p,t,now){if(!t||t.ready>now)return 'claimed';let good=t.correct;let delta=good?100:-25;p.score=Math.max(0,p.score+delta);if(good){p.correct++;p.words++;p.round=p.words;p.streak++}else p.streak=0;
 liveEvent(s,good?'word':'wrong',p,null,now,{target:t.id,word:t.word,delta});s.targets=s.targets.filter(a=>a.id!==t.id);s.targets.push(spawnWord(s,t.slot,now));return good?'word':'wrong'}
function hostile(s,p,q,now){return q&&q.id!==p.id&&liveAwake(q,now)&&!q.respawn&&q.shield<=now&&s.mode!=='race'&&(!teamMode(s.mode)||q.team!==p.team)}
function harm(s,p,q,now,damage,kind){q.hp=Math.max(0,q.hp-damage);if(kind!=='burst')p.correct++;liveEvent(s,kind,p,q,now,{gear:p.weapon,damage});if(q.hp===0){q.deaths++;q.respawn=now+2800;p.tags++;p.score+=s.mode==='fight'?1:50;liveEvent(s,'eliminate',p,q,now,{gear:p.weapon});return 'eliminate'}return kind}
function tag(s,p,q,now,slash=false,focus=false){
 if(!hostile(s,p,q,now))return '';
 // Legendary Vanguard automatically deflects every ranged arcade hit, regardless of facing.
 if(!slash&&q.weapon===3){liveEvent(s,'deflect',p,q,now,{gear:p.weapon});return 'deflect'}
 if(slash&&q.weapon===3&&q.guard){liveEvent(s,'block',p,q,now,{gear:p.weapon});return 'block'}
 return harm(s,p,q,now,slash?40:p.weapon===1?(focus?100:65):WR_LOADOUT[p.weapon]?.damage||34,slash?'slash':'tag');
}
function smokeBetween(s,x,z,xx,zz,now){
 for(const o of s.zones||[]){if(o.type!=='smoke'||o.end<=now)continue;const dx=xx-x,dz=zz-z,len=dx*dx+dz*dz,t=len?liveClamp(((o.x-x)*dx+(o.z-z)*dz)/len,0,1):0;if(Math.hypot(x+t*dx-o.x,z+t*dz-o.z)<WR_UTIL.smoke.ring)return true}return false
}
function utilityAction(s,p,a,now){
 const type=a.utility;if(!WR_UTIL[type]||s.mode==='race'||Number(p.blinded)>now)return {kind:'miss',ok:false};
 p.utility??=newUtilities();if(!p.utility[type])return {kind:'empty',ok:false};
 const x=Number(a.x),z=Number(a.z);if(!Number.isFinite(x)||!Number.isFinite(z)||!arenaOpen(x,z,.05)||Math.hypot(x-p.x,z-p.z)>10||!arenaSegmentOpen(p.x,p.z,x,z))return {kind:'miss',ok:false};
 p.utility[type]--;const rule=WR_UTIL[type],zone={id:crypto.randomUUID(),type,x,z,start:now,end:now+rule.life,from:p.id};s.zones??=[];s.zones.push(zone);s.zones=s.zones.filter(o=>o.end>now).slice(-24);liveEvent(s,'utility',p,null,now,{...zone});
 for(const q of s.players){if(!hostile(s,p,q,now)||Math.hypot(x-q.x,z-q.z)>rule.ring||!arenaSegmentOpen(x,z,q.x,q.z))continue;if(type==='flash'){q.blinded=now+rule.life;liveEvent(s,'dazzled',p,q,now)}else if(type==='burst')harm(s,p,q,now,55,'burst')}
 return {kind:'utility',ok:true,utility:type,zone:zone.id}
}
function spendShot(p,now){const gear=p.weapon,rule=WR_LOADOUT[gear];if(!rule)return false;const last=p.creditAt??now;let credit=p.creditGear===gear?Math.min(rule.burst,(p.credit??1)+Math.max(0,now-last)/rule.interval):1;p.creditAt=now;p.creditGear=gear;p.credit=credit;if(credit<1)return false;p.credit=credit-1;p.lastShot=now;return true}
function addBots(s,now){if(!botMode(s.mode))return;let humans=liveHumans(s,now).length;if(!humans)return;let count=Math.min(3,4-humans);for(let i=0;i<count;i++){
  let id='bot-'+i;if(s.players.some(p=>p.id===id))continue;
  s.players.push(makePlayer(s,now,{id,name:['BOT Nova','BOT Echo','BOT Orion'][i],operator:i%2?'female':'male',weapon:i===2?3:i,bot:true}));
 }}
function botTick(s,now){if(!botMode(s.mode)||now-s.botAt<550)return;let dt=liveClamp((now-s.botAt)/1000,.1,1);s.botAt=now;let r=seeded(s.id+'-bots-'+Math.floor(now/500));
 for(const p of s.players){if(!p.bot||p.respawn)continue;
  let targets=s.targets.filter(t=>t.ready<=now&&t.correct),near=targets.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]; let opponents=s.players.filter(q=>q.id!==p.id&&liveAwake(q,now)&&!q.respawn&&q.shield<=now&&(!teamMode(s.mode)||p.team!==q.team));
  const blade=p.weapon===3;const rival=blade?opponents.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]:null;
  const target=rival||near||choose(ARENA.spawns,r);let tx=target.x??target[0],tz=target.z??target[1],dx=tx-p.x,dz=tz-p.z,dist=Math.hypot(dx,dz);
  if(blade)p.guard=!!rival&&dist<2.45&&r()<.32;
  if(dist>2){let a=Math.atan2(dz,dx),speed=2.15*s.pace*dt;for(let angle of [0,.85,-.85,1.6,-1.6,Math.PI]){let x=p.x+Math.cos(a+angle)*speed,z=p.z+Math.sin(a+angle)*speed;if(arenaOpen(x,z)){p.x=x;p.z=z;p.yaw=Math.atan2(-Math.cos(a+angle),-Math.sin(a+angle));break}}}
  if(p.think>now)continue;p.think=now+1800+r()*2600;
  if(blade){if(near&&Math.hypot(near.x-p.x,near.z-p.z)<2.6&&arenaSegmentOpen(p.x,p.z,near.x,near.z)&&r()<.7){p.shots++;claim(s,p,near,now);continue}if(rival&&dist<=2.6&&!p.guard&&arenaSegmentOpen(p.x,p.z,rival.x,rival.z)){p.yaw=Math.atan2(p.x-rival.x,p.z-rival.z);p.shots++;tag(s,p,rival,now,true)}continue}
  if(near&&dist<6.5&&arenaSegmentOpen(p.x,p.z,near.x,near.z)&&r()<.83){p.shots++;claim(s,p,near,now);continue}
  let q=opponents.find(q=>Math.hypot(p.x-q.x,p.z-q.z)<8&&arenaSegmentOpen(p.x,p.z,q.x,q.z));if(q&&r()<.45){p.yaw=Math.atan2(p.x-q.x,p.z-q.z);p.shots++;if(!smokeBetween(s,p.x,p.z,q.x,q.z,now))tag(s,p,q,now,false,p.weapon===1&&r()<.45)}
 }
}
function liveTick(s,now){
 let status=liveStatus(s,now);if(status==='waiting'||status==='countdown'){
  s.players=s.players.filter(p=>liveAwake(p,now));let h=liveHumans(s,now).length;if(h===0)s.players=s.players.filter(p=>!p.bot);else addBots(s,now);
  if(h>=(botMode(s.mode)?1:2)&&!s.start){s.start=now+LIVE_COUNTDOWN;s.end=s.start+LIVE_MS;s.players.forEach(p=>{p.shield=s.start+2500})}
  if(h<(botMode(s.mode)?1:2)&&s.start&&now<s.start){s.start=0;s.end=0}
 }
 if(liveStatus(s,now)==='running'){
  s.zones=(s.zones||[]).filter(z=>z.end>now);
  if(wordMode(s.mode)&&!s.targets.length){for(let i=0;i<8;i++)s.targets.push(spawnWord(s,i,now));s.botAt=now}
  for(const p of s.players)if(p.respawn&&p.respawn<=now&&liveAwake(p,now))liveSpawn(s,p,now);
  botTick(s,now);
 }
}
function livePublic(s,now,p){
 const status=liveStatus(s,now),players=s.players.map(q=>({id:q.id,name:q.name,operator:q.operator,weapon:q.weapon,guard:!!q.guard,blinded:Math.max(0,(q.blinded||0)-now),utility:q.id===p?.id?(q.utility||newUtilities()):undefined,bot:q.bot,team:q.team,x:q.x,z:q.z,yaw:q.yaw,hp:q.hp,respawn:q.respawn,shield:q.shield,spawn:q.spawn,score:q.score,round:q.round,shots:q.shots,correct:q.correct,words:q.words,tags:q.tags,deaths:q.deaths,online:liveAwake(q,now)}));
 players.sort((a,b)=>b.score-a.score||b.words-a.words||a.deaths-b.deaths||a.name.localeCompare(b.name));
 const teams=teamMode(s.mode)?TEAM_NAMES.map((name,team)=>({team,name,score:players.filter(q=>q.team===team).reduce((a,q)=>a+q.score,0),words:players.filter(q=>q.team===team).reduce((a,q)=>a+q.words,0)})):[];
 // The correct/incorrect flag is intentionally not sent.
 const targets=s.targets.map(({correct,...t})=>t);
 return {ok:true,room:s.id,mode:s.mode,pack:s.pack,pace:s.pace,status,now,start:s.start,end:s.end,remaining_ms:status==='waiting'?LIVE_MS:status==='countdown'?s.start-now:Math.max(0,s.end-now),players,events:s.events,targets,teams,zones:(s.zones||[]).filter(o=>o.end>now),me:p?.id,last_action:p?.action||0,last_result:p?.result||null,action_results:p?.results||[],active:players.filter(q=>q.online&&!q.bot).length,bots:players.filter(q=>q.online&&q.bot).length}
}
function liveMove(s,p,b,now){
 if(p.respawn)return;let x=Number(b.x),z=Number(b.z),yaw=Number(b.yaw),weapon=Number(b.weapon);
 if(Number.isInteger(weapon)&&weapon>=0&&weapon<=(3))p.weapon=weapon;
 p.guard=p.weapon===3&&b.guard===true;p.focus=p.weapon===1&&b.focus===true;
 if(Number.isFinite(yaw))p.yaw=liveAngle(yaw);
 if(!Number.isFinite(x)||!Number.isFinite(z))return;
 const dt=liveClamp((now-p.moveAt)/1000,.015,1.4),maxStep=4.8*s.pace*dt+.43,dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz);if(len>maxStep){x=p.x+dx*maxStep/len;z=p.z+dz*maxStep/len}
 const n=Math.max(1,Math.ceil(Math.hypot(x-p.x,z-p.z)/.2));for(let i=1;i<=n;i++){let t=i/n;if(!arenaOpen(p.x+(x-p.x)*t,p.z+(z-p.z)*t))return}
 if(Math.hypot(x-p.x,z-p.z)>.015){p.x=x;p.z=z;p.moveAt=now}
}
function liveAction(s,p,a,now){
 if(!a||!Number.isInteger(a.seq)||a.seq!==p.action+1)return;
 p.action=a.seq;let result={seq:a.seq,ok:false,kind:'miss'};
 try{
  if(liveStatus(s,now)!=='running'||p.respawn||!liveAwake(p,now))return;
  if(a.kind==='utility'){result={seq:a.seq,...utilityAction(s,p,a,now)};return}
  if(p.guard||p.blinded>now||(a.gear!=null&&a.gear!==p.weapon)||!spendShot(p,now))return;
  p.shots++;
  if((a.kind==='word'||a.kind==='word-slash')&&wordMode(s.mode)){
   if((a.kind==='word-slash')!==(p.weapon===3))return;
   let t=s.targets.find(x=>x.id===a.target);if(!t||t.ready>now){result.kind='claimed';return}
   if(Math.hypot(t.x-p.x,t.z-p.z)>(p.weapon===3?2.8:20)||!arenaSegmentOpen(p.x,p.z,t.x,t.z))return;
   if(p.weapon!==3&&smokeBetween(s,p.x,p.z,t.x,t.z,now)){result.kind='smoke';return}
   let k=claim(s,p,t,now);result={seq:a.seq,ok:k==='word',kind:k,word:t.word,score:p.score,thai:WORDS.find(w=>w.word===t.word)?.thai};return
  }
  const slash=a.kind==='slash';if((slash?p.weapon!==3:a.kind!=='shot'||p.weapon===3)||typeof a.target!=='string')return;
  let q=s.players.find(x=>x.id===a.target);if(!q||q.id===p.id)return;if(Math.hypot(q.x-p.x,q.z-p.z)>(slash?2.8:30)||!arenaSegmentOpen(p.x,p.z,q.x,q.z))return;
  if(!slash&&smokeBetween(s,p.x,p.z,q.x,q.z,now)){result.kind='smoke';return}
  const k=tag(s,p,q,now,slash,!!a.focus&&p.weapon===1);if(k)result={seq:a.seq,ok:k!=='block'&&k!=='deflect',kind:k,target:q.id,hp:q.hp};
 }finally{p.result=result;p.results??=[];p.results.push(result);p.results=p.results.slice(-14)}
}
async function liveRead(db,mode){return db.prepare('SELECT * FROM live_rooms WHERE mode=?').bind(mode).first()}
async function liveCAS(db,row,s,now){const u=await db.prepare('UPDATE live_rooms SET state_json=?,revision=revision+1,updated_at=? WHERE mode=? AND revision=?').bind(JSON.stringify(s),now,s.mode,row.revision).run();return u.meta.changes===1}
async function handleLive(request,db){
 if(request.method!=='POST')return fail('Method not allowed.',405);
 const b=await parse(request),path=new URL(request.url).pathname,mode=b.mode;
 if(!liveMode(mode))return fail('Choose a valid match mode.');
 if(!['/api/live/join','/api/live/sync','/api/live/leave'].includes(path))return fail('Not found.',404);
 const join=path.endsWith('/join'),leave=path.endsWith('/leave');let id,token,hash,name;
 if(join){name=normalizeName(b.name);if(!validName(name))return fail('Nickname must contain 2–24 letters or numbers.');id=crypto.randomUUID();token=crypto.randomUUID()+crypto.randomUUID();hash=await sha(token)}
 else{if(typeof b.id!=='string'||typeof b.room!=='string'||typeof b.token!=='string'||b.id.length>60||b.room.length>60||b.token.length>100)return fail('Session invalid.',401);id=b.id;hash=await sha(b.token)}
 for(let attempt=0;attempt<14;attempt++){
  const now=Date.now();let row=await liveRead(db,mode);
  if(!row){if(!join)return fail('Room not found.',410);const s=makeRoom(mode,now,b);await db.prepare('INSERT OR IGNORE INTO live_rooms(mode,revision,state_json,updated_at) VALUES(?,0,?,?)').bind(mode,JSON.stringify(s),now).run();continue}
  let s=JSON.parse(row.state_json),original=JSON.stringify(s);
  if(s.schema!==LIVE_SCHEMA){if(!join)return fail('Match updated. Rejoin.',410);s=makeRoom(mode,now,b)}
  if(join&&!liveHumans(s,now).length)s=makeRoom(mode,now,b);
  liveTick(s,now);let p;
  if(join){
   if(liveStatus(s,now)==='finished'){if(now-s.end<LIVE_HOLD)return fail('Match ended · next room opens in '+Math.ceil((s.end+LIVE_HOLD-now)/1000)+'s.',409);s=makeRoom(mode,now,b)}
   if(s.players.length>=LIVE_MAX){const i=s.players.findIndex(p=>p.bot);if(i>=0)s.players.splice(i,1);else return fail('Room full (8 players). Try after this match.',409)}
   if(s.end&&s.end-now<30000)return fail('Round almost over. Wait for the next match.',409);
   if(s.players.some(q=>!q.bot&&liveAwake(q,now)&&q.name.toLocaleLowerCase('en-US')===name.toLocaleLowerCase('en-US')))return fail('Nickname is already in this room. Choose another.',409);
   p=makePlayer(s,now,{id,hash,name,operator:b.operator,weapon:b.weapon});s.players.push(p);liveTick(s,now);
  }else{
   if(s.id!==b.room)return fail('This match has ended.',410);p=s.players.find(q=>!q.bot&&q.id===id&&q.hash===hash);if(!p||p.left)return fail('Room session expired. Rejoin.',401);
   if(liveStatus(s,now)==='finished')return json(livePublic(s,now,p));
   if(leave){p.left=true;p.seen=now;liveTick(s,now)}
   else{if(now-p.seen>3500||b.action||(Array.isArray(b.actions)&&b.actions.length)||Math.abs(Number(b.x)-p.x)>.015||Math.abs(Number(b.z)-p.z)>.015||Math.abs(liveAngle(Number(b.yaw)-p.yaw))>.01||b.weapon!==p.weapon||!!b.guard!==!!p.guard)p.seen=now;liveMove(s,p,b,now);if(Array.isArray(b.actions)){for(const a of b.actions.slice(0,8))liveAction(s,p,a,now)}else liveAction(s,p,b.action,now);liveTick(s,now)}
  }
  if(JSON.stringify(s)===original||await liveCAS(db,row,s,now)){const pub=livePublic(s,now,p);if(join)pub.token=token;return json(pub)}
 }
 return fail('Room is busy. Reconnecting…',503)
}

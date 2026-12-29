import assert from 'node:assert/strict';import worker from '../dist/server/index.js';import {localDb} from './local-db.mjs';import {WORDS} from '../dist/words.js';
const DB=localDb();let now=1798512000000;Date.now=()=>now;
async function api(path,body,status=200){let r=await worker.fetch(new Request('https://range.test/api/live/'+path,{method:'POST',body:JSON.stringify(body)}),{DB});let d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d}
const session=a=>({mode:a.mode,room:a.room,id:a.me,token:a.token}),time=ms=>now+=ms;
async function fixture(mode,fn){let row=await DB.prepare('SELECT * FROM live_rooms WHERE mode=?').bind(mode).first(),s=JSON.parse(row.state_json);fn(s);await DB.prepare('UPDATE live_rooms SET state_json=? WHERE mode=?').bind(JSON.stringify(s),mode).run()}
async function sync(a,extra={}){return api('sync',{...session(a),...extra})}
const a=await api('join',{mode:'race',name:'AtlasQA',operator:'male',pack:'daily',pace:1.2}),b=await api('join',{mode:'race',name:'LyraQA',operator:'female',pack:'academic',pace:.8});
assert.equal(a.room,b.room);assert.equal(a.status,'waiting');assert.equal(b.status,'countdown');assert.equal(b.pack,'daily');assert.equal(b.pace,1.2);assert.equal(b.active,2);assert.equal(b.bots,0);
time(5200);let aa=await sync(a),bb=await sync(b);assert.equal(aa.status,'running');assert.equal(aa.targets.length,8);assert.deepEqual(aa.targets,bb.targets);assert.ok(!('correct' in aa.targets[0]));
let t=aa.targets.find(t=>WORDS.find(w=>w.word===t.word).thai===t.thai);assert.ok(t);
await fixture('race',s=>{for(const p of s.players){p.x=t.x;p.z=t.z;p.seen=now;p.moveAt=now}let x=s.targets.find(x=>x.id===t.id);x.ready=0});
time(800);let action={kind:'word',target:t.id,seq:1};const [x,y]=await Promise.all([sync(a,{action}),sync(b,{action})]);assert.equal([x.last_result.kind,y.last_result.kind].filter(x=>x==='word').length,1);assert.equal([x.last_result.kind,y.last_result.kind].filter(x=>x==='claimed').length,1);let final=await sync(a);assert.equal(final.players.reduce((s,p)=>s+p.score,0),100);assert.ok(!final.targets.some(q=>q.id===t.id));assert.equal(final.targets.length,8);assert.deepEqual(final.targets,(await sync(b)).targets);
await sync(a,{action});assert.equal((await sync(a)).players.reduce((s,p)=>s+p.score,0),100);await api('sync',{...session(b),token:'forged'},401);
const c=await api('join',{mode:'battle-team-bots',name:'TeamQA',pace:.8});assert.equal(c.status,'countdown');assert.equal(c.active,1);assert.equal(c.bots,3);assert.equal(c.teams.length,2);assert.equal(c.players.filter(p=>p.team===0).length,2);time(5300);let cc=await sync(c);assert.equal(cc.status,'running');assert.equal(cc.targets.length,8);assert.equal(new Set(cc.targets.map(t=>t.task)).size,7);assert.ok(cc.targets.every(t=>t.question&&t.answer&& !('correct' in t)&&!('solution' in t)));assert.ok(cc.targets.some(t=>t.task==='listen'&&t.audioWord));
let ally=cc.players.find(p=>p.id!==c.me&&p.team===cc.players.find(p=>p.id===c.me).team);await fixture(c.mode,s=>{let p=s.players.find(x=>x.id===c.me),q=s.players.find(x=>x.id===ally.id);Object.assign(p,{x:-10,z:0,seen:now});Object.assign(q,{x:-10,z:-3,shield:0});s.botAt=now;s.players.filter(x=>x.bot).forEach(x=>x.think=now+100000)});cc=await sync(c,{action:{seq:1,kind:'shot',target:ally.id}});assert.equal(cc.last_result.ok,false);assert.equal(cc.players.find(p=>p.id===ally.id).hp,100);
const d=await api('join',{mode:'fight',name:'FighterA'}),e=await api('join',{mode:'fight',name:'FighterB'});time(5200);await fixture('fight',s=>{for(let [i,p] of s.players.entries())Object.assign(p,{x:-10,z:-2-i*3,seen:now,moveAt:now,shield:0})});
for(let i=1;i<=3;i++){time(500);let r=await sync(d,{action:{seq:i,kind:'shot',target:e.me}});assert.equal(r.last_result.ok,true);if(i===3){assert.equal(r.last_result.kind,'eliminate');assert.equal(r.players.find(p=>p.id===d.me).score,1)}}
time(3000);assert.equal((await sync(e)).players.find(p=>p.id===e.me).hp,100);time(180000);assert.equal((await sync(d)).status,'finished');
const teamNo=await api('join',{mode:'battle-team',name:'NoBotQA'});assert.equal(teamNo.status,'waiting');assert.equal(teamNo.bots,0);
const single=await api('join',{mode:'battle-bots',name:'SoloQA'});assert.equal(single.bots,3);assert.equal(single.status,'countdown');
console.log('PASS shared target identity and atomic simultaneous claim; pack/pace; bots and team; friendly-fire immunity; PvP, respawn and clock; race with no bots.');
// Duel rules: equipment, distance, guard, guard release, and sword-only action.
const swordA=await api('join',{mode:'battle',name:'SwordA',weapon:3}),swordB=await api('join',{mode:'battle',name:'SwordB',weapon:3});
time(5300);await fixture('battle',s=>{for(const [i,p] of s.players.entries())Object.assign(p,{x:-10,z:-2-i*1.8,seen:now,moveAt:now,shield:0})});
let g=await sync(swordB,{weapon:3,guard:true});assert.equal(g.players.find(p=>p.id===swordB.me).guard,true);
let r=await sync(swordA,{weapon:3,action:{seq:1,kind:'slash',target:swordB.me}});assert.equal(r.last_result.kind,'block');assert.equal(r.players.find(p=>p.id===swordB.me).hp,100);
time(560);await sync(swordB,{weapon:3,guard:false});r=await sync(swordA,{weapon:3,action:{seq:2,kind:'slash',target:swordB.me}});assert.equal(r.last_result.kind,'slash');assert.equal(r.players.find(p=>p.id===swordB.me).hp,60);
time(560);r=await sync(swordA,{weapon:3,action:{seq:3,kind:'shot',target:swordB.me}});assert.equal(r.last_result.kind,'miss');
time(560);await fixture('battle',s=>{s.players.find(p=>p.id===swordB.me).z=-9;});r=await sync(swordA,{weapon:3,action:{seq:4,kind:'slash',target:swordB.me}});assert.equal(r.last_result.kind,'miss');
time(560);r=await sync(swordA,{weapon:0,action:{seq:5,kind:'slash',target:swordB.me}});assert.equal(r.last_result.kind,'miss');
console.log('PASS duel equipment, guard/block, successful blade hit, no sword ranged shots, distance check, no slash with ranged equipment');
// V10: guard is directional and limited; independent fictional weapon tradeoffs;
// scoped/normal precision; blade words; utilities and synchronized outcomes.
time(560);await fixture('battle',s=>{let [p,q]=s.players;Object.assign(p,{x:-10,z:-2,seen:now,moveAt:now,shield:0,weapon:0,credit:3,creditAt:now,creditGear:0});Object.assign(q,{x:-10,z:-4,seen:now,moveAt:now,shield:0,hp:100,weapon:3,guard:false,yaw:Math.PI/2})});
r=await sync(swordA,{weapon:0,actions:[{seq:6,kind:'shot',target:swordB.me,gear:0},{seq:7,kind:'shot',target:swordB.me,gear:0}]});
assert.equal(r.last_result.kind,'tag');assert.equal(r.action_results.find(a=>a.seq===6).kind,'tag');assert.equal(r.players.find(p=>p.id===swordB.me).hp,32);
time(1000);await fixture('battle',s=>{let [p,q]=s.players;Object.assign(q,{weapon:0,hp:100});Object.assign(p,{credit:3,creditGear:0,creditAt:now})});
r=await sync(swordA,{weapon:0,actions:[{seq:8,kind:'shot',target:swordB.me,gear:0},{seq:9,kind:'shot',target:swordB.me,gear:0}]});assert.equal(r.players.find(x=>x.id===swordB.me).hp,32);
time(1000);await fixture('battle',s=>{let [p,q]=s.players;Object.assign(q,{hp:100});Object.assign(p,{credit:4,creditGear:2,creditAt:now})});
r=await sync(swordA,{weapon:2,actions:[{seq:10,kind:'shot',target:swordB.me,gear:2},{seq:11,kind:'shot',target:swordB.me,gear:2},{seq:12,kind:'shot',target:swordB.me,gear:2}]});assert.equal(r.players.find(x=>x.id===swordB.me).hp,34);
time(1000);await fixture('battle',s=>{s.players[1].hp=100});
r=await sync(swordA,{weapon:1,action:{seq:13,kind:'shot',target:swordB.me,gear:1,focus:false}});assert.equal(r.players.find(x=>x.id===swordB.me).hp,35);
time(950);await fixture('battle',s=>{s.players[1].hp=100});
r=await sync(swordA,{weapon:1,action:{seq:14,kind:'shot',target:swordB.me,gear:1,focus:true}});assert.equal(r.last_result.kind,'eliminate');
time(3100);await sync(swordB);await fixture('battle',s=>{let p=s.players[0],q=s.players[1];Object.assign(p,{x:-10,z:-2,seen:now,moveAt:now,shield:0});Object.assign(q,{x:-10,z:-4,seen:now,moveAt:now,shield:0,hp:100});let t=s.targets.find(t=>t.correct);Object.assign(t,{x:-10,z:-3,ready:0});});
const swordTarget=(await sync(swordA)).targets.find(t=>t.x===-10&&t.z===-3);
r=await sync(swordA,{weapon:3,action:{seq:15,kind:'word-slash',target:swordTarget.id,gear:3}});assert.equal(r.last_result.kind,'word');
time(600);r=await sync(swordA,{weapon:3,action:{seq:16,kind:'utility',utility:'smoke',x:-10,z:-3}});assert.equal(r.last_result.kind,'utility');assert.equal(r.zones[0].type,'smoke');assert.equal(r.players.find(x=>x.id===swordA.me).utility.smoke,0);
time(600);r=await sync(swordA,{weapon:0,action:{seq:17,kind:'shot',target:swordB.me,gear:0}});assert.equal(r.last_result.kind,'smoke');
time(600);r=await sync(swordA,{action:{seq:18,kind:'utility',utility:'flash',x:-10,z:-4}});assert.equal(r.last_result.kind,'utility');assert.ok(r.players.find(x=>x.id===swordB.me).blinded>0);assert.equal((await sync(swordB)).zones.length,2);
time(600);r=await sync(swordA,{action:{seq:19,kind:'utility',utility:'burst',x:-10,z:-4}});assert.equal(r.last_result.kind,'utility');assert.equal(r.players.find(x=>x.id===swordB.me).hp,45);
r=await sync(swordA,{action:{seq:20,kind:'utility',utility:'burst',x:-10,z:-4}});assert.equal(r.last_result.kind,'empty');
console.log('PASS V10 batched auto fire, weapon tradeoffs, precision damage, blade learning, smoke, flash, burst and shared inventories.');
time(1000);await fixture('battle',s=>{let [p,q]=s.players;Object.assign(p,{x:-10,z:-2,seen:now,moveAt:now,shield:0,weapon:0,credit:3,creditAt:now,creditGear:0});Object.assign(q,{x:-10,z:-4,seen:now,moveAt:now,shield:0,hp:100,weapon:3,guard:true,guardEnergy:65,guardAt:now,yaw:Math.PI,blinded:0});s.zones=[]});
r=await sync(swordA,{weapon:0,actions:[21,22,23].map(seq=>({seq,kind:'shot',target:swordB.me,gear:0}))});
assert.deepEqual(r.action_results.slice(-3).map(a=>a.kind),['deflect','deflect','tag']);assert.equal(r.players.find(p=>p.id===swordB.me).hp,66);assert.equal(r.players.find(p=>p.id===swordB.me).guardEnergy,5);
time(700);await fixture('battle',s=>{let q=s.players[1];Object.assign(q,{hp:100,guard:true,guardEnergy:100,guardAt:now,yaw:0})});
r=await sync(swordA,{weapon:0,action:{seq:24,kind:'shot',target:swordB.me,gear:0}});assert.equal(r.last_result.kind,'tag');assert.equal(r.players.find(p=>p.id===swordB.me).hp,66);
await fixture('battle',s=>{Object.assign(s.players[1],{guardEnergy:5,guardAt:now})});await sync(swordB,{weapon:3,guard:false});time(3000);r=await sync(swordB,{weapon:3,guard:false});assert.ok(r.players.find(p=>p.id===swordB.me).guardEnergy>=80);
console.log('PASS V10 all seven shared question types; frontal active guard, finite energy and recharge; rear hit damages through guard.');

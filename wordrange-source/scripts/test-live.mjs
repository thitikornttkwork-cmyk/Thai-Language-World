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
const c=await api('join',{mode:'battle-team-bots',name:'TeamQA',pace:.8});assert.equal(c.status,'countdown');assert.equal(c.active,1);assert.equal(c.bots,3);assert.equal(c.teams.length,2);assert.equal(c.players.filter(p=>p.team===0).length,2);time(5300);let cc=await sync(c);assert.equal(cc.status,'running');assert.equal(cc.targets.length,4);assert.equal(new Set(cc.targets.map(t=>t.task)).size,1);assert.equal(cc.battle.modes.length,7);assert.ok(!('choices' in cc.battle));assert.equal(new Set(cc.targets.map(t=>t.letter)).size,4);assert.ok(cc.targets.every(t=>t.question&&t.answer&& !('correct' in t)&&!('solution' in t)));assert.ok(cc.targets.every(t=>t.question===cc.battle.question&&t.roundId===cc.battle.id));
let ally=cc.players.find(p=>p.id!==c.me&&p.team===cc.players.find(p=>p.id===c.me).team);await fixture(c.mode,s=>{let p=s.players.find(x=>x.id===c.me),q=s.players.find(x=>x.id===ally.id);Object.assign(p,{x:-10,z:0,seen:now});Object.assign(q,{x:-10,z:-3,shield:0});s.botAt=now;s.players.filter(x=>x.bot).forEach(x=>x.think=now+100000)});cc=await sync(c,{action:{seq:1,kind:'shot',target:ally.id}});assert.equal(cc.last_result.ok,false);assert.equal(cc.players.find(p=>p.id===ally.id).hp,100);
const d=await api('join',{mode:'fight',name:'FighterA'}),e=await api('join',{mode:'fight',name:'FighterB'});time(5200);await fixture('fight',s=>{for(let [i,p] of s.players.entries())Object.assign(p,{x:-10,z:-2-i*3,seen:now,moveAt:now,shield:0})});
for(let i=1;i<=3;i++){time(500);let r=await sync(d,{action:{seq:i,kind:'shot',target:e.me}});assert.equal(r.last_result.ok,true);if(i===3){assert.equal(r.last_result.kind,'eliminate');assert.equal(r.players.find(p=>p.id===d.me).score,1)}}
time(3000);assert.equal((await sync(e)).players.find(p=>p.id===e.me).hp,100);time(180000);assert.equal((await sync(d)).status,'finished');
const teamNo=await api('join',{mode:'battle-team',name:'NoBotQA'});assert.equal(teamNo.status,'waiting');assert.equal(teamNo.bots,0);
const single=await api('join',{mode:'battle-bots',name:'SoloQA'});assert.equal(single.bots,3);assert.equal(single.status,'countdown');
console.log('PASS shared target identity and atomic simultaneous claim; pack/pace; bots and team; friendly-fire immunity; PvP, respawn and clock; race with no bots.');
// Duel rules: equipment, distance, guard, guard release, and sword-only action.
const swordA=await api('join',{mode:'battle',name:'SwordA',weapon:3}),swordB=await api('join',{mode:'battle',name:'SwordB',weapon:3});
time(5300);await fixture('battle',s=>{for(const [i,p] of s.players.entries())Object.assign(p,{x:-10,z:-2-i*1.8,seen:now,moveAt:now,shield:0,yaw:i?Math.PI:0})});
let g=await sync(swordB,{weapon:3,guard:false});assert.equal(g.players.find(p=>p.id===swordB.me).guard,false);
let r=await sync(swordA,{weapon:3,action:{seq:1,kind:'slash',target:swordB.me}});assert.equal(r.last_result.kind,'block');assert.equal(r.players.find(p=>p.id===swordB.me).hp,100);
time(560);await sync(swordB,{weapon:3,guard:false,yaw:0});r=await sync(swordA,{weapon:3,action:{seq:2,kind:'slash',target:swordB.me}});assert.equal(r.last_result.kind,'slash');assert.equal(r.players.find(p=>p.id===swordB.me).hp,60);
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
r=await sync(swordA,{weapon:3,action:{seq:15,kind:'word-slash',target:swordTarget.id,gear:3}});assert.equal(r.last_result.kind,'word');assert.equal(r.battle.phase,'question');assert.equal(r.battle.questionNumber,2);
await sync(swordA);
time(600);r=await sync(swordA,{weapon:3,action:{seq:16,kind:'utility',utility:'smoke',x:-10,z:-3}});assert.equal(r.last_result.kind,'utility');assert.equal(r.zones[0].type,'smoke');assert.equal(r.players.find(x=>x.id===swordA.me).utility.smoke,0);
time(600);r=await sync(swordA,{weapon:0,action:{seq:17,kind:'shot',target:swordB.me,gear:0}});assert.equal(r.last_result.kind,'smoke');
time(600);r=await sync(swordA,{action:{seq:18,kind:'utility',utility:'flash',x:-10,z:-4}});assert.equal(r.last_result.kind,'utility');assert.ok(r.players.find(x=>x.id===swordB.me).blinded>0);assert.equal((await sync(swordB)).zones.length,2);
time(600);r=await sync(swordA,{action:{seq:19,kind:'utility',utility:'burst',x:-10,z:-4}});assert.equal(r.last_result.kind,'utility');assert.equal(r.players.find(x=>x.id===swordB.me).hp,45);
r=await sync(swordA,{action:{seq:20,kind:'utility',utility:'burst',x:-10,z:-4}});assert.equal(r.last_result.kind,'empty');
console.log('PASS V10 batched auto fire, weapon tradeoffs, precision damage, blade learning, smoke, flash, burst and shared inventories.');
time(1000);await fixture('battle',s=>{let [p,q]=s.players;Object.assign(p,{x:-10,z:-2,seen:now,moveAt:now,shield:0,weapon:0,credit:3,creditAt:now,creditGear:0});Object.assign(q,{x:-10,z:-4,seen:now,moveAt:now,shield:0,hp:100,weapon:3,guard:true,guardEnergy:36,guardAt:now,guardHitAt:now,yaw:Math.PI,blinded:0});s.zones=[]});
r=await sync(swordA,{weapon:0,actions:[21,22,23].map(seq=>({seq,kind:'shot',target:swordB.me,gear:0}))});
assert.deepEqual(r.action_results.slice(-3).map(a=>a.kind),['deflect','deflect','tag']);assert.equal(r.players.find(p=>p.id===swordB.me).hp,66);assert.equal(r.players.find(p=>p.id===swordB.me) .guardEnergy,0);
time(700);await fixture('battle',s=>{let q=s.players[1];Object.assign(q,{hp:100,guard:true,guardEnergy:100,guardAt:now,yaw:0})});
r=await sync(swordA,{weapon:0,action:{seq:24,kind:'shot',target:swordB.me,gear:0}});assert.equal(r.last_result.kind,'tag');assert.equal(r.players.find(p=>p.id===swordB.me).hp,66);
await fixture('battle',s=>{Object.assign(s.players[1],{guardEnergy:5,guardAt:now,guardHitAt:now})});await sync(swordB,{weapon:3,guard:false});time(3000);r=await sync(swordB,{weapon:3,guard:false});assert.ok(r.players.find(p=>p.id===swordB.me).guardEnergy>=80);
console.log('PASS V12 auto parry, finite energy and recharge; rear hit damages through sword.');
// Shared-question battle: exact question/choices, atomic winner, voting and every mode.
const va=await api('join',{mode:'battle-team',name:'VoteAlice',pack:'academic'}),vb=await api('join',{mode:'battle-team',name:'VoteBob',pack:'daily'});
assert.equal(va.room,vb.room);time(5300);
let sa=await sync(va),sb=await sync(vb);assert.deepEqual(sa.battle,sb.battle);assert.deepEqual(sa.targets,sb.targets);
assert.equal(sa.battle.phase,'question');assert.ok(!('choices' in sa.battle));assert.equal(new Set(sa.targets.map(c=>c.answer)).size,4);assert.equal(sa.battle.modes.length,7);assert.ok(sa.targets.every(t=>t.question===sa.battle.question&&!('word' in t)&&!('correct' in t)&&!('solution' in t)));
let seqA=0,seqB=0;
const getState=async mode=>JSON.parse((await DB.prepare('SELECT * FROM live_rooms WHERE mode=?').bind(mode).first()).state_json);
let internal=await getState(va.mode),bad=internal.targets.find(t=>!t.correct),good=internal.targets.find(t=>t.correct);
await fixture(va.mode,s=>{s.players.forEach(p=>Object.assign(p,{x:-10,z:-1,seen:now,moveAt:now,score:50,shield:0}));s.targets.forEach(t=>{if(t.id===bad.id||t.id===good.id)Object.assign(t,{x:-10,z:-2,ready:0})})});
time(500);sa=await sync(va,{action:{seq:++seqA,kind:'word',target:bad.id}});assert.equal(sa.last_result.kind,'wrong');assert.ok(!('solution' in sa.last_result)&&!('word' in sa.last_result));assert.equal(sa.battle.phase,'question');assert.equal(sa.players.find(p=>p.id===va.me).score,25);
time(500);sa=await sync(va,{action:{seq:++seqA,kind:'word',target:bad.id}});assert.equal(sa.last_result.kind,'retry');assert.equal(sa.players.find(p=>p.id===va.me).score,25);
time(500);let pair=await Promise.all([sync(va,{action:{seq:++seqA,kind:'word',target:good.id}}),sync(vb,{action:{seq:++seqB,kind:'word',target:good.id}})]);assert.equal(pair.filter(d=>d.last_result.kind==='word').length,1);assert.equal(pair.filter(d=>d.last_result.kind==='claimed').length,1);
sa=await sync(va);sb=await sync(vb);
assert.equal(sa.battle.phase,'question');assert.equal(sa.battle.task,internal.battle.task);assert.equal(sa.battle.number,1);assert.equal(sa.battle.questionNumber,2);assert.equal(sa.battle.solved,1);assert.deepEqual(sa.battle,sb.battle);assert.deepEqual(sa.targets,sb.targets);assert.equal(sa.targets.length,4);assert.ok(sa.targets.every(t=>!internal.targets.some(o=>o.id===t.id)));
const stageStart=sa.start,stageEnd=stageStart+180000;
assert.equal(sa.end-stageStart,564000);
assert.equal(sa.battle.remaining_ms,stageEnd-now);
assert.equal(sa.battle.duration_ms,180000);
// No voting before the full three minutes. A distant target cannot be claimed.
sa=await sync(va,{action:{seq:++seqA,kind:'vote',roundId:sa.battle.id,task:'listen'}});assert.equal(sa.last_result.ok,false);
internal=await getState(va.mode);let distant=internal.targets.find(t=>t.correct);
await fixture(va.mode,s=>{let p=s.players.find(p=>p.id===va.me);p.x=distant.x<0?10:-10;p.z=distant.z; p.seen=now; p.moveAt=now;let t=s.targets.find(x=>x.id===distant.id);t.ready=0});
time(500);sa=await sync(va,{action:{seq:++seqA,kind:'word',target:distant.id}});assert.equal(sa.last_result.ok,false);assert.equal(sa.battle.questionNumber,2);
// A single question timeout must not open the vote.
await fixture(va.mode,s=>{s.battle.deadline=now-1});
sa=await sync(va);assert.equal(sa.battle.phase,'question');assert.equal(sa.battle.task,internal.battle.task);assert.equal(sa.battle.questionNumber,3);assert.equal(sa.battle.remaining_ms,stageEnd-now);
// Exact stage boundary triggers the only vote.
now=stageEnd-5;await fixture(va.mode,s=>s.players.forEach(p=>p.seen=now));sa=await sync(va);assert.equal(sa.battle.phase,'question');
time(5);sa=await sync(va);sb=await sync(vb);assert.equal(sa.battle.phase,'vote');assert.deepEqual(sa.battle.result,sb.battle.result);assert.equal(sa.battle.result.solved,1);assert.equal(sa.targets.length,0);
const firstRound=sa.battle.id;
sa=await sync(va,{action:{seq:++seqA,kind:'shot',target:vb.me}});assert.equal(sa.last_result.kind,'intermission');assert.equal(sa.players.find(p=>p.id===vb.me).hp,100);
sa=await sync(va,{action:{seq:++seqA,kind:'vote',roundId:firstRound,task:'listen'}});assert.equal(sa.battle.myVote,'listen');assert.equal(sa.battle.votes.listen,1);
sb=await sync(vb,{action:{seq:++seqB,kind:'vote',roundId:firstRound,task:'reverse'}});assert.equal(sb.battle.myVote,'reverse');
sa=await sync(va,{action:{seq:++seqA,kind:'vote',roundId:firstRound,task:'reverse'}});assert.equal(sa.battle.votes.reverse,2);assert.equal(sa.battle.votes.listen,0);
time(12000);sa=await sync(va);sb=await sync(vb);assert.equal(sa.battle.task,'reverse');assert.equal(sa.battle.number,2);assert.equal(sa.battle.remaining_ms,180000);assert.deepEqual(sa.battle,sb.battle);
sa=await sync(va,{action:{seq:++seqA,kind:'vote',roundId:firstRound,task:'listen'}});assert.equal(sa.last_result.ok,false);
time(180000);await fixture(va.mode,s=>s.players.forEach(p=>p.seen=now));sa=await sync(va);assert.equal(sa.battle.phase,'vote');
sa=await sync(va,{action:{seq:++seqA,kind:'vote',roundId:sa.battle.id,task:'listen'}});assert.equal(sa.last_result.ok,true);
time(12000);sa=await sync(va);assert.equal(sa.battle.task,'listen');assert.equal(sa.battle.number,3);assert.equal(sa.battle.remaining_ms,180000);assert.ok(sa.battle.audioWord);
// Test every mode and scatter geometry using repeated questions within a stage.
for(const task of ['match','listen','synonym','antonym','sentence','spelling','reverse']){
 await fixture(va.mode,s=>{s.battle.task=task;s.battle.deadline=now-1;s.players.forEach(p=>p.seen=now)});
 sa=await sync(va);sb=await sync(vb);assert.equal(sa.battle.task,task);assert.deepEqual(sa.battle,sb.battle);assert.deepEqual(sa.targets,sb.targets);
 assert.equal(new Set(sa.targets.map(c=>c.answer)).size,4);assert.equal(sa.targets.length,4);assert.equal(new Set(sa.targets.map(t=>(t.x>0?'E':'W')+(t.z<-10?'N':'S'))).size,4);
 if(task==='listen')assert.ok(sa.battle.audioWord);
 internal=await getState(va.mode);assert.equal(internal.battle.choices.filter(c=>c.correct).length,1);assert.equal(internal.targets.filter(t=>t.correct).length,1);
}
now=sa.end;assert.equal((await sync(va)).status,'finished');
console.log('PASS V13: shared physical target positions, one winner, no HUD choices, close-range requirement, same mode on every question, timeout leaves stage active, exact three-minute stage, voting majority and next stage, all seven modes, final scoreboard.');
// V14 authoritative virtual magazines; reserve is unlimited, a reload is a timed action.
time(13000);
const ma=await api('join',{mode:'fight',name:'MagazineQA',weapon:0}),mb=await api('join',{mode:'fight',name:'ObserverQA',weapon:2});
time(5300);let mag=await sync(ma,{weapon:0}),magSeq=0;
const self=a=>a.players.find(p=>p.id===ma.me);
assert.deepEqual(self(mag).magazines,[30,5,30]);assert.equal(mag.players.find(p=>p.id===mb.me).magazines,undefined);
const fire=async(gear=0,extra={})=>sync(ma,{weapon:gear,action:{seq:++magSeq,gear,kind:'shot',...extra}});
for(let i=0;i<30;i++){time(180);mag=await fire();assert.equal(self(mag).magazines[0],29-i)}
const shotsAtEmpty=self(mag).shots;time(180);mag=await fire();assert.equal(mag.last_result.kind,'empty-magazine');assert.equal(self(mag).shots,shotsAtEmpty);
mag=await sync(ma,{weapon:0,action:{seq:++magSeq,gear:0,kind:'reload'}});assert.equal(mag.last_result.kind,'reload');assert.equal(self(mag).reload_ms,1680);assert.equal(self(mag).magazines[0],0);
let obs=await sync(mb);assert.ok(obs.players.find(p=>p.id===ma.me).reload_ms>0);
time(700);mag=await fire();assert.equal(mag.last_result.kind,'reloading');assert.equal(self(mag).magazines[0],0);
mag=await sync(ma,{weapon:2});assert.equal(self(mag).weapon,0);
time(979);mag=await sync(ma,{weapon:0});assert.equal(self(mag).magazines[0],0);assert.equal(self(mag).reload_ms,1);
time(1);mag=await sync(ma,{weapon:0});assert.equal(self(mag).magazines[0],30);assert.equal(self(mag).reload_ms,0);
time(200);mag=await fire();assert.equal(self(mag).magazines[0],29);
for(let i=0;i<5;i++){time(900);mag=await fire(1);assert.equal(self(mag).magazines[1],4-i)}
time(900);mag=await fire(1);assert.equal(mag.last_result.kind,'empty-magazine');
mag=await sync(ma,{weapon:1,action:{seq:++magSeq,gear:1,kind:'reload'}});assert.equal(self(mag).reload_ms,2100);time(2100);mag=await sync(ma,{weapon:1});assert.equal(self(mag).magazines[1],5);
for(let i=0;i<30;i++){time(115);mag=await fire(2);assert.equal(self(mag).magazines[2],29-i)}
mag=await sync(ma,{weapon:2,action:{seq:++magSeq,gear:2,kind:'reload'}});assert.equal(self(mag).reload_ms,1480);time(1480);mag=await sync(ma,{weapon:2});assert.deepEqual(self(mag).magazines,[29,5,30]);
time(120);mag=await fire(2);assert.equal(self(mag).magazines[2],29);
console.log('PASS V14: 30/5/30 capacities, automatic-fire action cadence, empty-magazine rejection, per-weapon reserve, timed reload, no firing or switching during reload, remote reload state, unlimited reserve and retention across equipment changes.');

// Shared, anonymous arcade rooms. The room revision is the authority for every claim.
const LIVE_MAX=8,LIVE_MS=180000,LIVE_COUNTDOWN=5000,LIVE_HOLD=12000,LIVE_STALE=15000,LIVE_SCHEMA=6;
const liveClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const liveAngle=n=>Math.atan2(Math.sin(n),Math.cos(n));
const liveMode=s=>['race','fight','battle','battle-team','battle-bots','battle-team-bots'].includes(s);
const wordMode=s=>s!=='fight',teamMode=s=>s.includes('-team'),botMode=s=>s.includes('-bots');
const paceValue=n=>[.8,1,1.2].includes(Number(n))?Number(n):1;
const packValue=p=>PACKS.some(x=>x.id===p)?p:'all';
// All values are fictional arcade tuning, not real-world equipment specs.
const WR_LOADOUT=[{interval:170,damage:34,burst:4,magazine:30,reload:1680},{interval:850,damage:65,burst:1,magazine:5,reload:2100},{interval:105,damage:22,burst:5,magazine:30,reload:1480},{interval:460,damage:40,burst:1,magazine:0,reload:0}];
const newMagazines=()=>WR_LOADOUT.slice(0,3).map(w=>w.magazine);
function tickReload(p,now){
 p.magazines??=newMagazines();if(p.reloadEnd&&now>=p.reloadEnd){p.magazines[p.reloadGear]=WR_LOADOUT[p.reloadGear].magazine;p.reloadGear=null;p.reloadEnd=0}
}
function beginReload(p,now){
 tickReload(p,now);const rule=WR_LOADOUT[p.weapon];if(!rule?.magazine||p.reloadEnd||p.magazines[p.weapon]>=rule.magazine)return false;
 p.reloadGear=p.weapon;p.reloadEnd=now+rule.reload;return true;
}
const WR_UTIL={smoke:{life:5500,ring:3.0},flash:{life:1900,ring:4.0},burst:{life:850,ring:3.2}};
const newUtilities=()=>({smoke:1,flash:1,burst:1});
const TEAM_NAMES=['Azure','Ember'];
function makeRoom(mode,now,opts={}){return {schema:LIVE_SCHEMA,id:crypto.randomUUID(),mode,created:now,start:0,end:0,players:[],events:[],event:0,targets:[],targetSerial:0,pack:packValue(opts.pack),pace:paceValue(opts.pace),botAt:0,zones:[]}}
function liveAwake(p,now){return !p.left&&(p.bot||now-p.seen<LIVE_STALE)}
function liveHumans(s,now){return s.players.filter(p=>!p.bot&&liveAwake(p,now))}
function liveStatus(s,now){return s.end&&now>=s.end?'finished':s.start?(now<s.start?'countdown':'running'):'waiting'}
function liveSpawn(s,p,now){let others=s.players.filter(q=>q.id!==p.id&&liveAwake(q,now)&&!q.respawn);let best=-1,chosen;
 for(const a of ARENA.spawns){let dis=others.length?Math.min(...others.map(q=>Math.hypot(q.x-a[0],q.z-a[1]))):0;if(dis>best){best=dis;chosen=a}}
 p.x=chosen[0];p.z=chosen[1];p.yaw=p.z<-13?Math.PI:0;p.hp=100;p.guard=false;p.guardEnergy=100;p.guardAt=now;p.parryUntil=0;p.guardHitAt=0;p.utility=newUtilities();p.magazines=newMagazines();p.reloadGear=null;p.reloadEnd=0;p.blinded=0;p.credit=1;p.creditAt=now;p.creditGear=p.weapon;p.respawn=0;p.shield=now+2500;p.spawn=(p.spawn||0)+1;p.moveAt=now;
}
function liveTeam(s,now){if(!teamMode(s.mode))return null;const n=[0,0];for(const p of s.players)if(liveAwake(p,now))n[p.team]++;return n[0]<=n[1]?0:1}
function makePlayer(s,now,opts){let p={id:opts.id,hash:opts.hash||'',name:opts.name,operator:opts.operator==='female'?'female':'male',weapon:Number.isInteger(opts.weapon)?liveClamp(opts.weapon,0,3):0,guard:false,bot:!!opts.bot,team:liveTeam(s,now),seen:now,left:false,score:0,round:0,shots:0,correct:0,words:0,streak:0,tags:0,deaths:0,action:0,lastShot:0,result:null,results:[],spawn:0,think:now+1000};liveSpawn(s,p,now);return p}
const choose=(a,r)=>a[Math.floor(r()*a.length)];
// Seven independent question types. Every board publishes its own task and candidate;
// only the authority knows whether that candidate is correct.
const BATTLE_TASKS=['match','reverse','spelling','sentence','synonym','antonym','listen'];
const synonymPairs={beautiful:'lovely',clean:'spotless',cold:'chilly',happy:'glad',heavy:'weighty',quiet:'silent',journey:'trip',wonderful:'excellent',arrive:'reach',cancel:'call off',careful:'cautious',comfortable:'cosy',decide:'choose',discover:'find',enjoy:'take pleasure in',explain:'clarify',famous:'well-known',improve:'enhance',necessary:'required',perhaps:'maybe',polite:'courteous',prepare:'get ready',receive:'get',repair:'fix',search:'look for',suggest:'propose',support:'assist',achieve:'accomplish',advantage:'benefit',arrange:'organize',avoid:'stay away from',confident:'self-assured',consider:'think about',convenient:'handy',encourage:'motivate',exhausted:'worn out',familiar:'well-known',flexible:'adaptable',generous:'giving',imagine:'picture',maintain:'preserve',opportunity:'chance',patient:'tolerant',recognize:'identify',recommend:'suggest',suitable:'appropriate',unusual:'rare',valuable:'precious',accurate:'correct',adequate:'sufficient',ambitious:'aspiring',analyze:'examine',assume:'suppose',beneficial:'helpful',comprehensive:'thorough',consequence:'result',consistent:'steady',contribute:'give',demonstrate:'show',essential:'necessary',evaluate:'assess',evidence:'proof',feasible:'practicable',fundamental:'basic',identify:'recognize',implement:'carry out',interpret:'explain',justify:'defend',perspective:'viewpoint',precise:'exact',reliable:'dependable',significant:'important',valid:'sound'};
const antonymPairs={beautiful:'ugly',clean:'dirty',cold:'hot',early:'late',happy:'sad',heavy:'light',hungry:'full',quiet:'noisy',night:'day',thirsty:'quenched',careful:'careless',comfortable:'uncomfortable',different:'same',famous:'unknown',future:'past',necessary:'unnecessary',polite:'rude',remember:'forget',arrive:'depart',borrow:'lend',cancel:'confirm',receive:'send',repair:'break',improve:'worsen',advantage:'disadvantage',confident:'insecure',convenient:'inconvenient',encourage:'discourage',exhausted:'refreshed',familiar:'unfamiliar',flexible:'rigid',generous:'stingy',patient:'impatient',responsible:'irresponsible',suitable:'unsuitable',unusual:'ordinary',valuable:'worthless',accurate:'inaccurate',adequate:'inadequate',appropriate:'inappropriate',beneficial:'harmful',consistent:'inconsistent',efficient:'inefficient',essential:'optional',feasible:'impractical',independent:'dependent',precise:'imprecise',reliable:'unreliable',significant:'insignificant',sustainable:'unsustainable',valid:'invalid'};
function typo(word,r){let i=1+Math.floor(r()*(word.length-2));if(word[i]===word[i+1])return word.slice(0,i)+word[i]+word.slice(i);return word.slice(0,i)+word[i+1]+word[i]+word.slice(i+2)}
function nextTask(s,r){if(s.mode==='race')return 'match';if(!s.taskDeck?.length){s.taskDeck=[...BATTLE_TASKS];for(let i=s.taskDeck.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[s.taskDeck[i],s.taskDeck[j]]=[s.taskDeck[j],s.taskDeck[i]]}}return s.taskDeck.pop()}
function spawnWord(s,slot,now){const r=seeded(s.id+'-target-'+(++s.targetSerial));let pool=packWords(WORDS,s.pack);if(pool.length<2)pool=WORDS;let task=nextTask(s,r),eligible=task==='synonym'?pool.filter(w=>synonymPairs[w.word]):task==='antonym'?pool.filter(w=>antonymPairs[w.word]):task==='spelling'?pool.filter(w=>w.word.length>=4):pool;if(!eligible.length){task='match';eligible=pool}
 let word=choose(eligible,r),match=r()<.6;let wrong=pool.filter(x=>x.thai!==word.thai&&x.word!==word.word);let other=choose(wrong,r),th=match?word.thai:other.thai,question=word.word,answer=th,hint='',audioWord=null,solution=word.thai;
 if(task==='reverse'){question=word.thai;answer=match?word.word:other.word;solution=word.word}
 if(task==='spelling'){question=word.thai;answer=match?word.word:typo(word.word,r);if(answer===word.word)answer=word.word+'x';solution=word.word}
 if(task==='sentence'){question=word.sentence;hint=word.thai;answer=match?word.word:other.word;solution=word.word}
 if(task==='synonym'||task==='antonym'){const pairs=task==='synonym'?synonymPairs:antonymPairs,opposite=task==='synonym'?antonymPairs:synonymPairs;question=word.word;hint=word.thai;solution=pairs[word.word];answer=match?solution:opposite[word.word]||choose(Object.values(pairs).filter(v=>v!==solution),r);if(!match&&answer===solution)answer='not '+solution}
 if(task==='listen'){question='♪ LISTEN / ฟังเสียง';audioWord=word.word;answer=th;solution=word.thai}
 // Coordinates are generated once, persisted, and sent to everybody.
 let x,z;for(let i=0;i<100;i++){x=Math.round((-11.5+r()*23)*10)/10;z=Math.round((-22+r()*25)*10)/10;if(arenaOpen(x,z,1.0)&&s.targets.every(t=>t.slot===slot||Math.hypot(t.x-x,t.z-z)>3.5))break}
 if(!arenaOpen(x,z,.75)) [x,z]=ARENA.spawns[slot%ARENA.spawns.length];
 return {id:s.id.slice(0,8)+'-'+s.targetSerial,slot,x,z,task,word:word.word,thai:th,question,answer,hint,audioWord,solution,correct:match,level:word.level,ready:now+650};
}
// V13: a full three-minute stage of one question type, physical map targets, then voting.
const BATTLE_STAGE_MS=180000,BATTLE_STAGES=3,BATTLE_QUESTION_MS=38000,BATTLE_VOTE_MS=12000,BATTLE_WORD_RANGE=9;
const battleMode=mode=>mode.startsWith('battle');
const battlePool=(s,task)=>{let pool=packWords(WORDS,s.pack);if(task==='synonym')pool=pool.filter(w=>synonymPairs[w.word]);if(task==='antonym')pool=pool.filter(w=>antonymPairs[w.word]);if(task==='spelling')pool=pool.filter(w=>w.word.length>=4);return pool};
function shuffleRound(items,r){let a=[...items];for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const battleModes=s=>BATTLE_TASKS.filter(t=>battlePool(s,t).length);
function battleVoteCounts(s,now){let counts=Object.fromEntries(battleModes(s).map(t=>[t,0]));for(const p of liveHumans(s,now)){let v=s.battle?.votes?.[p.id];if(Object.hasOwn(counts,v))counts[v]++}return counts}
function startBattleRound(s,now,task=null){
 const number=(s.battle?.number||0)+1,modes=battleModes(s),r=seeded(s.id+'-stage-'+number);
 task=modes.includes(task)?task:choose(modes,r);
 const started=s.start+(number-1)*(BATTLE_STAGE_MS+BATTLE_VOTE_MS);
 s.battle={number,task,stageStarted:started,stageDeadline:Math.min(s.end,started+BATTLE_STAGE_MS),questionNumber:0,solved:0,phase:'question',votes:{}};
 startBattleQuestion(s,now);
}
function startBattleQuestion(s,now){
 const old=s.battle,{number,task,stageStarted,stageDeadline,solved}=old,questionNumber=old.questionNumber+1,r=seeded(s.id+'-stage-'+number+'-q-'+questionNumber);
 let pool=battlePool(s,task),fresh=pool.filter(w=>!(s.recentWords||[]).includes(w.word));
 let w=choose(fresh.length?fresh:pool,r),all=packWords(WORDS,s.pack);
 let question=w.word,answer=w.thai,hint='',audioWord=null,wrong=[];
 if(task==='reverse'||task==='spelling'){question=w.thai;answer=w.word}
 if(task==='sentence'){question=w.sentence;hint=w.thai;answer=w.word}
 if(task==='listen'){question='Listen carefully · ฟังเสียง';audioWord=w.word}
 if(task==='synonym'||task==='antonym'){answer=(task==='synonym'?synonymPairs:antonymPairs)[w.word];hint=w.thai}
 if(task==='spelling'){
  wrong=[w.word.slice(0,1)+w.word.slice(2)+w.word[1],typo(w.word,r),w.word.slice(0,2)+w.word[1]+w.word.slice(2),w.word+'e',w.word.slice(0,-1),w.word+'s'];
 }else if(task==='synonym'||task==='antonym'){
  const pairs=task==='synonym'?synonymPairs:antonymPairs,related=new Set([w.word,answer,synonymPairs[w.word],antonymPairs[w.word]]);
  wrong=shuffleRound(Object.entries(pairs).filter(([k,v])=>!related.has(k)&&!related.has(v)&&!related.has(synonymPairs[k])&&!related.has(antonymPairs[k])).map(([,v])=>v),r);
 }else if(task==='match'||task==='listen'){wrong=shuffleRound(all.filter(x=>x.word!==w.word&&x.thai!==w.thai).map(x=>x.thai),r)}
 else{wrong=shuffleRound(all.filter(x=>x.word!==w.word&&x.thai!==w.thai).map(x=>x.word),r)}
 const choices=shuffleRound([answer,...[...new Set(wrong.filter(x=>x&&x.toLowerCase()!==answer.toLowerCase()))].slice(0,3)],r).map((text,i)=>({letter:'ABCD'[i],text,correct:text===answer}));
 if(choices.length!==4)throw Error('Insufficient battle choices');
 const id=s.id.slice(0,8)+'-r'+number+'-q'+questionNumber;
 s.battle={id,number,questionNumber,solved,stageStarted,stageDeadline,phase:'question',task,question,hint,audioWord,word:w.word,answer,level:w.level,choices,started:now,deadline:Math.min(stageDeadline,now+BATTLE_QUESTION_MS),votes:{},result:null};
 s.recentWords=[...(s.recentWords||[]),w.word].slice(-8);
 // One real board per choice. Randomized within four different regions so players must move.
 const quadrants=shuffleRound([[-11.4,-1.8,-22,-11],[1.8,11.4,-22,-11],[-11.4,-1.8,-7,3],[1.8,11.4,-7,3]],r);
 const previous=s.targets||[];s.targets=[];
 for(let i=0;i<4;i++){
  const c=choices[i],[minX,maxX,minZ,maxZ]=quadrants[i];let point;
  for(let attempt=0;attempt<160;attempt++){
   const x=Math.round((minX+r()*(maxX-minX))*10)/10,z=Math.round((minZ+r()*(maxZ-minZ))*10)/10;
   if(!arenaOpen(x,z,1.15)||s.targets.some(t=>Math.hypot(t.x-x,t.z-z)<5)||previous.some(t=>Math.hypot(t.x-x,t.z-z)<2))continue;
   point=[x,z];break;
  }
  if(!point){const fallback=[[-10,-9],[10,-10],[-10,2],[10,2],[-10,-21],[10,-21]];point=fallback.find(([x,z])=>x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ&&arenaOpen(x,z,1.15)&&s.targets.every(t=>Math.hypot(t.x-x,t.z-z)>=5))||fallback.find(([x,z])=>arenaOpen(x,z,1.15)&&s.targets.every(t=>Math.hypot(t.x-x,t.z-z)>=5))}
  const [x,z]=point;s.targets.push({id:id+'-'+i,slot:i,x,z,task,roundId:id,letter:c.letter,question,answer:c.text,word:w.word,thai:c.text,hint,audioWord,solution:answer,level:w.level,correct:c.correct,ready:now+450});
 }
 s.botAt=now;for(const p of s.players){p.wrongRound=null;p.wrongChoices=[];if(p.bot)p.think=Math.max(p.think||0,now+8500+r()*3000)}
}
function finishBattleRound(s,now){
 const b=s.battle;if(!b||b.phase!=='question')return;
 b.phase='vote';b.deadline=Math.min(s.end,b.stageDeadline+BATTLE_VOTE_MS);b.result={solved:b.solved,questions:b.questionNumber,task:b.task};b.votes={};s.targets=[];s.zones=[];
 for(const q of s.players){q.guard=false;q.parryUntil=0;q.blinded=0}
}
function tickBattle(s,now){
 if(!s.battle){startBattleRound(s,now);return}
 const b=s.battle;
 if(b.phase==='question'){if(now>=b.stageDeadline){if(b.number<BATTLE_STAGES)finishBattleRound(s,now);return}if(now>=b.deadline)startBattleQuestion(s,now);return}
 if(now<b.deadline)return;
 const counts=battleVoteCounts(s,now),modes=battleModes(s),max=Math.max(0,...Object.values(counts));let winners=max?modes.filter(t=>counts[t]===max):modes.filter(t=>t!==b.task);if(!winners.length)winners=modes;
 startBattleRound(s,now,choose(winners,seeded(s.id+'-vote-'+b.number)));
}
function publicBattle(s,now,p){const b=s.battle;if(!b)return null;const {id,number,questionNumber,solved,phase,task,question,hint,audioWord,level,deadline,stageDeadline}=b;return {id,number,questionNumber,solved,stages:BATTLE_STAGES,phase,task,question,hint,audioWord,level,remaining_ms:Math.max(0,(phase==='vote'?deadline:stageDeadline)-now),question_remaining_ms:phase==='question'?Math.max(0,deadline-now):0,duration_ms:phase==='vote'?BATTLE_VOTE_MS:BATTLE_STAGE_MS,modes:battleModes(s),votes:phase==='vote'?battleVoteCounts(s,now):{},myVote:phase==='vote'?b.votes[p?.id]||null:null,result:phase==='vote'?b.result:null}}
function liveEvent(s,kind,p,q,now,extra={}){s.events.push({n:++s.event,kind,from:p.id,to:q?.id||null,fromName:p.name,toName:q?.name||null,at:now,...extra});if(s.events.length>32)s.events.shift()}
function claim(s,p,t,now){if(!t||t.ready>now)return 'claimed';const battle=battleMode(s.mode);
 if(battle){if(s.battle?.phase!=='question'||t.roundId!==s.battle.id)return 'claimed';if(p.wrongRound!==s.battle.id){p.wrongRound=s.battle.id;p.wrongChoices=[]}if(!t.correct&&p.wrongChoices.includes(t.letter))return 'retry';if(!t.correct)p.wrongChoices.push(t.letter)}
 let good=t.correct;let delta=good?100:-25;p.score=Math.max(0,p.score+delta);if(good){p.correct++;p.words++;p.round=p.words;p.streak++}else p.streak=0;
 liveEvent(s,good?'word':'wrong',p,null,now,{target:t.id,word:good||!battle?t.word:undefined,delta});if(battle){if(good){s.battle.solved++;if(now<s.battle.stageDeadline)startBattleQuestion(s,now)}}else{s.targets=s.targets.filter(a=>a.id!==t.id);s.targets.push(spawnWord(s,t.slot,now))}return good?'word':'wrong'}
function hostile(s,p,q,now){return q&&q.id!==p.id&&liveAwake(q,now)&&!q.respawn&&q.shield<=now&&s.mode!=='race'&&(!teamMode(s.mode)||q.team!==p.team)}
function harm(s,p,q,now,damage,kind){q.hp=Math.max(0,q.hp-damage);if(kind!=='burst')p.correct++;liveEvent(s,kind,p,q,now,{gear:p.weapon,damage});if(q.hp===0){q.deaths++;q.respawn=now+2800;p.tags++;p.score+=s.mode==='fight'?1:50;liveEvent(s,'eliminate',p,q,now,{gear:p.weapon});return 'eliminate'}return kind}
function chargeGuard(p,now){const dt=liveClamp((now-(p.guardAt??now))/1000,0,5);p.guardAt=now;p.guardEnergy=liveClamp((p.guardEnergy??100)+(now-(p.guardHitAt||0)>=550?dt*34:0),0,100)}
function frontGuard(p,q,now,cost){chargeGuard(q,now);if(q.weapon!==3||q.blinded>now||q.guardEnergy<cost)return false;
 const angle=liveAngle(Math.atan2(q.x-p.x,q.z-p.z)-q.yaw);if(Math.abs(angle)>Math.PI*0.40)return false;
 q.guardEnergy-=cost;q.guardHitAt=now;q.parryUntil=now+380;return true
}
function tag(s,p,q,now,slash=false,focus=false){
 if(!hostile(s,p,q,now))return '';
 if(frontGuard(p,q,now,slash?29:18)){let kind=slash?'block':'deflect';liveEvent(s,kind,p,q,now,{gear:p.weapon,energy:q.guardEnergy});return kind}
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
function spendShot(p,now){tickReload(p,now);const gear=p.weapon,rule=WR_LOADOUT[gear];if(!rule||p.reloadEnd||rule.magazine&&p.magazines[gear]<=0)return false;const last=p.creditAt??now;let credit=p.creditGear===gear?Math.min(rule.burst,(p.credit??1)+Math.max(0,now-last)/rule.interval):1;p.creditAt=now;p.creditGear=gear;p.credit=credit;if(credit<1)return false;p.credit=credit-1;p.lastShot=now;if(rule.magazine)p.magazines[gear]--;return true}
function addBots(s,now){if(!botMode(s.mode))return;let humans=liveHumans(s,now).length;if(!humans)return;let count=Math.min(3,4-humans);for(let i=0;i<count;i++){
  let id='bot-'+i;if(s.players.some(p=>p.id===id))continue;
  s.players.push(makePlayer(s,now,{id,name:['BOT Nova','BOT Echo','BOT Orion'][i],operator:i%2?'female':'male',weapon:i===2?3:i,bot:true}));
 }}
function botTick(s,now){if(!botMode(s.mode)||now-s.botAt<160||battleMode(s.mode)&&s.battle?.phase!=='question')return;let dt=liveClamp((now-s.botAt)/1000,.1,1);s.botAt=now;let r=seeded(s.id+'-bots-'+Math.floor(now/500));
 for(const p of s.players){if(!p.bot||p.respawn||battleMode(s.mode)&&s.battle?.phase!=='question')continue;
  let targets=s.targets.filter(t=>t.ready<=now&&t.correct),near=targets.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]; let opponents=s.players.filter(q=>q.id!==p.id&&liveAwake(q,now)&&!q.respawn&&q.shield<=now&&(!teamMode(s.mode)||p.team!==q.team));
  const blade=p.weapon===3;const rival=blade?opponents.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]:null;
  const target=rival||near||choose(ARENA.spawns,r);let tx=target.x??target[0],tz=target.z??target[1],dx=tx-p.x,dz=tz-p.z,dist=Math.hypot(dx,dz);
  if(blade)p.guard=false;
  if(dist>2){let a=Math.atan2(dz,dx),speed=2.15*s.pace*dt;for(let angle of [0,.85,-.85,1.6,-1.6,Math.PI]){let x=p.x+Math.cos(a+angle)*speed,z=p.z+Math.sin(a+angle)*speed;if(arenaOpen(x,z)){p.x=x;p.z=z;p.yaw=Math.atan2(-Math.cos(a+angle),-Math.sin(a+angle));break}}}
  if(p.think>now)continue;if(!blade&&(p.reloadEnd||p.magazines[p.weapon]<=0)){if(!p.reloadEnd)beginReload(p,now);continue}p.think=now+1800+r()*2600;
  if(blade){if(near&&Math.hypot(near.x-p.x,near.z-p.z)<2.6&&arenaSegmentOpen(p.x,p.z,near.x,near.z)&&r()<.7){p.shots++;claim(s,p,near,now);continue}if(rival&&dist<=2.6&&!p.guard&&arenaSegmentOpen(p.x,p.z,rival.x,rival.z)){p.yaw=Math.atan2(p.x-rival.x,p.z-rival.z);p.shots++;tag(s,p,rival,now,true)}continue}
  if(near&&dist<6.5&&arenaSegmentOpen(p.x,p.z,near.x,near.z)&&r()<.83&&spendShot(p,now)){p.shots++;claim(s,p,near,now);continue}
  let q=opponents.find(q=>Math.hypot(p.x-q.x,p.z-q.z)<8&&arenaSegmentOpen(p.x,p.z,q.x,q.z));if(q&&r()<.45&&spendShot(p,now)){p.yaw=Math.atan2(p.x-q.x,p.z-q.z);p.shots++;if(!smokeBetween(s,p.x,p.z,q.x,q.z,now))tag(s,p,q,now,false,p.weapon===1&&r()<.45)}
 }
}
function liveTick(s,now){
 let status=liveStatus(s,now);if(status==='waiting'||status==='countdown'){
  s.players=s.players.filter(p=>liveAwake(p,now));let h=liveHumans(s,now).length;if(h===0)s.players=s.players.filter(p=>!p.bot);else addBots(s,now);
  if(h>=(botMode(s.mode)?1:2)&&!s.start){s.start=now+LIVE_COUNTDOWN;s.end=s.start+(battleMode(s.mode)?BATTLE_STAGES*BATTLE_STAGE_MS+(BATTLE_STAGES-1)*BATTLE_VOTE_MS:LIVE_MS);s.players.forEach(p=>{p.shield=s.start+2500})}
  if(h<(botMode(s.mode)?1:2)&&s.start&&now<s.start){s.start=0;s.end=0}
 }
 if(liveStatus(s,now)==='running'){
  s.zones=(s.zones||[]).filter(z=>z.end>now);for(const p of s.players){chargeGuard(p,now);tickReload(p,now)}
  if(battleMode(s.mode))tickBattle(s,now);else if(wordMode(s.mode)&&!s.targets.length){for(let i=0;i<8;i++)s.targets.push(spawnWord(s,i,now));s.botAt=now}
  for(const p of s.players)if(p.respawn&&p.respawn<=now&&liveAwake(p,now))liveSpawn(s,p,now);
  botTick(s,now);
 }
}
function livePublic(s,now,p){
 const status=liveStatus(s,now),players=s.players.map(q=>({id:q.id,name:q.name,operator:q.operator,weapon:q.weapon,guard:q.weapon===3&&(q.parryUntil||0)>now,guardEnergy:Math.round(q.guardEnergy??100),blinded:Math.max(0,(q.blinded||0)-now),utility:q.id===p?.id?(q.utility||newUtilities()):undefined,magazines:q.id===p?.id?(q.magazines||newMagazines()):undefined,reload_gear:q.reloadGear??null,reload_ms:Math.max(0,(q.reloadEnd||0)-now),bot:q.bot,team:q.team,x:q.x,z:q.z,yaw:q.yaw,hp:q.hp,respawn:q.respawn,shield:q.shield,spawn:q.spawn,score:q.score,round:q.round,shots:q.shots,correct:q.correct,words:q.words,tags:q.tags,deaths:q.deaths,online:liveAwake(q,now)}));
 players.sort((a,b)=>b.score-a.score||b.words-a.words||a.deaths-b.deaths||a.name.localeCompare(b.name));
 const teams=teamMode(s.mode)?TEAM_NAMES.map((name,team)=>({team,name,score:players.filter(q=>q.team===team).reduce((a,q)=>a+q.score,0),words:players.filter(q=>q.team===team).reduce((a,q)=>a+q.words,0)})):[];
 // The correct/incorrect flag is intentionally not sent.
 const targets=s.targets.map(({correct,solution,...t})=>{if(battleMode(s.mode))delete t.word;return t});
 return {ok:true,room:s.id,mode:s.mode,pack:s.pack,pace:s.pace,status,now,start:s.start,end:s.end,remaining_ms:status==='waiting'?LIVE_MS:status==='countdown'?s.start-now:Math.max(0,s.end-now),players,events:s.events,targets,teams,battle:battleMode(s.mode)?publicBattle(s,now,p):null,zones:(s.zones||[]).filter(o=>o.end>now),me:p?.id,last_action:p?.action||0,last_result:p?.result||null,action_results:p?.results||[],active:players.filter(q=>q.online&&!q.bot).length,bots:players.filter(q=>q.online&&q.bot).length}
}
function liveMove(s,p,b,now){
 if(p.respawn)return;let x=Number(b.x),z=Number(b.z),yaw=Number(b.yaw),weapon=Number(b.weapon);
 tickReload(p,now);if(!p.reloadEnd&&Number.isInteger(weapon)&&weapon>=0&&weapon<=(3))p.weapon=weapon;
 chargeGuard(p,now);p.guard=false;p.focus=p.weapon===1&&b.focus===true;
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
  if(liveStatus(s,now)!=='running'||!liveAwake(p,now))return;
  if(a.kind==='vote'){if(battleMode(s.mode)&&!p.bot&&s.battle?.phase==='vote'&&a.roundId===s.battle.id&&now<s.battle.deadline&&battleModes(s).includes(a.task)){s.battle.votes[p.id]=a.task;result={seq:a.seq,ok:true,kind:'vote',task:a.task}}return}
  if(battleMode(s.mode)&&s.battle?.phase==='vote'){result.kind=(a.kind==='word'||a.kind==='word-slash')?'claimed':'intermission';return}
  if(p.respawn)return;
  if(a.kind==='utility'){result={seq:a.seq,...utilityAction(s,p,a,now)};return}
  tickReload(p,now);
  if(a.kind==='reload'){if((a.gear==null||a.gear===p.weapon)&&beginReload(p,now))result={seq:a.seq,ok:true,kind:'reload',gear:p.weapon};return}
  if(p.blinded>now||(a.gear!=null&&a.gear!==p.weapon))return;
  if(p.reloadEnd){result.kind='reloading';return}
  if(WR_LOADOUT[p.weapon].magazine&&p.magazines[p.weapon]<=0){result.kind='empty-magazine';return}
  if(!spendShot(p,now)){result.kind='cooldown';return}
  p.shots++;
  if((a.kind==='word'||a.kind==='word-slash')&&wordMode(s.mode)){
   if((a.kind==='word-slash')!==(p.weapon===3))return;
   let t=s.targets.find(x=>x.id===a.target);if(!t||t.ready>now){result.kind='claimed';return}
   if(Math.hypot(t.x-p.x,t.z-p.z)>(p.weapon===3?2.8:battleMode(s.mode)?BATTLE_WORD_RANGE:20)||!arenaSegmentOpen(p.x,p.z,t.x,t.z))return;
   if(p.weapon!==3&&smokeBetween(s,p.x,p.z,t.x,t.z,now)){result.kind='smoke';return}
   let k=claim(s,p,t,now),reveal=!battleMode(s.mode)||k==='word';result={seq:a.seq,ok:k==='word',kind:k,word:reveal?t.word:undefined,score:p.score,thai:reveal?WORDS.find(w=>w.word===t.word)?.thai:undefined,solution:reveal?t.solution:undefined,choice:t.letter,answer:t.answer,task:t.task};return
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

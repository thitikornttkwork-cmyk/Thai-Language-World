// Leaderboard scores are computed here, not accepted from the client.
const LIMIT_MS=180000, TOTAL=15;
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const fail=(message,status=400)=>json({ok:false,error:message},status);
const today=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
function seeded(seed){let n=2166136261;for(const c of seed)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return()=>{n=Math.imul(n,1664525)+1013904223>>>0;return n/4294967296}}
function mixed(a,r){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function daily(day){let r=seeded('wordrange-v2-'+day),questions=mixed(WORDS,r).slice(0,TOTAL);return questions.map(w=>({word:w.word,options:mixed([w,...mixed(WORDS.filter(x=>x.level===w.level&&x.word!==w.word&&x.thai!==w.thai),r).slice(0,3)],r).map(x=>x.word)}))}
async function sha(s){let d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(d),b=>b.toString(16).padStart(2,'0')).join('')}
async function parse(request){if(Number(request.headers.get('content-length')||0)>2048)throw Error('Request too large');let t=await request.text();if(t.length>2048)throw Error('Request too large');return JSON.parse(t)}
const normalizeName=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ');
function validName(s){return s.length>=2&&s.length<=24&&/^[\p{L}\p{M}\p{N} _.-]+$/u.test(s)}
const publicRun=r=>({player:r.player,score:r.score,round:r.round,shots:r.shots,correct:r.correct,accuracy:r.shots?Math.round(100*r.correct/r.shots):0,duration_ms:r.duration_ms,day:r.day});
function runState(r){return {round:r.round,score:r.score,streak:r.streak,shots:r.shots,correct:r.correct,finished:!!r.finished,last_correct:!!r.last_correct,last_choice:r.last_choice,remaining_ms:Math.max(0,LIMIT_MS-(Date.now()-r.started_at)),duration_ms:r.duration_ms}}
async function authRun(db,id,token){if(typeof id!=='string'||typeof token!=='string'||id.length>60||token.length>100)return null;let row=await db.prepare('SELECT * FROM ranked_runs WHERE id=?').bind(id).first();if(!row||row.token_hash!==await sha(token))return null;return row}
async function handleApi(request,env){
 const path=new URL(request.url).pathname,db=env.DB;
 if(!db)return fail('Online ranking is temporarily unavailable.',503);
 try{
 if(path.startsWith('/api/live/'))return await handleLive(request,db);
 if(path==='/api/leaderboard'&&request.method==='GET'){
  const d=today(),scope=new URL(request.url).searchParams.get('scope')==='all'?'all':'today',where=scope==='all'?'finished=1':'finished=1 AND day=?';
  const ranked='SELECT player,score,round,shots,correct,duration_ms,day FROM (SELECT *,ROW_NUMBER() OVER(PARTITION BY player_key ORDER BY score DESC, (CAST(correct AS REAL)/MAX(shots,1)) DESC, duration_ms ASC, id ASC) rn FROM ranked_runs WHERE '+where+') WHERE rn=1 ORDER BY score DESC,(CAST(correct AS REAL)/MAX(shots,1)) DESC,duration_ms ASC LIMIT 30';
  let query=db.prepare(ranked);if(scope==='today')query=query.bind(d);
  const active=db.prepare('SELECT player,score,round,shots,correct,duration_ms,day FROM ranked_runs WHERE day=? AND finished=0 AND started_at>? AND updated_at>? ORDER BY score DESC,round DESC,updated_at DESC LIMIT 12').bind(d,Date.now()-LIMIT_MS,Date.now()-45000);
  let [a,b]=await Promise.all([query.all(),active.all()]);return json({ok:true,day:d,scope,leaders:a.results.map(publicRun),active:b.results.map(publicRun),total:TOTAL,time_limit_ms:LIMIT_MS});
 }
 if(path==='/api/start'&&request.method==='POST'){
  let body=await parse(request),player=normalizeName(body.player);if(!validName(player))return fail('Nickname: 2–24 letters, numbers, spaces, dots, dashes or underscores.');
  const key=player.toLocaleLowerCase('en-US'),day=today(),now=Date.now();
  const recent=await db.prepare('SELECT COUNT(*) AS n FROM ranked_runs WHERE player_key=? AND started_at>?').bind(key,now-3600000).first();if(recent.n>=18)return fail('Too many starts for this nickname. Try again later.',429);
  const id=crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID(),hash=await sha(token);
  await db.prepare('INSERT INTO ranked_runs(id,token_hash,player,player_key,day,started_at,updated_at) VALUES(?,?,?,?,?,?,?)').bind(id,hash,player,key,day,now,now).run();
  return json({ok:true,id,token,day,questions:daily(day),remaining_ms:LIMIT_MS});
 }
 if(path==='/api/answer'&&request.method==='POST'){
  const b=await parse(request),r=await authRun(db,b.id,b.token);if(!r)return fail('Invalid ranked session.',401);const now=Date.now();
  if(r.finished)return json({ok:true,duplicate:true,...runState(r)});
  if(now-r.started_at>=LIMIT_MS)return fail('Ranking time expired.',410);
  if(r.shots>=120)return fail('Attempt limit reached.',429);
  if(!Number.isInteger(b.seq)||!Number.isInteger(b.round))return fail('Invalid attempt.');
  if(b.seq!==r.shots||b.round!==r.round)return json({ok:true,duplicate:true,...runState(r)});
  const q=daily(r.day)[r.round];if(!q)return fail('Run already ended.');
  if(b.choice!==null&&(!q.options.includes(b.choice)))return fail('Invalid answer.');
  if(r.shots>0&&now-r.updated_at<100)return fail('Please wait for the current shot.',429);
  const correct=b.choice===q.word,streak=correct?r.streak+1:0,score=r.score+(correct?100+Math.min(streak-1,10)*15:0),round=r.round+(correct?1:0),finished=round===TOTAL?1:0,duration=now-r.started_at;
  const result=await db.prepare('UPDATE ranked_runs SET round=?,score=?,streak=?,shots=shots+1,correct=correct+?,finished=?,duration_ms=?,updated_at=?,last_choice=?,last_correct=? WHERE id=? AND shots=? AND finished=0').bind(round,score,streak,correct?1:0,finished,duration,now,b.choice,correct?1:0,r.id,r.shots).run();
  const updated=await db.prepare('SELECT * FROM ranked_runs WHERE id=?').bind(r.id).first();return json({ok:true,duplicate:result.meta.changes!==1,...runState(updated)});
 }
 if(path==='/api/ping'&&request.method==='POST'){
  const b=await parse(request),r=await authRun(db,b.id,b.token);if(!r)return fail('Invalid ranked session.',401);
  return json({ok:true,...runState(r)});
 }
 return fail('Not found.',404);
 }catch(e){console.error('Ranked backend:',String(e?.message||e));return fail('Online service unavailable. Practice still works.',503)}
}

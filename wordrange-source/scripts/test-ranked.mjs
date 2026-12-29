import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {localDb} from './local-db.mjs';
import fs from 'node:fs';
const DB=localDb();
async function api(path,data,status=200){let r=await worker.fetch(new Request('http://range.test/api/'+path,data===undefined?{}:{method:'POST',body:JSON.stringify(data)}),{DB});assert.equal(r.status,status);return r.json()}
const a=await api('start',{player:'QA Player'}),b=await api('start',{player:'QA Rival'});assert.deepEqual(a.questions,b.questions);assert.equal(a.questions.length,15);assert.ok(a.questions.every(q=>q.options.length===4&&new Set(q.options).size===4));
assert.equal((await api('leaderboard')).active.length,2);
await api('answer',{id:a.id,token:'wrong',seq:0,round:0,choice:a.questions[0].word},401);
let session={id:a.id,token:a.token},state=await api('answer',{...session,seq:0,round:0,choice:a.questions[0].options.find(w=>w!==a.questions[0].word)});assert.equal(state.score,0);assert.equal(state.shots,1);assert.equal(state.round,0);
await new Promise(r=>setTimeout(r,110));
for(let i=0;i<a.questions.length;i++){let attempt={...session,seq:i+1,round:i,choice:a.questions[i].word};state=await api('answer',attempt);assert.equal(state.round,i+1);const duplicate=await api('answer',attempt);assert.equal(duplicate.score,state.score);assert.equal(duplicate.shots,state.shots);await new Promise(r=>setTimeout(r,110))}
assert.equal(state.finished,true);assert.equal(state.score,2925);let lb=await api('leaderboard');assert.equal(lb.leaders.length,1);assert.equal(lb.leaders[0].player,'QA Player');assert.equal(lb.leaders[0].accuracy,94);assert.equal((await api('leaderboard?scope=all')).leaders[0].score,state.score);
const files=fs.readdirSync('dist/audio',{recursive:true}).filter(f=>f.endsWith('.mp3'));assert.equal(files.length,290);
const r=await worker.fetch(new Request('http://range.test/audio/'+files[0],{headers:{range:'bytes=0-99'}}),{DB});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,100);
console.log('PASS: shared daily questions, authenticated attempts, replay protection, server calculation, ranking, live participants, 290 audio files and range playback');

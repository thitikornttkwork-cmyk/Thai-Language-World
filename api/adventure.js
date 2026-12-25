import {randomUUID} from 'node:crypto';
// Anonymous, ephemeral room relay. Sessions expire after 25 s of inactivity.
// Durable Redis is recommended before advertising guaranteed multi-instance play.
const rooms=globalThis.languageAdventureRooms??=new Map();
const clean=(v,n=100)=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,n):'';
const coord=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0;
export default function handler(req,res){
 res.setHeader('Cache-Control','no-store');if(req.method!=='POST')return res.status(405).json({error:'POST required'});if(Number(req.headers['content-length'])>4000)return res.status(413).json({error:'Request too large'});
 let b=req.body||{};if(typeof b==='string'){try{b=JSON.parse(b)}catch{return res.status(400).json({error:'Invalid request'})}}
 const now=Date.now();for(let [k,r] of rooms){for(let [id,p] of r.members)if(now-p.at>25000)r.members.delete(id);r.messages=r.messages.filter(x=>now-x.at<20000);if(!r.members.size)rooms.delete(k)}
 let name=clean(b.room,30).toLowerCase().replace(/[^a-z0-9_-]/g,'')||'public';const room=(b.lang==='zh'?'zh':'en')+'-'+name;
 let r=rooms.get(room);if(!r){if(rooms.size>=100)return res.status(503).json({error:'Room limit'});r={members:new Map(),messages:[],seq:0};rooms.set(room,r)}
 let id=clean(b.id,40),member=r.members.get(id);const joining=b.action==='join';if(joining){if(r.members.size>=30)return res.status(409).json({error:'Room full'});id=randomUUID();member={id,publicId:randomUUID(),at:now,lastChat:0};r.members.set(id,member)}else if(!member)return res.status(404).json({error:'Reconnect'});else if(now-member.at<350)return res.status(429).json({error:'Slow down'});
 const s=b.state||{};member.at=now;member.state={id:member.publicId,name:clean(s.name,24)||'Traveler',x:coord(s.x,1500),y:coord(s.y,1000),hero:Math.floor(coord(s.hero,7)),flip:!!s.flip};
 if(clean(b.message)&&now-member.lastChat>1600){member.lastChat=now;r.messages.push({id:member.publicId,name:member.state.name,text:clean(b.message),seq:++r.seq,at:now});r.messages=r.messages.slice(-80)}
 return res.json({id,room:name,players:[...r.members.values()].filter(x=>x!==member).map(x=>x.state),events:joining?[]:r.messages.filter(x=>x.seq>(Number(b.after)||0)&&x.id!==member.publicId),seq:r.seq})
}

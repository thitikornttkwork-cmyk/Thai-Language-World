const $=id=>document.getElementById(id),lang=Object.hasOwn(LESSONS,new URLSearchParams(location.search).get("lang"))?new URLSearchParams(location.search).get("lang"):"th",L=LESSONS[lang]||LESSONS.th;let rows=[],filtered=[],page=0,pos=0,tab=(["words","cards","grammar","phrases","quiz","snow","audit"].includes(new URLSearchParams(location.search).get("tab"))?new URLSearchParams(location.search).get("tab"):"words"),translation=localStorage.getItem("academyTranslation")||"th",audio=null,serial=0,known=new Set((()=>{try{return JSON.parse(localStorage.getItem("academy-"+lang)||"[]")}catch{return []}})()),quizAnswered=false;if(window.speechSynthesis)speechSynthesis.getVoices();const esc=s=>String(s??"").replace(/[&<>"']/g,a=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[a]));const tr=r=>lang==="th"?r[2]:translation==="th"?(r[3]||r[2]):r[2];const meaning=r=>lang==="th"?r[6]:lang==="en"?(translation==="th"?r[7]||"":r[5]||""):translation==="th"?(r[7]||r[6]):r[6];const fallbackTag=(r,s=false)=>lang!=="th"&&lang!=="en"&&translation==="th"&&!r[s?7:3]&&r[s?6:2]?" <small class=missing-tag>EN</small>":"";const updateProgress=()=>{$("progress").textContent="✓ จำได้แล้ว "+known.size+" รายการ";localStorage.setItem("academy-"+lang,JSON.stringify([...known]))};$("languages").innerHTML=Object.entries(LESSONS).map(([k,v])=>'<a class="'+(k===lang?'active':'')+'" href="?lang='+k+'">'+v.native+'</a>').join("");$("heading").textContent=L.title;$("eyebrow").textContent=L.native+" · Learning center";$("description").textContent=L.desc;$("game").href=L.game;$("game").textContent=lang==="en"?"TTK FrostLex · เกมอังกฤษ →":"เข้าเมือง · Play game →";$("old").hidden=lang!=="th";$("translation").value=translation;$("translation").onchange=e=>{translation=e.target.value;localStorage.setItem("academyTranslation",translation);render();if(typeof daily!=="undefined"){$("dailyText").innerHTML=sourceLine(phraseText(daily),phraseReading(daily))+'<div class="meaning">'+esc(phraseTranslation(daily))+'</div>';$("dailyPlay").onclick=()=>speak(phraseText(daily))}};if(lang==="en"){const a=document.createElement("a");a.className="primary";a.href="/adventures/?lang=en";a.textContent="Evermere · English adventure →";$("game").after(a)}
const synth=window.speechSynthesis,thaiVoiceKey="academyThaiVoiceV3",thaiRateKey="academyThaiRateV2";
const thaiNames={"ก":"กอ ไก่","ข":"ขอ ไข่","ฃ":"ขอ ขวด","ค":"คอ ควาย","ฅ":"คอ คน","ฆ":"คอ ระฆัง","ง":"งอ งู","จ":"จอ จาน","ฉ":"ฉอ ฉิ่ง","ช":"ชอ ช้าง","ซ":"ซอ โซ่","ฌ":"ชอ เฌอ","ญ":"ยอ หญิง","ฎ":"ดอ ชฎา","ฏ":"ตอ ปฏัก","ฐ":"ถอ ฐาน","ฑ":"ทอ มณโฑ","ฒ":"ทอ ผู้เฒ่า","ณ":"นอ เณร","ด":"ดอ เด็ก","ต":"ตอ เต่า","ถ":"ถอ ถุง","ท":"ทอ ทหาร","ธ":"ทอ ธง","น":"นอ หนู","บ":"บอ ใบไม้","ป":"ปอ ปลา","ผ":"ผอ ผึ้ง","ฝ":"ฝอ ฝา","พ":"พอ พาน","ฟ":"ฟอ ฟัน","ภ":"พอ สำเภา","ม":"มอ ม้า","ย":"ยอ ยักษ์","ร":"รอ เรือ","ล":"ลอ ลิง","ว":"วอ แหวน","ศ":"สอ ศาลา","ษ":"สอ ฤๅษี","ส":"สอ เสือ","ห":"หอ หีบ","ฬ":"ลอ จุฬา","อ":"ออ อ่าง","ฮ":"ฮอ นกฮูก"};
function thaiVoiceScore(v){let n=(v.name+" "+v.voiceURI).toLowerCase();return (/natural|neural|premium|enhanced/.test(n)?100:0)+(/premwadee|niwat|achara|google|microsoft|kanya/.test(n)?25:0)+(!v.localService?6:0)+(v.default?2:0)}
function thaiVoices(){return (synth?.getVoices()||[]).filter(v=>/^th(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>thaiVoiceScore(b)-thaiVoiceScore(a)||a.name.localeCompare(b.name))}
function currentThaiMode(){return localStorage.getItem(thaiVoiceKey)||"auto"}
function voiceRate(){let r=Number(localStorage.getItem(thaiRateKey)||.92);return Math.max(.65,Math.min(1.15,Number.isFinite(r)?r:.92))}
function setVoiceStatus(s){let e=$("thaiVoiceStatus");if(e)e.textContent=s}
function chooseThaiVoice(mode){let voices=thaiVoices();return mode.startsWith("device:")?voices.find(v=>v.voiceURI===mode.slice(7))||voices[0]:voices[0]}
function thaiSpokenText(text,mode,voice){
 let t=text.trim().normalize("NFC");
 if(thaiNames[t])return thaiNames[t];
 let male=mode==="recorded:male"||/niwat|male|man|ผู้ชาย/i.test(voice?.name||"")&&!/female|woman/i.test(voice?.name||"");
 // Choose one polite ending instead of reading the slash as punctuation.
 t=t.replace(/ครับ\s*\/\s*(ค่ะ|คะ)/g,(_,ending)=>male?"ครับ":ending);
 // Keep distinct full example alternatives separated with a natural pause.
 t=t.replace(/\s*\/\s*/g,", ");
 t=t.replace(/^([ก-ฮ])\s+(ไก่|ไข่|ควาย|งู|จาน|ช้าง|เด็ก|เต่า|หนู|ใบไม้|ปลา|ม้า)(?=\s|$)/,(_m,c)=>thaiNames[c]||_m);
 return t;
}
function configureThaiVoice(){
 const panel=document.createElement("section");panel.className="thai-voice-panel";panel.setAttribute("aria-label","ตั้งค่าเสียงภาษาไทย");
 panel.innerHTML='<div class="thai-voice-title"><strong>🔊 เสียงอ่านภาษาไทย</strong><small id="thaiVoiceStatus" aria-live="polite">กำลังตรวจเสียงที่เครื่องรองรับ…</small></div><label>ตัวอ่านเสียง<select id="thaiVoiceChoice" aria-label="ตัวอ่านเสียงภาษาไทย"></select></label><label>ความเร็ว<select id="thaiVoiceRate" aria-label="ความเร็วเสียง"><option value=".75">ช้า 0.75×</option><option value=".92">เรียน 0.92×</option><option value="1">ปกติ 1×</option><option value="1.1">เร็ว 1.1×</option></select></label><button type="button" id="thaiVoiceTest">▶ ทดลองฟัง</button>';
 document.querySelector(".statline").before(panel);
 const select=$("thaiVoiceChoice"),rate=$("thaiVoiceRate");
 function refresh(){
  const mode=currentThaiMode(),voices=thaiVoices();
  select.replaceChildren();
  const add=(v,n)=>{let o=document.createElement("option");o.value=v;o.textContent=n;select.append(o)};
  add("auto","เสียงไทยจากอุปกรณ์ (แนะนำ)");add("experimental","เสียงบันทึกชุดทดลอง (เฉพาะคำที่รองรับ)");
  voices.forEach(v=>add("device:"+v.voiceURI,v.name+(v.localService?" · ในเครื่อง":" · ออนไลน์")));
  add("recorded:female","ไฟล์เสียงเดิม · หญิง");add("recorded:male","ไฟล์เสียงเดิม · ชาย");
  select.value=[...select.options].some(o=>o.value===mode)?mode:"auto";
  if(mode.startsWith("recorded:"))setVoiceStatus("เลือกไฟล์เสียงเดิมไว้");
  else setVoiceStatus(voices.length?"เสียงแนะนำ: "+chooseThaiVoice(mode)?.name:"ยังไม่พบเสียงไทยในเครื่อง · ใช้ไฟล์เสียงสำรองเมื่อมี");
 }
 refresh();synth?.addEventListener?.("voiceschanged",refresh);
 rate.value=localStorage.getItem(thaiRateKey)||".92";if(!rate.value)rate.value=".92";
 select.onchange=()=>{localStorage.setItem(thaiVoiceKey,select.value);refresh();speak(chooseThaiVoice(currentThaiMode())&&!currentThaiMode().startsWith("recorded:")?"สวัสดี ยินดีที่ได้รู้จัก":"สวัสดี")};
 rate.onchange=()=>{localStorage.setItem(thaiRateKey,rate.value);speak(chooseThaiVoice(currentThaiMode())&&!currentThaiMode().startsWith("recorded:")?"วันนี้อากาศดี เราไปเที่ยวกันไหม":"สวัสดี")};
 $("thaiVoiceTest").onclick=()=>speak(chooseThaiVoice(currentThaiMode())&&!currentThaiMode().startsWith("recorded:")?"สวัสดี ยินดีที่ได้รู้จัก":"สวัสดี");
}
function deviceSpeech(text,voice,id,rate){
 return new Promise(resolve=>{
  if(!synth||!voice||id!==serial){resolve(false);return}
  let started=false,finished=false,timer;
  const done=result=>{if(finished)return;finished=true;clearTimeout(timer);resolve(result)};
  let u=new SpeechSynthesisUtterance(text);u.lang=voice.lang;u.voice=voice;u.rate=rate;u.pitch=1;u.volume=1;
  u.onstart=()=>{started=true;done(true)};
  u.onend=()=>done(true);
  u.onerror=()=>done(false);
  timer=setTimeout(()=>{if(!started&&id===serial)synth.cancel();done(false)},2200);
  try{synth.resume();synth.speak(u)}catch{done(false)}
 });
}
async function hashVoiceText(text){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text.trim().normalize("NFC"))))).map(b=>b.toString(16).padStart(2,"0")).join("")}
async function tryAudio(src,id,rate=1){
 if(id!==serial)return false;
 let a=new Audio(src);audio=a;a.playbackRate=rate;
 try{await a.play();if(id!==serial){a.pause();return false}return true}catch{if(audio===a)audio=null;return false}
}
async function speak(text,url){
 if(!text)return;let id=++serial;if(audio){audio.pause();audio=null;}synth?.cancel();
 if(lang==="th"){
  window.ThaiLessonVoice?.stop();
  const mode=currentThaiMode(),voice=chooseThaiVoice(mode),rate=voiceRate(),spoken=thaiSpokenText(text,mode,voice);
  if(mode==="experimental"&&window.ThaiLessonVoice?.has(text)){if(await ThaiLessonVoice.play(text,{rate})){setVoiceStatus("ครูเสียงใหม่ · "+ThaiLessonVoice.gender(text));return}if(id!==serial)return;}
  if(!mode.startsWith("recorded:")&&voice){
   setVoiceStatus("กำลังอ่านด้วย "+voice.name);
   if(await deviceSpeech(spoken,voice,id,rate))return;
   if(id!==serial)return;
   setVoiceStatus("เสียงจากเครื่องไม่พร้อม · กำลังใช้เสียงสำรอง");
  }
  const gender=mode==="recorded:male"?"male":"female",other=gender==="male"?"female":"male";
  try{
   const paths=[];
   if(url)paths.push(url);
   // Original files are indexed by the text shown in lessons, not by the normalized pronunciation.
   if(window.crypto?.subtle){
    for(let t of [...new Set([spoken,text])]){let h=await hashVoiceText(t);paths.push("/audio/"+h+"-"+gender+".wav")}
    let h=await hashVoiceText(text);paths.push("/audio/"+h+"-"+other+".wav");
   }
   for(let path of [...new Set(paths)])for(let src of [path, ...(path.startsWith("/audio/")?["https://thai-world-adventures.vercel.app"+path]:[])]){
    if(id!==serial)return;
    if(await tryAudio(src,id,rate)){setVoiceStatus("กำลังอ่านด้วยไฟล์เสียงสำรอง · "+(path.endsWith("-male.wav")?"เสียงชาย":"เสียงหญิง"));return}
   }
  }catch{}
  if(id!==serial)return;
  if(voice&&await deviceSpeech(spoken,voice,id,rate)){setVoiceStatus("กำลังอ่านด้วย "+voice.name);return}
  setVoiceStatus("ไม่มีเสียงสำหรับรายการนี้ · เพิ่มเสียงภาษาไทยในเครื่อง หรือเปลี่ยนตัวอ่านเสียง");return;
 }
 // Other languages keep their existing recorded-audio and device fallback.
 if(url&&await tryAudio(url,id))return;
 if(id!==serial)return;
 const voice=(synth?.getVoices()||[]).find(v=>v.lang===L.locale)||(synth?.getVoices()||[]).find(v=>v.lang.startsWith(L.locale.slice(0,2)));
 if(voice&&await deviceSpeech(text,voice,id,.85))return;
 if(id===serial)$("progress").textContent="ไม่มีเสียงภาษานี้บนอุปกรณ์ · ติดตั้งเสียง TTS ในระบบ";
}
if(lang==="th")configureThaiVoice();
function play(r,sentence=false){speak(sentence?r[5]:r[0],sentence?null:r[8])}
function filter(){const q=$("search").value.trim().toLowerCase(),lev=$("level").value;filtered=rows.filter(r=>(!lev||r[4]===lev)&&(!q||r.slice(0,4).some(s=>String(s||"").toLowerCase().includes(q))));pos=page=0;render()}
function fragment(r,i){return '<article class="word"><button class="speak" data-play="'+i+'" aria-label="ฟังเสียง">🔊</button><div class="reading">'+esc(r[1])+'</div><h3>'+esc(r[0])+'</h3><div class="meaning">'+esc(tr(r))+fallbackTag(r)+'</div><small>'+esc(r[4])+'</small>'+(r[5]?'<div class="example" data-sentence="'+i+'" role="button" tabindex="0">'+esc(r[9]||"")+'<div>'+esc(r[5])+' 🔊</div><div>'+esc(meaning(r)||"ยังไม่มีคำแปลตัวอย่าง")+fallbackTag(r,true)+'</div></div>':'')+'</article>'}
function render(){if(tab!=="snow"&&typeof snowStop==="function")snowStop();document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelector(".filters").hidden=["grammar","phrases","audit"].includes(tab);let body=$("body");if(tab==="grammar"){renderGrammar();return}if(tab==="phrases"){renderPhrases();return}if(tab==="snow"){renderSnow();return}if(tab==="audit"){renderAudit();return}if(!filtered.length){body.textContent="ไม่พบคำศัพท์";return}if(tab==="words"){let list=filtered.slice(page*30,page*30+30);body.innerHTML='<div class="words">'+list.map((r,i)=>fragment(r,i)).join("")+'</div><div class="controls"><button id="prev">ย้อนกลับ</button><span>'+ (page+1)+' / '+Math.ceil(filtered.length/30)+'</span><button id="next">ถัดไป</button></div>';$("prev").disabled=page===0;$("next").disabled=(page+1)*30>=filtered.length;$("prev").onclick=()=>{page--;render()};$("next").onclick=()=>{page++;render()};body.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>play(list[+b.dataset.play]));body.querySelectorAll("[data-sentence]").forEach(b=>{b.onclick=()=>play(list[+b.dataset.sentence],true);b.onkeydown=e=>{if(e.key==="Enter")b.click()}});return}let r=filtered[pos%filtered.length];if(tab==="cards"){body.innerHTML='<div class="card"><div class="reading">'+esc(r[1])+'</div><h2>'+esc(r[0])+'</h2><div class="meaning">'+esc(tr(r))+fallbackTag(r)+'</div><button id="hear">🔊 ฟังคำ</button>'+(r[5]?'<div class="example"><div>'+esc(r[9]||"")+'</div><h3>'+esc(r[5])+'</h3><div>'+esc(meaning(r)||"ยังไม่มีคำแปลตัวอย่าง")+fallbackTag(r,true)+'</div><button id="hearSentence">🔊 ฟังประโยค</button></div>':'')+'<div class="controls"><button id="back">ย้อนกลับ</button><button id="remember">✓ จำได้แล้ว</button><button id="forward">ถัดไป</button></div><small>'+(pos+1)+' / '+filtered.length+'</small></div>';$("hear").onclick=()=>play(r);if($("hearSentence"))$("hearSentence").onclick=()=>play(r,true);const change=d=>{pos=(pos+d+filtered.length)%filtered.length;render();if($("auto").checked)play(filtered[pos])};$("back").onclick=()=>change(-1);$("forward").onclick=()=>change(1);$("remember").onclick=()=>{known.add(r[0]+"|"+r[4]);updateProgress();change(1)};return}quizAnswered=false;let answers=[tr(r),...filtered.filter(x=>x!==r&&tr(x)!==tr(r)).sort(()=>Math.random()-.5).slice(0,3).map(tr)];answers=[...new Set(answers)].sort(()=>Math.random()-.5);body.innerHTML='<div class="card"><div class="reading">'+esc(r[1])+'</div><h2>'+esc(r[0])+'</h2><button id="hear">🔊</button><p>เลือกความหมายที่ตรงกัน</p><div class="quiz-options">'+answers.map(a=>'<button>'+esc(a)+'</button>').join("")+'</div><p id="feedback"></p><button id="forward">ข้อต่อไป</button></div>';$("hear").onclick=()=>play(r);body.querySelectorAll(".quiz-options button").forEach(b=>b.onclick=()=>{if(quizAnswered)return;quizAnswered=true;let good=b.textContent===tr(r);b.classList.add(good?"good":"bad");$("feedback").textContent=good?"ถูกต้อง!":"คำตอบ: "+tr(r);if(good){known.add(r[0]+"|"+r[4]);updateProgress()}});$("forward").onclick=()=>{pos=(pos+1)%filtered.length;render();if($("auto").checked)play(filtered[pos])}}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();if(tab==="cards"&&filtered.length&&$("auto").checked)play(filtered[pos])});$("level").onchange=filter;$("search").oninput=filter;$("shuffle").onclick=()=>{for(let i=filtered.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[filtered[i],filtered[j]]=[filtered[j],filtered[i]]}page=pos=0;render();if(tab==="cards"&&filtered.length&&$("auto").checked)play(filtered[0])};updateProgress();
(async()=>{try{let m=(await(await fetch("data/manifest.json")).json())[lang];$("total").textContent=m.count.toLocaleString()+" รายการ · "+m.levels.join(" · ");$("level").innerHTML='<option value="">ทุกระดับ</option>'+m.levels.map(l=>'<option>'+esc(l)+'</option>').join("");const chunks=await Promise.all(m.chunks.map(async file=>{let res=await fetch("data/"+file);if(!res.ok)throw Error(file);let buf=await res.arrayBuffer(),bytes=new Uint8Array(buf);if(bytes[0]===31&&bytes[1]===139)return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).json();return JSON.parse(new TextDecoder().decode(buf))}));rows=augmentRows(chunks.flat());if(rows.some(r=>r[4]==="Practical"))$("level").add(new Option("Practical · ใช้จริง","Practical"));updateAudit();filter()}catch(e){$("body").textContent="โหลดข้อมูลไม่ได้ กรุณารีเฟรชหรือใช้เบราว์เซอร์รุ่นใหม่";console.error(e)}})();

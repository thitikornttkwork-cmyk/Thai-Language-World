// New learning tools; no remote translation service or microphone upload.
const C=ACADEMY_CONTENT, langCol={en:1,th:2,fr:3,ja:4,ko:6,zh:7}, vocabCol={en:0,th:1,fr:2,ja:3,ko:5,zh:6}, readingCol={zh:8,ja:5}, norm=s=>String(s||"").normalize("NFC").toLocaleLowerCase().replace(/[’‘]/g,"'").trim();
const loadLocal=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, saveLocal=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const favoriteKey="academy-favorites-"+lang, favorites=new Set(loadLocal(favoriteKey,[])), wordKey="academy-snow-best-"+lang;
let chosenCategory="",phraseQuery="",reviewOnly=false,grammarQuery="",snow=null,snowMode="words",snowDifficulty="normal",snowPool=[],snowId=0,openGrammar=new Set();
const phraseText=p=>p[langCol[lang]], phraseReading=p=>p[readingCol[lang]]||"", phraseTranslation=p=>lang==="th"||translation==="en"?p[1]:p[2];
const shuffleArray=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function sameTerm(text,term){const s=norm(text),t=norm(term);if(!t)return false;if(["en","fr"].includes(lang)){const re=t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return new RegExp("(?:^|[^\\p{L}])"+re+"(?:$|[^\\p{L}])","u").test(s)}return s.includes(t)}
function augmentRows(source){
 const list=source.map(r=>{let t=r.slice();while(t.length<11)t.push("");if(lang==="en"&&t[5]){t[5]=t[5].replace(/^[a-z]/,x=>x.toUpperCase());if(t[6]===t[7]&&t[7])t[6]=t[5];}return t});
 const before=list.length, exact=new Set(), dedup=list.filter(r=>{const k=JSON.stringify(r.slice(0,10));if(exact.has(k))return false;exact.add(k);return !!r[0]});
 let filled=0,added=0,corrections=0;
 const map=new Map();dedup.forEach(r=>{let k=norm(r[0]);if(!map.has(k))map.set(k,[]);map.get(k).push(r)});
 // Only attach a curated example where the exact term is present in the native sentence;
 // never overwrite a distinct sense or its original attribution.
 for(const v of C.vocab){
  let term=v[vocabCol[lang]],reading=lang==="zh"?v[7]:lang==="ja"?v[4]:"",p=C.phrases[v[8]],s=p&&phraseText(p);
  const ex=p&&sameTerm(s,term)&&p[0]!=="Signs"?s:"";
  let existing=map.get(norm(term))||[];
  if(existing.length){
   // Only add Thai meaning to unambiguous single entries; keep the original gloss.
   if(existing.length===1){let r=existing[0], ok=lang==="th"&&norm(r[2])===norm(v[0])||["fr","zh"].includes(lang)&&(norm(r[2]).includes(norm(v[0]))||norm(r[2]).includes(norm(v[1])));
    if(!r[3]&&ok&&lang!=="th"){r[3]=v[1];filled++}
    if(!r[5]&&ex&&(ok||lang==="en"||lang==="ja"||lang==="ko"||lang==="th")){r[5]=ex;r[6]=p[1];r[7]=lang==="th"?p[1]:p[2];r[9]=phraseReading(p);filled++}
    // For Chinese examples missing Thai, only add translation on exact sentence match.
    if(r[5]&&lang==="zh"&&!r[7]&&norm(r[5])===norm(s)){r[7]=p[2];filled++}
   }
  }else{
   let r=[term,reading,v[0],lang==="th"?"":v[1],"Practical",ex,ex?p[1]:"",ex?(lang==="th"?p[1]:p[2]):"","",ex?phraseReading(p):"","Original practical vocabulary"];
   dedup.push(r);map.set(norm(term),[r]);added++;
  }
 }
 // Reviewed common terms: use aligned original examples with Thai meaning and readings.
 for(const [term,en,th,example,exampleEn,exampleTh,exampleReading] of (C.checked[lang]||[])){
  let existing=map.get(norm(term))||[];
  if(existing.length===1){
   let r=existing[0];
   if(!r[3]){r[3]=th;filled++}
   if(!r[5]||lang==="zh"&&!r[7]&&norm(example).includes(norm(term))){
    // Retain source row meaning, replace the example only with a reviewed original.
    r[5]=example;r[6]=exampleEn;r[7]=exampleTh;r[9]=exampleReading;
    r[10]="Original reviewed example";filled++;
   }
  }
 }
 // Correct a concrete previously identified low-quality Japanese example:
 // 青 is "blue" here; choose a sentence that actually demonstrates that meaning.
 if(lang==="ja"){let r=dedup.find(x=>x[0]==="青"&&x[5]==="青はすすめの信号です。");if(r){r[5]="空の青がきれいです。";r[6]="The blue of the sky is beautiful.";r[7]="สีฟ้าของท้องฟ้าสวยงาม";r[9]="そらのあおがきれいです。";r[10]="Original example";corrections++}}
 window.academyAudit={before,added,filled,corrections,duplicates:before-(dedup.length-added),total:dedup.length,distinct:new Set(dedup.map(r=>norm(r[0]))).size,examples:dedup.filter(r=>r[5]).length,meaningTh:dedup.filter(r=>r[3]).length,exampleTh:dedup.filter(r=>r[5]&&r[7]).length,exampleEn:dedup.filter(r=>r[5]&&r[6]).length,reading:dedup.filter(r=>r[1]).length,exampleReading:dedup.filter(r=>r[5]&&r[9]).length};
 return dedup;
}
function updateAudit(){const a=window.academyAudit;if(!a)return;const ele=$("total");ele.textContent=a.total.toLocaleString()+" รายการคำศัพท์ ("+a.distinct.toLocaleString()+" รูปคำไม่ซ้ำ)";$("coverage").textContent=a.examples.toLocaleString()+" รายการมีตัวอย่าง · "+C.phrases.length+" วลี · "+C.grammar[lang].length+" บทไวยากรณ์ใหม่";if(tab==="audit")renderAudit()}
function renderAudit(){let a=window.academyAudit;if(!a){$("body").textContent="กำลังตรวจข้อมูล...";return}
 $("body").innerHTML='<div class="section-intro"><h2>ความครอบคลุมของข้อมูล</h2><p>นับจากข้อมูลที่โหลดจริง ไม่ใช่จำนวนที่โฆษณา รายการต่างความหมายอาจใช้รูปคำเดียวกัน</p></div><div class="audit-grid">'+[[a.total,"รายการคำศัพท์"],[a.distinct,"รูปคำไม่ซ้ำ"],[a.examples,"รายการที่มีประโยคตัวอย่าง"],[a.total-a.examples,"รายการที่ยังไม่มีตัวอย่าง"],[a.exampleEn,"ตัวอย่างที่มีภาษาอังกฤษ"],...(lang==="th"?[]:[[a.meaningTh,"รายการที่มีคำแปลไทย"],[a.exampleTh,"ตัวอย่างที่มีคำแปลไทย"]]),...(lang==="zh"||lang==="ja"?[[a.reading,"รายการที่มีคำอ่าน"],[a.exampleReading,"ตัวอย่างที่มีคำอ่าน"]]:[]),[C.phrases.length,"วลีใหม่"],[C.grammar[lang].length,"หัวข้อไวยากรณ์ใหม่"]].map(([n,t])=>'<div class="audit-card"><strong>'+n.toLocaleString()+'</strong><span>'+esc(t)+'</span></div>').join("")+'</div><p>นำเข้า '+a.before.toLocaleString()+' รายการเดิม · เพิ่ม '+a.added+' รายการ · เติมข้อมูล '+a.filled+' ช่อง · แก้ตัวอย่างเฉพาะ '+a.corrections+' รายการ · ตัดซ้ำตรงกัน '+a.duplicates+' รายการ</p><p class="muted">การตรวจนี้ตรวจโครงสร้างและความครบถ้วน พร้อมปรับรายการที่ตรวจพบเฉพาะเจาะจง ไม่ได้ยืนยันว่าทุกคำผ่านการตรวจโดยเจ้าของภาษาแล้ว หากยังไม่มีคำแปลไทย ระบบแสดงภาษาอังกฤษและระบุว่าเป็นคำแปลสำรอง</p><a class="secondary-link" href="https://www.oxfordlearnersdictionaries.com/wordlists/" target="_blank" rel="noopener">Oxford Learner’s Word Lists ↗</a> <a class="secondary-link" href="credits.txt">แหล่งข้อมูล ↗</a>';
}
function sourceLine(text,read){return (read?'<div class="reading">'+esc(read)+'</div>':'')+'<div class="native-text">'+esc(text)+'</div>'}
function renderPhrases(){
 const all=C.phrases.map((p,i)=>({p,i})), q=norm(phraseQuery);
 const filteredP=all.filter(({p,i})=>(!chosenCategory||p[0]===chosenCategory)&&(!reviewOnly||favorites.has(i))&&(!q||[phraseText(p),phraseReading(p),p[1],p[2]].some(x=>norm(x).includes(q))));
 let body=$("body");
 body.innerHTML='<div class="section-intro"><h2>สมุดวลี · Phrasebook</h2><p>'+C.phrases.length+' วลีใช้จริง · '+C.categories.length+' สถานการณ์ · เก็บวลีโปรดและฟังซ้ำได้</p></div><div class="tool-row"><input id="phraseSearch" placeholder="ค้นหาวลีหรือคำแปล" aria-label="ค้นหาวลี" value="'+esc(phraseQuery)+'"><button id="reviewToggle" aria-pressed="'+reviewOnly+'">★ วลีโปรด ('+favorites.size+')</button><label class="inline-check"><input type="checkbox" id="phraseAuto" '+($("auto").checked?"checked":"")+'> อ่านเมื่อเปิดหมวด</label></div><div class="category-grid"><button class="category '+(!chosenCategory?'chosen':'')+'" data-cat=""><span>✧</span><b>ทุกหมวด</b><small>'+all.length+' วลี</small></button>'+C.categories.map(c=>'<button class="category '+(chosenCategory===c[0]?'chosen':'')+'" data-cat="'+c[0]+'"><span>'+esc(c[2])+'</span><b>'+esc(translation==="en"?c[0]:c[1])+'</b><small>'+all.filter(x=>x.p[0]===c[0]).length+' วลี</small></button>').join("")+'</div><div class="phrase-list">'+filteredP.map(({p,i})=>'<article class="phrase-card"><div>'+sourceLine(phraseText(p),phraseReading(p))+'<div class="meaning">'+esc(phraseTranslation(p))+'</div></div><div class="phrase-actions"><button data-voice="'+i+'" aria-label="ฟังเสียง">▶ ฟัง</button><button data-star="'+i+'" aria-label="เก็บวลีโปรด" aria-pressed="'+favorites.has(i)+'">'+(favorites.has(i)?"★":"☆")+'</button></div></article>').join("")+(filteredP.length?"":"<p>ไม่พบวลีในหมวดนี้</p>")+'</div>';
 const search=$("phraseSearch");search.oninput=()=>{phraseQuery=search.value;const i=search.selectionStart;renderPhrases();$("phraseSearch").focus();$("phraseSearch").setSelectionRange(i,i)};
 $("phraseAuto").onchange=e=>$("auto").checked=e.target.checked;
 $("reviewToggle").onclick=()=>{reviewOnly=!reviewOnly;chosenCategory="";renderPhrases()};
 body.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{chosenCategory=b.dataset.cat;renderPhrases();if($("auto").checked){let p=C.phrases.find(p=>!chosenCategory||p[0]===chosenCategory);if(p)speak(phraseText(p))}});
 body.querySelectorAll("[data-voice]").forEach(b=>b.onclick=()=>speak(phraseText(C.phrases[+b.dataset.voice])));
 body.querySelectorAll("[data-star]").forEach(b=>b.onclick=()=>{let i=+b.dataset.star;if(favorites.has(i))favorites.delete(i);else favorites.add(i);saveLocal(favoriteKey,[...favorites]);if(reviewOnly)renderPhrases();else{b.textContent=favorites.has(i)?"★":"☆";b.setAttribute("aria-pressed",favorites.has(i));$("reviewToggle").textContent="★ วลีโปรด ("+favorites.size+")"}});
}
function grammarExample(x){let [s,t]=x,parts=s.split("／");return {native:parts.at(-1).trim(),reading:parts.length>1?parts[0].trim():"",translation:t}}
function renderGrammar(){
 const body=$("body"), q=norm(grammarQuery);
 const items=C.grammar[lang].map((g,i)=>({g,i})).filter(({g})=>!q||norm(JSON.stringify(g)).includes(q));
 body.innerHTML='<div class="section-intro"><h2>ไวยากรณ์ · Grammar studio</h2><p>'+C.grammar[lang].length+' หัวข้อใหม่ พร้อมหลักการ ตัวอย่างและเสียงอ่าน</p></div><div class="tool-row"><input id="grammarSearch" aria-label="ค้นหาหัวข้อ" placeholder="ค้นหาไวยากรณ์" value="'+esc(grammarQuery)+'"></div>'+items.map(({g,i})=>'<details class="grammar-detail" data-g="'+i+'" '+(openGrammar.has(i)||i===0&&!openGrammar.size?"open":"")+'><summary><strong>'+esc(g[0])+'</strong><span>'+g[2].length+' ตัวอย่าง</span></summary><p>'+esc(g[1])+'</p><div class="grammar-examples">'+g[2].map((x,j)=>{let ex=grammarExample(x);return '<div>'+sourceLine(ex.native,ex.reading)+'<div class="meaning">'+esc(ex.translation)+'</div><button data-grammar-voice="'+i+','+j+'" aria-label="ฟังตัวอย่าง">▶ ฟัง</button></div>'}).join("")+'</div></details>').join("")+'<details class="grammar-detail"><summary>บทเรียนพื้นฐานเดิม <span>'+L.grammar.length+' หัวข้อ</span></summary>'+L.grammar.map(g=>'<article class="lesson"><h3>'+esc(g[0])+'</h3>'+esc(g[1])+'</article>').join("")+'</details>';
 $("grammarSearch").oninput=e=>{grammarQuery=e.target.value;let n=e.target.selectionStart;renderGrammar();$("grammarSearch").focus();$("grammarSearch").setSelectionRange(n,n)};
 body.querySelectorAll("[data-g]").forEach(e=>e.ontoggle=()=>{if(e.open)openGrammar.add(+e.dataset.g);else openGrammar.delete(+e.dataset.g)});
 body.querySelectorAll("[data-grammar-voice]").forEach(b=>b.onclick=()=>{let [i,j]=b.dataset.grammarVoice.split(",").map(Number);speak(grammarExample(C.grammar[lang][i][2][j]).native)});
}
function snowStop(){if(snow){clearInterval(snow.timer);snow=null}}
function snowItems(){
 let a=snowMode==="phrases"?C.phrases.filter(p=>p[0]!=="Signs").map(p=>({word:phraseText(p),reading:phraseReading(p),answer:phraseTranslation(p),audio:""})):filtered.map(r=>({word:r[0],reading:r[1],answer:tr(r),audio:r[8]||""}));
 return a.filter(x=>x.word&&x.answer&&norm(x.word)!==norm(x.answer));
}
function renderSnow(){
 snowStop();let body=$("body");body.innerHTML='<div class="section-intro"><h2>TTK FrostLex ✦</h2><p>เลือกความหมายก่อนผลึกหิมะตกถึงพื้น · เล่นได้ด้วยการแตะหรือปุ่ม 1–3</p></div><div class="tool-row"><label>ชุดฝึก <select id="snowMode"><option value="words">คำศัพท์ตามตัวกรอง</option><option value="phrases">ประโยคใช้จริง</option></select></label><label>ความเร็ว <select id="snowDifficulty"><option value="easy">สบาย ๆ</option><option value="normal">ปกติ</option><option value="hard">ท้าทาย</option></select></label><button id="snowStart" class="accent-button">เริ่มเกม</button></div><div class="snow-shell"><div class="snow-stats"><span id="snowScore">คะแนน 0</span><span id="snowLives">♥ ♥ ♥</span><span id="snowBest">สถิติ '+(loadLocal(wordKey,0)||0)+'</span><button id="snowPause" disabled>พัก</button></div><div class="snow-field" id="snowField"><div class="snow-particle p1">✧</div><div class="snow-particle p2">❄</div><div class="snow-particle p3">✦</div><div id="snowDrop" class="snow-drop">พร้อมเล่น</div><div class="snow-ground"></div></div><div id="snowChoices" class="snow-choices"></div><div class="snow-message" id="snowMessage" role="status">เริ่มเกมเพื่อฝึกคำศัพท์</div></div>'+(lang==="en"?'<p><a href="https://snowfall-swart.vercel.app/" class="secondary-link">TTK FrostLex เกมอังกฤษฉบับเต็ม ↗</a></p>':"");
 $("snowMode").value=snowMode;$("snowDifficulty").value=snowDifficulty;
 $("snowMode").onchange=e=>{snowMode=e.target.value;renderSnow()};$("snowDifficulty").onchange=e=>{snowDifficulty=e.target.value;renderSnow()};
 $("snowStart").onclick=startSnow;$("snowPause").onclick=()=>{if(!snow)return;snow.paused=!snow.paused;$("snowPause").textContent=snow.paused?"เล่นต่อ":"พัก";$("snowChoices").querySelectorAll("button").forEach(b=>b.disabled=snow.paused);snow.last=performance.now()};
}
function startSnow(){snowStop();snowPool=snowItems();let unique=new Set(snowPool.map(x=>norm(x.answer)));
 if(unique.size<3){$("snowMessage").textContent="ต้องมีคำตอบต่างกันอย่างน้อย 3 รายการ ลองเลือกทุกระดับหรือชุดประโยค";return}
 snow={score:0,lives:3,elapsed:0,last:performance.now(),paused:false,time:{easy:11500,normal:7800,hard:4800}[snowDifficulty],sequence:shuffleArray(snowPool),i:0};
 $("snowPause").disabled=false;$("snowPause").textContent="พัก";$("snowStart").textContent="เริ่มใหม่";$("snowMessage").textContent="เลือกคำตอบให้ตรง";nextSnow();
 snow.timer=setInterval(()=>{if(!snow||snow.paused)return;let now=performance.now();snow.elapsed+=Math.min(150,now-snow.last);snow.last=now;let y=(Math.max(0,$("snowField").clientHeight-$("snowDrop").offsetHeight-20))*Math.min(1,snow.elapsed/snow.time);$("snowDrop").style.transform="translate(-50%,"+y+"px)";if(snow.elapsed>=snow.time)answerSnow(null);},33);
}
function nextSnow(){if(!snow)return;if(snow.i>=snow.sequence.length){snow.sequence=shuffleArray(snowPool);snow.i=0}const q=snow.sequence[snow.i++];snow.q=q;snow.elapsed=0;snow.last=performance.now();snow.token=++snowId;
 const choices=[q.answer],seen=new Set([norm(q.answer)]);for(let x of shuffleArray(snowPool)){let k=norm(x.answer);if(!seen.has(k)){choices.push(x.answer);seen.add(k)}if(choices.length===3)break}
 $("snowDrop").innerHTML=sourceLine(q.word,q.reading);$("snowDrop").style.transform="translate(-50%,0px)";
 $("snowChoices").innerHTML=shuffleArray(choices).map((a,i)=>'<button data-choice="'+i+'"><small>'+(i+1)+'</small> '+esc(a)+'</button>').join("");let token=snow.token;
 $("snowChoices").querySelectorAll("button").forEach(b=>b.onclick=()=>{if(snow?.token===token)answerSnow(b.textContent.replace(/^\d+\s*/,""))});
 // Use answer array directly to preserve numeric meanings.
 Array.from($("snowChoices").children).forEach(b=>{let actual=b.textContent.slice(b.querySelector("small").textContent.length+1);b.onclick=()=>{if(snow?.token===token)answerSnow(actual)}});
 if($("auto").checked)speak(q.word,q.audio);
}
function answerSnow(answer){if(!snow||snow.paused)return;let good=answer!==null&&norm(answer)===norm(snow.q.answer);if(good){snow.score+=10;$("snowMessage").textContent="ถูกต้อง! +10"}else{snow.lives--;$("snowMessage").textContent="คำตอบ: "+snow.q.answer}
 $("snowScore").textContent="คะแนน "+snow.score;$("snowLives").textContent="♥ ".repeat(snow.lives)+"♡ ".repeat(3-snow.lives);
 let best=Math.max(snow.score,loadLocal(wordKey,0)||0);saveLocal(wordKey,best);$("snowBest").textContent="สถิติ "+best;
 if(!snow.lives){$("snowMessage").textContent+=" · จบเกม คะแนน "+snow.score;$("snowDrop").textContent="จบเกม";$("snowChoices").replaceChildren();$("snowPause").disabled=true;snowStop();return}nextSnow();
}
document.addEventListener("keydown",e=>{if(tab==="snow"&&snow&&!snow.paused&&/^[123]$/.test(e.key)&&!["INPUT","SELECT","TEXTAREA"].includes(document.activeElement.tagName)){$("snowChoices").children[+e.key-1]?.click();e.preventDefault()}});
const themeBtn=$("theme");function setTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem("academyTheme",t);themeBtn.textContent=t==="dark"?"☀ สว่าง":"☾ มืด";themeBtn.setAttribute("aria-label",t==="dark"?"สลับเป็นโหมดสว่าง":"สลับเป็นโหมดมืด")}
setTheme(localStorage.getItem("academyTheme")||"light");themeBtn.onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");
const daily=C.phrases[(Math.floor(Date.now()/86400000)+lang.charCodeAt(0))%C.phrases.length];
$("dailyText").innerHTML=sourceLine(phraseText(daily),phraseReading(daily))+'<div class="meaning">'+esc(phraseTranslation(daily))+'</div>';
$("dailyPlay").onclick=()=>speak(phraseText(daily));$("dailyShuffle").onclick=()=>{let p=C.phrases[Math.floor(Math.random()*C.phrases.length)];$("dailyText").innerHTML=sourceLine(phraseText(p),phraseReading(p))+'<div class="meaning">'+esc(phraseTranslation(p))+'</div>';$("dailyPlay").onclick=()=>speak(phraseText(p));if($("auto").checked)speak(phraseText(p))};

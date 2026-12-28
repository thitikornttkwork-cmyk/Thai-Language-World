/* Shared language preference for the Academy and all guide sections. */
const UI_LANG=(()=>{const q=new URLSearchParams(location.search).get("ui");if(q==="en"||q==="th")return q;try{return localStorage.getItem("academyTranslation")==="en"?"en":"th"}catch{return "th"}})();
function applyResearchLanguage(){
  Object.entries(EN_LANG).forEach(([k,en])=>{
    const item=LANG[k];
    // Exact same native examples in both UI modes; labels and translations change.
    if(UI_LANG==="en"){
      item.samples=item.samples.map((s,i)=>[s[0],en.translations[i]]);
      const {translations,...content}=en;Object.assign(item,content);
    }
  });
  ACCENT.forEach((c,i)=>{
    const en=EN_ACCENT[i];
    c[5]=c[5].map((s,j)=>{
      const [gloss,uk,us,tip]=en[4][j];
      return UI_LANG==="en"?[s[0],uk||s[1],us||s[2],tip,gloss]:[...s,gloss];
    });
    if(UI_LANG==="en"){
      c[0]=en[0];c[3]=en[1];c[4]=en[2];c[6]=[en[3][0],en[3][1],c[6][2],en[3][2]];
    }
  });
  if(UI_LANG==="en"){
    LEARNING.splice(0,LEARNING.length,...EN_LEARNING);
    MYTHS.splice(0,MYTHS.length,...EN_MYTHS);
    SOUND_CONS.forEach((v,i)=>{v[3]=EN_CONS[i][0];v[4]=EN_CONS[i][1]});
    SOUND_VOW.forEach((v,i)=>{v[3]=EN_VOW[i][0];v[4]=EN_VOW[i][1]});
    MOUTH.splice(0,MOUTH.length,...EN_MOUTH);
  }
}
applyResearchLanguage();
if(typeof document!=="undefined"){
  document.documentElement.lang=UI_LANG;
  try{localStorage.setItem("academyTranslation",UI_LANG)}catch{}
  const selector=document.getElementById("uiLanguage");
  selector.value=UI_LANG;
  selector.addEventListener("change",()=>{try{localStorage.setItem("academyTranslation",selector.value)}catch{}const next=new URL(location.href);next.searchParams.set("ui",selector.value);location.href=next.toString()});
  if(UI_LANG==="en"){
    document.getElementById("lessonLink").textContent="Back to vocabulary and grammar";
    document.getElementById("subtitle").textContent="Explore language as a sound system, a cultural practice and a skill you can develop.";
    document.getElementById("theme").setAttribute("aria-label","Toggle colour theme");
    document.getElementById("langs").setAttribute("aria-label","Study language");
    document.getElementById("sections").setAttribute("aria-label","Lesson sections");
    document.getElementById("researchFooter").textContent="Language World Academy · Educational narrative reviews, not published research papers · Original practice examples · APA 7 references";
  }
  // Both renderer editions share the same state keys and translated content structure.
  const script=document.createElement("script");script.src=UI_LANG==="en"?"research-ui-en.js?v=2":"research.js?v=2";document.body.append(script);
}

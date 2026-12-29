// Curated themes from the original, already-recorded WordRange vocabulary.
// These are independent practice categories, not official examination lists.
const sets={
 daily:'apple answer beautiful book bread chair clean cloud cold coffee door early flower garden happy heavy hungry kitchen learn market music night quiet rain river school teacher thirsty window careful comfortable enjoy future necessary perhaps remember weather wonderful',
 travel:'airport bridge hotel journey mountain station ticket address arrive cancel direction discover passport return schedule convenient culture environment experience familiar opportunity suitable unusual',
 work:'office advice borrow decide explain improve invite message notice practice prepare receive repair search suggest support achieve advantage afford arrange challenge communicate customer maintain recommend responsible ambitious efficient implement strategic',
 people:'doctor family friend sister celebrate different famous neighbor polite apologize avoid confident depend encourage exhausted flexible generous imagine influence patient prefer recognize tradition valuable independent',
 academic:'accurate adapt adequate analyze approach appropriate assume beneficial comprehensive consequence consistent contribute demonstrate essential evaluate evidence feasible fundamental identify interpret justify perspective precise reliable significant sustainable valid knowledge consider'
};
const labels={daily:['Daily Life','ชีวิตประจำวัน'],travel:['Travel & Places','การเดินทางและสถานที่'],work:['Work & Business','การทำงานและธุรกิจ'],people:['People & Society','ผู้คนและสังคม'],academic:['Academic English','ภาษาเชิงวิชาการ']};
export const PACKS=[{id:'all',en:'All vocabulary',th:'คำศัพท์ทั้งหมด'},...Object.entries(labels).map(([id,[en,th]])=>({id,en,th,words:new Set(sets[id].split(' '))}))];
export function packWords(words,pack='all',level='all'){const p=PACKS.find(p=>p.id===pack)||PACKS[0];return words.filter(w=>(!p.words||p.words.has(w.word))&&(level==='all'||w.level===level))}

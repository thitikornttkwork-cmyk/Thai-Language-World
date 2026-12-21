import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const lessons = [
  {
    id: 1, title: 'Thai Consonants', thai: 'พยัญชนะไทย', icon: '🔤',
    description: 'Discover the 44 Thai consonant letters, their names, sounds and classes.',
    goals: ['Recognise the 44 traditional consonant letters', 'Understand middle, high and low consonant classes', 'Read common example words'],
    vocabulary: [
      ['ก','ko kai','chicken','ไก่'], ['ข','kho khai','egg','ไข่'], ['ค','kho khwai','buffalo','ควาย'],
      ['ง','ngo ngu','snake','งู'], ['จ','cho chan','plate','จาน'], ['ช','cho chang','elephant','ช้าง'],
      ['ด','do dek','child','เด็ก'], ['ต','to tao','turtle','เต่า'], ['น','no nu','mouse','หนู'],
      ['บ','bo baimai','leaf','ใบไม้'], ['ป','po pla','fish','ปลา'], ['ม','mo ma','horse','ม้า']
    ],
    grammar: [
      ['Three consonant classes','Thai consonants are grouped into middle, high and low classes. The class is important for determining the tone of a syllable.'],
      ['Traditional 44 letters','ฃ and ฅ are included in the traditional alphabet count but are no longer used in ordinary modern Thai spelling.']
    ],
    dialogue: [['A','ก ไก่ อ่านว่าอะไร','What is ก called?'],['B','ก ไก่ ครับ / ค่ะ','It is ko kai.'],['A','ขอบคุณครับ / ขอบคุณค่ะ','Thank you.']],
    tip: 'Learn the letter shape, its name and one example word together. This makes remembering easier.'
  },
  {
    id: 2, title: 'Vowels & Tones', thai: 'สระและวรรณยุกต์', icon: '🎵',
    description: 'Learn Thai vowel sounds, short and long vowels, and the five tones.',
    goals: ['Recognise common Thai vowel forms', 'Hear the difference between short and long vowels', 'Understand the five tones'],
    vocabulary: [
      ['อะ','a','short a sound','อะ'], ['อา','aa','long aa sound','อา'], ['อิ','i','short i sound','อิ'],
      ['อี','ii','long ee sound','อี'], ['อุ','u','short u sound','อุ'], ['อู','uu','long oo sound','อู'],
      ['เอ','e','long ay/e sound','เอ'], ['โอ','o','long oh sound','โอ'], ['ใอ','ai','ai sound','ใอ']
    ],
    grammar: [
      ['Short and long vowels','Vowel length can change a word’s meaning. Listen carefully and practise pairs such as a (อะ) / aa (อา) and i (อิ) / ii (อี).'],
      ['Five tones','Thai has mid, low, falling, high and rising tones. Tone marks are one clue; consonant class, vowel length and syllable ending also matter.']
    ],
    dialogue: [['A','คำนี้อ่านอย่างไรครับ / คะ','How do you read this word?'],['B','อ่านว่า มา ครับ / ค่ะ','It is read maa.'],['A','เสียงยาวใช่ไหมครับ','It is a long sound, right?']],
    tip: 'Do not rely on Roman letters alone. Listen to the Thai sound and repeat it aloud.'
  },
  {
    id: 3, title: 'Everyday Vocabulary', thai: 'คำศัพท์ในชีวิตประจำวัน', icon: '💬',
    description: 'Build useful vocabulary for greetings, numbers, time and daily objects.',
    goals: ['Use common greetings', 'Say basic numbers and time expressions', 'Name everyday objects'],
    vocabulary: [
      ['สวัสดี','sawatdi','hello / goodbye','สวัสดีครับ / สวัสดีค่ะ'],
      ['ขอบคุณ','khop khun','thank you','ขอบคุณครับ / ขอบคุณค่ะ'],
      ['ขอโทษ','kho thot','sorry / excuse me','ขอโทษครับ / ขอโทษค่ะ'],
      ['ใช่','chai','yes / that is right','ใช่ครับ / ใช่ค่ะ'],
      ['ไม่ใช่','mai chai','no / that is not right','ไม่ใช่ครับ / ไม่ใช่ค่ะ'],
      ['น้ำ','naam','water','ขอน้ำหน่อยครับ / ค่ะ'],
      ['ข้าว','khao','rice / meal','กินข้าวไหมครับ / คะ'],
      ['วันนี้','wan-nii','today','วันนี้อากาศดี'],
      ['พรุ่งนี้','phrung-nii','tomorrow','เจอกันพรุ่งนี้'],
      ['เท่าไหร่','thao-rai','how much','อันนี้เท่าไหร่ครับ / คะ'],
      ['ห้องน้ำ','hong naam','restroom','ห้องน้ำอยู่ที่ไหนครับ / คะ'],
      ['หนึ่ง','nueng','one','หนึ่ง สอง สาม']
    ],
    grammar: [
      ['Polite particles','ครับ is commonly used by male speakers. ค่ะ is commonly used in statements by female speakers, while คะ is commonly used in questions and polite address. Usage can vary by speaker and context.'],
      ['Basic sentence order','A common Thai sentence order is subject + verb + object, for example phom kin khao (ผมกินข้าว · I eat rice). Thai often omits the subject when it is clear.']
    ],
    dialogue: [['A','สวัสดีครับ / ค่ะ','Hello.'],['B','สวัสดีครับ / ค่ะ','Hello.'],['A','ห้องน้ำอยู่ที่ไหนครับ / คะ','Where is the restroom?'],['B','อยู่ทางซ้ายครับ / ค่ะ','It is on the left.']],
    tip: 'Use polite particles naturally. You do not need to add one to every single phrase in every situation.'
  },
  {
    id: 4, title: 'Basic Conversation', thai: 'บทสนทนาเบื้องต้น', icon: '🗣️',
    description: 'Introduce yourself, greet people, ask simple questions and respond politely.',
    goals: ['Introduce yourself', 'Ask someone’s name and where they are from', 'Use ครับ, ค่ะ and คะ correctly'],
    vocabulary: [
      ['คุณ','khun','you / title of respect','คุณชื่ออะไรครับ / คะ'],
      ['ผม','phom','I (commonly used by men)','ผมชื่อ...ครับ'],
      ['ฉัน','chan','I (general; context dependent)','ฉันชื่อ...ค่ะ'],
      ['ชื่อ','chue','name / to be named','คุณชื่ออะไรครับ / คะ'],
      ['อะไร','a-rai','what','นี่คืออะไรครับ / คะ'],
      ['สบายดี','sa-baai-dii','fine / well','สบายดีไหมครับ / คะ'],
      ['ยินดีที่ได้รู้จัก','yin-dii thii dai ruu-jak','nice to meet you','ยินดีที่ได้รู้จักครับ / ค่ะ'],
      ['มาจาก','maa jaak','come from','ผมมาจาก...ครับ'],
      ['ประเทศ','pra-thet','country','คุณมาจากประเทศอะไรครับ / คะ'],
      ['พูด','phuut','speak','พูดภาษาไทยได้นิดหน่อย'],
      ['เข้าใจ','khao-jai','understand','เข้าใจแล้วครับ / ค่ะ'],
      ['ไม่เข้าใจ','mai khao-jai','do not understand','ขอโทษครับ / ค่ะ ไม่เข้าใจ']
    ],
    grammar: [
      ['Asking a question with ไหม','Add ไหม at the end of many yes/no questions: sa-baai-dii mai (สบายดีไหม · Are you well?).'],
      ['ครับ vs ค่ะ vs คะ','ครับ is a common polite particle used by men. ค่ะ commonly ends a statement by women. คะ is commonly used in questions by women: khun chue a-rai kha (คุณชื่ออะไรคะ?)']
    ],
    dialogue: [['A','สวัสดีครับ / ค่ะ คุณชื่ออะไรครับ / คะ','Hello. What is your name?'],['B','ผมชื่ออเล็กซ์ครับ / ฉันชื่อแอนค่ะ','My name is Alex / Ann.'],['A','ยินดีที่ได้รู้จักครับ / ค่ะ','Nice to meet you.'],['B','เช่นกันครับ / ค่ะ','Likewise.']],
    tip: 'When practising, choose the speaker version that fits the character: for example สวัสดีครับ or สวัสดีค่ะ.'
  },
  {
    id: 5, title: 'School & Education', thai: 'โรงเรียนและการศึกษา', icon: '🏫',
    description: 'Talk about classes, teachers, subjects, study routines and learning.',
    goals: ['Name school places and people', 'Talk about subjects and studying', 'Ask for help in class'],
    vocabulary: [
      ['โรงเรียน','roong-rian','school','ฉันไปโรงเรียน'],
      ['มหาวิทยาลัย','ma-ha-wit-tha-yaa-lai','university','ผมเรียนที่มหาวิทยาลัย'],
      ['ครู','khruu','teacher','คุณครูใจดี'],
      ['นักเรียน','nak-rian','student','ฉันเป็นนักเรียน'],
      ['นักศึกษา','nak-seuk-saa','university student','เขาเป็นนักศึกษา'],
      ['หนังสือ','nang-sue','book','นี่คือหนังสือ'],
      ['ภาษาไทย','phaa-saa thai','Thai language','ฉันเรียนภาษาไทย'],
      ['ภาษาอังกฤษ','phaa-saa ang-grit','English language','เขาพูดภาษาอังกฤษ'],
      ['ห้องเรียน','hong-rian','classroom','ห้องเรียนอยู่ชั้นสอง'],
      ['การบ้าน','gaan-baan','homework','ฉันทำการบ้าน'],
      ['ข้อสอบ','kho-sop','exam','พรุ่งนี้มีข้อสอบ'],
      ['คำถาม','kham-thaam','question','ฉันมีคำถามครับ / ค่ะ']
    ],
    grammar: [
      ['เรียน + subject','Use เรียน before a subject or field of study: rian phaa-saa thai (เรียนภาษาไทย · study Thai).'],
      ['ที่ for location','ที่ can mean at/in when talking about a place: chan rian thii rong-rian (ฉันเรียนที่โรงเรียน · I study at school).']
    ],
    dialogue: [['A','วันนี้เรียนวิชาอะไรครับ / คะ','What subject are you studying today?'],['B','เรียนภาษาไทยครับ / ค่ะ','I am studying Thai.'],['A','ยากไหมครับ / คะ','Is it difficult?'],['B','ยากนิดหน่อย แต่สนุกครับ / ค่ะ','A little difficult, but fun.']],
    tip: 'Practise by replacing the subject name: ภาษาไทย, ภาษาอังกฤษ, คณิตศาสตร์ or วิทยาศาสตร์.'
  },
  {
    id: 6, title: 'Restaurant & Food', thai: 'ร้านอาหารและอาหาร', icon: '🍜',
    description: 'Order food, ask about prices and express simple food preferences.',
    goals: ['Order food and drinks politely', 'Ask for prices', 'Describe taste and preferences'],
    vocabulary: [
      ['ร้านอาหาร','raan-aa-haan','restaurant','ร้านอาหารอยู่ไหนครับ / คะ'],
      ['เมนู','mee-nuu','menu','ขอเมนูหน่อยครับ / ค่ะ'],
      ['ข้าวผัด','khao-phat','fried rice','ขอข้าวผัดหนึ่งจานครับ / ค่ะ'],
      ['ก๋วยเตี๋ยว','kuai-tiao','noodles','ฉันชอบก๋วยเตี๋ยว'],
      ['ไก่','kai','chicken','ขอข้าวมันไก่ครับ / ค่ะ'],
      ['ผัก','phak','vegetables','ฉันชอบกินผัก'],
      ['น้ำเปล่า','naam-plao','plain water','ขอน้ำเปล่าหนึ่งขวดครับ / ค่ะ'],
      ['เผ็ด','phet','spicy','ไม่เผ็ดครับ / ค่ะ'],
      ['หวาน','waan','sweet','อันนี้หวานไหมครับ / คะ'],
      ['อร่อย','a-roi','delicious','อาหารอร่อยมาก'],
      ['คิดเงิน','khit-ngoen','bill / check please','คิดเงินด้วยครับ / ค่ะ'],
      ['ราคา','raa-khaa','price','ราคาเท่าไหร่ครับ / คะ']
    ],
    grammar: [
      ['ขอ + item','ขอ is a polite way to request something: kho chaa (ขอชา · May I have tea?).'],
      ['ไม่ for negation','Put ไม่ before an adjective or verb to make it negative: mai phet (ไม่เผ็ด · not spicy), mai gin (ไม่กิน · do not eat).']
    ],
    dialogue: [['A','ขอเมนูหน่อยครับ / ค่ะ','May I have the menu, please?'],['B','ได้ครับ / ค่ะ','Certainly.'],['A','ขอข้าวผัดหนึ่งจาน ไม่เผ็ดครับ / ค่ะ','One fried rice, not spicy, please.'],['B','รับน้ำอะไรดีครับ / คะ','What would you like to drink?'],['A','ขอน้ำเปล่าครับ / ค่ะ','Plain water, please.']],
    tip: 'To sound polite, start a request with ขอ and finish with ครับ or ค่ะ when appropriate.'
  },
  {
    id: 7, title: 'Hotel & Travel', thai: 'โรงแรมและการเดินทาง', icon: '✈️',
    description: 'Check in, ask for directions and travel around Thailand.',
    goals: ['Use hotel and transport vocabulary', 'Ask where a place is', 'Understand simple directions'],
    vocabulary: [
      ['โรงแรม','roong-raem','hotel','ฉันพักที่โรงแรม'],
      ['จอง','jong','book / reserve','ฉันจองห้องพักแล้ว'],
      ['ห้องพัก','hong-phak','guest room','มีห้องพักไหมครับ / คะ'],
      ['สนามบิน','sa-naam-bin','airport','ไปสนามบินครับ / ค่ะ'],
      ['สถานี','sa-thaa-nii','station','สถานีอยู่ที่ไหนครับ / คะ'],
      ['รถไฟ','rot-fai','train','ฉันเดินทางโดยรถไฟ'],
      ['รถเมล์','rot-mee','bus','รถเมล์มาถึงแล้ว'],
      ['แท็กซี่','thaek-sii','taxi','เรียกแท็กซี่ได้ไหมครับ / คะ'],
      ['ซ้าย','saai','left','เลี้ยวซ้าย'],
      ['ขวา','khwaa','right','เลี้ยวขวา'],
      ['ตรงไป','trong-pai','go straight','ตรงไปครับ / ค่ะ'],
      ['ใกล้','glai','near','โรงแรมอยู่ใกล้ไหมครับ / คะ']
    ],
    grammar: [
      ['อยู่ที่ไหน','Use อยู่ที่ไหน to ask where something is: hong-naam yuu thii-nai (ห้องน้ำอยู่ที่ไหน · Where is the restroom?).'],
      ['Direction words','saai (ซ้าย) = left, khwaa (ขวา) = right, trong-pai (ตรงไป) = go straight. Combine them with ไป: ไปทางซ้าย (go to the left).']
    ],
    dialogue: [['A','ขอโทษครับ / ค่ะ โรงแรมอยู่ที่ไหนครับ / คะ','Excuse me, where is the hotel?'],['B','ตรงไปแล้วเลี้ยวซ้ายครับ / ค่ะ','Go straight and then turn left.'],['A','ไกลไหมครับ / คะ','Is it far?'],['B','ไม่ไกลครับ / ค่ะ','Not far.']],
    tip: 'Listen for the direction word first. Then practise following the instruction on a simple map.'
  },
  {
    id: 8, title: 'Health & Fitness', thai: 'สุขภาพและการออกกำลังกาย', icon: '💪',
    description: 'Describe how you feel, talk about exercise and ask for basic help.',
    goals: ['Describe common feelings and symptoms', 'Talk about exercise routines', 'Ask for help when needed'],
    vocabulary: [
      ['สุขภาพ','suk-kha-phap','health','สุขภาพสำคัญมาก'],
      ['สบาย','sa-baai','comfortable / well','วันนี้รู้สึกสบาย'],
      ['เหนื่อย','nueai','tired','ฉันเหนื่อย'],
      ['ปวดหัว','puat-hua','headache','ฉันปวดหัว'],
      ['เจ็บ','jep','hurt / painful','ฉันเจ็บขา'],
      ['ยา','yaa','medicine','ฉันต้องการยา'],
      ['โรงพยาบาล','roong-pha-yaa-baan','hospital','ไปโรงพยาบาล'],
      ['หมอ','mor','doctor','คุณหมออยู่ไหมครับ / คะ'],
      ['ออกกำลังกาย','ork-kam-lang-gaai','exercise','ฉันออกกำลังกายทุกวัน'],
      ['เดิน','dern','walk','ฉันชอบเดิน'],
      ['วิ่ง','wing','run','เขาวิ่งตอนเช้า'],
      ['พักผ่อน','phak-phon','rest','คุณควรพักผ่อน']
    ],
    grammar: [
      ['รู้สึก + adjective','Use รู้สึก to describe how you feel: ruu-seuk nueai (รู้สึกเหนื่อย · feel tired).'],
      ['ทุกวัน','Place ทุกวัน after an activity to mean every day: chan dern thuk-wan (ฉันเดินทุกวัน · I walk every day).']
    ],
    dialogue: [['A','วันนี้รู้สึกอย่างไรบ้างครับ / คะ','How are you feeling today?'],['B','ฉันรู้สึกเหนื่อยและปวดหัวค่ะ / ครับ','I feel tired and have a headache.'],['A','ควรพักผ่อนนะครับ / ค่ะ','You should rest.'],['B','ขอบคุณครับ / ค่ะ','Thank you.']],
    tip: 'These are language-learning examples, not medical advice. In an emergency, seek local professional help.'
  },
  {
    id: 9, title: 'Work & Communication', thai: 'การทำงานและการสื่อสาร', icon: '💼',
    description: 'Talk about jobs, schedules, meetings and everyday workplace communication.',
    goals: ['Name common jobs and workplaces', 'Talk about schedules and tasks', 'Use polite workplace expressions'],
    vocabulary: [
      ['ทำงาน','tham-ngaan','work','ฉันทำงานที่นี่'],
      ['บริษัท','bo-ri-sat','company','เขาทำงานที่บริษัท'],
      ['พนักงาน','pha-nak-ngaan','employee','ฉันเป็นพนักงาน'],
      ['ประชุม','pra-chum','meeting','เรามีประชุมตอนบ่าย'],
      ['เวลา','wee-laa','time','ตอนนี้กี่โมงแล้วครับ / คะ'],
      ['วันนี้','wan-nii','today','วันนี้ฉันทำงาน'],
      ['พรุ่งนี้','phrung-nii','tomorrow','พรุ่งนี้พบกัน'],
      ['เริ่ม','roem','start','งานเริ่มตอนเก้าโมง'],
      ['เสร็จ','set','finish','ฉันทำงานเสร็จแล้ว'],
      ['ช่วย','chuai','help','ช่วยผมหน่อยครับ / ช่วยฉันหน่อยค่ะ'],
      ['ส่ง','song','send','ส่งอีเมลแล้ว'],
      ['ติดต่อ','tit-to','contact','ติดต่อฉันได้ที่นี่']
    ],
    grammar: [
      ['แล้ว for completed actions','แล้ว often indicates that something has happened or is complete: song laeo (ส่งแล้ว · sent already).'],
      ['ตอน + time','Use ตอน before a time or part of the day: ton-chao (ตอนเช้า · in the morning), ton-baai (ตอนบ่าย · in the afternoon).']
    ],
    dialogue: [['A','วันนี้มีประชุมกี่โมงครับ / คะ','What time is the meeting today?'],['B','ตอนบ่ายสองโมงครับ / ค่ะ','At 2 p.m.'],['A','ขอบคุณครับ / ค่ะ','Thank you.'],['B','ยินดีครับ / ค่ะ','You are welcome.']],
    tip: 'In formal situations, speak clearly and use polite particles. A short polite sentence is often enough.'
  },
  {
    id: 10, title: 'Real-life Thai', thai: 'ภาษาไทยในชีวิตจริง', icon: '🌟',
    description: 'Bring everything together with signs, public announcements, common expressions and Thai culture.',
    goals: ['Understand common signs and public phrases', 'Read short practical messages', 'Combine vocabulary and grammar in real situations'],
    vocabulary: [
      ['ทางเข้า','thaang-khao','entrance','ทางเข้าอยู่ทางนี้'],
      ['ทางออก','thaang-ok','exit','ทางออกอยู่ด้านหน้า'],
      ['ห้ามสูบบุหรี่','haam suup bu-rii','no smoking','ที่นี่ห้ามสูบบุหรี่'],
      ['ระวัง','ra-wang','caution / be careful','ระวังรถ'],
      ['เปิด','poet','open','ร้านเปิดแล้ว'],
      ['ปิด','pit','closed','ร้านปิดแล้ว'],
      ['ยินดีต้อนรับ','yin-dii-ton-rap','welcome','ยินดีต้อนรับครับ / ค่ะ'],
      ['กรุณา','ga-ru-naa','please (formal)','กรุณารอสักครู่'],
      ['โปรด','proht','please (formal notice)','โปรดระวัง'],
      ['ไม่เป็นไร','mai-pen-rai','it is okay / no problem','ไม่เป็นไรครับ / ค่ะ'],
      ['ได้เลย','dai-loei','sure / certainly','ได้เลยครับ / ค่ะ'],
      ['ช่วยด้วย','chuai-duai','help!','ช่วยด้วยครับ / ค่ะ']
    ],
    grammar: [
      ['Formal signs','Public signs often use short, direct wording. haam (ห้าม) means prohibited; karu-naa (กรุณา) and proht (โปรด) are formal ways to say please.'],
      ['Putting it all together','Use vocabulary, question patterns, direction words and polite particles together. Listen, identify the key words, then respond naturally.']
    ],
    dialogue: [['A','ขอโทษครับ / ค่ะ ทางออกอยู่ที่ไหนครับ / คะ','Excuse me, where is the exit?'],['B','อยู่ด้านหน้าครับ / ค่ะ','It is at the front.'],['A','ขอบคุณมากครับ / ค่ะ','Thank you very much.'],['B','ไม่เป็นไรครับ / ค่ะ','You are welcome.']],
    tip: 'You have reached the final lesson. Keep practising with real signs, conversations and the review activities.'
  }
]


// Expanded curriculum: 10 focused examples + 10 cumulative review examples per lesson.
const coreExamples = {
1: `nii khue ko kai|นี่คือ ก ไก่|This is the letter ko kai.
ko kai pen phayanchana thai|ก ไก่เป็นพยัญชนะไทย|Ko kai is a Thai consonant.
kho khai pen ak-son suung|ข ไข่เป็นอักษรสูง|Kho khai is a high-class consonant.
kho khwai pen ak-son tam|ค ควายเป็นอักษรต่ำ|Kho khwai is a low-class consonant.
ngo ngu ok-siang ngo|ง งูออกเสียง ง|Ngo ngu has the ng initial sound.
chan hen cho chang|ฉันเห็น ช ช้าง|I see the letter cho chang.
do dek yu nai klum ak-son klang|ด เด็กอยู่ในกลุ่มอักษรกลาง|Do dek belongs to the middle class.
no nu chai nai kham waa nuu|น หนูใช้ในคำว่า หนู|No nu appears in the word nuu.
mo ma pen phayanchana ak-son tam|ม ม้าเป็นพยัญชนะอักษรต่ำ|Mo ma is a low-class consonant.
chan fang laeo phuut taam|ฉันฟังแล้วพูดตาม|I listen and repeat.`,
2: `sara a mi siang san|สระอะมีเสียงสั้น|The vowel a is short.
sara aa mi siang yaao|สระอามีเสียงยาว|The vowel aa is long.
chan fang siang i lae ii|ฉันฟังเสียงอิและอี|I listen to the i and ii sounds.
khun phuut cha-cha dai mai|คุณพูดช้า ๆ ได้ไหม|Could you speak slowly?
maa pen siang mid|มาเป็นเสียงสามัญ|Maa has a mid tone.
maa|หมาเป็นเสียงจัตวา|Maa in this word has a rising tone.
khaao|ข้าวเป็นเสียงโท|Khao has a falling tone.
chan rian rueng sara|ฉันเรียนเรื่องสระ|I study vowels.
rao rian wannayuk ha siang|เราเรียนวรรณยุกต์ห้าเสียง|We learn the five tones.
chan aan kham laeo fang siang|ฉันอ่านคำแล้วฟังเสียง|I read the word and listen to its sound.`,
3: `wan-nii|วันนี้|Today.
phrung-nii|พรุ่งนี้|Tomorrow.
chan kin khao|ฉันกินข้าว|I eat a meal.
phom duem naam|ผมดื่มน้ำ|I drink water.
nii thao-rai|นี่เท่าไหร่|How much is this?
hong-naam yuu thii-nai|ห้องน้ำอยู่ที่ไหน|Where is the restroom?
chan chop gaa-fae|ฉันชอบกาแฟ|I like coffee.
khaw mai chai|เขาไม่ใช่|That is not correct / He is not.
rao pai talat|เราไปตลาด|We go to the market.
khop-khun maak|ขอบคุณมาก|Thank you very much.`,
4: `khun chue a-rai|คุณชื่ออะไร|What is your name?
phom chue alex|ผมชื่ออเล็กซ์|My name is Alex.
chan chue anna|ฉันชื่อแอนนา|My name is Anna.
khun maa jaak thii-nai|คุณมาจากที่ไหน|Where are you from?
chan maa jaak ang-grit|ฉันมาจากอังกฤษ|I am from England.
phuut phaa-saa thai dai nit-noi|พูดภาษาไทยได้นิดหน่อย|I can speak a little Thai.
khao-jai mai|เข้าใจไหม|Do you understand?
mai khao-jai|ไม่เข้าใจ|I do not understand.
yin-dii thii dai ruu-jak|ยินดีที่ได้รู้จัก|Nice to meet you.
chuai phuut ik khrang dai mai|ช่วยพูดอีกครั้งได้ไหม|Could you say that again?`,
5: `chan pai rong-rian|ฉันไปโรงเรียน|I go to school.
phom rian phaa-saa thai|ผมเรียนภาษาไทย|I study Thai.
khruu yuu nai hong-rian|ครูอยู่ในห้องเรียน|The teacher is in the classroom.
wan-nii mii gaan-baan|วันนี้มีการบ้าน|There is homework today.
phrung-nii mii kho-sop|พรุ่งนี้มีข้อสอบ|There is an exam tomorrow.
chan chop nang-sue|ฉันชอบหนังสือ|I like books.
phom rian thii mahaawitthayaalai|ผมเรียนที่มหาวิทยาลัย|I study at the university.
phuut cha-cha dai mai|พูดช้า ๆ ได้ไหม|Could you speak slowly?
nii pen kham-thaam|นี่เป็นคำถาม|This is a question.
rao rian duai-kan|เราเรียนด้วยกัน|We study together.`,
6: `chan yaak kin khao-phat|ฉันอยากกินข้าวผัด|I want to eat fried rice.
kho menu noi|ขอเมนูหน่อย|May I have the menu?
mai phet dai mai|ไม่เผ็ดได้ไหม|Could you make it not spicy?
kho naam-plao nueng khuat|ขอน้ำเปล่าหนึ่งขวด|A bottle of water, please.
ahan nii a-roi maak|อาหารนี้อร่อยมาก|This food is very delicious.
khit-ngoen duai|คิดเงินด้วย|The bill, please.
chan mai kin neua|ฉันไม่กินเนื้อ|I do not eat meat.
rao chop ahaan thai|เราชอบอาหารไทย|We like Thai food.
raan-ahan yuu thii-nai|ร้านอาหารอยู่ที่ไหน|Where is the restaurant?
phom yaak dai nam men|ผมอยากได้น้ำเย็น|I would like cold water.`,
7: `chan jong hong-phak laeo|ฉันจองห้องพักแล้ว|I have booked a room.
rong-raem yuu thii-nai|โรงแรมอยู่ที่ไหน|Where is the hotel?
chuai riak thaek-sii dai mai|ช่วยเรียกแท็กซี่ได้ไหม|Could you call a taxi?
sanaam-bin yuu klai mai|สนามบินอยู่ใกล้ไหม|Is the airport nearby?
trong-pai laeo liaw-saai|ตรงไปแล้วเลี้ยวซ้าย|Go straight and then turn left.
rot-fai maa thueng kii-mong|รถไฟมาถึงกี่โมง|What time does the train arrive?
chan tong-kaan hong thii song|ฉันต้องการห้องที่สอง|I need the second room.
mee hong wang mai|มีห้องว่างไหม|Is there a room available?
phom ja pai phrung-nii|ผมจะไปพรุ่งนี้|I will go tomorrow.
khun dern-thaang duai rot-fai mai|คุณเดินทางด้วยรถไฟไหม|Do you travel by train?`,
8: `chan ruu-seuk nueai|ฉันรู้สึกเหนื่อย|I feel tired.
phom puat-hua|ผมปวดหัว|I have a headache.
khaw puat-kha|เขาปวดขา|Their leg hurts.
chan ork-kam-lang-gaai thuk-wan|ฉันออกกำลังกายทุกวัน|I exercise every day.
khun khuan phak-phon|คุณควรพักผ่อน|You should rest.
phom tong-kaan yaa|ผมต้องการยา|I need medicine.
rong-pha-yaa-baan yuu thii-nai|โรงพยาบาลอยู่ที่ไหน|Where is the hospital?
chan chop dern ton-chao|ฉันชอบเดินตอนเช้า|I like walking in the morning.
wan-nii mai sabai|วันนี้ไม่สบาย|I am not feeling well today.
chuai riiak mor hai noi|ช่วยเรียกหมอให้หน่อย|Please call a doctor for me.`,
9: `chan tham-ngaan thii nii|ฉันทำงานที่นี่|I work here.
rao mii pra-chum ton-bai|เรามีประชุมตอนบ่าย|We have a meeting in the afternoon.
ngaan roem ton kao mong|งานเริ่มตอนเก้าโมง|Work starts at nine.
phom song email laeo|ผมส่งอีเมลแล้ว|I have sent the email.
chan tham-ngaan set laeo|ฉันทำงานเสร็จแล้ว|I have finished working.
chuai chan noi dai mai|ช่วยฉันหน่อยได้ไหม|Could you help me?
phrung-nii chan yuu thii bor-risat|พรุ่งนี้ฉันอยู่ที่บริษัท|Tomorrow I will be at the company.
khun waang ton-nii mai|คุณว่างตอนนี้ไหม|Are you free now?
rao ja phop-kan ton-bai song mong|เราจะพบกันตอนบ่ายสองโมง|We will meet at 2 p.m.
khaw tit-to chan thaang email|เขาติดต่อฉันทางอีเมล|They contact me by email.`,
10: `thaang-khao yuu thang-nii|ทางเข้าอยู่ทางนี้|The entrance is this way.
thaang-ok yuu dan-naa|ทางออกอยู่ด้านหน้า|The exit is at the front.
thi-nii haam suup-bu-rii|ที่นี่ห้ามสูบบุหรี่|No smoking here.
ka-ru-naa ro sak-khruu|กรุณารอสักครู่|Please wait a moment.
ra-wang rot|ระวังรถ|Watch out for cars.
raan poet laeo|ร้านเปิดแล้ว|The shop is open now.
raan pit laeo|ร้านปิดแล้ว|The shop is closed now.
chuai duai|ช่วยด้วย|Help!
mai-pen-rai|ไม่เป็นไร|It is okay / No problem.
phom mai khao-jai prakaat|ผมไม่เข้าใจประกาศ|I do not understand the announcement.`
}


const grammarGuides = {
1:[
 ['Consonant classes and tone foundations','Thai consonants belong to three classes: middle, high and low. The class does not tell you the sound by itself; it works together with the vowel length, final sound and tone mark to determine the tone. Learn each consonant with its class instead of memorising the shape alone.'],
 ['Initial sounds and final sounds','A consonant at the beginning of a syllable may sound different from the same letter at the end. For example, final ก, ข and ค are generally pronounced as an unreleased /k/ sound. This is why Thai spelling and pronunciation need to be practised together.'],
 ['Letter names versus sounds','Letter names help you identify and spell a consonant, but the name is not the sound used in every word. ก is called ko kai, while its initial sound is /k/. Listen to the example word and practise the sound in context.']
 ],
2:[
 ['Vowel placement','Thai vowel signs may appear before, after, above, below or around the consonant. Even when a vowel is written before a consonant, it is usually read after the initial consonant: เ + ก forms เก. Look at the whole syllable rather than reading strictly from left to right.'],
 ['Short and long vowel length','Vowel length can distinguish words and also affects tone rules. Practise pairs such as อะ / อา, อิ / อี and อุ / อู. Keep the short vowel brief and hold the long vowel clearly without adding an extra syllable.'],
 ['Five tones and tone marks','Thai has five lexical tones: mid, low, falling, high and rising. The four tone marks are only part of the rule; consonant class and whether a syllable is live or dead also matter. Compare ขาว / ข่าว / ข้าว and listen carefully to the pitch movement.']
 ],
3:[
 ['Basic word order','A common Thai sentence follows Subject + Verb + Object: ฉันกินข้าว (I eat rice). Thai does not change the verb for person or tense, so time words such as วันนี้ and พรุ่งนี้ help show when something happens.'],
 ['Pronouns and natural omission','ผม, ฉัน, คุณ and เขา are useful pronouns, but Thai speakers often omit a pronoun when the listener already knows who is being discussed. Repeating the subject in every sentence can sound unnatural.'],
 ['Negation with ไม่','Place ไม่ directly before the verb or adjective you want to negate: ไม่กิน (do not eat), ไม่ชอบ (do not like), ไม่แพง (not expensive). Do not put ไม่ after the verb. For absence or non-existence, use ไม่มี.']
 ],
4:[
 ['Questions with ไหม','Add ไหม at the end of a statement to make many yes/no questions: sa-baai-dii mai (สบายดีไหม · Are you well?) and เข้าใจไหม (Do you understand?). The word order usually stays the same; the question marker signals the question.'],
 ['Question words','Question words usually stay in the position of the information being asked for: คุณชื่ออะไร (What is your name?), คุณมาจากที่ไหน (Where are you from?). Practise the question word and the full sentence as one unit.'],
 ['Polite particles in conversation','ครับ is common for male speakers; ค่ะ is common at the end of female-speaker statements, while คะ is common in female-speaker questions. For example, ขอบคุณค่ะ but คุณชื่ออะไรคะ. Choose a consistent speaker version when practising dialogue.']
 ],
5:[
 ['เรียน and ศึกษา','เรียน is the everyday verb for studying a subject or attending school: เรียนภาษาไทย, เรียนที่โรงเรียน. ศึกษา is more formal and often appears in academic or written contexts.'],
 ['ที่ for places','Use ที่ before a place to show where an activity happens: ฉันเรียนที่มหาวิทยาลัย (I study at the university). The same pattern works with ทำงานที่บริษัท and พักที่โรงแรม.'],
 ['มี for existence and possession','มี can mean have or there is/are. Put the thing after มี: ฉันมีหนังสือ (I have a book), วันนี้มีการบ้าน (There is homework today). Context tells you which meaning is intended.']
 ],
6:[
 ['Requests with ขอ','ขอ is a polite way to request an item or service: ขอเมนูหน่อย (May I have the menu?) and ขอน้ำเปล่าหนึ่งขวด (A bottle of water, please). Add หน่อย to soften a request; use a suitable polite particle when appropriate.'],
 ['อยาก + verb','อยาก means want to and is followed directly by an action: อยากกิน, อยากไป, อยากเรียน. Do not add an English-style “to” word between อยาก and the verb.'],
 ['Numbers and classifiers','When counting many objects, Thai commonly uses noun + number + classifier: ข้าวผัดหนึ่งจาน, น้ำสองขวด. The classifier depends on the object, so learn common pairs as chunks.']
 ],
7:[
 ['Asking for locations','Use อยู่ที่ไหน to ask where a person or place is: โรงแรมอยู่ที่ไหน. To ask how to get somewhere, say ไป...อย่างไร or ขอถามทางไป...ได้ไหม.'],
 ['Direction sequence','Common directions include ตรงไป (go straight), เลี้ยวซ้าย (turn left) and เลี้ยวขวา (turn right). Combine them in the order someone should follow: ตรงไป แล้วเลี้ยวซ้าย.'],
 ['Future plans with จะ','Place จะ before the verb to talk about a future action: พรุ่งนี้ฉันจะไปเชียงใหม่. A time word such as พรุ่งนี้ often makes the future meaning clear, while จะ adds intention or expectation.']
 ],
8:[
 ['รู้สึก + adjective','Use รู้สึก before a feeling or condition: รู้สึกเหนื่อย, รู้สึกดี, รู้สึกไม่สบาย. For a specific symptom, Thai can use the body part + ปวด, such as ปวดหัว or ปวดขา.'],
 ['Advice with ควร','ควร means should and comes before the suggested action: ควรพักผ่อน, ควรดื่มน้ำ. It gives advice rather than a strict command.'],
 ['Frequency expressions','Place frequency expressions after the activity or near the end of the sentence: ฉันออกกำลังกายทุกวัน (I exercise every day), เขาวิ่งตอนเช้า (They run in the morning).']
 ],
9:[
 ['แล้ว for completed actions','แล้ว often marks a completed action or a change of state: song laeo (ส่งแล้ว · sent already), ทำงานเสร็จแล้ว (finished working). Its exact nuance depends on context, so practise it in full sentences.'],
 ['Time phrases with ตอน','ตอน means at/during a time: ตอนเช้า, ตอนบ่าย, ตอนเย็น. Add a clock time after it when needed: ตอนบ่ายสองโมง (at 2 p.m.).'],
 ['Polite requests with ช่วย','ช่วย + action can ask someone to help: ช่วยส่งอีเมลหน่อย (Please help send the email). Add ได้ไหม to make it a question: ช่วยฉันหน่อยได้ไหม.']
 ],
10:[
 ['Prohibition with ห้าม','ห้าม means must not or prohibited and is placed before an action: haam suup-bu-rii (ห้ามสูบบุหรี่ · No smoking), ห้ามจอดรถ (No parking). It is common on signs and public notices.'],
 ['Formal requests with กรุณา and โปรด','กรุณา and โปรด are formal words meaning please. They often appear at the beginning of notices or instructions: karu-naa ro sak-khruu (กรุณารอสักครู่) and proht ra-wang (โปรดระวัง).'],
 ['Combining clauses with และ, แต่, แล้ว','Use และ to connect ideas, แต่ for contrast and แล้ว for sequence: chan pai talat laeo klap baan (ฉันไปตลาดแล้วกลับบ้าน) (I go to the market and then return home). These connectors help learners build longer, more natural sentences.']
 ]
}

const cumulativeReview = [
  ['nii khue kai','นี่คือไก่','This is a chicken.'],
  ['khai yuu bon jaan','ไข่อยู่บนจาน','The egg is on the plate.'],
  ['ngu yuu tai ton-mai','งูอยู่ใต้ต้นไม้','The snake is under the tree.'],
  ['chang tua-yai','ช้างตัวใหญ่','The elephant is big.'],
  ['dek aan nang-sue','เด็กอ่านหนังสือ','The child reads a book.'],
  ['nuu yuu nai baan','หนูอยู่ในบ้าน','The mouse is in the house.'],
  ['maa maa laeo','ม้ามาแล้ว','The horse has arrived.'],
  ['khon kin khao','คนกินข้าว','A person eats a meal.'],
  ['khruu phuut cha-cha','ครูพูดช้า ๆ','The teacher speaks slowly.'],
  ['chan aan kham-nii','ฉันอ่านคำนี้','I read this word.']
]

function getReviewExamples(lessonId) {
  if (lessonId === 1) return cumulativeReview
  const earlierRows = Object.entries(coreExamples)
    .filter(([id]) => Number(id) < lessonId)
    .flatMap(([, rows]) => rows.trim().split('\n').map(line => line.split('|')))
  if (earlierRows.length <= 10) return earlierRows
  return Array.from({ length: 10 }, (_, index) => earlierRows[Math.floor(index * earlierRows.length / 10)])
}

const dialogueReadings = {
  'ก ไก่ อ่านว่าอะไร':'ko kai aan waa a-rai','ก ไก่ ครับ / ค่ะ':'ko kai khrap / kha','ขอบคุณครับ / ขอบคุณค่ะ':'khop-khun khrap / kha',
  'คำนี้อ่านอย่างไรครับ / คะ':'kham-nii aan yaang-rai khrap / kha','อ่านว่า มา ครับ / ค่ะ':'aan waa maa khrap / kha','เสียงยาวใช่ไหมครับ':'siang yaao chai mai khrap',
  'สวัสดีครับ / ค่ะ':'sawatdi khrap / kha','ขอบคุณครับ / ค่ะ':'khop-khun khrap / kha','ได้ครับ / ค่ะ':'dai khrap / kha','ห้องน้ำอยู่ที่ไหนครับ / คะ':'hong-naam yuu thii-nai khrap / kha','อยู่ทางซ้ายครับ / ค่ะ':'yuu thaang saai khrap / kha',
  'สวัสดีครับ / ค่ะ คุณชื่ออะไรครับ / คะ':'sawatdi khrap / kha, khun chue a-rai khrap / kha','ผมชื่ออเล็กซ์ครับ / ฉันชื่อแอนค่ะ':'phom chue Alex khrap / chan chue Ann kha','ยินดีที่ได้รู้จักครับ / ค่ะ':'yin-dii thii dai ruu-jak khrap / kha','เช่นกันครับ / ค่ะ':'chen-kan khrap / kha',
  'วันนี้เรียนวิชาอะไรครับ / คะ':'wan-nii rian wi-chaa a-rai khrap / kha','เรียนภาษาไทยครับ / ค่ะ':'rian phaa-saa thai khrap / kha','ยากไหมครับ / คะ':'yaak mai khrap / kha','ยากนิดหน่อย แต่สนุกครับ / ค่ะ':'yaak nit-noi tae sa-nuk khrap / kha',
  'ขอเมนูหน่อยครับ / ค่ะ':'kho mee-nuu noi khrap / kha','ได้ครับ / ค่ะ':'dai khrap / kha','ขอข้าวผัดหนึ่งจาน ไม่เผ็ดครับ / ค่ะ':'kho khao-phat nueng jaan mai phet khrap / kha','รับน้ำอะไรดีครับ / คะ':'rap naam a-rai dii khrap / kha','ขอน้ำเปล่าครับ / ค่ะ':'kho naam-plao khrap / kha',
  'ขอโทษครับ / ค่ะ โรงแรมอยู่ที่ไหนครับ / คะ':'kho-thot khrap / kha, rong-raem yuu thii-nai khrap / kha','ตรงไปแล้วเลี้ยวซ้ายครับ / ค่ะ':'trong-pai laeo liaw-saai khrap / kha','ไกลไหมครับ / คะ':'glai mai khrap / kha','ไม่ไกลครับ / ค่ะ':'mai glai khrap / kha',
  'วันนี้รู้สึกอย่างไรบ้างครับ / คะ':'wan-nii ruu-seuk yaang-rai baang khrap / kha','ฉันรู้สึกเหนื่อยและปวดหัวค่ะ / ครับ':'chan ruu-seuk nueai lae puat-hua kha / khrap','ควรพักผ่อนนะครับ / ค่ะ':'khuan phak-phon na khrap / kha',
  'วันนี้มีประชุมกี่โมงครับ / คะ':'wan-nii mii pra-chum kii-mong khrap / kha','ตอนบ่ายสองโมงครับ / ค่ะ':'ton-baai song-mong khrap / kha','ยินดีครับ / ค่ะ':'yin-dii khrap / kha',
  'ขอโทษครับ / ค่ะ ทางออกอยู่ที่ไหนครับ / คะ':'kho-thot khrap / kha, thaang-ok yuu thii-nai khrap / kha','อยู่ด้านหน้าครับ / ค่ะ':'yuu daan-naa khrap / kha','ขอบคุณมากครับ / ค่ะ':'khop-khun maak khrap / kha','ไม่เป็นไรครับ / ค่ะ':'mai-pen-rai khrap / kha'
}


const storyTexts = {
1:{title:'A New Thai Letter Friend',lines:[['wan-nii chan rian phayanchana thai','วันนี้ฉันเรียนพยัญชนะไทย','Today I study Thai consonants.'],['chan hen ko kai lae kho khai','ฉันเห็น ก ไก่ และ ข ไข่','I see ko kai and kho khai.'],['kruu hai chan ork-siang cha-cha','ครูให้ฉันออกเสียงช้า ๆ','The teacher asks me to pronounce them slowly.'],['chan fang laeo phuut taam','ฉันฟังแล้วพูดตาม','I listen and repeat.'],['chan dii-jai thii aan dai maak-khuen','ฉันดีใจที่อ่านได้มากขึ้น','I am happy that I can read more now.']]},
2:{title:'The Long and Short Sounds',lines:[['mii kham waa a lae aa','มีคำว่า อะ และ อา','There are the sounds a and aa.'],['chan fang khwaam taek-taang','ฉันฟังความแตกต่าง','I listen to the difference.'],['kruu hai chan phuut siang saai lae siang yaao','ครูให้ฉันพูดเสียงสั้นและเสียงยาว','The teacher asks me to say short and long sounds.'],['rao rian rueng wannayuk duai','เราเรียนเรื่องวรรณยุกต์ด้วย','We also learn about tones.'],['chan fang laeo phuut ik khrang','ฉันฟังแล้วพูดอีกครั้ง','I listen and repeat again.']]},
3:{title:'A Morning at the Market',lines:[['wan-nii chan pai talat tae-chao','วันนี้ฉันไปตลาดแต่เช้า','Today I go to the market early.'],['chan yaak sue naam lae khao','ฉันอยากซื้อน้ำและข้าว','I want to buy water and rice.'],['chan thaam raa-khaa jaak mae-khaa','ฉันถามราคาจากแม่ค้า','I ask the vendor for the price.'],['mae-khaa yim lae bok waa mai-phaeng','แม่ค้ายิ้มและบอกว่าไม่แพง','The vendor smiles and says it is not expensive.'],['chan khop-khun lae klap baan','ฉันขอบคุณและกลับบ้าน','I say thank you and go home.']]},
4:{title:'Meeting a New Friend',lines:[['wan-nii chan phop phuean mai','วันนี้ฉันพบเพื่อนใหม่','Today I meet a new friend.'],['chan thaam waa khun chue a-rai','ฉันถามว่าคุณชื่ออะไร','I ask what their name is.'],['khao bok waa chue alex','เขาบอกว่าชื่ออเล็กซ์','They say their name is Alex.'],['chan bok waa chan chue anna','ฉันบอกว่าฉันชื่อแอนนา','I say my name is Anna.'],['rao yim lae bok yin-dii thii dai ruu-jak','เรายิ้มและบอกยินดีที่ได้รู้จัก','We smile and say nice to meet you.']]},
5:{title:'A Day at School',lines:[['ton-chao chan pai rong-rian','ตอนเช้าฉันไปโรงเรียน','In the morning I go to school.'],['chan phop khruu nai hong-rian','ฉันพบครูในห้องเรียน','I meet the teacher in the classroom.'],['wan-nii rao rian phaa-saa thai','วันนี้เราเรียนภาษาไทย','Today we study Thai.'],['chan mii kham-thaam lae yok mue thaam','ฉันมีคำถามและยกมือถาม','I have a question and raise my hand.'],['khruu chuai lae chan khao-jai maak-khuen','ครูช่วยและฉันเข้าใจมากขึ้น','The teacher helps and I understand more.']]},
6:{title:'Lunch at a Thai Restaurant',lines:[['ton-thiang chan pai raan-ahan kap phuean','ตอนเที่ยงฉันไปร้านอาหารกับเพื่อน','At noon I go to a restaurant with a friend.'],['phuak-rao kho menu','พวกเราขอเมนู','We ask for the menu.'],['chan sang khao-phat mai-phet','ฉันสั่งข้าวผัดไม่เผ็ด','I order fried rice, not spicy.'],['phuean kho naam-plao nueng khuat','เพื่อนขอน้ำเปล่าหนึ่งขวด','My friend asks for a bottle of water.'],['ahan a-roi maak lae rao khit-ngoen','อาหารอร่อยมากและเราคิดเงิน','The food is delicious and we ask for the bill.']]},
7:{title:'Finding the Hotel',lines:[['chan dern-thaang maa thueng krung-thep','ฉันเดินทางมาถึงกรุงเทพ','I travel and arrive in Bangkok.'],['chan tong-kaan pai rong-raem','ฉันต้องการไปโรงแรม','I need to go to the hotel.'],['chan thaam thaang pai khon-khap rot','ฉันถามทางไปคนขับรถ','I ask the driver for directions.'],['khao bok waa trong-pai laeo liaw-khwaa','เขาบอกว่าตรงไปแล้วเลี้ยวขวา','He says go straight and then turn right.'],['chan khop-khun lae thueng rong-raem','ฉันขอบคุณและถึงโรงแรม','I thank him and arrive at the hotel.']]},
8:{title:'Taking Care of Health',lines:[['ton-chao chan ork-kam-lang-gaai','ตอนเช้าฉันออกกำลังกาย','In the morning I exercise.'],['wan-nii chan ruu-seuk nueai nit-noi','วันนี้ฉันรู้สึกเหนื่อยนิดหน่อย','Today I feel a little tired.'],['chan duem naam lae phak-phon','ฉันดื่มน้ำและพักผ่อน','I drink water and rest.'],['phuean thaam waa sabai dii mai','เพื่อนถามว่าสบายดีไหม','A friend asks if I am okay.'],['chan bok waa dii-khuen laeo khop-khun','ฉันบอกว่าดีขึ้นแล้ว ขอบคุณ','I say I feel better now, thank you.']]},
9:{title:'A Busy Workday',lines:[['wan-nii chan pai tham-ngaan tae-chao','วันนี้ฉันไปทำงานแต่เช้า','Today I go to work early.'],['rao mii pra-chum ton kao mong','เรามีประชุมตอนเก้าโมง','We have a meeting at nine.'],['chan song email hai phuean-ruam-ngaan','ฉันส่งอีเมลให้เพื่อนร่วมงาน','I send an email to a colleague.'],['ton-bai chan tham-ngaan set','ตอนบ่ายฉันทำงานเสร็จ','In the afternoon I finish my work.'],['phom klap baan lae phak-phon','ผมกลับบ้านและพักผ่อน','I go home and rest.']]},
10:{title:'Understanding a Public Sign',lines:[['chan pai thii sathaa-nii','ฉันไปที่สถานี','I go to the station.'],['chan hen paai thaang-ok','ฉันเห็นป้ายทางออก','I see an exit sign.'],['mii kham waa haam suup-bu-rii','มีคำว่าห้ามสูบบุหรี่','It says no smoking.'],['chan aan paai lae khao-jai','ฉันอ่านป้ายและเข้าใจ','I read the sign and understand.'],['chan dern pai thaang-ok yaang thuuk-tong','ฉันเดินไปทางออกอย่างถูกต้อง','I walk to the correct exit.']]}
}

const wordBuildingExamples = [
  ['น + า','นา','naa','rice field'],['น + า + น','นาน','naan','long time'],['ม + า','มา','maa','come'],['ต + า','ตา','taa','eye / grandfather'],['ก + า','กา','gaa','crow / kettle (context)'],['ป + า','ปา','paa','throw'],['ย + า','ยา','yaa','medicine'],['ท + า','ทา','thaa','apply / spread'],['ข + า','ขา','khaa','leg'],['พ + า','พา','phaa','take / lead'],['ก + ิ + น','กิน','gin','eat'],['ด + ู','ดู','duu','look / watch'],['ม + ี','มี','mii','have'],['ไ + ป','ไป','pai','go'],['ใ + ช่','ใช่','chai','yes / correct'],['บ + ้ + า + น','บ้าน','baan','house'],['ค + น','คน','khon','person'],['ร + ั + ก','รัก','rak','love'],['ส + ุ + ก','สุก','suk','ripe / cooked'],['เ + ด + ็ + ก','เด็ก','dek','child']
]

const lessonRomanizations = {1:'phayanchana thai',2:'sara lae wannayuk',3:'kham-sap nai chiiwit bprà-jam-wan',4:'bot-son-tha-naa bueng-dton',5:'rong-rian lae gaan-seuk-saa',6:'raan-ahan lae ahaan',7:'rong-raem lae gaan-dern-thaang',8:'suk-kha-phap lae gaan-ork-kam-lang-gaai',9:'gaan-tham-ngaan lae gaan-sue-saan',10:'phaa-saa thai nai chiiwit jing'}
const libraryTopicReadings = {consonants:'phayanchana thai',vowels:'sara thai',tones:'wannayuk',finals:'maattraa dtua-sà-gòt',clusters:'kham-khuap-glam',leading:'akson nam',wordbuilding:'gaan pha-som kham',grammar:'wai-ya-gon',polite:'kham-long-thaai su-phap',questions:'pra-yok kham-thaam lae pa-ti-set',classifiers:'lak-sa-na-naam',wordtypes:'cha-nit khong kham'}

const libraryTopics = [
  ['consonants','ก','Consonants','พยัญชนะไทย'],['vowels','า','Vowels','สระไทย'],['tones','่','Tones','วรรณยุกต์'],['finals','กน','Final consonants','มาตราตัวสะกด'],['clusters','กล','Consonant clusters','อักษรควบกล้ำ'],['leading','ห น','Leading consonants','อักษรนำ'],['wordbuilding','น+า','Word building','การผสมคำ'],['grammar','ไวยากรณ์','Grammar','ไวยากรณ์พื้นฐาน'],['polite','ครับ','Polite particles','คำลงท้ายสุภาพ'],['questions','?','Questions & negation','ประโยคคำถามและปฏิเสธ'],['classifiers','ลักษณนาม','Classifiers','ลักษณนาม'],['wordtypes','ชนิดคำ','Word types','ชนิดของคำ']
]

const consonants = [
  ['ก','ko kai','ไก่','middle','k','chicken'],['ข','kho khai','ไข่','high','kh','egg'],['ฃ','kho khuat','ขวด','high','kh','bottle (obsolete)'],
  ['ค','kho khwai','ควาย','low','kh','buffalo'],['ฅ','kho khon','คน','low','kh','person (obsolete)'],['ฆ','kho ra-khang','ระฆัง','low','kh','bell'],
  ['ง','ngo ngu','งู','low','ng','snake'],['จ','cho chan','จาน','middle','j','plate'],['ฉ','cho ching','ฉิ่ง','high','ch','cymbals'],
  ['ช','cho chang','ช้าง','low','ch','elephant'],['ซ','so so','โซ่','low','s','chain'],['ฌ','cho choe','เฌอ','low','ch','tree'],
  ['ญ','yo ying','หญิง','low','y','woman'],['ฎ','do cha-da','ชฎา','middle','d','headdress'],['ฏ','to pa-tak','ปฏัก','middle','t','goad'],
  ['ฐ','tho than','ฐาน','high','th','base'],['ฑ','tho montho','มณโฑ','low','th','Montho'],['ฒ','tho phu-thao','ผู้เฒ่า','low','th','elder'],
  ['ณ','no nen','เณร','low','n','novice monk'],['ด','do dek','เด็ก','middle','d','child'],['ต','to tao','เต่า','middle','t','turtle'],
  ['ถ','tho thung','ถุง','high','th','bag'],['ท','tho thahan','ทหาร','low','th','soldier'],['ธ','tho thong','ธง','low','th','flag'],
  ['น','no nu','หนู','low','n','mouse'],['บ','bo baimai','ใบไม้','middle','b','leaf'],['ป','po pla','ปลา','middle','p','fish'],
  ['ผ','pho phueng','ผึ้ง','high','ph','bee'],['ฝ','fo fa','ฝา','high','f','lid'],['พ','pho phan','พาน','low','ph','tray'],
  ['ฟ','fo fan','ฟัน','low','f','tooth'],['ภ','pho samphao','สำเภา','low','ph','junk boat'],['ม','mo ma','ม้า','low','m','horse'],
  ['ย','yo yak','ยักษ์','low','y','giant'],['ร','ro ruea','เรือ','low','r','boat'],['ล','lo ling','ลิง','low','l','monkey'],
  ['ว','wo waen','แหวน','low','w','ring'],['ศ','so sala','ศาลา','high','s','pavilion'],['ษ','so ruesi','ฤๅษี','high','s','hermit'],
  ['ส','so suea','เสือ','high','s','tiger'],['ห','ho hip','หีบ','high','h','chest'],['ฬ','lo chula','จุฬา','low','l','traditional kite'],
  ['อ','o ang','อ่าง','middle','silent','basin'],['ฮ','ho nok-huk','นกฮูก','low','h','owl']
]

const cultureExpressions = [
  ['ไหว้','wai','to wai / pay respect'],
  ['ขอบคุณ','khop khun','thank you'],
  ['ขอโทษ','kho thot','sorry / excuse me'],
  ['ไม่เป็นไร','mai pen rai','no problem']
]

const activities = [
  ['🃏','Flashcards','Review words and meanings.'],
  ['🔗','Matching','Match Thai words with their English meanings.'],
  ['✍️','Writing','Practise typing Thai words.'],
  ['🎧','Dictation','Listen and type what you hear.'],
  ['🗣️','Speaking','Listen, repeat and practise aloud.'],
  ['🧩','Sentence Builder','Build a sentence from useful words.'],
  ['⏱️','Quick Quiz','Test your knowledge with a short quiz.'],
  ['📖','Reading','Read example sentences and dialogues.']
]

function App() {
  const [page, setPage] = useState('home')
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('thai-world-theme')
    return savedTheme === 'light' ? 'light' : 'dark'
  })
  const [selectedLesson, setSelectedLesson] = useState(1)
  const [selectedLibrary, setSelectedLibrary] = useState('consonants')
  const [practiceMode, setPracticeMode] = useState('lesson')
  const [activity, setActivity] = useState(null)
  const [voiceGender, setVoiceGender] = useState(() => localStorage.getItem('thai-world-voice') === 'male' ? 'male' : 'female')
  const [speechRate, setSpeechRate] = useState(0.85)
  const [voiceMessage, setVoiceMessage] = useState('')
  const audioRef = useRef(null)
  const playbackTokenRef = useRef(0)
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizAnswer, setQuizAnswer] = useState('')
  const [quizScore, setQuizScore] = useState(0)
  const [quizDone, setQuizDone] = useState(false)

  useEffect(() => localStorage.setItem('thai-world-theme', theme), [theme])
  useEffect(() => localStorage.setItem('thai-world-voice', voiceGender), [voiceGender])
  useEffect(() => () => {
    playbackTokenRef.current += 1
    audioRef.current?.pause()
    audioRef.current = null
  }, [])

  const currentLesson = lessons.find(x => x.id === selectedLesson) || lessons[0]
  const quizWords = useMemo(() => currentLesson.vocabulary.slice(0, 5), [currentLesson])
  const goLesson = id => { setSelectedLesson(id); setPage('lesson') }
  const openPractice = (mode = 'lesson') => { setPracticeMode(mode); setActivity(null); resetQuiz(); setPage('practice') }
  function resetQuiz() { setQuizIndex(0); setQuizAnswer(''); setQuizScore(0); setQuizDone(false) }

  // Keep this identical to generate_audio.py so the browser hashes the exact
  // same phrase that the audio generator used (NFC + collapsed spaces + trim).
  function cleanAudioPhrase(value) {
    return String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim()
      .replace(/^[ \t\r\n,.;:!?·•\-–—]+|[ \t\r\n,.;:!?·•\-–—]+$/g, '')
  }

  function chooseThaiVariant(value) {
    const raw = cleanAudioPhrase(value)
    const parts = raw.split(/\s+\/\s+/).map(cleanAudioPhrase).filter(Boolean)
    if (parts.length !== 2) return raw

    const [maleVersion, femaleVersion] = parts
    const femaleStartsWithParticle = /^(ค่ะ|คะ)(?:\s|$)/.test(femaleVersion)
    if (femaleStartsWithParticle && /ครับ$/.test(maleVersion)) {
      const base = maleVersion.replace(/ครับ$/, '')
      return cleanAudioPhrase(voiceGender === 'female' ? `${base}${femaleVersion}` : maleVersion)
    }
    if (/^(ค่ะ|คะ|ครับ)$/.test(femaleVersion) && /ครับ$/.test(maleVersion)) {
      const base = maleVersion.replace(/ครับ$/, '')
      return cleanAudioPhrase(voiceGender === 'female' ? `${base}${femaleVersion}` : maleVersion)
    }
    return cleanAudioPhrase(voiceGender === 'female' ? femaleVersion : maleVersion)
  }

  function changeVoiceGender(nextGender) {
    if (nextGender === voiceGender) return
    playbackTokenRef.current += 1
    audioRef.current?.pause()
    audioRef.current = null
    setVoiceGender(nextGender)
    setVoiceMessage('')
  }

  async function playThaiPhrase(phrase, playbackToken) {
    const normalizedPhrase = cleanAudioPhrase(phrase)
    const bytes = new TextEncoder().encode(normalizedPhrase)
    const digest = await window.crypto.subtle.digest('SHA-256', bytes)
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')

    if (playbackToken !== playbackTokenRef.current) return

    const audio = new Audio(`${import.meta.env.BASE_URL}audio/${hash}-${voiceGender}.wav`)
    audio.preload = 'auto'
    audio.playbackRate = Number(speechRate)
    audioRef.current = audio

    await new Promise((resolve, reject) => {
      const finish = () => {
        if (audioRef.current === audio) audioRef.current = null
        resolve()
      }
      audio.addEventListener('ended', finish, { once: true })
      // A speaker change or a new phrase pauses the previous audio. Resolve
      // that old queue instead of leaving a promise waiting forever.
      audio.addEventListener('pause', finish, { once: true })
      audio.addEventListener('error', () => {
        if (audioRef.current === audio) audioRef.current = null
        reject(new Error(`ยังไม่มีไฟล์เสียงสำหรับ: ${normalizedPhrase}`))
      }, { once: true })
      audio.play().catch(error => {
        if (audioRef.current === audio) audioRef.current = null
        reject(error)
      })
    })
  }

  async function speakThai(text) {
    const rawPhrases = Array.isArray(text) ? text : [text]
    const phrases = rawPhrases.map(chooseThaiVariant).filter(Boolean)
    if (!phrases.length) return

    const playbackToken = ++playbackTokenRef.current
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }

    try {
      if (!window.crypto?.subtle) throw new Error('ระบบค้นหาไฟล์เสียงต้องใช้ HTTPS หรือ localhost')
      setVoiceMessage(`กำลังเตรียมเสียง${voiceGender === 'female' ? 'ผู้หญิง' : 'ผู้ชาย'}...`)
      for (const phrase of phrases) {
        if (playbackToken !== playbackTokenRef.current) return
        await playThaiPhrase(phrase, playbackToken)
      }
      if (playbackToken === playbackTokenRef.current) setVoiceMessage('เล่นเสียงจบแล้ว ลองพูดตามได้เลย!')
    } catch (error) {
      if (playbackToken !== playbackTokenRef.current) return
      const message = error?.message || 'ไม่สามารถเล่นไฟล์เสียงนี้ได้'
      setVoiceMessage(`${message} · ตรวจสอบว่าได้สร้างไฟล์ใน public/audio และ deploy แล้ว`)
    }
  }

  return <div className="app" data-theme={theme}>
    <nav className="navbar">
      <button className="brand" onClick={() => setPage('home')}><span className="brand-icon">🪐</span><span><strong>THAI WORLD</strong><small>LANGUAGE LEARNING</small></span></button>
      <div className="nav-links">
        {[['home','Home'],['lessons','Lessons'],['library','Thai Library'],['sentences','100 Sentences'],['practice','Practice'],['culture','Thai Culture'],['game','Game World']].map(([id,label]) => <button key={id} className={page===id?'active':''} onClick={() => {setPage(id);setActivity(null)}}>{label}</button>)}
      </div>
      <div className="nav-actions">
        <select className="theme-select" value={theme} onChange={e=>setTheme(e.target.value)} aria-label="Choose theme">
          <option value="light">☀️ Light</option><option value="dark">🌙 Dark</option>
        </select>
      </div>
    </nav>

    <main>
      {page==='home' && <>
        <section className="hero-section">
          <div className="hero-content">
            <span className="eyebrow">🌏 YOUR JOURNEY TO THAI BEGINS HERE</span>
            <h1>Discover the <span>Thai Language.</span><br/>Explore a New World.</h1>
            <p className="hero-description">Learn Thai naturally through complete lessons, real-life conversations, pronunciation practice and Thai culture.</p>
            <div className="hero-actions"><button className="primary-btn" onClick={()=>setPage('lessons')}>Start Learning →</button><button className="secondary-btn" onClick={()=>setPage('game')}>🎮 Explore Game World</button></div>
            <div className="hero-stats"><div><strong>10</strong><span>Complete Lessons</span></div><div><strong>100+</strong><span>Useful Words</span></div><div><strong>8</strong><span>Practice Types</span></div></div>
          </div>
          <div className="hero-visual"><div className="visual-card"><div className="thai-symbol">ก</div><button className="pronunciation-button" onClick={()=>speakThai('สวัสดีครับ สวัสดีค่ะ')}>🔊 Listen</button><p className="romanization">Sawatdi</p><h2>สวัสดี</h2><span>Hello / Welcome</span><div className="visual-decoration">✦</div></div><div className="floating-note note-one">📚 Learn</div><div className="floating-note note-two">🎮 Play</div><div className="floating-note note-three">💬 Speak</div></div>
        </section>
        <section className="welcome-section"><span className="section-label">LEARN • PRACTICE • EXPERIENCE</span><h2>A complete Thai learning journey.</h2><p>Start with the alphabet and build your way to confident everyday conversations.</p><div className="feature-grid">
          <article className="feature-card"><div className="feature-icon">📖</div><h3>10 Structured Lessons</h3><p>From Thai letters to real-life communication.</p></article>
          <article className="feature-card"><div className="feature-icon">🔤</div><h3>Thai Language Library</h3><p>Explore consonants, vowels and learning references.</p></article>
          <article className="feature-card"><div className="feature-icon">🎯</div><h3>Eight Practice Types</h3><p>Review with listening, writing and quizzes.</p></article>
          <article className="feature-card"><div className="feature-icon">🌏</div><h3>Thai Culture</h3><p>Discover traditions, etiquette and daily life.</p></article>
        </div></section>
        <section className="lessons-section"><span className="section-label">YOUR LEARNING PATH</span><h2>Explore all ten lessons</h2><p>Choose any lesson to begin or continue learning.</p><div className="lesson-grid">{lessons.map(l=><LessonCard key={l.id} lesson={l} onClick={()=>goLesson(l.id)}/>)}</div></section>
      </>}

      {page==='lessons' && <PageSection label="YOUR LEARNING PATH" title="Thai Lessons" subtitle="All ten lessons are included. Choose a topic to begin."><div className="lesson-grid">{lessons.map(l=><LessonCard key={l.id} lesson={l} onClick={()=>goLesson(l.id)}/>)}</div></PageSection>}

      {page==='lesson' && <PageSection label={`LESSON ${String(currentLesson.id).padStart(2,'0')} OF 10`} title={currentLesson.title} subtitle={`${lessonRomanizations[selectedLesson]} · ${currentLesson.thai}`}>
        <div className="detail-panel lesson-detail">
          <div className="lesson-intro"><span className="section-label">YOUR LEARNING GOALS</span><p>{currentLesson.description}</p><ul>{currentLesson.goals.map(g=><li key={g}>{g}</li>)}</ul></div>
          <section className="content-section"><h2>🔊 Voice & pronunciation</h2><VoicePanel gender={voiceGender} setGender={changeVoiceGender} rate={speechRate} setRate={setSpeechRate} speak={speakThai}/><p className="voice-status" role="status">{voiceMessage}</p></section>
          <section className="content-section"><h2>📚 Vocabulary</h2><p className="section-help">Listen first, then read the Romanisation, Thai spelling and English meaning.</p><div className="vocabulary-grid">{currentLesson.vocabulary.map((v,i)=><article className="vocabulary-card" key={`${v[0]}-${i}`}><button className="audio-word" onClick={()=>speakThai(v[0])} aria-label={`Listen to ${v[0]}`}>🔊</button><p className="romanization">{v[1]}</p><h3>{v[0]}</h3><p>{v[2]}</p></article>)}</div></section>
          <section className="content-section"><h2>🧠 Grammar & useful notes</h2><div className="grammar-list">{[...currentLesson.grammar,...grammarGuides[selectedLesson]].map(([t,d])=><article key={t}><h3>{t}</h3><p>{d}</p></article>)}</div><p className="section-help">Grammar in context: 20 examples per lesson. The first 10 practise today's topic; the next 10 revisit material from earlier lessons.</p><div className="sentence-example-list">{[...(coreExamples[selectedLesson]||'').trim().split('\n').map(x=>x.split('|')), ...getReviewExamples(selectedLesson)].map(([read,thai,en],i)=><article className="sentence-example" key={`${i}-${thai}`}><span className="example-number">{String(i+1).padStart(2,'0')}</span><div><p className="romanization">{read}</p><h3>{thai}</h3><p>{en}</p></div><button className="audio-word" onClick={()=>speakThai(thai)} aria-label="Listen to sentence">🔊</button></article>)}</div></section>
          <section className="content-section"><h2>💬 Conversation practice</h2><div className="dialogue-list">{currentLesson.dialogue.map(([speaker,thai,en],i)=><article key={i}><strong>{speaker}</strong><div><button className="dialogue-audio" onClick={()=>speakThai(thai)}>🔊</button><div><p className="romanization">{dialogueReadings[thai] || 'Listen and repeat'}</p><h3>{thai}</h3><p>{en}</p></div></div></article>)}</div></section>
          <section className="content-section story-section"><h2>📖 Story reading · {storyTexts[selectedLesson].title}</h2><p className="section-help">Read the Romanisation first, then the Thai sentence, and finally check the English meaning.</p>{storyTexts[selectedLesson].lines.map(([read,thai,en],i)=><article className="story-line" key={i}><span className="example-number">{i+1}</span><div><p className="romanization">{read}</p><h3>{thai}</h3><p>{en}</p></div><button className="audio-word" onClick={()=>speakThai(thai)}>🔊</button></article>)}<button className="pronunciation-button" onClick={()=>speakThai(storyTexts[selectedLesson].lines.map(x=>x[1]))}>🔊 Listen to the whole story</button></section>
          <aside className="lesson-note"><h3>💡 Learning tip</h3><p>{currentLesson.tip}</p></aside>
          <div className="detail-actions"><button className="primary-btn" onClick={()=>{setPracticeMode('lesson');setPage('practice');setActivity(null);resetQuiz()}}>Practice this lesson →</button><button className="secondary-btn" onClick={()=>setPage('lessons')}>All lessons</button></div>
        </div>
        <div className="lesson-navigation">{lessons.map(l=><button key={l.id} className={l.id===selectedLesson?'selected':''} onClick={()=>goLesson(l.id)}>{String(l.id).padStart(2,'0')} · {l.title}</button>)}</div>
      </PageSection>}

      {page==='library' && <PageSection label="THAI LANGUAGE LIBRARY" title="Explore the Thai Language" subtitle="Choose a reference topic and explore the essentials.">
        <div className="library-grid">{libraryTopics.map(([id,icon,title,thai])=><button className={`library-card ${selectedLibrary===id?'selected':''}`} key={id} onClick={()=>setSelectedLibrary(id)}><strong className="library-symbol">{icon}</strong><h3>{title}</h3><p className="romanization">{libraryTopicReadings[id]}</p><p>{thai}</p></button>)}</div>
        <LibraryDetail topic={selectedLibrary} speak={speakThai}/>
      </PageSection>}

      {page==='sentences' && <PageSection label="SPEAKING LIBRARY" title="100 Essential Thai Sentences" subtitle="Read the Romanisation first, then Thai, then English. Listen and repeat each sentence.">
        <div className="sentence-bank-intro"><strong>100 useful sentences · 10 categories · 10 sentences each</strong><p>These sentences recycle vocabulary and grammar from the ten lessons.</p></div>
        {lessons.map((lesson)=>{const rows=(coreExamples[lesson.id]||'').trim().split('\n').map(x=>x.split('|'));return <section className="content-section" key={lesson.id}><h2>{String(lesson.id).padStart(2,'0')} · {lesson.title}</h2><div className="sentence-example-list">{rows.map(([read,thai,en],i)=><article className="sentence-example" key={i}><span className="example-number">{(lesson.id-1)*10+i+1}</span><div><p className="romanization">{read}</p><h3>{thai}</h3><p>{en}</p></div><button className="audio-word" onClick={()=>speakThai(thai)}>🔊</button></article>)}</div></section>})}
      </PageSection>}

      {page==='practice' && <PageSection label="PRACTICE CENTER" title="Build your Thai skills" subtitle="Practise one lesson or review vocabulary from all lessons.">
        <div className="practice-tabs"><button className={practiceMode==='lesson'?'selected':''} onClick={()=>{setPracticeMode('lesson');setActivity(null);resetQuiz()}}>📘 Lesson Practice</button><button className={practiceMode==='mixed'?'selected':''} onClick={()=>{setPracticeMode('mixed');setActivity(null);resetQuiz()}}>🧠 Mixed Practice</button></div>
        {practiceMode==='lesson' && <div className="practice-lesson-picker"><label htmlFor="practice-lesson">Choose a lesson:</label><select id="practice-lesson" value={selectedLesson} onChange={e=>{setSelectedLesson(Number(e.target.value));setActivity(null);resetQuiz()}}>{lessons.map(l=><option key={l.id} value={l.id}>Lesson {l.id}: {l.title}</option>)}</select><p>Practice content from Lesson {selectedLesson}: {currentLesson.title}.</p></div>}
        {practiceMode==='mixed' && <div className="practice-lesson-picker"><h3>Mixed Practice</h3><p>Review words from all ten lessons.</p></div>}
        <div className="practice-grid">{activities.map(([icon,title,desc])=><button className="practice-card" key={title} onClick={()=>{setActivity(title);resetQuiz()}}><span>{icon}</span><h3>{title}</h3><p>{desc}</p><strong>Start activity →</strong></button>)}</div>
        {activity && <PracticeActivity title={activity} words={practiceMode==='mixed'?lessons.flatMap(l=>l.vocabulary).slice(0,30):currentLesson.vocabulary} sentences={practiceMode==='mixed'?Object.values(coreExamples).flatMap(rows=>rows.trim().split('\n').map(line=>line.split('|'))):(coreExamples[selectedLesson]||'').trim().split('\n').map(line=>line.split('|'))} speak={speakThai} quizIndex={quizIndex} setQuizIndex={setQuizIndex} quizAnswer={quizAnswer} setQuizAnswer={setQuizAnswer} quizScore={quizScore} setQuizScore={setQuizScore} quizDone={quizDone} setQuizDone={setQuizDone} resetQuiz={resetQuiz}/>}
      </PageSection>}

      {page==='culture' && <PageSection label="DISCOVER THAILAND" title="Thai Culture & Traditions" subtitle="Learn the language through Thai culture and everyday life.">
        <div className="culture-grid">{[['💦','Songkran','สงกรานต์','Thai New Year, water traditions and greetings.'],['🪷','Loy Krathong','ลอยกระทง','A festival of lights, water and traditions.'],['🙏','The Wai','การไหว้','A respectful Thai greeting gesture.'],['🕯️','Buddhist Holidays','วันสำคัญทางพุทธศาสนา','Important days and related vocabulary.'],['👨‍👩‍👧','Family & Daily Life','ครอบครัวและชีวิตประจำวัน','Family, social life and common customs.'],['🇹🇭','Thai Etiquette','มารยาทไทย','Polite language and social manners.']].map(([icon,title,thai,desc])=><CultureCard key={title} icon={icon} title={title} thai={thai} description={desc}/>)}</div>
        <div className="detail-panel"><h2>Useful cultural expressions</h2><div className="vocabulary-grid">{cultureExpressions.map(v=><article className="vocabulary-card" key={v[0]}><button className="audio-word" onClick={()=>speakThai(v[0])}>🔊</button><p className="romanization">{v[1]}</p><h3>{v[0]}</h3><p>{v[2]}</p></article>)}</div></div>
      </PageSection>}

      {page==='game' && <PageSection
  label="LEARN IT. LIVE IT. PLAY IT."
  title="Thai Game World"
  subtitle="Learn Thai through adventures, conversations and missions.">

  <div className="detail-panel game-coming">
    <div className="detail-icon">🎮</div>
    <h2>Thai World Adventures</h2>
    <p>Enter the world and practise Thai through interactive adventures!</p>

    <a
      href="https://thai-world-adventures.vercel.app/"
      target="_blank"
      rel="noopener noreferrer"
      className="pronunciation-button"
      style={{display:'inline-block',textDecoration:'none',textAlign:'center'}}
    >
      🎮 Enter Game World →
    </a>
  </div>

</PageSection>}
    </main>

    <footer><div className="brand footer-brand"><span className="brand-icon">🪐</span><span><strong>THAI WORLD</strong><small>LANGUAGE LEARNING</small></span></div><p>Learn Thai. Discover Thailand. Connect with the world.</p><span>© 2026 Thai Language Learning World</span></footer>
  </div>
}

function VoicePanel({gender,setGender,rate,setRate,speak}) {
  return <div className="voice-panel"><label>Speaker</label><div className="voice-options"><button className={gender==='female'?'selected':''} onClick={()=>setGender('female')}>👩 Female voice</button><button className={gender==='male'?'selected':''} onClick={()=>setGender('male')}>👨 Male voice</button></div><label htmlFor="speech-rate">Speaking speed: {rate===0.7?'Slow':rate===0.85?'Normal':'Fast'}</label><input id="speech-rate" type="range" min="0.7" max="1.0" step="0.15" value={rate} onChange={e=>setRate(Number(e.target.value))}/><button className="pronunciation-button" onClick={()=>speak('สวัสดีครับ / ค่ะ')}>🔊 Test voice</button><small>These are pre-generated Thai recordings. Choose a female or male speaker, then listen and repeat. Thai voices do not need to be installed on your computer.</small></div>
}

function PracticeActivity({title,words,sentences,speak,quizIndex,setQuizIndex,quizAnswer,setQuizAnswer,quizScore,setQuizScore,quizDone,setQuizDone,resetQuiz}) {
  const [cardIndex,setCardIndex]=useState(0)
  const [showMeaning,setShowMeaning]=useState(false)
  const [typed,setTyped]=useState('')
  const [feedback,setFeedback]=useState('')
  const [matchIndex,setMatchIndex]=useState(0)
  const word=words[cardIndex%words.length]
  const sentence=sentences[cardIndex%sentences.length]
  const question=words[quizIndex%Math.min(words.length,5)]
  const options=[question[2],...words.filter(w=>w!==question).slice(0,3).map(w=>w[2])].sort()
  if(title==='Flashcards') return <div className="detail-panel activity-panel"><h2>🃏 Flashcards</h2><p>{cardIndex+1} / {words.length}</p><button className="flashcard" onClick={()=>setShowMeaning(!showMeaning)}><span className="romanization">{showMeaning?word[1]:'Tap to reveal'}</span><strong>{showMeaning?word[0]:'❔'}</strong><span>{showMeaning?word[2]:'Listen, then reveal the answer'}</span></button><button className="pronunciation-button" onClick={()=>speak(word[0])}>🔊 Listen</button><div className="detail-actions"><button className="secondary-btn" onClick={()=>{setCardIndex((cardIndex+words.length-1)%words.length);setShowMeaning(false)}}>← Previous</button><button className="primary-btn" onClick={()=>{setCardIndex((cardIndex+1)%words.length);setShowMeaning(false)}}>Next →</button></div></div>
  if(title==='Quick Quiz') return <div className="detail-panel activity-panel"><h2>⏱️ Quick Quiz</h2>{quizDone?<><h3>Quiz complete!</h3><p>Your score: {quizScore} / 5</p><button className="primary-btn" onClick={resetQuiz}>Try again</button></>:<><p>Question {quizIndex+1} of 5</p><p className="romanization">{question[1]}</p><h3 className="quiz-question">{question[0]}</h3><p>What does this word mean?</p><div className="quiz-options">{options.map(o=><button className={quizAnswer===o?'selected':''} key={o} onClick={()=>setQuizAnswer(o)}>{o}</button>)}</div><button className="primary-btn" disabled={!quizAnswer} onClick={()=>{const next=quizScore+(quizAnswer===question[2]?1:0);setQuizScore(next);setQuizAnswer('');if(quizIndex===4)setQuizDone(true);else setQuizIndex(quizIndex+1)}}>Submit answer →</button></>}</div>
  if(title==='Dictation') return <div className="detail-panel activity-panel"><h2>🎧 Dictation</h2><p>Listen to the Thai word, then type what you hear.</p><button className="pronunciation-button" onClick={()=>speak(word[0])}>🔊 Play word</button><input className="answer-input" value={typed} onChange={e=>setTyped(e.target.value)} placeholder="Type the Thai word here"/><button className="primary-btn" onClick={()=>setFeedback(typed.trim()===word[0]?'Correct! เยี่ยมมาก':'Try again. Listen carefully.')}>Check answer</button><p role="status">{feedback}</p><button className="secondary-btn" onClick={()=>{setCardIndex((cardIndex+1)%words.length);setTyped('');setFeedback('')}}>Next word →</button></div>
  if(title==='Writing') return <div className="detail-panel activity-panel"><h2>✍️ Writing practice</h2><p>Copy the Thai word below into the writing field.</p><p className="romanization">{word[1]}</p><h3 className="quiz-question">{word[0]}</h3><input className="answer-input" value={typed} onChange={e=>setTyped(e.target.value)} placeholder="Write the word again"/><button className="primary-btn" onClick={()=>setFeedback(typed.trim()===word[0]?'Great writing!':'Not quite yet. Check each character.')}>Check writing</button><p role="status">{feedback}</p><button className="secondary-btn" onClick={()=>{setCardIndex((cardIndex+1)%words.length);setTyped('');setFeedback('')}}>Next word →</button></div>
  if(title==='Speaking') return <div className="detail-panel activity-panel"><h2>🗣️ Speaking practice</h2><p>Listen and repeat the Thai word aloud.</p><p className="romanization">{word[1]}</p><h3 className="quiz-question">{word[0]}</h3><button className="pronunciation-button" onClick={()=>speak(word[0])}>🔊 Listen and repeat</button><p>Tip: Try to copy the tone and vowel length. Microphone-based speech scoring can be added in a later stage.</p><button className="secondary-btn" onClick={()=>setCardIndex((cardIndex+1)%words.length)}>Next word →</button></div>
  if(title==='Matching') return <div className="detail-panel activity-panel"><h2>🔗 Matching</h2><p>Match the Thai word to its English meaning.</p><p className="romanization">{words[matchIndex%words.length][1]}</p><h3 className="quiz-question">{words[matchIndex%words.length][0]}</h3><div className="quiz-options">{[words[matchIndex%words.length][2],...words.filter((_,i)=>i!==matchIndex%words.length).slice(0,3).map(w=>w[2])].sort().map(o=><button key={o} onClick={()=>{setFeedback(o===words[matchIndex%words.length][2]?'Correct match!':'Try again.');if(o===words[matchIndex%words.length][2])setMatchIndex(matchIndex+1)}}>{o}</button>)}</div><p role="status">{feedback}</p></div>
  if(title==='Sentence Builder') return <div className="detail-panel activity-panel"><h2>🧩 Sentence Builder</h2><p>Study how the sentence is formed. Read the pronunciation first, then the Thai sentence and meaning.</p><p className="romanization">{sentence[0]}</p><h3 className="quiz-question">{sentence[1]}</h3><button className="pronunciation-button" onClick={()=>speak(sentence[1])}>🔊 Listen to sentence</button><p>{sentence[2]}</p><button className="secondary-btn" onClick={()=>setCardIndex((cardIndex+1)%sentences.length)}>Next sentence →</button></div>
  return <div className="detail-panel activity-panel"><h2>📖 Reading</h2><p className="romanization">{sentence[0]}</p><h3>{sentence[1]}</h3><p>{sentence[2]}</p><p>Read the Thai aloud, then listen to compare the pronunciation.</p><button className="pronunciation-button" onClick={()=>speak(sentence[1])}>🔊 Listen</button><button className="secondary-btn" onClick={()=>setCardIndex((cardIndex+1)%sentences.length)}>Next reading →</button></div>
}

function LibraryDetail({topic,speak}) {
  function referenceAudioText(item) {
    if (topic==='consonants') return item[0].trim().split(/\s+/).pop()
    if (topic==='wordbuilding') return item[0].split(' = ').pop()
    const label=String(item[0]||'')
    if (!/[A-Za-z]/.test(label)) return label
    const fromLabel=label.match(/[\u0E00-\u0E7F][\u0E00-\u0E7F\s/ฯๆ]*/)?.[0]?.trim()
    if (fromLabel) return fromLabel
    const fromDescription=String(item[2]||'').match(/[\u0E00-\u0E7F][\u0E00-\u0E7F\s/ฯๆ]*/)?.[0]?.trim()
    return fromDescription || label
  }
  const content={
    consonants:{title:'Thai consonants · พยัญชนะไทย',body:'There are 44 traditional consonant letters, grouped into middle, high and low classes. ฃ and ฅ are historical and no longer used in ordinary modern spelling. Some rare letters do not have ten common modern example words.',items:consonants.map(c=>[`${c[0]} ${c[2]}`,c[1],`${c[3]} class · ${c[5]}`])},
    vowels:{title:'Thai vowels · สระไทย',body:'Vowels can appear before, after, above, below or around a consonant. Learn the written form, sound and length together. These are common teaching patterns; exact sound depends on the syllable.',items:[['อะ','a','short a'],['อา','aa','long aa'],['อิ','i','short i'],['อี','ii','long ee'],['อึ','ue','short ue'],['อื','uee','long ue'],['อุ','u','short u'],['อู','uu','long oo'],['เอะ','e','short e'],['เอ','ee','long e'],['แอะ','ae','short ae'],['แอ','aae','long ae'],['โอะ','o','short o'],['โอ','oo','long o'],['เอาะ','aw','short aw'],['ออ','aaw','long aw'],['เออะ','oe','short oe'],['เออ','oee','long oe'],['เอียะ','ia','short ia'],['เอีย','iia','long ia'],['เอือะ','uea','short uea'],['เอือ','ueea','long uea'],['อัวะ','ua','short ua'],['อัว','uaa','long ua'],['ไอ','ai','ai sound'],['ใอ','ai','ai sound'],['เอา','ao','ao sound']]},
    tones:{title:'Thai tones · วรรณยุกต์',body:'Standard Thai has five tones: mid, low, falling, high and rising. Tone is determined by consonant class, live/dead syllable, vowel length and tone mark—not by the mark alone.',items:[['สามัญ','sa-man','mid tone · no tone mark'],['เอก','eek','low tone · ่'],['โท','thoh','falling tone · ้'],['ตรี','trii','high tone · ๊'],['จัตวา','jat-ta-waa','rising tone · ๋'],['มา','maa','mid tone example'],['หม่า','maa','low tone example (context/word dependent)'],['ม้า','maa','high/falling contrast example'],['หมา','maa','rising tone example'],['ข้าว','khaao','falling tone example'],['ข่าว','khaao','low tone example'],['เข้า','khao','falling tone example']]},
    finals:{title:'Final consonant groups · มาตราตัวสะกด',body:'Thai final consonants are grouped by their final sound. Eight commonly taught groups are shown below with example words. แม่ ก กา has no final consonant and is also an essential basic spelling pattern.',items:[['แม่ ก กา','mae koo gaa','no final consonant · maa (มา), dii (ดี), duu (ดู)'],['แม่กก','mae kok','final /k/ · nók (นก), lék (เลข), mêek (เมฆ), lûuk (ลูก), mâak (มาก), pàak (ปาก), lôok (โลก), sùk (สุข), rôok (โรค), plùak (ปลวก)'],['แม่กด','mae kot','final /t/ · mót (มด), rót (รถ), phûut (พูด), pìt (ปิด), bàat (บาท), gròot (โกรธ), aa-gàat (อากาศ), grà-dàat (กระดาษ), a-nú-yâat (อนุญาต), chii-wít (ชีวิต)'],['แม่กบ','mae kop','final /p/ · gòp (กบ), jàp (จับ), rûup (รูป), phâap (ภาพ), dtòp (ตอบ), chôop (ชอบ), lép (เล็บ), lâap (ลาภ), sòop (สอบ), ngîap (เงียบ)'],['แม่กน','mae kon','final /n/ · bâan (บ้าน), khon (คน), gin (กิน), rian (เรียน), fǒn (ฝน), tha-nǒn (ถนน), jaan (จาน), non (นอน), ngaan (งาน), àan (อ่าน)'],['แม่กง','mae kong','final /ng/ · ling (ลิง), wîng (วิ่ง), khǒng (ของ), thaang (ทาง), hông (ห้อง), phleeng (เพลง), sǎeng (แสง), jing (จริง), sǒong (สอง), gaang (กาง)'],['แม่กม','mae kom','final /m/ · lom (ลม), nom (นม), phǒm (ผม), yím (ยิ้ม), chaam (ชาม), sa-nǎam (สนาม), sôm (ส้ม), hǒom (หอม), dtem (เต็ม), ìm (อิ่ม)'],['แม่เกย','mae koei','final /y/ · laai (ลาย), khǎai (ขาย), loei (เลย), khoei (เคย), sǔai (สวย), chûai (ช่วย), glûai (กล้วย), phûu-chaai (ผู้ชาย), a-thí-baai (อธิบาย), sa-baai (สบาย)'],['แม่เกอว','mae koeo','final /w/ · daao (ดาว), khâao (ข้าว), maeo (แมว), reo (เร็ว), hǐu (หิว), níu (นิ้ว), khǐao (เขียว), gâeo (แก้ว), thǎeo (แถว), yaao (ยาว)']]},
    clusters:{title:'Consonant clusters · คำควบกล้ำ',body:'True clusters pronounce both consonant sounds in one onset. Some written ร clusters are simplified in everyday speech; teach standard reading and common spoken forms separately.',items:[['กร','gr','gràap (กราบ), grong (กรง), gròp (กรอบ), grong (กรอง), graam (กราม), grìng (กริ่ง), grìit (กรีด), gràap (กราฟ), gam (กรรม), gràawp (กรอบ)'],['กล','gl','glaang (กลาง), glaang-khuen (กลางคืน), glua (กลัว), glìn (กลิ่น), glàp (กลับ), glûai (กล้วย), glom (กลม), glawn (กลอน), glàawng (กล่อง), glâa (กล้า)'],['กว','gw','gwaang (กวาง), gwâang (กว้าง), gwàa (กว่า), gwàat (กวาด), gwàk (กวัก), gwâan (กว้าน), gwàt-gwàeng (กวัดแกว่ง), gwaang-pàa (กวางป่า), gwâang-khwǎang (กว้างขวาง), gwàk-mue (กวักมือ)'],['ขร/คร','khr','khruu (ครู), khrua (ครัว), khrueng (ครึ่ง), khráng (ครั้ง), khrai (ใคร), khroop-khrua (ครอบครัว), khrueang (เครื่อง), khree-dit (เครดิต), khroong-gaan (โครงการ), khrop (ครบ)'],['คล','khl','khlaawng (คลอง), khlaan (คลาน), khlaai (คล้าย), khluen (คลื่น), khlum (คลุม), khlông (คล่อง), khli-nik (คลินิก), khlip (คลิป), khluk (คลุก), khlaai (คลาย)'],['คว','khw','khwaam (ความ), khwaai (ควาย), khwan (ควัน), khwâa (คว้า), khuan (ควร), khûap-khum (ควบคุม), khwàk (ควัก), khwâang (คว้าง), khwâm (คว่ำ), khwâa-wái (คว้าไว้)'],['ปร','pr','prung (ปรุง), pràp (ปรับ), pràp-mue (ปรบมือ), prà-gòt (ปรากฏ), bprà-dtuu (ประตู), bprà-yòok (ประโยค), bprà-chum (ประชุม), bprà-yàt (ประหยัด), pròot (โปรด), bprùek-sǎa (ปรึกษา)'],['ปล','pl','bplaa (ปลา), bplaai (ปลาย), bplùuk (ปลูก), bplòi (ปล่อย), bplìan (เปลี่ยน), bplae (แปล), bplàawt-phai (ปลอดภัย), bplùk (ปลุก), bpliu (ปลิว), bplawm (ปลอม)'],['ตร','tr','dtrong (ตรง), dtrùat (ตรวจ), dtraa (ตรา), dta-làat (ตลาด), dtrueng (ตรึง), dtròk (ตรอก), dtrà-guun (ตระกูล), dtraap-dai (ตราบใด), dtràt (ตรัส), dtraa-bprà-tháp (ตราประทับ)'],['ผล/ฝร','phr/fl','phon (ผล), phon-lá-máai (ผลไม้), phlàk (ผลัก), phà-lìt (ผลิต), fà-ràng (ฝรั่ง), fà-ràng-sèt (ฝรั่งเศส), phon-ngaan (ผลงาน), phon-dii (ผลดี), phon-ruam (ผลรวม), phrâang (พราง)']]},
    leading:{title:'Leading consonants · อักษรนำ',body:'A leading consonant changes how the following consonant is read and can affect tone. Common patterns include ห นำ, อ นำ ย, and some two-consonant words.',items:[['ห นำ','ho nam','nǔu (หนู), mǎa (หมา), mǐi (หมี), yǐng (หญิง), nǎao (หนาว), nǐi (หนี), nǎng (หนัง), nùeng (หนึ่ง), lǎai (หลาย), lǎp (หลับ)'],['อ นำ ย','o nam yo','yàa (อย่า), yùu (อยู่), yàang (อย่าง), yàak (อยาก)'],['สองพยางค์','song phayaang','ta-làat (ตลาด), kha-nǒm (ขนม), cha-làat (ฉลาด), sa-nùk (สนุก), tha-nǒn (ถนน), kha-yaai (ขยาย), sa-baai (สบาย), ja-mùuk (จมูก), ta-lòk (ตลก), kha-mooi (ขโมย)'],['ห นำ + ง','ho nam ngo','ngǎai (หงาย), ngɔ̀ɔk (หงอก), ngùt-ngìt (หงุดหงิด), ngǒng (หงส์) · common pattern examples'],['ห นำ + ล','ho nam lo','lǎan (หลาน), lǎp (หลับ), lùt (หลุด), lɔ̀ɔ (หล่อ), lǎai (หลาย), lǔang (หลวง), lǎk (หลัก), lǎng (หลัง), lǔea (เหลือ), lǔeang (เหลือง)']]},
    wordbuilding:{title:'Thai word building · การผสมคำ',body:'Build from consonant + vowel to a syllable, then add a final consonant. Thai vowels may be written before, after, above or below the consonant. Read the completed syllable—not the letter names added together.',items:wordBuildingExamples.map(x=>[x[0]+' = '+x[1],x[2],x[3]])},
    grammar:{title:'Thai grammar foundations · ไวยากรณ์',body:'Thai commonly uses Subject + Verb + Object. Word order, particles, time words and context carry much of the meaning. Thai often omits pronouns when they are already clear.',items:[['S + V + O','chan kin khao','ฉันกินข้าว · I eat rice'],['Negation ไม่','mai + verb/adjective','ไม่กิน, ไม่ชอบ, ไม่เผ็ด'],['Yes/no ไหม','sentence + mai','คุณสบายดีไหม · Are you well?'],['Want อยาก','yaak + verb','ฉันอยากไป · I want to go'],['Can ได้','verb + dai','พูดได้ · can speak'],['Already แล้ว','verb + laeo','กินแล้ว · have eaten'],['Future จะ','ja + verb','พรุ่งนี้จะไป · will go tomorrow'],['Location ที่','thii + place','เรียนที่โรงเรียน · study at school'],['Existence มี','mii + noun','มีห้องว่าง · there is a vacant room'],['Request ขอ','kho + noun/verb','ขอน้ำหน่อย · water, please']]},
    polite:{title:'Polite particles · ครับ / ค่ะ / คะ',body:'ครับ is commonly used by male speakers in statements and questions. ค่ะ commonly ends statements by female speakers; คะ commonly appears in questions and polite address. These are social conventions, not rules about identity.',items:[['ครับ','khrap','common polite particle in statements and questions'],['ค่ะ','kha','common statement / response ending'],['คะ','kha','common question / address ending'],['สวัสดีครับ','sawatdi khrap','Hello (common male-speaker form)'],['สวัสดีค่ะ','sawatdi kha','Hello (common female-speaker form)'],['ขอบคุณค่ะ','khop-khun kha','Thank you (statement)'],['คุณชื่ออะไรคะ','khun chue a-rai kha','What is your name? (question)'],['ไปไหนครับ','pai nai khrap','Where are you going? (common male-speaker question)'],['ได้ค่ะ','dai kha','Certainly / Yes (statement)'],['ขอโทษครับ','kho-thot khrap','Excuse me / Sorry']]},
    questions:{title:'Questions & negation · คำถามและคำปฏิเสธ',body:'Use question words such as อะไร, ใคร, ที่ไหน, เมื่อไหร่, ทำไม and อย่างไร. ไหม often forms yes/no questions. ไม่ usually comes before the verb or adjective being negated.',items:[['อะไร','a-rai','what · khun gin a-rai (คุณกินอะไร)'],['ใคร','khrai','who · khrai maa (ใครมา)'],['ที่ไหน','thii-nai','where · pai thii-nai (ไปที่ไหน)'],['เมื่อไหร่','muea-rai','when · maa muea-rai (มาเมื่อไหร่)'],['ทำไม','tham-mai','why · tham-mai mai maa (ทำไมไม่มา)'],['อย่างไร / ยังไง','yaang-rai / yang-ngai','how · tham yaang-rai (ทำอย่างไร)'],['ไหม','mai','yes/no question marker · pai mai (ไปไหม)'],['ไม่','mai','not · mai pai (ไม่ไป)'],['หรือ','rue','or · chaa rue gaa-fae (ชาหรือกาแฟ)'],['กี่','kii','how many · kii khon (กี่คน)']]},
    classifiers:{title:'Classifiers · ลักษณนาม',body:'Thai commonly places a classifier after a number when counting a noun: noun + number + classifier. Classifiers depend on the noun category.',items:[['คน','khon','people · nak-rian saam khon (นักเรียนสามคน)'],['ตัว','tua','animals / clothing · maeo song tua (แมวสองตัว)'],['เล่ม','lem','books · nang-sue song lem (หนังสือสองเล่ม)'],['อัน','an','general objects · paak-gaa saam an (ปากกาสามอัน)'],['ใบ','bai','sheets / cups / some containers · dtǔa song bai (ตั๋วสองใบ)'],['คัน','khan','vehicles / umbrellas · rot nueng khan (รถหนึ่งคัน)'],['เครื่อง','kh rueang','machines · thoo-ra-sap song khrueang (โทรศัพท์สองเครื่อง)'],['จาน','jaan','plates of food · khao-phat song jaan (ข้าวผัดสองจาน)'],['ขวด','khuat','bottles · naam song khuat (น้ำสองขวด)'],['หลัง','lang','houses / buildings · baan song lang (บ้านสองหลัง)']]},
    wordtypes:{title:'Word types · ชนิดของคำ',body:'Recognise nouns, pronouns, verbs, adjectives, adverbs, prepositions, conjunctions and particles. A word’s role is understood from its position and context.',items:[['คำนาม','kham-naam','noun · baan (บ้าน), rong-rian (โรงเรียน), aa-haan (อาหาร)'],['คำสรรพนาม','kham-san-phan','pronoun · phom (ผม), chan (ฉัน), khun (คุณ), khao (เขา)'],['คำกริยา','kham-kri-yaa','verb · gin (กิน), pai (ไป), rian (เรียน), tham (ทำ)'],['คำวิเศษณ์','kham-wi-set','adjective/adverb · dii (ดี), yai (ใหญ่), reo (เร็ว)'],['คำบุพบท','kham-bu-pho-bot','preposition · nai (ใน), bon (บน), thii (ที่), jaak (จาก)'],['คำเชื่อม','kham-chueam','conjunction · lae (และ), tae (แต่), phro (เพราะ)'],['คำถาม','kham-thaam','question words · a-rai (อะไร), khrai (ใคร), thii-nai (ที่ไหน)'],['คำปฏิเสธ','kham-pa-ti-set','negation · mai (ไม่), mai-mii (ไม่มี)'],['คำช่วย','kham-chuai','particles / auxiliaries · ja (จะ), dai (ได้), gam-lang (กำลัง)'],['คำลงท้าย','kham-long-thaai','polite particles · khrap (ครับ), kha (ค่ะ), kha (คะ)']]}
  }[topic] || {title:'Thai language reference',body:'Choose a topic to explore.',items:[]}
  const renderReferenceItem = (item,i) => <button type="button" key={`${item[0]}-${i}`} className="reference-item" onClick={()=>speak(referenceAudioText(item))}><span className="romanization">{item[1]}</span><strong>{item[0]}</strong><small>{item[2]}</small><em>🔊 Listen</em></button>
  return <div className="detail-panel"><h2>{content.title}</h2><p>{content.body}</p>{topic==='wordbuilding' && <div className="word-build-demo"><h3>Build a Thai syllable step by step</h3><div className="build-steps"><div><small>Consonant + vowel</small><em>naa · rice field</em><strong>น + า = นา</strong></div><div><small>Add a final consonant</small><em>naan · long time</em><strong>น + า + น = นาน</strong></div></div><p>Try the 20 examples below. Notice that Thai vowel signs can be placed around the consonant.</p></div>}<div className="reference-grid">{content.items.slice(0,20).map(renderReferenceItem)}</div>{content.items.length>20 && <details className="reference-expander"><summary>Show all examples (+{content.items.length-20})</summary><div className="reference-grid reference-extra-grid">{content.items.slice(20).map((item,i)=>renderReferenceItem(item,i+20))}</div></details>}</div>
}

function LessonCard({lesson,onClick}) {return <button className="lesson-card" onClick={onClick}><div className="lesson-top"><span className="lesson-number">LESSON {String(lesson.id).padStart(2,'0')}</span><span className="lesson-icon">{lesson.icon}</span></div><h3>{lesson.title}</h3><p className="romanization">{lessonRomanizations[lesson.id]}</p><p>{lesson.thai}</p><span className="lesson-link">Explore lesson →</span></button>}
function PageSection({label,title,subtitle,children}) {return <section className="page-section"><div className="page-heading"><span className="section-label">{label}</span><h1>{title}</h1><p>{subtitle}</p></div>{children}</section>}
function CultureCard({icon,title,thai,description}) {const reading={Songkran:'songkran', 'Loy Krathong':'loi krathong','The Wai':'gaan wai','Buddhist Holidays':'wan samkhan thaang phra phuttha saatsana','Family & Daily Life':'khrop-khrua lae chiiwit bprà-jam-wan','Thai Etiquette':'ma-ra-yaat thai'}[title]||'';return <article className="culture-card"><span>{icon}</span><h3>{title}</h3><p className="romanization">{reading}</p><strong>{thai}</strong><p>{description}</p></article>}

export default App

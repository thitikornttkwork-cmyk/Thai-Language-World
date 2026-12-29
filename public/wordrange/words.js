// Original English-learning prompts and Thai glosses. The blank is always the exact word.
const raw=`apple|แอปเปิล|A1|I ate an ___ after lunch.
airport|สนามบิน|A1|We arrived at the ___ early.
answer|คำตอบ|A1|Write your ___ on the paper.
beautiful|สวยงาม|A1|The garden is very ___.
book|หนังสือ|A1|This ___ is about space.
bread|ขนมปัง|A1|She bought fresh ___.
bridge|สะพาน|A1|We walked across the ___.
chair|เก้าอี้|A1|Please sit on this ___.
clean|สะอาด|A1|The room is very ___.
cloud|เมฆ|A1|A white ___ floated across the sky.
cold|หนาว|A1|It is very ___ outside.
coffee|กาแฟ|A1|I drink ___ in the morning.
doctor|แพทย์|A1|The ___ helps sick people.
door|ประตู|A1|Please close the ___.
early|แต่เช้า|A1|We left ___ this morning.
family|ครอบครัว|A1|I live with my ___.
flower|ดอกไม้|A1|She picked a yellow ___.
friend|เพื่อน|A1|I met my ___ at school.
garden|สวน|A1|There are roses in the ___.
happy|มีความสุข|A1|She looks very ___ today.
heavy|หนัก|A1|This box is too ___ to lift.
hotel|โรงแรม|A1|We stayed at a small ___.
hungry|หิว|A1|I am ___ after swimming.
journey|การเดินทาง|A1|Our ___ took three hours.
kitchen|ห้องครัว|A1|He is cooking in the ___.
learn|เรียนรู้|A1|I want to ___ English.
market|ตลาด|A1|They sell fruit at the ___.
mountain|ภูเขา|A1|We climbed a high ___.
music|ดนตรี|A1|She listens to ___ every day.
night|กลางคืน|A1|The stars shine at ___.
office|สำนักงาน|A1|My father works in an ___.
quiet|เงียบ|A1|The library is very ___.
rain|ฝน|A1|We ran home in the ___.
river|แม่น้ำ|A1|A fish swam in the ___.
school|โรงเรียน|A1|The children walk to ___.
sister|พี่สาวหรือน้องสาว|A1|My ___ is younger than me.
station|สถานี|A1|The train arrives at the ___.
teacher|ครู|A1|Our ___ explained the lesson.
thirsty|กระหายน้ำ|A1|After the run, I felt ___.
ticket|ตั๋ว|A1|I bought a train ___.
window|หน้าต่าง|A1|Open the ___ for some fresh air.
address|ที่อยู่|A2|Please write your ___ here.
advice|คำแนะนำ|A2|Thank you for your helpful ___.
arrive|มาถึง|A2|The bus will ___ soon.
borrow|ยืม|A2|Can I ___ your pen?
cancel|ยกเลิก|A2|We need to ___ the meeting.
careful|ระมัดระวัง|A2|Be ___ near the slippery floor.
celebrate|เฉลิมฉลอง|A2|We will ___ her birthday.
comfortable|สบาย|A2|These shoes are very ___.
decide|ตัดสินใจ|A2|We need to ___ where to eat.
different|แตกต่าง|A2|These two bags are ___.
direction|ทิศทาง|A2|Which ___ should we walk in?
discover|ค้นพบ|A2|We hope to ___ new places.
enjoy|เพลิดเพลิน|A2|I ___ reading books.
explain|อธิบาย|A2|Could you ___ the answer?
famous|มีชื่อเสียง|A2|This city is ___ for its temples.
future|อนาคต|A2|What do you want to do in the ___?
improve|พัฒนาให้ดีขึ้น|A2|Practice can ___ your English.
invite|เชิญ|A2|We will ___ our friends.
message|ข้อความ|A2|I sent her a ___.
necessary|จำเป็น|A2|A passport is ___ for this trip.
neighbor|เพื่อนบ้าน|A2|Our ___ is very friendly.
notice|สังเกตเห็น|A2|Did you ___ the new sign?
passport|หนังสือเดินทาง|A2|Don't forget your ___.
perhaps|บางที|A2|___ we can meet tomorrow.
polite|สุภาพ|A2|It is important to be ___.
practice|ฝึกฝน|A2|You should ___ speaking daily.
prepare|เตรียมตัว|A2|I need to ___ for the exam.
receive|ได้รับ|A2|You will ___ an email soon.
remember|จดจำ|A2|Please ___ to lock the door.
repair|ซ่อมแซม|A2|They will ___ the broken bike.
return|กลับคืน|A2|We will ___ home on Friday.
schedule|ตารางเวลา|A2|Check the train ___.
search|ค้นหา|A2|Let's ___ for a good restaurant.
suggest|เสนอแนะ|A2|Can you ___ a better plan?
support|สนับสนุน|A2|We always ___ our friends.
weather|สภาพอากาศ|A2|The ___ is warm today.
wonderful|ยอดเยี่ยม|A2|We had a ___ holiday.
achieve|บรรลุ|B1|Hard work can help you ___ your goals.
advantage|ข้อได้เปรียบ|B1|Knowing two languages is an ___.
afford|สามารถจ่ายไหว|B1|I cannot ___ a new car.
apologize|ขอโทษ|B1|You should ___ for being late.
arrange|จัดเตรียม|B1|Can you ___ a meeting for us?
avoid|หลีกเลี่ยง|B1|Try to ___ making the same mistake.
challenge|ความท้าทาย|B1|Learning a language is a rewarding ___.
communicate|สื่อสาร|B1|We use words to ___ our ideas.
confident|มั่นใจ|B1|She feels more ___ when speaking now.
consider|พิจารณา|B1|Please ___ all the options.
convenient|สะดวก|B1|Online lessons are ___ for busy people.
culture|วัฒนธรรม|B1|Learning a language helps us understand its ___.
customer|ลูกค้า|B1|The ___ asked for a receipt.
depend|ขึ้นอยู่กับ|B1|The results ___ on your preparation.
encourage|ให้กำลังใจ|B1|Teachers ___ students to keep learning.
environment|สิ่งแวดล้อม|B1|We should protect the ___.
experience|ประสบการณ์|B1|Travel can be a valuable ___.
exhausted|เหนื่อยล้ามาก|B1|I felt ___ after the long flight.
familiar|คุ้นเคย|B1|This song sounds ___.
flexible|ยืดหยุ่น|B1|Our work hours are ___.
generous|ใจกว้าง|B1|She is kind and ___.
imagine|จินตนาการ|B1|Can you ___ life without phones?
influence|อิทธิพล|B1|Friends can have a strong ___ on us.
knowledge|ความรู้|B1|Reading gives us more ___.
maintain|รักษาไว้|B1|We must ___ good habits.
opportunity|โอกาส|B1|This job is a great ___.
patient|อดทน|B1|Be ___ while you are learning.
prefer|ชอบมากกว่า|B1|I ___ tea to coffee.
recognize|จำได้|B1|Did you ___ her voice?
recommend|แนะนำ|B1|I ___ visiting the museum.
responsible|รับผิดชอบ|B1|You are ___ for your own work.
suitable|เหมาะสม|B1|This course is ___ for beginners.
tradition|ประเพณี|B1|The festival is a local ___.
unusual|ผิดปกติ|B1|We saw an ___ bird today.
valuable|มีคุณค่า|B1|The workshop gave us ___ advice.
accurate|แม่นยำ|B2|Make sure your information is ___.
adapt|ปรับตัว|B2|We need to ___ to new situations.
adequate|เพียงพอ|B2|The room has ___ lighting.
ambitious|มีความทะเยอทะยาน|B2|She has an ___ plan for the future.
analyze|วิเคราะห์|B2|Researchers ___ the collected data.
approach|แนวทาง|B2|We need a different ___ to this problem.
appropriate|เหมาะสมตามสถานการณ์|B2|Choose language that is ___ for the audience.
assume|สันนิษฐาน|B2|Do not ___ that everyone agrees.
beneficial|เป็นประโยชน์|B2|Regular practice is ___ to learning.
comprehensive|ครอบคลุม|B2|We need a ___ review of the evidence.
consequence|ผลที่ตามมา|B2|Every decision has a possible ___.
consistent|สม่ำเสมอ|B2|Try to be ___ with your study routine.
contribute|มีส่วนช่วย|B2|Everyone can ___ to the discussion.
demonstrate|แสดงให้เห็น|B2|Please ___ how the system works.
efficient|มีประสิทธิภาพ|B2|This method is more ___ than the old one.
essential|จำเป็นอย่างยิ่ง|B2|Communication is ___ in this role.
evaluate|ประเมิน|B2|We must ___ the effectiveness of the course.
evidence|หลักฐาน|B2|The claim requires strong ___.
feasible|เป็นไปได้ในทางปฏิบัติ|B2|We need a ___ solution.
fundamental|เป็นพื้นฐานสำคัญ|B2|Trust is ___ to teamwork.
identify|ระบุ|B2|The task is to ___ the main issue.
implement|นำไปปฏิบัติ|B2|The team will ___ the new plan.
independent|เป็นอิสระ|B2|She is an ___ learner.
interpret|ตีความ|B2|Different readers may ___ the poem differently.
justify|ให้เหตุผลสนับสนุน|B2|Can you ___ your conclusion?
perspective|มุมมอง|B2|Try to understand another person's ___.
precise|เที่ยงตรง|B2|Please give a ___ definition.
reliable|เชื่อถือได้|B2|Use a ___ source of information.
significant|มีนัยสำคัญ|B2|The study found a ___ difference.
strategic|เชิงกลยุทธ์|B2|They made a ___ decision.
sustainable|ยั่งยืน|B2|We need a ___ solution for the future.
valid|สมเหตุสมผลหรือใช้ได้|B2|The researcher raised a ___ point.`;
export const WORDS=raw.trim().split('\n').map((row)=>{const [word,thai,level,sentence]=row.split('|');return {word,thai,level,sentence}});

/**
 * First day at school — original authored content and deterministic state.
 * No references to the existing study engine, card IDs, auth or Firestore.
 */
export const STORAGE_KEY = 'hibiki-world:guest:v1'
export const PHASES = ['orientation', 'help-mame', 'find-door', 'class-comprehension', 'class-response', 'complete'] as const
export type Phase = typeof PHASES[number]
export type Zone = 'town' | 'classroom'
export type Mood = 'calm' | 'pleased' | 'worried' | 'sad' | 'grumpy' | 'relieved' | 'happy' | 'proud'
// A flavor reaction is deliberately session-local, never part of WorldSave.
export type NPC = 'tama'|'mame'|'sensei'
export type MoodOverride = {npc:NPC; mood:Mood; phase:Phase}
export type StoryReaction = {npc:'mame'; mood:'sad'|'grumpy'; phase:Phase}
export type Target = 'tama' | 'mame' | 'door-a' | 'door-b' | 'sensei' | 'exit'
export type Position = { x: number; z: number; yaw: number }
export type WorldSave = { version: 1; phase: Phase; zone: Zone; position: Position; review: ReviewKey[] }
export type ReviewKey = 'orientation' | 'help' | 'directions' | 'comprehension' | 'arrangement'
const reviewKeys: ReviewKey[] = ['orientation', 'help', 'directions', 'comprehension', 'arrangement']

export const SPAWN: Record<Zone, Position> = {
 town: {x: 0, z: 6.4, yaw: 0}, classroom: {x: 0, z: 4.2, yaw: 0},
}
export const initialSave = (): WorldSave => ({
 version: 1, phase: 'orientation', zone: 'town', position: {...SPAWN.town}, review: [],
})
export const mission: Record<Phase, string> = {
 orientation: 'Meet Tama near the station.',
 'help-mame': 'Find Mame in the schoolyard and offer to help.',
 'find-door': 'Use Mame’s Japanese clue to find the classroom.',
 'class-comprehension': 'Speak to Mochi-sensei in the classroom.',
 'class-response': 'Tell Mochi-sensei tomorrow’s arrangement.',
 complete: 'First day complete! Explore, revisit your notes or replay.',
}
export function mood(phase: Phase, npc:NPC, reaction?:MoodOverride, optional?:MoodOverride): Mood {
 if(optional?.phase===phase&&optional.npc===npc)return optional.mood
 if(reaction?.phase===phase&&reaction.npc===npc)return reaction.mood
 const i = PHASES.indexOf(phase)
 return npc === 'tama' ? (i > 0 ? 'pleased' : 'calm')
  : npc === 'sensei' ? (phase === 'complete' ? 'proud' : 'calm')
  : i >= 3 ? 'happy' : i >= 2 ? 'relieved' : 'worried'
}
export const MOOD_TEXT: Record<Mood,string> = {
 calm:'calm', pleased:'pleased', worried:'worried', sad:'sad', grumpy:'grumpy', relieved:'relieved', happy:'happy', proud:'proud',
}

export type TargetPoint = {id: Target; label: string; x: number; z: number; radius: number}
export type Box = {x: number; z: number; w: number; d: number}
export const MAP: Record<Zone, {bounds: Box; obstacles: Box[]; targets: TargetPoint[]}> = {
 town:{
  bounds:{x:0,z:1,w:21,d:23},
  obstacles:[
   {x:0,z:11.8,w:9,d:2.2}, // station shelter
   {x:0,z:-9.7,w:11.6,d:3.1}, // school facade
   {x:-7.5,z:-1.6,w:3.1,d:4.0}, {x:7.5,z:1.1,w:3.2,d:4.5}, // garden beds
   {x:-6.8,z:6.0,w:2.2,d:1.0}, {x:7.4,z:-5.7,w:1.9,d:1.0}, // benches
   {x:-4.9,z:4.6,w:.24,d:6.94}, {x:4.9,z:4.6,w:.24,d:6.94}, // rails and posts
   ...[[-9.0,8.7],[9.0,8.8],[-9.2,-7.8],[9.2,-7.9]].map(([x,z])=>({x,z,w:.42,d:.42})), // tree trunks
   {x:-3,z:4.33,w:.16,d:.16}, // signpost
   {x:-2.3,z:5.8,w:.85,d:.85}, {x:2.8,z:.4,w:.85,d:.85}, // mascots
  ],
  targets:[
   {id:'tama',label:'Tama · station attendant',x:-2.3,z:5.8,radius:1.95},
   {id:'mame',label:'Mame · fellow student',x:2.8,z:.4,radius:1.95},
   {id:'door-a',label:'Classroom A · left door',x:-2.8,z:-6.55,radius:1.75},
   {id:'door-b',label:'Classroom B · right door',x:2.8,z:-6.55,radius:1.75},
  ],
 },
 classroom:{
  bounds:{x:0,z:0,w:11.7,d:11.8},
  obstacles:[
   {x:0,z:-4.9,w:3.8,d:.9}, // chalkboard wall desk
   {x:0,z:-3.2,w:.86,d:.86}, // sensei
   {x:4.25,z:3.8,w:.85,d:.85}, // Mame joins the class
   ...[-2.25,2.25].flatMap(x=>[-1.2,1.6].map(z=>({x,z:z+.07,w:2.05,d:1.85}))),
  ],
  targets:[
   {id:'sensei',label:'Mochi-sensei · teacher',x:0,z:-3.2,radius:2.05},
   {id:'mame',label:'Mame · fellow student',x:4.25,z:3.8,radius:1.95},
   {id:'exit',label:'Schoolyard · exit',x:0,z:5.3,radius:1.7},
  ],
 },
}
export type Point3 = [number,number,number]
type Occluder = {min:Point3;max:Point3}
const CAMERA_OCCLUDERS:Record<Zone,Occluder[]> = {
 town:[
  {min:[-4.65,2.85,10.425],max:[4.65,3.05,13.075]}, // station canopy
  {min:[-4.5,.1,12.71],max:[4.5,2.7,12.89]}, // station back wall
  ...[-4.1,-1.4,1.4,4.1].map(x=>({min:[x-.11,0,10.705] as Point3,max:[x+.11,2.76,10.935] as Point3})),
  {min:[-5.8,0,-11.25],max:[5.8,3.35,-8.15]}, // school body
  {min:[-6.2,3.29,-11.88],max:[6.2,4.25,-7.75]}, // school roof
 ],
 classroom:[{min:[-6.05,0,-6.07],max:[6.05,2.8,-5.87]}],
}
/** Segment / AABB slab test; no camera path may look through a solid structure. */
export function cameraSightClear(zone:Zone,from:Point3,to:Point3):boolean {
 return !CAMERA_OCCLUDERS[zone].some(box=>{
  let lo=0,hi=1
  for(let i=0;i<3;i++){
   const d=to[i]-from[i]
   if(Math.abs(d)<1e-7){if(from[i]<box.min[i]||from[i]>box.max[i])return false;continue}
   let a=(box.min[i]-from[i])/d,b=(box.max[i]-from[i])/d
   if(a>b)[a,b]=[b,a]
   lo=Math.max(lo,a);hi=Math.min(hi,b)
   if(lo>hi)return false
  }
  return lo<=hi
 })
}
export function cameraPlayerClear(zone:Zone,p:Position,to:Point3):boolean {
 return [.17,.88,1.33].every(y=>cameraSightClear(zone,[p.x,y,p.z],to))
}
export function cameraOpenSide(zone:Zone,to:Point3):boolean {
 // Do not put the camera above or beyond a major roof even if the center
 // sightline clears it: a foreground roof would still occupy the screen.
 return zone==='town'?
  !(Math.abs(to[0])<4.85&&to[2]>10.25)&&!(Math.abs(to[0])<6.32&&to[2]<-7.7):
  to[2]>-5.72
}
export function cameraFor(zone:Zone,p:Position,orbit:number,requestedDistance=6.2):Point3 {
 const distance=Number.isFinite(requestedDistance)?Math.max(3.6,Math.min(8,requestedDistance)):6.2
 const candidate=(d:number,h:number):Point3=>[p.x+Math.sin(orbit)*d,h,p.z+Math.cos(orbit)*d]
 const acceptable=(view:Point3)=>cameraOpenSide(zone,view)&&cameraPlayerClear(zone,p,view)
 // Keep the usual 6.2m follow camera. When a facade/canopy is behind Haru,
 // smoothly zoom the camera shorter on the open side, not above the roof.
 const at=(d:number)=>candidate(d,.88+Math.max(1.65,d*.6))
 // Search inward from requested zoom, refining the nearest safe point so an
 // obstacle edge changes camera distance continuously rather than in fixed jumps.
 if(acceptable(at(distance)))return at(distance)
 let blocked=distance
 for(let d=Math.max(.2,distance-.55);;d=Math.max(.2,d-.55)){
  if(acceptable(at(d))){
   let safe=d,high=blocked
   for(let i=0;i<3;i++){const mid=(safe+high)/2;if(acceptable(at(mid)))safe=mid;else high=mid}
   return at(safe)
  }
  if(d===.2)break
  blocked=d
 }
 // At an edge, choose a nearby lateral view. If no horizontally open
 // candidate exists, a higher sightline is the last resort.
 for(const d of [1.1,.7,.35,.08])for(const yaw of [orbit+Math.PI,orbit+Math.PI/2,orbit-Math.PI/2]){
  const view:Point3=[p.x+Math.sin(yaw)*d,3.25,p.z+Math.cos(yaw)*d]
  if(acceptable(view))return view
 }
 for(const h of [4.6,5.8,7.2,8.8])for(const d of [distance,3.2,1.2,.35]){
  const view=candidate(d,h);if(cameraPlayerClear(zone,p,view))return view
 }
 return candidate(-.02,3.0)
}
export const PLAYER_RADIUS = .38
export function validPosition(zone: Zone, x: number, z: number): boolean {
 if (!Number.isFinite(x) || !Number.isFinite(z)) return false
 const {bounds, obstacles} = MAP[zone]
 if (Math.abs(x-bounds.x) > bounds.w/2-PLAYER_RADIUS || Math.abs(z-bounds.z) > bounds.d/2-PLAYER_RADIUS) return false
 return !obstacles.some(b => Math.abs(x-b.x) < b.w/2+PLAYER_RADIUS && Math.abs(z-b.z) < b.d/2+PLAYER_RADIUS)
}
/** Small substeps prevent tunnelling during frame drops; axis separation allows sliding. */
export function movePosition(zone: Zone, position: Position, dx: number, dz: number): Position {
 const distance = Math.hypot(dx,dz)
 if (!Number.isFinite(distance) || distance === 0) return position
 const steps = Math.min(100,Math.ceil(distance/.14))
 let {x,z}=position
 for(let i=0;i<steps;i++){
  if(validPosition(zone,x+dx/steps,z)) x+=dx/steps
  if(validPosition(zone,x,z+dz/steps)) z+=dz/steps
 }
 return {x,z,yaw:Math.atan2(-dx,-dz)}
}
export function nearbyTarget(zone: Zone, position: Position): TargetPoint | undefined {
 return MAP[zone].targets.filter(t=>Math.hypot(t.x-position.x,t.z-position.z)<=t.radius)
  .sort((a,b)=>Math.hypot(a.x-position.x,a.z-position.z)-Math.hypot(b.x-position.x,b.z-position.z))[0]
}
/** Accessible traversal uses the same proximity & quest checks, with explicit walk destinations. */
export function walkToTarget(zone:Zone,target:Target):Position|undefined {
 const point=MAP[zone].targets.find(t=>t.id===target)
 if(!point)return
 for (const [dx,dz] of [[0,1.25],[0,-1.25],[1.25,0],[-1.25,0],[0,0]]) {
  const x=point.x+dx,z=point.z+dz
  if(validPosition(zone,x,z))return {x,z,yaw:Math.atan2(dx,dz)}
 }
}
export function parseSave(raw: string | null): WorldSave {
 try {
  const s = JSON.parse(raw || 'null')
  if (!s || s.version!==1 || !PHASES.includes(s.phase)) return initialSave()
  const phase: Phase=s.phase
  const zone: Zone=s.zone==='classroom' && PHASES.indexOf(phase)>=3 ? 'classroom' : 'town'
  const p=s.position
  const position = p && validPosition(zone,p.x,p.z) && Number.isFinite(p.yaw) ?
   {x:p.x,z:p.z,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw))} : {...SPAWN[zone]}
  const review=Array.isArray(s.review)?reviewKeys.filter(k=>s.review.includes(k)):[]
  return {version:1,phase,zone,position,review}
 }catch{return initialSave()}
}
function withReview(s:WorldSave,key:ReviewKey):WorldSave {
 return s.review.includes(key)?s:{...s,review:[...s.review,key]}
}
export type DialogueId = 'tama-intro'|'tama-after'|'mame-orientation'|'mame-help'|'mame-clue'|'mame-after'|'door-a'|'door-orientation'|'door-locked'|'sensei-first'|'sensei-response'|'sensei-done'
export type Choice = {id:string;jp:string}
export type DialogueContent = {speaker:string; npc?:NPC; jp:string; reading:string; en:string; idn:string; hint:string; choices?:Choice[]; typed?:boolean;listening?:boolean}
type Dialogue = DialogueContent & {id:DialogueId}
export const CLUE = '今日は、入口から見て右の教室で授業を受けることになっているんだって。'
export const DIALOGUES: Record<DialogueId,Dialogue> = {
 'tama-intro':{
  id:'tama-intro',speaker:'Tama',npc:'tama',jp:'こんにちは！学校へ行くんですか。',reading:'こんにちは！がっこうへ いくんですか。',
  en:'Hello! Are you going to school?',idn:'Halo! Kamu akan pergi ke sekolah?',hint:'Haru is here for the first day at school. Answer Tama’s question.',
  choices:[{id:'yes-school',jp:'はい、学校へ行きます。'},{id:'other',jp:'いいえ、買い物に行きます。'}],
 },
 'tama-after':{
  id:'tama-after',speaker:'Tama',npc:'tama',jp:'よかった！学校はこの道の向こうですよ。気をつけて。',reading:'よかった！がっこうは このみちの むこうですよ。きをつけて。',
  en:'Great! The school is further down this road. Take care.',idn:'Bagus! Sekolah ada di ujung jalan ini. Hati-hati.',hint:'Follow the paved road toward the school. Mame is in the schoolyard.',
 },
 'mame-orientation':{
  id:'mame-orientation',speaker:'Mame',npc:'mame',jp:'うう……一人だと心細いな。先に駅のタマさんに会ってきてくれる？ ここで待ってるね。',reading:'うう……ひとりだと こころぼそいな。さきに えきの タマさんに あってきてくれる？ ここで まってるね。',
  en:'Aw… I feel uneasy on my own. Could you go see Tama at the station first? I’ll wait here.',idn:'Huhu… Aku merasa cemas sendirian. Bisa temui Tama di stasiun dulu? Aku akan menunggu di sini.',hint:'Meet Tama at the station first; Mame will be here.',
 },
 'mame-help':{
  id:'mame-help',speaker:'Mame',npc:'mame',jp:'うーん、どっちの教室かな……。先生からメモをもらったんだけど、いっしょに見てくれる？',reading:'うーん、どっちの きょうしつかな……。せんせいから メモを もらったんだけど、いっしょに みてくれる？',
  en:'Hmm, which classroom? I got a note from our teacher. Will you look at it with me?',idn:'Hmm, kelas yang mana ya? Aku mendapat catatan dari guru. Mau melihatnya bersamaku?',hint:'Mame wants help reading the note together.',
  choices:[{id:'help',jp:'もちろん。見せてください。'},{id:'leave',jp:'じゃあ、帰ります。'}],
 },
 'mame-clue':{
  id:'mame-clue',speaker:'Mame',npc:'mame',jp:'ありがとう！'+CLUE,reading:'ありがとう！きょうは、いりぐちから みて みぎの きょうしつで じゅぎょうを うけることに なっているんだって。',
  en:'Thanks! Apparently today we are supposed to attend class in the classroom on the right as seen from the entrance.',idn:'Terima kasih! Katanya hari ini kita dijadwalkan mengikuti pelajaran di kelas sebelah kanan jika dilihat dari pintu masuk.',hint:'右（みぎ） means right; 左（ひだり） means left. Face the school frontage from the path.',
 },
 'mame-after':{
  id:'mame-after',speaker:'Mame',npc:'mame',jp:'やった！教室が分かったね。ありがとう！',reading:'やった！きょうしつが わかったね。ありがとう！',
  en:'We did it! We found the classroom. Thank you!',idn:'Berhasil! Kita menemukan kelasnya. Terima kasih!',hint:'You can revisit either of us without losing progress.',
 },
 'door-a':{
  id:'door-a',speaker:'Classroom A',jp:'あれ？ こちらは左の教室です。メモをもう一度見てみよう。',reading:'あれ？ こちらは ひだりの きょうしつです。メモを もういちど みてみよう。',
  en:'Oh? This is the classroom on the left. Let’s look at the note again.',idn:'Oh? Ini kelas sebelah kiri. Mari lihat catatannya lagi.',hint:'The note is still in the mission journal. Neither door costs points.',
 },
 'door-orientation':{
  id:'door-orientation',speaker:'School',jp:'教室に入る前に、まず駅のタマさんに会いましょう。',reading:'きょうしつに はいる まえに、まず えきの タマさんに あいましょう。',
  en:'Before entering a classroom, let’s meet Tama at the station first.',idn:'Sebelum masuk kelas, mari temui Tama di stasiun terlebih dahulu.',hint:'Meet Tama, then help Mame check the note before entering the classroom.',
 },
 'door-locked':{
  id:'door-locked',speaker:'School',jp:'教室に入る前に、マメさんとメモを確認しましょう。',reading:'きょうしつに はいる まえに、マメさんと メモを かくにんしましょう。',
  en:'Before entering a classroom, check the note with Mame.',idn:'Sebelum masuk kelas, periksa catatannya bersama Mame.',hint:'The doors are both available to inspect, but the story starts with Tama and Mame.',
 },
 'sensei-first':{
  id:'sensei-first',speaker:'Mochi-sensei',npc:'sensei',jp:'ようこそ！明日は九時に図書室に集まることになっています。明日は何時に、どこに集まりますか。',reading:'ようこそ！あしたは くじに としょしつに あつまることに なっています。あしたは なんじに、どこに あつまりますか。',
  en:'Welcome! Tomorrow we are scheduled to gather in the library at nine. What time and where do we gather?',idn:'Selamat datang! Besok kita dijadwalkan berkumpul di perpustakaan pukul sembilan. Pukul berapa dan di mana kita berkumpul?',hint:'ことになっています expresses an arrangement. 九時 is 9 o’clock; 図書室 is the school library.',
  choices:[{id:'library-nine',jp:'九時に図書室に集まります。'},{id:'library-ten',jp:'十時に図書室に集まります。'},{id:'class-nine',jp:'九時に教室に集まります。'}],
 },
 'sensei-response':{
  id:'sensei-response',speaker:'Mochi-sensei',npc:'sensei',jp:'その通りです。では、新しい学生に明日の予定を伝えましょう。「～ことになっています」を使うと、どう言いますか。',reading:'そのとおりです。では、あたらしい がくせいに あしたの よていを つたえましょう。「～ことに なっています」を つかうと、どう いいますか。',
  en:'Exactly! Now tell a new student tomorrow’s plan. How would you say it using 〜ことになっています?',idn:'Tepat! Sekarang sampaikan rencana besok kepada siswa baru. Bagaimana mengatakannya dengan 〜ことになっています?',hint:'Use 九時に + 図書室に + 集まる + ことになっています. You may choose a reviewed example or type your own.',
  choices:[{id:'arranged',jp:'明日は九時に図書室に集まることになっています。'},{id:'want',jp:'明日は九時に図書室に集まりたいです。'},{id:'wrong-time',jp:'明日は十時に図書室に集まることになっています。'}],typed:true,
 },
 'sensei-done':{
  id:'sensei-done',speaker:'Mochi-sensei',npc:'sensei',jp:'すばらしい！決まっている予定を伝えられましたね。今日の授業はここまでです。お疲れさまでした！',reading:'すばらしい！きまっている よていを つたえられましたね。きょうの じゅぎょうは ここまでです。おつかれさまでした！',
  en:'Wonderful! You conveyed an arranged plan. That is all for today. Well done!',idn:'Luar biasa! Kamu berhasil menyampaikan rencana yang sudah ditetapkan. Pelajaran hari ini selesai. Kerja bagus!',hint:'Review the expression in your World journal, or return to the regular Hibiki grammar practice.',
 },
}
export type Outcome = {save:WorldSave;dialogue?:DialogueId;feedback?:string;reaction?:StoryReaction|null}
/** A phase-bound reaction may persist during exploration/mode switching, not refresh or progress. */
export const GRUMPY_NOTICE='These doors are confusing! Mame is a little grumpy at the signs, not at you. Check her note and try again.'
export function reactionNotice(reaction:StoryReaction):string {
 return reaction.mood==='sad'?'Mission order · Meet Tama at the station first; Mame will be here.':GRUMPY_NOTICE
}
export function reactionAfter(previous:StoryReaction|undefined,outcome:Outcome):StoryReaction|undefined {
 const next=outcome.reaction===undefined?previous:outcome.reaction??undefined
 return next?.phase===outcome.save.phase?next:undefined
}
/** Keep the order explicit at the prompt and inside every blocked conversation. */
export function prerequisite(s:WorldSave,target:Target):string|undefined {
 if(s.phase==='orientation'&&(target==='mame'||target==='door-a'||target==='door-b'))return 'Mission order · Meet Tama at the station first; Mame will be here.'
 if(s.phase==='help-mame'&&(target==='door-a'||target==='door-b'))return 'Mission order · Help Mame check the note before entering a classroom.'
}


/** Open an interaction only within actual world proximity. */
export function interact(s:WorldSave,target:Target):Outcome {
 if (nearbyTarget(s.zone,s.position)?.id!==target) return {save:s,feedback:'Walk closer to interact.'}
 switch(target){
  case 'tama': return {save:s,dialogue:s.phase==='orientation'?'tama-intro':'tama-after'}
  case 'mame': return s.phase==='orientation'?{save:s,dialogue:'mame-orientation',feedback:prerequisite(s,target),reaction:{npc:'mame',mood:'sad',phase:s.phase}}:
   {save:s,dialogue:s.phase==='help-mame'?'mame-help':s.phase==='find-door'?'mame-clue':'mame-after',reaction:null}
  case 'door-a':
   if(PHASES.indexOf(s.phase)<2)return {save:s,dialogue:s.phase==='orientation'?'door-orientation':'door-locked',feedback:prerequisite(s,target)}
   return s.phase==='find-door'?{save:withReview(s,'directions'),dialogue:'door-a',reaction:{npc:'mame',mood:'grumpy',phase:s.phase},feedback:GRUMPY_NOTICE}:
    {save:s,dialogue:'door-a'}
  case 'door-b':
   if(PHASES.indexOf(s.phase)<2)return {save:s,dialogue:s.phase==='orientation'?'door-orientation':'door-locked',feedback:prerequisite(s,target)}
   return {save:{...s,phase:s.phase==='find-door'?'class-comprehension':s.phase,zone:'classroom',position:{...SPAWN.classroom}},
    feedback:s.phase==='find-door'?'Mame found the classroom with you! Find Mochi-sensei.':'Welcome back to the classroom.'}
  case 'sensei':
   return {save:s,dialogue:s.phase==='complete'?'sensei-done':s.phase==='class-response'?'sensei-response':'sensei-first'}
  case 'exit':
   return {save:{...s,zone:'town',position:{x:2.8,z:-5.35,yaw:Math.PI}},feedback:'Back in the schoolyard.'}
 }
}
export function normalizeResponse(input:string):string {
 return input.normalize('NFKC').replace(/[\p{White_Space}。、，,.！!？?]/gu,'')
}
const acceptedArrangement = [
 '明日は九時に図書室に集まることになっています','九時に図書室に集まることになっています',
 '明日は9時に図書室に集まることになっています','9時に図書室に集まることになっています',
 '明日は九時に図書室で集まることになっています','九時に図書室で集まることになっています',
 '明日は9時に図書室で集まることになっています','9時に図書室で集まることになっています',
 '明日はくじにとしょしつにあつまることになっています','くじにとしょしつにあつまることになっています',
 '明日はくじにとしょしつであつまることになっています','くじにとしょしつであつまることになっています',
].map(normalizeResponse)
export function recognizesArrangement(input:string):boolean {
 return acceptedArrangement.includes(normalizeResponse(input))
}
export function answer(s:WorldSave,id:DialogueId,value:string,typed=false):Outcome {
 if(id==='tama-intro' && s.phase==='orientation'){
  if(value==='yes-school') return {save:{...s,phase:'help-mame'},dialogue:'tama-after'}
  return {save:withReview(s,'orientation'),dialogue:id,feedback:'That sentence is valid, but Haru is going to school today. Try the reply that matches the story.'}
 }
 if(id==='mame-help' && s.phase==='help-mame'){
  if(value==='help')return {save:{...s,phase:'find-door'},dialogue:'mame-clue'}
  return {save:withReview(s,'help'),dialogue:id,feedback:'Mame is asking you to look at a note together. Choose the friendly reply if you want to help.'}
 }
 if(id==='sensei-first' && s.phase==='class-comprehension'){
  if(value==='library-nine')return {save:{...s,phase:'class-response'},dialogue:'sensei-response'}
  return {save:withReview(s,'comprehension'),dialogue:id,feedback:'Look again at the time and place: 九時 and 図書室. You can check the reading or translation.'}
 }
 if(id==='sensei-response' && s.phase==='class-response'){
  if(typed?recognizesArrangement(value):value==='arranged')return {save:{...s,phase:'complete'},dialogue:'sensei-done'}
  return {save:withReview(s,'arrangement'),dialogue:id,feedback:typed?
   'This response is not in our reviewed example set, so it cannot be evaluated here. Compare the model phrase or choose a supported response; your Japanese may still be valid.':
   'Try the sentence that communicates the decided arrangement (not just a wish), with the correct time and place.'}
 }
 return {save:s,feedback:'This conversation has already been handled. Reopen it to continue.'}
}
export const NOTES = [
 {key:'orientation',jp:'学校へ行く',en:'go to school',idn:'pergi ke sekolah',label:'N4 review · direction particle へ'},
 {key:'help',jp:'見せてください',en:'please show me',idn:'tolong perlihatkan',label:'N4 review · 〜てください'},
 {key:'directions',jp:'右（みぎ） / 左（ひだり）',en:'right / left',idn:'kanan / kiri',label:'N4 review · spatial vocabulary'},
 {key:'comprehension',jp:'九時に図書室に集まります',en:'gather in the library at nine',idn:'berkumpul di perpustakaan pukul sembilan',label:'N4 review · time and place に'},
 {key:'arrangement',jp:'～ことになっている',en:'an arrangement or decision is in place',idn:'rencana atau keputusan sudah ditetapkan',label:'Hibiki N3 grammar · ～ことになっている'},
] as const

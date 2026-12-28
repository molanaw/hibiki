import './world.css'
import {answer, CLUE, DIALOGUES, initialSave, interact, MAP, mission, mood, MOOD_TEXT, nearbyTarget, NOTES, parseSave, PHASES, prerequisite, reactionAfter, reactionNotice, STORAGE_KEY, walkToTarget, type Position, type Target, type TargetPoint, type StoryReaction, type WorldSave} from './quest'
import type {WorldScene} from './scene'

const MODE_KEY='hibiki-world:mode:v1'
const root=document.querySelector<HTMLElement>('#world-root')!
root.innerHTML=`
<header class="world-header">
 <a class="brand" href="/" aria-label="Return to Hibiki study"><span class="cloud-logo" aria-hidden="true">☁</span> Hibiki <strong>World</strong></a>
 <span class="chapter-top">はじめての授業 · Chapter 01</span>
 <a class="study-link" href="/">← Regular study</a>
</header>
<main>
 <section class="welcome"><div><div class="eyebrow">A little everyday Japan</div><h1>First day at school</h1><p>Explore the neighborhood, help a friend and use Japanese to find your classroom.</p></div><div class="badge">☁ Haru’s adventure</div></section>
 <div class="world-layout">
  <section class="play-card" aria-label="Hibiki World game">
   <div class="play-top"><div><span class="location-dot"></span><strong id="zone-label">ひびき駅 · Station neighborhood</strong></div>
    <div class="view-switch" role="group" aria-label="View mode"><button id="mode-3d" type="button" aria-pressed="true">3D world</button><button id="mode-text" type="button" aria-pressed="false">Text view</button></div>
   </div>
   <div id="viewport" class="viewport" aria-live="off"><div class="loading">Preparing your little town…</div></div>
   <div id="text-map" class="text-map" hidden>
    <div class="text-intro"><span aria-hidden="true">🗺</span><div><h2>Walk the neighborhood</h2><p>Choose where to walk, then interact. The same Japanese clues and story apply.</p></div></div>
    <div id="destinations"></div>
   </div>
   <div id="nearby-card" class="nearby-card">
    <div><small id="nearby-label">Explore to find someone</small><strong id="nearby-name">Walk closer to interact</strong><span id="nearby-mood"></span><span id="nearby-order" hidden></span></div>
    <button id="interact" class="interact" type="button" aria-keyshortcuts="E" aria-describedby="nearby-name nearby-mood nearby-order" disabled>Talk / interact <kbd>E</kbd></button>
   </div>
   <p id="notice" class="notice" role="status" aria-live="polite"></p>
   <div id="controls" class="controls" aria-label="Movement and camera controls">
    <div class="dpad">
     <button type="button" class="up" data-control="forward" aria-label="Walk forward">▲</button>
     <button type="button" class="left" data-control="left" aria-label="Walk left">◀</button>
     <button type="button" class="down" data-control="backward" aria-label="Walk backward">▼</button>
     <button type="button" class="right" data-control="right" aria-label="Walk right">▶</button>
    </div>
    <div class="camera-controls">
     <div><button id="turn-left" type="button" aria-label="Turn camera left">↶</button><button id="turn-right" type="button" aria-label="Turn camera right">↷</button></div>
     <div><button id="zoom-in" type="button" aria-label="Zoom camera in">＋</button><button id="zoom-out" type="button" aria-label="Zoom camera out">−</button></div>
     <div><button type="button" data-control="run" aria-label="Sprint while moving">Run</button><button id="celebrate" type="button" aria-label="Optional happy hop">Hop!</button></div>
    </div>
    <div class="keyboard-help"><b>WASD / ↑↓←→</b> Walk<br><b>Shift</b> Run · <b>Q/R</b> Camera<br>Drag to orbit · +/− zoom</div>
   </div>
   <div class="play-bottom"><label><input id="reduce-motion" type="checkbox"> Reduce motion</label><span id="metrics" title="Local browser frame intervals; not a device benchmark"></span></div>
  </section>
  <aside class="sidebar">
   <section class="mission card" aria-labelledby="mission-title">
    <div class="eyebrow">Today’s little mission</div><h2 id="mission-title">Find your classroom</h2><p id="task"></p>
    <ol id="steps" class="steps"></ol>
    <div id="clue" class="clue" hidden><h3>Mame’s note</h3><p lang="ja" id="clue-jp"></p><details><summary>Reading &amp; meaning</summary><p lang="ja">きょうは、いりぐちから みて みぎの きょうしつで じゅぎょうを うけることに なっているんだって。</p><p>Today we are scheduled to attend class in the classroom on the right as seen from the entrance.</p><p>Hari ini kita dijadwalkan mengikuti pelajaran di kelas sebelah kanan jika dilihat dari pintu masuk.</p></details></div>
   </section>
   <section class="card friends" aria-labelledby="friends-title"><div class="eyebrow">Familiar faces</div><h2 id="friends-title">Your neighbors</h2><div id="friends"></div></section>
   <section id="journal" class="card journal" aria-labelledby="journal-title"><div class="eyebrow">World-only practice</div><h2 id="journal-title">Travel journal</h2><p id="journal-intro">Useful expressions will appear here as your story progresses.</p><div id="notes"></div><details id="recall" hidden><summary>Optional recall challenge</summary><p lang="ja">明日は九時に図書室に集まることになっています。</p><details><summary>Check the arrangement</summary><p>Gather in the school library at nine tomorrow. 〜ことになっています expresses an arrangement, rather than a personal wish.</p></details></details>
    <p id="complete-banner" class="completion" hidden>🎉 First lesson complete! Your progress is saved in World only.</p>
    <a class="journal-link" href="/">Return to Hibiki grammar &amp; flashcards →</a>
   </section>
   <section class="card save-card"><strong>Local guest adventure</strong><p id="save-status">Saved on this browser. World does not read or modify account progress, flashcards, exams, or study backups.</p><button type="button" id="restart" class="secondary">Restart this World mission</button></section>
  </aside>
 </div>
</main>
<dialog id="conversation" aria-labelledby="speaker-title">
 <div class="conversation-body">
  <div class="conversation-top"><div class="speaker-group"><span id="dialogue-face" class="friend-blob" aria-hidden="true" hidden></span><div><div id="dialogue-mood" class="eyebrow"></div><h2 id="speaker-title" tabindex="-1"></h2></div></div><button id="close-dialogue" aria-label="Close conversation" type="button">×</button></div>
  <p id="dialogue-jp" lang="ja" class="spoken"></p>
  <details id="aid"><summary>Reading, hint &amp; meaning</summary><p id="dialogue-reading" lang="ja"></p><p id="dialogue-hint"></p><p id="dialogue-en"></p><p id="dialogue-idn"></p></details>
  <div id="dialogue-options" class="dialogue-options"></div>
  <form id="typed-form" hidden><label for="typed-answer">Or type your own Japanese reply</label><div class="typed-row"><input id="typed-answer" type="text" lang="ja" autocomplete="off" autocapitalize="off" maxlength="140"><button type="submit">Try reply</button></div><small>Only authored, reviewed variants can be evaluated.</small></form>
  <p id="dialogue-feedback" class="dialogue-feedback" role="status" aria-live="polite"></p>
  <button id="continue-dialogue" type="button" class="primary">Continue exploring</button>
 </div>
</dialog>
`
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T
let storageAvailable=true
function read(key:string):string|null {
 try{return localStorage.getItem(key)}catch{storageAvailable=false;return null}
}
function write(key:string,value:string){
 try{localStorage.setItem(key,value)}catch{storageAvailable=false}
}
let save=parseSave(read(STORAGE_KEY))
let reaction:StoryReaction|undefined
let preferredMode=read(MODE_KEY)==='text'?'text':'3d'
let scene:WorldScene|undefined
let generation=0
let mode:'3d'|'text'|'loading'='loading'
const reduce=$<HTMLInputElement>('reduce-motion')
reduce.checked=matchMedia('(prefers-reduced-motion: reduce)').matches
const dialog=$<HTMLDialogElement>('conversation')
let activeDialogue:keyof typeof DIALOGUES|undefined
let lastFocused:HTMLElement|null=null
let lastSave=performance.now()
let saveTimer:number|undefined
let near:TargetPoint|undefined
const routeNotice=(message:string)=>{$('notice').textContent=message}
const FACE={sad:'╥ ╥',grumpy:'•̀ •́',worried:'◉ ◉',relieved:'⌣ ⌣',happy:'＾ ＾',pleased:'• ◡',proud:'• ◡',calm:'• •'}
const NPC_COLOR={tama:'#9acfe7',mame:'#94d4b3',sensei:'#c0b2e0'}
function persist(){
 if(saveTimer!==undefined){clearTimeout(saveTimer);saveTimer=undefined}
 write(STORAGE_KEY,JSON.stringify(save));lastSave=performance.now()
 $('save-status').textContent=storageAvailable?
  'Saved on this browser. World does not read or modify account progress, flashcards, exams, or study backups.':
  'Browser storage is unavailable. You can play this session, but World progress may not survive a reload. Regular study remains independent.'
}
function move(p:Position){
 save={...save,position:p}
 if(performance.now()-lastSave>850)persist()
 else if(saveTimer===undefined)saveTimer=window.setTimeout(persist,900)
}
function renderNearby(target=nearbyTarget(save.zone,save.position)){
 near=target
 const m=target?.id==='tama'||target?.id==='mame'||target?.id==='sensei'?MOOD_TEXT[mood(save.phase,target.id,reaction)]:undefined
 $('nearby-label').textContent=target?(m?'Conversation within reach':'Destination within reach'):'Explore to find someone'
 $('nearby-name').textContent=target?.label||'Walk closer to interact'
 $('nearby-mood').textContent=m?'Looks '+m:''
 const order=target?(prerequisite(save,target.id)??(reaction&&target.id===reaction.npc?reactionNotice(reaction):undefined)):undefined
 $('nearby-order').hidden=!order;$('nearby-order').textContent=order||''
 const btn=$<HTMLButtonElement>('interact');btn.disabled=!target;btn.innerHTML=target?(m?'Talk':'Interact')+' <kbd>E</kbd>':'Talk / interact <kbd>E</kbd>'
}
const steps=['Meet Tama','Help Mame','Find the right classroom','Attend the lesson','First day complete']
function updateHud(){
 $('zone-label').textContent=save.zone==='town'?'ひびき駅 · School neighborhood':'教室 · Inside the classroom'
 $('task').textContent=mission[save.phase]
 const current=PHASES.indexOf(save.phase)
 const index=current>=5?4:current>=3?3:current
 $('steps').replaceChildren(...steps.map((text,i)=>{
  const li=document.createElement('li')
  li.className=i<index||current===5?'done':i===index?'current':''
  const marker=document.createElement('span');marker.textContent=i<index||current===5?'✓':String(i+1)
  const label=document.createElement('span');label.textContent=text
  li.append(marker,label)
  if(i===index&&current!==5)li.setAttribute('aria-current','step')
  return li
 }))
 $('clue').hidden=current<2;$('clue-jp').textContent=current>=2?CLUE:''
 $('friends').replaceChildren(...([
  ['tama','Tama','Thoughtful station attendant','#9acfe7'],
  ['mame','Mame','Curious, easily surprised','#94d4b3'],
  ['sensei','Mochi-sensei','Patient, organized teacher','#c0b2e0'],
 ] as const).map(([id,name,trait,c])=>{
  const wrapper=document.createElement('div');wrapper.className='friend';wrapper.dataset.npc=id
  const currentMood=mood(save.phase,id,reaction)
  const blob=document.createElement('span');blob.className='friend-blob';blob.style.background=c;blob.textContent=FACE[currentMood];blob.setAttribute('aria-hidden','true')
  const info=document.createElement('div');const b=document.createElement('strong');b.textContent=name
  const detail=document.createElement('small');detail.textContent=trait
  const emotion=document.createElement('span');emotion.className='mood-tag';emotion.textContent=MOOD_TEXT[currentMood];emotion.dataset.mood=currentMood
  info.append(b,detail,emotion);wrapper.append(blob,info);return wrapper
 }))
 const unlocked = current>=5?NOTES:NOTES.slice(0,current===4?4:current>=3?3:current)
 $('journal-intro').textContent=unlocked.length?'Expressions from your story. Open a note for meaning and context.':'Useful expressions will appear here as your story progresses.'
 $('notes').replaceChildren(...unlocked.map(note=>{
  const item=document.createElement('details');item.className='note'
  const title=document.createElement('summary');title.lang='ja';title.textContent=note.jp
  const level=document.createElement('small');level.textContent=note.label+(save.review.includes(note.key)?' · revisit suggested':'')
  const explain=document.createElement('p');explain.textContent=note.en+' · '+note.idn
  item.append(title,level,explain);return item
 }))
 $('recall').hidden=save.phase!=='complete'
 $('complete-banner').hidden=save.phase!=='complete'
 renderNearby()
 if(mode==='text')renderTextMap()
}
function renderTextMap(){
 $('text-map').hidden=false
 $('destinations').replaceChildren(...MAP[save.zone].targets.map(point=>{
  const b=document.createElement('button');b.className='destination'
  b.type='button';b.dataset.target=point.id
  const close=nearbyTarget(save.zone,save.position)?.id===point.id
  b.textContent=close?'Here · '+point.label:'Walk to '+point.label
  b.setAttribute('aria-pressed',String(close))
  b.onclick=()=>{
   const p=walkToTarget(save.zone,point.id)
   if(!p)return
   save={...save,position:p};persist();renderTextMap();renderNearby();routeNotice('You walked to '+point.label+'.')
   $<HTMLButtonElement>('interact').focus({preventScroll:true})
  }
  return b
 }))
}
function applyMode(next:'3d'|'text'|'loading'){
 mode=next;dialog.dataset.worldMode=next
 $('viewport').hidden=next==='text';$('text-map').hidden=next!=='text'
 $('controls').hidden=next==='text';$<HTMLInputElement>('reduce-motion').disabled=next==='text'
 $('mode-3d').setAttribute('aria-pressed',String(next!=='text'));$('mode-text').setAttribute('aria-pressed',String(next==='text'))
 $<HTMLButtonElement>('mode-3d').disabled=next==='loading'
 $('metrics').textContent=''
}
function textMode(explicit=false,message=''){
 generation++
 stopMovement();scene?.dispose();scene=undefined
 if(explicit){preferredMode='text';write(MODE_KEY,preferredMode)}
 applyMode('text');renderTextMap();renderNearby()
 if(message)routeNotice(message+(reaction?' '+reactionNotice(reaction):''))
}
async function enter3d(explicit=false){
 if(scene||mode==='3d')return
 const mine=++generation
 if(explicit){preferredMode='3d';write(MODE_KEY,preferredMode)}
 applyMode('loading')
 $('viewport').replaceChildren(Object.assign(document.createElement('div'),{className:'loading',textContent:'Preparing your little town…'}))
 try{
  const {WorldScene}=await import('./scene')
  if(mine!==generation)return
  const candidate=new WorldScene($('viewport'),save,{
   position:move,nearby:renderNearby,interact:runInteraction,
   unavailable:()=>{if(mine===generation)textMode(false,'3D is unavailable on this device. Continue the same story using text view.')},
   metrics:(p50,p95,scale,calls)=>{$('metrics').textContent='Frame p50 '+p50.toFixed(1)+'ms · p95 '+p95.toFixed(1)+'ms · scale '+scale.toFixed(2)+'×';$('metrics').title='Local frame intervals · '+calls+' draw calls; not a device benchmark'}
  },reduce.checked)
  if(mine!==generation){candidate.dispose();return}
  scene=candidate
  scene.setReaction(reaction)
  if(dialog.open)scene.setPaused(true)
  applyMode('3d');if(dialog.open)frameConversation();renderNearby();routeNotice(reaction?reactionNotice(reaction):'You are ready to explore. Use movement controls, or switch to text view at any time.')
  if(explicit)scene.focus()
 }catch{
  if(mine===generation)textMode(false,'3D could not start. You can complete the same adventure in text view.')
 }
}
function applyOutcome(result:ReturnType<typeof interact>){
 reaction=reactionAfter(reaction,result)
 save=result.save
 persist()
 scene?.setSave(save);scene?.setReaction(reaction)
 updateHud()
 if(result.feedback)routeNotice(result.feedback)
 else if(result.dialogue)routeNotice(mission[save.phase])
 if(result.dialogue)showDialogue(result.dialogue,result.feedback||'')
 else if(dialog.open)closeConversation()
}
function runInteraction(){
 if(dialog.open)return
 const target=nearbyTarget(save.zone,save.position)
 if(!target){routeNotice('Walk closer before interacting.');return}
 applyOutcome(interact(save,target.id))
}
function conversationTarget(){
 const target=nearbyTarget(save.zone,save.position),npc=activeDialogue?DIALOGUES[activeDialogue].npc:undefined
 return target&&npc===target.id?target:undefined
}
function frameConversation(){
 if(!scene)return
 const target=conversationTarget(),canvas=$('viewport').querySelector('canvas')
 let inset=0
 if(target&&canvas&&dialog.open&&mode==='3d'&&window.innerWidth>=1000){
  const view=canvas.getBoundingClientRect(),card=dialog.getBoundingClientRect()
  if(view.width&&card.left>view.left&&card.left<view.right&&card.top<view.bottom&&card.bottom>view.top)inset=(view.right-card.left)/view.width
 }
 scene.setConversationTarget(target,inset)
}
function showDialogue(id:keyof typeof DIALOGUES,message:string){
 const isRetry=dialog.open&&activeDialogue===id&&!!message
 const d=DIALOGUES[id];activeDialogue=id
 dialog.dataset.worldMode=mode
 $('speaker-title').textContent=d.speaker
 // A wrong-door environmental clue can show Mame's contextual reaction
 // without pretending Mame is the speaker at the door itself.
 const faceNpc=d.npc??(id==='door-a'&&reaction?.mood==='grumpy'?reaction.npc:undefined)
 const currentMood=faceNpc?mood(save.phase,faceNpc,reaction):undefined
 $('dialogue-mood').textContent=currentMood?(d.npc?'Looks ':'Mame looks ')+MOOD_TEXT[currentMood]:'Story clue'
 const face=$('dialogue-face');face.hidden=!faceNpc;face.textContent=currentMood?FACE[currentMood]:''
 if(faceNpc)face.style.background=NPC_COLOR[faceNpc]
 $('dialogue-jp').textContent=d.jp;$('dialogue-reading').textContent=d.reading
 $('dialogue-hint').textContent=d.hint;$('dialogue-en').textContent='EN · '+d.en;$('dialogue-idn').textContent='ID · '+d.idn
 $('dialogue-feedback').textContent=message
 // Preserve expanded aids on a retry; close them on a genuinely new dialogue.
 if(!isRetry)$<HTMLDetailsElement>('aid').open=false
 $('dialogue-options').replaceChildren(...(d.choices||[]).map(c=>{
  const b=document.createElement('button');b.type='button';b.lang='ja';b.textContent=c.jp
  b.dataset.choice=c.id
  b.onclick=()=>applyOutcome(answer(save,id,c.id))
  return b
 }))
 $('typed-form').hidden=!d.typed
 if(!isRetry)$<HTMLInputElement>('typed-answer').value=''
 $('continue-dialogue').textContent=d.choices?'Pause conversation':'Continue exploring'
 if(!dialog.open){
  lastFocused=document.activeElement instanceof HTMLElement?document.activeElement:null
  stopMovement();scene?.setPaused(true);dialog.showModal();frameConversation()
  $('speaker-title').focus({preventScroll:true})
 }else if(message){
  frameConversation()
  // Feedback is live; focus the first answer so keyboard users can retry.
  const first=$('dialogue-options').querySelector<HTMLButtonElement>('button')
  first?.focus({preventScroll:true})
 }else{frameConversation();$('speaker-title').focus({preventScroll:true})}
}
$('typed-form').addEventListener('submit',event=>{
 event.preventDefault()
 if(!activeDialogue||!DIALOGUES[activeDialogue].typed)return
 const input=$<HTMLInputElement>('typed-answer')
 if(!input.value.trim()){
  $('dialogue-feedback').textContent='Type a reply, or choose a reviewed example.'
  input.focus();return
 }
 applyOutcome(answer(save,activeDialogue,input.value,true))
})
function finishConversation(restoreFocus:boolean){
 const previous=lastFocused
 lastFocused=null;activeDialogue=undefined;scene?.setConversationTarget(undefined);scene?.setPaused(false);renderNearby()
 if(!restoreFocus)return
 if(previous?.isConnected&&!previous.hidden&&previous.getClientRects().length&&!(previous instanceof HTMLButtonElement&&previous.disabled))previous.focus({preventScroll:true})
 else if(mode==='3d')scene?.focus()
 else if(!$<HTMLButtonElement>('interact').disabled)$('interact').focus({preventScroll:true})
 else $('mode-text').focus({preventScroll:true})
}
function closeConversation(){
 if(!dialog.open)return
 // Native close events are queued. Finish and restore focus synchronously so
 // a stale close cannot steal focus from a new editor or unpause a reopened modal.
 dialog.close();finishConversation(true)
}
$('continue-dialogue').onclick=closeConversation
$('close-dialogue').onclick=closeConversation
dialog.addEventListener('cancel',event=>{event.preventDefault();closeConversation()})
dialog.addEventListener('close',()=>{
 if(dialog.open||activeDialogue===undefined)return
 // Backstop for external/native closure, without stealing any newer focus.
 const focused=document.activeElement
 finishConversation(!focused||focused===document.body||dialog.contains(focused))
})
$('interact').onclick=runInteraction
$('mode-3d').onclick=()=>enter3d(true)
$('mode-text').onclick=()=>textMode(true,'Text view selected. You can walk to each destination and complete the same mission.')
reduce.onchange=()=>scene?.setReducedMotion(reduce.checked)
$('turn-left').onclick=()=>scene?.rotate(Math.PI/6)
$('turn-right').onclick=()=>scene?.rotate(-Math.PI/6)
$('zoom-in').onclick=()=>scene?.adjustZoom(-.65)
$('zoom-out').onclick=()=>scene?.adjustZoom(.65)
$('celebrate').onclick=()=>scene?.celebrate()
$('restart').onclick=()=>{
 if(!confirm('Restart only this Hibiki World mission? Your regular Hibiki progress is not affected.'))return
 reaction=undefined;stopMovement();save=initialSave();persist();scene?.setSave(save,true);scene?.setReaction(reaction);updateHud();routeNotice('A fresh first day begins at the station.')
}
type Control='forward'|'backward'|'left'|'right'|'run'
const releasePads:(()=>void)[]=[]
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-control]')){
 const control=button.dataset.control as Control
 let timer:number|undefined,pressedScene:WorldScene|undefined,activePointer:number|undefined
 const source='pad:'+control
 const press=()=>{pressedScene=scene;pressedScene?.setControl(control,true,source);button.classList.add('held')}
 const release=()=>{
  if(timer!==undefined){clearTimeout(timer);timer=undefined}
  pressedScene?.setControl(control,false,source);pressedScene=undefined
  const pointer=activePointer;activePointer=undefined
  if(pointer!==undefined&&button.hasPointerCapture(pointer)){try{button.releasePointerCapture(pointer)}catch{/* Pointer already canceled. */}}
  button.classList.remove('held')
 }
 releasePads.push(release)
 button.addEventListener('pointerdown',event=>{
  if(activePointer!==undefined)return
  event.preventDefault();release();activePointer=event.pointerId;button.setPointerCapture(event.pointerId);press()
 })
 const releasePointer=(event:PointerEvent)=>{if(event.pointerId===activePointer)release()}
 button.addEventListener('pointerup',releasePointer);button.addEventListener('pointercancel',releasePointer);button.addEventListener('lostpointercapture',releasePointer)
 button.addEventListener('click',event=>{
  if(event.detail!==0)return
  release();press();timer=window.setTimeout(release,220)
 })
}
const keys:Record<string,Control>={w:'forward',arrowup:'forward',s:'backward',arrowdown:'backward',a:'left',arrowleft:'left',d:'right',arrowright:'right',shift:'run'}
// E is a world action, not a movement key. Native focus on a journal summary,
// link, checkbox or button must not silently disable it. Preserve text editing,
// IME composition and OS/browser shortcuts (including macOS Command+E).
const editing=(target:EventTarget|null)=>target instanceof HTMLElement&&(
 target.isContentEditable||!!target.closest('textarea,select,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=range])'))
window.addEventListener('keydown',e=>{
 if(dialog.open||e.defaultPrevented||e.isComposing||e.keyCode===229||e.metaKey||e.ctrlKey||e.altKey||editing(e.target))return
 const key=e.key.toLowerCase()
 if(key==='e'&&(mode==='3d'||mode==='text')){
  e.preventDefault();if(!e.repeat)runInteraction();return
 }
 if(mode!=='3d')return
 // Letter controls remain usable after clicking a HUD control or opening a
 // note. Leave native arrow-key navigation on interactive elements intact.
 if(key.startsWith('arrow')&&e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,button,a,summary,[contenteditable]')&&!e.target.closest('#interact,#controls,.world-target-cue'))return
 const control=keys[key]
 if(control){if(key!=='shift')e.preventDefault();if(!e.repeat)scene?.setControl(control,true,'key:'+(e.code||key))}
 else if(key==='q'||key==='r'){e.preventDefault();if(!e.repeat)scene?.rotate(key==='q'?Math.PI/6:-Math.PI/6)}
 else if((key==='+'||key==='='||key==='-')&&e.target instanceof HTMLElement&&e.target.closest('canvas,#controls')){e.preventDefault();if(!e.repeat)scene?.adjustZoom(key==='-'?.65:-.65)}
})
window.addEventListener('keyup',e=>{const control=keys[e.key.toLowerCase()];if(control)scene?.setControl(control,false,'key:'+(e.code||e.key.toLowerCase()))})
function stopMovement(){
 scene?.clearControls();releasePads.forEach(release=>release())
}
window.addEventListener('blur',stopMovement)
document.addEventListener('visibilitychange',()=>{scene?.resetClock();if(document.hidden){stopMovement();persist()}})
window.addEventListener('resize',()=>{if(dialog.open)frameConversation()})
window.addEventListener('pagehide',()=>{stopMovement();persist();generation++;scene?.dispose(false);scene=undefined})
// A page retained in the back-forward cache must restart its renderer on restoration.
window.addEventListener('pageshow',event=>{
 if(!event.persisted)return
 // A cached page can retain an open modal as well as the DOM. Discard its
 // transient portrait and dialogue before resetting the session reaction.
 if(dialog.open)closeConversation()
 else if(activeDialogue!==undefined)finishConversation(false)
 reaction=undefined;updateHud();routeNotice(mission[save.phase])
 if(preferredMode==='text')textMode();else{applyMode('loading');enter3d()}
})
persist();updateHud()
if(preferredMode==='text')textMode();else enter3d()

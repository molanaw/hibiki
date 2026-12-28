import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {transform,build} from 'esbuild'
import {fileURLToPath} from 'node:url'
// quest.ts is deliberately pure and has no world-renderer/browser imports.
const {code} = await transform(await readFile(new URL('../src/world/quest.ts',import.meta.url),'utf8'),{loader:'ts',format:'esm'})
const q=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
function walk(s,id){
 const p=q.walkToTarget(s.zone,id)
 assert.ok(p)
 assert.equal(q.nearbyTarget(s.zone,p)?.id,id)
 return {...s,position:p}
}
function meet(s,id){return q.interact(walk(s,id),id)}
test('invalid and older world state recovers; no invalid geometry or premature classroom',()=>{
 for (const invalid of [null,'oops','{}','{"version":2}']) assert.deepEqual(q.parseSave(invalid),q.initialSave())
 const bad={version:1,phase:'orientation',zone:'classroom',position:{x:0,z:-9,yaw:0},review:['arrangement','made-up']}
 const parsed=q.parseSave(JSON.stringify(bad))
 assert.equal(parsed.zone,'town');assert.ok(q.validPosition(parsed.zone,parsed.position.x,parsed.position.z))
 assert.deepEqual(parsed.review,['arrangement'])
 assert.equal(q.STORAGE_KEY,'hibiki-world:guest:v1')
})
test('bounds, obstacles and axis movement prevent tunnelling in both zones',()=>{
 for(const zone of ['town','classroom']){
  const p=q.SPAWN[zone]
  for(const [dx,dz] of [[40,0],[-40,0],[0,40],[0,-40],[30,30],[-40,-40]]) {
   const next=q.movePosition(zone,p,dx,dz)
   assert.ok(q.validPosition(zone,next.x,next.z))
  }
  for(const b of q.MAP[zone].obstacles)assert.equal(q.validPosition(zone,b.x,b.z),false)
  for(const t of q.MAP[zone].targets)assert.ok(q.walkToTarget(zone,t.id))
 }
})
test('first-day exploration, emotional progression, retry and one completion',()=>{
 let s=q.initialSave()
 assert.equal(q.mood(s.phase,'tama'),'calm')
 assert.equal(q.mood(s.phase,'mame'),'worried')
 assert.equal(q.interact(s,'door-b').dialogue,undefined)
 assert.equal(meet(s,'door-b').dialogue,'door-orientation')
 const earlyMame=walk(s,'mame')
 const gated=q.interact(earlyMame,'mame')
 assert.equal(gated.dialogue,'mame-orientation')
 assert.match(gated.feedback,/Meet Tama/)
 assert.deepEqual(gated.save,earlyMame)
 assert.equal(q.DIALOGUES[gated.dialogue].choices,undefined)
 assert.equal(q.interact(s,'mame').dialogue,undefined)
 s=meet(s,'tama').save
 let o=q.answer(s,'tama-intro','other')
 assert.equal(o.save.phase,'orientation');assert.match(o.feedback,/valid/);assert.deepEqual(o.save.review,['orientation'])
 o=q.answer(o.save,'tama-intro','yes-school');s=o.save
 assert.equal(s.phase,'help-mame');assert.equal(q.mood(s.phase,'tama'),'pleased')
 s=meet(s,'mame').save
 o=q.answer(s,'mame-help','leave')
 assert.equal(o.save.phase,'help-mame');assert.equal(q.mood(o.save.phase,'mame'),'worried')
 o=q.answer(o.save,'mame-help','help');s=o.save
 assert.equal(s.phase,'find-door');assert.equal(q.mood(s.phase,'mame'),'relieved')
 assert.equal(o.dialogue,'mame-clue')
 o=meet(s,'door-a')
 assert.equal(o.dialogue,'door-a');assert.equal(o.save.phase,'find-door');assert.equal(o.save.zone,'town')
 assert.ok(o.save.review.includes('directions'))
 s=q.parseSave(JSON.stringify(o.save));assert.equal(s.phase,'find-door')
 s=meet(s,'door-b').save
 assert.equal(s.zone,'classroom');assert.equal(s.phase,'class-comprehension');assert.equal(q.mood(s.phase,'mame'),'happy')
 assert.equal(meet(s,'mame').dialogue,'mame-after')
 s=meet(s,'sensei').save
 o=q.answer(s,'sensei-first','library-ten')
 assert.equal(o.save.phase,'class-comprehension');assert.equal(q.mood(o.save.phase,'sensei'),'calm')
 s=q.answer(o.save,'sensei-first','library-nine').save;assert.equal(s.phase,'class-response')
 o=q.answer(s,'sensei-response','これは別の答えです。',true)
 assert.equal(o.save.phase,'class-response');assert.match(o.feedback,/cannot be evaluated/)
 const done=q.answer(o.save,'sensei-response','明日は９時に図書室で集まることになっています。',true)
 assert.equal(done.save.phase,'complete');assert.equal(q.mood(done.save.phase,'sensei'),'proud')
 assert.deepEqual(q.answer(done.save,'sensei-response','arranged').save,done.save)
 assert.deepEqual(q.parseSave(JSON.stringify(done.save)),done.save)
 s=meet(done.save,'exit').save;assert.equal(s.zone,'town');assert.equal(s.phase,'complete')
 s=meet(s,'door-b').save;assert.equal(s.zone,'classroom');assert.equal(s.phase,'complete')
 assert.equal(meet(s,'sensei').dialogue,'sensei-done')
 assert.deepEqual(q.initialSave(),{version:1,phase:'orientation',zone:'town',position:{x:0,z:6.4,yaw:0},review:[]})
})
test('reviewed variants normalize harmless spacing, punctuation and width, not wrong meaning',()=>{
 for(const reply of ['明日は 九時に 図書室に 集まることになっています。','９時に図書室で集まることになっています！','くじにとしょしつにあつまることになっています']){
  assert.equal(q.recognizesArrangement(reply),true,reply)
 }
 for(const reply of ['十時に図書室に集まることになっています','九時に教室に集まることになっています','九時に図書室に集まりたいです']){
  assert.equal(q.recognizesArrangement(reply),false,reply)
 }
})

test('follow camera clears the station canopy and other tall structures',()=>{
 const initial=q.SPAWN.town
 assert.equal(q.cameraSightClear('town',[0,.88,9.5],[0,4.6,15.7]),false,'the old default ray was blocked')
 for(const zone of ['town','classroom']){
  for(let x=-10;x<=10;x+=.5)for(let z=-10;z<=12;z+=.5){
   if(!q.validPosition(zone,x,z))continue
   for(let orbit=0;orbit<Math.PI*2;orbit+=Math.PI/4){
    const p={x,z,yaw:orbit},cam=q.cameraFor(zone,p,orbit)
    assert.ok(q.cameraPlayerClear(zone,p,cam),'blocked camera '+JSON.stringify({zone,p,cam}))
   }
  }
 }
 const opening=q.cameraFor('town',initial,0)
 assert.ok(q.cameraPlayerClear('town',initial,opening))
 assert.ok(q.cameraOpenSide('town',opening),'initial camera must stay in front of the station canopy')
})

test('every in-range NPC or door gives a dialogue or visible transition without skipping prerequisites',()=>{
 for(const phase of q.PHASES){
  for(const zone of ['town',...(q.PHASES.indexOf(phase)>=3?['classroom']:[])]){
   for(const target of q.MAP[zone].targets){
    const s=walk({...q.initialSave(),phase,zone},target.id)
    const o=q.interact(s,target.id)
    assert.ok(o.dialogue||o.feedback,`${phase} ${zone} ${target.id} silently ignored`)
    if(q.PHASES.indexOf(phase)<2){assert.equal(o.save.phase,phase);assert.equal(o.save.zone,'town')}
   }
  }
 }
})

test('mission order is explicit and flavor reactions are contextual, phase-bound and never persisted',()=>{
 let s=q.initialSave()
 for(const target of ['mame','door-a','door-b']){
  const at=walk(s,target),o=q.interact(at,target)
  assert.match(q.prerequisite(at,target),/Mission order.*Meet Tama/)
  assert.equal(o.feedback,q.prerequisite(at,target));assert.deepEqual(o.save,at)
  assert.equal(q.DIALOGUES[o.dialogue].choices,undefined)
 }
 const early=meet(s,'mame'),sad=q.reactionAfter(undefined,early)
 assert.equal(q.mood(s.phase,'mame',sad),'sad')
 assert.equal(q.mood(s.phase,'tama',sad),'calm')
 assert.equal(q.mood(q.parseSave(JSON.stringify(early.save)).phase,'mame'),'worried')
 assert.equal('reaction' in early.save,false)
 const retry=q.answer(s,'tama-intro','other')
 assert.equal(retry.reaction,undefined);assert.equal(q.reactionAfter(sad,retry),sad)
 const afterTama=q.answer(s,'tama-intro','yes-school');s=afterTama.save
 assert.equal(q.reactionAfter(sad,afterTama),undefined);assert.equal(q.mood(s.phase,'mame',sad),'worried')
 for(const target of ['door-a','door-b']){
  const at=walk(s,target),o=q.interact(at,target)
  assert.equal(o.dialogue,'door-locked');assert.match(o.feedback,/Mission order.*Help Mame/);assert.deepEqual(o.save,at)
 }
 const beforeHelp=meet(s,'mame');assert.equal(beforeHelp.dialogue,'mame-help')
 const wrongReply=q.answer(beforeHelp.save,'mame-help','leave');assert.equal(wrongReply.reaction,undefined)
 assert.equal(q.mood(wrongReply.save.phase,'mame'),'worried')
 s=q.answer(beforeHelp.save,'mame-help','help').save
 assert.equal(q.mood(s.phase,'mame'),'relieved')
 const wrongDoor=meet(s,'door-a'),grumpy=q.reactionAfter(undefined,wrongDoor)
 assert.equal(q.mood(wrongDoor.save.phase,'mame',grumpy),'grumpy');assert.match(wrongDoor.feedback,/not at you/)
 assert.equal(wrongDoor.save.phase,'find-door');assert.equal(wrongDoor.save.zone,'town');assert.equal('reaction' in wrongDoor.save,false)
 const recheck=meet(wrongDoor.save,'mame');assert.equal(recheck.dialogue,'mame-clue');assert.equal(q.reactionAfter(grumpy,recheck),undefined)
 const entered=meet(wrongDoor.save,'door-b');assert.equal(q.reactionAfter(grumpy,entered),undefined)
 assert.equal(q.mood(entered.save.phase,'mame',grumpy),'happy');assert.equal(entered.save.phase,'class-comprehension')
 assert.equal(meet(entered.save,'sensei').dialogue,'sensei-first')
})

const motionBundle=await build({entryPoints:[fileURLToPath(new URL('../src/world/motion.ts',import.meta.url))],bundle:true,format:'esm',platform:'node',write:false})
const m=await import('data:text/javascript;base64,'+Buffer.from(motionBundle.outputFiles[0].text).toString('base64'))
test('time-integrated walk/sprint is independent of frame rate and stops immediately on release',()=>{
 function simulate(hz,run=false){let p={...q.SPAWN.town},v=0;for(let i=0;i<hz;i++){const r=m.stepTravel('town',p,v,1,0,run,0,1/hz);p=r.position;v=r.speed}return {p,v}}
 for(const run of [false,true]){
  const slow=simulate(30,run),fast=simulate(120,run)
  assert.ok(Math.abs(slow.p.z-fast.p.z)<1e-6);assert.ok(Math.abs(slow.v-fast.v)<1e-6)
  assert.ok(slow.p.z<q.SPAWN.town.z);assert.ok(slow.v<=(run?m.RUN_SPEED:m.WALK_SPEED))
  const stopped=m.stepTravel('town',slow.p,slow.v,0,0,run,0,.16)
  assert.deepEqual(stopped.position,slow.p);assert.equal(stopped.speed,0);assert.equal(stopped.distance,0)
 }
 const first=m.stepTravel('town',q.SPAWN.town,0,1,0,false,0,1/60)
 assert.ok(first.distance>0&&first.distance<m.WALK_SPEED/60,'eased start must still move on first step')
 const slowing=m.stepTravel('town',q.SPAWN.town,m.RUN_SPEED,1,0,false,0,.10)
 assert.ok(slowing.speed>m.WALK_SPEED&&slowing.speed<m.RUN_SPEED)
 const diagonal=m.stepTravel('town',q.SPAWN.town,0,1,1,false,0,.16)
 const forward=m.stepTravel('town',q.SPAWN.town,0,1,0,false,0,.16)
 assert.ok(Math.abs(diagonal.distance-forward.distance)<1e-6,'diagonal must not sprint faster')
 assert.equal(m.boundedDelta(5),.16);assert.equal(m.boundedDelta(NaN),0)
})
test('bounded motion cannot tunnel; actual movement drives gait, not idle or collision time',()=>{
 let p={x:2.8,z:-7.75,yaw:0};assert.ok(q.validPosition('town',p.x,p.z))
 let velocity=m.RUN_SPEED
 for(let i=0;i<20;i++){let r=m.stepTravel('town',p,velocity,1,0,true,0,10);assert.ok(q.validPosition('town',r.position.x,r.position.z));p=r.position;velocity=r.speed}
 assert.ok(p.z>=-7.77);assert.equal(velocity,0)
 const gait=m.advanceGait(m.idleGait(),.3,.1);assert.ok(gait.weight>0&&gait.phase!==0)
 const stalled=m.advanceGait(gait,0,.1);assert.equal(stalled.phase,gait.phase);assert.ok(stalled.weight<gait.weight)
 let g=stalled;for(let i=0;i<20;i++)g=m.advanceGait(g,0,.16);assert.deepEqual(g,m.idleGait())
})
test('angle damping takes shortest path and zoom preserves safe camera sightlines across both zones',()=>{
 const a=Math.PI-.05,b=-Math.PI+.05,next=m.dampAngle(a,b,.1)
 assert.ok(Math.abs(m.wrapAngle(b-next))<.1)
 assert.equal(m.clampZoom(99),m.MAX_ZOOM);assert.equal(m.clampZoom(-1),m.MIN_ZOOM);assert.equal(m.clampZoom(NaN),m.DEFAULT_ZOOM)
 for(const zone of ['town','classroom'])for(let x=-10;x<=10;x+=1)for(let z=-10;z<=12;z+=1){
  if(!q.validPosition(zone,x,z))continue
  for(const zoom of [m.MIN_ZOOM,m.MAX_ZOOM])for(let angle=0;angle<Math.PI*2;angle+=Math.PI/4){const p={x,z,yaw:angle},cam=q.cameraFor(zone,p,angle,zoom);assert.ok(q.cameraPlayerClear(zone,p,cam),JSON.stringify({zone,p,cam,zoom}))}
 }
})
test('conversation orbit frames NPC and player from clear, separated sightlines',()=>{
 for(const zone of ['town','classroom'])for(const target of q.MAP[zone].targets.filter(t=>['mame','sensei','tama'].includes(t.id))){
  const p=q.walkToTarget(zone,target.id)
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
   const orbit=m.conversationOrbit(zone,p,target,yaw,m.DEFAULT_ZOOM),view=q.cameraFor(zone,p,orbit,4.6)
   assert.ok(q.cameraPlayerClear(zone,p,view));assert.ok(q.cameraSightClear(zone,[target.x,.9,target.z],view))
   const a=Math.atan2(view[0]-p.x,view[2]-p.z),spread=Math.abs((target.x-p.x)*Math.cos(a)-(target.z-p.z)*Math.sin(a))
   assert.ok(spread>.65,`${target.id} occluded behind Haru (${spread})`)
  }
 }
})

test('fresh steering tracks the rendered camera; held steering ignores automatic side recovery',()=>{
 let heading=m.steerHeading(undefined,0,0,true);assert.equal(heading.yaw,0)
 heading=m.steerHeading(heading,Math.PI,0,true);assert.equal(heading.yaw,0,'roof recovery must not reverse a held key')
 heading=m.steerHeading(heading,Math.PI,Math.PI/4,true);assert.ok(Math.abs(heading.yaw-Math.PI/4)<1e-8,'explicit orbit still changes held steering')
 heading=m.steerHeading(heading,Math.PI,Math.PI/4,false);assert.equal(heading,undefined)
 heading=m.steerHeading(heading,Math.PI,Math.PI/4,true);assert.ok(Math.abs(Math.abs(heading.yaw)-Math.PI)<1e-8)
})

const chatsBundle=await build({entryPoints:[fileURLToPath(new URL('../src/world/conversations.ts',import.meta.url))],bundle:true,format:'esm',platform:'node',write:false})
const chats=await import('data:text/javascript;base64,'+Buffer.from(chatsBundle.outputFiles[0].text).toString('base64'))
const speechBundle=await build({entryPoints:[fileURLToPath(new URL('../src/world/speech.ts',import.meta.url))],bundle:true,format:'esm',platform:'node',write:false})
const audio=await import('data:text/javascript;base64,'+Buffer.from(speechBundle.outputFiles[0].text).toString('base64'))
test('optional chat entry follows exact mission milestones and same physical proximity',()=>{
 for(const phase of q.PHASES){
  for(const npc of ['tama','mame','sensei']){
   const zone=npc==='sensei'?'classroom':'town',s=walk({...q.initialSave(),phase,zone},npc)
   const core=npc==='tama'?'tama-after':npc==='mame'?'mame-clue':'sensei-done'
   const allowed=npc==='tama'?phase!=='orientation':npc==='mame'?q.PHASES.indexOf(phase)>=2:phase==='complete'
   assert.equal(chats.chatUnlocked(s,npc),allowed)
   assert.equal(!!chats.chatStart(s,core),allowed)
   const far={...s,position:{...q.SPAWN[zone]}};assert.equal(chats.chatStart(far,core),undefined)
   assert.equal(chats.chatStart(s,'mame-orientation'),undefined)
  }
 }
 const early=walk(q.initialSave(),'mame');assert.equal(chats.chatAnswer(early,'mame-topic','habit'),undefined)
})
test('every authored chat has reviewed local content and a reachable ending without changing saves',()=>{
 const entries=[['tama','help-mame','town','tama-after'],['mame','find-door','town','mame-clue'],['sensei','complete','classroom','sensei-done']]
 const reached=new Set()
 for(const [npc,phase,zone,core] of entries){
  const s=walk({...q.initialSave(),phase,zone},npc),before=JSON.stringify(s)
  Object.freeze(s.position);Object.freeze(s.review);Object.freeze(s)
  const start=chats.chatStart(s,core)
  const visit=id=>{
   if(reached.has(id))return
   reached.add(id);const d=chats.CHATS[id]
   assert.equal(d.npc,npc);assert.ok(d.jp&&d.reading&&d.en&&d.idn&&d.hint&&d.mood)
   assert.ok(chats.speechText(d)&&!(/\s/.test(chats.speechText(d))))
   if(!d.choices){assert.equal(chats.chatAnswer(s,id,'anything'),undefined);return}
   const choices=new Set(d.choices.map(c=>c.id));assert.equal(choices.size,d.choices.length)
   let advancing=0
   for(const c of d.choices){
    const o=chats.chatAnswer(s,id,c.id,false,true);assert.ok(o);assert.equal('save' in o,false)
    if(o.dialogue!==id){advancing++;visit(o.dialogue)}else assert.ok(o.feedback)
   }
   assert.ok(advancing>0,'no path out of '+id)
   if(d.typed){for(const value of d.accepted){const o=chats.chatAnswer(s,id,value,true,true);assert.equal(o.dialogue,d.typedNext)}
    const unknown=chats.chatAnswer(s,id,'これは別の答えです。',true,true);assert.equal(unknown.dialogue,id);assert.match(unknown.feedback,/cannot be evaluated/)}
  }
  if(npc==='sensei')visit('rain-seat')
  visit(start);assert.equal(JSON.stringify(s),before)
 }
 assert.deepEqual([...reached].sort(),Object.keys(chats.CHATS).sort())
 const mame=walk({...q.initialSave(),phase:'find-door'},'mame')
 for(const v of ['毎晩、文法を復習したいです','毎晩、文法を復習することになっています'])assert.equal(chats.chatAnswer(mame,'mame-habit',v,true).dialogue,'mame-habit')
 const teacher=walk({...q.initialSave(),phase:'complete',zone:'classroom'},'sensei')
 assert.equal(chats.chatAnswer(teacher,'sensei-listen','gym-two'),undefined,'listening answer before listen/reveal must not advance')
 assert.equal(chats.chatAnswer(teacher,'sensei-listen','gym-two',false,true).dialogue,'sensei-plan')
 assert.equal(chats.chatAnswer(teacher,'sensei-plan','明後日は午後３時に体育館に集まることになっています',true).dialogue,'sensei-plan')
 assert.match(chats.speechText(chats.CHATS['sensei-listen']),/あさってはごごにじにたいいくかんに/)
})
function fakeSpeech(voices=[]){
 const observed=[],utterances=[],listeners=new Set(),pending=new Map();let cancels=0,nextTimer=0,throwSpeak=false,throwCancel=false
 const engine={getVoices:()=>voices,speak:u=>{if(throwSpeak)throw Error('device blocked');utterances.push({u,start:u.onstart,end:u.onend,error:u.onerror})},cancel:()=>{cancels++;if(throwCancel)throw Error('device cancel failed')},addEventListener:(_,f)=>listeners.add(f),removeEventListener:(_,f)=>listeners.delete(f)}
 const clock={set:(f,ms)=>{const id=++nextTimer;pending.set(id,{f,ms});return id},clear:id=>pending.delete(id)}
 const controller=new audio.WorldSpeech(engine,text=>({text}),s=>observed.push(s),clock)
 return {controller,engine,utterances,observed,pending,listeners,changeVoices:list=>{voices=list;listeners.forEach(f=>f())},get cancels(){return cancels},fail:()=>{throwSpeak=true},failCancel:value=>{throwCancel=value}}
}
const EN={lang:'en-US',name:'English',localService:true,default:true},REMOTE={lang:'ja-JP',name:'Remote Japanese',localService:false,default:true},LOCAL={lang:'ja-JP',name:'Local Japanese',localService:true,default:false}
test('speech explicitly requests only Japanese device voice, prioritizes local, safely replays and cancels',()=>{
 const f=fakeSpeech([EN]),c=f.controller
 assert.equal(c.state.kind,'no-voice');assert.equal(c.play('こんにちは','normal'),false);assert.equal(f.utterances.length,0)
 f.changeVoices([EN,REMOTE,LOCAL]);assert.equal(c.state.kind,'ready');assert.equal(f.utterances.length,0,'voiceschanged cannot autoplay')
 assert.equal(c.play('こんにちは','slow'),true);const old=f.utterances[0]
 assert.equal(old.u.voice,LOCAL);assert.equal(old.u.rate,.76);assert.equal(old.u.lang,'ja-JP');assert.equal(old.u.text,'こんにちは');assert.equal(c.state.kind,'requested')
 old.start();assert.equal(c.state.kind,'speaking')
 assert.equal(c.play('ありがとう','normal'),true);const fresh=f.utterances[1];assert.equal(f.cancels,1);assert.equal(fresh.u.rate,1)
 old.end();old.error();assert.equal(c.state.kind,'requested','old callback changed replacement playback')
 fresh.start();assert.equal(c.state.kind,'speaking');c.stop();assert.equal(f.cancels,2);assert.equal(c.state.kind,'stopped')
 fresh.end();assert.equal(c.state.kind,'stopped');assert.equal(f.pending.size,0)
 c.reset();assert.equal(c.state.kind,'ready');c.play('こんにちは','normal');f.utterances[2].start();f.utterances[2].end();assert.equal(c.state.kind,'finished');assert.equal(f.cancels,2,'normal completion canceled an unrelated queue')
 c.dispose();assert.equal(f.listeners.size,0);assert.equal(c.play('こんにちは','normal'),false)
})
test('speech no-API, delayed voices, error, timeout, stop/reset and late callbacks stay fail-safe',()=>{
 const states=[],absent=new audio.WorldSpeech(undefined,undefined,s=>states.push(s));assert.equal(absent.state.kind,'unsupported');assert.equal(absent.play('あ','normal'),false)
 const f=fakeSpeech([]),c=f.controller;assert.equal(c.state.kind,'no-voice');f.changeVoices([REMOTE]);assert.equal(c.state.kind,'ready');assert.equal(f.utterances.length,0)
 c.play('あさってはごごにじ','normal');const first=f.utterances[0];first.error();assert.equal(c.state.kind,'error');assert.equal(f.pending.size,0)
 c.play('あ','normal');const timed=f.utterances[1];assert.ok(f.pending.size===1);[...f.pending.values()][0].f();assert.equal(c.state.kind,'error');timed.end();assert.equal(c.state.kind,'error')
 c.play('あ','normal');const stale=f.utterances[2];c.reset();assert.equal(c.state.kind,'ready');stale.start();assert.equal(c.state.kind,'ready')
 f.fail();assert.equal(c.play('あ','normal'),false);assert.equal(c.state.kind,'error');assert.equal(c.busy,false)
 assert.equal(audio.preferredJapaneseVoice([EN]),undefined);assert.equal(audio.preferredJapaneseVoice([EN,REMOTE,LOCAL]),LOCAL)
 c.dispose()
})

test('device completion without confirmed onset is not a listening success; story mood and optional speaker mood compose per NPC',()=>{
 const f=fakeSpeech([LOCAL]),c=f.controller;c.play('こんにちは','normal');f.utterances[0].end();assert.equal(c.state.kind,'error')
 const phase='find-door',grumpy={npc:'mame',mood:'grumpy',phase},chat={npc:'tama',mood:'calm',phase}
 assert.equal(q.mood(phase,'mame',grumpy,chat),'grumpy');assert.equal(q.mood(phase,'tama',grumpy,chat),'calm')
 assert.equal(q.mood(phase,'tama',grumpy),'pleased');assert.equal(q.mood(phase,'mame',grumpy),'grumpy');c.dispose()
})

test('speech has a prompt onset watchdog and will not replace voice when native cancel fails',()=>{
 const f=fakeSpeech([LOCAL]),c=f.controller;c.play('こんにちは','normal')
 assert.equal([...f.pending.values()][0].ms,8000)
 const old=f.utterances[0];old.start();assert.ok([...f.pending.values()][0].ms>=12000)
 f.failCancel(true);assert.equal(c.play('ありがとう','normal'),false);assert.equal(c.state.kind,'cancel-error');assert.equal(f.utterances.length,1);assert.equal(c.busy,true)
 old.end();assert.equal(c.state.kind,'cancel-error');c.stop();assert.equal(c.state.kind,'cancel-error')
 f.failCancel(false);c.stop();assert.equal(c.state.kind,'stopped');assert.equal(c.busy,false)
 c.play('ありがとう','normal');const delayed=f.utterances[1];[...f.pending.values()][0].f();assert.equal(c.state.kind,'error');delayed.start();assert.equal(c.state.kind,'error');c.dispose()
})

test('Class B requires completion and a teacher visit, including replay and every reply',()=>{
 for(const phase of q.PHASES){
  const near=walk({...q.initialSave(),phase,zone:'classroom'},'sensei')
  for(const s of [near,{...near,position:q.SPAWN.classroom}]){
   const allowed=s===near&&phase==='complete'
   for(const id of ['sensei-done','rain-recap'])assert.equal(chats.lessonAvailable(s,id),allowed)
   for(const id of ['sensei-listen','rain-habit','mame-after'])assert.equal(chats.lessonAvailable(s,id),false)
   for(const [id,answer,next] of [['rain-seat','seat','rain-check'],['rain-check','forecast','rain-pack'],['rain-pack','umbrella','rain-habit'],['rain-habit','habit','rain-recap']]){
    assert.equal(chats.chatAnswer(s,id,answer)?.dialogue,allowed?next:undefined)
   }
  }
 }
})

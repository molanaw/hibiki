import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {transform} from 'esbuild'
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

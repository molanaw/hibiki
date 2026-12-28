import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'

// Exercise the shipped classic script's pure planner without booting Firebase or the DOM.
const script=readFileSync(new URL('../public/practice.js',import.meta.url),'utf8')
const plan=Function(script.slice(script.indexOf('function studyQueue('),script.indexOf('function list('))+';return studyQueue')()
const seed=n=>()=>((n=(1664525*n+1013904223)>>>0)/2**32)
const deck=Array.from({length:84},(_,i)=>[String(3+i%2),+(i>=44)])
const now=Date.UTC(2026,1,1)
const saved=(ms,state=2)=>({due:new Date(now+ms).toISOString(),state})
const run=(cards={},level='',kind=0,used=0,extra=false,rng=seed(1))=>
 plan(deck,cards,level,kind,used,extra,now,rng)
const sorted=ids=>ids.slice().sort((a,b)=>a-b)

test('due timestamps dominate across learning, review and relearning, only peers move',()=>{
 const cards={0:saved(0,3),1:saved(-500),2:saved(-500),3:saved(-1,1),4:saved(1,3),44:saved(-900)}
 const snapshot=structuredClone(cards)
 const orders=new Set()
 for(let n=1;n<=30;n++){
   const ids=run(cards,'',0,10,false,seed(n*1000))
   assert.deepEqual(sorted(ids.slice(0,2)),[1,2])
   assert.deepEqual(ids.slice(2),[3,0])
   orders.add(ids.join())
 }
 assert.equal(orders.size,2)
 assert.deepEqual(run(cards,'3',0,10),[2,0])
 assert.deepEqual(run(cards,'',1,2),[44])
 assert.deepEqual(cards,snapshot)
 assert.ok(plan(deck,cards,'',0,10,false,now+1,seed(1)).includes(4))
})

test('caps, extra, level fallback, topic, summary and mixed restart',()=>{
 for(const k of [0,1])for(const level of ['','3','4'])for(const extra of [true,false]){
   for(let used=0;used<=12;used++){
     const ids=run({},level,k,used,extra)
     assert.equal(ids.length,extra?5:Math.max(0,[10,2][k]-used))
     assert.equal(new Set(ids).size,ids.length)
     ids.forEach((id,i)=>assert.deepEqual(deck[id],[level||String(3+(used+i)%2),k]))
     assert.equal(ids.length,run({},level,k,used,extra,null).length)
   }
 }
 const cards=Object.fromEntries(deck.map((_,i)=>[i,saved(1)]).filter(([i])=>i!==0&&i!==2))
 assert.deepEqual(sorted(run(cards)),[0,2])
 assert.deepEqual(run(cards,'4'),[])
})

test('fixed groups drain even with restarts and adversarial draws',()=>{
 assert.deepEqual(run(),run())
 assert.notDeepEqual(run(),run({},'',0,0,false,seed(100)))
 for(const random of [()=>0,()=>0.999,seed(902)]){
   const cards={}
   for(let i=0;i<44;i++){
     const ids=run(cards,'',0,i%10,false,random)
     assert.equal(ids.length,Math.min(44-i,10-i%10))
     assert.equal(new Set(ids).size,ids.length)
     assert.ok(ids.every(id=>!cards[id]&&id<44))
     assert.equal(Math.floor(ids[0]/20),Math.floor(i/20))
     cards[ids[0]]=saved(1)
   }
   assert.deepEqual(run(cards),[])
 }
})

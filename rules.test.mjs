import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {doc,getDoc,setDoc} from 'firebase/firestore'
import assert from 'node:assert/strict'
const e=await initializeTestEnvironment({projectId:'demo-hibiki'})
try{
 const ref=u=>doc((u?e.authenticatedContext(u):e.unauthenticatedContext()).firestore(),'users/a/sixCards/764')
 const data={at:Date.now(),card:{due:new Date().toISOString(),last_review:new Date().toISOString(),stability:1,difficulty:6,reps:1,state:1}}
 await assertSucceeds(setDoc(ref('a'),data))
 assert.deepEqual((await getDoc(ref('a'))).data(),data)
 await assertFails(getDoc(ref('b')))
 await assertFails(getDoc(ref(null)))
 await assertFails(setDoc(ref('b'),data))
 await assertFails(setDoc(ref('a'),{...data,at:data.at-1}))
 await assertFails(setDoc(ref('a'),{at:data.at}))
 const progress=u=>doc((u?e.authenticatedContext(u):e.unauthenticatedContext()).firestore(),'users/a/progress/six')
 const sample={origin:'2026-12-28',days:{},level:'3',exams:{},results:{},latest:{}}
 await assertSucceeds(setDoc(progress('a'),sample))
 await assertSucceeds(setDoc(progress('a'),{exams:{B:{answers:{1:2}}},results:{10:1}},{merge:true}))
 assert.equal((await getDoc(progress('a'))).data().exams.B.answers[1],2)
 await assertFails(getDoc(progress('b')))
 await assertFails(getDoc(progress(null)))
 await assertFails(setDoc(progress('b'),sample))
 await assertFails(setDoc(progress('a'),{...sample,exams:{G:{}}}))
 await assertFails(setDoc(progress('a'),{...sample,level:'N1'}))
 console.log('PASS')
}finally{await e.cleanup()}

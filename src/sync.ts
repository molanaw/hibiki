import {initializeApp} from 'firebase/app'
import {getAuth,GoogleAuthProvider,onAuthStateChanged,signInWithPopup,signOut} from 'firebase/auth'
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,onSnapshot,setDoc,deleteField,increment,waitForPendingWrites,type DocumentData} from 'firebase/firestore'
import type {Progress,State} from './model'
export type Session={email?:string,label:string,action?:()=>void}
function profile({days,origin,level,results,latest,exams}:State):Progress{
 return structuredClone({days,origin,level,results,latest,exams})
}
// Merge only changed leaves, including individual answer keys. Empty maps
// must not overwrite maps on other devices.
function delta(prev:DocumentData,next:DocumentData,path=''):DocumentData{
 const out:DocumentData={}
 for(const k of Object.keys(prev)) if(!(k in next))out[k]=deleteField()
 for(const [k,v] of Object.entries(next)){
  const old=prev[k]
  if(JSON.stringify(old)===JSON.stringify(v))continue
  if(v && typeof v==='object'&&!Array.isArray(v)&&old){
   const change=delta(old,v,path+'/'+k)
   if(Object.keys(change).length)out[k]=change
  }else if(path.startsWith('/days/')&&k==='total')out[k]=increment(v-(old||0))
  else out[k]=v
 }
 return out
}
export async function connect(update:(s:Session)=>void){
 const res=await fetch('/__/firebase/init.json')
 const app=initializeApp(await res.json())
 const auth=getAuth(app)
 const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})
 const engine=window.study
 let stop=()=>{}
 onAuthStateChanged(auth,user=>{
  stop()
  window.syncStudy=undefined
  engine.open(user?.uid)
  if(!user){
   const login=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>update({label:e.code,action:login}))
   update({label:'Lokal',action:login})
   return
  }
  let active=true,failed=false
  const logout=async()=>{
   if(!navigator.onLine)return report('Hubungkan internet sebelum keluar')
   await waitForPendingWrites(db)
   await signOut(auth)
  }
  function report(label:string){if(active)update({email:user?.email||'Google',label,action:logout})}
  function fail(e:{code:string}){failed=true;report('Gagal sinkron · '+e.code)}
  const cards=collection(db,'users',user.uid,'sixCards')
  const ref=doc(db,'users',user.uid,'progress','six')
  let prev=profile(engine.state)
  const seen=new Map(Object.entries(engine.state.cards).map(([id,c])=>[id,String(c.last_review)]))
  let initialized=false
  const flags=['memuat','memuat']
  function status(i:number,meta:{hasPendingWrites:boolean,fromCache:boolean}){
   flags[i]=meta.hasPendingWrites?'menunggu upload':meta.fromCache?'cache':''
   if(!failed)report(flags.find(Boolean)||'tersinkron')
  }
  report('memuat')
  const unCards=onSnapshot(cards,{includeMetadataChanges:true},snapshot=>{
   if(!active)return
   for(const ch of snapshot.docChanges()){
    const id=ch.doc.id,c=ch.doc.data().card
    engine.state.cards[id]=c
    seen.set(id,String(c.last_review))
   }
   if(snapshot.docChanges().length)engine.refresh()
   status(0,snapshot.metadata)
  },fail)
  const unProgress=onSnapshot(ref,{includeMetadataChanges:true},snap=>{
   if(!active)return
   if(!initialized&&!snap.exists()&&snap.metadata.fromCache){status(1,snap.metadata);return}
   const remote=snap.data() as Progress|undefined
   if(!initialized){
    initialized=true
    if(!remote)setDoc(ref,prev).catch(fail)
   }
   if(remote&&JSON.stringify(remote)!==JSON.stringify(prev)){
    Object.assign(engine.state,remote)
    prev=profile(engine.state)
    engine.refresh()
   }
   status(1,snap.metadata)
  },fail)
  window.syncStudy=()=>{
   const s=engine.state
   for(const [id,c] of Object.entries(s.cards)){
    if(seen.get(id)===String(c.last_review))continue
    seen.set(id,String(c.last_review))
    const card=JSON.parse(JSON.stringify(c))
    setDoc(doc(cards,id),{card,at:Date.parse(card.last_review)}).catch(fail)
   }
   const next=profile(s)
   const patch=delta(prev,next)
   prev=next
   if(Object.keys(patch).length)setDoc(ref,patch,{merge:true}).catch(fail)
  }
  stop=()=>{active=false;unCards();unProgress()}
 })
}

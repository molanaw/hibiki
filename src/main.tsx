import {showMock} from './Mock'
import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {connect,type Session} from './sync'
import help from './help.html?raw'
let engine:Window["study"]
function App(){
 const [page,setPage]=useState('loading')
 const [,refresh]=useState(0)
 const [session,update]=useState<Session>({label:'Lokal'})
 useEffect(()=>{
  window.showDashboard=p=>{setPage(p||'home');refresh(n=>n+1)}
  Object.assign(window,{refreshDashboard:()=>refresh(n=>n+1)})
  engine.home()
  connect(update).catch(()=>update({label:'Mode lokal · login tersedia di Firebase Hosting'}))
 },[])
 function visit(fn:()=>void){setPage('practice');fn()}
 const s=engine.state
 return <>
 <header><button onClick={engine.home}>響　Hibiki</button>
 <select id="level" value={s.level} onChange={e=>engine.level(e.target.value)}>
 <option value="">N4 + N3</option><option value="4">Review N4</option><option value="3">Fokus N3</option></select></header>
 <div style={{textAlign:'center',marginBottom:12}}>
 <button disabled={!session.action} onClick={session.action}>{session.email?'Keluar':'Masuk Google'}</button>
 <small role="status">{session.email} {session.label}</small></div>
 {page==='home'&&<Dashboard visit={visit} mocks={()=>setPage('mock')}/>}
 {page==='mock'&&<Mocks select={id=>visit(()=>engine.selectExam(id))}/>}
 </>
}
function Mocks({select}:{select:(id:string)=>void}){
 const {scores}=engine.summary()
 return <><div className="hero"><small>JLPT N3　/　模試</small><h1>6 mock exams</h1><p>102 soal per set · 140 menit</p></div>
 <p>Timer tetap berjalan saat pindah set atau perangkat.</p>
 {Array.from('ABCDEF',id=>{
  const m=engine.state.exams[id]
  return <button className="row" key={id} onClick={()=>select(id)}><b>Mock {id}</b>
  <span>{!m?'Mulai':m.done?scores[id]+'/102 · Pembahasan':'Bagian '+(m.part+1)+' · Lanjut'} →</span></button>
 })}</>
}
function Dashboard({visit,mocks}:{visit:(fn:()=>void)=>void,mocks:()=>void}){
 const {index,labels,count,ready,learned}=engine.summary()
 const results=labels.map((_,i)=>engine.state.results[index*5+i])
 const done=results.filter(Boolean).length
 return <>
 <div className="hero"><small>HIBIKI　/　JLPT N3</small><h1>Day {index+1}</h1>
 <p>{done}/5 answered · {results.filter(n=>n===1).length} correct</p>
 <button className="primary" onClick={()=>done<5?visit(engine.runDaily):index===364?visit(()=>engine.run(1820)):engine.go(index+1)}>
 {done===5?(index===364?'Review day 365':'Next day →'):done?'Continue →':'Start practice →'}</button></div>
 <div className="row"><button onClick={()=>engine.go(index-1)}>‹</button>
 <select aria-label="Select day" value={index} onChange={e=>engine.go(+e.target.value)}>
 {Array.from({length:365},(_,i)=><option key={i} value={i}>Day {i+1}</option>)}</select>
 <button onClick={()=>engine.go(index+1)}>›</button><button onClick={()=>engine.go(null)}>Today</button></div>
 <a className="box row" href="/world.html" style={{display:'flex',textDecoration:'none'}}><b>☁️　Hibiki World</b><span>Explore &amp; practise Japanese →</span></a>
 <button className="row" onClick={mocks}><b>模試　Mock A–F</b><span>6 × 102 soal →</span></button>
 <button className="row" onClick={()=>visit(engine.readers)}><b>読解　Reading room</b><span>100 medium · 60 long →</span></button>
 <h2>Daily set</h2>{labels.map((label,i)=><button className="row" key={i} onClick={()=>visit(()=>engine.run(index*5+i))}><b className="icon">{'字語文読聴'[i]}</b><span className="left">{label}</span><b>{['→','✓','↻'][results[i]||0]}</b></button>)}
 <button onClick={()=>visit(engine.stats)}>All 17 types · Review mistakes →</button>
 <h2>Flashcards</h2><small>FSRS · {learned} kartu dipelajari</small>
 {['Kotoba','Bunpō'].map((label,i)=><button className="row" key={label} onClick={()=>visit(()=>engine.start(i))}><b>{label}</b><span>{ready[i]} ready →</span></button>)}
 <button onClick={()=>visit(engine.browse)}>Pustaka · {count} kartu →</button>
 <details><summary>Progres & cadangan</summary>Mode lokal dan akun Google terpisah. Pulihkan cadangan di mode lokal.
 <button onClick={engine.backup}>Ekspor JSON</button><input type="file" accept=".json" onChange={e=>engine.restore(e.target)}/></details>
 <div dangerouslySetInnerHTML={{__html:help}}/></>
}
import {showQuestion} from './Question'
import {fsrs,createEmptyCard} from 'ts-fsrs'
Object.assign(window,{showMock,showQuestion,FSRS:{fsrs,createEmptyCard}})
const script=document.createElement('script')
script.src='/practice.js'
script.onload=()=>{
 engine=window.study
 createRoot(document.getElementById('root')!).render(<App/>)
}
script.onerror=()=>{document.getElementById('root')!.textContent='Materi gagal dimuat. Silakan refresh.'}
document.body.appendChild(script)

import {flushSync} from 'react-dom'
import {createRoot,type Root} from 'react-dom/client'
import type {Exam} from './model'
interface Item{type:number,stimulus:string,question:string,options:string[],answer_index:number,explanation:string}
interface Props{
 current:string
 m:Exam
 M:Item[]
 titles:string[]
 minutes:number[]
 bounds:number[]
 kinds:string[]
 digits:string[]
 voices:number
 menu:()=>void
 audioTest:()=>void
 begin:()=>void
 resetMock:()=>void
 mark:(i:number)=>void
 jump:(i:number)=>void
 endPart:()=>void
 assist:()=>void
 hear:()=>void
 reviewAudio:(i:number)=>void
}
function Intro({current,m,menu,titles,bounds,minutes,voices,audioTest,begin,resetMock}:Props){
 return <><button onClick={menu}>← Semua set</button>
 <div className="hero"><small>JLPT N3　/　PRACTICE</small><h1>Mock {current}</h1><p>102 questions · 140 min</p></div>
 {titles.map((v,i)=><div className="row" key={v}><b>{v}</b><span>{bounds[i+1]-bounds[i]} questions · {minutes[i]} min</span></div>)}
 <p>Waktu tetap berjalan saat tab ditutup. Kamu bisa istirahat di antara bagian. Pembahasan terbuka setelah ketiga bagian selesai.</p>
 <p>Audio diputar sekali per soal. Tes suara Jepang dulu. Penggunaan bantuan transkrip akan ditandai di hasil.</p>
 <button onClick={audioTest}>▶ Tes dua suara</button><small id="voice">Japanese voices detected · {voices}</small>
 <button className="primary" onClick={begin}>{!m?'Mulai bagian 1':m.done?'Lihat hasil':(m.until?'Lanjut':'Mulai')+' bagian '+(m.part+1)}</button>
 {m&&<button onClick={resetMock}>Ulang dari awal</button>}</>
}
function Paper({m,M,bounds,titles,kinds,digits,hear,assist,jump,mark,endPart}:Props){
 const i=m.i,z=M[i],first=bounds[m.part],last=bounds[m.part+1],audio=z.type>=13,help=m.assist[i],hidden=z.type>=15&&!help
 return <>
 <div className="row" style={{position:'sticky',top:0,background:'#f6f4eb',padding:9,zIndex:3}}><b>{titles[m.part]} · {i-first+1}/{last-first}</b><strong id="remaining"/></div>
 <small>{kinds[z.type-1]}</small>
 {audio&&<button className="primary" id="listen" disabled={!!m.played[i]} onClick={hear}>{m.played[i]?'✓ Sudah diputar':'▶ Putar satu kali'}</button>}
 <div className="box">{(!audio||help)&&<div className="jp" style={{whiteSpace:'pre-line'}}>{z.stimulus}</div>}<b>{hidden&&z.type===15?'話を聞いてください。':z.question}</b></div>
 {z.options.map((o,n)=><button className={'pick '+(m.answers[i]===n?'marked':'')} key={n} onClick={()=>mark(n)}>{digits[n]} {hidden?'':o}</button>)}
 <div className="row"><button disabled={i===first} onClick={()=>jump(i-1)}>← Back</button><button className="primary" onClick={()=>i+1===last?endPart():jump(i+1)}>{i+1===last?'Submit':'Next →'}</button></div>
 <div className="grid">{M.slice(first,last).map((_,n)=><button key={n} onClick={()=>jump(n+first)} className={(m.answers[n+first]!=null?'filled ':'')+(n+first===i?'current':'')}>{n+1}</button>)}</div>
 <button onClick={()=>endPart()}>Submit section</button>{audio&&!help&&<button onClick={assist}>Bantuan transkrip</button>}</>
}
function Results({current,m,M,kinds,digits,reviewAudio,resetMock}:Props){
 const score=(a:number,b:number)=>M.slice(a,b).filter((z,i)=>m.answers[a+i]===z.answer_index).length
 return <><div className="hero"><small>MOCK {current}　/　RAW SCORE</small><h1>{score(0,102)} / 102</h1><p>{Object.keys(m.assist).length} dibantu · {102-Object.keys(m.answers).length} kosong</p></div>
 <p>Jumlah benar mentah. Tidak dikonversi ke nilai resmi JLPT.</p>
 {['Vocabulary & grammar','Reading','Listening'].map((t,i)=>{
 const a=[0,58,74][i],b=[58,74,102][i]
 return <div key={t} className="row"><b>{t}</b><span>{score(a,b)} / {b-a}</span></div>})}
 <h2>Pembahasan</h2>{M.map((z,i)=><details key={i}><summary>{m.answers[i]===z.answer_index?'✓':'✗'} {i+1} · {kinds[z.type-1]}</summary>
 <div className="box" style={{whiteSpace:'pre-line'}}>{z.stimulus}<p>{z.question}</p>
 {z.options.map((x,n)=><p key={n}>{digits[n]} {x}{n===z.answer_index?' ✓':''}{m.answers[i]===n?' ← kamu':''}</p>)}
 <b>{z.explanation}</b>{z.type>=13&&<button onClick={()=>reviewAudio(i)}>▶ Ulang audio</button>}</div></details>)}
 <button onClick={resetMock}>Ulang Mock {current}</button></>
}
let root:Root|undefined
export function showMock(view:'intro'|'paper'|'results',props:Props){
 root?.unmount()
 const host=document.createElement('article')
 document.getElementById('app')!.replaceChildren(host)
 root=createRoot(host)
 const View={intro:Intro,paper:Paper,results:Results}[view]
 flushSync(()=>root!.render(<View {...props}/>))
}

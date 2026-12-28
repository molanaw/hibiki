import {createRoot,type Root} from 'react-dom/client'
import {useState,useEffect,useRef} from 'react'
interface Prompt {
 title:string
 body:string
 choices:string[]
 solution:string
 explain:string
 submit:(correct:boolean)=>string
}
function Question({title,body,choices,solution,explain,submit}:Prompt){
 const [result,setResult]=useState<{answer:string,feedback:string}>()
 const section=useRef<HTMLElement>(null)
 useEffect(()=>{if(result)section.current?.scrollIntoView({block:'nearest'})},[result])
 return <>
 <small>{title}</small>
 <div className="box" dangerouslySetInnerHTML={{__html:body}}/>
 {choices.map((choice,i)=><button key={i} disabled={!!result}
 className={'opt'+(!result?'':choice===solution?' ok':choice===result.answer?' bad':'')}
 onClick={()=>setResult({answer:choice,feedback:submit(choice===solution)})}>{choice}</button>)}
 <section ref={section}>{result&&<div className="box">
 <b>{result.answer===solution?'Benar!':'Belum tepat'}</b>
 <div dangerouslySetInnerHTML={{__html:result.feedback+explain}}/>
 </div>}</section>
 </>
}
let root:Root|undefined
export function showQuestion(props:Prompt){
 root?.unmount()
 const host=document.createElement('article')
 document.getElementById('app')!.replaceChildren(host)
 root=createRoot(host)
 root.render(<Question {...props}/>)
}

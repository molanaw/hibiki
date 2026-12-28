export interface Exam {
  part:number
  i:number
  until:number
  done?:boolean
  answers:Record<string,number>
  played:Record<string,number>
  assist:Record<string,boolean>
}
export interface Progress {
  level:string
  origin:string
  results:Record<string,number>
  latest:Record<string,number>
  days:Record<string,{new:number[],total:number,tests:Record<string,number>}>
  exams:Record<string,Exam>
}
export interface State extends Progress {
  cards:Record<string,{last_review:string}>
}
interface Engine {
  state:State
  summary():{index:number,ready:number[],learned:number,count:number,labels:string[],scores:Record<string,number>}
  open(uid?:string):void
  home():void
  go(day:number|null):void
  level(value:string):void
  refresh():void
  runDaily():void
  run(i:number):void
  selectExam(id:string):void
  readers():void
  stats():void
  start(i:number):void
  browse():void
  backup():void
  restore(input:HTMLInputElement):void
}
declare global {
 interface Window {
  study:Engine
  showDashboard:(page?:'mock')=>void
  syncStudy?:()=>void
 }
}

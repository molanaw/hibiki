/** Browser-native speech only. No network client, recording, storage or free-form input. */
export type SpeechKind='unsupported'|'no-voice'|'ready'|'requested'|'speaking'|'stopped'|'finished'|'error'|'cancel-error'
export type SpeechState={kind:SpeechKind;voice?:string;local?:boolean}
export type Pace='normal'|'slow'
type Engine=Pick<SpeechSynthesis,'getVoices'|'speak'|'cancel'|'addEventListener'|'removeEventListener'>
type TimerPort={set:(f:()=>void,ms:number)=>ReturnType<typeof setTimeout>;clear:(id:ReturnType<typeof setTimeout>)=>void}
const timers:TimerPort={set:(f,ms)=>setTimeout(f,ms),clear:id=>clearTimeout(id)}
export function preferredJapaneseVoice(voices:readonly SpeechSynthesisVoice[]):SpeechSynthesisVoice|undefined {
 const jp=voices.filter(v=>/^ja(?:[-_]|$)/i.test(v.lang))
 return jp.find(v=>v.localService&&v.default)??jp.find(v=>v.localService)??jp.find(v=>v.default)??jp[0]
}
export class WorldSpeech {
 private generation=0
 private active?:SpeechSynthesisUtterance
 private timer?:ReturnType<typeof setTimeout>
 private disposed=false
 private cancelPending=false
 private subscribed=false
 state:SpeechState={kind:'unsupported'}
 constructor(private engine:Engine|undefined,private create:((text:string)=>SpeechSynthesisUtterance)|undefined,private change:(state:SpeechState)=>void,private clock:TimerPort=timers){
  try{if(engine&&create){engine.addEventListener('voiceschanged',this.refresh);this.subscribed=true}}catch{/* Engines may not expose an event; every play still rechecks. */}
  this.publish(this.availability())
 }
 private publish(state:SpeechState){this.state=state;this.change(state)}
 private voice(){try{return this.engine&&this.create?preferredJapaneseVoice(this.engine.getVoices()):undefined}catch{return undefined}}
 private availability():SpeechState {
  if(!this.engine||!this.create)return {kind:'unsupported'}
  const voice=this.voice();return voice?{kind:'ready',voice:voice.name,local:voice.localService}:{kind:'no-voice'}
 }
 private refresh=()=>{
  if(this.disposed||this.active)return
  // Newly loaded voices should enable playback, but must never autoplay.
  if(['ready','no-voice','unsupported'].includes(this.state.kind))this.publish(this.availability())
 }
 private clearTimer(){if(this.timer!==undefined){this.clock.clear(this.timer);this.timer=undefined}}
 private invalidate(cancel:boolean):boolean {
  ++this.generation;this.clearTimer()
  const old=this.active;this.active=undefined
  if(old){old.onstart=old.onend=old.onerror=null;if(cancel)this.cancelPending=true}
  // Cancel only while this controller owns (or could not cancel) an utterance.
  // If the device rejects cancellation, block replacement audio until a retry succeeds.
  if(cancel&&this.cancelPending)try{this.engine?.cancel();this.cancelPending=false}catch{/* Keep pending ownership and reject replacement. */}
  return !!old
 }
 private failure():SpeechState{return {kind:this.cancelPending?'cancel-error':'error'}}
 get busy(){return !!this.active||this.cancelPending}
 reset(){if(this.disposed)return;this.invalidate(true);this.publish(this.cancelPending?this.failure():this.availability())}
 stop(){if(this.disposed)return;const pending=this.cancelPending;if(this.invalidate(true)||pending)this.publish(this.cancelPending?this.failure():{kind:'stopped'})}
 /** Only call in a direct user activation handler with reviewed authored speech text. */
 play(authoredText:string,pace:Pace):boolean {
  if(this.disposed)return false
  this.invalidate(true)
  if(this.cancelPending){this.publish(this.failure());return false}
  if(!this.engine||!this.create){this.publish({kind:'unsupported'});return false}
  const voice=this.voice()
  if(!voice){this.publish({kind:'no-voice'});return false}
  const token=++this.generation
  let utterance:SpeechSynthesisUtterance
  try{
   utterance=this.create(authoredText);utterance.lang='ja-JP';utterance.voice=voice;utterance.rate=pace==='slow'?.76:1
  }catch{this.publish({kind:'error'});return false}
  this.active=utterance
  const current=()=>!this.disposed&&this.generation===token&&this.active===utterance
  const info={voice:voice.name,local:voice.localService}
  let started=false
  const fail=()=>{if(current()){this.invalidate(true);this.publish(this.failure())}}
  const watch=(ms:number)=>{this.clearTimer();this.timer=this.clock.set(fail,ms)}
  const playbackLimit=Math.min(70000,Math.max(12000,authoredText.length*500+7000))
  utterance.onstart=()=>{if(current()&&!started){started=true;watch(playbackLimit);this.publish({kind:'speaking',...info})}}
  utterance.onend=()=>{if(current()){this.invalidate(false);this.publish(started?{kind:'finished',...info}:{kind:'error'})}}
  utterance.onerror=fail
  // An engine that never starts is distinct from a long but active line. Stop
  // waiting promptly; active speech then has its own length-bounded watchdog.
  watch(8000)
  this.publish({kind:'requested',...info})
  try{this.engine.speak(utterance)}catch{if(current())this.invalidate(false);this.publish({kind:'error'});return false}
  return this.state.kind!=='error'&&this.state.kind!=='cancel-error'
 }
 dispose(){
  if(this.disposed)return;this.invalidate(true);this.disposed=true
  if(this.subscribed)try{this.engine?.removeEventListener('voiceschanged',this.refresh)}catch{/* No longer active. */}
 }
}

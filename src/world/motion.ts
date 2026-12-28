/** Pure, time-based World movement and framing helpers. No browser or persistence. */
import {cameraFor,cameraPlayerClear,cameraSightClear,movePosition,type Position,type TargetPoint,type Zone} from './quest'
export const WALK_SPEED=2.65,RUN_SPEED=4.5,MIN_ZOOM=3.6,MAX_ZOOM=8,DEFAULT_ZOOM=6.2
export function boundedDelta(dt:number):number{return Number.isFinite(dt)?Math.max(0,Math.min(.16,dt)):0}
export function clampZoom(zoom:number):number{return Number.isFinite(zoom)?Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,zoom)):DEFAULT_ZOOM}
export function wrapAngle(a:number):number{return Math.atan2(Math.sin(a),Math.cos(a))}
export function dampAlpha(dt:number,tau:number):number{return 1-Math.exp(-boundedDelta(dt)/Math.max(.001,tau))}
export function dampAngle(a:number,b:number,dt:number,tau=.10):number {
 const difference=wrapAngle(b-a)
 return Math.abs(difference)<.002?wrapAngle(b):wrapAngle(a+difference*dampAlpha(dt,tau))
}
export type Travel={position:Position;speed:number;distance:number}
/** Analytic speed integration (independent of render cadence). Steering is direct;
 * facing and gait are smoothed separately. No coasting if movement is released. */
export function stepTravel(zone:Zone,p:Position,previousSpeed:number,forward:number,side:number,run:boolean,viewYaw:number,seconds:number):Travel {
 const dt=boundedDelta(seconds),input=Math.hypot(forward,side)
 const old=Number.isFinite(previousSpeed)?Math.max(0,Math.min(RUN_SPEED,previousSpeed)):0
 if(!input||!Number.isFinite(input)||!Number.isFinite(viewYaw))return {position:p,speed:0,distance:0}
 if(!dt)return {position:p,speed:old,distance:0}
 const target=run?RUN_SPEED:WALK_SPEED
 const tau=target>old? .09 : .13,decay=Math.exp(-dt/tau)
 const v=target+(old-target)*decay
 const distance=target*dt+(old-target)*tau*(1-decay)
 const c=Math.cos(viewYaw),s=Math.sin(viewYaw)
 const position=movePosition(zone,p,(side*c-forward*s)*distance/input,(-forward*c-side*s)*distance/input)
 const actual=Math.hypot(position.x-p.x,position.z-p.z)
 return {position,speed:actual>1e-5?v:0,distance:actual}
}
export type Gait={phase:number;weight:number;run:number}
export const idleGait=():Gait=>({phase:0,weight:0,run:0})
/** Foot cycle advances by distance actually walked (never by time when colliding). */
export function advanceGait(g:Gait,distance:number,seconds:number):Gait {
 const dt=boundedDelta(seconds),speed=dt?Math.max(0,distance)/dt:0
 const target=Math.min(1,speed/WALK_SPEED),run=Math.max(0,Math.min(1,(speed-WALK_SPEED)/(RUN_SPEED-WALK_SPEED)))
 const weight=g.weight+(target-g.weight)*dampAlpha(dt,target>g.weight? .09 : .14)
 const runWeight=g.run+(run-g.run)*dampAlpha(dt,.12)
 return weight<.004&&target===0?idleGait():{phase:wrapAngle(g.phase+Math.max(0,distance)*4.5),weight,run:runWeight}
}
/** Pick a safe conversational orbit that spreads Haru and the NPC in screen space,
 * favors the NPC's front (+Z), and minimizes unnecessary rotation from exploration. */
export function conversationOrbit(zone:Zone,p:Position,target:TargetPoint,base:number,zoom:number):number {
 const dx=target.x-p.x,dz=target.z-p.z,len=Math.max(.001,Math.hypot(dx,dz))
 let best=base,score=-Infinity
 const candidates=[base,base+Math.PI/6,base-Math.PI/6,base+Math.PI/3,base-Math.PI/3,base+Math.PI/2,base-Math.PI/2,0,Math.PI/3,-Math.PI/3]
 for(const angle of candidates){
  const view=cameraFor(zone,p,angle,Math.min(clampZoom(zoom),4.6))
  if(!cameraPlayerClear(zone,p,view)||![.45,.9,1.25].every(y=>cameraSightClear(zone,[target.x,y,target.z],view)))continue
  const viewYaw=Math.atan2(view[0]-p.x,view[2]-p.z)
  const spread=Math.abs(dx*Math.cos(viewYaw)-dz*Math.sin(viewYaw))/len
  const front=(view[2]-target.z)/Math.max(.001,Math.hypot(view[0]-target.x,view[2]-target.z))
  const value=spread*2.2+front*.95-Math.abs(wrapAngle(angle-base))*.22
  if(value>score){score=value;best=wrapAngle(angle)}
 }
 return best
}

export type Steering={yaw:number;orbit:number}
/** Fresh input follows the rendered view. During a held direction only explicit
 * orbit evolution changes steering; an obstruction-induced side recovery cannot
 * unexpectedly reverse a held key or trap the player at a boundary. */
export function steerHeading(previous:Steering|undefined,renderedYaw:number,logicalOrbit:number,active:boolean):Steering|undefined {
 if(!active)return undefined
 if(!previous)return {yaw:wrapAngle(renderedYaw),orbit:wrapAngle(logicalOrbit)}
 return {yaw:wrapAngle(previous.yaw+wrapAngle(logicalOrbit-previous.orbit)),orbit:wrapAngle(logicalOrbit)}
}

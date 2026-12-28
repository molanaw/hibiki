/** Original procedural mascot and neighborhood geometry; no external assets. */
import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {nearbyTarget, mood, cameraFor, cameraPlayerClear, cameraOpenSide, cameraSightClear, type Mood, type MoodOverride, type Position, type WorldSave, type Zone, type TargetPoint} from './quest'

import {advanceGait,boundedDelta,clampZoom,conversationOrbit,dampAlpha,dampAngle,DEFAULT_ZOOM,idleGait,stepTravel,steerHeading,wrapAngle,type Gait,type Steering} from './motion'

type Control = 'forward'|'backward'|'left'|'right'|'run'
type Callbacks = {
 position:(position:Position)=>void
 nearby:(target:TargetPoint|undefined)=>void
 unavailable:()=>void
 interact:()=>void
 metrics:(p50:number,p95:number,scale:number,calls:number)=>void
}
type Rig = {
 root:THREE.Group; body:THREE.Group; eyes:THREE.Mesh[]; glints:THREE.Mesh[]; brows:THREE.Mesh[];
 smile:THREE.Mesh; frown:THREE.Mesh; mouth:THREE.Mesh; pout:THREE.Mesh; tears:THREE.Mesh[]; feet:THREE.Group[];
 arms:THREE.Group[]; kind:'haru'|'tama'|'mame'|'sensei'; shadow:THREE.Mesh
}
const color = {
 ivory:0xfaf3e7, blue:0x9acfe7, mint:0x94d4b3, lavender:0xc0b2e0,
 ink:0x263749, peach:0xf2b6a7, paper:0xf5f9f8, darkGreen:0x2e6656, teal:0x307f89,
 ochre:0xe7b850, grass:0xcde8da, road:0xf0f3f0, stone:0xd8e5e5, wood:0xb5b2a6,
 school:0xf3f6f5, roof:0x91b7cd, trim:0xf9fbfa,
}
const material = (c:number,roughness=.86)=>new THREE.MeshStandardMaterial({color:c,roughness})
function mesh(g:THREE.BufferGeometry,m:THREE.Material,p:THREE.Object3D,x=0,y=0,z=0){
 const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o
}
function box(p:THREE.Object3D,w:number,h:number,d:number,m:THREE.Material,x=0,y=0,z=0){
 return mesh(new THREE.BoxGeometry(w,h,d),m,p,x,y,z)
}
function orb(p:THREE.Object3D,r:number,m:THREE.Material,x=0,y=0,z=0,sx=1,sy=1,sz=1){
 const o=mesh(new THREE.SphereGeometry(r,18,12),m,p,x,y,z);o.scale.set(sx,sy,sz);return o
}
function cylinder(p:THREE.Object3D,top:number,bottom:number,h:number,m:THREE.Material,x=0,y=0,z=0){
 return mesh(new THREE.CylinderGeometry(top,bottom,h,16),m,p,x,y,z)
}
function line(p:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material){
 const direction=b.clone().sub(a)
 const o=mesh(new THREE.CylinderGeometry(r,r,direction.length(),8),m,p)
 o.position.copy(a.clone().add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());return o
}
function curve(p:THREE.Object3D,points:number[][],r:number,m:THREE.Material){
 return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(a=>new THREE.Vector3(...a as [number,number,number]))),12,r,6,false),m,p)
}
function sign(p:THREE.Object3D,text:string,w:number,h:number,x:number,y:number,z:number,
 background='#f6faf9',foreground='#284e47',rotation=0){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle=background;ctx.fillRect(0,0,512,256)
 ctx.strokeStyle=foreground;ctx.lineWidth=10;ctx.strokeRect(13,13,486,230)
 ctx.textAlign='center';ctx.textBaseline='middle'
 const lines=text.split('\n');ctx.font='bold '+(lines.length>1?'51':'72')+'px "Noto Sans CJK JP","Noto Sans JP",sans-serif'
 ctx.fillStyle=foreground
 lines.forEach((s,i)=>ctx.fillText(s,256,128+(i-(lines.length-1)/2)*74,460))
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace
 const o=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}),p,x,y,z);o.rotation.y=rotation;return o
}
function tree(p:THREE.Object3D,x:number,z:number,scale=1){
 const group=new THREE.Group();group.position.set(x,0,z);group.scale.setScalar(scale);p.add(group)
 cylinder(group,.11,.16,1.1,material(color.wood),0,.55,0)
 orb(group,.62,material(0x85bfa8),0,1.35,0,1,1.1,1)
 orb(group,.48,material(0xa7d1b9),-.37,1.18,.14)
 orb(group,.41,material(0x9dcbb6),.39,1.4,0)
}
function flower(p:THREE.Object3D,x:number,z:number,c:number){
 cylinder(p,.023,.025,.25,material(0x729e88),x,.2,z)
 orb(p,.09,material(c),x,.34,z,1,.55,1)
 orb(p,.034,material(0xf4e3ac),x,.39,z)
}
function bench(p:THREE.Object3D,x:number,z:number){
 const m=material(color.wood),leg=material(0x5d7768)
 box(p,2.0,.12,.56,m,x,.52,z);box(p,2.0,.43,.11,m,x,.80,z+.27)
 const slat=material(0x9faea8)
 for(const zOffset of [-.15,.04])box(p,1.91,.008,.014,slat,x,.585,z+zOffset)
 for(const d of [-.74,.74]){
  box(p,.11,.49,.11,leg,x+d,.26,z-.15);box(p,.11,.9,.11,leg,x+d,.45,z+.23)
 }
}
function town(p:THREE.Group){
 const mGrass=material(color.grass),mRoad=material(color.road),mStone=material(color.stone),
  mWood=material(color.wood),mTrim=material(color.trim),mRoof=material(color.roof),mSchool=material(color.school),
  mWindow=material(0xa0c5d7),mDoor=material(0x99bed1),mWhite=material(0xf9fbfa)
 box(p,23,.20,25,mGrass,0,-.10,1)
 box(p,4.8,.05,18.9,mRoad,0,.015,1.3)
 // Quiet cool-gray paving joints define the off-white path without a yellow cast.
 const seam=material(0xdce6e4)
 for(const z of [-3.5,-.7,2.1,4.9,7.7])box(p,4.8,.008,.025,seam,0,.044,z)
 box(p,13.4,.06,4.4,mStone,0,.03,-5.8)
 box(p,10.3,.05,2.8,mStone,0,.023,8.8)
 // The approach is deliberately symmetrical. Neither door is marked as correct.
 box(p,11.6,3.35,3.1,mSchool,0,1.65,-9.7)
 box(p,12.2,.24,3.75,mRoof,0,3.42,-9.7)
 const roof=new THREE.Group();p.add(roof);roof.position.set(0,3.65,-9.7)
 const a=box(roof,12.4,.18,2.25,mRoof,0,.29,-.86);a.rotation.x=-.25
 const b=box(roof,12.4,.18,2.25,mRoof,0,.29,.86);b.rotation.x=.25
 sign(p,'学校\nSCHOOL',2.5,.9,0,2.76,-8.08,'#f7faf9','#31575a')
 for(const x of [-2.8,2.8]){
  box(p,1.65,2.22,.15,mTrim,x,1.11,-8.06);box(p,1.36,1.96,.16,mDoor,x,.98,-7.97)
  box(p,.81,.62,.06,mWindow,x,1.48,-7.86);box(p,.055,.62,.07,mWhite,x,1.48,-7.82)
  orb(p,.055,material(color.ink),x+.43,.89,-7.79)
  sign(p,x<0?'A 教室':'B 教室',1.4,.52,x,2.45,-7.96)
  box(p,1.8,.08,.75,mStone,x,.04,-7.65)
 }
 for(const x of [-4.8,4.8]){
  box(p,1.12,1.48,.12,mTrim,x,1.8,-8.09);box(p,.89,1.26,.14,mWindow,x,1.8,-8.01)
  box(p,.06,1.26,.08,mWhite,x,1.8,-7.91);box(p,.89,.06,.08,mWhite,x,1.8,-7.91)
 }
 // Station pavilion and sign
 box(p,9,.18,2.2,mStone,0,.10,11.8);box(p,9.3,.20,2.65,mRoof,0,2.95,11.75)
 box(p,9,2.6,.18,mSchool,0,1.4,12.8)
 for(const x of [-4.1,-1.4,1.4,4.1])box(p,.22,2.75,.23,mWood,x,1.38,10.82)
 sign(p,'ひびき駅',3.1,.85,0,2.35,10.62)
 // Small original station clock attached to the existing back wall, not a new obstacle.
 const clock=new THREE.Group();clock.position.set(2.9,2.18,12.66);clock.rotation.y=Math.PI;p.add(clock)
 mesh(new THREE.CircleGeometry(.34,24),material(color.roof),clock,0,0,.002)
 mesh(new THREE.CircleGeometry(.29,24),material(color.trim),clock,0,0,.008)
 box(clock,.025,.17,.02,material(color.ink),0,.075,.019)
 box(clock,.15,.024,.02,material(color.ink),.06,0,.021)
 // Quiet ceramic path badges, flat and deliberately walkable.
 for(const x of [-2.16,2.16])for(const z of [-2.3,1.9,5.9]){
  const dot=mesh(new THREE.CircleGeometry(.13,16),material(0xc2ded6),p,x,.049,z);dot.rotation.x=-Math.PI/2
 }

 sign(p,'学校 ↑',1.4,.56,-3.0,1.1,4.3);cylinder(p,.06,.06,1.35,mWood,-3,.67,4.33)
 // Low garden boundaries; collision data matches visible beds.
 for(const area of [{x:-7.5,z:-1.6,w:3.1,d:4},{x:7.5,z:1.1,w:3.2,d:4.5}]){
  box(p,area.w,.20,area.d,mWood,area.x,.1,area.z)
  box(p,area.w-.23,.07,area.d-.23,material(0xa8cdb9),area.x,.22,area.z)
  tree(p,area.x,area.z+.63,.75);tree(p,area.x+.75,area.z-.82,.54)
  for(let i=0;i<8;i++)flower(p,area.x+(i%4-1.5)*.52,area.z+(i<4?-1.5:1.37),i%2?0xe9a9bc:0xc2b7e6)
 }
 bench(p,-6.8,6);bench(p,7.4,-5.7)
 for(const [x,z] of [[-9.0,8.7],[9.0,8.8],[-9.2,-7.8],[9.2,-7.9]])tree(p,x,z,.82)
 for(const x of [-4.9,4.9])for(let i=0;i<5;i++){
  box(p,.14,.6,.14,mTrim,x,.3,8-i*1.7)
  if(i<4)box(p,.09,.1,1.7,mTrim,x,.44,8.0-i*1.7-.85)
 }
 // Low landscape rim makes the actual strollable extent easy to see.
 box(p,21,.13,.24,mTrim,0,.065,12.42);box(p,21,.13,.24,mTrim,0,.065,-10.42)
 box(p,.24,.13,22.8,mTrim,-10.40,.065,1);box(p,.24,.13,22.8,mTrim,10.40,.065,1)
}
function classroom(p:THREE.Group){
 const floor=material(0xe8efed),wall=material(0xf5f8f7),wood=material(0xd4cfc6),dark=material(0x719e9a),
  cream=material(0xf8faf9),seat=material(0xded9ef),metal=material(0x819b9f),green=material(0x436b69)
 box(p,12.1,.20,12.2,floor,0,-.10,0)
 const floorJoint=material(0xd3e0de)
 for(let i=0;i<12;i++)box(p,.025,.025,12.1,floorJoint,-5.5+i,.014,0)
 // Diorama cutaway: leave front and sides open/low so the camera cannot hide the player.
 box(p,12.1,2.8,.20,wall,0,1.4,-5.97)
 for(const x of [-5.96,5.96]){
  box(p,.16,.65,12.0,wall,x,.325,0)
  box(p,.20,.07,12,dark,x,.68,0)
 }
 box(p,5.6,1.5,.14,wood,0,1.86,-5.78);box(p,5.35,1.30,.17,green,0,1.86,-5.66)
 const schedule=sign(p,'明日の予定',3.55,.82,0,1.9,-5.54,'#436b69','#f6faf9')
 const weather=sign(p,'遠足の準備',3.55,.82,0,1.9,-5.54,'#315954','#fff5ca')
 weather.visible=false
 // Chalk tray and little colored chalk sticks rest on the existing board footprint.
 box(p,3.0,.08,.18,wood,0,1.08,-5.5)
 for(const [x,c] of [[-.30,0xf7faf8],[.02,0xc2b7e6],[.32,0xa9d5c2]])box(p,.18,.035,.04,material(c),x,1.135,-5.47)
 box(p,3.8,.17,.82,wood,0,.86,-4.9);box(p,3.42,.66,.63,cream,0,.39,-4.9)
 for(const x of [-4.2,4.2]){
  box(p,1.8,1.65,.08,wood,x,1.68,-5.82);box(p,1.53,1.4,.09,material(0xabd3dd),x,1.68,-5.75)
  box(p,.065,1.4,.06,cream,x,1.68,-5.66);box(p,1.53,.06,.06,cream,x,1.68,-5.66)
 }
 for(const x of [-2.25,2.25])for(const z of [-1.2,1.6]){
  box(p,2.05,.13,.84,wood,x,.82,z-.28)
  for(const dx of [-.86,.86])for(const dz of [-.68,.08])box(p,.09,.75,.09,metal,x+dx,.38,z+dz)
  box(p,.75,.12,.68,seat,x,.43,z+.54);box(p,.75,.61,.09,seat,x,.76,z+.85)
  for(const dx of [-.3,.3])for(const dz of [.26,.79])box(p,.07,.40,.07,metal,x+dx,.21,z+dz)
  box(p,.43,.045,.53,dark,x-.27,.91,z-.28)
  box(p,.40,.018,.50,cream,x-.27,.94,z-.28)
 }
 box(p,2.0,.04,.84,material(0xb2d1c7),0,.025,5.1)
 sign(p,'出口',1.3,.49,0,1.2,5.62,'#e5f1e2','#305c53',Math.PI)
 return {schedule,weather}
}
/** Merge static colored props by material; the animated mascots and text signs stay separate. */
function batchLandscape(group:THREE.Group){
 group.updateMatrixWorld(true)
 const buckets=new Map<string,THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[]>()
 group.traverse(obj=>{
  if(!(obj instanceof THREE.Mesh)||!(obj.material instanceof THREE.MeshStandardMaterial)||obj.material.map)return
  const key=obj.material.color.getHexString()+':'+obj.material.roughness+':'+obj.material.metalness+':'+Object.keys(obj.geometry.attributes).join(',')+':'+!!obj.geometry.index
  const bucket=buckets.get(key)||[];bucket.push(obj);buckets.set(key,bucket)
 })
 for(const bucket of buckets.values()){
  if(bucket.length<2)continue
  const copies=bucket.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld))
  const combined=mergeGeometries(copies);copies.forEach(g=>g.dispose())
  if(!combined)continue
  const base=bucket[0].material
  // Original materials may be shared by other meshes. Keep a single material per batch
  // and dispose the others only after all landscape meshes have been grouped.
  for(const o of bucket){o.removeFromParent();o.geometry.dispose()}
  const newMesh=new THREE.Mesh(combined,base);group.add(newMesh)
  const seen=new Set<THREE.Material>();group.traverse(o=>{if(o instanceof THREE.Mesh&&!Array.isArray(o.material))seen.add(o.material)})
  for(const o of bucket)if(o.material!==base&&!seen.has(o.material))o.material.dispose()
 }
}
function makeMascot(p:THREE.Group,kind:Rig['kind'],x:number,z:number,rotation:number):Rig {
 const root=new THREE.Group();root.position.set(x,0,z);root.rotation.y=rotation;p.add(root)
 const body=new THREE.Group();root.add(body)
 const base=material(kind==='haru'?color.ivory:kind==='tama'?color.blue:kind==='mame'?color.mint:color.lavender)
 const ink=material(color.ink,.5),cheek=material(color.peach),white=material(0xffffff,.35)
 const access=material(kind==='haru'?color.teal:kind==='tama'?0x3d748b:kind==='mame'?color.ochre:0xf2d795)
 orb(body,.57,base,0,.79,0,1,.94,.86)
 if(kind==='haru'){
  for(const [x,y,z,r] of [[-.33,1.05,0,.30],[.03,1.21,0,.31],[.33,.99,0,.31]])orb(body,r,base,x,y,z,1,.91,1)
 }else if(kind==='mame')orb(body,.29,base,-.18,1.14,.10,1,1.06,.93)
 else if(kind==='tama'){
  cylinder(body,.41,.43,.13,access,0,1.23,0)
  cylinder(body,.28,.38,.19,access,0,1.37,0)
  box(body,.55,.06,.22,access,0,1.22,-.35)
  orb(body,.09,material(0xffe090),0,1.38,-.31,1,.8,.56)
 }
 const feet:THREE.Group[]=[],arms:THREE.Group[]=[]
 for(const d of [-1,1]){
  const foot=new THREE.Group();foot.position.set(d*.25,.13,-.05);root.add(foot)
  orb(foot,.17,base,0,0,0,1.13,.71,1.24);feet.push(foot)
  const arm=new THREE.Group();arm.position.set(d*.51,.70,.02);body.add(arm)
  orb(arm,.16,base,0,-.06,0,.74,1.22,.9);arms.push(arm)
 }
 const eyes:THREE.Mesh[]=[],glints:THREE.Mesh[]=[],brows:THREE.Mesh[]=[]
 for(const d of [-1,1]){
  eyes.push(orb(body,.095,ink,d*.205,.89,-.47,.78,1.13,.52))
  glints.push(orb(body,.027,white,d*.205-.022,.925,-.513,1,.95,.42))
  orb(body,.083,cheek,d*.345,.745,-.413,1,.45,.25)
  const brow=box(body,.126,.028,.026,ink,d*.205,1.045,-.451);brow.visible=false;brows.push(brow)
 }
 const smile=curve(body,[[-.092,.728,-.48],[0,.682,-.506],[.092,.728,-.48]],.018,ink)
 const frown=curve(body,[[-.084,.674,-.47],[0,.719,-.506],[.084,.674,-.47]],.018,ink)
 const mouth=orb(body,.042,ink,0,.70,-.49,.9,1.3,.48)
 const pout=curve(body,[[-.10,.685,-.48],[0,.712,-.507],[.10,.685,-.48]],.018,ink)
 const tears=[-.22,.22].map(x=>orb(body,.047,material(0x67afd9,.48),x,.77,-.53,.67,1.55,.49))
 frown.visible=false;mouth.visible=false;pout.visible=false;tears.forEach(t=>t.visible=false)
 if(kind==='haru'){
  orb(body,.29,access,0,.72,.48,1,1.10,.72)
  orb(body,.14,access,0,.995,.48,.82,.42,.7)
  orb(body,.17,material(0x52a0a0),0,.64,.665,.95,.64,.30)
  for(const x of [-.31,.31])box(body,.075,.45,.07,access,x,.72,-.39)
 }else if(kind==='mame'){
  orb(body,.27,access,0,.72,.46,.92,1.2,.8)
  orb(body,.14,material(0xffe3aa),0,.65,.65,.9,.65,.35)
  for(const x of [-.26,.26])box(body,.068,.37,.065,access,x,.62,-.39)
 }else if(kind==='tama'){
  box(body,.34,.28,.13,access,0,.57,-.47)
  box(body,.17,.095,.04,white,0,.60,-.55)
 }else if(kind==='sensei'){
  for(const x of [-.205,.205]){
   const ring=mesh(new THREE.TorusGeometry(.135,.021,8,24),ink,body,x,.89,-.535);ring.scale.y=1.06
  }
  box(body,.15,.025,.03,ink,0,.90,-.535)
  box(body,.28,.39,.08,access,-.48,.57,-.14).rotation.z=-.1
  box(body,.22,.32,.018,white,-.48,.57,-.191).rotation.z=-.1
 }
 const shadow=mesh(new THREE.CircleGeometry(.59,24),new THREE.MeshBasicMaterial({color:0x4c674d,transparent:true,opacity:.18,depthWrite:false}),root,0,.035,0)
 shadow.rotation.x=-Math.PI/2;shadow.scale.set(1,.8,1)
 return {root,body,eyes,glints,brows,smile,frown,mouth,pout,tears,feet,arms,kind,shadow}
}
function express(r:Rig,m:Mood,t:number,walking:boolean,reduced:boolean,celebrate:boolean){
 // Every authored mood changes the mascot silhouette/face; motion adds personality,
 // while static expressions preserve the difference in reduced-motion mode.
 const state=celebrate?'happy':m
 const worried=state==='worried',sad=state==='sad',grumpy=state==='grumpy',happy=state==='happy',relieved=state==='relieved',
  pleased=state==='pleased',proud=state==='proud'
 const bob=reduced?0:walking?Math.abs(Math.sin(t*10))*.075:
  happy?Math.abs(Math.sin(t*5.1))*.19:pleased?Math.sin(t*3.2)*.027:
  sad?Math.sin(t*1.7)*.009:grumpy?Math.abs(Math.sin(t*4))*.023:relieved?Math.sin(t*1.7)*.016:proud?Math.abs(Math.sin(t*2.9))*.06:Math.sin(t*1.7)*.018
 r.body.position.y=bob+(proud?.065:sad?-.115:grumpy?-.022:worried?-.035:0)
 r.body.rotation.x=sad?.12:grumpy?-.045:0
 r.body.rotation.z=sad?-.085:grumpy?(reduced?-.045:Math.sin(t*3)*.035):worried?(reduced?.08:Math.sin(t*3.4)*.055):pleased?-.05:relieved?.055:happy&&!reduced?Math.sin(t*3.1)*.035:0
 r.body.scale.set((sad?.965:grumpy?1.08:relieved?1.065:worried?1.035:proud?.97:1)+bob*.08,
  (sad?.90:grumpy?.96:relieved?.94:worried?.96:proud?1.08:1)-bob*.10,1+bob*.06)
 const blink=!reduced&&Math.sin(t*1.15+2.0)>.989
 r.eyes.forEach(e=>e.scale.y=blink?.13:sad?.87:grumpy?.48:worried?1.23:happy?.75:relieved?.54:pleased?.88:proud?1.28:1.13)
 r.glints.forEach(g=>g.visible=!blink&&!relieved&&!grumpy)
 r.brows.forEach((b,i)=>{
  b.visible=worried||sad||grumpy||proud
  b.position.y=grumpy?.99:sad?1.025:1.045
  b.rotation.z=grumpy?(i===0?-.62:.62):sad?(i===0?.55:-.55):worried?(i===0?.33:-.33):0
 })
 r.smile.visible=!worried&&!sad&&!grumpy&&!relieved&&!happy;r.frown.visible=worried||sad;r.mouth.visible=relieved||happy;r.pout.visible=grumpy
 r.tears.forEach(tear=>tear.visible=sad)
 // Open joyful smile versus little relieved exhale; the same eye structures stay recognizable.
 r.mouth.scale.set(happy?1.48:.76,happy?1.6:.87,.48)
 r.feet.forEach((f,i)=>{
  f.position.y=.13+(reduced?0:walking?Math.max(0,Math.sin(t*10+i*Math.PI))*.15:happy?bob:0)
  f.rotation.x=reduced||!walking?0:Math.sin(t*10+i*Math.PI)*.22
 })
 r.arms.forEach((a,i)=>{
  if(walking&&!reduced)a.rotation.z=Math.sin(t*10+i*Math.PI)*.2
  else if(happy)a.rotation.z=(i===0?.82:-.82)+(reduced?0:Math.sin(t*5.1)*.12)
  else if(pleased)a.rotation.z=i===1?-.56+(reduced?0:Math.sin(t*4)*.16):.03
  else if(proud)a.rotation.z=(i===0?.32:-.32)+(reduced?0:Math.sin(t*3)*.08)
  else if(relieved)a.rotation.z=i===0?-.14:.14
  else if(sad)a.rotation.z=i===0?.18:-.18
  else if(grumpy)a.rotation.z=i===0?-.85:.85
  else if(worried)a.rotation.z=i===0?-.35:.35
  else a.rotation.z=0
 })
}
/** Settle little feet/arms into idle while world translation stops immediately. */
function applyGait(r:Rig,g:Gait,reduced:boolean,celebrating:boolean){
 const weight=reduced||celebrating?0:g.weight
 const step=Math.sin(g.phase),run=g.run
 if(weight>0){
  const bob=Math.abs(step)*(.035+run*.035)*weight
  r.body.position.y=r.body.position.y*(1-weight)+bob
  r.body.rotation.z+=step*.045*weight
  r.body.rotation.x+=.055*run*weight
  r.body.scale.y-=Math.abs(Math.cos(g.phase))*.025*weight
 }
 r.feet.forEach((foot,i)=>{
  const cycle=g.phase+i*Math.PI
  foot.position.z=-.05+Math.sin(cycle)*(.15+run*.065)*weight
  if(weight>0){foot.position.y=.13+Math.max(0,-Math.cos(cycle))*(.075+run*.045)*weight;foot.rotation.x=Math.sin(cycle)*.23*weight}
 })
 r.arms.forEach((arm,i)=>{arm.rotation.x=Math.sin(g.phase+i*Math.PI)*(.25+run*.20)*weight})
}
function disposeGroup(g:THREE.Object3D){
 const materials=new Set<THREE.Material>(),geometries=new Set<THREE.BufferGeometry>(),textures=new Set<THREE.Texture>()
 g.traverse(o=>{
  if(!(o instanceof THREE.Mesh))return
  geometries.add(o.geometry)
  const ms=Array.isArray(o.material)?o.material:[o.material]
  ms.forEach(m=>{materials.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)textures.add(v)})
 })
 geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose())
}
export class WorldScene {
 private renderer:THREE.WebGLRenderer
 private scene=new THREE.Scene()
 private camera=new THREE.PerspectiveCamera(48,1,.1,70)
 private group=new THREE.Group()
 private player!:Rig
 private npcs:Rig[]=[]
 private save:WorldSave
 private reaction?:MoodOverride
 private optionalMood?:MoodOverride
 private frameId=0
 private last=performance.now()
 private elapsed=0
 private cameraYaw=0
 private manualYaw=0
 private zoom=DEFAULT_ZOOM
 private zoomTarget=DEFAULT_ZOOM
 private conversationTarget?:TargetPoint
 private conversationYaw=0
 private conversationInset=0
 private steering?:Steering
 private speed=0
 private gait:Gait=idleGait()
 private visualYaw=0
 private disposed=false
 private paused=false
 private reduced=false
 private controls=new Set<Control>()
 private controlSources=new Map<Control,Set<string>>()
 private resizeObserver:ResizeObserver
 private lastNearby?:string
 private pointer?:{id:number;x:number}
 private celebrateUntil=0
 private samples:number[]=[]
 private lastMetrics=0
 private resolutionAdjustments=0
 private canvas:HTMLCanvasElement
 private targetButton:HTMLButtonElement
 private marker!:THREE.Mesh<THREE.RingGeometry,THREE.MeshBasicMaterial>
 private currentTarget?:TargetPoint
 private cueProjection=new THREE.Vector3()
 private focusTarget=new THREE.Vector3()
 private cameraTarget=new THREE.Vector3()
 private desiredCamera=new THREE.Vector3()
 constructor(container:HTMLElement,save:WorldSave,private callbacks:Callbacks,reduced:boolean) {
  this.save=save;this.reduced=reduced
  this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power',alpha:false})
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25))
  this.renderer.outputColorSpace=THREE.SRGBColorSpace
  this.renderer.setClearColor(0xeaf4f7)
  this.canvas=this.renderer.domElement
  this.canvas.className='world-canvas';this.canvas.tabIndex=0;this.canvas.setAttribute('aria-label','Hibiki World 3D view. Use WASD or arrow keys to walk. E to interact. Q and R to turn camera. Use the text mode if preferred.')
  this.canvas.addEventListener('webglcontextlost',this.contextLost)
  this.canvas.addEventListener('pointerdown',this.pointerDown)
  this.canvas.addEventListener('wheel',this.wheel,{passive:false})
  this.canvas.addEventListener('pointermove',this.pointerMove)
  this.canvas.addEventListener('pointerup',this.pointerEnd)
  this.canvas.addEventListener('pointercancel',this.pointerEnd)
  this.canvas.addEventListener('lostpointercapture',this.pointerEnd)
  this.targetButton=document.createElement('button');this.targetButton.type='button';this.targetButton.className='world-target-cue';this.targetButton.hidden=true;this.targetButton.setAttribute('aria-describedby','nearby-mood nearby-order nearby-chat')
  this.targetButton.addEventListener('click',this.targetClick)
  container.replaceChildren(this.canvas,this.targetButton)
  this.scene.background=new THREE.Color(0xeaf4f7)
  this.scene.fog=new THREE.Fog(0xeaf4f7,18,48)
  this.scene.add(new THREE.HemisphereLight(0xffffff,0xd4e1e1,1.95))
  const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(-6,12,7);this.scene.add(sun)
  this.scene.add(this.group)
  this.buildZone(save.zone)
  this.resizeObserver=new ResizeObserver(this.resize);this.resizeObserver.observe(container);this.resize()
  this.cameraYaw=this.manualYaw=this.visualYaw=save.position.yaw
  this.updateCamera(0,true)
  this.notifyNearby(true)
  this.frameId=requestAnimationFrame(this.frame)
 }
 private contextLost=(event:Event)=>{event.preventDefault();if(!this.disposed)this.callbacks.unavailable()}
 private pointerDown=(event:PointerEvent)=>{
  if(this.paused||this.pointer||event.button!==0)return
  this.canvas.focus({preventScroll:true});this.canvas.setPointerCapture(event.pointerId);this.pointer={id:event.pointerId,x:event.clientX}
 }
 private pointerMove=(event:PointerEvent)=>{
  if(this.pointer?.id!==event.pointerId)return
  this.rotate((event.clientX-this.pointer.x)*-.008);this.pointer.x=event.clientX
 }
 private pointerEnd=(event:PointerEvent)=>{if(this.pointer?.id===event.pointerId)this.pointer=undefined}
 private wheel=(event:WheelEvent)=>{
  if(this.paused||document.activeElement!==this.canvas||event.ctrlKey||event.metaKey||event.altKey)return
  if(!event.deltaY)return
  event.preventDefault();this.adjustZoom(Math.sign(event.deltaY)*.55)
 }
 private targetClick=()=>{if(!this.paused&&this.currentTarget)this.callbacks.interact()}
 private resize=()=>{
  const parent=this.canvas.parentElement;if(!parent)return
  const w=parent.clientWidth,h=parent.clientHeight;if(!w||!h)return
  this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
 }
 private board?:ReturnType<typeof classroom>
 setLessonBoard(active:boolean){
  if(!this.board)return
  this.board.schedule.visible=!active
  this.board.weather.visible=active
 }
 private buildZone(zone:Zone){
  disposeGroup(this.group);this.group.clear();this.npcs=[];this.board=undefined
  if(zone==='town'){
   town(this.group);batchLandscape(this.group);this.npcs.push(makeMascot(this.group,'tama',-2.3,5.8,Math.PI),makeMascot(this.group,'mame',2.8,.4,Math.PI))
  }else{
   this.board=classroom(this.group);batchLandscape(this.group);this.npcs.push(makeMascot(this.group,'sensei',0,-3.2,Math.PI),makeMascot(this.group,'mame',4.25,3.8,Math.PI))
  }
  this.player=makeMascot(this.group,'haru',this.save.position.x,this.save.position.z,this.save.position.yaw)
  this.marker=mesh(new THREE.RingGeometry(.61,.73,32),new THREE.MeshBasicMaterial({color:0x4a9e91,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}),this.group) as THREE.Mesh<THREE.RingGeometry,THREE.MeshBasicMaterial>
  this.marker.rotation.x=-Math.PI/2;this.marker.visible=false
 }
 setSave(s:WorldSave,resetView=false){
  const changed=s.zone!==this.save.zone
  this.save=s
  if(changed)this.buildZone(s.zone)
  if(changed||resetView){
   this.clearControls();this.gait=idleGait();this.conversationTarget=undefined;this.conversationInset=0
   this.cameraYaw=this.manualYaw=this.visualYaw=s.position.yaw
   this.zoom=this.zoomTarget=DEFAULT_ZOOM;this.updateCamera(0,true)
  }
  this.player.root.position.set(s.position.x,0,s.position.z)
  this.player.root.rotation.y=this.visualYaw
  this.notifyNearby(true)
 }
 setReaction(reaction:MoodOverride|undefined,optional?:MoodOverride){this.reaction=reaction;this.optionalMood=optional}
 setConversationTarget(target:TargetPoint|undefined,inset=0){
  this.conversationTarget=target;this.conversationInset=target?Math.max(0,Math.min(.45,inset)):0
  if(target)this.conversationYaw=conversationOrbit(this.save.zone,this.save.position,target,this.manualYaw,this.zoomTarget)
 }
 setPaused(p:boolean){this.paused=p;if(p)this.clearControls();this.updateCue()}
 setReducedMotion(p:boolean){this.reduced=p;if(p)this.gait=idleGait()}
 setControl(c:Control,on:boolean,source='default'){
  const sources=this.controlSources.get(c)??new Set<string>()
  if(on&&!this.paused)sources.add(source);else sources.delete(source)
  if(sources.size){this.controlSources.set(c,sources);this.controls.add(c)}else{this.controlSources.delete(c);this.controls.delete(c)}
  if(!(this.controls.has('forward')||this.controls.has('backward')||this.controls.has('left')||this.controls.has('right'))){this.speed=0;this.steering=undefined}
 }
 clearControls(){
  this.controls.clear();this.controlSources.clear();this.speed=0;this.steering=undefined
  const pointer=this.pointer;this.pointer=undefined
  if(pointer&&this.canvas.hasPointerCapture(pointer.id)){try{this.canvas.releasePointerCapture(pointer.id)}catch{/* Pointer already canceled. */}}
 }
 resetClock(){this.last=performance.now();this.samples=[];this.lastMetrics=this.last}
 rotate(delta:number){if(!this.paused)this.manualYaw=wrapAngle(this.manualYaw+delta)}
 adjustZoom(delta:number){if(!this.paused)this.zoomTarget=clampZoom(this.zoomTarget+delta)}
 celebrate(){this.celebrateUntil=this.elapsed+1.6}
 focus(){this.canvas.focus({preventScroll:true})}
 private notifyNearby(force=false){
  const near=nearbyTarget(this.save.zone,this.save.position)
  this.currentTarget=near
  if(force||near?.id!==this.lastNearby){
   this.lastNearby=near?.id;this.callbacks.nearby(near)
   if(near){
    const npc=['tama','mame','sensei'].includes(near.id)
    this.targetButton.textContent=(npc?'Talk · ':'Inspect · ')+near.label.split(' · ')[0]+'  [E]'
    this.targetButton.setAttribute('aria-label',(npc?'Talk to ':'Interact with ')+near.label)
    this.marker.position.set(near.x,.095,near.z)
   }
  }
 }
 private updateCue(){
  const target=this.currentTarget
  this.marker.visible=!!target&&!this.paused
  if(!target||this.paused){this.targetButton.hidden=true;return}
  this.marker.material.opacity=this.reduced?.85:.71+Math.sin(this.elapsed*2.6)*.085
  const view:[number,number,number]=[this.camera.position.x,this.camera.position.y,this.camera.position.z]
  if(!cameraSightClear(this.save.zone,[target.x,1.67,target.z],view)){this.targetButton.hidden=true;return}
  this.cueProjection.set(target.x,1.67,target.z).project(this.camera)
  const w=this.canvas.clientWidth,h=this.canvas.clientHeight,v=this.cueProjection
  if(v.z< -1||v.z>1||Math.abs(v.x)>.97||Math.abs(v.y)>.94||!w||!h){this.targetButton.hidden=true;return}
  this.targetButton.hidden=false
  // The same checked near target drives the canvas cue, HUD and E interaction.
  const x=Math.max(83,Math.min(w-83,Math.round((v.x+1)*w/2)))
  const y=Math.max(40,Math.min(h-10,Math.round((1-v.y)*h/2)))
  const transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`
  if(this.targetButton.style.transform!==transform)this.targetButton.style.transform=transform
 }
 private updateCamera(dt:number,snap=false){
  const {position}=this.save,target=this.conversationTarget
  const desiredYaw=target?this.conversationYaw:this.manualYaw
  const desiredZoom=target?Math.min(this.zoomTarget,4.6):this.zoomTarget
  this.cameraYaw=snap||this.reduced?desiredYaw:dampAngle(this.cameraYaw,desiredYaw,dt,.09)
  this.zoom=snap||this.reduced?desiredZoom:this.zoom+(desiredZoom-this.zoom)*dampAlpha(dt,.13)
  this.focusTarget.set(target?position.x+(target.x-position.x)*.52:position.x,target?.id==='tama'? .98 : .88,target?position.z+(target.z-position.z)*.52:position.z)
  const desired=cameraFor(this.save.zone,position,this.cameraYaw,this.zoom)
  const seesNpc=(view:[number,number,number])=>!target||[.45,.9,1.25].every(y=>cameraSightClear(this.save.zone,[target.x,y,target.z],view))
  let safe=desired
  if(target&&!seesNpc(desired)){
   const finalView=cameraFor(this.save.zone,position,this.conversationYaw,desiredZoom)
   if(seesNpc(finalView))safe=finalView
  }
  this.desiredCamera.set(...safe)
  // Shift the framed midpoint left of the actual desktop modal overlap;
  // mobile and text views retain the centered accessible portrait.
  if(target&&this.conversationInset>0){
   const angle=Math.atan2(safe[0]-position.x,safe[2]-position.z)
   const span=this.desiredCamera.distanceTo(this.focusTarget)*Math.tan(this.camera.fov*Math.PI/360)*this.camera.aspect
   const offset=span*this.conversationInset
   this.focusTarget.x+=Math.cos(angle)*offset;this.focusTarget.z-=Math.sin(angle)*offset
  }
  if(snap||this.reduced){this.camera.position.copy(this.desiredCamera);this.cameraTarget.copy(this.focusTarget)}
  else{this.camera.position.lerp(this.desiredCamera,dampAlpha(dt,.10));this.cameraTarget.lerp(this.focusTarget,dampAlpha(dt,.095))}
  const current:[number,number,number]=[this.camera.position.x,this.camera.position.y,this.camera.position.z]
  // Necessary obstruction recovery takes precedence over an eased camera trail,
  // for both speakers during a conversation, not only the player.
  if(!cameraPlayerClear(this.save.zone,position,current)||!seesNpc(current)||(!cameraOpenSide(this.save.zone,current)&&cameraOpenSide(this.save.zone,safe)))this.camera.position.copy(this.desiredCamera)
  this.camera.lookAt(this.cameraTarget);this.camera.updateMatrixWorld()
 }
 private frame=(now:number)=>{
  if(this.disposed)return
  const frameTime=now-this.last
  const dt=boundedDelta(frameTime/1000)
  this.last=now;this.elapsed+=dt
  if(frameTime>0&&!document.hidden)this.samples.push(frameTime)
  if(this.samples.length>=60 && now-this.lastMetrics>2000){
   const sorted=this.samples.slice().sort((a,b)=>a-b);this.samples=[]
   const p50=sorted[Math.floor((sorted.length-1)*.5)],p95=sorted[Math.floor((sorted.length-1)*.95)]
   this.lastMetrics=now;this.callbacks.metrics(p50,p95,this.renderer.getPixelRatio(),this.renderer.info.render.calls)
   if((p50>36||p95>95)&&this.resolutionAdjustments<2&&this.renderer.getPixelRatio()>.76){
    this.resolutionAdjustments++;this.renderer.setPixelRatio(Math.max(.75,this.renderer.getPixelRatio()*.82));this.resize()
   }
  }
  const f=this.paused?0:Number(this.controls.has('forward'))-Number(this.controls.has('backward'))
  const s=this.paused?0:Number(this.controls.has('right'))-Number(this.controls.has('left'))
  // Fresh input follows rendered camera. A held direction only tracks deliberate
  // orbit evolution, not a sudden automatic camera side recovery at a wall.
  const viewYaw=Math.atan2(this.camera.position.x-this.cameraTarget.x,this.camera.position.z-this.cameraTarget.z)
  this.steering=steerHeading(this.steering,viewYaw,this.cameraYaw,!!(f||s))
  const travel=stepTravel(this.save.zone,this.save.position,this.speed,f,s,this.controls.has('run'),this.steering?.yaw??viewYaw,dt)
  this.speed=travel.speed
  if(travel.position!==this.save.position){
   this.save={...this.save,position:travel.position}
   this.player.root.position.set(travel.position.x,0,travel.position.z)
   this.callbacks.position(travel.position);this.notifyNearby()
  }
  this.gait=advanceGait(this.gait,travel.distance,dt)
  const facing=this.conversationTarget?Math.atan2(this.save.position.x-this.conversationTarget.x,this.save.position.z-this.conversationTarget.z):this.save.position.yaw
  this.visualYaw=this.reduced?facing:dampAngle(this.visualYaw,facing,dt,.075)
  this.player.root.rotation.y=this.visualYaw
  const celebrating=this.elapsed<this.celebrateUntil
  express(this.player,'calm',this.elapsed,false,this.reduced,celebrating)
  applyGait(this.player,this.gait,this.reduced,celebrating)
  this.npcs.forEach(n=>{
   let facing=Math.PI
   if(this.conversationTarget?.id===n.kind){
    const at=n.root.position,p=this.save.position
    const toPlayer=Math.atan2(at.x-p.x,at.z-p.z)
    const toCamera=Math.atan2(at.x-this.camera.position.x,at.z-this.camera.position.z)
    // A small glance towards the camera preserves a conversation-facing body
    // while keeping the expressive face readable from a three-quarter view.
    facing=wrapAngle(toPlayer+Math.max(-.48,Math.min(.48,wrapAngle(toCamera-toPlayer)*.4)))
   }
   n.root.rotation.y=this.reduced?facing:dampAngle(n.root.rotation.y,facing,dt,.10)
   express(n,mood(this.save.phase,n.kind as 'tama'|'mame'|'sensei',this.reaction,this.optionalMood),this.elapsed,false,this.reduced,false)
  })
  this.updateCamera(dt);this.updateCue()
  try{this.renderer.render(this.scene,this.camera)}catch{this.callbacks.unavailable();return}
  this.frameId=requestAnimationFrame(this.frame)
 }
 dispose(releaseContext=true){
  if(this.disposed)return
  this.disposed=true;cancelAnimationFrame(this.frameId);this.clearControls();this.resizeObserver.disconnect()
  this.canvas.removeEventListener('webglcontextlost',this.contextLost)
  this.canvas.removeEventListener('pointerdown',this.pointerDown)
  this.canvas.removeEventListener('wheel',this.wheel)
  this.targetButton.removeEventListener('click',this.targetClick);this.canvas.removeEventListener('pointermove',this.pointerMove)
  this.canvas.removeEventListener('pointerup',this.pointerEnd);this.canvas.removeEventListener('pointercancel',this.pointerEnd)
  this.canvas.removeEventListener('lostpointercapture',this.pointerEnd)
  // Stop input/RAF and detach the canvas immediately. Some software/WebGL
  // drivers block the click task during GL disposal, so perform resource
  // cleanup after the mode UI has changed. No renderer loop is left running.
  this.canvas.remove();this.targetButton.remove()
  const cleanup=()=>{disposeGroup(this.group);this.renderer.dispose();this.group.clear()}
  if(releaseContext)window.setTimeout(cleanup,50)
  else cleanup()
 }
}

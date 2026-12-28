"""Browser acceptance checks against the actual built entry points; no Firebase production calls."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os, sys, json, statistics, urllib.parse, time

dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
assert (dist/'world.html').exists() and (dist/'index.html').exists()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
key='hibiki-world:guest:v1'
def world_state(page):
 return page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",key)
def phase(page,value):
 page.wait_for_function("([k,v])=>JSON.parse(localStorage.getItem(k))?.phase===v",arg=[key,value])
def near(page,label):
 page.wait_for_function("(label)=>document.querySelector('#nearby-name').textContent.includes(label)&&!document.querySelector('#interact').disabled",arg=label,timeout=24000)
def press_until(page,keys,condition,arg=None):
 for k in keys: page.keyboard.down(k)
 try: page.wait_for_function(condition,arg=arg,timeout=45000)
 except Exception:
  print('Movement timeout:',keys,world_state(page),page.locator('#nearby-name').inner_text(),page.evaluate('document.activeElement.tagName'),flush=True);raise
 finally:
  for k in reversed(keys): page.keyboard.up(k)
 page.wait_for_timeout(100)
def near_keys(page,keys,label):
 press_until(page,keys,"label=>document.querySelector('#nearby-name').textContent.includes(label)&&!document.querySelector('#interact').disabled",label)
 # The current HUD (not a saved coordinate) is the interaction authority.
 # Check again after releasing the walk keys, before invoking the dialogue.
 assert label in page.locator('#nearby-name').inner_text() and page.locator('#interact').is_enabled(), (label,world_state(page))
def align_z(page,target,tolerance=.35):
 # Do not hold sprint until a debounced storage value crosses a threshold.
 # At 4.5 units/s, 850–900ms of save lag can miss Mame's entire reach band.
 # Release each bounded, ordinary-walk pulse, then let the pending 900ms save
 # settle. Correct in either direction using actual persisted movement only.
 # No app hooks, teleportation, storage writes, or simulated engine movement.
 deadline=time.monotonic()+45
 page.wait_for_timeout(1100)
 while time.monotonic()<deadline:
  before=world_state(page)['position']
  delta=target-before['z']
  if abs(delta)<=tolerance:
   print(f'3D waypoint z={before["z"]:.3f} (target {target:.2f} ± {tolerance:.2f})',flush=True)
   return
  # Ordinary walk speed is 2.65/s; short near-target pulses plus a fresh
  # observation tolerate slow frames or overshoot without assuming a FPS.
  duration=max(90,min(650,int((abs(delta)-.1)*1000/2.65)))
  page.keyboard.press('w' if delta<0 else 's',delay=duration)
  page.wait_for_timeout(1100)
 raise AssertionError(f'Could not align to z={target} with real keyboard: {world_state(page)}; {page.locator("#nearby-name").inner_text()}')
def click_choice(page,choice):
 page.locator(f'[data-choice="{choice}"]').click()
def assert_dialogue_top(page):
 # Opening a different turn must expose its heading, close and opening line,
 # even when the previous long panel was scrolled to an answer at the bottom.
 state=page.locator('#conversation').evaluate("""d=>{
  const panel=d.getBoundingClientRect(),title=d.querySelector('#speaker-title').getBoundingClientRect(),close=d.querySelector('#close-dialogue').getBoundingClientRect(),jp=d.querySelector('#dialogue-jp').getBoundingClientRect();
  return {scroll:d.scrollTop,active:document.activeElement.id,visible:title.top>=panel.top&&title.bottom<=panel.bottom&&close.top>=panel.top&&close.bottom<=panel.bottom&&jp.top>=panel.top&&jp.top<panel.bottom}
 }""")
 assert state['scroll']<=1 and state['visible'] and state['active']=='speaker-title',state
def assert_retry_visible(page):
 state=page.locator('#conversation').evaluate("""d=>{
  const r=d.getBoundingClientRect(),active=document.activeElement,focus=active.getBoundingClientRect();
  return {choice:active.dataset.choice,visible:focus.top>=r.top&&focus.bottom<=r.bottom}
 }""")
 assert state.get('choice') and state['visible'],state
def rainy_day(page,touch=False):
 saved=world_state(page);core=core_snapshot(page)
 def act(selector):
  button=page.locator(selector)
  if touch:button.tap()
  else:button.click()
 def choose(choice):
  act(f'[data-choice="{choice}"]')
 def check(turn,mood):
  assert_dialogue_top(page)
  assert turn in page.locator('#lesson-board').inner_text()
  assert page.locator('#dialogue-mood').inner_text().lower()=='looks '+mood
  assert page.locator('[data-npc="sensei"] .mood-tag').inner_text()==mood
  assert not page.locator('#optional-chat').is_visible()
  if os.getenv('HIBIKI_LESSON_CAPTURE'):
   page.wait_for_timeout(500)
   page.screenshot(path=f'/tmp/rain-{page.viewport_size["width"]}-{mood}-{turn[:2]}.png')
 def retry(choice,hint):
  choose(choice)
  assert hint in page.locator('#dialogue-feedback').inner_text()
  bounds=page.evaluate("""()=>{
   const panel=document.querySelector('#conversation').getBoundingClientRect()
   const focus=document.activeElement.getBoundingClientRect()
   return {id:document.activeElement.id,above:focus.top-panel.top,below:panel.bottom-focus.bottom}
  }""")
  # Leave room for the focus outline even when browser scroll offsets round.
  assert bounds['id']=='dialogue-feedback' and min(bounds['above'],bounds['below'])>=12,(page.viewport_size,choice,bounds)
 act('#lesson-start');check('Class B','happy')
 choose('seat');check('01','calm')
 act('#aid summary');retry('schedule','timetable')
 assert page.locator('#aid').evaluate('d=>d.open')
 choose('forecast');check('02','pleased');retry('sun','all day')
 choose('umbrella');check('03','happy')
 act('#aid summary');retry('wish','wish');retry('rule','arrangement')
 choose('habit');check('おさらい','proud')
 assert 'dismissed' in page.locator('#continue-dialogue').inner_text()
 if touch:
  act('#continue-dialogue')
 else:
  act('#lesson-start');check('Class B','happy')
  page.keyboard.press('Escape')
 assert not page.locator('#conversation').is_visible()
 assert page.locator('[data-npc="sensei"] .mood-tag').inner_text()=='proud'
 assert saved==world_state(page) and core==core_snapshot(page)
 click_interact(page)
 assert not page.locator('#lesson-board').is_visible()
def close(page):
 page.locator('#continue-dialogue').click()
def click_interact(page):
 page.locator('#interact').click()
 page.locator('#conversation[open]').wait_for()
def optional_errors(page,issues):
 page.on('pageerror',lambda e:issues.append(str(e)))
def core_snapshot(page):
 return page.evaluate("()=>Object.fromEntries(Object.keys(localStorage).filter(k=>!k.startsWith('hibiki-world:')).map(k=>[k,localStorage.getItem(k)]))")
def assert_no_world_loaded(requests):
 assert not any('/assets/world-' in x or '/assets/scene-' in x or '/world.html' in x for x in requests),requests
with sync_playwright() as p:
 chromium=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 try:
  section=os.getenv('HIBIKI_WORLD_TEST_SECTION','all')
  if section in ('all','conversation'):
   # Deterministic device speech double in a real browser. This verifies UI
   # contracts/utterance requests, not audible synthetic voice quality.
   ctx=chromium.new_context(viewport={'width':1200,'height':760},reduced_motion='reduce')
   ctx.add_init_script("""(()=>{
    const probe=window.__speechProbe={voices:[],calls:[],events:[],cancels:0,failNext:false,failCancel:false};
    const engine=new EventTarget();engine.getVoices=()=>probe.voices;
    engine.speak=u=>{if(probe.failNext){probe.failNext=false;throw Error('test device error')}probe.calls.push({text:u.text,lang:u.lang,rate:u.rate,voice:u.voice?.name,local:u.voice?.localService});probe.events.push({start:u.onstart,end:u.onend,error:u.onerror})};
    engine.cancel=()=>{probe.cancels++;if(probe.failCancel)throw Error('test cancel failure')};
    probe.setVoices=voices=>{probe.voices=voices;engine.dispatchEvent(new Event('voiceschanged'))};
    probe.fire=(i,event)=>probe.events[i]?.[event]?.();
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:engine});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {constructor(text){this.text=text}}});
   })()""")
   page=ctx.new_page();page.set_default_timeout(12000);issues=[];optional_errors(page,issues)
   page.goto(url+'/world.html');page.locator('canvas').wait_for(timeout=24000)
   core=core_snapshot(page);page.locator('canvas').focus();near_keys(page,['w','a'],'Tama')
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   assert not page.locator('#optional-chat').is_visible()
   assert 'No Japanese voice' in page.locator('#speech-status').inner_text()
   page.locator('#listen-jp').click();assert page.evaluate('__speechProbe.calls.length')==0
   voices=[{'lang':'en-US','name':'English','localService':True,'default':True},{'lang':'ja-JP','name':'Remote Japanese','localService':False,'default':True},{'lang':'ja-JP','name':'Local Japanese','localService':True,'default':False}]
   page.evaluate('v=>__speechProbe.setVoices(v)',voices)
   assert 'ready' in page.locator('#speech-status').inner_text() and page.evaluate('__speechProbe.calls.length')==0
   page.locator('#listen-jp').focus();page.keyboard.press('Enter')
   assert page.evaluate('__speechProbe.calls[0]')=={'text':'こんにちは！がっこうへいくんですか。','lang':'ja-JP','rate':1,'voice':'Local Japanese','local':True}
   page.evaluate("__speechProbe.fire(0,'start')");assert 'Playing' in page.locator('#speech-status').inner_text()
   page.evaluate('__speechProbe.failCancel=true');page.locator('#listen-jp').click()
   assert page.evaluate('__speechProbe.calls.length')==1 and 'would not stop' in page.locator('#speech-status').inner_text() and page.locator('#stop-jp').is_enabled()
   page.evaluate('__speechProbe.failCancel=false');page.locator('#stop-jp').click();assert 'stopped' in page.locator('#speech-status').inner_text().lower()
   page.locator('#speech-pace').select_option('slow');assert 'stopped' in page.locator('#speech-status').inner_text().lower()
   page.locator('#listen-jp').click();assert page.evaluate('__speechProbe.calls[1].rate')==.76
   page.evaluate("__speechProbe.fire(0,'end');__speechProbe.fire(0,'error')");assert 'Requesting' in page.locator('#speech-status').inner_text()
   page.evaluate("__speechProbe.fire(1,'start')");page.locator('#stop-jp').focus();page.keyboard.press('Space')
   assert 'stopped' in page.locator('#speech-status').inner_text().lower()
   page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels');click_choice(page,'yes-school');phase(page,'help-mame')
   assert page.evaluate('__speechProbe.cancels')==cancel+1 and page.evaluate('__speechProbe.calls.length')==3
   assert page.locator('#optional-chat').is_visible();saved=world_state(page)
   # Tama: both personal topic branches, meaningful questions and no save changes.
   page.locator('#optional-chat').click();assert 'optional conversation' in page.locator('#chat-caption').inner_text().lower()
   click_choice(page,'time');click_choice(page,'900');assert 'departure time' in page.locator('#dialogue-feedback').inner_text()
   page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels');click_choice(page,'840')
   assert page.evaluate('__speechProbe.cancels')==cancel+1 and '八時四十分' in page.locator('#dialogue-jp').inner_text()
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks pleased';close(page);assert world_state(page)==saved
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for();page.locator('#optional-chat').click();click_choice(page,'direction');click_choice(page,'back');assert 'まっすぐ' in page.locator('#dialogue-feedback').inner_text()
   click_choice(page,'straight');page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels');page.keyboard.press('Escape')
   assert not page.locator('#conversation[open]').count() and page.evaluate('__speechProbe.cancels')==cancel+1 and world_state(page)==saved
   # Mame: optional topic is unavailable until note help succeeds, then both
   # vocabulary and the N3 personal-habit branch are replayable.
   page.locator('#mode-text').click();page.locator('[data-target="mame"]').click();click_interact(page)
   assert not page.locator('#optional-chat').is_visible();click_choice(page,'help');phase(page,'find-door');saved=world_state(page)
   page.locator('#optional-chat').click();assert page.locator('[data-npc="mame"] .mood-tag').inner_text()=='happy'
   click_choice(page,'vocab');click_choice(page,'close');assert '調べる' in page.locator('#dialogue-feedback').inner_text();click_choice(page,'look-up');page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels');page.locator('#close-dialogue').click()
   assert page.evaluate('__speechProbe.cancels')==cancel+1
   assert world_state(page)==saved and page.locator('[data-npc="mame"] .mood-tag').inner_text()=='relieved' and page.locator('#typed-answer').input_value()==''
   click_interact(page);page.locator('#optional-chat').click();click_choice(page,'habit');page.locator('#typed-answer').fill('別の答えです。');page.locator('#typed-form button').click()
   assert 'cannot be evaluated' in page.locator('#dialogue-feedback').inner_text() and page.locator('#typed-answer').input_value()=='別の答えです。';page.locator('#listen-jp').click()
   assert all('別の答え' not in call['text'] for call in page.evaluate('__speechProbe.calls'))
   page.locator('#typed-answer').fill('毎晩、文法を復習することにしています。');page.locator('#typed-form button').click();assert '自分で決めた' in page.locator('#dialogue-jp').inner_text();close(page);assert world_state(page)==saved and page.locator('#typed-answer').input_value()==''
   click_interact(page);page.locator('#optional-chat').click();click_choice(page,'habit');page.locator('#typed-answer').fill('個人的な練習メモ');page.locator('#close-dialogue').click()
   assert page.locator('#typed-answer').input_value()=='' and world_state(page)==saved
   # Retain Mame's existing story reaction while another NPC has an optional mood.
   page.locator('[data-target="door-a"]').click();click_interact(page);close(page)
   assert page.locator('[data-npc="mame"] .mood-tag').inner_text()=='grumpy'
   page.locator('[data-target="tama"]').click();click_interact(page);page.locator('#optional-chat').click();click_choice(page,'time')
   assert page.locator('[data-npc="tama"] .mood-tag').inner_text()=='calm' and page.locator('[data-npc="mame"] .mood-tag').inner_text()=='grumpy';close(page)
   assert page.locator('[data-npc="tama"] .mood-tag').inner_text()=='pleased' and page.locator('[data-npc="mame"] .mood-tag').inner_text()=='grumpy'
   # Teacher: primary lesson remains mandatory; optional listening is unlocked only after completion.
   page.locator('[data-target="door-b"]').click();page.locator('#interact').click();phase(page,'class-comprehension')
   page.locator('[data-target="sensei"]').click();click_interact(page);assert not page.locator('#optional-chat').is_visible()
   click_choice(page,'library-nine');assert not page.locator('#optional-chat').is_visible();click_choice(page,'arranged');phase(page,'complete');saved=world_state(page)
   page.locator('#optional-chat').click();assert page.locator('#listen-first').is_visible()
   for selector in ['#dialogue-jp','#aid','#dialogue-options','#typed-form']:assert not page.locator(selector).is_visible(),selector
   assert '体育館' not in page.locator('#conversation').inner_text(),'premature announcement answer'
   page.evaluate('__speechProbe.setVoices([])');page.locator('#listen-jp').click()
   assert 'No Japanese voice' in page.locator('#speech-status').inner_text() and not page.locator('#dialogue-options').is_visible()
   page.locator('#reveal-transcript').click();assert page.locator('#dialogue-jp').is_visible() and page.locator('#aid').is_visible() and page.locator('#dialogue-options').is_visible()
   page.locator('#aid summary').click()
   click_choice(page,'gym-three');assert 'Try listening again' in page.locator('#dialogue-feedback').inner_text() and page.locator('#dialogue-jp').is_visible()
   assert_retry_visible(page)
   click_choice(page,'gym-two');assert page.locator('#typed-answer').is_visible();assert_dialogue_top(page)
   page.locator('#typed-answer').fill('明後日は午後三時に体育館に集まることになっています。');page.locator('#typed-form button').click();assert 'cannot be evaluated' in page.locator('#dialogue-feedback').inner_text()
   page.locator('#typed-answer').fill('明後日は午後２時に体育館で集まることになっています。');page.locator('#typed-form button').click();assert 'すばらしい' in page.locator('#dialogue-jp').inner_text();page.evaluate('v=>__speechProbe.setVoices(v)',voices);page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels');close(page)
   assert page.evaluate('__speechProbe.cancels')==cancel+1
   assert world_state(page)==saved and core_snapshot(page)==core
   # A seat change cancels owned speech and Escape dismisses the lesson.
   click_interact(page);page.locator('#lesson-start').click()
   page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels')
   click_choice(page,'seat');assert page.evaluate('__speechProbe.cancels')==cancel+1
   page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels')
   page.keyboard.press('Escape');assert page.evaluate('__speechProbe.cancels')==cancel+1
   assert world_state(page)==saved and core_snapshot(page)==core
   # Revisit in actual 3D. A requested voice unlocks the choices without
   # revealing transcript; error, WebGL mode loss and BF-cache closure cancel it.
   page.locator('#mode-3d').click();page.locator('canvas').wait_for(timeout=24000);page.locator('canvas').focus();page.keyboard.press('e');page.locator('#conversation[open]').wait_for();page.locator('#optional-chat').click()
   assert not page.locator('#dialogue-jp').is_visible() and not page.locator('#dialogue-options').is_visible()
   page.evaluate('v=>__speechProbe.setVoices(v)',voices);page.locator('#listen-jp').click()
   assert not page.locator('#dialogue-options').is_visible() and not page.locator('#dialogue-jp').is_visible(),'pending request revealed answers'
   last=page.evaluate('__speechProbe.events.length-1');page.wait_for_timeout(150)
   assert not page.locator('#dialogue-options').is_visible(),'delayed onset revealed answers'
   page.evaluate("i=>__speechProbe.fire(i,'error')",last);assert 'could not play' in page.locator('#speech-status').inner_text() and not page.locator('#dialogue-options').is_visible()
   page.locator('#listen-jp').click();last=page.evaluate('__speechProbe.events.length-1');page.evaluate("i=>__speechProbe.fire(i,'start')",last)
   assert 'Playing' in page.locator('#speech-status').inner_text() and not page.locator('#dialogue-options').is_visible(),'onset alone revealed answers'
   page.evaluate("i=>__speechProbe.fire(i,'end')",last);assert page.locator('#dialogue-options').is_visible() and not page.locator('#dialogue-jp').is_visible()
   page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels')
   page.locator('canvas').dispatch_event('webglcontextlost',{'cancelable':True});page.locator('#text-map').wait_for();assert page.locator('#conversation[open]').count()==1
   assert page.evaluate('__speechProbe.cancels')==cancel+1 and 'stopped' in page.locator('#speech-status').inner_text().lower()
   click_choice(page,'gym-two');page.locator('#typed-answer').fill('保存しない練習メモ');page.locator('#listen-jp').click();cancel=page.evaluate('__speechProbe.cancels')
   page.evaluate("()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))}")
   assert not page.locator('#conversation[open]').count() and page.evaluate('__speechProbe.cancels')==cancel+1
   assert page.locator('#typed-answer').input_value()=='' and all('練習メモ' not in call['text'] for call in page.evaluate('__speechProbe.calls'))
   assert page.locator('[data-npc="sensei"] .mood-tag').inner_text()=='proud' and world_state(page)==saved and core_snapshot(page)==core and not issues,issues
   print('Conversation: actual 3D/text entry gates, all topic branches, optional mood reset, finite typing, deterministic Japanese voice/replay/slow/stop/error/stale events, concealed listening/reveal, mode/history closure and save isolation OK',flush=True)
   ctx.close()

  if section in ('all','feel'):
   ctx=chromium.new_context(viewport={'width':1200,'height':760},reduced_motion='no-preference')
   page=ctx.new_page();page.set_default_timeout(12000);issues=[];optional_errors(page,issues)
   page.goto(url+'/world.html');page.locator('canvas').wait_for(timeout=24000)
   cue=page.locator('.world-target-cue');assert not cue.is_visible() and page.locator('#interact').is_disabled()
   page.locator('canvas').focus();near_keys(page,['w','a'],'Tama');cue.wait_for()
   assert 'Tama' in cue.get_attribute('aria-label') and page.locator('#interact').is_enabled()
   cue.click();page.locator('#conversation[open]').wait_for()
   assert page.locator('#speaker-title').inner_text()=='Tama' and not cue.is_visible()
   canvas_box=page.locator('canvas').bounding_box();dialog_box=page.locator('#conversation').bounding_box()
   assert dialog_box['x']>canvas_box['x']+canvas_box['width']*.52,'desktop conversation covers framed character center'
   stopped=world_state(page)['position'];page.keyboard.down('w');page.wait_for_timeout(1000);page.keyboard.up('w')
   assert world_state(page)['position']==stopped,'modal allowed movement'
   page.keyboard.press('Escape');assert not page.locator('#conversation[open]').count()
   cue.wait_for();page.locator('#reduce-motion').check();page.locator('canvas').focus()
   # Move into the open plaza, then compare static real WebGL pixels for zoom/orbit.
   align_z(page,1.1)
   def frame():
    result=page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>{const png=document.querySelector('canvas').toDataURL('image/png');const img=new Image();img.onload=()=>{const tmp=document.createElement('canvas');tmp.width=24;tmp.height=24;const c=tmp.getContext('2d');c.drawImage(img,0,0,24,24);const pixels=c.getImageData(0,0,24,24).data;const colors=new Set();for(let i=0;i<pixels.length;i+=4)colors.add(`${pixels[i]},${pixels[i+1]},${pixels[i+2]}`);resolve({png,colors:colors.size})};img.src=png}))")
    assert result['colors']>12,'blank WebGL frame cannot verify camera change'
    return result['png']
   page.wait_for_timeout(200);a=frame()
   page.locator('#zoom-in').click();page.wait_for_timeout(200);b=frame();assert a!=b,'zoom-in did not alter rendered view'
   page.locator('#zoom-out').click();page.wait_for_timeout(200);c=frame();assert c!=b,'zoom-out did not alter rendered view'
   page.locator('canvas').focus();page.keyboard.press('q');page.keyboard.press('q');page.keyboard.press('q');page.wait_for_timeout(150);d=frame();assert d!=c,'orbit did not alter rendered view'
   before=world_state(page)['position'];page.keyboard.press('w',delay=520);page.wait_for_timeout(1100);after=world_state(page)['position']
   assert after['x']<before['x']-.2 and abs(after['z']-before['z'])<.25,(before,after)
   page.wait_for_timeout(1100);assert world_state(page)['position']==after,'post-release drift'
   # Actual facade collision and unchanged quest prerequisite from text walk position.
   page.locator('#mode-text').click();page.locator('[data-target="door-a"]').click();page.locator('#mode-3d').click();page.locator('canvas').wait_for()
   phase(page,'orientation');page.locator('canvas').focus();page.keyboard.press('w',delay=1800);page.wait_for_timeout(1100)
   stop=world_state(page)['position'];assert -7.78<=stop['z']<-6.1,stop
   page.wait_for_timeout(1100);assert world_state(page)['position']==stop,'wall release drift'
   assert world_state(page)['zone']=='town' and not issues,issues
   page.on('dialog',lambda d:d.accept());page.locator('#restart').click();page.locator('canvas').focus()
   # Holding a direction toward the station roof must never reverse when camera
   # chooses a safe side. Observe monotonic saved coordinates, then release.
   page.keyboard.down('s')
   positions=[]
   try:
    for _ in range(5):page.wait_for_timeout(500);positions.append(world_state(page)['position']['z'])
   finally:page.keyboard.up('s')
   page.wait_for_timeout(1100);at=world_state(page)['position']
   assert all(b>=a-.01 for a,b in zip(positions,positions[1:])),positions
   assert 8<at['z']<=10.33,at
   page.keyboard.press('q');page.keyboard.press('q');page.wait_for_timeout(250)
   page.keyboard.press('d',delay=650);page.wait_for_timeout(1100);escaped=world_state(page)['position']
   assert abs(escaped['x']-at['x'])+abs(escaped['z']-at['z'])>.15,'could not move away from canopy corner'
   # Multiple native sources may hold the same direction; releasing one must
   # not erase the other. Reset to known open route through normal UI.
   page.locator('#restart').click();page.locator('canvas').focus()
   page.keyboard.down('w');page.keyboard.down('ArrowUp');page.wait_for_timeout(350);page.keyboard.up('w')
   first=world_state(page)['position'];page.wait_for_timeout(1100);second=world_state(page)['position']
   assert second['z']<first['z']-.2,'releasing W canceled held ArrowUp';page.keyboard.up('ArrowUp')
   page.wait_for_timeout(1100);page.keyboard.down('w')
   pad=page.locator('[data-control="forward"]');pad.focus();page.keyboard.press('Space');page.wait_for_timeout(350)
   first=world_state(page)['position'];page.wait_for_timeout(1100);second=world_state(page)['position']
   assert second['z']<first['z']-.2,'releasing pad canceled held W';page.keyboard.up('w')
   page.wait_for_timeout(1100);at=world_state(page)['position'];page.wait_for_timeout(500);assert world_state(page)['position']==at
   assert not issues,issues
   ctx.close();print('Feel: actual target cue, desktop dialog, paused stop, render zoom/orbit, camera-relative movement, facade collision and release OK',flush=True)

  if section in ('all','interaction'):
   # Regression: both before and after Tama, reach Mame through genuine 3D movement.
   ctx=chromium.new_context(viewport={'width':1120,'height':760},reduced_motion='reduce')
   page=ctx.new_page();page.set_default_timeout(12000);issues=[];optional_errors(page,issues)
   page.goto(url+'/world.html');page.locator('canvas').wait_for(timeout=24000)
   page.locator('canvas').focus()
   # Deliberately walk past the Mame row, like the failed CI run (z=-1.609).
   # A horizontal-only route cannot reach Mame from here; the controller
   # must recover southward through real key movement before approaching.
   align_z(page,-2.1)
   assert abs(world_state(page)['position']['z']-.4)>1.95
   align_z(page,1.1);near_keys(page,['d'],'Mame')
   assert 'Mission order' in page.locator('#nearby-order').inner_text() and 'Meet Tama' in page.locator('#nearby-order').inner_text()
   page.keyboard.press('e');gate_open=page.locator('#conversation[open]').count()==1
   print('Mame before Tama: dialog opened =',gate_open, 'notice =',page.locator('#notice').inner_text(),flush=True)
   if gate_open:
    assert 'Tama' in page.locator('#dialogue-feedback').inner_text()
    assert 'タマさん' in page.locator('#dialogue-jp').inner_text()
    assert 'Tama' in page.locator('#dialogue-en').text_content()
    assert page.locator('#dialogue-mood').inner_text().lower()=='looks sad'
    assert page.locator('#dialogue-face').is_visible()
    close(page)
   phase(page,'orientation');assert page.locator('#nearby-mood').inner_text().lower()=='looks sad'
   assert page.locator('[data-npc="mame"] .mood-tag').inner_text()=='sad'
   assert 'reaction' not in world_state(page) and world_state(page)['review']==[]
   page.locator('#mode-text').click();assert page.locator('#nearby-mood').inner_text().lower()=='looks sad'
   assert 'Meet Tama' in page.locator('#nearby-order').inner_text()
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   # Deterministic browser lifecycle event regression: retained DOM with an open
   # gate modal must discard the stale portrait before resetting session flavor.
   page.evaluate("()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))}")
   assert not page.locator('#conversation[open]').count()
   assert page.locator('#nearby-mood').inner_text().lower()=='looks worried';phase(page,'orientation')
   assert 'Meet Tama' in page.locator('#nearby-order').inner_text()
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks sad';close(page)
   page.reload(wait_until='domcontentloaded');page.locator('#text-map').wait_for()
   assert page.locator('#nearby-mood').inner_text().lower()=='looks worried';phase(page,'orientation')
   page.locator('#mode-3d').click();page.locator('canvas').wait_for(timeout=24000)
   page.on('dialog',lambda d:d.accept());page.locator('#restart').click()
   assert world_state(page)['position']=={'x':0,'z':6.4,'yaw':0}
   page.locator('canvas').focus();near_keys(page,['w','a'],'Tama')
   page.keyboard.press('E');page.locator('#conversation[open]').wait_for();click_choice(page,'yes-school');close(page)
   phase(page,'help-mame');page.locator('canvas').focus();align_z(page,1.1);near_keys(page,['d'],'Mame')
   # A journal summary retains focus when a user opens the clue/reading note.
   page.locator('#notes summary').first.click();assert page.evaluate('document.activeElement.tagName')=='SUMMARY'
   page.keyboard.press('e');focus_open=page.locator('#conversation[open]').count()==1
   print('Mame after Tama, focused summary: dialog opened =',focus_open,flush=True)
   if focus_open:
    assert page.locator('#speaker-title').inner_text()=='Mame';close(page)
   assert gate_open and focus_open, f'Mame gate={gate_open}; journal focus={focus_open}'
   # Focused native controls and Mac-style modifier chords cannot cause dead interactions.
   for selector in ['#mode-3d','#reduce-motion','.study-link','#interact']:
    page.locator(selector).focus();page.keyboard.press('E');page.locator('#conversation[open]').wait_for()
    assert page.locator('#speaker-title').inner_text()=='Mame';close(page)
   page.locator('#notes summary').first.focus()
   for chord in ['Meta+e','Control+e','Alt+e']:
    page.keyboard.press(chord);assert not page.locator('#conversation[open]').count(),chord
   page.locator('#notes summary').first.dispatch_event('keydown',{'key':'e','isComposing':True,'bubbles':True})
   assert not page.locator('#conversation[open]').count(),'IME started unexpected dialogue'
   page.keyboard.down('e');page.locator('#conversation[open]').wait_for();close(page)
   page.keyboard.down('e');assert not page.locator('#conversation[open]').count(),'held E reopened the modal'
   page.keyboard.up('e');page.keyboard.press('e');page.locator('#conversation[open]').wait_for();close(page)
   for native_key in ['Enter','Space']:
    page.locator('#interact').focus();page.keyboard.press(native_key);page.locator('#conversation[open]').wait_for()
    assert page.locator('#speaker-title').inner_text()=='Mame';close(page)
   # Probe the global listener outside a modal with disposable editable DOM.
   # There is currently no nonmodal text field in World; this protects future HUD inputs.
   page.evaluate("""()=>{const el=document.createElement('div');el.id='editing-probe';el.innerHTML='<input id="probe-input" type="text"><div id="probe-content" contenteditable="true"></div>';document.body.append(el)}""")
   for selector in ['#probe-input','#probe-content']:
    page.locator(selector).focus();assert page.locator(selector).evaluate('el=>document.activeElement===el')
    page.keyboard.press('e');assert not page.locator('#conversation[open]').count(),(selector,page.evaluate('document.activeElement.id'))
    assert page.locator(selector).evaluate("el=>el.value??el.textContent")=='e'
   # Exercise close and immediate new focus in a single browser task before
   # the queued native close event can run (ordinary click, not app internals).
   for method in ['#close-dialogue','#continue-dialogue']:
    page.locator('#interact').focus();page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
    page.evaluate("""selector=>{document.querySelector(selector).click();document.querySelector('#probe-input').focus()}""",method)
    page.wait_for_timeout(100);assert page.evaluate("document.activeElement.id==='probe-input'"),'stale close stole editor focus'
    page.keyboard.press('e');assert not page.locator('#conversation[open]').count()
   # Escape follows the native cancel path; a fresh E opens exactly one modal.
   page.locator('#interact').focus();page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   page.keyboard.press('Escape');assert not page.locator('#conversation[open]').count()
   assert page.evaluate("document.activeElement.id==='interact'")
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for();page.wait_for_timeout(100)
   assert page.locator('#conversation[open]').count()==1
   page.keyboard.press('Escape');assert not page.locator('#conversation[open]').count()
   page.locator('#editing-probe').evaluate('el=>el.remove()')
   page.locator('canvas').focus();page.keyboard.down('d');page.keyboard.press('e');page.locator('#conversation[open]').wait_for();close(page)
   page.wait_for_timeout(1100);stopped=world_state(page)['position']
   page.keyboard.down('d');page.wait_for_timeout(1100)
   assert world_state(page)['position']==stopped,'held movement resumed after dialogue pause'
   page.keyboard.up('d')
   # The text fallback advertises the same shortcut and preserves the quest gate.
   page.locator('#mode-text').click();page.locator('[data-target="mame"]').click()
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   assert page.locator('#speaker-title').inner_text()=='Mame';close(page)
   phase(page,'help-mame');assert not issues,issues;ctx.close()
   print('Interaction: prerequisite dialogue, focused HUD/journal, uppercase E, modifiers/IME, held E/movement, native activation, editable input and text shortcut OK',flush=True)

  if section in ('all','desktop'):
   ctx=chromium.new_context(viewport={'width':1040,'height':720},reduced_motion='reduce')
   page=ctx.new_page();page.set_default_timeout(12000);errors=[];optional_errors(page,errors);requests=[]
   page.on('request',lambda req:requests.append(req.url))
   page.goto(url+'/')
   page.locator('header button').first.wait_for()
   page.get_by_role('link',name='Hibiki World',exact=False).wait_for()
   assert_no_world_loaded(requests)
   for expected in ['模試　Mock A–F','読解　Reading room','All 17 types · Review mistakes','Kotoba','Bunpō','Pustaka','Progres & cadangan']:
    assert page.get_by_text(expected,exact=False).first.is_visible(),expected
   level=page.locator('#level');level.select_option('4');assert level.input_value()=='4'
   level.select_option('3');assert level.input_value()=='3';level.select_option('')
   page.get_by_text('Kotoba',exact=True).first.click();page.locator('.opt').first.click()
   page.locator('header button').first.click()
   page.get_by_text('Start practice →').first.click();page.locator('.opt').first.click()
   page.locator('header button').first.click()
   page.get_by_text('模試　Mock A–F').click()
   for name in 'ABCDEF': assert page.get_by_text('Mock '+name,exact=True).is_visible()
   page.get_by_text('Mock B',exact=True).click()
   page.evaluate('begin();mark(2);jump(1);mark(3)')
   deadline=page.evaluate('s.exams.B.until')
   page.locator('header button').first.click()
   core=core_snapshot(page);assert 'hibiki-six' in core and deadline
   assert_no_world_loaded(requests)
   print('Core dashboard and mock B local state captured',flush=True)
   # The genuine 3D entry, not a mocked renderer.
   page.get_by_role('link',name='Hibiki World',exact=False).click()
   assert page.url.endswith('/world.html')
   page.locator('canvas.world-canvas').wait_for(timeout=18000)
   assert any('/assets/scene-' in r for r in requests),'3D chunk not requested'
   page.locator('canvas').focus()
   near_keys(page,['w','a'],'Tama')
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   native=page.evaluate("()=>({api:!!window.speechSynthesis, japanese:window.speechSynthesis?.getVoices().filter(v=>/^ja(?:[-_]|$)/i.test(v.lang)).length??0, pending:window.speechSynthesis?.pending??false,speaking:window.speechSynthesis?.speaking??false})")
   assert not native['pending'] and not native['speaking'],'native audio autoplayed on dialogue entry'
   if page.locator('#listen-jp').is_enabled():page.locator('#listen-jp').click();page.wait_for_timeout(200)
   if page.locator('#stop-jp').is_enabled():page.locator('#stop-jp').click()
   print('Native speech API inventory (no audible-quality claim):',native,page.locator('#speech-status').inner_text(),flush=True)
   click_choice(page,'other');assert 'valid' in page.locator('#dialogue-feedback').inner_text()
   phase(page,'orientation')
   click_choice(page,'yes-school');phase(page,'help-mame')
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks pleased'
   close(page);page.wait_for_timeout(200)
   print('Tama real 3D orientation passed',flush=True)
   # Go down the street, then across to Mame. Actual keys alter saved position.
   page.locator('canvas').focus()
   align_z(page,1.1)
   near_keys(page,['d'],'Mame')
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks worried'
   click_choice(page,'leave');phase(page,'help-mame')
   click_choice(page,'help');phase(page,'find-door')
   assert '右の教室' in page.locator('#dialogue-jp').inner_text()
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks relieved'
   close(page)
   print('Mame real 3D help and clue passed',flush=True)
   # Navigate to both actual 3D classroom doors. A wrong spatial choice is recoverable.
   page.locator('canvas').focus()
   align_z(page,-5.45)
   near_keys(page,['a'],'Classroom A')
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   assert '左の教室' in page.locator('#dialogue-jp').inner_text();phase(page,'find-door')
   assert 'not at you' in page.locator('#dialogue-feedback').inner_text()
   assert page.locator('#dialogue-mood').inner_text().lower()=='mame looks grumpy' and page.locator('#dialogue-face').is_visible()
   assert page.locator('[data-npc="mame"] .mood-tag').inner_text()=='grumpy'
   close(page);page.wait_for_timeout(200);page.locator('canvas').focus()
   near_keys(page,['d'],'Classroom B')
   page.keyboard.press('e');phase(page,'class-comprehension');assert world_state(page)['zone']=='classroom'
   assert page.locator('[data-npc="mame"] .mood-tag').inner_text()=='happy'
   print('Both classroom doors reached by real 3D movement; wrong door retry and entry passed',flush=True)
   # Resume in the classroom, then demonstrate the same state in accessible text view.
   page.reload(wait_until='domcontentloaded',timeout=45000);page.locator('canvas').wait_for(timeout=25000);phase(page,'class-comprehension')
   page.locator('#mode-text').click();assert not page.locator('canvas').count()
   page.locator('[data-target="mame"]').click();click_interact(page)
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks happy';close(page)
   # Walk back through the exit and return to the classroom center aisle before resuming 3D.
   page.locator('[data-target="exit"]').click();page.locator('#interact').click();assert world_state(page)['zone']=='town'
   page.locator('[data-target="door-b"]').click();page.locator('#interact').click();assert world_state(page)['zone']=='classroom'
   print('Text mode Mame happy transition and classroom exit/re-entry passed',flush=True)
   page.locator('#mode-3d').click();page.locator('canvas').wait_for(timeout=16000)
   page.locator('canvas').focus()
   near_keys(page,['w'],'Mochi-sensei')
   page.keyboard.press('e');page.locator('#conversation[open]').wait_for()
   assert not page.locator('#lesson-start').is_visible()
   click_choice(page,'library-ten');phase(page,'class-comprehension')
   click_choice(page,'library-nine');phase(page,'class-response')
   page.locator('#typed-answer').focus();page.keyboard.press('e');assert page.locator('#typed-answer').input_value()=='e'
   page.locator('#typed-answer').fill('別の答えです。');page.locator('#typed-form button').click()
   assert 'cannot be evaluated' in page.locator('#dialogue-feedback').inner_text();phase(page,'class-response')
   page.locator('#typed-answer').fill('明日は９時に図書室に集まることになっています。')
   page.locator('#typed-form button').click();phase(page,'complete')
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks proud'
   rainy_day(page)
   close(page);assert page.locator('#complete-banner').is_visible()
   assert core_snapshot(page)==core,'World modified regular Hibiki state'
   page.locator('#mode-text').click();page.reload(wait_until='domcontentloaded',timeout=45000);page.locator('#text-map').wait_for();phase(page,'complete')
   assert not page.locator('canvas').count(),'text preference not retained'
   page.locator('[data-target="sensei"]').click();click_interact(page);assert 'お疲れさまでした' in page.locator('#dialogue-jp').inner_text();close(page)
   page.on('dialog',lambda d:d.accept())
   page.locator('#restart').click();phase(page,'orientation')
   assert core_snapshot(page)==core,'World restart modified regular Hibiki state'
   page.get_by_role('link',name='Regular study',exact=False).first.click()
   page.locator('header button').first.wait_for()
   assert page.evaluate('s.exams.B.until')==deadline
   assert page.evaluate('s.exams.B.answers[0]')==2 and page.evaluate('s.exams.B.answers[1]')==3
   print('Desktop: core entry/lazy chunks, real keyboard 3D movement & interactions, authored retry, classroom, all three moods, resume/replay, regular storage and mock timer isolation OK',flush=True)
   assert not errors,errors
   ctx.close()

  if section in ('all','fallback'):
   # Device-independent WebGL-unavailable fallback. It must be playable rather than a failure screen.
   ctx=chromium.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
   ctx.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl2'||type==='webgl'||type==='experimental-webgl')return null;return original.call(this,type,...args)}""")
   ctx.add_init_script("Object.defineProperty(window,'speechSynthesis',{configurable:true,value:undefined});Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:undefined})")
   page=ctx.new_page();page.set_default_timeout(12000);issues=[];optional_errors(page,issues)
   page.goto(url+'/world.html');page.locator('#text-map').wait_for(timeout=16000)
   assert 'same adventure' in page.locator('#notice').inner_text()
   # Equivalent order gates and reactions in non-WebGL view: no bypass, clue or credit.
   for target in ['door-a','door-b','mame']:
    page.locator(f'[data-target="{target}"]').click()
    assert 'Meet Tama' in page.locator('#nearby-order').inner_text();click_interact(page)
    assert 'Meet Tama' in page.locator('#dialogue-feedback').inner_text();phase(page,'orientation')
    assert world_state(page)['zone']=='town' and world_state(page)['review']==[]
    if target=='mame':assert page.locator('#dialogue-mood').inner_text().lower()=='looks sad'
    close(page)
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2')
   page.locator('[data-target="tama"]').click();click_interact(page);click_choice(page,'yes-school');close(page)
   assert page.locator('[data-npc="mame"] .mood-tag').inner_text()=='worried'
   for target in ['door-a','door-b']:
    page.locator(f'[data-target="{target}"]').click()
    assert 'Help Mame' in page.locator('#nearby-order').inner_text();click_interact(page)
    assert 'Help Mame' in page.locator('#dialogue-feedback').inner_text();phase(page,'help-mame')
    assert world_state(page)['zone']=='town' and world_state(page)['review']==[];close(page)
   page.locator('[data-target="mame"]').click();click_interact(page);click_choice(page,'leave')
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks worried';phase(page,'help-mame')
   click_choice(page,'help');close(page);phase(page,'find-door')
   page.locator('[data-target="door-a"]').click();click_interact(page)
   assert 'not at you' in page.locator('#dialogue-feedback').inner_text()
   assert page.locator('#dialogue-mood').inner_text().lower()=='mame looks grumpy' and page.locator('#dialogue-face').is_visible();close(page)
   assert page.locator('[data-npc="mame"] .mood-tag').inner_text()=='grumpy';phase(page,'find-door')
   page.locator('[data-target="mame"]').click();assert page.locator('#nearby-mood').inner_text().lower()=='looks grumpy'
   click_interact(page);assert page.locator('#dialogue-mood').inner_text().lower()=='looks relieved';close(page)
   page.locator('[data-target="door-b"]').click();page.locator('#interact').click()
   page.locator('[data-target="sensei"]').click();click_interact(page)
   click_choice(page,'library-nine');click_choice(page,'arranged');close(page);phase(page,'complete')
   assert page.locator('#complete-banner').is_visible();saved=world_state(page);click_interact(page)
   # Fractional dialog heights can round a nearest-edge scroll past the panel.
   for width,height in [(390,797),(390,796),(390,795),(320,568),(390,844)]:
    page.set_viewport_size({'width':width,'height':height})
    rainy_day(page,True)
   page.locator('#optional-chat').click()
   assert page.locator('#listen-jp').is_disabled() and 'unavailable' in page.locator('#speech-status').inner_text()
   assert not page.locator('#dialogue-jp').is_visible() and not page.locator('#dialogue-options').is_visible()
   page.locator('#reveal-transcript').click();assert page.locator('#dialogue-jp').is_visible()
   page.locator('#aid summary').click();click_choice(page,'gym-three');assert_retry_visible(page)
   click_choice(page,'gym-two');assert_dialogue_top(page)
   page.locator('#typed-answer').fill('別の答えです。');page.locator('#typed-form button').click();assert_retry_visible(page)
   assert page.locator('#typed-answer').input_value()=='別の答えです。'
   click_choice(page,'plan');assert_dialogue_top(page);close(page)
   assert world_state(page)==saved and page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2');assert not issues,issues;ctx.close()
   print('WebGL/speech API-unavailable mobile: complete accessible text mission and optional reveal/listening fallback OK',flush=True)

  if section in ('all','touch'):
   ctx=chromium.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
   page=ctx.new_page();page.set_default_timeout(12000);issues=[];optional_errors(page,issues)
   page.goto(url+'/world.html');page.locator('canvas').wait_for(timeout=16000)
   assert page.locator('#reduce-motion').is_checked()
   assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2')
   # Real touch events (not JS invocation of the engine) hold the down-screen forward pad.
   pad=page.locator('[data-control="forward"]');pad.scroll_into_view_if_needed();r=pad.bounding_box();assert r
   cdp=ctx.new_cdp_session(page);point={'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
   start_z=world_state(page)['position']['z']
   try: page.wait_for_function("([k,z])=>JSON.parse(localStorage.getItem(k)).position.z<z-.3",arg=[key,start_z],timeout=18000)
   finally: cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   # Blur with a real still-held touch releases both capture and local pad state.
   pad.evaluate("el=>el.addEventListener('pointerdown',e=>window.__lastPadPointer=e.pointerId,{once:true})")
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
   page.wait_for_timeout(250);page.evaluate("window.dispatchEvent(new Event('blur'))")
   assert not pad.evaluate('el=>el.hasPointerCapture(window.__lastPadPointer)') and 'held' not in (pad.get_attribute('class') or '')
   page.wait_for_timeout(1100);blurred=world_state(page)['position'];page.wait_for_timeout(500);assert world_state(page)['position']==blurred
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
   try:page.wait_for_function("([k,z])=>JSON.parse(localStorage.getItem(k)).position.z<z-.2",arg=[key,blurred['z']],timeout=18000)
   finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   page.wait_for_timeout(1100);a=world_state(page)['position'];page.wait_for_timeout(1100);b=world_state(page)['position']
   assert a==b,'touch movement remained stuck after release'
   page.locator('#mode-text').tap(timeout=35000);page.locator('#text-map').wait_for(timeout=25000);assert not page.locator('canvas').count()
   page.locator('[data-target="tama"]').tap();page.locator('#mode-3d').tap();page.locator('canvas').wait_for(timeout=25000)
   page.locator('.world-target-cue').tap(timeout=25000);page.locator('#conversation[open]').wait_for()
   assert page.locator('#speaker-title').inner_text()=='Tama';page.locator('#close-dialogue').tap()
   page.locator('#mode-text').tap(timeout=35000);page.locator('#text-map').wait_for(timeout=25000);assert not page.locator('canvas').count()
   assert not issues,issues
   ctx.close();print('Mobile: real touch hold/release, reduced motion, narrow viewport and renderer disposal OK',flush=True)
 finally: chromium.close();server.shutdown()

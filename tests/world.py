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
   click_choice(page,'library-ten');phase(page,'class-comprehension')
   click_choice(page,'library-nine');phase(page,'class-response')
   page.locator('#typed-answer').focus();page.keyboard.press('e');assert page.locator('#typed-answer').input_value()=='e'
   page.locator('#typed-answer').fill('別の答えです。');page.locator('#typed-form button').click()
   assert 'cannot be evaluated' in page.locator('#dialogue-feedback').inner_text();phase(page,'class-response')
   page.locator('#typed-answer').fill('明日は９時に図書室に集まることになっています。')
   page.locator('#typed-form button').click();phase(page,'complete')
   assert page.locator('#dialogue-mood').inner_text().lower()=='looks proud'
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
   assert page.locator('#complete-banner').is_visible();assert not issues,issues;ctx.close()
   print('WebGL-unavailable mobile: complete accessible text mission OK',flush=True)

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
   page.wait_for_timeout(1100);a=world_state(page)['position'];page.wait_for_timeout(1100);b=world_state(page)['position']
   assert a==b,'touch movement remained stuck after release'
   page.locator('#mode-text').tap(timeout=35000);page.locator('#text-map').wait_for(timeout=25000);assert not page.locator('canvas').count()
   assert not issues,issues
   ctx.close();print('Mobile: real touch hold/release, reduced motion, narrow viewport and renderer disposal OK',flush=True)
 finally: chromium.close();server.shutdown()

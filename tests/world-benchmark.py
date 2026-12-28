"""Manual diagnostic: actual browser frame intervals, start and input-to-prompt latency.
Run after npm run build; CHROMIUM can point to a local browser. Not an FPS certification.
No state injection or external requests; each sample uses a disposable guest context.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os, sys, json, time, statistics
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
folder=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=folder));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/world.html'
frames=int(os.getenv('HIBIKI_BENCH_FRAMES','60'));runs=int(os.getenv('HIBIKI_BENCH_RUNS','3'))
count_draws=os.getenv('HIBIKI_BENCH_DRAWS')=='1'
def sample_frames(page,n):
 return page.evaluate('n=>new Promise(resolve=>{let prev;const out=[];const step=t=>{if(prev!==undefined)out.push(t-prev);prev=t;if(out.length>=n)resolve(out);else requestAnimationFrame(step)};requestAnimationFrame(step)})',n)
def quantiles(samples):
 a=sorted(samples);return {'p50_ms':round(statistics.median(a),1),'p95_ms':round(a[int((len(a)-1)*.95)],1),'max_ms':round(max(a),1)}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 try:
  for i in range(runs):
   context=browser.new_context(viewport={'width':1200,'height':800},reduced_motion='no-preference');page=context.new_page();page.set_default_timeout(45000)
   if count_draws:
    # Separate instrumentation run: wrap WebGL2 draw methods without changing
    # arguments/results; timing from this diagnostic is not compared to native runs.
    page.add_init_script("window.__benchDraws=0;for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const proto=WebGL2RenderingContext.prototype,original=proto[key];if(typeof original==='function')proto[key]=function(...args){window.__benchDraws++;return original.apply(this,args)}}")
   started=time.monotonic();page.goto(url);page.locator('canvas.world-canvas').wait_for()
   # Observe one actual render callback after canvas construction, not merely DOM ready.
   page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
   startup=round((time.monotonic()-started)*1000,1)
   initial_canvas=page.locator('canvas').evaluate('el=>({width:el.width,height:el.height,cssWidth:el.clientWidth,cssHeight:el.clientHeight})')
   idle=sample_frames(page,frames)
   draws=None
   if count_draws:
    calls=page.evaluate("()=>new Promise(resolve=>{let prev;const out=[];const step=()=>{const n=window.__benchDraws;if(prev!==undefined)out.push(n-prev);prev=n;if(out.length===20)resolve(out);else requestAnimationFrame(step)};requestAnimationFrame(step)})")
    draws={'p50':statistics.median(calls),'min':min(calls),'max':max(calls)}
   page.locator('canvas').focus();page.keyboard.down('w')
   try:moving=sample_frames(page,frames)
   finally:page.keyboard.up('w')
   page.on('dialog',lambda d:d.accept());page.locator('#restart').click()
   page.locator('canvas').focus();start=time.monotonic();page.keyboard.down('w');page.keyboard.down('a')
   try:page.wait_for_function("()=>document.querySelector('#nearby-name').textContent.includes('Tama')&&!document.querySelector('#interact').disabled")
   finally:page.keyboard.up('a');page.keyboard.up('w')
   reach=round((time.monotonic()-start)*1000,1);start=time.monotonic();page.keyboard.press('e');page.locator('#conversation[open]').wait_for();open_ms=round((time.monotonic()-start)*1000,1)
   dialogue=sample_frames(page,frames)
   page.locator('#continue-dialogue').click();page.wait_for_timeout(1100);pos=page.evaluate("JSON.parse(localStorage.getItem('hibiki-world:guest:v1')).position");page.wait_for_timeout(1100);after=page.evaluate("JSON.parse(localStorage.getItem('hibiki-world:guest:v1')).position");assert pos==after,'movement continued after release'
   canvas=page.locator('canvas').evaluate('el=>({width:el.width,height:el.height,cssWidth:el.clientWidth,cssHeight:el.clientHeight})')
   print(json.dumps({'run':i+1,'startup_ms':startup,'idle_frames':quantiles(idle),'moving_frames':quantiles(moving),'dialogue_frames':quantiles(dialogue),'frames_per_state':frames,'walk_to_Tama_prompt_ms':reach,'E_to_modal_visible_ms':open_ms,'stop_stable':True,'initial_canvas':initial_canvas,'final_canvas':canvas,'metrics':page.locator('#metrics').inner_text(),'render_diagnostic':page.locator('#metrics').get_attribute('title'),'instrumented_draw_calls':draws}),flush=True)
   context.close()
 finally:browser.close();server.shutdown()

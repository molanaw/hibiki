from playwright.sync_api import sync_playwright
import re, pathlib, os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 def page():
  a=b.new_page();a.set_default_timeout(7000)
  a.on('pageerror',lambda e:print('ERROR',e,flush=True))
  a.on('console',lambda m: print(m.text[:220],flush=True) if m.type=='error' else None)
  def route(r):
   f=pathlib.Path('test-dist/'+(r.request.url.split('8080/')[1] or 'index.html'))
   r.fulfill(path=f,content_type='text/html' if f.suffix=='.html' else 'application/javascript')
  a.route(re.compile(r'^http://127.0.0.1:8080/(assets/.*|scheduler.js|practice.js)?$'),route)
  a.goto('http://127.0.0.1:8080/')
  a.get_by_text('tersinkron',exact=False).first.wait_for()
  return a
 a=page();z=page()
 a.get_by_text('Kotoba',exact=True).first.click();a.locator('.opt').first.click()
 z.wait_for_function('Object.keys(s.cards).length===1 && j.total===1')
 print('card sync OK',flush=True)
 a.locator('header button').click()
 a.get_by_text('Start practice →').click();a.locator('.opt').first.click()
 z.wait_for_function('!!s.results[0] && !!s.latest[0]')
 print('daily sync OK',flush=True)
 a.locator('header button').click();a.get_by_text('模試　Mock A–F').click();a.get_by_text('Mock B',exact=True).click()
 a.evaluate('begin();mark(2);jump(1);mark(3)')
 z.wait_for_function('s.exams.B?.answers[1]===3')
 assert z.evaluate('s.exams.B.answers[0]===2') and z.evaluate('s.exams.B.until')==a.evaluate('s.exams.B.until')
 print('mock sync OK',flush=True)
 z.get_by_text('模試　Mock A–F').click();z.get_by_text('Mock B',exact=True).click();z.evaluate('begin();mark(1)')
 a.wait_for_function('s.exams.B?.answers[1]===1')
 z.on('dialog',lambda d:d.accept());z.evaluate('resetMock()')
 a.wait_for_function('!s.exams.B')
 print('reverse and reset OK',flush=True)

"""Guest study through the built dashboard. Pass baseline to reproduce the old order."""
import os, pathlib, sys
from playwright.sync_api import sync_playwright

base = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'dist')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--no-sandbox'])
    for width in (1280, 390):
        page = browser.new_page(viewport=dict(width=width, height=844))
        page.set_default_timeout(5000)
        def serve(route):
            path = route.request.url.removeprefix('http://localhost/') or 'index.html'
            file = base / path
            if file.is_file():
                route.fulfill(path=file)
            else:
                route.fulfill(status=404)
        page.route('**/*', serve)
        page.goto('http://localhost/')
        def start(seed):
            page.evaluate("""seed => {
                Math.random = () => ((seed = (1664525*seed+1013904223) >>> 0)/2**32)
            }""", seed)
            page.get_by_text('Kotoba', exact=True).click()
            page.locator('.big').wait_for()
            return page.evaluate('[card,...queue]')
        home = page.locator('header button')
        print(width, page.evaluate("D.reduce((a,[l,k])=>{a[l+k]=(a[l+k]||0)+1;return a},{})"))
        before = page.evaluate('JSON.stringify(s)')
        orders = []
        for seed in (10, 100, 1000):
            orders.append(start(seed))
            page.evaluate('study.refresh()')
            assert page.evaluate('[card,...queue]') == orders[-1]
            assert page.evaluate('JSON.stringify(s)') == before
            home.click()
        print(base, orders, flush=True)
        assert len(set(map(tuple, orders))) == (1 if base.name == 'baseline' else 3)
        page.locator('#level').select_option('4')
        ids = start(42)
        assert len(set(ids)) == len(ids) == 10
        assert page.evaluate("[card,...queue].every(i=>D[i][0]=='4'&&!D[i][1])")
        for i in ids:
            page.locator('.big').wait_for()
            assert page.evaluate('card') == i
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if os.getenv('STUDY_SHOTS') and i == ids[0]:
                page.screenshot(path=f'/tmp/{base.name}-{width}.png', full_page=True)
            option = page.locator('.opt').first
            option.press('Enter') if width > 400 else option.click()
            forward = page.get_by_text('Lanjut →', exact=True)
            forward.wait_for()
            assert page.locator('.opt:disabled').count() == 4
            assert page.evaluate('j.total===Object.keys(s.cards).length && j.total===j.new[0]')
            if os.getenv('STUDY_SHOTS') and i == ids[0]:
                page.screenshot(path=f'/tmp/{base.name}-{width}-answer.png', full_page=True)
            forward.click()
        page.get_by_text('Sesi selesai!').wait_for()
        saved = page.evaluate('JSON.stringify(s.cards)')
        page.reload()
        page.get_by_text('Kotoba', exact=True).wait_for()
        assert page.evaluate('JSON.stringify(s.cards)') == saved
        assert page.evaluate('j.total===10 && j.new[0]===10')
        # Make an answered card due in this disposable guest only.
        page.evaluate('id=>{s.cards[id].due=new Date(Date.now()-60000).toISOString()}', ids[0])
        review = start(77)
        assert review[0] == ids[0]
        page.locator('.opt').nth(page.evaluate(
            "Array.from(document.querySelectorAll('.opt')).findIndex(b=>b.textContent!==solution)"
        )).click()
        page.get_by_text('Belum tepat', exact=True).wait_for()
        assert page.evaluate('j.total===11 && j.new[0]===10 && Date.parse(s.cards[card].due)>Date.now()')
        home.click()
        page.locator('#level').select_option('')
        page.get_by_text('Bunpō', exact=True).click()
        page.locator('.big').wait_for()
        assert page.evaluate("D[card][0]==='3' && queue.length===1 && D[queue[0]][0]==='4'")
        page.locator('.opt').first.click()
        page.get_by_text('Lanjut →', exact=True).wait_for()
        home.click()
        page.get_by_text('Bunpō', exact=True).click()
        page.locator('.big').wait_for()
        if base.name != 'baseline':
            assert page.evaluate("D[card][0]==='4' && queue.length===0 && j.new[1]===1")
        page.close()
    browser.close()

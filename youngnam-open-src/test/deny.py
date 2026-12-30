from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':760});pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://localhost:8000/dist/fb.html?fb=ws://localhost:5001&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(3000)
    print(pg.evaluate("[Net.kind,Net.up,Net.why]"),'|',pg.inner_text('#conn'),'|',pg.inner_text('#who'),'| enter disabled:',pg.is_disabled('#enter'))
    pg.screenshot(path='test/deny.png')
    pg.click('#cpu');pg.click('#optgo');pg.wait_for_timeout(800);print('cpu ok',pg.evaluate('[A.view,M.mode,M.st]'))
    b.close()

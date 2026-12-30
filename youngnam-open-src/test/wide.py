from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':1100,'height':720});A=c.new_page();B=c.new_page()
    for n,pg in(('김회장',A),('박고문',B)):
        pg.on('pageerror',lambda e:print('ERR',e));pg.goto(f'http://localhost:8000/dist/index.html?mock&name={n}',wait_until='domcontentloaded')
    A.wait_for_timeout(1500);A.screenshot(path='test/w1.png')
    A.click('#enter');B.wait_for_timeout(1200);B.click('#who button');A.wait_for_function("A.game==='net'&&M&&M.st==='serve'",timeout=15000);A.wait_for_timeout(500);A.screenshot(path='test/w2.png')
    A.set_viewport_size({'width':700,'height':900});A.wait_for_timeout(400);A.screenshot(path='test/w3.png')
    B.set_viewport_size({'width':360,'height':600});B.wait_for_timeout(400);B.screenshot(path='test/w4.png')
    b.close()

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch()
    for W,H,tag in((390,760,'p'),(1100,720,'l')):
        pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=2);pg.on('pageerror',lambda e:print('ERR',e,flush=True))
        pg.goto('http://localhost:8000/dist/index.html?off&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(1300);pg.screenshot(path=f'test/{tag}0.png')
        pg.evaluate("A.mute=true;A.lv=1;A.spd='mid';startCpu(false);M.p[0].ai=1")
        pg.wait_for_function("M.st==='serve'&&!M.walk",timeout=8000);pg.wait_for_timeout(500);pg.screenshot(path=f'test/{tag}1.png')
        pg.wait_for_function("M.st==='fly'&&M.rally>=3&&M.ball&&M.ball.b===0&&M.shot.by===1",timeout=60000);pg.wait_for_timeout(250);pg.screenshot(path=f'test/{tag}3.png')
        pg.wait_for_function("M.st==='point'",timeout=90000);pg.wait_for_timeout(450);pg.screenshot(path=f'test/{tag}5.png')
        print(tag,pg.evaluate("[VIEWS[0].cam.th.toFixed(2),VIEWS[0].k0.toFixed(1)]"));pg.close()
    pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2);pg.on('pageerror',lambda e:print('ERR',e,flush=True))
    pg.goto('http://localhost:8000/dist/index.html?off&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(900)
    pg.evaluate("A.mute=true;A.spd='mid';startDuel('박고문')");pg.wait_for_timeout(900);pg.screenshot(path='test/d1.png')
    pg.evaluate("M.p[0].ai=1;M.p[1].ai=1");pg.wait_for_function("M.st==='fly'&&M.rally>=3&&M.ball&&M.ball.b===0",timeout=60000);pg.wait_for_timeout(200);pg.screenshot(path='test/d2.png')
    print('duel',pg.evaluate("[VIEWS[0].cam.th.toFixed(2),VIEWS[0].k0.toFixed(1)]"))
    b.close()

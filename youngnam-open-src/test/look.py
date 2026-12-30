from playwright.sync_api import sync_playwright
import sys
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,760)
tag=sys.argv[3] if len(sys.argv)>3 else 'p'
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=2)
    pg.on('pageerror',lambda e:print('ERR',e,flush=True));pg.on('console',lambda m:(m.type=='error' and print('C',m.text[:200],flush=True)))
    pg.goto('http://localhost:8000/dist/index.html?off&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(1500)
    pg.screenshot(path=f'test/{tag}0.png')
    pg.evaluate("A.mute=true;A.lv=1;A.spd='mid';startCpu(false);M.p[0].ai=1")
    pg.wait_for_function("M.st==='serve'&&!M.walk",timeout=8000);pg.wait_for_timeout(500);pg.screenshot(path=f'test/{tag}1.png')
    pg.wait_for_function("M.st==='fly'&&M.due",timeout=20000);pg.wait_for_timeout(200);pg.screenshot(path=f'test/{tag}2.png')
    pg.wait_for_function("M.st==='fly'&&M.rally>=3&&M.ball&&M.ball.b===0",timeout=40000);pg.screenshot(path=f'test/{tag}3.png')
    pg.wait_for_function("M.st==='fly'&&M.rally>=4&&M.p[M.shot.by].sw<.08",timeout=40000);pg.screenshot(path=f'test/{tag}4.png')
    pg.wait_for_function("M.st==='point'",timeout=90000);pg.wait_for_timeout(450);pg.screenshot(path=f'test/{tag}5.png')
    print('ok',pg.evaluate("[VIEWS[0].cam.th.toFixed(2),VIEWS[0].k0.toFixed(1),M.rally]"))
    b.close()

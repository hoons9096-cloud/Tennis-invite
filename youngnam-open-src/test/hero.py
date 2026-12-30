from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch()
    for W,H,t in((390,760,'hp'),(1100,720,'hl')):
        pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=2);pg.on('pageerror',lambda e:print('ERR',e,flush=True))
        pg.goto('http://localhost:8000/dist/index.html?mock&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(1400)
        pg.screenshot(path=f'test/{t}.png',clip={'x':0,'y':0,'width':W,'height':min(H,330)});pg.close()
    b.close()

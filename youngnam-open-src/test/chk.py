from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':760});pg.on('pageerror',lambda e:print('ERR',e,flush=True))
    pg.goto('http://localhost:8000/dist/index.html?off&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(900)
    pg.evaluate("A.mute=true;A.lv=1;A.spd='mid';startCpu(false);M.p[0].ai=1")
    pg.wait_for_timeout(500)
    print('unproject',pg.evaluate("(()=>{const V=VIEWS[0],o=[];for(const [x,y] of [[0,0],[3,10],[-5,-8],[6,14]]){const q=V.P(x,y,0),u=V.U(q[0],q[1]);o.push([x,y,+u[0].toFixed(2),+u[1].toFixed(2)])}return o})()"))
    pg.wait_for_function("M.st==='point'",timeout=90000)
    tr=[]
    for i in range(34):
        tr.append(pg.evaluate("[M.st,M.walk?1:0,+M.p[0].x.toFixed(1),+M.p[0].y.toFixed(1),+M.p[1].x.toFixed(1),+M.p[1].y.toFixed(1)]"));pg.wait_for_timeout(150)
    print(tr[::3])
    # 한 폰 대결 점수판
    pg.evaluate("toLobby();A.len='g2';startDuel('이총무');M.gms=[1,0];M.pts=[2,3]");pg.wait_for_timeout(700);pg.screenshot(path='test/d3.png',clip={'x':0,'y':330,'width':390,'height':110})
    b.close()

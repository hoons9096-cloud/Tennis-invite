from playwright.sync_api import sync_playwright
import sys,json
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (390,760)
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=2);errs=[]
    def mk(n,extra=''):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.goto(f'http://localhost:8000/dist/index.html?mock&sp=3{extra}&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1200);return pg
    a=mk('김회장','&auto=1');d=mk('박총무','&auto=1');a.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=30000)
    ws=[]
    for n in ('이고문','최총무','정감사','한회원','오부회장','신입','막내'):
        w=mk(n);w.evaluate("startWatch(A.peers.find(p=>p.s.st==='play'));0");ws.append(w)
    a.wait_for_function("M&&M.audL&&M.audL.length===7",timeout=20000);a.wait_for_function("M.st==='fly'",timeout=20000);a.wait_for_timeout(300)
    a.screenshot(path=f'test/a{W}p.png');ws[0].wait_for_function("M&&M.st==='fly'",timeout=20000);ws[0].screenshot(path=f'test/a{W}w.png')
    a.wait_for_function("M.st==='point'",timeout=60000);a.wait_for_timeout(350);a.screenshot(path=f'test/a{W}c.png')
    print('player sees',json.dumps(a.evaluate("M.audL.map(x=>x.n)"),ensure_ascii=False),'| static crowd off',a.evaluate("!VIEWS[0].crowd"),'| errors',len(errs))
    ws[1].click('#exit');a.wait_for_function("M.audL.length===6",timeout=10000);print('after one leaves',json.dumps(a.evaluate("M.audL.map(x=>x.n)"),ensure_ascii=False));b.close()

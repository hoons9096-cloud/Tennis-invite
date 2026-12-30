from playwright.sync_api import sync_playwright
import json,time
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});pgs=[]
    for n in ['가','나']:
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:print('ERR',n,e,flush=True))
        pg.goto(f'http://localhost:8000/dist/fb.html?fb=ws://localhost:5000&root=wt5&sp=2&auto=1&name={n}',wait_until='domcontentloaded');pgs.append(pg)
    A,B=pgs
    A.wait_for_function("A.game==='net'&&M&&M.st==='fly'",timeout=30000);t=time.time()
    B.close()
    A.wait_for_selector('#res:not([hidden])',timeout=20000);print('forfeit after',round(time.time()-t,1),'s:',A.inner_text('#rwin'),'|',A.inner_text('#rnote'))
    A.wait_for_timeout(2500);print('lobby peers',A.evaluate("A.peers.map(p=>p.s.nm)"),'rank',json.dumps(A.evaluate("A.rank.map(r=>[r.n,r.r,r.w,r.l])"),ensure_ascii=False),'view',A.evaluate('[A.view,A.game,A.st]'))
    b.close()

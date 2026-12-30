import sys,json,time
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=3&lag=100&jit=80'
dur=int(sys.argv[2]) if len(sys.argv)>2 else 120
page=sys.argv[3] if len(sys.argv)>3 else 'index.html'
names=['가','나']+(sys.argv[4].split(',') if len(sys.argv)>4 else [])
HOOK="""()=>{window.LOG=[];const e=endNet;endNet=function(w,m){LOG.push({mid:m.mid.slice(-4),w,how:m.how,pts:m.pts.join(':'),me:m.me,n:m.n,note:m.note||'',long:m.stat.long,rtt:m.net&&m.net.best?Math.round(m.net.best.rtt*1000):null});return e(w,m)}}"""
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});pgs=[]
    import os
    if os.environ.get('SHIM'):c.add_init_script(path=os.environ['SHIM'])
    for i,n in enumerate(names):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:print('ERR',n,e,flush=True))
        pg.on('console',lambda m,n=n:(m.type=='error' and print('C',n,m.text[:160],flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}&auto=1&name={n}',wait_until='domcontentloaded');pg.evaluate(HOOK);pgs.append(pg)
    t0=time.time();shot=False
    while time.time()-t0<dur:
        pgs[0].wait_for_timeout(5000)
        st=[pg.evaluate("({v:A.view,g:A.game,st:A.st,m:M?{s:M.st,n:M.n,pts:M.pts.join(':'),r:M.rally,q:M.q.length,d:+M.d.toFixed(2)}:null,log:LOG.length,peers:A.peers.length})") for pg in pgs]
        print(int(time.time()-t0),json.dumps(st,ensure_ascii=False),flush=True)
        if not shot and st[0]['m'] and st[0]['g']=='net' and st[0]['m']['s']=='fly':
            for i,pg in enumerate(pgs[:2]):pg.screenshot(path=f'test/n{i}.png')
            shot=True
    for n,pg in zip(names,pgs):print(n,json.dumps(pg.evaluate('LOG'),ensure_ascii=False))
    print('rank',json.dumps(pgs[0].evaluate("A.rank.map(r=>[r.n,r.r,r.w,r.l])"),ensure_ascii=False))
    pgs[0].evaluate("toLobby()");pgs[0].wait_for_timeout(500);pgs[0].screenshot(path='test/lobby.png')
    pgs[0].evaluate("tab('rank')");pgs[0].screenshot(path='test/rank.png')
    b.close()

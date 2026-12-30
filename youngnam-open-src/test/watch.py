# 두 명이 자동으로 경기하고, 세 번째 탭이 늦게 들어와 관전한다. 관전 화면의 점수가 선수 화면과 같은지 본다.
import sys,json,time,os
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=3&lag=100&jit=80'
dur=int(sys.argv[2]) if len(sys.argv)>2 else 150
page=sys.argv[3] if len(sys.argv)>3 else 'index.html'
late=int(sys.argv[4]) if len(sys.argv)>4 else 25
HP="""()=>{window.LOG=[];const e=endNet;endNet=function(w,m){LOG.push({mid:m.mid.slice(-4),w,how:m.how,pts:m.pts.join(':')});return e(w,m)}}"""
HW="""()=>{window.LOG=[];window.SEEN=[];const e=endWatch;endWatch=function(w,m){LOG.push({w,how:m.how,pts:m.pts.join(':'),note:m.note||'',names:m.names.join('/')});return e(w,m)}}"""
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});pgs=[];errs=[]
    if os.environ.get('SHIM'):c.add_init_script(path=os.environ['SHIM'])
    def mk(n,extra,hook):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.on('console',lambda m,n=n:(m.type=='error' and print('C',n,m.text[:160],flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}{extra}&name={n}',wait_until='domcontentloaded');pg.evaluate(hook);return pg
    pgs=[mk('가','&auto=1',HP),mk('나','&auto=1',HP)]
    t0=time.time();w=None;shots=0;diff=0;cmp=0
    while time.time()-t0<dur:
        pgs[0].wait_for_timeout(2500)
        if w is None and time.time()-t0>late:w=mk('관전','&watch=1',HW);continue
        st=[pg.evaluate("({g:A.game,st:A.st,m:M?{s:M.st,n:M.n,pts:M.pts.join(':'),nm:M.names.join('/'),b:M.shot?[+M.shot.o[0].toFixed(1),+M.shot.o[1].toFixed(1)]:null,p:M.p.map(q=>[+q.x.toFixed(1),+q.y.toFixed(1)])}:null,log:LOG.length})") for pg in pgs+([w] if w else [])]
        if w and st[2]['m'] and st[0]['m'] and st[2]['g']=='watch':
            # 선수 0번 자리(호스트 기준)와 관전 화면의 점수 비교: 이름 순서로 맞춘다
            a=st[0]['m'];x=st[2]['m']
            pa=dict(zip(a['nm'].split('/'),a['pts'].split(':')));px=dict(zip(x['nm'].split('/'),x['pts'].split(':')))
            cmp+=1
            if pa!=px:diff+=1
            if shots<3 and x['s']=='fly':w.screenshot(path=f'test/w{shots+1}.png');shots+=1
        print(int(time.time()-t0),json.dumps(st,ensure_ascii=False)[:420],flush=True)
    for n,pg in zip(['가','나','관전'],pgs+[w]):print(n,json.dumps(pg.evaluate('LOG'),ensure_ascii=False))
    print('watcher lobby st',w.evaluate("A.peers.map(p=>[p.s.nm,p.s.st])"))
    print('compared',cmp,'score mismatches at sample time',diff,'errors',len(errs))
    b.close()

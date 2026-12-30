# 관전 중에 선수 한 명이 창을 닫으면: 남은 선수는 기권승, 관전자는 결과를 보고 대기실로
import sys,json,time,os
from playwright.sync_api import sync_playwright
q=sys.argv[1];page=sys.argv[2] if len(sys.argv)>2 else 'index.html'
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});errs=[]
    if os.environ.get('SHIM'):c.add_init_script(path=os.environ['SHIM'])
    def mk(n,extra=''):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}{extra}&name={n}',wait_until='domcontentloaded');return pg
    a=mk('가','&auto=1');d=mk('나','&auto=1')
    a.wait_for_function("A.game==='net'&&M&&M.n>3",timeout=60000)
    w=mk('관전');w.wait_for_timeout(1500)
    w.evaluate("window.LOG=[];const e0=endWatch;endWatch=function(x,m){LOG.push({w:x,how:m.how,pts:m.pts.join(':'),note:m.note||'',names:m.names.join('/')});return e0(x,m)};0")
    w.click('#who button.off');w.wait_for_function("A.game==='watch'&&M&&M.watch&&M.st!=='pre'",timeout=20000)
    w.wait_for_timeout(4000);print('watching',w.evaluate("[M.names.join('/'),M.pts.join(':'),M.st,M.aud]"),'player',a.evaluate("[M.names.join('/'),M.pts.join(':')]"))
    t=time.time();d.close()
    w.wait_for_function("LOG.length>0",timeout=30000);print('watcher end after %.1fs'%(time.time()-t),json.dumps(w.evaluate('LOG'),ensure_ascii=False),'modal',w.evaluate("[A.modal,$('rwin').textContent,$('rscore').textContent,$('rnote').textContent,A.st]"))
    a.wait_for_function("A.modal==='res'",timeout=20000);print('player result',a.evaluate("[$('rwin').textContent,$('rnote').textContent]"))
    w.screenshot(path='test/wd.png');w.click("#rhome");w.wait_for_timeout(600)
    print('watcher back',w.evaluate("[A.view,A.st,A.game,A.wj,!!A.wch]"),'errors',len(errs));b.close()

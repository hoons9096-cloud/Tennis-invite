# 게임 두 개(영남 오픈, S.E.M.T OPEN)가 같은 Firebase에서 서로 섞이지 않는지 본다. 로컬 firebase-server(포트 5000)가 떠 있어야 한다
import json
from playwright.sync_api import sync_playwright
J=lambda v:json.dumps(v,ensure_ascii=False)
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':700});errs=[]
    def mk(page,n,extra=''):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?fb=ws://localhost:5000&sp=3{extra}&name={n}',wait_until='domcontentloaded');return pg
    y=mk('fb.html','영남회원');y.wait_for_function("Net.kind==='firebase'&&A.peers.length>0",timeout=20000)
    s1=mk('semt-open-fb.html','셈트하나','&auto=1');s2=mk('semt-open-fb.html','셈트둘','&auto=1')
    s1.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=40000);print('S.E.M.T match started:',J(s1.evaluate("M.names")))
    y.evaluate("sayChat&&0");y.wait_for_timeout(1500)
    names=lambda pg:J(pg.evaluate("people().map(p=>p.s.nm)"))
    print('영남 오픈 sees people:',names(y),'| rooms/matches listed:',y.evaluate("(tab('home'),drawRooms(),document.querySelectorAll('#rooms li:not(.empty)').length)"))
    print('S.E.M.T OPEN sees people:',names(s1))
    s1.wait_for_function("A.res&&A.res.length>0||(!M&&A.rank.length>0)||A.rank.length>0",timeout=240000);s1.wait_for_timeout(2500)
    print('S.E.M.T ranking:',J(s1.evaluate("A.rank.map(r=>[r.n,r.r,r.w,r.l])")),'| history lines:',s1.evaluate("A.log.length"))
    print('영남 오픈 ranking:',J(y.evaluate("A.rank.map(r=>[r.n,r.r])")),'| history lines:',y.evaluate("A.log.length"))
    tree=y.evaluate("firebase.database().ref('youngnam-open').get().then(s=>{const v=s.val()||{};return {top:Object.keys(v).sort(),semt:Object.keys(v['semt-open']||{}).sort()}})")
    print('data tree: youngnam-open →',J(tree['top']),'| youngnam-open/semt-open →',J(tree['semt']))
    print('phone storage keys: 영남',J(y.evaluate("Object.keys(localStorage).filter(k=>!k.startsWith('firebase')).sort()")),'| S.E.M.T',J(s1.evaluate("Object.keys(localStorage).filter(k=>!k.startsWith('firebase')).sort()")))
    print('errors',len(errs));b.close()

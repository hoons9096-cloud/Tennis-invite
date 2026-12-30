# 같은 폰으로 다시 들어오면 같은 사람인가, 이름 바꾸기가 없어졌는가, 이미 있는 이름을 적으면 한 번 더 묻는가
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});errs=[]
    pg=c.new_page();pg.on('pageerror',lambda e:(errs.append(str(e)),print('ERR',e)))
    U='http://localhost:8000/dist/index.html?mock'
    pg.goto(U,wait_until='domcontentloaded');pg.wait_for_timeout(1200)
    print('first visit: name box shown',pg.evaluate("A.modal==='namebox'"),'| hint',repr(pg.inner_text('#nmhint')))
    pg.fill('#nm','홍길동');pg.click('#nmok');pg.wait_for_timeout(300);pg.click('#face');pg.click('#face')
    pg.evaluate("Net.bump(key('홍길동'),c=>({n:'홍길동',r:1044,w:3,l:1,lk:2,last:'x',t:1}))");pg.wait_for_timeout(500)
    print('before reload:',pg.evaluate("[A.name,A.lk,rateOf(A.name)]"),'| rename button exists',pg.evaluate("!!document.getElementById('rename')"),'| my record button',repr(pg.inner_text('#myrec')))
    pg.reload(wait_until='domcontentloaded');pg.wait_for_timeout(1200)
    print('after reload :',pg.evaluate("[A.name,A.lk,rateOf(A.name)]"),'| asked name again',pg.evaluate("A.modal==='namebox'"),'|',repr(pg.inner_text('#myrate')))
    pg.close();pg=c.new_page();pg.goto(U,wait_until='domcontentloaded');pg.wait_for_timeout(1200)
    print('new tab      :',pg.evaluate("[A.name,A.lk,rateOf(A.name)]"))
    # 다른 폰(이름 기억 없음)에서 이미 있는 이름을 적으면
    pg.evaluate("localStorage.removeItem('wolchon-name')");pg.reload(wait_until='domcontentloaded');pg.wait_for_timeout(1200)
    pg.fill('#nm','홍길동');pg.click('#nmok');pg.wait_for_timeout(200);print('existing name, 1st press:',pg.evaluate("[A.name,A.modal]"),repr(pg.inner_text('#nmhint')))
    pg.click('#nmok');pg.wait_for_timeout(200);print('2nd press:',pg.evaluate("[A.name,A.modal,rateOf(A.name)]"))
    pg.click('#myrec');pg.wait_for_timeout(300);print('my record:',repr(pg.inner_text('#rect')),repr(pg.inner_text('#recs')),repr(pg.inner_text('#recl')));print('errors',len(errs));b.close()

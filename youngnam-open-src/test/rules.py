from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760})
    for root,label in(('p1-open','대회 자리에 규칙이 아직 없을 때(지금 실제 서버 상태)'),('p2-open','대회 자리는 읽기만 되고 쓰기는 막혔을 때')):
        errs=[];pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(f'http://localhost:8000/dist/fb.html?fb=ws://localhost:5002&root={root}&adm=1&name=관리자',wait_until='domcontentloaded');pg.wait_for_timeout(2500)
        print(label);print('  online',pg.evaluate("online()"),'| conn',repr(pg.inner_text('#conn')),'| cup',pg.evaluate("A.cup"),'| enter enabled',pg.evaluate("!$('enter').disabled"))
        pg.click('#admlink');pg.wait_for_function("A.adm===true");pg.fill('#cname','시험 대회');pg.click('#csave');pg.wait_for_timeout(1500)
        print('  save →',repr(pg.inner_text('#admmsg')),'| cup still',pg.evaluate("A.cup"),'| page errors',len(errs));pg.close()
    b.close()

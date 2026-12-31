# 방 만든 쪽과 들어간 쪽의 경기 화면을 나란히 찍어 비교한다
import sys,json
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=1'
page=sys.argv[2] if len(sys.argv)>2 else 'index.html'
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True,is_mobile=True);errs=[]
    def mk(n):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1500);return pg
    a=mk('방장');d=mk('손님')
    a.click('#mkroom');a.fill('#rmt','한 게임');a.click('#rmok');a.wait_for_timeout(1200)
    d.click('#rooms button');d.wait_for_timeout(600)
    print('after click: host modal',a.evaluate("A.modal"),'| guest modal',d.evaluate("A.modal"),'| guest st',d.evaluate("A.st"))
    a.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=20000);d.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=20000)
    for nm,pg in(('host',a),('guest',d)):
        info=pg.evaluate("({me:M.me,names:M.names,RW,RH,DPR,iw:innerWidth,ih:innerHeight,vv:window.visualViewport&&[visualViewport.width,visualViewport.height,visualViewport.scale],th:+VIEWS[0].cam.th.toFixed(3),f:+VIEWS[0].cam.f.toFixed(1),vw:VIEWS[0].vw,vh:VIEWS[0].vh,cw:rc.width,ch:rc.height,cs:[rc.clientWidth,rc.clientHeight],bar:$('bar').className,dw:document.documentElement.scrollWidth,sx:scrollX,sy:scrollY})")
        print(nm,json.dumps(info,ensure_ascii=False))
    a.wait_for_timeout(1500)
    a.screenshot(path='test/join_host.png');d.screenshot(path='test/join_guest.png')
    print('errors',len(errs));b.close()
from PIL import Image
A=Image.open('test/join_host.png');B=Image.open('test/join_guest.png');o=Image.new('RGB',(A.width+B.width+20,A.height),'white');o.paste(A,(0,0));o.paste(B,(A.width+20,0));o=o.resize((o.width//2,o.height//2));o.save('test/join_cmp.png')

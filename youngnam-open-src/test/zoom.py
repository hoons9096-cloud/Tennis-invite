# 화면이 확대된 채(두 번 누르기·두 손가락 벌리기) 남의 방에 들어갔을 때: 고치기 전 파일과 고친 파일 비교
import sys,json
from playwright.sync_api import sync_playwright
from PIL import Image
INFO="({me:M.me,RW,RH,iw:innerWidth,ih:innerHeight,cw:document.documentElement.clientWidth,ch:document.documentElement.clientHeight,scale:+visualViewport.scale.toFixed(2),vv:[Math.round(visualViewport.width),Math.round(visualViewport.height)],canvasCss:[rc.clientWidth,rc.clientHeight],th:+VIEWS[0].cam.th.toFixed(3),f:+VIEWS[0].cam.f.toFixed(1)})"
out=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for page in sys.argv[1:] or ['index.html']:
        for z in(1,1.5):
            c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True,is_mobile=True)
            def mk(n):
                pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.goto(f'http://localhost:8000/dist/{page}?mock&sp=1&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1300);return pg
            a=mk('방장');g=mk('손님')
            a.click('#mkroom');a.fill('#rmt','한 게임');a.click('#rmok');a.wait_for_timeout(1200)
            cdp=c.new_cdp_session(g)
            if z!=1:cdp.send('Emulation.setPageScaleFactor',{'pageScaleFactor':z});g.wait_for_timeout(300)
            pre=g.evaluate("({iw:innerWidth,cw:document.documentElement.clientWidth,scale:+visualViewport.scale.toFixed(2)})")
            g.evaluate("document.querySelector('#rooms button').click()")
            g.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=20000);g.wait_for_timeout(1500)
            info=g.evaluate(INFO);print(page,'zoom',z,'| lobby:',json.dumps(pre),'| match:',json.dumps(info))
            f=f'test/zoom_{page.split(".")[0]}_{z}.png';g.screenshot(path=f);out.append(f);c.close()
    b.close()
ims=[Image.open(f) for f in out];o=Image.new('RGB',(sum(i.width for i in ims)+20*len(ims),max(i.height for i in ims)),'white');x=0
for i in ims:o.paste(i,(x,0));x+=i.width+20
o=o.resize((o.width*3//8,o.height*3//8));o.save('test/zoom_cmp.png');print(o.size)

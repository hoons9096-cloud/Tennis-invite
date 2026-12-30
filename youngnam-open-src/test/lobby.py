from playwright.sync_api import sync_playwright
from PIL import Image
import io
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=2);errs=[]
    def mk(n,extra='',ctx=c):
        pg=ctx.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.goto(f'http://localhost:8000/dist/index.html?mock&sp=3{extra}&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1300);return pg
    adm=mk('관리자','&adm=1');adm.evaluate("tab('more')");adm.click('#admlink');adm.fill('#cname','신년맞이 대회');adm.click('#csave');adm.wait_for_timeout(600);adm.click('#admno')
    h=mk('박총무');h.click('#mkroom');h.fill('#rmt','한 게임 하실 분');h.click('#rmok')
    a1=mk('가','&auto=1');a2=mk('나','&auto=1');a1.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=30000)
    me=mk('김회장');me.evaluate("Net.bump(key('김회장'),c=>({n:'김회장',r:1044,w:3,l:1,lk:0,last:'x',t:1}));Net.chatSend({n:'박총무',t:'오늘 저녁 7시에 한 게임 하실 분?',lk:0});0");me.wait_for_timeout(900)
    shots=[]
    for t in ('home','who','chat','rank','more'):
        me.evaluate(f"tab('{t}')");me.wait_for_timeout(350);shots.append(Image.open(io.BytesIO(me.screenshot())).resize((390,760)))
    m=Image.new('RGB',(390*5+40,760),'#fff')
    for i,s in enumerate(shots):m.paste(s,(i*400,0))
    m.save('test/lob.png')
    w=b.new_context(viewport={'width':1100,'height':720});pg=mk('김회장','',w);pg.wait_for_timeout(500);pg.screenshot(path='test/lobw.png')
    print('errors',len(errs));b.close()

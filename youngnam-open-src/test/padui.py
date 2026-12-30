# 스틱·단추 조작 화면: 조작판이 뜨는지, 스틱으로 움직이는지, 단추가 서브와 스윙을 내는지, 누른 뒤 스틱이 방향이 되는지
import sys,json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':700},device_scale_factor=2,has_touch=True);pg=c.new_page()
    errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)),print('ERR',e)))
    pg.goto('http://localhost:8000/dist/index.html?off&pad&name=T',wait_until='domcontentloaded');pg.wait_for_timeout(700)
    print('lobby button:',pg.inner_text('#cpu'),'| pad hidden in lobby:',pg.evaluate("$('pad').hidden"))
    pg.click('#cpu');pg.click('#optgo');pg.wait_for_timeout(600)
    print('pad shown:',not pg.evaluate("$('pad').hidden"),'| player uses pad:',pg.evaluate("M.p[0].pad"),'| tip:',pg.inner_text('#barmsg')[:30])
    pg.evaluate("M.srv=1;newPoint(true)")   # 상대 서브로 시작해 받는 쪽부터 본다
    x0=pg.evaluate("M.p[0].x");pg.mouse.move(80,560);pg.mouse.down();pg.mouse.move(128,560,steps=4);pg.wait_for_timeout(500)
    x1=pg.evaluate("M.p[0].x");print('stick right → moved right by',round(x1-x0,2),'m | stick',pg.evaluate("[stk.x,stk.y].map(v=>+v.toFixed(2))"));pg.screenshot(path='test/pd1.png')
    pg.mouse.up();pg.wait_for_timeout(750);print('released → stops:',pg.evaluate("Math.hypot(M.p[0].vx,M.p[0].vy)<.6"))
    # 상대 공이 올 때까지 기다렸다가 제때 누른다
    # 서브가 폴트일 수도 있으니, 받을 수 있는 공이 올 때까지 공 자리로 가 있는다
    pg.evaluate("window._g=setInterval(()=>{if(M&&M.st==='fly'&&M.shot.by===1&&!M.p[0].sk){const m=meetAt(0);if(m){M.p[0].tx=m[0]-.8;M.p[0].ty=m[1]+.25}}},30)")
    pg.wait_for_function("(()=>{if(!M||M.st!=='fly'||M.shot.by!==1)return false;const e=hitEta(0);return e&&e.t<.34})()",timeout=30000);pg.screenshot(path='test/pd2.png')
    box=pg.locator('#shots button[data-k="스핀"]').bounding_box();pg.mouse.move(60,560)
    pg.wait_for_function("(()=>{if(!M||M.st!=='fly'||M.shot.by!==1)return false;const e=hitEta(0);return e&&e.t<.3})()",timeout=8000)
    pg.touchscreen.tap(box['x']+30,box['y']+30);pg.mouse.down();pg.mouse.move(20,560,steps=2)     # 누른 뒤 스틱 왼쪽 = 왼쪽으로 보낸다
    print('pressed 스핀 → committed:',pg.evaluate("[M.p[0].sk,M.p[0].skq,+M.p[0].ax.toFixed(2)]"));pg.wait_for_timeout(60);pg.screenshot(path='test/pd3.png')
    pg.wait_for_function("M.shot.by===0",timeout=4000);pg.evaluate("clearInterval(_g)");sh=pg.evaluate("({kd:M.shot.kd,q:M.shot.q,tg:M.shot.tg,lx:M.shot.l[0],ly:M.shot.l[1],kind:M.kind})")
    print('my shot:',json.dumps(sh,ensure_ascii=False),'| went left:',sh['lx']<0);pg.mouse.up();pg.wait_for_timeout(120);pg.screenshot(path='test/pd4.png')
    # 내 서브: 원이 겹칠 때 단추
    pg.evaluate("M.srv=0;newPoint(true)");pg.wait_for_function("M.st==='serve'&&!M.walk&&perf()-M.sv0>.5&&Math.abs(ringR()-1.1)<.2",timeout=8000)
    box=pg.locator('#shots button[data-k="강타"]').bounding_box();pg.touchscreen.tap(box['x']+30,box['y']+30);pg.wait_for_timeout(50)
    print('serve by button:',pg.evaluate("[M.st,M.shot&&M.shot.sv,M.shot&&M.shot.kd]"))
    # 안 누르면 막기
    pg.evaluate("M.srv=1;newPoint(true)");pg.wait_for_function("M.st==='fly'&&M.shot.by===1&&!M.due",timeout=15000)
    pg.evaluate("window._k=setInterval(()=>{if(M&&M.st==='fly'&&M.shot.by===1){const m=meetAt(0);if(m){M.p[0].tx=m[0]-.8;M.p[0].ty=m[1]+.25}}},30)")
    pg.wait_for_function("M.shot.by===0||M.st==='point'",timeout=8000);print('no press →',pg.evaluate("[M.shot.kd,M.shot.q,M.st]"))
    # 집중이 차면 강타 단추가 불꽃으로
    pg.evaluate("clearInterval(_k);M.p[0].fg=1");pg.wait_for_timeout(120);print('gauge full → button:',pg.inner_text('#kb'),pg.evaluate("$('kb').className"));pg.screenshot(path='test/pd5.png')
    # 키보드
    pg.evaluate("M.srv=1;newPoint(true)");pg.keyboard.down('ArrowLeft');pg.wait_for_timeout(300);print('arrow key moves:',pg.evaluate("M.p[0].vx<-1"));pg.keyboard.up('ArrowLeft')
    pg.click('#exit');pg.wait_for_timeout(200);print('paused modal:',pg.evaluate("A.modal"),'errors',len(errs));b.close()

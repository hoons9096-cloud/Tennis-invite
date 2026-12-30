from playwright.sync_api import sync_playwright
import json
U='http://localhost:8000/dist/index.html?mock&lag=80'
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760},has_touch=True)
    A=c.new_page();B=c.new_page()
    for n,pg in(('A',A),('B',B)):
        pg.on('pageerror',lambda e,n=n:print('ERR',n,e,flush=True));pg.goto(U,wait_until='domcontentloaded')
    A.wait_for_timeout(700);A.screenshot(path='test/u1.png')
    A.fill('#nm','김회장');A.click('#nmok');B.fill('#nm','박고문');B.keyboard.press('Enter')
    A.wait_for_timeout(1500);A.screenshot(path='test/u2.png')
    # 신청 -> 거절
    A.click('#tabs button[data-t=who]');A.click('#who button');B.wait_for_selector('#ask:not([hidden])',timeout=5000);B.screenshot(path='test/u3.png')
    B.click('#no');A.wait_for_timeout(800);print('A toast:',A.inner_text('#toast'),'| inv',A.evaluate('A.inv'))
    # 코트 입장(혼자) -> 몸풀기
    A.click('#tabs button[data-t=home]');A.click('#enter');A.wait_for_timeout(2500);A.screenshot(path='test/u4.png');print('A',A.evaluate('[A.st,A.game,M.mode]'))
    B.click('#tabs button[data-t=who]');B.wait_for_timeout(300);print('B sees:',B.inner_text('#who'))
    B.screenshot(path='test/u5.png')
    # B가 같이 치기 -> 경기 시작
    B.click('#who button');A.wait_for_function("A.game==='net'&&M&&M.t0!==Infinity",timeout=10000);A.wait_for_timeout(600);A.screenshot(path='test/u6.png')
    A.wait_for_function("M.st==='serve'",timeout=8000)
    srv=A.evaluate('M.srv===M.me');S,R=(A,B) if srv else (B,A)
    S.wait_for_function("perf()-M.sv0>.5&&Math.abs(ringR()-1.1)<.1",timeout=5000);S.evaluate("serveTap(M.me)")
    R.wait_for_function("M.shot&&M.st!=='serve'",timeout=3000);print('serve seen by receiver:',R.evaluate("[M.st,M.n,M.shot.sv,M.shot.flt||0]"))
    R.wait_for_function("M.st==='point'||M.st==='fmsg'||M.st==='serve'",timeout=8000);R.wait_for_timeout(300);R.screenshot(path='test/u7.png')
    print('after first serve A',A.evaluate("[M.st,M.pts.join(':'),M.n]"),'B',B.evaluate("[M.st,M.pts.join(':'),M.n]"))
    # 실제 터치 조작: 끌면 목표가 움직이는가
    A.evaluate("""()=>{const f=(t,x,y)=>rc.dispatchEvent(new PointerEvent(t,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true}));window.t0=[M.p[M.me].tx,M.p[M.me].ty];f('pointerdown',200,600);f('pointermove',150,560);f('pointerup',150,560)}""")
    print('drag moved target by',A.evaluate("[+(M.p[M.me].tx-t0[0]).toFixed(2),+(M.p[M.me].ty-t0[1]).toFixed(2),VIEWS[0].F]"))
    # B가 나가기 -> A 기권승
    B.click('#exit');B.wait_for_timeout(200);B.screenshot(path='test/u8.png');B.click('#quit')
    A.wait_for_selector('#res:not([hidden])',timeout=8000);A.wait_for_timeout(500);A.screenshot(path='test/u9.png')
    print('A result:',A.inner_text('#res').replace('\n',' / '))
    A.wait_for_timeout(800);print('rank',json.dumps(A.evaluate("A.rank.map(r=>[r.n,r.r,r.w,r.l])"),ensure_ascii=False),'B view',B.evaluate('[A.view,A.st]'))
    # 한 판 더 신청 -> B 수락
    A.click('#rnext');B.wait_for_selector('#ask:not([hidden])',timeout=5000);B.click('#yes')
    A.wait_for_function("A.game==='net'&&M&&M.st==='serve'",timeout=12000);print('rematch ok',A.evaluate('[M.names,M.rs]'))
    A.click('#exit');A.click('#quit');B.wait_for_selector('#res:not([hidden])',timeout=8000);B.click('#rhome');A.wait_for_selector('#res:not([hidden])',timeout=8000);print('conceder sees:',A.inner_text('#rwin'),'|',A.inner_text('#rnote').replace('\n',' / '));A.click('#rhome')
    # 컴퓨터 연습, 한 폰 대결
    A.wait_for_timeout(500);A.click('#cpu');A.wait_for_timeout(200);A.screenshot(path='test/u10.png');A.click('#optgo');A.wait_for_timeout(2500);A.screenshot(path='test/u11.png')
    A.click('#exit');A.wait_for_timeout(200);A.screenshot(path='test/u12.png');A.click('#quit');A.wait_for_timeout(300)
    A.click('#duel');A.fill('#p2','이총무');A.click('#optgo');A.wait_for_timeout(1200);A.screenshot(path='test/u13.png');print('duel',A.evaluate('[M.mode,M.names]'))
    b.close()

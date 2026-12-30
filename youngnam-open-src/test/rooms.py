# 방: 만들기 → 목록에 보임 → 골라 들어가면 경기 시작 → 경기 중인 방은 관전. 이름 붙인 방끼리는 저절로 짝지어지지 않는다. 빠른 대전은 열린 방에 들어간다.
import sys,json,os
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=3'
page=sys.argv[2] if len(sys.argv)>2 else 'index.html'
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});errs=[]
    if os.environ.get('SHIM'):c.add_init_script(path=os.environ['SHIM'])
    def mk(n,extra=''):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}{extra}&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1500);return pg
    rooms=lambda pg:json.dumps(pg.evaluate("[...document.querySelectorAll('#rooms li')].map(l=>l.innerText.replace(/\\n/g,' | '))"),ensure_ascii=False)
    a=mk('김회장');d=mk('박총무');e=mk('이고문')
    print('empty list:',rooms(e))
    a.click('#mkroom');a.fill('#rmt','한 게임 하실 분');a.click('#rmok');a.wait_for_timeout(1200)
    print('host:',a.evaluate("[A.st,A.game,A.room,$('barmsg').textContent,$('exit').textContent]"))
    d.click('#mkroom');d.click('#rmok');d.wait_for_timeout(4000)
    print('two named rooms stay apart:',a.evaluate("[A.st,A.game]"),d.evaluate("[A.st,A.game]"))
    print('list seen by 3rd:',rooms(e));e.screenshot(path='test/r1.png')
    d.click('#exit');d.wait_for_timeout(800);print('after 박총무 closes room:',rooms(e))
    d.click('#rooms button');a.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=20000)
    print('joined → match:',a.evaluate("[M.names,A.room]"),d.evaluate("[A.game,A.opp.nm]"))
    e.wait_for_timeout(1200);print('list during match:',rooms(e));e.screenshot(path='test/r2.png')
    e.click('#rooms button.off');e.wait_for_function("A.game==='watch'&&M&&M.watch",timeout=20000);print('watch from room list ok:',e.evaluate("M.names"));e.click('#exit')
    a.click('#exit');a.click('#quit');a.click('#rhome');d.click('#rhome');a.wait_for_timeout(600)
    # 빠른 대전: 열린 방이 있으면 거기로, 없으면 방을 만들어 기다린다
    a.click('#mkroom');a.fill('#rmt','초보 환영');a.click('#rmok');a.wait_for_timeout(1000);d.click('#enter')
    a.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=20000);print('quick match joined open room:',a.evaluate("M.names"))
    a.click('#exit');a.click('#quit');a.click('#rhome');d.click('#rhome');a.wait_for_timeout(600)
    a.click('#enter');a.wait_for_timeout(800);print('quick with no rooms → waits:',a.evaluate("[A.st,A.room]"),'| seen as',rooms(e))
    d.click('#enter');a.wait_for_function("A.game==='net'&&M",timeout=20000);print('second quick player paired:',a.evaluate("M.names"))
    print('errors',len(errs));b.close()

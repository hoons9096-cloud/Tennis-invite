# 채팅: 두 탭에서 주고받기, 안 읽은 수, 빈 글·연속 전송 막기, 관전자 이름 표시
import sys,json,os
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=3'
page=sys.argv[2] if len(sys.argv)>2 else 'index.html'
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});errs=[]
    if os.environ.get('SHIM'):c.add_init_script(path=os.environ['SHIM'])
    def mk(n,extra=''):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.on('console',lambda m,n=n:(m.type=='error' and print('C',n,m.text[:160],flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}{extra}&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1500);return pg
    a=mk('김회장');d=mk('박총무')
    a.click('#tabs button[data-t=chat]');a.fill('#msg','오늘 저녁 7시에 한 게임 하실 분?');a.click('#send');a.wait_for_timeout(1500)
    print('B unread badge:',repr(d.inner_text('#unread')),'B chat len',d.evaluate('A.chat.length'))
    a.fill('#msg','   ');a.click('#send');a.fill('#msg','바로 또 보냄');a.click('#send');a.wait_for_timeout(300)
    print('A toast after fast send:',repr(a.inner_text('#toast')),'A chat len',a.evaluate('A.chat.length'))
    d.click('#tabs button[data-t=chat]');d.fill('#msg','<b>저요</b> 갑니다');d.press('#msg','Enter');d.wait_for_timeout(1500)
    print('A sees:',json.dumps(a.evaluate("A.chat.map(m=>[m.n,m.t])"),ensure_ascii=False))
    print('B unread after open:',repr(d.inner_text('#unread')),'html-safe:',d.evaluate("document.querySelectorAll('#msgs b').length===A.chat.length"))
    a.screenshot(path='test/c1.png')
    # 새로 들어온 사람도 지난 글을 본다
    e=mk('신입');print('newcomer sees',e.evaluate('A.chat.length'),'unread',repr(e.inner_text('#unread')))
    # 관전자 이름: 두 사람이 경기하고 둘이 관전
    d.close();a.close();a=mk('김회장','&auto=1');d=mk('박총무','&auto=1')
    a.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=30000)
    e.click('#tabs button[data-t=who]');e.wait_for_timeout(1200);print('who list:',json.dumps(e.evaluate("[...document.querySelectorAll('#who li')].map(l=>l.innerText.replace(/\\n/g,' | '))"),ensure_ascii=False))
    e.click('#who button.off');f=mk('최고문');f.evaluate("startWatch(A.peers.find(p=>p.s.st==='play'))")
    a.wait_for_function("M&&M.aud&&M.aud.length===2",timeout=20000)
    print('player sees audience',json.dumps(a.evaluate('M.aud'),ensure_ascii=False),'toast',repr(a.inner_text('#toast')))
    print('watcher sees audience',json.dumps(e.evaluate('M.aud'),ensure_ascii=False),'game',e.evaluate('A.game'))
    a.wait_for_timeout(800);a.screenshot(path='test/c2.png');e.screenshot(path='test/c3.png')
    g=mk('구경');g.wait_for_timeout(800);print('lobby rows:',json.dumps(g.evaluate("[...document.querySelectorAll('#who li')].map(l=>l.innerText.replace(/\\n/g,' | '))"),ensure_ascii=False));g.screenshot(path='test/c4.png')
    f.click('#exit');a.wait_for_function("M&&M.aud&&M.aud.length===1",timeout=20000);print('after one leaves',json.dumps(a.evaluate('M.aud'),ensure_ascii=False))
    print('errors',len(errs));b.close()

# 관전 채팅: 관전자가 응원 단추를 누르거나 채팅을 쓰면 관전 화면의 채팅창에 쌓이고, 선수와 다른 관전자 화면의 관중석에 말풍선으로도 떴다가 사라진다
import sys,json,os
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=1'
page=sys.argv[2] if len(sys.argv)>2 else 'index.html'
J=lambda v:json.dumps(v,ensure_ascii=False)
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':700},device_scale_factor=2);errs=[]
    if os.environ.get('SHIM'):c.add_init_script(path=os.environ['SHIM'])
    def mk(n,extra=''):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}{extra}&name={n}',wait_until='domcontentloaded');return pg
    a=mk('김회장','&auto=1');d=mk('박총무','&auto=1')
    a.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=40000)
    w1=mk('이고문','&watch=1');w2=mk('최감사','&watch=1')
    for w in (w1,w2):w.wait_for_function("A.game==='watch'&&M&&M.watch",timeout=30000)
    w1.wait_for_timeout(1500)
    print('cheer bar: watcher',not w1.evaluate("$('cheer').hidden"),'| player',not a.evaluate("$('cheer').hidden"),'| seats seen by player',J(a.evaluate("M.aud")))
    said=lambda pg:J(pg.evaluate("(M.audL||[]).filter(o=>o.txt&&perf()-o.sat<4.6).map(o=>[o.n,o.bal])"))
    log=lambda pg:J(pg.evaluate("[...document.querySelectorAll('#chlog li')].map(l=>l.innerText)"))
    w1.click('#chq button[data-t="나이스!"]');w1.wait_for_timeout(700)
    print('quick cheer → player sees',said(a),'| other watcher sees',said(w2),'| sender sees',said(w1))
    w2.screenshot(path='test/ch1.png');a.screenshot(path='test/ch2.png')
    w2.fill('#cht','박총무 백핸드 좋다');w2.press('#cht','Enter');w2.wait_for_timeout(700)
    print('typed line → player sees',said(a),'| other watcher sees',said(w1),'| input cleared',w2.evaluate("$('cht').value===''"))
    w1.screenshot(path='test/ch3.png')
    w1.fill('#cht','김회장 서브가 오늘 유난히 좋은데 이거 큰일이네');w1.press('#cht','Enter');w1.wait_for_timeout(1000);print('long line: balloon shortened',said(d))
    w1.click('#chq button[data-t="파이팅!"]');w1.click('#chq button[data-t="우와!"]');w1.wait_for_timeout(500);print('second tap within 0.8s ignored:',said(d))
    print('chat window (watcher 1):',log(w1));print('chat window (watcher 2):',log(w2));print('player has no chat window:',a.evaluate("$('cheer').hidden"))
    w2.screenshot(path='test/ch4.png')
    a.wait_for_timeout(5600);print('after 5s → balloons gone:',said(a),'| lobby entry cleared:',J(a.evaluate("A.peers.filter(p=>p.s&&p.s.say).length")),'| chat lines stay:',w2.evaluate("document.querySelectorAll('#chlog li').length"))
    print('back in lobby → bar hidden, nothing left to say:',w1.evaluate("(toLobby(),[$('cheer').hidden,A.say])"))   # &watch=1 은 곧바로 다시 관전에 들어가므로 같은 순간에 본다
    print('errors',len(errs));b.close()

# 같은 이름으로 화면을 여러 개 열었을 때: 한 사람으로 보이는지, 자기 화면끼리 붙지 않는지, 손 안 댄 화면이 '자리 비움'이 되는지
import sys,json
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=3'
page=sys.argv[2] if len(sys.argv)>2 else 'index.html'
J=lambda v:json.dumps(v,ensure_ascii=False)
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});errs=[]
    def mk(n,extra=''):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}{extra}&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1500);return pg
    who=lambda pg:pg.evaluate("(tab('who'),drawWho(),[...document.querySelectorAll('#who li')].map(l=>l.innerText.replace(/\\n/g,' | ')))")
    a1=mk('최정훈');a2=mk('최정훈');a3=mk('최정훈');x=mk('김회장');x.wait_for_timeout(800)
    print('raw entries in lobby:',a1.evaluate("A.peers.filter(p=>p.s&&p.s.nm).length"))
    print('my screen :',J(who(a1)),'|',a1.evaluate("[$('conn').textContent,$('cnt').textContent]"))
    print('other sees:',J(who(x)),'|',x.evaluate("[$('conn').textContent,$('cnt').textContent]"))
    print('invite my own other screen → inv:',a1.evaluate("(invite(A.peers.find(p=>p.id!==Net.id&&p.s&&p.s.nm==='최정훈'),0),A.inv)"))
    a1.evaluate("tab('home')");a2.evaluate("tab('home')");x.evaluate("tab('home')")
    a1.click('#enter');a1.wait_for_timeout(600);a2.click('#enter');a2.wait_for_timeout(5000)
    print('two of my screens in quick match stay apart:',a1.evaluate("[A.st,A.game]"),a2.evaluate("[A.st,A.game]"))
    print('rooms seen by other:',J(x.evaluate("[...document.querySelectorAll('#rooms li')].map(l=>l.innerText.replace(/\\n/g,' | '))")),'| rooms seen by my 3rd screen:',J(a3.evaluate("(tab('home'),drawRooms(),[...document.querySelectorAll('#rooms li')].map(l=>l.innerText.replace(/\\n/g,' | ')))")))
    x.click('#enter');x.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=20000);x.wait_for_timeout(1500)
    print('other joins → match:',x.evaluate("M.names"),'| my screens:',a1.evaluate("[A.st,A.game]"),a2.evaluate("[A.st,A.game]"),'| 3rd screen list:',J(who(a3)))
    x.click('#exit');x.click('#quit');x.click('#rhome');x.wait_for_timeout(800)
    for pg in (a1,a2):
        if pg.evaluate("A.game==='net'"):pg.click('#rhome')
        elif pg.evaluate("A.game==='warm'"):pg.click('#exit')
    a1.wait_for_timeout(800);print('after match:',a1.evaluate("[A.st,A.game]"),a2.evaluate("[A.st,A.game]"),J(a1.evaluate("(r=>r&&[r.w,r.l])(rec('최정훈'))")),J(a1.evaluate("(r=>r&&[r.w,r.l])(rec('김회장'))")))
    # 손 안 댄 화면
    y=mk('박총무','&idle=2');y.wait_for_timeout(3500)
    print('untouched screen:',y.evaluate("[A.st,!!A.dorm]"),'| other sees:',J([r for r in who(x) if '박총무' in r]))
    y.mouse.click(200,300);y.wait_for_timeout(900);print('touched again :',y.evaluate("[A.st,!!A.dorm]"),'| other sees:',J([r for r in who(x) if '박총무' in r]))
    z1=mk('이고문','&idle=2');z2=mk('이고문');z2.wait_for_timeout(3000);z2.mouse.click(200,300);z2.wait_for_timeout(900)
    print('same name, one forgotten screen → row points at the live one:',x.evaluate("people().find(p=>p.s.nm==='이고문').id")==z2.evaluate("Net.id"),J([r for r in who(x) if '이고문' in r]))
    w=mk('정감사','&idle=2');w.evaluate("tab('home')");w.click('#mkroom');w.click('#rmok');w.wait_for_timeout(1200);s0=w.evaluate("[A.st,A.game]");w.wait_for_timeout(5500)
    print('forgotten room:',s0,'→',w.evaluate("[A.st,A.game]"))
    print('errors',len(errs));b.close()

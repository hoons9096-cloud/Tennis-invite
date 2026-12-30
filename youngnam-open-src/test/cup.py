# 대회: 관리자가 만들기 → 제목·알림판 → 대회 경기와 점수 → 같은 상대 한 번만 → 끝내기와 우승자. 그리고 포기.
import sys,json,os,time
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=3'
page=sys.argv[2] if len(sys.argv)>2 else 'index.html'
mode=sys.argv[3] if len(sys.argv)>3 else 'elo'
PW=os.environ.get('ADM_PW','')  # 관리자 비밀번호는 저장소에 두지 않는다. 시험할 때 환경 변수로 준다
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':760});errs=[]
    if os.environ.get('SHIM'):c.add_init_script(path=os.environ['SHIM'])
    def mk(n,extra=''):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        pg.on('console',lambda m,n=n:(m.type=='error' and print('C',n,m.text[:200],flush=True)))
        pg.goto(f'http://localhost:8000/dist/{page}?{q}{extra}&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1500);return pg
    # 1) 관리자가 아닌 사람
    x=mk('회원');x.evaluate("tab('more')");x.click('#admlink');x.wait_for_timeout(400)
    print('non-admin: form hidden',x.evaluate("$('admform').hidden"),'login shown',x.evaluate("!$('admlogin').hidden"))
    x.fill('#adme','hoons');x.fill('#admp','0000');x.click('#admin');x.wait_for_timeout(400);print('wrong password:',repr(x.inner_text('#admmsg')),'form hidden',x.evaluate("$('admform').hidden"))
    x.click('#admno');x.evaluate("tab('home')")
    # 2) 관리자: 대회 만들기
    a=mk('관리자');a.evaluate("tab('more')");a.click('#admlink');a.fill('#adme','Hoons');a.fill('#admp',PW);a.click('#admin');a.wait_for_function("A.adm===true",timeout=5000);print('admin login ok, password field cleared:',a.evaluate("$('admp').value===''"));print('new cup defaults:',a.evaluate("[AF.m,$('cw').value,$('cl').value,$('cmn').value,new Date($('cend').value).getHours()]"),'| hint',repr(a.inner_text('#chint')));a.fill('#cname','신년맞이 대회');a.fill('#cmn','2')
    if mode=='fix':a.click('#cmode button[data-m=fix]');a.fill('#cw','3');a.fill('#cl','1')
    else:a.click('#cmode button[data-m=elo]');a.click('#ck button[data-k="48"]')
    a.screenshot(path='test/k1.png');a.click('#csave');a.wait_for_function("A.cup&&cupSt()==='on'",timeout=8000)
    print('admin saved:',repr(a.inner_text('#admmsg')),json.dumps(a.evaluate("A.cup"),ensure_ascii=False));a.click('#admno')
    x.wait_for_function("A.cup&&cupSt()==='on'",timeout=8000)
    print('member sees: title',repr(x.inner_text('#lobby h1')),'| box',repr(x.inner_text('#cupbox').replace('\n',' / ')),'| banner',x.evaluate('BANNER'))
    x.click('#cupbox summary');x.wait_for_timeout(200);print('rules:',json.dumps(x.evaluate("[...document.querySelectorAll('#cupbox li')].map(l=>l.textContent)"),ensure_ascii=False));x.evaluate("document.getElementById('sheet').scrollTop=0;scrollTo(0,0)");x.screenshot(path='test/k2.png')
    # 3) 대회 경기 두 사람
    A_=mk('가','&auto=1');B_=mk('나','&auto=1')
    A_.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=40000);print('stake shown:',A_.evaluate('M.stake'),'| cu',json.dumps(A_.evaluate('M.cu'),ensure_ascii=False))
    x.click('#tabs button[data-t=who]');x.wait_for_timeout(600);print('rows:',json.dumps(x.evaluate("[...document.querySelectorAll('#who li')].map(l=>l.innerText.replace(/\\n/g,' | '))"),ensure_ascii=False))
    A_.wait_for_function("A.cupRank.length>=2",timeout=240000);A_.wait_for_timeout(1500)
    print('after match: rank',json.dumps(A_.evaluate("A.rank.map(r=>[r.n,r.r,r.w,r.l])"),ensure_ascii=False),'| cup',json.dumps(A_.evaluate("cupSorted().map(r=>[r.n,r.p,r.w,r.l,Object.keys(r.vs||{}).length])"),ensure_ascii=False))
    print('result note:',repr(A_.inner_text('#rnote')) if A_.evaluate("A.modal==='res'") else '(modal closed)')
    # 같은 상대와 다시 못 붙는다: 둘 다 다시 코트에 들어가 기다려도 짝이 안 된다
    A_.wait_for_timeout(9000)
    print('rematch blocked:',A_.evaluate("[A.st,A.game,cupPlayed('나')]"),B_.evaluate("[A.st,A.game,cupPlayed('가')]"))
    A_.evaluate("toLobby()");A_.wait_for_timeout(700);print('row for played opponent:',json.dumps(A_.evaluate("[...document.querySelectorAll('#who li')].map(l=>l.innerText.replace(/\\n/g,' | ')).filter(t=>t.includes('나 '))"),ensure_ascii=False))
    A_.screenshot(path='test/k3.png')
    # 4) 새 사람과는 붙는다 + 포기
    B_.evaluate("toLobby()");C_=mk('다','&auto=1');A_.evaluate("enter()")
    try:C_.wait_for_function("A.game==='net'&&M&&M.st!=='pre'&&M.n>=1",timeout=40000)
    except Exception as e:
        for n,pg in(('가',A_),('나',B_),('다',C_)):print('DBG',n,json.dumps(pg.evaluate("({st:A.st,game:A.game,inv:A.inv,skip:A.skip,id:Net.id,on:online(),peers:A.peers.map(p=>[p.id.slice(-4),p.s.nm,p.s.st,!!p.s.inv]),m:M?[M.mode,M.st,M.n]:null,modal:A.modal})"),ensure_ascii=False)[:600])
        raise
    print('third player matched with',C_.evaluate("A.opp.nm"),'stake',C_.evaluate('M.stake'))
    w=mk('관전');w.click('#tabs button[data-t=who]');w.wait_for_timeout(500);w.click('#who button.off');w.wait_for_function("A.game==='watch'&&M&&M.watch&&M.st!=='pre'",timeout=20000)
    C_.click('#exit');print('give-up dialog:',repr(C_.inner_text('#pauset')),repr(C_.inner_text('#quit')));C_.click('#quit')
    C_.wait_for_function("A.modal==='res'",timeout=8000);A_.wait_for_function("A.modal==='res'",timeout=8000)
    print('gave up  :',repr(C_.inner_text('#rwin')),repr(C_.inner_text('#rnote')))
    print('opponent :',repr(A_.inner_text('#rwin')),repr(A_.inner_text('#rnote')))
    w.wait_for_function("A.modal==='res'",timeout=12000);print('watcher  :',repr(w.inner_text('#rwin')),repr(w.inner_text('#rnote')))
    A_.wait_for_timeout(1500);print('cup table:',json.dumps(A_.evaluate("cupSorted().map(r=>[r.n,r.p,r.w,r.l])"),ensure_ascii=False))
    x.evaluate("openRec('가')");x.wait_for_timeout(500);print('history of 가:',repr(x.inner_text('#recs')),json.dumps(x.evaluate("[...document.querySelectorAll('#recl li')].map(l=>l.innerText.replace(/\\n/g,' '))"),ensure_ascii=False));x.screenshot(path='test/k5.png');x.click('#recno')
    # 5) 관리자가 끝내기 → 우승자
    a.click('#admlink');a.wait_for_function("A.adm===true");print('still signed in this tab (no second login):',a.evaluate("!$('admform').hidden"));a.click('#cstop');a.click('#cstop');a.wait_for_function("cupSt()==='done'",timeout=8000);a.click('#admno')
    x.wait_for_function("cupSt()==='done'",timeout=8000);x.evaluate("tab('home')");x.wait_for_timeout(200);box=x.inner_text('#cupbox');x.click('#tabs button[data-t=rank]');x.wait_for_timeout(500)
    print('done: title',repr(x.inner_text('#lobby h1')),'| box',repr(box.replace('\n',' / '))[:160])
    print('final table:',json.dumps(x.evaluate("[...document.querySelectorAll('#rank li')].map(l=>l.innerText.replace(/\\n/g,' '))"),ensure_ascii=False));x.screenshot(path='test/k4.png')
    # 대회가 끝나면 같은 상대와 다시 붙을 수 있다
    print('after cup: can rematch',A_.evaluate("!cupPlayed('나')"),'| errors',len(errs));b.close()

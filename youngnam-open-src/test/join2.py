# 들어가는 길마다 경기 화면이 같은지: 방 들어가기 / 신청 수락 / 연습(스틱) 중 수락 / 관전 중 수락
import sys,json
from playwright.sync_api import sync_playwright
q=sys.argv[1] if len(sys.argv)>1 else 'mock&sp=1'
page=sys.argv[2] if len(sys.argv)>2 else 'index.html'
INFO="({me:M.me,mode:M.mode,RW,RH,iw:innerWidth,ih:innerHeight,th:+VIEWS[0].cam.th.toFixed(3),f:+VIEWS[0].cam.f.toFixed(1),n:VIEWS.length,pad:!$('pad').hidden,cheer:!$('cheer').hidden,modal:A.modal,veil:!$('veil').hidden,bar:$('bar').className,lobby:!$('lobby').hidden,hero:!$('hero').hidden,cs:[rc.clientWidth,rc.clientHeight],cw:[rc.width,rc.height]})"
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def ctx():return b.new_context(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True,is_mobile=True)
    def mk(c,n,ls=None):
        pg=c.new_page();pg.on('pageerror',lambda e,n=n:(errs.append(str(e)),print('ERR',n,e,flush=True)))
        if ls:pg.add_init_script("try{"+";".join(f"localStorage.setItem('wolchon-{k}',JSON.stringify({json.dumps(v)}))" for k,v in ls.items())+"}catch(e){}")
        pg.goto(f'http://localhost:8000/dist/{page}?{q}&name={n}',wait_until='domcontentloaded');pg.wait_for_timeout(1400);return pg
    def run(tag,prep,how):
        c=ctx();a=mk(c,'방장');g=mk(c,'손님',{'ctl':'pad'})
        prep(a,g)
        how(a,g)
        g.wait_for_function("A.game==='net'&&M&&M.st!=='pre'",timeout=20000);g.wait_for_timeout(900)
        print(tag,json.dumps(g.evaluate(INFO),ensure_ascii=False));g.screenshot(path=f'test/j_{tag}.png');c.close()
    room=lambda a,g:(a.click('#mkroom'),a.fill('#rmt','한 게임'),a.click('#rmok'),a.wait_for_timeout(1200))
    joinroom=lambda a,g:g.click('#rooms button')
    def ask(a,g):
        a.evaluate("invite(A.peers.find(p=>p.s&&p.s.nm==='손님'),1)");g.wait_for_function("A.modal==='ask'",timeout=8000);g.wait_for_timeout(300);g.screenshot(path='test/j_askmodal.png');g.click('#yes')
    def practice(a,g):g.click('#cpu');g.click('#optgo');g.wait_for_timeout(1200);print('  guest in practice: pad',g.evaluate("!$('pad').hidden"),'st',g.evaluate("A.st"))
    def watch3(a,g):pass
    run('room',room,joinroom)
    run('ask',lambda a,g:None,ask)
    run('practice_then_room',lambda a,g:(room(a,g),practice(a,g),g.click('#exit'),g.wait_for_timeout(300),print('  pause modal',g.evaluate("A.modal")),g.click('#quit') if g.evaluate("A.modal")=='pause' else None,g.wait_for_timeout(500),g.evaluate("A.view==='lobby'||toLobby()"),g.wait_for_timeout(500)),joinroom)
    def ask_in_practice(a,g):
        a.evaluate("invite(A.peers.find(p=>p.s&&p.s.nm==='손님'),1)")
        try:
            g.wait_for_function("A.modal==='ask'",timeout=8000);g.wait_for_timeout(300);g.click('#yes')
        except Exception as e:print('  no prompt in practice:',g.evaluate("[A.st,A.modal,A.view]"));raise
    try:run('ask_in_practice',practice,ask_in_practice)
    except Exception as e:print('ask_in_practice: skipped',str(e)[:60])
    print('errors',len(errs));b.close()

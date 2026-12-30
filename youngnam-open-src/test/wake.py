# 소리 깨우기와 무음 모드 설정: 잠든 소리가 손을 떼는 순간 깨어나는지(단추 조작판 위에서도), 설정 단추가 오디오 세션 종류를 바꾸는지
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=user-gesture-required']);errs=[]
    c=b.new_context(viewport={'width':390,'height':700},has_touch=True);c.add_init_script("navigator.audioSession={type:'auto'}")   # 아이폰 사파리에만 있는 것을 흉내 낸다
    pg=c.new_page();pg.on('pageerror',lambda e:(errs.append(str(e)),print('ERR',e)))
    pg.goto('http://localhost:8000/dist/index.html?off&pad&loud&name=T',wait_until='domcontentloaded');pg.wait_for_timeout(500)
    print('before any touch: context',pg.evaluate("ac?ac.state:'none'"))
    pg.click('#cpu');pg.wait_for_timeout(150);print('after first tap: context',pg.evaluate("ac?ac.state:'none'"))
    pg.click('#optgo');pg.wait_for_timeout(500)
    pg.evaluate("ac.suspend()");pg.wait_for_timeout(150);print('put to sleep (as after switching apps):',pg.evaluate("ac.state"))
    pg.evaluate("sfx('hit',.5)");pg.wait_for_timeout(150);print('a sound during play, no touch:',pg.evaluate("ac.state"))
    box=pg.locator('#shots button[data-k="스핀"]').bounding_box();pg.touchscreen.tap(box['x']+30,box['y']+30);pg.wait_for_timeout(200)
    print('after tapping a shot button:',pg.evaluate("ac.state"))
    pg.evaluate("ac.suspend()");pg.wait_for_timeout(150);pg.touchscreen.tap(80,560);pg.wait_for_timeout(200);print('after touching the stick area:',pg.evaluate("ac.state"))
    # 소리 단추는 하나: 끄면 조용, 직접 켜면 무음 모드에서도 난다(오디오 세션 playback)
    print('in-game button:',pg.get_attribute('#snd2','aria-label'),'| session',pg.evaluate("navigator.audioSession.type"))
    pg.click('#snd2');print('tap → ',pg.get_attribute('#snd2','aria-label'),'| muted',pg.evaluate("A.mute"),'| session',pg.evaluate("navigator.audioSession.type"))
    pg.click('#snd2');print('tap → ',pg.get_attribute('#snd2','aria-label'),'| muted',pg.evaluate("A.mute"),'| session',pg.evaluate("navigator.audioSession.type"),'| saved',pg.evaluate("[ls.get('mute'),ls.get('loud')]"))
    pg.evaluate("toLobby()");pg.wait_for_timeout(200);print('lobby button:',pg.inner_text('#snd'),'|',pg.get_attribute('#snd','aria-label'))
    pg.click('#snd');print('lobby tap →',pg.inner_text('#snd'),'| in-game one follows:',pg.get_attribute('#snd2','aria-pressed'));pg.screenshot(path='test/wake1.png');pg.click('#snd')
    pg.reload(wait_until='domcontentloaded');pg.wait_for_timeout(400);print('after reload: muted',pg.evaluate("A.mute"),'| session',pg.evaluate("navigator.audioSession.type"))
    c2=b.new_context(viewport={'width':390,'height':700});p2=c2.new_page();p2.goto('http://localhost:8000/dist/index.html?off&name=T',wait_until='domcontentloaded');p2.wait_for_timeout(400)
    p2.click('#snd');p2.click('#snd');print('other browsers (no audio session): button still works, muted',p2.evaluate("A.mute"),'| errors',len(errs));b.close()

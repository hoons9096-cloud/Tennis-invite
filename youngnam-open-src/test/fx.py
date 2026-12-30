from playwright.sync_api import sync_playwright
from PIL import Image
import io
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2);errs=[];pg.on('pageerror',lambda e:(errs.append(str(e)),print('ERR',e,flush=True)))
    pg.goto('http://localhost:8000/dist/index.html?off&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(1000)
    pg.evaluate("A.mute=true;A.lv=1;A.spd='slow';startCpu(false);M.p[0].ai=1;0")
    shot=lambda:Image.open(io.BytesIO(pg.screenshot())).resize((390,760))
    fr=[]
    # 집중 단추 세 상태
    pg.wait_for_function("M.st==='fly'&&M.rally>2",timeout=60000)
    for fg,arm in((.55,False),(1,False),(1,True)):
        pg.evaluate(f"M.paused=true;M.p[0].ai=null;M.p[0].fg={fg};M.p[0].arm={'true' if arm else 'false'};0");pg.wait_for_timeout(150);fr.append(shot().crop((195,560,390,760)))
    pg.evaluate("M.p[0].ai=1;M.p[0].fg=0;M.p[0].arm=false;M.paused=false;0")
    # 퍼펙트 타구(스윙 자취·별빛)
    pg.wait_for_function("M.st==='fly'&&M.shot.by===0&&M.shot.q===2&&!M.due",timeout=120000);a=shot();pg.wait_for_timeout(70);a2=shot()
    # 불꽃 샷
    pg.evaluate("M.p[0].fg=1;M.p[0].arm=true;0");pg.wait_for_function("M.st==='fly'&&M.shot.by===0&&M.shot.q===3&&!M.due",timeout=120000);f1=shot();pg.wait_for_timeout(120);f2=shot();pg.wait_for_timeout(160);f3=shot()
    m=Image.new('RGB',(390*5+40,760),'#fff')
    for i,im in enumerate((a,a2,f1,f2,f3)):m.paste(im,(i*400,0))
    m.save('test/fx.png')
    g=Image.new('RGB',(195*3+20,200),'#fff')
    for i,im in enumerate(fr):g.paste(im,(i*205,0))
    g.save('test/fx_btn.png');print('errors',len(errs),'| kinds seen',pg.evaluate("M.kind"));b.close()

from playwright.sync_api import sync_playwright
from PIL import Image
import io,sys
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':900,'height':640},device_scale_factor=1);pg.on('pageerror',lambda e:print('ERR',e,flush=True))
    pg.goto('http://localhost:8000/dist/index.html?off&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(1000)
    pg.evaluate("A.mute=true;A.lv=1;A.spd='slow';startCpu(false);M.p[0].ai=1")
    def burst(cond,n,gap,box,name,cols=None):
        pg.wait_for_function(cond,timeout=90000)
        fr=[]
        for i in range(n):
            fr.append(Image.open(io.BytesIO(pg.screenshot(clip=box))));pg.wait_for_timeout(gap)
        cols=cols or n;rows=(n+cols-1)//cols
        m=Image.new('RGB',(box['width']*cols,box['height']*rows))
        for i,f in enumerate(fr):m.paste(f,(box['width']*(i%cols),box['height']*(i//cols)))
        m.save(name)
    pg.evaluate("M.srv=0;M.tot=0;newPoint(true)")
    burst("M.st==='fly'&&M.due&&M.shot.by===0",10,90,{'x':340,'y':250,'width':230,'height':390},'test/b1.png')
    burst("(()=>{const e=M.st==='fly'&&M.shot.by===1?hitEta(0):null;return e&&e.t/M.sp<.33})()",8,60,{'x':150,'y':300,'width':600,'height':340},'test/b2.png',4)
    burst("(()=>{const e=M.st==='fly'&&M.shot.by===0?hitEta(1):null;return e&&e.t/M.sp<.33})()",8,60,{'x':250,'y':40,'width':400,'height':250},'test/b3.png',4)
    b.close()

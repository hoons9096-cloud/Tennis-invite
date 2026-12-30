from playwright.sync_api import sync_playwright
from PIL import Image
import io,sys
W,H=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (900,640)
tag=sys.argv[3] if len(sys.argv)>3 else 's'
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=1);pg.on('pageerror',lambda e:print('ERR',e,flush=True))
    pg.goto('http://localhost:8000/dist/index.html?off&name=김회장',wait_until='domcontentloaded');pg.wait_for_timeout(1000)
    pg.evaluate("A.mute=true;A.lv=1;A.spd='slow';startCpu(false);M.p[0].ai=1;0")
    def burst(cond,n,gap,who,name,cols,bw,bh,up=.62):
        pg.wait_for_function(cond,timeout=120000)
        q=pg.evaluate(f"(()=>{{const V=VIEWS[0],p=M.p[{who}],q=V.P(p.x,p.y,0);return [q[0],q[1],q[2]*CS,M.p[{who}].as,M.p[{who}].kd]}})()")
        box={'x':max(0,min(W-bw,q[0]-bw/2)),'y':max(0,min(H-bh,q[1]-bh*up)),'width':bw,'height':bh};fr=[]
        for i in range(n):
            fr.append(Image.open(io.BytesIO(pg.screenshot(clip=box))));pg.wait_for_timeout(gap)
        rows=(n+cols-1)//cols;m=Image.new('RGB',(bw*cols,bh*rows))
        for i,f in enumerate(fr):m.paste(f,(bw*(i%cols),bh*(i//cols)))
        m.save(name);print(name,'side',q[3],'u',round(q[2],1),flush=True)
    near="(()=>{const e=M.st==='fly'&&M.shot.by===1?hitEta(0):null;return e&&e.t/M.sp<.3&&M.p[0].as===%d})()"
    burst(near%1,12,38,0,f'test/{tag}f.png',6,300,330)
    burst(near%-1,12,38,0,f'test/{tag}b.png',6,300,330)
    far="(()=>{const e=M.st==='fly'&&M.shot.by===0?hitEta(1):null;return e&&e.t/M.sp<.3})()"
    burst(far,12,38,1,f'test/{tag}o.png',6,200,200,.7)
    pg.evaluate("M.srv=0;M.tot=0;newPoint(true);0")
    burst("M.st==='fly'&&M.due&&M.shot.by===0",12,75,0,f'test/{tag}s.png',6,300,400,.7)
    b.close()

from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':760})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8000/dist/index.html?off&name=T',wait_until='domcontentloaded');pg.wait_for_timeout(600)
    r=pg.evaluate("""()=>{let T=1000;CLK=()=>T;A.mute=true;const out={};
     for(const [a,c,sa,sb] of [[0,0,'hit','hit'],[1,1,'hit','hit'],[2,2,'hit','hit'],[0,2,'hit','hit'],[2,0,'hit','hit'],[1,2,'hit','hit'],[1,1,'hit','run'],[1,1,'wall','net']]){
      let w=[0,0],ln=[],why={},stuck=0,sec=0,srvw=0,pts=0;
      for(let k=0;k<40;k++){const m=newMatch({mode:'cpu',names:['가','나'],styles:[sa,sb],ai:[a,c],len:'g2',sp:1});let n=0,pr=0,T0=T;
       while(!m.ended&&n++<4e5){T+=1/120;tick(1/120);if(m.st==='fly')pr=m.rally;else if(pr){ln.push(pr);pr=0}}
       if(!m.ended)stuck++;else w[m.winner]++;sec+=T-T0;for(const q in m.why)why[q]=(why[q]||0)+m.why[q]}
      ln.sort((x,y)=>x-y);out[a+'v'+c+' '+sa+'/'+sb]={w,avg:+(ln.reduce((x,y)=>x+y,0)/ln.length).toFixed(1),med:ln[ln.length>>1],max:ln[ln.length-1],sec:Math.round(sec/40),why:JSON.stringify(why),stuck}}
     M=null;return out}""")
    for k,v in r.items():print(k,v)
    print(errs);b.close()

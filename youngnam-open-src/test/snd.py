# 소리를 귀로 들을 수는 없어서, 파형을 그려 내 주파수 무게중심과 길이를 예전 소리와 비교한다
from playwright.sync_api import sync_playwright
import json
JS="""async()=>{
  const run=async f=>{const off=new OfflineAudioContext(1,Math.floor(44100*.35),44100);ac=off;nbuf=null;A.mute=false;f();const d=(await off.startRendering()).getChannelData(0);
    const N=4096;let num=0,den=0,hi=0,pk=0;for(let i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]));
    for(let k=1;k<N/2;k+=2){let re=0,im=0;const w=2*Math.PI*k/N;for(let n=0;n<N;n++){re+=d[n]*Math.cos(w*n);im-=d[n]*Math.sin(w*n)}const e=re*re+im*im,f=k*44100/N;num+=f*e;den+=e;if(f>1000)hi+=e}
    let end=0;for(let i=d.length-1;i>=0;i--)if(Math.abs(d[i])>pk*.05){end=i;break}
    return{centroidHz:Math.round(num/den),above1kHz:+(hi/den).toFixed(2),ms:Math.round(end/44.1),peak:+pk.toFixed(2)}};
  const out={};
  out.hit_old=await run(()=>{noise(.06,1300+1100*.6,1.1,.55+.35*.6);snd(170+70*.6,.08,'sine',.4,80)});
  out.hit_new=await run(()=>sfx('hit',.6));
  out.hit_new_soft=await run(()=>sfx('hit',0));out.hit_new_hard=await run(()=>sfx('hit',1));
  out.bounce_old=await run(()=>{noise(.07,520,.8,.3,'lowpass');snd(115,.06,'sine',.22,65)});
  out.bounce_new=await run(()=>sfx('bounce'));
  out.net_new=await run(()=>sfx('net'));
  ac=null;nbuf=null;A.mute=true;return out}"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://localhost:8000/dist/index.html?off&name=T',wait_until='domcontentloaded');pg.wait_for_timeout(600)
    for k,v in pg.evaluate(JS).items():print(k,v)
    b.close()

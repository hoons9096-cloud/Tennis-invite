# 스틱·단추 조작의 균형: 사람 대신 누르는 흉내 선수를 솜씨별로 만들어 컴퓨터와 붙인다
import sys,json
from playwright.sync_api import sync_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 24
OV=json.loads(sys.argv[2]) if len(sys.argv)>2 else {}   # PADAI 값을 바꿔서 돌려 볼 때
ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None
BRIEF=len(sys.argv)>4
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':760})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('http://localhost:8000/dist/index.html?off&name=T',wait_until='domcontentloaded');pg.wait_for_timeout(600)
    r=pg.evaluate("""([N,OV,ONLY])=>{let T=1000;CLK=()=>T;A.mute=true;const out={};Object.assign(PADAI,OV);
     const g=()=>{let u=0;for(let k=0;k<6;k++)u+=Math.random();return(u-3)/.707}; // 표준정규 근사
     const pick=l=>{let r=Math.random();for(const[k,w]of l){if((r-=w)<0)return k}return l[0][0]};
     const S=.72; // 연습 기본 빠르기(느리게)에서 사람의 실제 초를 경기 시간으로 바꾼다
     const mixP=(a,b,f)=>{const o={};for(const k in a)o[k]=typeof a[k]==='number'?a[k]+(b[k]-a[k])*f:(f<.5?a[k]:b[k]);return o};
     const PF={ // delay: 움직이기 시작까지(초), spd: 스틱을 미는 정도, mx: 설 자리 어긋남(m), tm/ts: 누르는 때(맞기 몇 초 전)의 평균과 흩어짐, miss: 안 누르는 비율, full: 스틱을 끝까지 미는 비율(아니면 가운데로), smart: 빈 쪽으로 보내는 비율
      '안 누름':{delay:.35*S,spd:.92,mx:.4,tm:.2,ts:.1,miss:1,kinds:[['스핀',1]],full:0,smart:.5,srv:.55},
      '서툰 사람':{delay:.5*S,spd:.8,mx:.7,tm:.21,ts:.2*S,miss:.12,kinds:[['스핀',.7],['강타',.3]],full:.5,smart:.5,srv:.5},
      '보통 사람':{delay:.35*S,spd:.92,mx:.4,tm:.19,ts:.11*S,miss:.04,kinds:[['스핀',.55],['강타',.45]],full:.8,smart:.75,srv:.3},
      '잘하는 사람':{delay:.25*S,spd:1,mx:.2,tm:.18,ts:.06*S,miss:0,kinds:[['강타',.6],['스핀',.4]],full:.9,smart:.9,srv:.15},
      '스핀만 안전하게':{delay:.35*S,spd:.92,mx:.4,tm:.19,ts:.11*S,miss:.04,kinds:[['스핀',1]],full:.8,smart:.75,srv:.3},
      '강타만 구석으로':{delay:.35*S,spd:.92,mx:.4,tm:.19,ts:.11*S,miss:.04,kinds:[['강타',1]],full:1,smart:.75,srv:.3}};
     PF['서툰~보통']=mixP(PF['서툰 사람'],PF['보통 사람'],.5);PF['보통~잘하는']=mixP(PF['보통 사람'],PF['잘하는 사람'],.5);
     const go=(p,x,y,f)=>{const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),m=f*.78;if(d>m){p.tx=p.x+dx/d*m;p.ty=p.y+dy/d*m}else{p.tx=x;p.ty=y}}; // 스틱을 f만큼 밀었을 때의 빠르기
     const _pt=point;let W=null,EK=null;point=(w,why)=>{W[w][why]=(W[w][why]||0)+1;if(w===1&&(why==='아웃'||why==='네트')&&M.shot&&M.shot.by===0)EK[M.shot.kd||'?']=(EK[M.shot.kd||'?']||0)+1;_pt(w,why)};
     for(const name in PF){if(ONLY&&!ONLY.includes(name))continue;const P=PF[name];
      for(const lv of[0,1,2]){let w=[0,0],stuck=0,ral=[],Q=[0,0,0,0],K={};W=[{},{}];EK={};
       for(let k=0;k<N;k++){const m=newMatch({mode:'cpu',names:['사람','컴'],styles:['hit','hit'],ai:[null,lv],pad:[true,false],len:'g2',sp:1});let n=0,last=null,B=null,pr=0;
        while(!m.ended&&n++<4e5){T+=1/120;const p=m.p[0],sh=m.shot;
         if(m.st==='serve'&&m.srv===0&&!m.walk){if(perf()-m.sv0>.6&&Math.abs(ringR()-1.1)<P.srv){p.ax=Math.random()<.5?-.8:.8;padPress(0,'스핀')}}
         else if(m.st==='fly'&&sh&&sh.by===1){
          if(sh!==last){last=sh;B={tc:null,tp:Math.max(0,P.tm+g()*P.ts),miss:Math.random()<P.miss,k:pick(P.kinds),mx:P.mx*g(),g:null,aim:Math.random()<P.full?(Math.random()<P.smart?(m.p[1].x>0?-1:1):(m.p[1].x>0?1:-1)):0}}
          if(!p.sk){if(!B.g&&td()>=sh.t+P.delay){const mt=meetAt(0);if(mt){B.g=[mt[0]-(mt[0]>=p.x?1:-1)*.8+B.mx,clamp(Math.abs(mt[1])+.25,2.2,15.2)];let bd=99;const e0=Math.max(0,td()-sh.t);for(let k=0;k<110;k++){const q=ballAt(sh,e0+k*.02),d=Math.hypot(q.x-mt[0],q.y-mt[1]);if(d<bd){bd=d;B.tc=td()+k*.02}}}}
           if(B.g)go(p,B.g[0],B.g[1],P.spd);else{p.tx=p.x;p.ty=p.y}
           const e=hitEta(0),eta=e?e.t:B.tc!=null?B.tc-td():9;if(!B.miss&&eta<=B.tp){p.ax=B.aim;padPress(0,B.k)}} // 닿을 자리가 아니어도 때가 되면 누른다(누르면 발이 공에 맞춰진다)
          else p.ax=B.aim}
         else if(m.st==='fly'&&sh&&sh.by===0){if(sh!==last){last=sh;Q[sh.q|0]++;K[sh.kd]=(K[sh.kd]||0)+1}if(td()>=sh.t+.25)go(p,0,12.2,P.spd*.8)}
         tick(1/120);if(m.st==='fly')pr=m.rally;else if(pr){ral.push(pr);pr=0}}
        if(!m.ended)stuck++;else w[m.winner]++}
       const er=Object.keys(K).map(k=>k+' '+(EK[k]||0)+'/'+K[k]).join(', ');out[name+' 대 '+['초보','중수','고수'][lv]]={w:w.join(':'),ral:+(ral.reduce((x,y)=>x+y,0)/Math.max(1,ral.length)).toFixed(1),q:Q.join('/'),err:er,got:JSON.stringify(W[0]),lost:JSON.stringify(W[1]),stuck}}}
     M=null;return out}""",[N,OV,ONLY])
    if BRIEF:
        rows={}
        for k,v in r.items():
            n,l=k.split(' 대 ');a,b_=map(int,v['w'].split(':'));rows.setdefault(n,[]).append(f"{round(100*a/max(1,a+b_)):3d}%(랠리{v['ral']})")
        for n,c in rows.items():print(f'{n:10s}',' '.join(c))
    else:
        for k,v in r.items():print(k,v)
    print(errs);b.close()

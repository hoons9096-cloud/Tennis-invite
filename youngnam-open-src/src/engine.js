/* 경기 엔진. 코트 좌표는 m, 0번 선수는 +y, 1번 선수는 -y.
   공은 "누가 언제 어디서 어디로 쳤다"는 사건 하나로 궤적이 정해지고, 양쪽 기기가 같은 식으로 그린다. */
const HL=11.885,HW=4.115,DW=5.485,SV=6.4,GR=9.8,NETZ=1,WIND=.72; // WIND: 서브 토스부터 타구까지(경기 시간)
const STY={
  hit:{n:'강타형',d:'공이 세고 발은 느림',pow:1.14,spd:.94,reach:1.55,vol:1},
  run:{n:'날쌘형',d:'발이 빠르고 공은 약함',pow:.95,spd:1.13,reach:1.55,vol:1},
  wall:{n:'수비형',d:'팔이 길어 잘 받음',pow:.98,spd:1,reach:1.9,vol:1},
  net:{n:'네트형',d:'네트 앞 발리가 빠름',pow:1,spd:1.03,reach:1.6,vol:1.28}};
const LV=[{n:'초보',spd:.7,err:1,off:.25,srv:.05,ue:.12},{n:'중수',spd:.86,err:.5,off:.5,srv:.18,ue:.075},{n:'고수',spd:1,err:.22,off:.72,srv:.35,ue:.045}];
const SPD={slow:.72,mid:.86,fast:1.02};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),sgn=i=>i?-1:1;
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000,perf=()=>CLK();
let CLK=()=>performance.now()/1000;
let M=null;

/* 공 궤적 */
function mkShot(by,x,y,z,lx,ly,v,ex){
  let T=Math.max(.3,Math.hypot(lx-x,ly-y)/v);
  if(y*ly<0)for(let k=0;k<70;k++){const tn=T*y/(y-ly);if(z+(GR/2*T*T-z)/T*tn-GR/2*tn*tn>NETZ+.15)break;T*=1.04}
  return Object.assign({k:'s',by,o:[r2(x),r2(y),r2(z)],l:[r2(lx),r2(ly)],T:r3(T)},ex);
}
function ballAt(sh,e){
  const[x0,y0,z0]=sh.o,[lx,ly]=sh.l,T=sh.T,vx=(lx-x0)/T,vy=(ly-y0)/T,vz=(GR/2*T*T-z0)/T;
  if(sh.net){const tn=T*y0/(y0-ly);if(e>=tn){const u=e-tn,zn=Math.min(NETZ-.12,Math.max(.1,z0+vz*tn-GR/2*tn*tn));
    return{x:x0+vx*tn,y:Math.sign(y0)*Math.min(.8,.2+u),z:Math.max(0,zn-GR/2*u*u),b:0,net:u}}}
  if(e<=T)return{x:x0+vx*e,y:y0+vy*e,z:Math.max(0,z0+vz*e-GR/2*e*e),b:0};
  const v1=.76*Math.abs(vz-GR*T),T2=2*v1/GR,u=e-T;
  if(u<=T2)return{x:lx+.7*vx*u,y:ly+.7*vy*u,z:Math.max(0,v1*u-GR/2*u*u),b:1};
  const w=Math.min(u-T2,1.4),k=w-w*w/2.8,v2=.45*v1,h=u-T2<2*v2/GR?v2*(u-T2)-GR/2*(u-T2)**2:0;
  return{x:lx+.7*vx*T2+.4*vx*k,y:ly+.7*vy*T2+.4*vy*k,z:Math.max(0,h),b:2};
}
const inCourt=sh=>{const d=-sgn(sh.by)*sh.l[1],x=sh.l[0];if(d<=0)return false;
  return sh.sv?d<=SV+.06&&x*sh.box>=-.06&&Math.abs(x)<=HW+.06:d<=HL+.06&&Math.abs(x)<=HW+.06};

/* 경기 */
function newMatch(o){ // mode cpu|duel|net, names, styles, ai:[수준|null], loc:[이 기기에서 움직이는가], me, len, sp
  const mk=i=>({x:0,y:sgn(i)*12,tx:0,ty:sgn(i)*12,nx:0,ny:sgn(i)*12,vx:0,vy:0,sw:9,side:1,run:0,plan:null,hx:0,hy:0,hz:1,oh:false,kd:'',ax:0,sk:'',skt:0,skq:0,auto:null,
    st:STY[o.styles[i]]||STY.hit,ai:o.ai[i],loc:o.loc?o.loc[i]:true,pad:!!(o.pad&&o.pad[i])&&o.ai[i]==null}); // pad: 스틱과 구질 단추로 치는 사람
  M=Object.assign({len:'tb',sp:SPD.mid,me:0,mode:'cpu'},o,{p:[mk(0),mk(1)],pts:[0,0],gms:[0,0],tot:0,second:false,st:'pre',n:0,
    shot:null,ball:null,rally:0,d:0,fx:[],msg:null,stat:{ace:[0,0],win:[0,0],df:[0,0],long:0},why:{},q:[],lastW:null,due:false,walk:false,
    ended:false,t0:perf(),skew:0,paused:false,srv:o.first??(Math.random()<.5?0:1)});
  if(o.mode!=='net')newPoint(true);
  return M;
}
const mclk=()=>perf()+M.skew,ts=()=>(mclk()-M.t0)*M.sp,td=()=>ts()-M.d;
function place(p,x,y,jump){if(!p.loc)return;p.tx=x;p.ty=y;p.plan=null;if(jump){p.x=x;p.y=y;p.vx=p.vy=0}}
function newPoint(first){ // 첫 점은 제자리에 세우고, 그다음부터는 걸어서 자리로 간다
  const s=sgn(M.srv),rx=s*(M.tot%2?-1:1);
  Object.assign(M,{box:-rx,st:'serve',shot:null,ball:null,rally:0,msg:null,sv0:perf(),wait:rnd(1.2,2.2),walk:first!==true,walk0:perf(),due:false});
  place(M.p[M.srv],rx*1.3,s*12.4,first===true);place(M.p[1-M.srv],-rx*3,-s*12.9,first===true);
}
const ringR=()=>3.4-2.9*(((perf()-M.sv0)*.62)%1);
function serveTap(i,ax){ // ax: 누른 곳의 코트 가로 위치. 그쪽으로 서브가 간다
  if(!M||M.ended||M.st!=='serve'||M.walk||i!==M.srv||!M.p[i].loc||M.p[i].ai!=null||perf()-M.sv0<.45)return false;
  doServe(i,Math.abs(ringR()-1.1),ax);return true;
}
function doServe(i,e,ax){
  const p=M.p[i],s=sgn(i),y0=p.y-s*.3;
  if(e>(M.second?.95:.62)){const long=Math.random()<.5;
    return author(mkShot(i,p.x,y0,2.7,M.box*rnd(1.2,3),-s*(long?rnd(7.4,8.6):rnd(4,5)),17,{sv:1,box:M.box,flt:1,net:long?0:1,w:WIND}))}
  const ace=e<.17,y=-s*(ace?rnd(5.2,6.1):rnd(4,5.6));let x=M.box*(ace?(Math.random()<.5?rnd(3.3,3.85):rnd(.35,.8)):rnd(1.1,3));
  if(ax!=null&&isFinite(ax)){ // 조준한 서브: 타이밍이 어긋날수록 흩어지고, 옆줄 밖으로 나가면 폴트
    const m=clamp(M.box*ax,.35,3.85)+rnd(-1,1)*(.2+e*1.7);x=M.box*Math.max(.15,m);
    if(m>4.05)return author(mkShot(i,p.x,y0,2.7,x,y,17,{sv:1,box:M.box,flt:1,net:0,w:WIND}))}
  author(mkShot(i,p.x,y0,2.7,x,y,(ace?24.5:M.second?14.5:17)*(.5+.5*p.st.pow)*(p.ai!=null&&M.p[1-i].pad?PADAI.pace[p.ai]:1),{sv:1,box:M.box,kd:ace?'강서브':'',w:WIND}));
}
function author(ev){ev.n=M.n+1;ev.t=r3(td()+(ev.w||0));apply(ev);if(M.net)netEvent(ev)}
function fxAdd(f){f.at=perf();M.fx.push(f);if(M.fx.length>40)M.fx.shift()}
function apply(ev){
  M.n=ev.n;
  if(ev.k==='p')return point(ev.w,ev.why);
  if(ev.sv&&M.st!=='serve'){if(M.st==='fault'||M.st==='fmsg')M.second=true;newPoint()}
  const p=M.p[ev.by],lead=Math.max(0,ev.t-td())/M.sp;
  Object.assign(p,{sw:-lead,oh:!!ev.sv||ev.kd==='스매시',kd:ev.kd||'',hx:ev.o[0]-p.x,hy:ev.o[1]-p.y,hz:ev.o[2]});p.side=p.hx>=0?1:-1;
  Object.assign(M,{shot:ev,pb:0,pd:9,rally:ev.sv?1:M.rally+1,st:ev.flt?'fault':'fly',msg:null,kind:(ev.kd||(ev.q===0&&p.loc&&p.ai==null?'밀림':''))+(ev.tg?' · '+ev.tg:''),kt:perf()+lead,due:true,walk:false,netHit:false});
  M.stat.long=Math.max(M.stat.long,M.rally);
  for(const q of M.p){q.sk='';q.auto=null}
  if(!lead)contact();
  plan(1-ev.by);recover(ev.by);
}
function contact(){ // 라켓에 공이 맞는 순간
  const sh=M.shot,pw=clamp((Math.hypot(sh.l[0]-sh.o[0],sh.l[1]-sh.o[1])/sh.T-9)/15,0,1);M.due=false;
  sfx('hit',pw,sh);fxAdd({k:'h',x:sh.o[0],y:sh.o[1],z:sh.o[2],pw,kd:sh.kd||'',q:sh.q|0});
}
function say(a,b,dur,then){M.msg={a,b,at:perf(),end:perf()+dur,then}}
function point(w,why){
  Object.assign(M,{st:'point',second:false,tot:M.tot+1,lastW:w,walk:false});M.pts[w]++;M.why[why]=(M.why[why]||0)+1;M.p.forEach(p=>p.plan=null);
  const good=why==='에이스'||why.endsWith('위너');
  if(why==='에이스')M.stat.ace[w]++;else if(good)M.stat.win[w]++;else if(why==='더블 폴트')M.stat.df[1-w]++;
  if(!M.quiet){sfx(M.mode==='duel'||M.mode==='watch'?'clap':w===M.me?'good':'bad');if(good)sfx('clap')}
  let sub=`${M.names[w]} 득점`,over=false;
  if(M.len==='tb'){if(M.pts[w]>=7)over=true;else if(M.tot%2===1)M.srv=1-M.srv}
  else if(M.pts[w]>=4){M.gms[w]++;M.pts=[0,0];M.tot=0;M.srv=1-M.srv;sub=`${M.names[w]} 게임`;over=M.gms[w]>=(M.len==='g2'?2:4)}
  else if(M.pts[0]===3&&M.pts[1]===3)sub='듀스 · 한 점 승부';
  if(over)M.over=w;
  if(M.net)M.net.ch.set({s:{n:M.n,pts:M.pts.slice(),srv:M.srv,tot:M.tot}}); // 관전자가 중간에 들어와도 점수를 알 수 있게
  M.onPoint&&M.onPoint();
  say(why,over?`${M.names[w]} 승리`:sub,over?2.4:1.8,()=>over?finish(w):newPoint());
}
function finish(w,how){if(M.ended)return;Object.assign(M,{ended:true,winner:w,lastW:w,how:how||'',st:'end',msg:null});M.onEnd&&M.onEnd(w,M)}

function hit(i,B){
  const p=M.p[i],s=sgn(i),mv=clamp(Math.hypot(p.vx,p.vy)/6.8,0,1),aim=clamp((B.x-p.x)/p.st.reach,-1,1),ab=Math.abs(aim),
    fwd=-s*p.vy,atNet=Math.abs(p.y)<6.2,volley=B.b===0,still=mv<.3,q=1+Math.min(M.rally,24)*.009,er=.25+.75*mv;
  // 자세 품질: 미리 가서 멈춰 서고 공을 몸 옆 알맞은 거리에서 맞히면 퍼펙트(2), 뛰면서 겨우 닿으면 밀림(0), 그 사이는 보통(1)
  let ql=still&&(p.stl||0)>=.18&&ab>.25&&ab<.93?2:mv>.75||ab>.97?0:1;
  const vp=p.ai!=null&&M.p[1-i].pad,fk=!vp||Math.random()<PADAI.fk[p.ai],si=M.shot,vin=si?Math.hypot(si.l[0]-si.o[0],si.l[1]-si.o[1])/si.T:0,din=si?Math.abs(si.l[1]):0;
  if(p.ai!=null&&ql===2&&Math.random()>[.3,.55,.8][p.ai]*(vp&&si&&!si.sv&&vin>=19&&din>=9?PADAI.tee[p.ai]:1))ql=1; // 깊고 빠른 공은 제대로 때리기 어렵다
  let tx=aim*(still?4.75:3.5)+rnd(-1,1)*er*.75,d=9.2+rnd(-1,1)*(.7+er*1.2),v=(still?20.5:15.2)*p.st.pow*q,kd='',net=0,base=false;
  if(B.z>2.5){d=rnd(6.5,9.5);v=23*p.st.pow;tx=aim*4.2+rnd(-1,1)*.5;kd='스매시'}
  else if(fk&&fwd>3.4&&!atNet&&!volley){d=rnd(2.4,3.7);v=10.5;kd='드롭'}
  else if(fk&&fwd<-2.4){d=rnd(8.6,10.9);v=10.2;kd='로브'}
  else if(atNet){d=rnd(6.2,9);v=(volley?17.5:15.5)*p.st.vol*(still?1:.88);tx*=1.05;kd=volley?'발리':'';base=true}
  else{base=true;if(still&&ab<.95&&v>22)kd='강타'}
  if(base){
    if(ql===2){v*=1.09;tx=aim*4.95+rnd(-1,1)*.3;if(!atNet){d=rnd(9.9,10.9);kd='퍼펙트'}}
    else if(ql===0){v*=.86;tx+=rnd(-1,1)*.5;if(!atNet)d=rnd(6.9,8.5)}
  }else if(ql===2)ql=1;
  // 집중: 스트로크를 칠수록 차고, 가득 찼을 때 켜 두면 다음 스트로크가 불꽃 샷이 된다. 밀린 자세로 치면 네트에 걸린다
  if(base&&p.arm&&(p.fg||0)>=1){p.arm=false;p.fg=0;kd='불꽃 샷';if(ql===0)net=1;else{v=27.5*p.st.pow;d=rnd(10,11);tx=aim*5+rnd(-1,1)*.25}ql=3}
  else{p.fg=Math.min(1,(p.fg||0)+(kd==='스매시'?.08:ql===2?.12:ql===1?.05:.02)); // 보통 스무 번, 퍼펙트면 여덟 번쯤 치면 가득 찬다
    if(p.ai!=null&&p.fg>=1&&!p.arm&&Math.random()<[.4,.7,.9][p.ai])p.arm=true}
  let atk=false;
  if(vp&&base){v*=PADAI.pace[p.ai];tx*=PADAI.wide[p.ai]}
  if(vp&&base&&si&&!si.sv){ // 단추 조작 상대: 느리고 짧게 뜬 공은 빈 쪽 구석으로 받아먹는다
    if((si.kd==='막기'||(vin<PADAI.vin&&din<PADAI.din&&din>3.8))&&Math.random()<PADAI.atk[p.ai]){atk=true;tx=(M.p[1-i].x>=0?-1:1)*rnd(3,3.7);d=rnd(9.4,10.7);v=PADAI.av*p.st.pow;kd='강타'}
    else if(still&&!atNet&&Math.abs(p.y)<12.6&&Math.abs(M.p[1-i].y)>11.6&&Math.random()<PADAI.drop[p.ai]){d=rnd(2.4,3.5);v=10.5;kd='드롭';tx=(M.p[1-i].x>=0?-1:1)*rnd(1,2.6)}}
  if(p.ai!=null){const eg=vp?PADAI.edge[p.ai]:3.7;tx=clamp(tx,-eg,eg); // 컴퓨터는 일부러 실수를 섞는다
    const pe=vp?LV[p.ai].ue*PADAI.ue[p.ai]*(1+Math.min(M.rally,30)*PADAI.gr)*(PADAI.e0+PADAI.e1[p.ai]*mv)*(atk?.6:1):LV[p.ai].ue*(1+M.rally*.08)*(.6+.8*mv),r=Math.random();
    if(r<pe*.45)net=1;else if(r<pe){if(Math.random()<.5)d=rnd(12.3,13.5);else tx=(tx<0?-1:1)*rnd(4.5,5.3)}
  }else if(mv>.75&&ab>.6&&Math.random()<.16)net=1;
  author(mkShot(i,B.x,B.y,clamp(B.z,.5,2.4),clamp(tx,-5.3,5.3),-s*d,v,{kd,net,q:ql}));
}
/* 스틱과 구질 단추(시험 조작). 왼쪽 스틱으로 움직이고, 공이 올 때 오른쪽 단추를 누르면 그 구질로 스윙한다.
   누른 뒤 공이 맞을 때까지는 발이 알아서 공에 맞춰지고 스틱은 공을 보낼 방향이 된다.
   누르고 0.07~0.30초 뒤에 공이 맞으면 퍼펙트, 0.62초까지는 보통, 그보다 이르거나 늦으면 빗맞는다. 오는 공 하나에 스윙은 한 번. */
/* 단추 조작 상대일 때의 컴퓨터(초보, 중수, 고수 순). lag: 반응 지연, pace: 공 빠르기, wide: 좌우로 벌리는 정도, run: 발, atk: 약한 공을 받아먹는 비율,
   ue: 실수 배율, e1: 뛰면서 칠 때 실수가 느는 정도, fk: 뛰다가 얼떨결에 나오는 드롭·로브 비율,
   stay: 치고 나서 친 쪽에 남는 정도(좌우로 흔들면 빈 곳이 생긴다), drop: 상대가 뒤에 있을 때 일부러 놓는 드롭 비율 */
const PADAI={vin:15,din:8.6,av:24.5,gr:.03,e0:.35,e1:[1.5,1.4,1],lag:[.28,.17,.13],pace:[.68,.86,1.15],wide:[.4,.78,1.05],run:[1,1.03,1.02],atk:[.15,.45,.9],ue:[.9,.55,.55],fk:[.25,.15,.08],tee:[.3,.35,.55],stay:[.5,.25,.2],drop:[0,.04,.15],edge:[3.7,3.7,3.85]}; // tee: 깊고 빠른 공을 받았을 때 제대로 때릴 확률 배율
const padQ=(dt,k)=>dt<.07?0:dt>.62?0:k==='강타'?(dt>=.09&&dt<=.26?2:1):dt<=.3?2:1; // 강타는 더 정확히 맞춰야 퍼펙트
function padPress(i,kind){
  const p=M&&M.p[i];if(!p||!p.pad||M.ended||M.paused)return false;
  if(M.st==='serve')return serveTap(i,Math.abs(p.ax)>.25?p.ax*4:null);
  const sh=M.shot;if(M.st!=='fly'||!sh||sh.by===i||sh.net||sh.flt||p.sk)return false;
  const m=meetAt(i),e=hitEta(i);p.sk=kind;p.skt=td();p.skq=e?padQ(e.t,kind):0;
  p.auto=m?[m[0]-(m[0]>=p.x?1:-1)*.8,sgn(i)*clamp(Math.abs(m[1])+.25,2.2,15.2)]:null;
  return true;
}
function padHit(i,B){
  const p=M.p[i],s=sgn(i),mv=clamp(Math.hypot(p.vx,p.vy)/6.8,0,1),atNet=Math.abs(p.y)<6.2,ax=clamp(p.ax||0,-1,1),pw=p.st.pow,k=p.sk;
  p.auto=null;p.sk='';
  if(!k){const si=M.shot,vin=si?Math.hypot(si.l[0]-si.o[0],si.l[1]-si.o[1])/si.T:0,r=Math.random(),pe=clamp((vin-14)/34,0,.28); // 안 눌렀으면 라켓만 대서 막는다: 느리고 짧게 가운데로. 센 공은 밀려서 놓치기도 한다
    return author(mkShot(i,B.x,B.y,clamp(B.z,.5,2.4),rnd(-1.4,1.4),-s*(r<pe*.5?rnd(12.3,13.4):rnd(5.4,7.6)),11.5,{kd:'막기',q:0,net:r>=pe*.5&&r<pe?1:0}))}
  const dt=td()-p.skt;let ql=padQ(dt,k);if(mv>.75)ql=Math.max(0,ql-1);else if(mv>.45&&ql===2)ql=1; // 뛰면서 치면 한 단계 떨어진다
  const tg=ql===2?'퍼펙트':dt<.07?'늦었다':dt>.62?'빨랐다':mv>.75?'밀림':'',R=a=>a[ql];
  let v,d,tx,net=0,kd=k,q=ql;
  if(B.z>2.5){kd='스매시';v=R([20,24,26.5])*pw;d=rnd(6.8,9.4);tx=ax*3.85+rnd(-1,1)*R([1.4,.6,.3]);if(ql===0&&Math.random()<.25)net=1}
  else if(k==='드롭'){v=10.5;d=ql===2?rnd(2.2,3.1):ql===1?rnd(2.6,4.1):rnd(4.4,6.6);tx=ax*3.2+rnd(-1,1)*R([1,.6,.3]);if(ql<2&&Math.random()<(ql?.08:.3)+(Math.abs(p.y)>10.5?.12:0))net=1}
  else if(k==='로브'){v=10.2;d=ql===2?rnd(10.2,11.1):ql===1?rnd(9.3,11.3):rnd(7,11.9);tx=ax*3.3+rnd(-1,1)*R([1.3,.7,.4])}
  else if(atNet){kd='발리';v=(k==='강타'?19.5:16.5)*p.st.vol*R([.8,1,1.08]);d=k==='강타'?rnd(7,9.6):rnd(6.2,8.6);tx=ax*3.9+rnd(-1,1)*R([1.5,.7,.3]);if(ql===0&&Math.random()<.2)net=1}
  else if(k==='강타'){
    if((p.fg||0)>=1){p.fg=0;kd='불꽃 샷';q=3;if(ql===0)net=1;v=28*pw;d=rnd(10.2,11);tx=ax*3.75+rnd(-1,1)*.25} // 집중이 가득 차면 다음 강타가 불꽃 샷
    else{v=R([19,23,25.5])*pw;d=ql===2?rnd(9.8,10.9):ql===1?rnd(9.6,12.1):rnd(9.4,12.5);tx=ax*3.55+rnd(-1,1)*R([1.5,.85,.3]);if(Math.random()<[.3,.05,0][ql])net=1}}
  else{kd='스핀';v=R([15.5,18.5,21])*pw;d=ql===2?rnd(9.5,10.5):ql===1?rnd(8.4,10.2):rnd(6.8,9.2);tx=ax*3.45+rnd(-1,1)*R([.95,.45,.2]);if(ql===0&&Math.random()<.07)net=1}
  if(q!==3)p.fg=Math.min(1,(p.fg||0)+[.02,.05,.14][ql]);
  author(mkShot(i,B.x,B.y,clamp(B.z,.5,2.4),clamp(tx,-5.3,5.3),-s*d,v,{kd,net,q,tg}));
}
/* 집중을 켠다(사람 선수). 가득 찼을 때만 */
function fireArm(i){const p=M&&M.p[i];if(!p||M.ended||!p.loc||p.ai!=null||(p.fg||0)<1||p.arm)return false;p.arm=true;sfx('arm');return true}
/* 컴퓨터 선수 */
/* 받는 쪽이 공을 만날 자리. 못 받을 공(네트, 폴트, 아웃)이면 null */
function meetAt(i){
  const p=M.p[i],sh=M.shot;if(!sh||sh.net||sh.flt||!inCourt(sh))return null;
  const[x0,y0,z0]=sh.o,[lx,ly]=sh.l,T=sh.T,vx=(lx-x0)/T,vy=(ly-y0)/T,vz=(GR/2*T*T-z0)/T,v1=.76*Math.abs(vz-GR*T);
  let u=v1/GR*1.1; // 튄 뒤 꼭대기를 막 지난 곳에서 받는다. 높이 튀는 공은 내려올 때, 그게 코트 밖이면 올라올 때 받는다
  if(v1*v1/(2*GR)>3){const q=Math.sqrt(v1*v1-2*GR*2.9);u=(v1+q)/GR;if(Math.abs(ly+.7*vy*u)>14.6)u=(v1-q)/GR}
  let x=lx+.7*vx*u,y=ly+.7*vy*u;
  if(Math.abs(p.y)<6&&!sh.sv&&T<1.5){const tn=(p.y-y0)/vy;if(z0+vz*tn-GR/2*tn*tn<3.2){x=x0+vx*tn;y=p.y}}
  return[x,y];
}
function plan(i){
  const p=M.p[i];if(p.ai==null||!p.loc)return;const L=LV[p.ai],s=sgn(i),sh=M.shot,m=meetAt(i);
  if(!m){p.plan=null;return}
  const x=m[0],y=m[1];
  const off=(M.p[1-i].x>0?-1:1)*L.off*rnd(.4,1.1)*p.st.reach*.8;
  p.plan={at:sh.t+rnd(.12,.24)+L.err*.16+(M.p[1-i].pad?PADAI.lag[p.ai]:0),x:x-off+rnd(-1,1)*L.err*.8,y:s*clamp(Math.abs(y)+rnd(0,.5),2.2,15.2)};
}
function recover(i){
  const p=M.p[i];if(p.ai==null||!p.loc)return;
  p.plan={at:M.shot.t+.15,x:M.p[1-i].pad?p.x*PADAI.stay[p.ai]+M.shot.l[0]*.1:M.shot.l[0]*.15,y:sgn(i)*(Math.abs(p.y)<7.5&&Math.random()<.7?4.2:12.1)};
}
function move(p,i,ds,dt){
  p.sw+=dt;const s=sgn(i);
  if(!p.loc){const k=Math.min(1,dt*11),dx=(p.nx-p.x)*k,dy=(p.ny-p.y)*k;p.x+=dx;p.y+=dy;if(dt>0){p.vx=dx/dt;p.vy=dy/dt}p.run+=Math.hypot(dx,dy);return}
  if(p.ai!=null&&p.plan&&td()>=p.plan.at){p.tx=p.plan.x;p.ty=p.plan.y}
  if(p.pad&&p.sk){if(p.auto){p.tx=p.auto[0];p.ty=p.auto[1]}else{p.tx=p.x;p.ty=p.y}} // 단추를 누른 뒤에는 스틱이 방향을 맡고, 발은 알아서 공에 맞춘다
  p.tx=clamp(p.tx,-6.6,6.6);p.ty=s*clamp(s*p.ty,1.3,15.2);
  const srv=M.st==='serve'&&i===M.srv,jog=M.st==='serve'&&M.walk;
  if(srv&&!M.walk){p.vx=p.vy=0;p.tx=p.x;p.ty=p.y;return}
  if(M.st==='serve'&&!srv)p.ty=s*Math.max(8,s*p.ty);
  const dd=jog?dt:ds,dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),mx=7*p.st.spd*(p.ai==null?1:LV[p.ai].spd*(M.p[1-i].pad?PADAI.run[p.ai]:1))*(jog?1.15:1),v=Math.min(mx,d*9),a=Math.min(1,dd*14);
  p.vx+=((d?dx/d*v:0)-p.vx)*a;p.vy+=((d?dy/d*v:0)-p.vy)*a;p.x+=p.vx*dd;p.y+=p.vy*dd;p.run+=Math.hypot(p.vx,p.vy)*dd;
  p.stl=Math.hypot(p.vx,p.vy)<2?(p.stl||0)+dd:0; // 멈춰 선 지 얼마나 됐나(자세 품질에 쓴다)
}
function tick(dt){
  const ds=dt*M.sp;
  if(M.watch){watchPump(dt);if(!M||M.ended)return}
  if(M.net){ // 내가 친 공은 조금 늦게 보여 주고, 오는 공은 제시간으로 당긴다
    const want=M.st==='fly'&&M.p[M.shot.by].loc?M.net.D*M.sp:0,r=.3*ds;M.d+=clamp(want-M.d,-r,r);netPump();if(!M||M.ended)return}
  M.p.forEach((p,i)=>move(p,i,ds,dt));
  if(M.msg&&perf()>=M.msg.end){const f=M.msg.then;M.msg=null;f&&f();if(!M||M.ended)return}
  if(M.st==='serve'){const p=M.p[M.srv];
    if(M.walk){const far=Math.hypot(p.tx-p.x,p.ty-p.y)>.3,late=perf()-M.walk0>2.8;
      if(!p.loc||!far||late){if(p.loc&&far){p.x=p.tx;p.y=p.ty}M.walk=false;M.sv0=perf();M.wait=rnd(1.2,2.2)}return}
    if(p.loc&&p.ai!=null&&perf()-M.sv0>M.wait){const L=LV[p.ai];doServe(M.srv,Math.random()<L.srv?.1:Math.random()<.12&&!M.second?.99:.4)}
    return}
  if(M.st!=='fly'&&M.st!=='fault'){if(M.shot)M.ball=ballAt(M.shot,Math.max(0,td()-M.shot.t));return}
  const sh=M.shot;if(M.due&&td()>=sh.t)contact();
  const e=Math.max(0,td()-sh.t),B=M.ball=ballAt(sh,e);
  if(B.b>M.pb){if(M.pb===0){fxAdd({k:'b',x:sh.l[0],y:sh.l[1],s:1});sfx('bounce',clamp((Math.hypot(sh.l[0]-sh.o[0],sh.l[1]-sh.o[1])/sh.T-9)/15,0,1),sh)}else fxAdd({k:'b',x:B.x,y:B.y,s:.6});M.pb=B.b}
  if(B.net!=null&&!M.netHit){M.netHit=true;sfx('net');fxAdd({k:'n',x:B.x,z:B.z})}
  if(M.st==='fault'){
    if(e>1){if(!M.second){M.second=true;M.st='fmsg';sfx('bad');say('폴트','세컨드 서브',1.2,newPoint)}
      else if(M.p[M.srv].loc)author({k:'p',w:1-M.srv,why:'더블 폴트'})}
    return}
  const i=1-sh.by,p=M.p[i];if(!p.loc)return;
  if(sh.net){if(B.net>.35)author({k:'p',w:i,why:'네트'});return}
  if(B.b>=1&&!inCourt(sh))return author({k:'p',w:i,why:'아웃'});
  if(B.b>=2||Math.abs(B.x)>13||Math.abs(B.y)>21)
    return author({k:'p',w:sh.by,why:M.rally===1?'에이스':(sh.kd&&!['강타','스핀','막기'].includes(sh.kd)?sh.kd+' ':'')+'위너'});
  const s=sgn(i),d=Math.hypot(B.x-p.x,B.y-p.y);
  if(M.due)return;
  if(B.y*s>.2&&d<p.st.reach&&B.z<3.6&&(B.b===1||(!sh.sv&&inCourt(sh)&&Math.abs(p.y)<8.5))&&(d>M.pd||d<.45))(p.pad?padHit:hit)(i,B);else M.pd=d;
}

/* 온라인: 각자 자기 상태(위치, 최근에 낸 사건)를 올리고 상대 것을 받아 맞춘다 */
function netStart(ch,host){
  M.net={ch,host,D:.2,best:null,n:0,pi:0,pt:0,ping:0,seen:perf(),joined:perf(),rq:0,rn:0,evs:[],lastP:0,lastH:0,h:0,ok:false,peerOk:false,g:null,gone:false,ff:false};
  M.t0=Infinity;const m=M;ch.on(s=>{if(M===m)netOn(s)});ch.set({h:0,id:{i:M.me}});
}
function netOn(s){
  const N=M&&M.net;if(!N)return;if(!s){N.lost=N.lost||perf();return}
  N.seen=perf();N.lost=0;N.dc=!!s.dc;const p=M.p[1-M.me];
  if(s.p){p.nx=s.p[0];p.ny=s.p[1]}
  if(s.q&&s.q[0]!==N.rq){N.rq=s.q[0];N.ch.set({a:[s.q[0],s.q[1],r3(perf())]})}
  if(s.a&&N.pt&&s.a[0]===N.pi){const t4=perf(),rtt=t4-s.a[1];N.pt=0;N.n++;if(!N.best||rtt<N.best.rtt)N.best={rtt,off:s.a[2]-(s.a[1]+t4)/2}}
  if(s.ok)N.peerOk=true;if(s.g&&!N.g&&!N.host)N.g=s.g;if(s.ff)N.ff=true;if(s.gv)N.gv=true;if(s.bye)N.gone=true;
  for(const ev of s.e||[])if(ev&&ev.n>N.rn){N.rn=ev.n;M.q.push(Object.assign({},ev,{rx:perf()}))}
}
function netEvent(ev){const N=M.net;N.evs.push(ev);if(N.evs.length>4)N.evs.shift();N.ch.set({e:N.evs.slice()})}
function netPump(){
  const N=M.net,t=perf(),froze=t-(N.tick||t)>8;N.tick=t;
  if(froze&&M.st!=='pre'&&M.over==null)return finish(1-M.me,'lost'); // 내 화면이 한참 멈췄다 돌아왔다
  if(N.gv&&M.over==null&&M.st!=='pre')return finish(M.me,'conceded'); // 상대가 포기했다
  if(t-N.lastH>1){N.lastH=t;N.ch.set({h:++N.h})}
  if(M.st==='pre'){
    if(!N.g){
      if(N.n<6&&t-N.ping>(N.pt?1.5:.25)){N.pi++;N.pt=r3(t);N.ping=t;N.ch.set({q:[N.pi,N.pt]})}
      if(N.best&&N.n>=4&&!N.ok){N.ok=true;N.ch.set({ok:1})}
      if(N.host&&N.ok&&N.peerOk){N.g={t0:r3(t+3.2),srv:Math.random()<.5?0:1,sp:M.sp};N.ch.set({g:N.g})}
    }
    if(N.g&&N.best&&M.t0===Infinity){M.skew=N.host?0:N.best.off;M.t0=N.g.t0;M.srv=N.g.srv;M.sp=N.g.sp||M.sp;N.D=clamp(N.best.rtt/2+.07,.1,.5)}
    if(M.t0!==Infinity&&mclk()>=M.t0)newPoint(true);
    else if(M.t0===Infinity&&t-N.joined>12)return netStop('상대가 들어오지 못했습니다');
  }
  while(M.q.length&&M.q[0].n<=M.n)M.q.shift();
  const ev=M.q[0];
  if(ev){if(ev.n===M.n+1){if(td()>=ev.t-(ev.w||0)||t-ev.rx>1.2){M.q.shift();apply(ev);if(M.ended)return}}
    else if(t-ev.rx>4)return netStop('연결이 어긋나 경기를 취소합니다')}
  if(t-N.lastP>.1){const x=r2(M.p[M.me].x),y=r2(M.p[M.me].y);if(x!==N.px||y!==N.py||t-N.lastP>2){N.px=x;N.py=y;N.lastP=t;N.ch.set({p:[x,y]})}}
  N.lag=t-N.seen>4;
  if(M.over==null&&!M.q.length&&(N.ff||N.gone||(N.lost&&t-N.lost>6)||t-N.seen>(N.dc?6:12))){
    if(M.st==='pre')return netStop('상대가 나갔습니다');
    if(N.ff)finish(1-M.me,'lost');else{N.ch.set({ff:1});finish(M.me,'forfeit')}}
}
/* 포기: 상대와 관전자에게 알리고 바로 내 패배로 끝낸다 */
function giveUp(){const N=M&&M.net;if(!N||M.ended||M.st==='pre'||M.over!=null)return false;N.ch.set({gv:1});finish(1-M.me,'gaveup');return true}
function netStop(msg){if(M.ended)return;Object.assign(M,{ended:true,winner:null,how:'cancel',note:msg,st:'end',msg:null});M.onEnd&&M.onEnd(null,M)}
function netLeave(now){const N=M&&M.net;if(!N||N.left)return;N.left=true;const ch=N.ch;ch.set({bye:1});setTimeout(()=>ch.leave(),now?300:5000)}

/* 칠 때까지 남은 시간 어림: 그리기에서 스윙을 미리 시작하는 데 쓴다 */
function hitEta(i){
  const sh=M.shot;if(M.st!=='fly'||!sh||sh.by===i||sh.net||M.due)return null;
  const p=M.p[i],s=sgn(i),e0=Math.max(0,td()-sh.t),ok=!sh.sv&&inCourt(sh),dx=p.tx-p.x,dy=p.ty-p.y,dd=Math.hypot(dx,dy)||1;let pd=M.pd==null?9:M.pd;
  for(let k=0;k<=40;k++){
    const tau=k*.022,B=ballAt(sh,e0+tau);if(B.b>=2)return null;
    const mv=p.loc?Math.min(dd,7*p.st.spd*tau):0,px=p.loc?p.x+dx/dd*mv:p.x+p.vx*Math.min(tau,.25)/M.sp,py=p.loc?p.y+dy/dd*mv:p.y+p.vy*Math.min(tau,.25)/M.sp,d=Math.hypot(B.x-px,B.y-py);
    if(B.y*s>.2&&d<p.st.reach&&B.z<3.6&&(B.b===1||(ok&&Math.abs(py)<8.5))&&(d>pd||d<.45))return{t:tau,B,px,py};
    pd=d}
  return null;
}

/* 관전: 두 선수가 올리는 위치와 사건을 받아 같은 경기를 그대로 그린다 */
function watchStart(idx,g){ // idx: {선수 접속 id: 0|1}
  M.watch={idx,rn:[0,0],ev:[],snap:null,c:[],gone:[0,0],pos:[0,0],ff:null,init:false,t1:perf(),seen:perf()};
  M.sp=g.sp||M.sp;M.srv=g.srv||0;M.t0=Infinity;M.st='pre';
}
function watchOn(id,s){
  const W=M&&M.watch;if(!W)return;const i=W.idx[id];if(i==null)return;
  if(!s){W.gone[i]=W.gone[i]||perf();return}
  W.seen=perf();W.gone[i]=0;const p=M.p[i];
  if(s.p){p.nx=s.p[0];p.ny=s.p[1];if(!W.pos[i]){W.pos[i]=1;p.x=p.nx;p.y=p.ny}}
  if(s.s&&(!W.snap||s.s.n>W.snap.n))W.snap=s.s;
  if(s.ff)W.ff=i;if(s.gv)W.gv=i;
  for(const ev of s.e||[])if(ev&&ev.n>W.rn[i]){W.rn[i]=ev.n;const rx=perf();W.ev.push(Object.assign({},ev,{rx}));
    if(W.init){W.c.push(rx-(ev.t-(ev.w||0))/M.sp+.12);if(W.c.length>6)W.c.shift()}}
}
function watchPump(dt){
  const W=M.watch,t=perf();
  if(!W.init){ // 마지막 득점 뒤 상태에서 시작하고, 진행 중인 랠리는 다음 공부터 보여 준다
    if(t-W.t1<.7)return;
    const S=W.snap||{n:0,pts:[0,0],srv:M.srv,tot:0};M.pts=S.pts.slice();M.srv=S.srv;M.tot=S.tot;M.n=S.n;
    W.ev.sort((a,b)=>a.n-b.n);M.quiet=true;
    for(const ev of W.ev)if(ev.n>S.n){if(ev.k==='p')point(ev.w,ev.why);M.n=ev.n}
    M.quiet=false;W.ev=[];W.init=true;if(M.over!=null)return finish(M.over);
    newPoint(true);M.msg=null;
  }
  if(W.c.length){const tg=Math.max(...W.c);M.t0=M.t0===Infinity?tg:M.t0+clamp(tg-M.t0,-.3*dt,1.5*dt)}
  W.ev.sort((a,b)=>a.n-b.n);while(W.ev.length&&W.ev[0].n<=M.n)W.ev.shift();
  const ev=W.ev[0];
  if(ev){if(ev.n===M.n+1){if(td()>=ev.t-(ev.w||0)||t-ev.rx>1.5){W.ev.shift();apply(ev);if(M.ended)return}}
    else if(t-ev.rx>2.5)M.n=ev.n-1}
  if(M.over!=null)return;
  if(W.gv!=null)return finish(1-W.gv,'giveup');
  if(W.ff!=null&&!W.ev.length)return finish(W.ff,'forfeit');
  if((W.gone[0]&&W.gone[1]&&t-Math.max(W.gone[0],W.gone[1])>2)||t-W.seen>15){Object.assign(M,{ended:true,winner:null,how:'cancel',note:'경기가 끝났습니다',st:'end',msg:null});M.onEnd&&M.onEnd(null,M)}
}

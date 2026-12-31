/* 그리기: 선수 뒤에서 내려다보는 코트, 캐릭터, 공, 효과, 점수판.
   바닥은 원근으로 놓고, 높이는 그 자리 배율만큼 위로 세운다(선수·네트·공 높이가 서로 맞는다). */
const rc=$('rally'),rx=rc.getContext('2d');
let RW=0,RH=0,DPR=1,VIEWS=[],BANNER='영남 오픈';
// 화면 크기: 확대된 화면에서는 innerWidth가 작게 나오므로, 페이지가 실제로 차지한 크기를 쓴다
const vpW=()=>document.documentElement.clientWidth||innerWidth,vpH=()=>document.documentElement.clientHeight||innerHeight; // BANNER: 코트 뒤 현수막 글씨. 대회 기간에는 대회 이름
const lerp=(a,b,t)=>a+(b-a)*t,ez=t=>t<=0?0:t>=1?1:t*t*(3-2*t),TAU=Math.PI*2,EX=9.3,EY=HL+6.3,FH=3,CS=1.6,ZB=1.3; // CS: 캐릭터 배율, ZB: 높이 배율(큰 캐릭터에 네트·공 높이를 맞춘다)
const INK='#2b1611',OC='rgba(43,22,17,.62)',LIME='#dff02a',DH="'Do Hyeon','Noto Sans KR',sans-serif";
function rr(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function dk(hex,f){const n=parseInt(hex.slice(1),16),m=v=>Math.round(clamp(v*f,0,255));return`rgb(${m(n>>16)},${m(n>>8&255)},${m(n&255)})`}
const lum=hex=>{const n=parseInt(hex.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255};

/* 카메라 */
function mkCam(vw,vh,o){
  const R=o.R||32,ty=o.ty==null?-1.2:o.ty,top=o.top||0,bot=o.bot||0;
  const gr=(th,x,y)=>{const cy=ty+R*Math.cos(th),cz=R*Math.sin(th),dy=y-cy,d=Math.max(.5,-dy*Math.cos(th)+cz*Math.sin(th));return[x/d,(-dy*Math.sin(th)-cz*Math.cos(th))/d,1/d]};
  const fit=th=>{const b=gr(th,0,o.nearY||HL+3.4),t=gr(th,0,-EY),w=gr(th,o.wx||6.9,HL+1.2);return[(vw/2-2)/w[0],(vh-top-bot)/(t[1]+(FH+1.3)*ZB*t[2]-b[1]),b[1]]};
  let th=o.pitch;
  if(!th){let lo=.42,hi=1.05;for(let i=0;i<20;i++){th=(lo+hi)/2;const q=fit(th);if(q[0]<q[1])lo=th;else hi=th}}
  const q=fit(th),f=Math.min(q[0],q[1])*(o.zoom||1),oy=vh-bot+f*q[2];
  return{th,f,
    P(x,y,z){const g=gr(th,x,y),k=f*g[2];return[vw/2+f*g[0],oy-f*g[1]-(z||0)*k*ZB,k]},
    U(sx,sy){const c=Math.cos(th),s=Math.sin(th),a=(sx-vw/2)/f,b=(oy-sy)/f,dz=-s+b*c;if(dz>-1e-3)return null;const t=-R*s/dz;return[a*t,ty+R*c+(-c-b*s)*t]}};
}
function mkView(i,x0,y0,vw,vh,rot,o){
  const cam=mkCam(vw,vh,o||{}),F=i?-1:1;
  const V={i,x0,y0,vw,vh,rot,F,cam,P:(x,y,z)=>cam.P(F*x,F*y,z),U(sx,sy){const q=cam.U(sx,sy);return q&&[F*q[0],F*q[1]]}};
  V.crowd=!(o&&o.crowd===false);V.k0=cam.P(0,HL,0)[2];V.bg=paintBg(V);V.net=paintNet(V);return V;
}

/* 배경: 하늘, 나무, 울타리, 클레이 바닥, 라인 */
function paintBg(V){
  const cv=document.createElement('canvas'),c=cv.getContext('2d'),vw=V.vw,vh=V.vh,P=V.cam.P;
  cv.width=Math.max(1,Math.round(vw*DPR));cv.height=Math.max(1,Math.round(vh*DPR));c.scale(DPR,DPR);V.bc=c;
  const poly=(pts,fill,edge)=>{c.beginPath();pts.forEach((p,i)=>{const q=P(p[0],p[1],p[2]);c[i?'lineTo':'moveTo'](q[0],q[1])});c.closePath();c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=fill;c.lineWidth=edge;c.stroke()}};
  const seg=(a,b,w,col)=>{const p=P(a[0],a[1],a[2]),q=P(b[0],b[1],b[2]);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.lineWidth=w;c.strokeStyle=col;c.stroke()};
  let s=7;const R=()=>(s=s*16807%2147483647)/2147483647;
  const hz=P(0,-5000,0)[1],fb=P(0,-EY,0),ft=P(0,-EY,FH),kf=fb[2],yn=EY+8;
  let g=c.createLinearGradient(0,Math.min(fb[1],Math.max(hz,0)),0,vh);g.addColorStop(0,'#7f945b');g.addColorStop(1,'#5b7443');c.fillStyle=g;c.fillRect(0,0,vw,vh);
  if(hz>-30){ // 하늘과 먼 산
    g=c.createLinearGradient(0,hz-vh*.7,0,hz);g.addColorStop(0,'#5ea6dc');g.addColorStop(.7,'#f8cf9f');g.addColorStop(1,'#ffeccc');c.fillStyle=g;c.fillRect(0,0,vw,Math.max(0,hz)+1);
    c.fillStyle='#fff4d0';c.beginPath();c.arc(vw*.2,hz-vh*.06,Math.max(8,vh*.04),0,TAU);c.fill();
    for(const[a,f,col,o]of[[.05,3.1,'#a797ab',0],[.03,5.3,'#7f907d',2]]){c.fillStyle=col;c.beginPath();c.moveTo(0,hz+1);for(let x=0;x<=vw+8;x+=8)c.lineTo(x,hz-vh*a*(1.2+Math.sin(x/vw*f+o)+.5*Math.sin(x/vw*f*2.7+o)));c.lineTo(vw+8,hz+1);c.fill()}
  }
  const tree=(x,y,h,r,c1,c2)=>{const b=P(x,y,0),t=P(x,y,h),k=t[2];if(t[0]<-k*r*2||t[0]>vw+k*r*2)return;
    c.fillStyle='#5c4331';c.fillRect(b[0]-k*.2,t[1],k*.4,b[1]-t[1]);
    c.fillStyle=c1;c.beginPath();c.arc(t[0],t[1],k*r,0,TAU);c.arc(t[0]-k*r*.62,t[1]+k*r*.38,k*r*.76,0,TAU);c.arc(t[0]+k*r*.66,t[1]+k*r*.32,k*r*.72,0,TAU);c.fill();
    c.fillStyle=c2;c.beginPath();c.arc(t[0]-k*r*.25,t[1]-k*r*.28,k*r*.5,0,TAU);c.fill()};
  for(const[y,n,c1,c2]of[[-EY-36,30,'#40693f','#58844f'],[-EY-21,26,'#356240','#4e7c49'],[-EY-8,22,'#2c5a3a','#467543']]){
    const w=70+Math.abs(y+EY)*2;for(let i=0;i<n;i++)tree((i/(n-1)-.5)*w+(R()-.5)*2.4,y+(R()-.5)*3,5+R()*3.2,2.4+R()*1.2,c1,c2)}
  for(const sx of[-1,1])for(let i=0;i<9;i++)tree(sx*(EX+5+R()*9),-EY+4+i*4.2+R()*2,5+R()*3,2.3+R(),'#356240','#4e7c49');
  const pole=(x,y)=>{const b=P(x,y,0),t=P(x,y,10),k=t[2];c.strokeStyle='#4a545c';c.lineWidth=Math.max(1.5,k*.16);c.beginPath();c.moveTo(b[0],b[1]);c.lineTo(t[0],t[1]);c.stroke();
    c.fillStyle='#3d464d';c.fillRect(t[0]-k*1.1,t[1]-k*.4,k*2.2,k*.75);c.fillStyle='#fff6cf';for(let i=0;i<3;i++)c.fillRect(t[0]-k*.95+i*k*.68,t[1]-k*.26,k*.5,k*.46)};
  for(const sx of[-1,1])pole(sx*(EX+.5),-EY-.5);
  // 클레이 바닥
  g=c.createLinearGradient(0,fb[1],0,vh);g.addColorStop(0,'#de9868');g.addColorStop(.5,'#cb6c42');g.addColorStop(1,'#b85631');
  poly([[-EX,-EY],[EX,-EY],[EX,yn],[-EX,yn]],g);
  for(let i=0,x=-EX;x<EX;x+=1.16,i++){const x2=Math.min(EX,x+1.16);poly([[x,-EY],[x2,-EY],[x2,yn],[x,yn]],i%2?'rgba(255,225,195,.05)':'rgba(70,20,0,.035)')}
  for(let i=0;i<1200;i++){const q=P((R()*2-1)*EX,-EY+R()*(2*EY+3),0),a=q[2]*(.05+R()*.2);c.fillStyle=R()>.5?'rgba(255,214,178,.16)':'rgba(96,32,10,.12)';c.beginPath();c.ellipse(q[0],q[1],a,Math.max(.4,a*.4),0,0,TAU);c.fill()}
  const gel=(x,y,ax,ay,fill)=>{const q=P(x,y,0),a=Math.abs(P(x+ax,y,0)[0]-q[0]),b=Math.abs(P(x,y+ay,0)[1]-q[1]);c.fillStyle=fill;c.beginPath();c.ellipse(q[0],q[1],a,b,0,0,TAU);c.fill()};
  for(const y of[-HL-.7,HL+.7]){gel(0,y,3.2,1.3,'rgba(255,222,190,.13)');gel(0,y,1.6,.7,'rgba(255,232,208,.12)')}
  gel(0,-3.2,3,2,'rgba(255,222,190,.07)');gel(0,3.2,3,2,'rgba(255,222,190,.07)');
  poly([[-DW,-HL],[DW,-HL],[DW,HL],[-DW,HL]],'rgba(255,196,150,.08)');
  const LC='#fdf6ec',lx=(x1,x2,y,w)=>poly([[x1,y-w/2],[x2,y-w/2],[x2,y+w/2],[x1,y+w/2]],LC,.7),ly=(x,y1,y2,w)=>poly([[x-w/2,y1],[x+w/2,y1],[x+w/2,y2],[x-w/2,y2]],LC,.7);
  for(const y of[-HL,HL])lx(-DW,DW,y,.13);for(const y of[-SV,SV])lx(-HW,HW,y,.09);
  for(const x of[-DW,DW,-HW,HW])ly(x,-HL,HL,.09);ly(0,-SV,SV,.09);ly(0,-HL,-HL+.4,.09);ly(0,HL-.4,HL,.09);
  poly([[-6.5,.02],[6.5,.02],[6.7,1.15],[-6.3,1.15]],'rgba(60,18,4,.16)');
  // 뒤 울타리와 현수막
  g=c.createLinearGradient(0,ft[1],0,fb[1]);g.addColorStop(0,'#27604a');g.addColorStop(1,'#184030');
  poly([[-EX,-EY,0],[EX,-EY,0],[EX,-EY,FH],[-EX,-EY,FH]],g);
  poly([[-EX,-EY,FH],[EX,-EY,FH],[EX,-EY,FH+1],[-EX,-EY,FH+1]],'rgba(214,228,220,.2)');
  for(let x=-EX;x<=EX+.01;x+=3.1)seg([x,-EY,0],[x,-EY,FH+1],Math.max(1,kf*.08),'rgba(220,230,224,.6)');
  seg([-EX,-EY,FH],[EX,-EY,FH],Math.max(1,kf*.07),'rgba(220,230,224,.7)');seg([-EX,-EY,FH+1],[EX,-EY,FH+1],Math.max(1,kf*.06),'rgba(220,230,224,.6)');
  poly([[-EX,-EY,0],[EX,-EY,0],[EX,-EY,.14],[-EX,-EY,.14]],'rgba(0,0,0,.2)');
  const a=P(-3.7,-EY,2.5),b=P(3.7,-EY,.7),bh=b[1]-a[1];rr(c,a[0],a[1],b[0]-a[0],bh,bh*.12);c.fillStyle='#fff';c.fill();
  c.fillStyle='#1f4d3b';c.textAlign='center';c.textBaseline='middle';{let fs=bh*.74;c.font=`${fs}px ${DH}`;const tw=c.measureText(BANNER).width,mw=(b[0]-a[0])*.9;if(tw>mw){fs*=Math.max(.5,mw/tw);c.font=`${fs}px ${DH}`}c.fillText(BANNER,(a[0]+b[0])/2,a[1]+bh*.55,mw)}
  c.fillStyle='rgba(255,255,255,.92)';c.font=`${bh*.44}px ${DH}`;const ty=P(0,-EY,1.6)[1];
  c.fillText('월촌 테니스장',P(-6.5,-EY,0)[0],ty,kf*4.6);c.fillText('SINCE 1993',P(6.5,-EY,0)[0],ty,kf*4.6);
  // 옆 울타리
  for(const sx of[-1,1]){const x=sx*EX;poly([[x,-EY,0],[x,yn,0],[x,yn,FH],[x,-EY,FH]],'#1b4636');
    poly([[x,-EY,FH],[x,yn,FH],[x,yn,FH+1],[x,-EY,FH+1]],'rgba(214,228,220,.16)');
    for(let y=-EY;y<yn;y+=3.1)seg([x,y,0],[x,y,FH+1],Math.max(1,P(x,y,0)[2]*.08),'rgba(220,230,224,.5)');
    seg([x,-EY,FH],[x,yn,FH],1.5,'rgba(220,230,224,.6)')}
  // 관중석: 코트 양옆 울타리 앞에 두 단짜리 나무 의자
  for(const st of STAND){const s=st.s,y0=st.y0,y1=st.y1,X=[6.75,7.6,8.5],Z=[.45,.9],W='#e7cfa2',W2='#d3b684',G='#1c4535',G2='#245a45';
    poly([[s*X[2],y0,0],[s*X[2],y1,0],[s*X[2],y1,1.55],[s*X[2],y0,1.55]],'#173c2e');seg([s*X[2],y0,1.55],[s*X[2],y1,1.55],Math.max(1.5,P(s*X[2],y1,0)[2]*.07),'#f4efe6'); // 등받이 벽
    poly([[s*X[1],y0,Z[0]],[s*X[1],y1,Z[0]],[s*X[1],y1,Z[1]],[s*X[1],y0,Z[1]]],G2);poly([[s*X[1],y0,Z[1]],[s*X[1],y1,Z[1]],[s*X[2],y1,Z[1]],[s*X[2],y0,Z[1]]],W2); // 윗단
    poly([[s*X[0],y0,0],[s*X[0],y1,0],[s*X[0],y1,Z[0]],[s*X[0],y0,Z[0]]],G);poly([[s*X[0],y0,Z[0]],[s*X[0],y1,Z[0]],[s*X[1],y1,Z[0]],[s*X[1],y0,Z[0]]],W); // 아랫단
    poly([[s*X[0],y1,0],[s*X[0],y1,Z[0]],[s*X[1],y1,Z[0]],[s*X[1],y1,Z[1]],[s*X[2],y1,Z[1]],[s*X[2],y1,0]],'#143326'); // 가까운 쪽 옆면
    for(let y=y0+1.5;y<y1-.2;y+=1.5){const lw=Math.max(.6,P(s*X[0],y,0)[2]*.03);seg([s*X[0],y,Z[0]],[s*X[1],y,Z[0]],lw,'rgba(120,84,40,.45)');seg([s*X[1],y,Z[1]],[s*X[2],y,Z[1]],lw,'rgba(120,84,40,.45)')}}
  // 심판대, 구경하는 회원들
  {const x=-7.45,p1=P(x-.5,0,0),p2=P(x+.5,0,0),k=p1[2],s1=P(x-.33,0,1.75),s2=P(x+.33,0,1.75),w=Math.max(1.5,k*.09),G='#1c4535',pc=P(x,0,3.4);
    const L=(p,q,ww,col)=>{c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.lineWidth=ww;c.strokeStyle=col;c.lineCap='round';c.stroke()};
    c.fillStyle='rgba(60,18,4,.2)';c.beginPath();c.ellipse(p1[0]+k*.7,p1[1]+k*.12,k*.9,k*.25,0,0,TAU);c.fill();
    L(P(x,0,1.75),pc,w*.7,'#d9d2c6');c.beginPath();c.arc(pc[0],pc[1],k*1.05,Math.PI,TAU);c.closePath();c.fillStyle='#fdf6ec';c.fill();
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(pc[0],pc[1]);c.arc(pc[0],pc[1],k*1.05,Math.PI*(1+(i*2+.5)/6),Math.PI*(1+(i*2+1.5)/6));c.closePath();c.fillStyle='#2c7a5b';c.fill()}
    L(p1,s1,w,G);L(p2,s2,w,G);for(const z of[.5,1,1.4]){const f=z/1.75;L([lerp(p1[0],s1[0],f),lerp(p1[1],s1[1],f)],[lerp(p2[0],s2[0],f),lerp(p2[1],s2[1],f)],w*.7,G)}
    c.fillStyle=G;c.fillRect(s1[0],s1[1]-k*.85,s2[0]-s1[0],k*.75);c.fillStyle='#f4efe6';c.fillRect(s1[0]-k*.07,s1[1]-k*.1,s2[0]-s1[0]+k*.14,k*.15)}
  if(V.crowd)[0,1,7].forEach((k,i)=>{const sp=SPOT[k],q=P(sp[0],sp[1],sp[2]),u=q[2]*CS*SS; // 연습 때는 꾸밈용 회원 셋이 앉아 있다
    drawChar(c,q[0],q[1]+u*.44,u,mkLook('회원'+i,i+3),{back:false,hd:-1,face:i===1?'happy':'idle',gaze:-.8,noR:true,sit:true})});
  return cv;
}
function paintNet(V){
  const P=V.cam.P,a=P(-6.4,0,0),b=P(6.4,0,0),k=a[2],pad=5,x=Math.floor(a[0]-pad),y=Math.floor(P(-6.4,0,1.14)[1]-pad),w=Math.ceil(b[0]-a[0]+pad*2),h=Math.ceil(a[1]-y+pad);
  const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*DPR));cv.height=Math.max(1,Math.round(h*DPR));
  const c=cv.getContext('2d');c.scale(DPR,DPR);c.translate(-x,-y);
  const top=xx=>.914+.156*(xx/6.4)**2,N=28,line=()=>{c.beginPath();for(let i=0;i<=N;i++){const xx=-6.4+12.8*i/N,q=P(xx,0,top(xx));c[i?'lineTo':'moveTo'](q[0],q[1])}};
  line();c.lineTo(b[0],b[1]);c.lineTo(a[0],a[1]);c.closePath();c.fillStyle='rgba(16,20,24,.3)';c.fill();c.save();c.clip();
  const st=Math.max(.16,3.2/k);c.beginPath();for(let xx=-6.4;xx<6.4;xx+=st){const q=P(xx,0,0),t=P(xx,0,1.12);c.moveTo(q[0],q[1]);c.lineTo(t[0],t[1])}
  for(let z=st;z<1.1;z+=st){const l=P(-6.4,0,z),r=P(6.4,0,z);c.moveTo(l[0],l[1]);c.lineTo(r[0],r[1])}c.strokeStyle='rgba(8,10,12,.42)';c.lineWidth=Math.max(.6,k*.012);c.stroke();c.restore();
  line();c.strokeStyle='#fff';c.lineWidth=Math.max(2,k*.11);c.lineJoin='round';c.stroke();
  const m=P(0,0,0),mt=P(0,0,.914);c.beginPath();c.moveTo(m[0],m[1]);c.lineTo(mt[0],mt[1]);c.lineWidth=Math.max(1.5,k*.06);c.stroke();
  for(const xx of[-6.4,6.4]){const q=P(xx,0,0),t=P(xx,0,1.1);c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(t[0],t[1]);c.strokeStyle='#1c3329';c.lineWidth=Math.max(2.5,k*.13);c.lineCap='round';c.stroke()}
  return{cv,x,y,w,h};
}

/* 공과 효과 */
function drawBall(c,x,y,r,sp){
  const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,'#f9ff95');g.addColorStop(.7,LIME);g.addColorStop(1,'#b3c714');
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=g;c.fill();c.lineWidth=Math.max(.8,r*.14);c.strokeStyle='rgba(60,70,0,.78)';c.stroke();
  if(r>3.2){c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();c.translate(x,y);c.rotate(sp);c.beginPath();c.arc(-r*1.15,0,r*.95,-.9,.9);c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=r*.2;c.stroke();c.restore()}
}
const ballR=k=>Math.max(2.6,k*.165);
function otext(c,s,x,y,size,fill,al,mw){c.font=`${size}px ${DH}`;c.textAlign=al||'center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=size*.2;c.strokeStyle=INK;c.strokeText(s,x,y,mw);c.fillStyle=fill||'#fff';c.fillText(s,x,y,mw)}
function pillText(c,s,x,y,size,bg,fg,al){c.font=`${size}px ${DH}`;const w=c.measureText(s).width+size*1.1,h=size*1.65,x0=al==='left'?x:x-w/2;
  rr(c,x0,y-h/2,w,h,h/2);c.fillStyle=bg;c.fill();c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x0+w/2,y+size*.06);return w}

// 이름 풍선
function balloon(c,s,x,y,fs,vw,bg){bg=bg||'#fff';
  c.font=`${fs}px ${DH}`;const w=c.measureText(s).width+fs*.9,h=fs*1.5,bx=clamp(x,w/2+3,vw-w/2-3),lw=Math.max(1,fs*.11);
  rr(c,bx-w/2,y-h,w,h,h*.45);c.fillStyle=bg;c.fill();c.lineWidth=lw;c.strokeStyle=INK;c.stroke();
  c.beginPath();c.moveTo(x-fs*.3,y-lw*.6);c.lineTo(x,y+fs*.42);c.lineTo(x+fs*.3,y-lw*.6);c.closePath();c.fillStyle=bg;c.fill();
  c.beginPath();c.moveTo(x-fs*.3,y);c.lineTo(x,y+fs*.42);c.lineTo(x+fs*.3,y);c.stroke();
  c.fillStyle=INK;c.textAlign='center';c.textBaseline='middle';c.fillText(s,bx,y-h/2+fs*.06);
}
const STAND=[{s:1,y0:-12.6,y1:-.5},{s:-1,y0:-12.6,y1:-3.6}]; // 관중석: 오른쪽은 네트 옆부터, 왼쪽은 심판대 뒤부터 끝줄 뒤까지
// 앉는 자리 [x, y, 의자 높이]. 네트 가까운 아랫단부터 차례로 채운다
const SPOT=[[7.17,-1.9,.45],[7.17,-4.8,.45],[-7.17,-5,.45],[7.17,-7.7,.45],[-7.17,-7.9,.45],[7.17,-10.6,.45],[-7.17,-10.8,.45], // 아랫단 일곱 자리를 먼저 채우고
  [8.05,-3.35,.9],[-8.05,-6.45,.9],[8.05,-6.25,.9],[-8.05,-9.35,.9],[8.05,-9.15,.9],[-8.05,-12.1,.9],[8.05,-11.9,.9]],SS=.68; // 넘치면 윗단. SS: 관중 크기
function scene(c,V,t){
  const P=V.P,sh=M.shot,st=M.st,items=[];
  let hold=-1,toss=0,B=null;
  if(st==='serve')hold=M.srv;else if(sh&&sh.sv&&M.due){hold=sh.by;toss=clamp(1-(sh.t-td())/WIND,0,1)}else if(sh&&M.ball)B=M.ball;
  // 떨어질 자리
  if(st==='fly'&&B&&B.b===0&&!sh.net){const q=P(sh.l[0],sh.l[1],0),a=Math.abs(P(sh.l[0]+.6,sh.l[1],0)[0]-q[0]),b=Math.abs(P(sh.l[0],sh.l[1]+.6,0)[1]-q[1]),mine=sh.by!==V.i;
    c.save();c.setLineDash([5,4]);c.lineWidth=mine?2.2:1.5;c.strokeStyle=`rgba(255,255,255,${mine?.95:.45})`;c.beginPath();c.ellipse(q[0],q[1],a,b,0,0,TAU);c.stroke();c.restore()}
  // 스틱·단추 조작: 스윙 중에는 공을 보낼 곳, 그 전에는 누를 때를 알려 주는 원
  {const p=M.p[V.i];
    if(p.pad&&st==='fly'&&sh&&sh.by!==V.i&&!sh.net&&!sh.flt){const s=sgn(V.i);
      if(p.sk){const k=p.sk,ty=-s*(k==='드롭'?3:k==='로브'?10.6:10),w=k==='드롭'?3.2:k==='로브'?3.3:k==='강타'?3.55:3.45,x=clamp(p.ax,-1,1)*w,q=P(x,ty,0),a=Math.abs(P(x+.95,ty,0)[0]-q[0]),b=Math.abs(P(x,ty+.95,0)[1]-q[1]);
        c.save();c.lineCap='round';for(const[lw,col]of[[6,'rgba(43,22,17,.45)'],[3,['#ff7a5c','#fff',LIME][p.skq]||'#fff']]){c.lineWidth=lw;c.strokeStyle=col;c.beginPath();c.ellipse(q[0],q[1],a,b,0,0,TAU);c.stroke();
          c.beginPath();c.moveTo(q[0]-a*.5,q[1]);c.lineTo(q[0]+a*.5,q[1]);c.moveTo(q[0],q[1]-b*.5);c.lineTo(q[0],q[1]+b*.5);c.stroke()}c.restore()}
      else items.push({y:V.F*p.y+.05,f(){const e=hitEta(V.i);if(!e||e.t>1.1||M.paused)return; // 흰 원이 노란 원에 겹칠 때 누른다(서브와 같다)
        const q=P(e.B.x,e.B.y,e.B.z),r0=clamp(q[2]*.5,13,30),rw=r0*(1+Math.max(0,e.t-.18)*2.4),now=e.t>=.07&&e.t<=.3;
        c.lineWidth=5;c.strokeStyle='rgba(43,22,17,.4)';c.beginPath();c.arc(q[0],q[1],r0,0,TAU);c.stroke();c.lineWidth=3;c.strokeStyle=LIME;c.stroke();
        c.lineWidth=now?7:4.5;c.strokeStyle='rgba(43,22,17,.4)';c.beginPath();c.arc(q[0],q[1],rw,0,TAU);c.stroke();c.lineWidth=now?4.5:2.6;c.strokeStyle='#fff';c.stroke()}})}}
  // 그림자
  for(const p of M.p){const q=P(p.x,p.y,0),u=q[2]*CS;c.fillStyle='rgba(55,16,4,.3)';c.beginPath();c.ellipse(q[0]+u*.1,q[1]+u*.03,u*.46,u*.15,0,0,TAU);c.fill()}
  let bp=null;
  if(B){const g=P(B.x,B.y,0),r=ballR(g[2]);bp=P(B.x,B.y,B.z);c.fillStyle=`rgba(45,12,2,${clamp(.42-B.z*.045,.16,.42)})`;c.beginPath();c.ellipse(g[0]+r*.2,g[1]+r*.1,r*1.15,r*.5,0,0,TAU);c.fill()}
  for(const i of[0,1])items.push({y:V.F*M.p[i].y,f(){
    const p=M.p[i],q=P(p.x,p.y,0),u=q[2]*CS,S=poseOf(V,i,q,u,t);if(bp)S.gaze=clamp((bp[0]-q[0])/(u*4),-1,1);
    const tk='tr'+V.i,tr=p[tk]||(p[tk]=[]),swing=p.sw>-.16&&p.sw<.3&&!M.paused;
    while(tr.length&&(t-tr[0][2]>.16||!swing))tr.shift();
    if(tr.length>1){c.lineCap='round';c.lineJoin='round';for(let j=1;j<tr.length;j++){const a=j/tr.length;c.strokeStyle=`rgba(255,255,255,${a*.5})`;c.lineWidth=u*(.08+.2*a);c.beginPath();c.moveTo(tr[j-1][0],tr[j-1][1]);c.lineTo(tr[j][0],tr[j][1]);c.stroke()}}
    const hand=drawChar(c,q[0],q[1],u,M.looks[i],S);if(swing)tr.push([hand[2],hand[3],t]);
    if(hold!==i)return;
    const r=ballR(q[2]),rk='rel'+V.i;let bx=hand[0],by=hand[1]-u*.14;
    if(toss>.3){const o=P(sh.o[0],sh.o[1],sh.o[2]),z=(toss-.3)/.7,a=p[rk]||[bx,by];bx=lerp(a[0],o[0],z);by=lerp(a[1],o[1],z)-Math.sin(Math.PI*z)*u*.42}else p[rk]=[bx,by]; // 토스: 손을 떠나 타점 위로 올랐다 내려온다
    drawBall(c,bx,by,r,t*3);
    if(st==='serve'&&!M.walk&&p.loc&&p.ai==null&&V.i===i){const r0=clamp(q[2]*.62,15,36),rw=r0*ringR()/1.1;
      c.lineWidth=5;c.strokeStyle='rgba(43,22,17,.45)';c.beginPath();c.arc(bx,by,r0,0,TAU);c.stroke();c.lineWidth=3.2;c.strokeStyle=LIME;c.stroke();
      c.lineWidth=4.5;c.strokeStyle='rgba(43,22,17,.4)';c.beginPath();c.arc(bx,by,rw,0,TAU);c.stroke();c.lineWidth=2.6;c.strokeStyle='#fff';c.stroke()}
  }});
  if(!V.crowd&&M.audL&&M.audL.length){ // 관전 온 사람들: 코트 옆에 캐릭터로 서고, 머리 위 풍선에 이름
    const n=Math.min(M.audL.length,SPOT.length),more=M.audL.length-n,cheer=st==='point'||st==='end';
    for(let i=0;i<n;i++){const a=M.audL[i],sp=SPOT[i];items.push({y:sp[1]+(sp[2]>.5?-.01:0),f(){ // 의자에 앉아 있다가 점수가 나면 들썩인다
      const q=P(V.F*sp[0],V.F*sp[1],sp[2]),u=q[2]*CS*SS,j=cheer?Math.abs(Math.sin(t*9+i*1.7))*.1:0;
      drawChar(c,q[0],q[1]+u*.44,u,a.L||(a.L=mkLook(a.n,a.lk)),{back:false,hd:-1,face:cheer?'happy':'idle',gaze:sp[0]>0?-.8:.8,noR:true,sit:true,j});
      const fn=clamp(u*.4,10,13),by=q[1]-u*(1.42+j);balloon(c,a.n+(i===n-1&&more>0?` 외 ${more}명`:''),q[0],by,fn,V.vw);
      if(a.txt&&t-a.sat<4.6){const z=t-a.sat,fs=clamp(u*.56,14,19)*(z<.14?.55+.45*z/.14:1); // 한마디: 이름 위에 노란 말풍선으로 떴다가 사라진다
        c.globalAlpha=z>4.1?Math.max(0,1-(z-4.1)/.5):1;balloon(c,a.bal||a.txt,q[0],by-fn*1.5-fs*.5,fs,V.vw,LIME);c.globalAlpha=1}}})}}
  items.push({y:0,f(){c.drawImage(V.net.cv,V.net.x,V.net.y,V.net.w,V.net.h)}});
  if(B)items.push({y:V.F*B.y,f(){
    const r=ballR(bp[2]),tr=M.rt;
    const fire=M.shot&&M.shot.q===3&&!M.shot.net;
    for(let j=0;j<tr.length;j++){const q=P(tr[j][0],tr[j][1],tr[j][2]),a=(j+1)/(tr.length+1);
      if(fire){c.fillStyle=`rgba(255,${Math.round(120+110*a)},40,${a*.6})`;c.beginPath();c.arc(q[0],q[1],r*(.7+1.1*a),0,TAU);c.fill()}
      else{c.fillStyle=`rgba(236,250,90,${a*.34})`;c.beginPath();c.arc(q[0],q[1],r*(.35+.6*a),0,TAU);c.fill()}}
    if(fire){c.fillStyle='rgba(255,240,150,.55)';c.beginPath();c.arc(bp[0],bp[1],r*1.6,0,TAU);c.fill()}
    drawBall(c,bp[0],bp[1],r,t*10)}});
  items.sort((a,b)=>a.y-b.y);for(const it of items)it.f();
  // 흙먼지, 타구 섬광
  for(const f of M.fx){const a=t-f.at;
    if(f.k==='b'&&a<.55){const z=a/.55;for(let j=0;j<7;j++){const an=j*.9+f.x,q=P(f.x+Math.cos(an)*z*.75*f.s,f.y+Math.sin(an)*z*.4*f.s,(.08+z*.3*(1+j%3*.5))*f.s);
      c.fillStyle=`rgba(246,214,184,${.6*(1-z)})`;c.beginPath();c.arc(q[0],q[1],q[2]*(.09+.2*z)*f.s,0,TAU);c.fill()}}
    else if(f.k==='h'&&a<.16){const z=a/.16,q=P(f.x,f.y,f.z),r=q[2]*(.22+.6*z)*(1+f.pw*.8);c.lineWidth=Math.max(1,3*(1-z));c.strokeStyle=`rgba(255,255,255,${1-z})`;c.beginPath();c.arc(q[0],q[1],r,0,TAU);c.stroke();
      if(f.q>=2){const col=f.q===3?'255,150,40':'223,240,42',n=f.q===3?12:8,r1=r*(f.q===3?1.5:1.15),r2=r1+q[2]*(.25+.5*z)*(f.q===3?1.5:1);c.strokeStyle=`rgba(${col},${1-z})`;c.lineWidth=Math.max(1.5,q[2]*.07*(1-z));c.lineCap='round';c.beginPath();for(let k=0;k<n;k++){const an=k/n*TAU+.3;c.moveTo(q[0]+Math.cos(an)*r1,q[1]+Math.sin(an)*r1);c.lineTo(q[0]+Math.cos(an)*r2,q[1]+Math.sin(an)*r2)}c.stroke()}
      if(f.pw>.55)for(let j=0;j<6;j++){const an=j*TAU/6+.3;c.beginPath();c.moveTo(q[0]+Math.cos(an)*r*1.15,q[1]+Math.sin(an)*r*1.15);c.lineTo(q[0]+Math.cos(an)*r*1.7,q[1]+Math.sin(an)*r*1.7);c.stroke()}}
    else if(f.k==='n'&&a<.3){const z=a/.3,q=V.cam.P(V.F*f.x,0,f.z);c.fillStyle=`rgba(255,255,255,${.7*(1-z)})`;c.beginPath();c.arc(q[0],q[1],q[2]*(.15+.35*z),0,TAU);c.fill()}}
}
// 집중 단추: 화면 오른쪽 아래. 스트로크를 칠수록 테두리가 차고, 가득 차면 눌러서 다음 공을 불꽃 샷으로 친다
const fireBtn=V=>({x:V.vw-44,y:V.vh-(VIEWS.length>1?58:112),r:31});
function fireDraw(c,V,t){
  const p=M.p[V.i];if(!p.loc||p.ai!=null||p.pad||M.mode==='watch'||M.st==='pre'||M.st==='end')return;
  const b=fireBtn(V),g=clamp(p.fg||0,0,1),full=g>=1,pul=full&&!p.arm?(.5+.5*Math.sin(t*7))*4:0;
  c.beginPath();c.arc(b.x,b.y,b.r+pul,0,TAU);c.fillStyle=p.arm?'#ff8a2a':full?LIME:'rgba(43,22,17,.78)';c.fill();
  c.lineWidth=5;c.lineCap='butt';c.strokeStyle=full||p.arm?'rgba(43,22,17,.25)':'rgba(255,255,255,.22)';c.beginPath();c.arc(b.x,b.y,b.r-6,0,TAU);c.stroke();
  if(!full&&!p.arm&&g>0){c.strokeStyle=LIME;c.beginPath();c.arc(b.x,b.y,b.r-6,-Math.PI/2,-Math.PI/2+TAU*g);c.stroke()}
  c.font=`${p.arm?16:17}px ${DH}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=full||p.arm?INK:'#fff';c.fillText(p.arm?'준비!':'집중',b.x,b.y+1);
  if(full&&!p.arm)pillText(c,'눌러서 불꽃 샷',b.x-46,b.y-b.r-16,13,'rgba(43,22,17,.88)','#fff');
}
function hudDraw(c,V,t){
  fireDraw(c,V,t);
  const vw=V.vw,vh=V.vh,me=V.i,op=1-me,N=M.net,tb=M.len==='tb',st=M.st,duel=M.mode==='duel',watch=M.mode==='watch';
  // 점수판
  const rh=30,bw=34,W=Math.min(vw-100,tb?200:238),x=8,y=8,pt=i=>tb?M.pts[i]:(['0','15','30','40'][M.pts[i]]||'40');
  if(duel){ // 한 줄 점수판: 내 이름, 게임 수, 점수, 상대 이름
    c.font=`17px ${DH}`;const a=M.names[me],b=M.names[op],g=tb?'':`${M.gms[me]}-${M.gms[op]}`,mid=`${pt(me)} : ${pt(op)}`,
      wa=c.measureText(a).width,wb=c.measureText(b).width,wg=g?c.measureText(g).width+14:0,wm=c.measureText(mid).width+16,w=wa+wb+wg+wm+(g?52:44),x0=Math.max(6,(vw-w)/2);
    rr(c,x0,6,w,30,15);c.fillStyle='rgba(43,22,17,.88)';c.fill();let px=x0+20;
    c.textBaseline='middle';c.textAlign='left';c.fillStyle='#fff';c.fillText(a,px,22);px+=wa+8;
    if(g){rr(c,px,10,wg,22,6);c.fillStyle='rgba(255,255,255,.18)';c.fill();c.fillStyle='#fff';c.textAlign='center';c.fillText(g,px+wg/2,22);px+=wg+6}
    rr(c,px,9,wm,24,7);c.fillStyle=LIME;c.fill();c.fillStyle=INK;c.textAlign='center';c.fillText(mid,px+wm/2,22);px+=wm+8;
    c.fillStyle='#fff';c.textAlign='left';c.fillText(b,px,22);
    if(st!=='pre'&&st!=='end')drawBall(c,M.srv===me?x0+10:x0+w-10,21,4.5,0)}
  else{rr(c,x,y,W,rh*2+6,11);c.fillStyle='rgba(43,22,17,.88)';c.fill()}
  if(!duel)[op,me].forEach((i,r)=>{const yy=y+3+r*rh,cy=yy+rh/2;
    if(M.srv===i&&st!=='pre'&&st!=='end')drawBall(c,x+14,cy,5.5,0);
    c.font=`18px ${DH}`;c.textBaseline='middle';c.textAlign='left';c.fillStyle=i===me&&!duel&&!watch?LIME:'#fff';
    c.fillText(M.names[i],x+26,cy+1,W-30-(tb?bw+6:bw*2+10));
    let bx=x+W-bw-4;const box=(s,hi)=>{rr(c,bx,yy+3,bw,rh-6,6);c.fillStyle=hi?LIME:'rgba(255,255,255,.16)';c.fill();c.fillStyle=hi?INK:'#fff';c.textAlign='center';c.font=`20px ${DH}`;c.fillText(s,bx+bw/2,cy+1.5);bx-=bw+4};
    box(pt(i),true);if(!tb)box(M.gms[i],false)});
  if(!duel&&M.aud&&M.aud.length>SPOT.length)pillText(c,`관전 ${M.aud.length}명`,x,y+rh*2+12+14*.83,14,'rgba(43,22,17,.82)','#fff','left');
  if(0){ // (예전: 점수판 아래 이름표)
    const a=M.aud,fs=14,lim=Math.min(vw-16,360)-fs*1.1;c.font=`${fs}px ${DH}`;let s='',k=0;
    while(k<a.length){const nx=(s?s+', ':'')+a[k],rest=a.length-k-1;if(k&&c.measureText(`관전 ${nx}${rest?` 외 ${rest}명`:''}`).width>lim)break;s=nx;k++}
    if(k<a.length)s+=` 외 ${a.length-k}명`;
    pillText(c,`관전 ${s}`,x,y+rh*2+12+fs*.83,fs,'rgba(43,22,17,.82)','#fff','left')}
  const big=clamp(vw*.15,36,76),cx=vw/2,cy=vh*.36,sm=clamp(vw*.046,15,21);
  if(M.msg){const a=clamp((t-M.msg.at)/.2,0,1),s=.72+.28*ez(a)+.14*Math.sin(a*Math.PI),won=M.lastW===me&&st!=='fmsg';
    c.save();c.translate(cx,cy);c.scale(s,s);otext(c,M.msg.a,0,0,big,st==='fmsg'?'#fff':won||duel||watch?LIME:'#fff');
    pillText(c,M.msg.b,0,big*.95,big*.42,'rgba(43,22,17,.88)','#fff');c.restore()}
  else if(st==='pre'&&N){const left=M.t0-mclk();
    pillText(c,left<=3.3?`${M.names[op]} 님과 경기`:'상대와 연결하는 중',cx,cy,sm*1.2,'rgba(43,22,17,.88)','#fff');
    if(M.stake)pillText(c,M.stake,cx,cy-sm*2.5,sm*.95,LIME,INK);
    if(left<=3.3)otext(c,String(Math.max(1,Math.ceil(left))),cx,cy+big*1.3,big*1.7,LIME)}
  else if(st==='pre'&&watch)pillText(c,'경기를 불러오는 중',cx,cy,sm*1.2,'rgba(43,22,17,.88)','#fff');
  else if(st==='fly'&&M.rally>5)pillText(c,`랠리 ${M.rally}`,vw-10-((c.font=`${sm}px ${DH}`,c.measureText(`랠리 ${M.rally}`).width)+sm*1.1)/2,duel?56:68,sm,'rgba(43,22,17,.8)','#fff');
  if(M.kind&&t>=M.kt&&t-M.kt<.75&&M.shot){const i=M.shot.by,p=M.p[i],q=V.P(p.x,p.y,0),u=q[2]*CS,z=(t-M.kt)/.75;
    c.globalAlpha=1-z*z;pillText(c,M.kind,clamp(q[0],50,vw-50),Math.max(60,q[1]-u*(2.55+z*.4)),clamp(u*.36,13,22),i===me?LIME:'#fff',INK);c.globalAlpha=1}
  // 서브 안내
  if(st==='serve'&&!M.msg){const p=M.p[M.srv],mine=M.srv===me&&p.loc&&p.ai==null;
    if(mine&&!M.walk)pillText(c,p.pad?(M.second?'세컨드 서브 · 원이 겹칠 때 단추':'원이 겹칠 때 구질 단추를 누르세요'):M.second?'세컨드 서브 · 원이 겹칠 때 보낼 쪽을 누르세요':'원이 겹칠 때, 보낼 쪽을 누르세요',cx,p.pad?vh*.47:vh-sm*1.5,sm,'rgba(43,22,17,.88)','#fff');
    else if((M.srv!==me||watch)&&!duel)pillText(c,`${M.names[M.srv]} 서브`,cx,watch||M.p[V.i].pad?vh*.47:vh-sm*1.5,sm,'rgba(43,22,17,.8)','#fff')} // 아래에 조작판이나 채팅창이 있으면 가운데에 쓴다
  if(N&&N.lag&&st!=='pre'&&M.over==null)pillText(c,'상대 응답을 기다리는 중',cx,vh*.2,sm,'rgba(43,22,17,.88)','#fff');
  if(N&&N.best){c.font="12px 'Noto Sans KR',sans-serif";c.textAlign='right';c.textBaseline='alphabetic';c.fillStyle='rgba(255,255,255,.75)';c.fillText(`지연 ${N.best.rtt<1?(Math.round(N.best.rtt*500)/1000).toFixed(2):'1+'}초`,vw-8,vh-6)}
}
const PADBOT=+new URLSearchParams(location.search).get('pb')||104;
function rsize(){
  DPR=Math.min(devicePixelRatio||1,2);RW=rc.clientWidth||vpW();RH=rc.clientHeight||vpH();rc.width=Math.round(RW*DPR);rc.height=Math.round(RH*DPR); // 캔버스가 화면에 놓인 크기 그대로 그린다(다르면 그림이 늘어나고 누른 자리가 어긋난다)
  const h=Math.floor(RH/2);
  VIEWS=M.mode==='duel'?[mkView(0,0,RH-h,RW,h,false,{top:38,bot:6,wx:6.2,nearY:HL+3.1}),mkView(1,0,0,RW,h,true,{top:38,bot:6,wx:6.2,nearY:HL+3.1})]:[mkView(M.me,0,0,RW,RH,false,{top:58,bot:M.p[M.me].pad?PADBOT:M.mode==='watch'?150:14,wx:6.4,crowd:!(M.mode==='net'||M.mode==='watch')})]; // 단추 조작일 때는 아래에 조작판 자리를 남긴다
  for(const f of M.fx)f.m=false;
}
function draw(){
  const c=rx,t=perf(),B=M.ball;
  // 공 자취와 바닥 자국
  if(M.rtS!==M.shot){M.rtS=M.shot;M.rt=[]}
  if(M.shot&&B&&!M.due&&M.st==='fly'&&!M.paused){M.rt.push([B.x,B.y,B.z]);if(M.rt.length>7)M.rt.shift()}else if(M.rt&&M.rt.length&&!M.paused)M.rt.shift();
  let shake=0;
  for(const f of M.fx){
    if(f.k==='b'&&!f.m){f.m=true;for(const V of VIEWS){const q=V.P(f.x,f.y,0),k=q[2]*f.s,g=V.bc;g.fillStyle='rgba(118,44,14,.2)';g.beginPath();g.ellipse(q[0],q[1]+k*.03,k*.24,k*.1,0,0,TAU);g.fill();g.fillStyle='rgba(255,230,206,.55)';g.beginPath();g.ellipse(q[0],q[1],k*.19,k*.075,0,0,TAU);g.fill()}}
    if(f.k==='h'&&(f.pw>.6||f.q===3)&&t-f.at<.16)shake=Math.max(shake,(1-(t-f.at)/.16)*(f.q===3?8:4*f.pw))}
  c.setTransform(DPR,0,0,DPR,0,0);
  for(const V of VIEWS){
    c.save();if(V.rot){c.translate(V.x0+V.vw,V.y0+V.vh);c.rotate(Math.PI)}else c.translate(V.x0,V.y0);
    c.beginPath();c.rect(0,0,V.vw,V.vh);c.clip();
    c.save();if(shake)c.translate(rnd(-shake,shake),rnd(-shake,shake));
    c.drawImage(V.bg,0,0,V.vw,V.vh);scene(c,V,t);c.restore();
    hudDraw(c,V,t);c.restore();
  }
  if(VIEWS.length>1){c.fillStyle=INK;c.fillRect(0,VIEWS[1].vh-2,RW,4)}
}
/* 대기실 머리 그림: 같은 코트를 낮은 눈높이에서 본다 */
function drawHero(cv,W,H,name,lk){
  DPR=Math.min(devicePixelRatio||1,2);cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  const c=cv.getContext('2d'),V=mkView(0,0,0,W,H,false,{pitch:.33,R:22,ty:2,top:H*.34,nearY:HL-.5,wx:4.6,zoom:clamp(W/H/2.4,1,1.35)}),P=V.P;c.setTransform(DPR,0,0,DPR,0,0);c.drawImage(V.bg,0,0,W,H);
  const sOf=(K,o)=>Object.assign({K,tw:K.tw,c:K.c,j:K.j,lx:K.lx,fs:K.fs,str:K.str},o);
  const who=[[mkLook('상대',5),-1.4,-9.6,sOf(act(PZ.ready,-1,-1),{back:false,hd:-1,face:'focus',gaze:.5})],null,[mkLook(name||'나',lk),1.5,9.4,sOf(act(PZ.follow,1,1),{back:true,hd:1,lean:.2})]];
  const b=P(.2,2.6,1.5),g=P(.2,2.6,0);
  for(const w of who){if(!w){c.drawImage(V.net.cv,V.net.x,V.net.y,V.net.w,V.net.h);continue}
    const q=P(w[1],w[2],0),u=q[2]*CS;c.fillStyle='rgba(55,16,4,.3)';c.beginPath();c.ellipse(q[0]+u*.1,q[1]+u*.03,u*.46,u*.15,0,0,TAU);c.fill();drawChar(c,q[0],q[1],u,w[0],w[3])}
  c.fillStyle='rgba(45,12,2,.3)';c.beginPath();c.ellipse(g[0],g[1],ballR(g[2])*1.1,ballR(g[2])*.5,0,0,TAU);c.fill();drawBall(c,b[0],b[1],ballR(b[2]),.6);
}

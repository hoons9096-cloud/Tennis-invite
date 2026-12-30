/* 캐릭터: 이름에서 생김새를 정한다. 머리가 크고 몸이 작은 2등신에 가까운 비율 */
const SKIN=['#ffd9b8','#f8c7a0','#e6ad80'],HAIRC=['#3b2a25','#5a3d2b','#8b8f98','#ececec','#b5713d','#262b3d'],
  SHIRT=['#ffffff','#7cc4ee','#ffd84a','#2f4fa8','#2fa36b','#ff8fb1','#8a63d2','#33333d','#19b5a5'],SHORT=['#27304a','#ffffff','#30303a','#1f4d3b'],ACC=['#dff02a','#ff5d5d','#39b6ff','#ffffff','#ff9f1c'],OL='#3b1d10';
function hashS(s){let h=2166136261;for(const ch of String(s)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
function mkLook(name,seed){
  let h=hashS(name+'|'+(seed|0))||1;const nx=n=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h%n};
  for(let i=0;i<3;i++)nx(2);
  const L={skin:SKIN[nx(3)],hair:HAIRC[nx(6)],cut:nx(4),hat:nx(4),shirt:SHIRT[nx(SHIRT.length)],shorts:SHORT[nx(4)],acc:ACC[nx(5)],ch:[...String(name||'')][0]||''};
  L.cap=nx(2)?'#ffffff':L.acc;L.tuft=nx(3)===0;L.skirt=(L.cut===1||L.cut===2)&&nx(2)===0;return L;
}
// 두 마디 관절(팔, 다리). pick(x,y)가 큰 쪽으로 굽는다
function ik2(ax,ay,bx,by,l1,l2,pick){
  let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1e-6;const m=l1+l2-.002;if(d>m){dx*=m/d;dy*=m/d;d=m}
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a)),mx=ax+dx/d*a,my=ay+dy/d*a,px=-dy/d*h,py=dx/d*h,s=pick(mx+px,my+py)>=pick(mx-px,my-py)?1:-1;
  return[mx+px*s,my+py*s,ax+dx,ay+dy];
}
function limb(c,pts,w,col,ol){c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.lineWidth=w+ol*2;c.strokeStyle=OL;c.stroke();c.lineWidth=w;c.strokeStyle=col;c.stroke()}

function drawHead(c,L,S,ol){
  const hy=-(1.34+(S.bob||0)),HX=.48,HY=.45,sk=L.skin,hc=L.hair,back=S.back,cut=L.cut,hat=L.hat,hatC=hat===3?L.acc:L.cap,D='#3a2015';
  const fl=col=>{c.fillStyle=col;c.fill()},ln=(w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke()},oln=()=>ln(ol,OL),head=()=>{c.beginPath();c.ellipse(0,hy,HX,HY,0,0,TAU)};
  if(!back&&cut===1){c.beginPath();c.ellipse(.37,hy-.36,.15,.23,.75,0,TAU);fl(hc);oln()}
  if(!back&&cut===2){c.beginPath();c.ellipse(0,hy+.1,.57,.47,0,0,TAU);fl(hc);oln()}
  for(const a of[-1,1]){c.beginPath();c.ellipse(a*.47,hy+.08,.075,.095,0,0,TAU);fl(sk);oln()}
  head();fl(back?hc:sk);c.save();head();c.clip();
  if(back){
    if(cut!==2){c.beginPath();c.ellipse(0,hy+.46,.3,.17,0,0,TAU);fl(sk)}
    if(hat===1){c.fillStyle=hatC;c.fillRect(-.6,hy-.6,1.2,.7);c.beginPath();c.ellipse(0,hy+.1,.15,.1,0,0,TAU);fl(hc);c.beginPath();c.moveTo(-.15,hy+.1);c.lineTo(.15,hy+.1);ln(.03,dk(hatC==='#ffffff'?'#cccccc':hatC,.8))}
    if(hat>1){c.fillStyle=hatC;c.fillRect(-.6,hy-.24,1.2,.13)}
  }else{
    c.beginPath();c.moveTo(-.6,hy-.6);c.lineTo(.6,hy-.6);
    if(cut===0){c.lineTo(.6,hy-.02);c.lineTo(.44,hy-.2);c.lineTo(.31,hy-.05);c.lineTo(.15,hy-.24);c.lineTo(0,hy-.08);c.lineTo(-.16,hy-.24);c.lineTo(-.31,hy-.05);c.lineTo(-.44,hy-.2);c.lineTo(-.6,hy-.02)}
    else if(cut===1){c.lineTo(.6,hy+.02);c.quadraticCurveTo(.42,hy-.22,.1,hy-.2);c.quadraticCurveTo(-.3,hy-.16,-.6,hy+.1)}
    else if(cut===2){c.lineTo(.6,hy+.36);c.lineTo(.4,hy+.36);c.lineTo(.4,hy-.08);c.quadraticCurveTo(0,hy-.15,-.4,hy-.08);c.lineTo(-.4,hy+.36);c.lineTo(-.6,hy+.36)}
    else{c.lineTo(.6,hy);c.quadraticCurveTo(.5,hy-.22,.2,hy-.26);c.quadraticCurveTo(-.2,hy-.28,-.36,hy-.06);c.quadraticCurveTo(-.5,hy-.1,-.6,hy+.02)}
    c.closePath();fl(hc);
    if(hat===1){c.fillStyle=hatC;c.fillRect(-.6,hy-.6,1.2,.42)}
    if(hat>1){c.fillStyle=hatC;c.fillRect(-.6,hy-.33,1.2,.14)}
  }
  c.beginPath();c.arc(-.1,hy-.04,.33,Math.PI*1.18,Math.PI*1.52);ln(.055,'rgba(255,255,255,.3)');                                   // 윤기
  c.beginPath();c.rect(-1,hy-1,2,2);c.ellipse(-.07,hy-.07,HX*.985,HY*.985,0,0,TAU);c.fillStyle='rgba(70,25,0,.09)';c.fill('evenodd'); // 음영
  c.restore();head();oln();
  if(L.tuft&&hat!==1){c.beginPath();c.moveTo(-.04,hy-.43);c.quadraticCurveTo(-.14,hy-.68,.11,hy-.63);c.quadraticCurveTo(0,hy-.57,.06,hy-.43);c.closePath();fl(hc);oln()}
  if(back){
    if(cut===1){const sw=Math.sin(S.rp||0)*.12*(S.ra||0)-(S.lean||0)*.14;c.beginPath();c.moveTo(-.1,hy-.02);c.quadraticCurveTo(-.26+sw,hy+.34,sw*1.7,hy+.6);c.quadraticCurveTo(.26+sw,hy+.34,.1,hy-.02);c.closePath();fl(hc);oln();
      c.beginPath();c.arc(0,hy-.02,.085,0,TAU);fl(L.acc);oln()}
    if(cut===2){c.beginPath();c.moveTo(-.5,hy+.02);c.quadraticCurveTo(-.56,hy+.52,0,hy+.5);c.quadraticCurveTo(.56,hy+.52,.5,hy+.02);c.quadraticCurveTo(0,hy+.24,-.5,hy+.02);fl(hc);oln()}
    if(hat===1){c.beginPath();c.arc(0,hy-.42,.045,0,TAU);fl(dk(hatC==='#ffffff'?'#cccccc':hatC,.85))}
    if(hat===3){c.beginPath();c.moveTo(.36,hy-.16);c.lineTo(.6,hy-.02);c.lineTo(.5,hy-.24);c.closePath();fl(hatC);oln()}
    return}
  // 얼굴: 큰 눈, 볼터치, 작은 입
  const g=(S.gaze||0)*.03,f=S.face,ex=.19,ey=hy+.07;c.lineCap='round';
  for(const a of[-1,1]){c.beginPath();c.ellipse(a*.31,hy+.21,.085,.048,0,0,TAU);fl('rgba(255,120,130,.42)')}
  if(f==='happy'){for(const a of[-1,1]){c.beginPath();c.arc(a*ex,ey+.05,.085,Math.PI*1.12,Math.PI*1.88);ln(.05,D)}
    c.beginPath();c.ellipse(0,hy+.22,.1,.1,0,0,Math.PI);c.closePath();fl('#a5372f');ln(.03,D);c.beginPath();c.ellipse(0,hy+.29,.055,.03,0,0,TAU);fl('#ff8f8f')}
  else if(f==='sad'){for(const a of[-1,1]){c.beginPath();c.arc(a*ex,ey-.02,.075,Math.PI*.15,Math.PI*.85);ln(.05,D);c.beginPath();c.moveTo(a*.1,ey-.17);c.lineTo(a*.27,ey-.11);ln(.04,D)}
    c.beginPath();c.arc(0,hy+.35,.07,Math.PI*1.2,Math.PI*1.8);ln(.04,D)}
  else{for(const a of[-1,1]){if(S.blink){c.beginPath();c.moveTo(a*ex+g-.075,ey+.03);c.lineTo(a*ex+g+.075,ey+.03);ln(.05,D);continue} // 눈 깜빡임
      c.beginPath();c.ellipse(a*ex+g,ey,.078,.112,0,0,TAU);fl(D);
      c.beginPath();c.arc(a*ex+g-.026,ey-.042,.034,0,TAU);fl('#fff');c.beginPath();c.arc(a*ex+g+.03,ey+.05,.017,0,TAU);fl('#fff')}
    if(f==='focus'){for(const a of[-1,1]){c.beginPath();c.moveTo(a*.09,ey-.13);c.lineTo(a*.27,ey-.2);ln(.045,D)}c.beginPath();c.arc(0,hy+.24,.055,Math.PI*.2,Math.PI*.8);ln(.04,D)}
    else{for(const a of[-1,1]){c.beginPath();c.arc(a*ex,ey-.1,.11,Math.PI*1.3,Math.PI*1.7);ln(.035,D)}c.beginPath();c.arc(0,hy+.23,.065,Math.PI*.12,Math.PI*.88);ln(.04,D)}}
  if(hat===1||hat===2){c.beginPath();c.ellipse(0,hy-.19,.52,.125,0,0,TAU);fl(dk(hatC==='#ffffff'?'#e6e6e6':hatC,.86));oln()}
}
// 몸 단위(u)로 그린다. 발이 원점, 위쪽이 -y.
// S: {back,hd,K:{h,a,g},tw,c,j,lx,fs,str,rp,ra,mvx,lean,bob,face,gaze,bust,noR}. 반환: 반대 손의 화면 좌표
function drawChar(c,X,Y,u,L,S){
  const ol=Math.max(.045,1.25/u),sk=L.skin,hd=S.hd||1,K=S.K||{h:[hd*.3,.42],a:hd>0?-80:260,g:[-hd*.3,.42]},tw=S.tw||0,cr=S.c||0,lx=S.lx||0,jy=(S.j||0)*u;
  c.save();c.translate(X,Y-jy);c.scale(u,u);c.lineJoin=c.lineCap='round';
  const st=(w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke()},fl=col=>{c.fillStyle=col;c.fill()},oln=()=>st(ol,OL),hipY=-(.44-cr);
  if(S.sit)for(const a of[-1,1]){ // 앉은 다리: 허벅지는 앞으로 나와 짧게 보이고 정강이만 아래로 내려온다
    const hx=a*.12,kx=a*.15,ky=hipY+.07,fy=hipY+.27;limb(c,[hx,hipY,kx,ky,kx,fy-.04],.14,sk,ol);
    c.beginPath();c.ellipse(kx+a*.02,fy,.13,.08,0,0,TAU);fl('#fff');oln();c.beginPath();c.moveTo(kx+a*.02-.09,fy+.03);c.lineTo(kx+a*.02+.09,fy+.03);st(.035,L.acc)}
  else if(!S.bust)for(const a of[-1,1]){ // 다리: 무릎은 바깥으로 굽는다
    const ph=(S.rp||0)+(a>0?Math.PI:0),ra=S.ra||0,fx=a*(.13+(S.fs||0))+(S.mvx||0)*.17*Math.sin(ph)*ra+(Math.sign(lx)===a?lx*.95:lx*.25),fy=Math.max(0,Math.cos(ph))*.15*ra,hx=a*.1+lx*.7;
    const k=ik2(hx,hipY,fx,-fy-.1,.19,.19,(x)=>a*(x-hx));
    limb(c,[hx,hipY,k[0],k[1],k[2],k[3]],.14,sk,ol);
    c.beginPath();c.moveTo(k[2],k[3]-.06);c.lineTo(k[2],k[3]-.01);st(.15,'#fff');
    c.beginPath();c.ellipse(k[2]+a*.025,-fy-.07,.14,.085,0,0,TAU);fl('#fff');oln();
    c.beginPath();c.moveTo(k[2]+a*.025-.1,-fy-.035);c.lineTo(k[2]+a*.025+.1,-fy-.035);st(.035,L.acc)}
  c.save();c.translate(lx,cr);c.transform(1,0,-(S.lean||0)*.12,1,0,0); // 윗몸: 옆으로 내딛고(lx) 무릎을 굽힌(cr) 만큼 옮긴다
  const sw=1-.2*Math.abs(tw),shx=a=>a*.25*sw+tw*.035,str=S.str||1;
  const solve=(a,h,s)=>{const sx=shx(a);return ik2(sx,-.83,h[0],-h[1],.24*s,.24*s,(x,y)=>a*(x-sx)+y*.6)};
  const arm=(a,k)=>{const sx=shx(a);limb(c,[sx,-.83,k[0],k[1],k[2],k[3]],.125,sk,ol);limb(c,[sx,-.83,lerp(sx,k[0],.72),lerp(-.83,k[1],.72)],.165,L.shirt,ol);
    c.beginPath();c.arc(k[2],k[3],.095,0,TAU);fl(sk);oln()};
  const kg=solve(-hd,K.g,1),kh=solve(hd,K.h,str);
  const under=!S.bust&&(S.back?(K.d||0)>.1:(K.d||0)<-.1); // 팔이 몸 건너편에 있으면 몸에 가려진다
  const rack=()=>{if(S.bust)return;if(!S.noR){ // 라켓과 라켓 쥔 팔
    c.save();c.translate(kh[2],kh[3]);c.rotate(-K.a*Math.PI/180);c.scale(K.rl||1,1);
    c.beginPath();c.moveTo(-.06,0);c.lineTo(.22,0);st(.095+ol,OL);st(.075,'#2f2f38');
    c.beginPath();c.moveTo(.2,0);c.lineTo(.32,-.085);c.moveTo(.2,0);c.lineTo(.32,.085);st(.045,L.acc);
    c.beginPath();c.ellipse(.54,0,.26,.205,0,0,TAU);fl('rgba(255,255,255,.3)');
    if(u>18){c.save();c.clip();c.beginPath();for(let i=-3;i<=3;i++){c.moveTo(.54+i*.07,-.22);c.lineTo(.54+i*.07,.22);c.moveTo(.26,i*.058);c.lineTo(.82,i*.058)}st(.013,'rgba(255,255,255,.85)');c.restore()}
    c.beginPath();c.ellipse(.54,0,.26,.205,0,0,TAU);st(.07+ol,OL);st(.05,L.acc);c.restore()}
    arm(hd,kh)};
  if(!S.bust)arm(-hd,kg);
  if(under)rack();
  c.save();c.translate(tw*.03,0);c.scale(sw,1);c.beginPath();c.moveTo(-.28,-.8);c.quadraticCurveTo(-.3,-.93,-.14,-.93);c.lineTo(.14,-.93);c.quadraticCurveTo(.3,-.93,.28,-.8);c.lineTo(.26,-.46);c.quadraticCurveTo(0,-.36,-.26,-.46);c.closePath();c.restore();fl(L.shirt);oln();
  if(!S.bust){c.save();c.translate(tw*.03,0);c.scale(sw,1);c.beginPath();
    if(L.skirt){c.moveTo(-.25,-.6);c.lineTo(.25,-.6);c.lineTo(.37,-.36);c.quadraticCurveTo(0,-.27,-.37,-.36)}else{c.moveTo(-.268,-.6);c.lineTo(.268,-.6);c.lineTo(.278,-.42);c.quadraticCurveTo(0,-.32,-.278,-.42)}
    c.closePath();c.restore();fl(L.shorts);oln()}
  if(S.back){if(L.ch&&u>14){c.save();c.translate(tw*.03,0);c.scale(sw/u,1/u);c.fillStyle=lum(L.shirt)>.6?'rgba(59,29,16,.85)':'rgba(255,255,255,.95)';c.font=`${.25*u}px ${DH}`;c.textAlign='center';c.textBaseline='middle';c.fillText(L.ch,0,-.74*u);c.restore()}}
  else{c.beginPath();c.moveTo(-.11*sw,-.925);c.lineTo(tw*.03,-.82);c.lineTo(.11*sw,-.925);st(.04,'#fff');c.beginPath();c.moveTo(-.265*sw+tw*.03,-.72);c.lineTo(.265*sw+tw*.03,-.72);st(.05,L.acc)}
  c.save();c.translate(tw*.04,0);drawHead(c,L,S,ol);c.restore();
  if(!under)rack();
  c.restore();c.restore();
  const ra=K.a*Math.PI/180,rl=.54*(K.rl||1);
  return[X+(lx+kg[2])*u,Y-jy+(cr+kg[3])*u,X+(lx+kh[2]+Math.cos(ra)*rl)*u,Y-jy+(cr+kh[3]-Math.sin(ra)*rl)*u];
}
function faceCv(name,lk,size){
  const cv=document.createElement('canvas'),d=Math.min(devicePixelRatio||1,2),c=cv.getContext('2d'),u=size/1.16;
  cv.width=cv.height=Math.round(size*d);cv.style.width=cv.style.height=size+'px';c.scale(d,d);
  c.beginPath();c.arc(size/2,size/2,size/2,0,TAU);c.fillStyle='#f6e3d6';c.fill();c.save();c.clip();
  drawChar(c,size/2,size*.56+1.34*u,u,mkLook(name,lk),{back:false,hd:-1,bust:true,face:'idle'});c.restore();return cv;
}

/* 자세와 스윙. 스트로크 쪽을 +x로 적고, 그릴 때 좌우를 맞춘다.
   h 라켓 손, a 라켓 각도(도), g 반대 손, tw 몸 비틀기, c 무릎 굽힘, fs 발 벌림 */
const PZ={ // d 라켓 팔의 앞뒤(+ 네트 쪽, - 등 뒤쪽), f 손이 앞으로 나간 정도, rl 라켓이 앞뒤로 누워 짧아 보이는 정도
  ready:{h:[.14,.64],a:32,g:[.3,.74],tw:0,c:.06,fs:.05,d:.5,f:.3},
  prep:{h:[.56,.92],a:62,g:[-.3,.84],tw:.7,c:.1,fs:.1,d:-.7,f:-.5},       // 몸을 돌리고 라켓을 뒤로 뺀다
  drop:{h:[.54,.56],a:-52,g:[-.32,.8],tw:.45,c:.15,fs:.12,d:-.8,f:-.6},    // 라켓 머리가 손보다 아래로 떨어진다
  ext:{h:[.5,1.0],a:80,g:[-.3,.74],tw:-.3,c:.02,fs:.1,d:1,f:.75,rl:.75,str:1.2}, // 공을 맞히고 네트 쪽으로 쭉 뻗는다
  follow:{h:[-.22,1.12],a:160,g:[-.28,.66],tw:-.75,c:0,fs:.08,d:.9,f:.8,rl:.92,str:1.2}, // 몸 앞을 지나 반대쪽 어깨 위로 감아 올린다
  slice:{h:[.12,.46],a:-28,g:[-.34,.9],tw:-.25,c:.12,fs:.1,d:.8,f:.8},     // 드롭: 위에서 아래로, 앞으로 깎는다
  lob:{h:[.1,1.4],a:102,g:[-.32,.7],tw:-.35,c:-.03,fs:.06,d:.7,f:.5},      // 로브: 면을 열고 높이 들어 올린다
  vprep:{h:[.4,.98],a:60,g:[-.28,.84],tw:.25,c:.12,fs:.12,d:.5,f:.4},      // 발리: 라켓을 세워 앞에 둔다
  vfol:{h:[.3,.86],a:44,g:[-.28,.8],tw:-.1,c:.1,fs:.12,d:.9,f:1},          // 발리: 앞으로 짧게 민다
  s0:{h:[.28,.58],a:-68,g:[-.37,.74],tw:.45,c:.04,fs:.04,d:.3},            // 서브 준비: 공 든 손을 몸 옆에 둔다
  s1:{h:[.4,.5],a:-98,g:[-.5,1.02],tw:.55,c:.1,fs:.04,d:-.2},              // 토스: 공 든 팔을 머리 옆으로 올린다
  s2:{h:[.42,1.08],a:84,g:[-.57,1.2],tw:.7,c:.17,fs:.04,d:-.5},            // 트로피 자세
  s3:{h:[.36,1.14],a:258,g:[-.44,.98],tw:.4,c:.1,fs:.04,d:-.6},            // 라켓을 등 뒤로 떨어뜨린다
  oext:{h:[-.3,1.05],a:520,g:[-.3,.74],tw:-.4,c:.06,fs:.08,d:1,f:.6,rl:.7,str:1.2}, // 머리 위에서 친 뒤 앞으로 넘긴다
  ofol:{h:[-.28,.52],a:600,g:[-.3,.7],tw:-.7,c:.08,fs:.1,d:1,f:.3},        // 몸 앞을 지나 반대쪽 아래로 내린다
  cheer:{h:[.42,1.45],a:84,g:[-.42,1.45],tw:0,c:0,fs:.04},
  sad:{h:[.3,.44],a:-86,g:[-.28,.44],tw:0,c:.04,fs:0}};
// bk: 뒤에서 보면 +1, 앞에서 보면 -1. 앞으로 뻗은 손은 뒤에서 볼 때 화면 위쪽(네트 쪽)으로, 앞에서 볼 때 아래쪽으로 간다
const act=(P,sd,bk=1,fw=.25)=>({h:[P.h[0]*sd,P.h[1]+bk*(P.f||0)*fw],a:sd>0?P.a:180-P.a,g:[P.g[0]*sd,P.g[1]],tw:P.tw*sd,c:P.c,fs:P.fs,j:P.j||0,lx:P.lx||0,str:P.str||1,d:P.d||0,rl:P.rl||1});
const pmix=(A,B,t)=>({h:[lerp(A.h[0],B.h[0],t),lerp(A.h[1],B.h[1],t)],a:lerp(A.a,B.a,t),g:[lerp(A.g[0],B.g[0],t),lerp(A.g[1],B.g[1],t)],tw:lerp(A.tw,B.tw,t),c:lerp(A.c,B.c,t),fs:lerp(A.fs,B.fs,t),j:lerp(A.j,B.j,t),lx:lerp(A.lx,B.lx,t),str:lerp(A.str,B.str,t),d:lerp(A.d,B.d,t),rl:lerp(A.rl,B.rl,t)});
const near=(a,ref)=>a-360*Math.round((a-ref)/360);
const grip2=P=>{const r=P.a*Math.PI/180;P.g=[P.h[0]+Math.cos(r)*.1,P.h[1]+Math.sin(r)*.1];return P}; // 양손 백핸드
// 라켓 머리가 공 맞는 자리에 가도록 팔을 뻗고, 모자라면 내딛거나 뛴다
function contactPose(V,q,u,hd,bx,by,bz,oh){
  const b=V.P(bx,by,bz),cx=(b[0]-q[0])/u,cy=(q[1]-b[1])/u,sd=oh?hd:Math.abs(cx)<.1?hd:Math.sign(cx),sx=hd*.25,sy=.83;
  const mv=oh||sd*cx>=.5?0:clamp(cx-sd*.5,-.32,.32); // 공이 몸 쪽으로 오면 비켜서서 몸 옆에서 맞힌다
  let dx=cx-mv-sx,dy=cy-sy,D=Math.hypot(dx,dy)||1;const lun=clamp(D-.52-.44,0,.36),lx=mv+dx/D*lun,j=dy>0?dy/D*lun:0,c=.04+(dy<0?-dy/D*lun*.7:0);
  dx=cx-lx-sx;dy=cy-j+c-sy;D=Math.hypot(dx,dy)||1;
  const hl=clamp(D-.54,.08,.6),ang=Math.atan2(dy,dx)*180/Math.PI,as=near(sd>0?ang:180-ang,oh?445:15),P={h:[sx+dx/D*hl,sy+dy/D*hl],a:sd>0?as:180-as,g:[-hd*.3,.78],tw:(oh?0:-.1)*sd,c,fs:.1,j,lx,str:clamp(hl/.46,1,1.3),d:.2,rl:1};
  return{sd,P:sd===hd||oh?P:grip2(P)};
}
function poseOf(V,i,q,u,t){
  const p=M.p[i],back=V.i===i,hd=back?1:-1,sw=p.sw,st=M.st,sh=M.shot,sp=M.sp,fw=.12+.3*Math.sin(V.cam&&V.cam.th||.6),ps=(P,sd)=>act(P,sd,hd,fw),RD=ps(PZ.ready,hd);
  const S={back,hd,rp:p.run*2.6,ra:clamp(Math.hypot(p.vx,p.vy)/3,0,1),mvx:clamp(V.F*p.vx/4,-1,1),lean:clamp(V.F*p.vx/7,-1,1),bob:0,face:'idle',gaze:0};
  const side=(P,sd)=>{const k=ps(P,sd);return sd===hd?k:grip2(k)};
  let K=RD;
  if(st==='point'||st==='end'){const el=t-(M.msg?M.msg.at:t);
    if(M.lastW===i){K=ps(PZ.cheer,hd);K.j=Math.abs(Math.sin(el*8.5))*.16;S.face='happy'}else{K=ps(PZ.sad,hd);S.face='sad';S.bob=-.03}}
  else if(sw<0&&p.oh){ // 서브: 준비 → 토스 → 트로피 → 라켓 떨어뜨리기 → 타구
    const z=clamp(1+sw/(WIND/sp),0,1),k=[ps(PZ.s0,hd),ps(PZ.s1,hd),ps(PZ.s2,hd),ps(PZ.s3,hd),contactPose(V,q,u,hd,p.x+p.hx,p.y+p.hy,p.hz,true).P],T=[0,.3,.58,.82,1];
    let n=0;while(n<3&&z>T[n+1])n++;K=pmix(k[n],k[n+1],ez((z-T[n])/(T[n+1]-T[n])));S.face='focus'}
  else if(sw>=0&&sw<.62){ // 친 뒤: 타구 → 네트 쪽으로 뻗기 → 몸 앞을 지나 감아 올리기 → 준비 자세
    const C=contactPose(V,q,u,hd,p.x+p.hx,p.y+p.hy,p.hz,p.oh),kd=p.kd,one=!p.oh&&(kd==='드롭'||kd==='로브'||kd==='발리'),d1=one?.13:.1,d2=one?d1:.29,
      F=p.oh?ps(PZ.ofol,hd):side(kd==='드롭'?PZ.slice:kd==='로브'?PZ.lob:kd==='발리'?PZ.vfol:PZ.follow,C.sd),E=one?F:p.oh?ps(PZ.oext,hd):side(PZ.ext,C.sd);
    if(sw<d1)K=pmix(C.P,E,ez(sw/d1));else if(sw<d2)K=pmix(E,F,ez((sw-d1)/(d2-d1)));else{F.a=near(F.a,RD.a);K=pmix(F,RD,ez((sw-d2)/(.62-d2)))}
    if(kd==='강타'||kd==='스매시')K.j+=Math.sin(clamp(sw/.3,0,1)*Math.PI)*.07;S.face='focus'}
  else if(st==='serve'&&M.srv===i){K=ps(PZ.s0,hd);S.face='focus'}
  else if(st==='fly'&&sh.by!==i&&!sh.net&&!M.due){ // 받기: 공이 오면 몸을 돌려 라켓을 빼고, 맞기 직전에 떨어뜨렸다가 휘두른다
    const e=Math.max(0,td()-sh.t),a=ez(clamp((e/sh.T-.25)/.3,0,1)),eta=hitEta(i),oh=!!eta&&eta.B.z>2.5,net=Math.abs(p.y)<6.2;
    const dx=V.F*(eta?eta.B.x-eta.px:sh.l[0]-p.x);if(Math.abs(dx)>.25||!p.as)p.as=dx>=0?1:-1;
    const sd=oh?hd:p.as;K=pmix(RD,oh?ps(PZ.s2,hd):side(net?PZ.vprep:PZ.prep,sd),a);
    if(eta){const r=eta.t/sp,C=contactPose(V,q,u,hd,p.x+eta.B.x-eta.px,p.y+eta.B.y-eta.py,eta.B.z,oh),DR=oh?ps(PZ.s3,hd):side(net?PZ.vprep:PZ.drop,C.sd);
      if(r<.1)K=pmix(DR,C.P,ez(1-r/.1));else if(r<.26)K=pmix(K,DR,ez(1-(r-.1)/.16))}
    const o=M.p[1-i].sw;if(o>=0&&o<.2)K.j+=Math.sin(o/.2*Math.PI)*.06; // 상대가 칠 때 스플릿 스텝
    S.bob=Math.abs(Math.sin(t*7+i*2))*.02;S.face='focus'}
  else S.bob=Math.sin(t*2.2+i)*.012;
  S.blink=(t*1000+i*1700)%3700<130;if(!S.bob&&S.ra<.1)S.bob=Math.sin(t*2.3+i*2)*.009; // 가만히 있을 때 숨쉬듯 살짝 움직인다
  return Object.assign(S,{K,tw:K.tw,c:K.c,j:K.j,lx:K.lx,fs:K.fs,str:K.str});
}


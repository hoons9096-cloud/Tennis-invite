# 카톡 등에 주소를 붙였을 때 뜨는 미리보기 그림(1200x630)과 사이트 아이콘(512x512)을 게임 그림 그대로 만든다
from playwright.sync_api import sync_playwright
import base64,sys
cup=sys.argv[1] if len(sys.argv)>1 else ''
JS="""async(cup)=>{
  await document.fonts.load("140px 'Do Hyeon'");await document.fonts.load("700 30px 'Noto Sans KR'");await document.fonts.ready;
  const W=1200,H=630,cv=document.createElement('canvas');DPR=1;cv.width=W;cv.height=H;const c=cv.getContext('2d');const base=cup==='__base__';if(base)cup='';BANNER=cup||'영남 오픈';
  const V=mkView(0,0,0,W,H,false,{pitch:.36,R:23,ty:1.2,top:H*.5,nearY:HL-.2,wx:5.6,zoom:1.12}),P=V.P;c.drawImage(V.bg,0,0,W,H);
  const sOf=(K,o)=>Object.assign({K,tw:K.tw,c:K.c,j:K.j,lx:K.lx,fs:K.fs,str:K.str},o);
  const who=[[mkLook('상대',5),-1.6,-8.6,sOf(act(PZ.ready,-1,-1),{back:false,hd:-1,face:'focus',gaze:.5})],null,[mkLook('김회장',0),2.2,8.2,sOf(act(PZ.follow,1,1),{back:true,hd:1,lean:.2})]];
  [0,1,7,2].forEach((k,i)=>{const sp=SPOT[k],q=P(sp[0],sp[1],sp[2]),u=q[2]*CS*SS;drawChar(c,q[0],q[1]+u*.44,u,mkLook('회원'+i,i+3),{back:false,hd:-1,face:'happy',gaze:sp[0]>0?-.8:.8,noR:true,sit:true})});
  const b=P(.6,3.4,1.7),g=P(.6,3.4,0);
  for(const w of who){if(!w){c.drawImage(V.net.cv,V.net.x,V.net.y,V.net.w,V.net.h);continue}
    const q=P(w[1],w[2],0),u=q[2]*CS;c.fillStyle='rgba(55,16,4,.3)';c.beginPath();c.ellipse(q[0]+u*.1,q[1]+u*.03,u*.46,u*.15,0,0,TAU);c.fill();drawChar(c,q[0],q[1],u,w[0],w[3])}
  c.fillStyle='rgba(45,12,2,.3)';c.beginPath();c.ellipse(g[0],g[1],ballR(g[2])*1.1,ballR(g[2])*.5,0,0,TAU);c.fill();drawBall(c,b[0],b[1],ballR(b[2]),.6);
  // 제목: 가운데 정사각형으로 잘려도 읽히게 가운데에 둔다
  const g2=c.createLinearGradient(0,0,0,300);g2.addColorStop(0,'rgba(20,8,4,.55)');g2.addColorStop(1,'rgba(20,8,4,0)');c.fillStyle=g2;c.fillRect(0,0,W,300);
  if(base)return [cv.toDataURL('image/png'),''];
  const ttl=cup||'영남 오픈';let fs=150;c.font=`${fs}px 'Do Hyeon'`;const tw=c.measureText(ttl).width;if(tw>600){fs*=600/tw;c.font=`${fs}px 'Do Hyeon'`}
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=fs*.17;c.strokeStyle='#2b1611';c.strokeText(ttl,W/2,118);c.fillStyle='#fff';c.fillText(ttl,W/2,118);
  const sub=cup?'영남 오픈 · 대회 진행 중':'온라인 테니스 대전';c.font="700 34px 'Noto Sans KR'";const sw=c.measureText(sub).width+56;
  c.fillStyle='#dff02a';c.beginPath();c.roundRect(W/2-sw/2,196,sw,58,18);c.fill();c.fillStyle='#2b1611';c.fillText(sub,W/2,227);
  const og=cv.toDataURL('image/png');
  // 아이콘: 흙 코트 위 얼굴과 공
  const S=512,ic=document.createElement('canvas');ic.width=ic.height=S;const k=ic.getContext('2d');
  k.fillStyle='#b9502c';k.fillRect(0,0,S,S);k.strokeStyle='rgba(255,255,255,.85)';k.lineWidth=14;k.beginPath();k.moveTo(-10,392);k.lineTo(S+10,392);k.moveTo(256,392);k.lineTo(256,S);k.stroke();
  k.fillStyle='rgba(120,40,14,.35)';k.fillRect(0,399,S,S);
  const f=faceCv('김회장',0,340);k.fillStyle='#dff02a';k.beginPath();k.arc(256,236,188,0,TAU);k.fill();k.drawImage(f,256-170,236-170,340,340);
  k.lineWidth=10;k.strokeStyle='#2b1611';k.beginPath();k.arc(256,236,188,0,TAU);k.stroke();
  k.fillStyle='rgba(45,12,2,.3)';k.beginPath();k.ellipse(420,470,52,14,0,0,TAU);k.fill();drawBall(k,410,404,58,.6);
  return [og,ic.toDataURL('image/png')]}"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1200,'height':700},device_scale_factor=1);pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto('http://localhost:8000/dist/index.html?off&name=T',wait_until='networkidle');pg.wait_for_timeout(1200)
    og,ic=pg.evaluate(JS,cup)
    out='../tools/youngnam-card/base.png' if cup=='__base__' else 'dist/youngnam-open.png' if not cup else 'test/og_cup.png'
    open(out,'wb').write(base64.b64decode(og.split(',')[1]))
    if not cup:open('dist/youngnam-icon.png','wb').write(base64.b64decode(ic.split(',')[1]))
    b.close()

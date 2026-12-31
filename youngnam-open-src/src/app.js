/* 화면과 흐름: 대기실, 짝짓기, 경기 화면, 결과와 랭킹 */
const ls={get(k,d){try{const v=localStorage.getItem('wolchon-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem('wolchon-'+k,JSON.stringify(v))}catch(e){}}};
const AUTO=QS.has('auto')?+QS.get('auto'):null;
const A={name:String(QS.get('name')||ls.get('name','')||(AUTO!=null?'자동'+Math.floor(10+Math.random()*90):'')).slice(0,8),sty:ls.get('sty','hit'),lk:ls.get('lk',0)|0,mute:ls.get('mute',false),loud:ls.get('loud',false),ctl:QS.has('pad')?'pad':ls.get('ctl','drag'),lv:ls.get('lv',0),spd:ls.get('spd','slow'),len:ls.get('len','g2'),
  st:'idle',vs:null,tab:'home',peers:[],rank:[],chat:[],seenChat:ls.get('chatSeen',0),inv:null,ans:null,prompt:null,handled:new Set(),skip:{},view:'lobby',opp:null,game:'',modal:null,cup:null,cupRank:[],rtab:'cup',adm:null,log:[],recOf:'',room:null,rules:false};
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const key=n=>'n'+[...new TextEncoder().encode(String(n).trim().replace(/\s+/g,' ').toLowerCase())].map(b=>b.toString(16).padStart(2,'0')).join('');
const rec=n=>A.rank.find(x=>x.k===key(n)),rateOf=n=>{const r=rec(n);return r&&+r.r||1000};
const online=()=>Net.up&&!!Net.id;
/* 점수: 상대 점수가 나보다 높을수록 이기면 많이 받고 져도 덜 잃는다. 낮은 상대는 그 반대. 이긴 쪽이 받은 만큼 진 쪽이 잃는다 */
const gain=(a,b,win,K=32)=>{const e=1/(1+10**((b-a)/300)),d=Math.round(K*((win?1:0)-e)),lo=Math.max(1,Math.round(K/8)),hi=K-lo;return win?clamp(d,lo,hi):clamp(d,-hi,-lo)};
const sg=n=>(n<0?'−':'+')+Math.abs(n);
/* 대회: 관리자가 정한 기간 동안 대회 점수로 순위를 매긴다. 기간 중 같은 상대와는 한 번만 */
const TITLE='영남 오픈';
const cupSt=()=>{const c=A.cup,t=Net.now();return!c?'none':t<c.start?'before':t<c.end?'on':'done'},cupOn=()=>cupSt()==='on';
const cbase=sc=>sc&&sc.m==='fix'?0:1000,cdel=(sc,a,b,win)=>sc&&sc.m==='fix'?(win?+sc.w:+sc.l):gain(a,b,win,sc&&+sc.k||32);
const crec=n=>A.cupRank.find(x=>x.k===key(n)),cupPts=n=>{const r=crec(n);return r&&r.p!=null?+r.p:cbase(A.cup&&A.cup.sc)};
const cupPlayed=n=>{if(!cupOn()||!n||!A.name)return false;const a=crec(A.name),b=crec(n);return!!(a&&a.vs&&a.vs[key(n)]||b&&b.vs&&b.vs[key(A.name)])};
const cupSorted=()=>A.cupRank.filter(r=>r&&r.n&&(r.w||0)+(r.l||0)>0).sort((a,b)=>(b.p||0)-(a.p||0)||(b.w||0)-(a.w||0)||(a.l||0)-(b.l||0)||(a.t||0)-(b.t||0));
const cupG=r=>(r.w||0)+(r.l||0),cupOk=r=>cupG(r)>=(A.cup&&A.cup.mn||0),cupChamp=()=>cupSorted().find(cupOk)||null; // 우승은 최소 경기 수를 채운 사람 가운데 1위
const stakeOf=(nm,r)=>cupOn()?[cdel(A.cup.sc,cupPts(A.name),cupPts(nm),true),cdel(A.cup.sc,cupPts(A.name),cupPts(nm),false)]:[gain(rateOf(A.name),r,true),gain(rateOf(A.name),r,false)];
const p2=n=>String(n).padStart(2,'0'),fmtD=t=>{const d=new Date(t);return`${d.getMonth()+1}월 ${d.getDate()}일 ${p2(d.getHours())}:${p2(d.getMinutes())}`};
const leftT=ms=>{const m=Math.max(0,Math.floor(ms/6e4)),d=Math.floor(m/1440),h=Math.floor(m%1440/60);return d?`${d}일 ${h}시간`:h?`${h}시간 ${m%60}분`:`${Math.max(1,m)}분`};
const scTxt=sc=>sc&&sc.m==='fix'?`승점제 · 이기면 ${sg(+sc.w)}점`+(+sc.l?`, 져도 ${sg(+sc.l)}점`:''):`실력 차 반영 · 한 경기 ${sc&&+sc.k||32}점`;

/* 소리: 타구는 잡음 한 토막과 낮은 울림을 섞어 만든다 */
let ac,nbuf;
function actx(){if(A.mute)return null;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running'){const r=ac.resume();r&&r.catch&&r.catch(()=>{})}return ac}catch(e){return null}}
/* 소리 깨우기. 아이폰은 손을 댄 순간에만 소리를 켜 주고, 다른 앱에 다녀오면 다시 재운다. 그래서 화면 어디든 손을 뗄 때마다 깨운다 */
function wake(){if(!A.mute)actx()}
for(const n of['touchend','pointerup','click','keydown'])addEventListener(n,wake,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
/* 소리 단추는 하나다. 처음에는 켜져 있되 폰의 무음 모드를 따르고, 단추로 직접 켠 소리는 무음 모드에서도 낸다(아이폰: 오디오 세션을 playback 으로).
   소리가 안 나면 단추를 껐다 켜면 된다 */
function audSes(){try{if(navigator.audioSession)navigator.audioSession.type=A.loud&&!A.mute?'playback':'auto'}catch(e){}}
const SPK=on=>`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3.5 9.2v5.6h3.9l5.1 4.2V5L7.4 9.2z" fill="currentColor"/><path d="${on?'M15.8 8.6a4.8 4.8 0 0 1 0 6.8M18.4 6a8.4 8.4 0 0 1 0 12':'M16 9.4l5.2 5.2m0-5.2L16 14.6'}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`;
function drawSnd(){for(const[id,tx]of[['snd',1],['snd2',0]]){const b=$(id);b.innerHTML=SPK(!A.mute)+(tx?`<span>${A.mute?'끔':'켬'}</span>`:'');b.classList.toggle('off',A.mute);b.setAttribute('aria-label',A.mute?'소리 꺼짐. 누르면 켭니다':'소리 켜짐. 누르면 끕니다');b.setAttribute('aria-pressed',!A.mute)}}
function soundToggle(){A.mute=!A.mute;ls.set('mute',A.mute);if(!A.mute){A.loud=true;ls.set('loud',true)}audSes();drawSnd();
  if(!A.mute){wake();snd(700);setTimeout(()=>snd(1050),120)}toast(A.mute?'소리를 껐습니다':'소리를 켰습니다',1200)}
function snd(f,d=.09,type='triangle',v=.25,f2){const a=actx();if(!a)return;try{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2||f*.5,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
function noise(d,freq,q,v,type){const a=actx();if(!a)return;try{
  if(!nbuf){nbuf=a.createBuffer(1,Math.floor(a.sampleRate*.6),a.sampleRate);const ch=nbuf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1}
  const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;s.buffer=nbuf;fl.type=type||'bandpass';fl.frequency.value=freq;fl.Q.value=q;
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl).connect(g).connect(a.destination);s.start(t,Math.random()*.4,d+.03)}catch(e){}}
function sfx(k,p,sh){ // sh: 그 소리를 낸 샷. 종류(kd)와 자세 품질(q)에 따라 소리가 달라진다
  if(A.mute)return;p=p||0;const kd=sh&&sh.kd||'',q=sh&&sh.q!=null?sh.q:1,
    click=(f,v,d)=>noise(d||.012,f,.7,v,'highpass'),body=(a,b,d,v,tp)=>snd(a,d,tp||'triangle',v,b);
  if(k==='hit'){
    if(q===3){click(3400,.2,.02);body(1250,520,.1,.4);snd(260,.09,'sine',.16,110);snd(420,.24,'sawtooth',.05,1500);noise(.2,2400,.9,.09)} // 불꽃 샷: 팡 하고 치솟는 소리
    else if(kd==='스매시'||kd==='강서브'){click(3600,.22,.018);body(1150,430,.1,.42);snd(200,.08,'sine',.18,90)} // 내리꽂는 소리
    else if(kd==='드롭'){noise(.06,1900,1.2,.15);body(760,560,.05,.2,'sine')}        // 스윽 깎는 소리
    else if(kd==='로브'){click(2400,.05);body(560,330,.12,.32,'sine')}                 // 통 하고 띄우는 소리
    else if(kd==='발리'){click(3000,.14,.008);body(1250,900,.04,.34)}                  // 짧게 탁
    else if(q===0){noise(.05,520,.8,.2,'lowpass');body(430,300,.07,.3,'sine')}         // 밀려서 둔한 소리
    else if(q===2||kd==='강타'){click(3300,.2,.014);body(1080+260*p,500,.09,.4);snd(1900+500*p,.11,'sine',.08,1600);snd(220,.06,'sine',.14,120)} // 제대로 맞은 팡
    else{click(2600+1000*p,.13+.1*p);body(880+300*p,470+60*p,.085,.34+.14*p);snd(1800+500*p,.11,'sine',.07+.04*p,1500+400*p);snd(240,.04,'sine',.08,150)} // 보통: 퐁
  }
  else if(k==='bounce'){const soft=kd==='드롭'||kd==='로브'; // 빠른 공일수록 크고 또렷하게, 드롭·로브는 부드럽게
    noise(.03,1100+700*p,.9,soft?.1:.14+.16*p);snd(soft?380:440+220*p,soft?.07:.06,'sine',soft?.16:.2+.14*p,soft?220:260)}
  else if(k==='net'){noise(.12,620,.8,.3);snd(300,.07,'sine',.1,170)}
  else if(k==='arm'){snd(660,.09,'sine',.16,990);snd(990,.16,'sine',.1,1320)}
  else if(k==='good')[660,880,1320].forEach((f,i)=>setTimeout(()=>snd(f,.16,'triangle',.2),i*90));
  else if(k==='bad')snd(300,.24,'triangle',.18,170);
  else if(k==='clap')for(let i=0;i<16;i++)setTimeout(()=>noise(.035,1500+Math.random()*1500,2.2,.1+Math.random()*.08),Math.random()*900);
}
let toastT;
function toast(s,ms=2800){const t=$('toast');t.textContent=s;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms)}
function modal(id){A.modal=id;for(const m of['namebox','ask','opt','pause','res','adm','rec','room'])$(m).hidden=m!==id;$('veil').hidden=!id}
// 화면이 확대된 채 남아 있으면 원래 배율로 되돌린다. 확대된 채 경기에 들어가면 코트가 크게 잘려 보인다
const VPM=document.querySelector('meta[name=viewport]'),VPC=VPM?VPM.content:'';
function unzoom(){const vv=window.visualViewport;if(!VPM||!vv||!(vv.scale>1.01))return;VPM.content=VPC+',minimum-scale=1';setTimeout(()=>{VPM.content=VPC},300)}
for(const n of['gesturestart','gesturechange'])document.addEventListener(n,e=>e.preventDefault(),{passive:false}); // 아이폰: 두 손가락 확대
function view(v){unzoom();A.view=v;$('lobby').hidden=$('hero').hidden=v!=='lobby';$('rally').hidden=$('bar').hidden=v!=='court';$('pad').hidden=!(v==='court'&&M&&M.p[M.me]&&M.p[M.me].pad);$('cheer').hidden=!(v==='court'&&A.game==='watch')}

/* 같은 이름은 한 사람으로 본다. 화면(탭·기기)을 여러 개 열면 줄이 그만큼 올라오므로 이름마다 하나만 고른다:
   경기 중 > 방 > 관전 > 대기실 > 자리 비움 순, 같으면 최근에 손댄 화면, 그래도 같으면 나중에 연 화면 */
const PRI={play:4,seek:3,watch:2,idle:1,away:0},pri=p=>PRI[p.s.st]||0,newer=(p,o)=>pri(p)-pri(o)||(+p.s.a||0)-(+o.s.a||0)||(p.id>o.id?1:-1);
function canon(){const m=new Map();for(const p of A.peers){if(!p.s||!p.s.nm)continue;const k=key(p.s.nm),o=m.get(k);if(!o||newer(p,o)>0)m.set(k,p)}return m}
const myK=()=>A.name?key(A.name):'',isMe=p=>!!A.name&&!!p&&!!p.s&&!!p.s.nm&&key(p.s.nm)===myK(); // 내 이름으로 열린 화면(이 화면 포함)
function people(){const m=canon(),k=myK(),me=A.peers.find(p=>p.id===Net.id&&p.s&&p.s.nm);if(k){if(me)m.set(k,me);else m.delete(k)}return[...m.values()]}
const watchN=mid=>new Set(A.peers.filter(q=>q.s&&q.s.st==='watch'&&q.s.wm===mid&&q.s.nm).map(q=>key(q.s.nm))).size;
/* 손을 안 댄 지 오래된 화면은 '자리 비움'으로 돌린다. 켜 둔 채 잊은 화면이 대기실에 사람처럼 남지 않게 */
const IDLE_MS=(+QS.get('idle')||300)*1000;let actAt=Date.now(),actSent=0;
function touched(){const t=Date.now(),was=A.dorm;actAt=t;A.dorm=false;
  if(was||t-actSent>60000){actSent=t;A.a=Net.now();if(was)pushLobby();else Net.lobbySet({a:A.a})}}
addEventListener('pointerdown',touched,true);addEventListener('keydown',touched,true);
setInterval(()=>{const q=Date.now()-actAt;
  if(A.st==='idle'&&!A.dorm&&q>IDLE_MS){A.dorm=true;pushLobby();if(A.view==='lobby')drawWho()}
  else if(A.st==='seek'&&A.game==='warm'&&q>IDLE_MS*2){toLobby();toast('오래 기다려서 방을 닫았습니다')}},Math.min(5000,IDLE_MS/2));

/* 대기실 */
function pushLobby(){
  Net.lobbySet({nm:A.name||null,r:rateOf(A.name),sy:A.sty,lk:A.lk,st:A.st==='idle'&&(A.dorm||document.hidden)?'away':A.st,a:A.a||null,vs:A.vs,ans:A.ans,sc:A.st==='play'?A.sc||null:null,
    rm:A.st==='seek'&&A.room?{t:A.room.t||null,q:A.room.q?1:null}:null,mid:A.st==='play'?A.mid||null:null,op:A.st==='play'&&A.opp?A.opp.id:null,wm:A.st==='watch'?A.wj||null:null,
    inv:A.inv?{to:A.inv.to,mid:A.inv.mid,c:A.inv.c,rs:A.inv.rs,cu:A.inv.cu||null}:null,say:A.st==='watch'&&A.say?{t:A.say.t,n:A.say.n}:null});
}
function drawMe(){
  const r=rec(A.name);$('myname').textContent=A.name||'이름 없음';
  $('myrate').textContent=fmt(rateOf(A.name));$('mywl').textContent=r?`${r.w||0}승 ${r.l||0}패 · 전적`:'전적 보기';
  $('face').replaceChildren(faceCv(A.name||'나',A.lk,64));
  drawSnd();
  $('sty').replaceChildren(...Object.keys(STY).map(k=>{const b=el('button','',STY[k].n);b.append(el('small','',STY[k].d));
    b.setAttribute('aria-pressed',A.sty===k);b.onclick=()=>{A.sty=k;ls.set('sty',k);drawMe();pushLobby()};return b}));
}
function drawConn(){
  const n=people().length;
  $('conn').textContent=online()?`지금 ${Math.max(1,n)}명 접속`:Net.why==='denied'?'서버 규칙이 접속을 막고 있습니다':Net.why==='room'?'이 화면에서는 온라인 대전을 쓸 수 없습니다':
    Net.why==='load'||!Net.kind?'오프라인 · 연습과 한 폰 대결만 됩니다':'접속하는 중';
  $('enter').disabled=!online();
}
const ST={seek:'방에서 기다리는 중',idle:'대기실',away:'자리 비움',watch:'관전 중'};
function drawWho(){
  drawConn();const me=Net.id,ord=p=>p.id===me?0:p.s.st==='seek'?1:p.s.st==='play'?3:2;
  const l=people().sort((a,b)=>ord(a)-ord(b)||String(a.s.nm).localeCompare(String(b.s.nm)));
  $('cnt').textContent=l.length||'';
  if(!online())return $('who').replaceChildren(el('li','empty',Net.kind&&!Net.why?'접속자 명단을 불러오는 중입니다.':Net.why==='denied'?'Firebase 규칙에 youngnam-open 읽기·쓰기 허용이 없어 온라인 대전이 막혀 있습니다. 연습과 한 폰 대결은 됩니다.':'온라인에 연결되지 않아 접속자 명단을 볼 수 없습니다.'));
  $('who').replaceChildren(...l.map(p=>{
    const li=el('li',p.s.st==='seek'?'seek':''),d=el('div'),mine=p.id===me;
    const nw=p.s.st==='play'&&p.s.mid?watchN(p.s.mid):0,wp=p.s.st==='watch'&&p.s.wm?A.peers.find(q=>q.s&&q.s.st==='play'&&q.s.mid===p.s.wm):null;
    d.append(el('b','',String(p.s.nm).slice(0,8)+(mine?' (나)':'')),el('small','',`${fmt(+p.s.r||1000)}점 · `+(p.s.st==='play'?`${String(p.s.vs||'').slice(0,8)} 님과 경기 중`+(p.s.sc?` · ${String(p.s.sc).slice(0,5)}`:'')+(nw?` · 관전 ${nw}명`:''):wp?`${String(wp.s.nm).slice(0,8)} 대 ${String(wp.s.vs||'').slice(0,8)} 관전 중`:ST[p.s.st]||'대기실')));
    li.append(faceCv(String(p.s.nm).slice(0,8),p.s.lk|0,40),d);li.onclick=e=>{if(!e.target.closest('button'))openRec(String(p.s.nm).slice(0,8))};
    if(!mine&&A.name&&p.s.st!=='play'&&!cupPlayed(p.s.nm)){const sk=stakeOf(p.s.nm,+p.s.r||1000);d.lastChild.textContent+=` · 이기면 ${sg(sk[0])}`}
    if(!mine&&p.s.st!=='play'&&cupPlayed(p.s.nm))li.append(el('span','done','대회 경기\n끝'));
    else if(!mine&&p.s.st!=='play'&&p.s.st!=='away'){const out=A.inv&&A.inv.to===p.id,b=el('button',out?'off':'',out?'취소':p.s.st==='seek'?'들어가기':'신청');
      b.onclick=()=>{if(out){if(Date.now()-(A.invT||0)<600)return;A.inv=null;pushLobby();drawWho()}else invite(p,1)};li.append(b)}
    else if(!mine&&p.s.st==='play'&&p.s.mid&&p.s.op){const b=el('button','off','관전');b.onclick=()=>startWatch(p);li.append(b)}
    return li}));
  if(l.length<2)$('who').append(el('li','empty','지금은 혼자입니다. 이 주소를 단톡방에 올려서 불러 보세요.'));
}
function drawRank(){
  const st=cupSt(),cupV=st!=='none'&&A.rtab==='cup',mk=key(A.name);$('rsel').hidden=st==='none';
  document.querySelectorAll('#rsel button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===(cupV?'cup':'all')));
  const l=cupV?cupSorted().slice(0,50):A.rank.filter(r=>r&&r.n).sort((a,b)=>(b.r||0)-(a.r||0)||(b.w||0)-(a.w||0)).slice(0,50);
  const champ=cupV&&st==='done'?cupChamp():null;
  $('rank').replaceChildren(...l.map((r,i)=>{const win=!!champ&&r.k===champ.k,li=el('li',win?'champ':r.k===mk?'mine':''),d=el('div'),b=el('b','',String(r.n).slice(0,8));
    li.onclick=()=>openRec(r.n);if(win)b.append(el('i','','우승'));const sm=el('small','',`${r.w||0}승 ${r.l||0}패`);
    if(cupV&&!cupOk(r)){sm.append(' · ',el('em','',st==='done'?'경기 수 부족':`우승 자격까지 ${A.cup.mn-cupG(r)}경기`))}d.append(b,sm);li.append(el('span','',i+1),faceCv(String(r.n).slice(0,8),r.lk|0,36),d,el('span','',fmt(cupV?r.p||0:r.r||1000)));return li}));
  if(!l.length)$('rank').append(el('li','empty',cupV?(st==='before'?`${fmtD(A.cup.start)}에 시작합니다.`:st==='on'?'아직 대회 경기가 없습니다. 첫 경기의 주인공이 되어 보세요.':'대회 경기 없이 끝났습니다.'):online()?'아직 기록이 없습니다. 첫 경기의 주인공이 되어 보세요.':'온라인에 연결되면 랭킹이 보입니다.'));
}
const BOX={home:'home',who:'whobox',chat:'chat',rank:'rankbox',more:'more'};
function tab(t){A.tab=t;for(const k in BOX)$(BOX[k]).hidden=t!==k;$('sheet').scrollTop=0;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));
  if(t==='chat'){drawChat(true);$('msgs').scrollTop=1e6}}
/* 대기실 채팅 */
const hhmm=at=>{const d=new Date(+at||Date.now());return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function drawChat(seen){
  const box=$('msgs'),stick=box.scrollHeight-box.scrollTop-box.clientHeight<40,l=A.chat;
  if(A.tab==='chat'&&A.view==='lobby'||seen){const last=l.length?l[l.length-1].at||0:0;if(last>A.seenChat){A.seenChat=last;ls.set('chatSeen',last)}}
  const n=l.filter(m=>(m.at||0)>A.seenChat&&m.n!==A.name).length;$('unread').textContent=n>9?'9+':n?n:'';
  box.replaceChildren(...l.map(m=>{const li=el('li',m.n===A.name?'mine':''),d=el('div'),h=el('div');
    h.append(el('b','',String(m.n||'').slice(0,8)),el('small','',hhmm(m.at)));d.append(h,el('p','',String(m.t).slice(0,80)));li.append(faceCv(String(m.n||'').slice(0,8),m.lk|0,32),d);return li}));
  if(!l.length)box.append(el('li','empty',online()?'아직 글이 없습니다. 먼저 한마디 남겨 보세요.':'온라인에 연결되면 채팅이 보입니다.'));
  if(stick)box.scrollTop=1e6;
}
let sayT=0;
function sayChat(){
  const v=$('msg').value.trim().replace(/\s+/g,' ').slice(0,60);if(!v)return;
  if(!online())return toast('온라인에 연결되지 않았습니다');if(!A.name)return modal('namebox');
  if(Date.now()-sayT<1200)return toast('조금 천천히 보내 주세요');sayT=Date.now();
  Net.chatSend({n:A.name,t:v,lk:A.lk});$('msg').value='';
}

/* 짝짓기: 각자 대기실 상태에 신청(inv)과 대답(ans)을 적어 두고 서로 읽는다 */
const newMid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function invite(p,c){
  if(!online()||A.st==='play')return;
  if(isMe(p)){if(c)toast('같은 이름으로 접속한 내 다른 화면입니다');return}
  if(cupPlayed(p.s.nm)){if(c)toast('대회 기간에는 같은 상대와 한 번만 경기합니다');return}
  A.inv={to:p.id,mid:newMid(),c,exp:Date.now()+(c&&p.s.st!=='seek'?20000:6000),rs:[rateOf(A.name),+p.s.r||1000],
    cu:cupOn()?{id:A.cup.id,sc:A.cup.sc,cs:[cupPts(A.name),cupPts(p.s.nm)]}:null};
  A.invT=Date.now();pushLobby();if(c){toast(p.s.st==='seek'?`${String(p.s.nm).slice(0,8)} 님 방에 들어갑니다`:`${String(p.s.nm).slice(0,8)} 님에게 신청했습니다`);drawWho();drawRooms()}
}
function accept(p,iv){
  A.handled.add(iv.mid);A.ans={to:p.id,mid:iv.mid,ok:1};A.inv=null;closeAsk();
  startNet(false,p,iv.mid,iv.rs||[+p.s.r||1000,rateOf(A.name)],iv.cu&&A.cup&&iv.cu.id===A.cup.id&&Array.isArray(iv.cu.cs)?iv.cu:null);
}
function closeAsk(){if(A.prompt){A.prompt=null;if(A.modal==='ask')modal(A.under||null)}}
function mm(){
  const me=Net.id;if(!online())return;const now=Date.now(),oth=A.peers.filter(p=>p.id!==me&&p.s&&p.s.nm);
  for(const p of oth){const iv=p.s.inv;if(!iv||iv.to!==me||A.handled.has(iv.mid)||A.st==='play'||isMe(p)||cupPlayed(p.s.nm))continue;
    if(A.inv&&A.inv.to===p.id){if(me>p.id)accept(p,iv);continue}
    if(A.st==='seek')accept(p,iv);
    else if(iv.c&&!A.prompt&&A.name){A.prompt={id:p.id,mid:iv.mid};A.under=A.modal==='ask'?null:A.modal;
      const sk=stakeOf(p.s.nm,+p.s.r||1000);$('askt').textContent=`${String(p.s.nm).slice(0,8)} 님이 한 판 하자고 합니다`;
      $('asks').textContent=(cupOn()?`${A.cup.name} 경기 · `:'')+`이기면 ${sg(sk[0])}점, 지면 ${sg(sk[1])}점`;modal('ask');snd(700,.2)}
  }
  if(A.prompt){const p=oth.find(q=>q.id===A.prompt.id);if(!p||!p.s.inv||p.s.inv.mid!==A.prompt.mid)closeAsk()}
  if(A.inv&&A.st!=='play'){const t=oth.find(p=>p.id===A.inv.to),an=t&&t.s.ans;
    if(an&&an.to===me&&an.mid===A.inv.mid){const iv=A.inv;A.inv=null;
      if(an.ok)startNet(true,t,iv.mid,iv.rs,iv.cu);else{toast(`${String(t.s.nm).slice(0,8)} 님이 다음에 하자고 합니다`);pushLobby();drawWho()}}
    else if(!t||now>A.inv.exp){if(A.inv.c&&A.st!=='seek')toast('응답이 없습니다');A.skip[A.inv.to]=now+5000;A.inv=null;pushLobby();drawWho();drawRooms();if(AUTO!=null&&A.st==='idle')setTimeout(()=>A.st==='idle'&&A.view==='lobby'&&enter(),300)}}
  if(A.st==='seek'&&!A.inv&&A.room&&A.room.q){ // 빠른 대전끼리는 알아서 짝을 짓는다. 이름 붙여 만든 방은 누가 골라 들어올 때까지 기다린다
    const C=canon(),mine=C.get(myK()); // 이름마다 화면 하나만 짝짓기에 나선다. 내 이름의 대표가 다른 화면이면 이 화면은 기다린다
    if(!mine||mine.id===me){const S=[me,...[...C.values()].filter(p=>p.id!==me&&!isMe(p)&&p.s.st==='seek'&&p.s.rm&&p.s.rm.q&&!p.s.inv&&!(A.skip[p.id]>now)&&!cupPlayed(p.s.nm)).map(p=>p.id)].sort(),k=S.indexOf(me);
      if(k%2===0&&S[k+1])invite(oth.find(p=>p.id===S[k+1]),0)}}
}

/* 경기 시작과 끝 */
function court(msg,btn,a,b){
  const L=[mkLook(M.names[0],a),mkLook(M.names[1],b)];if(L[0].shirt===L[1].shirt)L[1].shirt=SHIRT[(SHIRT.indexOf(L[1].shirt)+1)%SHIRT.length];M.looks=L;
  modal(null);$('barmsg').textContent=msg;$('barmsg').hidden=!msg;$('exit').textContent=btn;$('bar').className=M.mode==='duel'?'mid':'';
  view('court');rsize();last=performance.now();requestAnimationFrame(loop);
}
function toLobby(){
  if(M&&M.net)netLeave(true);M=null;A.game='';A.room=null;A.say=null;clearTimeout(chT);pt.clear();keys.clear();A.wj=null;if(A.wch){A.wch.leave();A.wch=null}
  if(A.st!=='idle'||A.vs||A.ans){A.st='idle';A.vs=null;A.ans=null}
  modal(A.name?null:'namebox');view('lobby');pushLobby();drawWho();drawRooms();drawRank();drawMe();drawChat();
}
function startCpu(warm){
  A.game=warm?'warm':'cpu';const ks=Object.keys(STY);
  newMatch({mode:'cpu',names:[A.name||'나','컴퓨터'],styles:[A.sty,ks[Math.floor(Math.random()*4)]],ai:[AUTO,warm?0:A.lv],me:0,pad:[A.ctl==='pad'&&!warm,false],
    len:warm?'g4':A.len,sp:SPD[warm?'slow':A.spd],onEnd:warm?()=>setTimeout(()=>{if(A.game==='warm')startCpu(true)},0):endLocal});
  const tip=!warm&&M.p[0].pad;
  court(warm?(A.room&&A.room.t?`방 “${A.room.t}” · 누가 들어오면 바로 시작`:'상대를 기다리는 중 · 들어오면 바로 시작'):tip?'왼쪽 스틱으로 움직이고, 원이 겹칠 때 오른쪽 단추. 누른 뒤에는 스틱 좌우가 공 방향입니다':'',warm?'방 닫기':'멈춤',A.lk,(warm?0:A.lv)+11);
  if(tip){const m=M;setTimeout(()=>{if(M===m)$('barmsg').hidden=true},15000)}
}
function startDuel(p2){
  A.game='duel';
  newMatch({mode:'duel',names:[A.name||'아래',p2||'위'],styles:[A.sty,'hit'],ai:[null,null],me:0,len:A.len,sp:SPD[A.spd],onEnd:endLocal});
  court('','멈춤',A.lk,ls.get('lk2',4));
}
/* 방: 만들어 기다리거나, 목록에서 골라 들어간다. 빠른 대전은 열린 방이 있으면 들어가고 없으면 만든다 */
const openRooms=()=>{const now=Date.now();return[...canon().values()].filter(p=>p.id!==Net.id&&!isMe(p)&&p.s.st==='seek'&&!p.s.inv&&!(A.skip[p.id]>now)&&!cupPlayed(p.s.nm)).sort((a,b)=>a.id<b.id?-1:1)};
function mkRoom(t,q){
  if(!online())return toast('온라인에 연결되지 않았습니다');if(!A.name)return modal('namebox');
  modal(null);A.room={t:String(t||'').trim().replace(/\s+/g,' ').slice(0,16),q:q?1:0};A.st='seek';pushLobby();startCpu(true);mm();
}
function enter(){
  if(!online())return toast('온라인에 연결되지 않았습니다');if(!A.name)return modal('namebox');
  const r=openRooms()[0];if(r&&A.st==='idle')invite(r,1);else mkRoom('',1);
}
function drawRooms(){
  const me=Net.id,L=A.peers.filter(p=>p.s&&p.s.nm&&p.id!==me),wait=[...canon().values()].filter(p=>p.id!==me&&!isMe(p)&&p.s.st==='seek').sort((a,b)=>a.id<b.id?-1:1),
    play=L.concat(A.peers.filter(p=>p.id===me&&p.s)).filter(p=>p.s.st==='play'&&p.s.mid&&p.s.op&&p.id<p.s.op&&p.id!==me&&p.s.op!==me);
  if(!online())return $('rooms').replaceChildren(el('li','empty','온라인에 연결되면 방 목록이 보입니다.'));
  $('rooms').replaceChildren(...wait.map(p=>{const li=el('li'),d=el('div'),nm=String(p.s.nm).slice(0,8),t=p.s.rm&&p.s.rm.t?String(p.s.rm.t).slice(0,16):`${nm} 님의 방`,done=cupPlayed(nm),out=A.inv&&A.inv.to===p.id;
      d.append(el('b','',t),el('small','',`${nm} · ${fmt(+p.s.r||1000)}점`+(A.name&&!done?` · 이기면 ${sg(stakeOf(nm,+p.s.r||1000)[0])}`:'')));li.append(faceCv(nm,p.s.lk|0,40),d);
      if(done)li.append(el('span','done','대회 경기\n끝'));else{const b=el('button',out?'off':'',out?'취소':'들어가기');b.onclick=()=>{if(out){if(Date.now()-(A.invT||0)<600)return;A.inv=null;pushLobby();drawRooms();drawWho()}else if(!A.name)modal('namebox');else invite(p,1)};li.append(b)}
      return li}),
    ...play.map(p=>{const li=el('li'),d=el('div'),nm=String(p.s.nm).slice(0,8),nw=watchN(p.s.mid),b=el('button','off','관전');
      d.append(el('b','',`${nm} 대 ${String(p.s.vs||'').slice(0,8)}`),el('small','','경기 중'+(p.s.sc?` · ${String(p.s.sc).slice(0,5)}`:'')+(nw?` · 관전 ${nw}명`:'')));b.onclick=()=>startWatch(p);li.append(faceCv(nm,p.s.lk|0,40),d,b);return li}));
  if(!wait.length&&!play.length)$('rooms').append(el('li','empty','열린 방이 없습니다. 방을 만들거나 빠른 대전을 눌러 기다려 보세요.'));
}
async function startNet(host,p,mid,rs,cu){
  const opp={id:p.id,nm:String(p.s.nm).slice(0,8),sy:p.s.sy,lk:p.s.lk|0};
  A.wj=null;A.room=null;if(A.wch){A.wch.leave();A.wch=null}
  M=null;Object.assign(A,{st:'play',vs:opp.nm,inv:null,opp,game:'net',sc:null,mid});pushLobby();
  let ch;try{ch=await Net.join(mid,p.id)}catch(e){toast('경기 방에 들어가지 못했습니다');return toLobby()}
  if(A.game!=='net'||A.opp!==opp)return ch.leave();
  newMatch({mode:'net',mid,rs,cu:cu||null,names:host?[A.name,opp.nm]:[opp.nm,A.name],styles:host?[A.sty,opp.sy]:[opp.sy,A.sty],ai:[null,null],
    loc:[host,!host],me:host?0:1,len:'tb',sp:+QS.get('sp')||.8,onEnd:endNet,
    onPoint(){A.sc=M.pts[M.me]+':'+M.pts[1-M.me];Net.lobbySet({sc:A.sc})}});
  if(AUTO!=null)M.p[M.me].ai=AUTO;
  netStart(ch,host);court('','포기',host?A.lk:opp.lk,host?opp.lk:A.lk);M.aud=[];audience();
  {const i=M.me,sk=cu?[cdel(cu.sc,cu.cs[i],cu.cs[1-i],true),cdel(cu.sc,cu.cs[i],cu.cs[1-i],false)]:[gain(rs[i],rs[1-i],true),gain(rs[i],rs[1-i],false)];
    M.stake=(cu&&A.cup?`${A.cup.name} · `:'')+`이기면 ${sg(sk[0])} · 지면 ${sg(sk[1])}`}
}
/* 전적: 누구와 붙어 어떻게 됐는지. 대회 경기는 대회 이름을 붙인다 */
function openRec(n){A.recOf=n;drawRec();modal('rec')}
function drawRec(){
  const n=A.recOf,k=key(n),r=rec(n),cr=cupSt()!=='none'?crec(n):null,l=A.log.filter(x=>key(x.a)===k||key(x.b)===k).sort((a,b)=>(b.t||0)-(a.t||0)).slice(0,60);
  $('rect').textContent=`${n} 전적`;
  $('recs').textContent=`${fmt(r&&r.r||1000)}점 · ${r&&r.w||0}승 ${r&&r.l||0}패`+(cr?` · ${A.cup.name} ${fmt(cr.p||0)}점 ${cr.w||0}승 ${cr.l||0}패`:'');
  $('recl').replaceChildren(...l.map(x=>{const i=key(x.a)===k?0:1,o=String(i?x.a:x.b).slice(0,8),won=x.w===i,s=Array.isArray(x.s)?x.s:[0,0],d=(i?-1:1)*(+x.d||0),or=rec(o),
      li=el('li'),dv=el('div'),b=el('b','',o),rt=el('span',won?'w':'l',won?'승':'패');
    if(x.cu)b.append(el('i','',String(x.cu).slice(0,14)));
    dv.append(b,el('small','',`${fmtD(+x.t||0)} · ${+s[i]||0}:${+s[1-i]||0}`+(x.h==='g'?(won?' · 상대 포기':' · 포기'):x.h==='f'?(won?' · 상대 기권':' · 기권'):'')));
    rt.append(el('small','',sg(d)+(x.cu&&Array.isArray(x.cd)?` · 대회 ${sg(+x.cd[i]||0)}`:'')));li.append(faceCv(o,or?or.lk|0:0,36),dv,rt);return li}));
  if(!l.length)$('recl').append(el('li','empty',online()?'아직 온라인 경기 기록이 없습니다.':'온라인에 연결되면 전적이 보입니다.'));
}
/* 카톡방에 알리기: 대회 중이면 대회 이름과 기간이 글에 들어간다. 주소 미리보기(그림·제목)는 페이지에 고정된 것이 뜬다 */
const SITE='https://hoons9096-cloud.github.io/Tennis-invite/youngnam-open.html';
function shareText(){const c=A.cup,st=cupSt();
  return st==='on'?`[${c.name}] 진행 중! ${fmtD(c.end)}까지입니다. 영남 오픈에서 한 판 붙어요.`:st==='before'?`[${c.name}] ${fmtD(c.start)}에 시작합니다. 영남 오픈에서 미리 몸 풀어 두세요.`:'영남 오픈 온라인 테니스 대전. 방 만들고 한 판 해요.'}
async function shareSite(){
  const text=shareText(),title=cupOn()?A.cup.name:TITLE;
  const url=cupOn()?`${SITE}?c=${A.cup.id}.${Math.floor(Net.now()/36e5)%10000}`:SITE; // 카톡은 주소별로 카드를 기억한다. 대회 중에는 주소 끝을 바꿔 대회 카드를 새로 읽게 한다
  try{if(navigator.share){await navigator.share({title,text,url});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+'\n'+url);toast('글과 주소를 복사했습니다. 카톡방에 붙여 넣으세요',3500)}catch(e){toast('공유하지 못했습니다. 주소를 직접 복사해 주세요',3500)}
}
/* 대회 알림판, 제목, 관리자 설정 */
let cupSeen='';
function drawCup(){
  const c=A.cup,st=cupSt(),box=$('cupbox'),ttl=st==='on'?c.name:TITLE,h1=document.querySelector('#lobby h1');
  if(h1.textContent!==ttl){h1.textContent=ttl;h1.style.fontSize=ttl.length>6?`clamp(26px,${(76/ttl.length).toFixed(1)}vw,${Math.max(34,Math.round(420/ttl.length))}px)`:''}
  if(BANNER!==ttl){BANNER=ttl;hero();if(M&&VIEWS.length)rsize()}
  box.hidden=st==='none';if(st==='none')return;
  const L=cupSorted(),me=L.findIndex(r=>r.k===key(A.name)),ln=[el('b','',c.name)];
  if(st==='before')ln.push(el('span','',`${fmtD(c.start)} 시작 · ${fmtD(c.end)}까지`));
  else if(st==='on'){const s=el('span','',`${fmtD(c.end)}까지 · `);s.append(el('em','',`${leftT(c.end-Net.now())} 남음`));
    ln.push(s,el('span','',me<0?'아직 대회 경기를 하지 않았습니다':`내 순위 ${me+1}위 · ${fmt(L[me].p||0)}점 · ${L[me].w||0}승 ${L[me].l||0}패`+(cupOk(L[me])?'':` · 우승 자격까지 ${c.mn-cupG(L[me])}경기`)))}
  else{const w=cupChamp(),s=el('span','','');if(w){s.append('우승 ',el('em','',String(w.n).slice(0,8)),` · ${fmt(w.p||0)}점 · ${w.w||0}승 ${w.l||0}패`)}else s.textContent=L.length?`${c.mn}경기를 채운 사람이 없어 우승자가 없습니다`:'대회 경기 없이 끝났습니다';
    ln.push(s,el('span','',`${fmtD(c.end)}에 끝났습니다 · 최종 순위는 랭킹에서 봅니다`))}
  const dt=el('details'),ul=el('ul');dt.open=A.rules;dt.ontoggle=()=>{A.rules=dt.open}; // 대회 규칙: 회원이 게임 안에서 바로 본다
  for(const t of[`기간: ${fmtD(c.start)}부터 ${fmtD(c.end)}까지`,'같은 상대와는 한 번만 경기합니다. 온라인 경기는 모두 대회 경기로 셉니다.',`점수: ${scTxt(c.sc)}`+(c.sc.m==='fix'?'. 포기하거나 기권으로 지면 0점입니다.':'. 점수가 높은 상대를 이기면 더 많이 받습니다.'),
    '포기하거나 연결이 끊기면 패배이고, 그 상대와 다시 붙을 수 없습니다.',c.mn?`${c.mn}경기 이상 해야 우승 자격이 있습니다.`:'경기 수 제한은 없습니다.','점수가 같으면 승수가 많은 사람, 패가 적은 사람, 먼저 그 점수에 오른 사람 순입니다.'])ul.append(el('li','',t));
  dt.append(el('summary','','대회 규칙'),ul);ln.push(dt);
  if(st!=='done'){const sb=el('button','share','카톡방에 대회 알리기');sb.onclick=shareSite;ln.push(sb)}
  box.replaceChildren(...ln);
}
function cupRefresh(){
  const k=(A.cup?A.cup.id:'')+cupSt();if(k!==cupSeen){cupSeen=k;if(cupSt()!=='none')A.rtab='cup'}
  drawCup();drawRank();if(A.view==='lobby'){drawWho();drawRooms()}if(A.modal==='adm')drawAdm();
}
const toLocal=t=>{const d=new Date(t-new Date(t).getTimezoneOffset()*6e4);return d.toISOString().slice(0,16)};
const AF={m:'elo',k:32};
function drawAdm(){
  const ok=A.adm===true,c=A.cup,st=cupSt(),lock=st==='on'&&A.cupRank.some(r=>r&&(r.w||0)+(r.l||0)>0);
  $('admlogin').hidden=ok;$('admform').hidden=!ok;
  if(!ok)return;
  document.querySelectorAll('#cmode button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.m===AF.m);b.disabled=lock});
  document.querySelectorAll('#ck button').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.k===AF.k);b.disabled=lock});
  $('cw').disabled=$('cl').disabled=lock;$('celo').hidden=AF.m!=='elo';$('cfix').hidden=AF.m!=='fix';
  $('cstop').disabled=st!=='on';$('cdel').disabled=st==='none';
  {const n=Math.max(A.rank.filter(r=>r&&r.n).length,people().length);
    $('chint').textContent=`같은 상대와 한 번뿐이라 ${n>2?n+'명이면 한 사람당 최대 '+(n-1)+'경기':'회원이 N명이면 한 사람당 최대 N−1경기'}입니다. 1~2주가 적당하고, 끝은 저녁 시각이 좋습니다.`}
  $('csave').textContent=st==='none'||st==='done'?'새 대회 만들기':'대회 고치기';
  $('cnote').textContent=st==='none'?'지금은 대회가 없습니다.':st==='before'?`${c.name}: ${fmtD(c.start)}에 시작합니다.`:st==='on'?`${c.name} 진행 중 · ${leftT(c.end-Net.now())} 남음`+(lock?' · 경기가 시작되어 점수 방식은 바꿀 수 없습니다':''):`${c.name}은 끝났습니다. 새로 만들면 순위가 새로 시작됩니다.`;
}
function admFill(){ // 설정 화면을 열 때 지금 대회 값으로 채운다
  const c=A.cup,st=cupSt(),keep=c&&st!=='done',now=Net.now();
  const e7=new Date(now+7*864e5);e7.setHours(21,0,0,0); // 새 대회 기본값: 일주일 뒤 저녁 9시까지, 승점제 3·1, 5경기 이상
  $('cname').value=keep?c.name:'';$('cstart').value=toLocal(keep?c.start:now);$('cend').value=toLocal(keep?c.end:e7.getTime());
  const sc=keep&&c.sc||{m:'fix',k:32,w:3,l:1};AF.m=sc.m==='fix'?'fix':'elo';AF.k=+sc.k||32;$('cw').value=sc.w==null?3:sc.w;$('cl').value=sc.l==null?1:+sc.l;$('cmn').value=keep?c.mn||0:5;
}
const ADM='d043b90f6d2cfca72b9d84c89070228f82b482709aefb0ce11bccc75b1e13a37'; // 관리자 아이디·비밀번호의 SHA-256. 화면을 잠그는 용도이고, 서버 쪽 잠금은 아니다
const admTest=()=>QS.has('adm')&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname); // 내 컴퓨터에서 시험할 때만
const admOn=()=>{try{return sessionStorage.getItem('wolchon-adm')===ADM}catch(e){return false}};
function openAdm(){
  modal('adm');$('admmsg').textContent='';A.adm=admOn()||admTest();if(A.adm)admFill();drawAdm();if(!A.adm)$('adme').focus();
}
async function admLogin(){
  const e=$('adme').value.trim().toLowerCase(),p=$('admp').value;if(!e||!p)return void($('admmsg').textContent='아이디와 비밀번호를 적어 주세요.');
  let h='';try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('yn-open|'+e+'|'+p));h=[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(er){return void($('admmsg').textContent='이 브라우저에서는 관리자 로그인을 쓸 수 없습니다.')}
  $('admp').value='';
  if(h!==ADM){A.adm=false;$('admmsg').textContent='아이디 또는 비밀번호가 맞지 않습니다.';return drawAdm()}
  try{sessionStorage.setItem('wolchon-adm',ADM)}catch(er){}
  A.adm=true;$('admmsg').textContent='';admFill();drawAdm();
}
function admSave(){
  const c=A.cup,st=cupSt(),name=$('cname').value.trim().replace(/\s+/g,' ').slice(0,14),s=new Date($('cstart').value).getTime(),e=new Date($('cend').value).getTime(),now=Net.now();
  if(!name)return void($('admmsg').textContent='대회 이름을 적어 주세요.');
  if(!(s>0)||!(e>0)||e<=s)return void($('admmsg').textContent='끝나는 때가 시작보다 뒤여야 합니다.');
  if(e<=now)return void($('admmsg').textContent='끝나는 때가 이미 지났습니다.');
  const keep=c&&st!=='done',sc=AF.m==='fix'?{m:'fix',w:clamp(Math.round(+$('cw').value||3),1,20),l:clamp(Math.round(+$('cl').value||0),0,10)}:{m:'elo',k:AF.k};
  if(sc.m==='fix'&&sc.l>=sc.w)return void($('admmsg').textContent='이기면 받는 점수가 져도 받는 점수보다 커야 합니다.');
  const mn=clamp(Math.round(+$('cmn').value||0),0,30);
  $('admmsg').textContent='저장하는 중입니다';
  Net.cupSet({id:keep?c.id:'c'+now.toString(36),name,start:s,end:e,sc,mn,at:now}).then(()=>{$('admmsg').textContent='저장했습니다.'},()=>{$('admmsg').textContent='저장하지 못했습니다. 관리자 권한과 연결 상태를 확인해 주세요.'});
}
let armT=0;
function arm2(btn,label,fn){ // 되돌리기 어려운 단추는 두 번 눌러야 한다
  if(btn.dataset.arm){delete btn.dataset.arm;btn.textContent=label;clearTimeout(armT);return fn()}
  btn.dataset.arm='1';btn.textContent='한 번 더 누르면 실행';clearTimeout(armT);armT=setTimeout(()=>{delete btn.dataset.arm;btn.textContent=label},3500);
}
/* 이 경기를 보고 있는 사람들. 선수와 관전자 화면 위쪽에 이름으로 보인다 */
function audience(){
  const mid=A.game==='net'?A.mid:A.game==='watch'?A.wj:null;if(!M||!mid)return;
  const by=new Map();for(const p of A.peers){if(!p.s||p.s.st!=='watch'||p.s.wm!==mid||!p.s.nm)continue; // 같은 이름은 한 자리. 한마디는 어느 화면에서 했든 받는다
    const n=String(p.s.nm).slice(0,8),sy=p.s.say&&p.s.say.t?p.s.say:null,o=by.get(n);if(!o)by.set(n,{n,lk:p.s.lk|0,say:sy});else if(sy&&!o.say)o.say=sy}
  const L=[...by.values()].sort((a,b)=>a.n<b.n?-1:1),l=L.map(a=>a.n),old=M.aud;M.aud=l;
  M.audL=L.map(a=>{const o=(M.audL||[]).find(o=>o.n===a.n&&o.lk===a.lk)||{n:a.n,lk:a.lk}; // 같은 사람은 모습을 그대로 둔다
    if(a.say){if(a.say.n!==o.sn){o.sn=a.say.n;o.txt=String(a.say.t).replace(/\s+/g,' ').slice(0,CHMAX);o.bal=o.txt.length>14?o.txt.slice(0,13)+'…':o.txt;o.sat=perf();if(A.game==='net'&&M.over==null)snd(1040,.07,'sine',.1);if(A.game==='watch')wlog(o.n,o.txt)}}else o.sn=null; // 새 한마디가 오면 말풍선을 띄우고 채팅창에 올린다
    return o});
  if(A.game==='watch'&&old&&Date.now()-A.wt0>2500){for(const n of l)if(!old.includes(n))wlog('',`${n} 님이 관전하러 왔습니다`);for(const n of old)if(!l.includes(n))wlog('',`${n} 님이 나갔습니다`)}
  if(A.game==='net'&&old&&M.over==null)for(const n of l)if(!old.includes(n)){toast(`${n} 님이 관전하러 왔습니다`);sfx('clap')}
}
/* 관전: 경기 중인 두 선수의 자료를 받아 같은 경기를 그린다 */
async function startWatch(p){
  if(!online()||A.st==='play'||A.wj||!p.s.mid||!p.s.op)return;
  const ids=[p.id,p.s.op],mid=p.s.mid,raw={},info=id=>{const q=A.peers.find(x=>x.id===id);return q&&q.s||{}};let begun=false;
  A.wj=mid;toast('경기를 불러오는 중');
  const begin=()=>{ // 두 선수의 순서와 시작 정보가 모이면 시작한다
    const a=raw[ids[0]],b=raw[ids[1]],g=a&&a.g||b&&b.g;if(begun||A.wj!==mid||!a||!b||!a.id||!b.id||!g)return;
    begun=true;$('toast').hidden=true;const o=a.id.i===0?ids:[ids[1],ids[0]],s0=info(o[0]),s1=info(o[1]);
    if(M&&M.net)netLeave(true);M=null;Object.assign(A,{st:'watch',game:'watch',inv:null});pushLobby();
    const nmOf=(id,s)=>String(s.nm||(id===p.id?p.s.nm:p.s.vs)||'선수').slice(0,8); // 명단이 덜 왔어도 누른 사람의 정보로 이름을 안다
    newMatch({mode:'watch',names:[nmOf(o[0],s0),nmOf(o[1],s1)],styles:[s0.sy,s1.sy],ai:[null,null],loc:[false,false],me:0,len:'tb',sp:g.sp||.8,onEnd:endWatch});
    watchStart({[o[0]]:0,[o[1]]:1},g);for(const id of ids)watchOn(id,raw[id]);
    court('','나가기',s0.lk|0,s1.lk|0);M.aud=[A.name];M.audL=[{n:A.name,lk:A.lk}];A.wt0=Date.now();$('chlog').replaceChildren();wlog('','관전 채팅입니다. 쓴 말은 내 자리 위 말풍선으로도 뜹니다');audience();
  };
  try{A.wch=await Net.watch(mid,ids,(id,s)=>{raw[id]=s;if(!begun)begin();else if(M&&M.watch)watchOn(id,s)})}catch(e){A.wj=null;return toast('관전에 들어가지 못했습니다')}
  if(A.wj!==mid){A.wch&&A.wch.leave();A.wch=null;return}
  setTimeout(()=>{if(!begun&&A.wj===mid){A.wj=null;if(A.wch){A.wch.leave();A.wch=null}toast('경기를 불러오지 못했습니다')}},6000);
}
function endWatch(w,m){
  A.wj=null;if(A.wch){A.wch.leave();A.wch=null}A.st='idle';
  if(w==null){toast(m.note||'경기가 끝났습니다',3500);return toLobby()}
  pushLobby();$('rlab').textContent='경기 끝';$('rwin').textContent=`${m.names[w]} 승리`;$('rscore').textContent=`${m.names[0]} ${m.pts[0]} : ${m.pts[1]} ${m.names[1]}`;
  $('rnote').textContent=m.how==='forfeit'?`${m.names[1-w]} 님이 나가서 끝났습니다`:m.how==='giveup'?`${m.names[1-w]} 님이 포기했습니다`:'';$('stats').replaceChildren();$('rnext').hidden=true;modal('res');
  if(QS.has('watch'))setTimeout(()=>A.modal==='res'&&toLobby(),1500);
}
function stats(m){
  $('stats').replaceChildren(...[['',m.names[0],m.names[1]],['에이스',...m.stat.ace],['위너',...m.stat.win],['더블 폴트',...m.stat.df]]
    .flatMap(([k,a,b])=>[el(k?'span':'b','',a),el('span','',k),el(k?'span':'b','',b)]),el('span'),el('span','',`가장 긴 랠리 ${m.stat.long}`),el('span'));
}
function endLocal(w,m){
  const sc=m.len==='tb'?m.pts:m.gms;
  $('rlab').textContent='승리';$('rwin').textContent=m.names[w];$('rscore').textContent=`${sc[0]} : ${sc[1]}`;$('rnote').textContent='';
  stats(m);$('rnext').hidden=false;$('rnext').textContent='다시 하기';modal('res');[600,760,960].forEach((f,i)=>setTimeout(()=>snd(f,.2),i*140));
  if(AUTO!=null)setTimeout(()=>A.modal==='res'&&$('rhome').click(),600);
}
function endNet(w,m){
  const me=m.me;Object.assign(A,{st:'idle',vs:null,ans:null});
  if(w==null){toast(m.note||'경기가 취소되었습니다',4000);return toLobby()}
  netLeave(false);pushLobby();
  const da=gain(m.rs[0],m.rs[1],w===0),dl=[da,-da],old=+m.rs[me]||rateOf(A.name),cu=m.cu;let cline='',cd=null; // old: 경기 시작 때 점수(상대 쪽 기록이 먼저 반영돼도 흔들리지 않게)
  m.names.forEach((n,i)=>Net.bump(key(n),c=>{if(c&&c.last===m.mid)return;c=c||{r:1000,w:0,l:0};c.n=n;c.r=Math.round((+c.r||1000)+dl[i]);
    if(i===w)c.w=(c.w||0)+1;else c.l=(c.l||0)+1;c.lk=i===me?A.lk:A.opp?A.opp.lk:0;c.last=m.mid;c.t=Date.now();return c}));
  if(cu){cd=[0,1].map(i=>cu.sc&&cu.sc.m==='fix'&&m.how&&i!==w?0:cdel(cu.sc,+cu.cs[i],+cu.cs[1-i],i===w)); // 승점제에서 포기·기권으로 지면 0점 // 대회 경기: 대회 점수와 붙은 상대를 적는다
    m.names.forEach((n,i)=>Net.cupBump(cu.id,key(n),c=>{if(c&&c.last===m.mid)return;c=c||{p:cbase(cu.sc),w:0,l:0};c.n=n;c.p=Math.round((+c.p||0)+cd[i]);
      if(i===w)c.w=(c.w||0)+1;else c.l=(c.l||0)+1;c.vs=Object.assign({},c.vs,{[key(m.names[1-i])]:1});c.lk=i===me?A.lk:A.opp?A.opp.lk:0;c.last=m.mid;c.t=Net.now();return c}));
    cline=`\n대회 점수 ${fmt(+cu.cs[me])} → ${fmt(+cu.cs[me]+cd[me])} (${sg(cd[me])})`}
  $('rlab').textContent=`${m.names[1-me]} 님과의 경기`;$('rwin').textContent=w===me?'승리':'패배';
  $('rscore').textContent=`${m.pts[me]} : ${m.pts[1-me]}`;
  Net.logAdd(m.mid,{a:m.names[0],b:m.names[1],w,s:m.pts.slice(),t:Net.now(),h:m.how==='gaveup'||m.how==='conceded'?'g':m.how?'f':'',d:da,cu:cu?(A.cup&&A.cup.id===cu.id?A.cup.name:'대회'):null,cd}); // 전적
  const why={forfeit:'상대가 나가서 이겼습니다',lost:'연결이 끊겨 기권패가 되었습니다',gaveup:'경기를 포기했습니다',conceded:'상대가 포기해서 이겼습니다'}[m.how];
  $('rnote').textContent=(why?why+'\n':'')+`내 점수 ${fmt(old)} → ${fmt(old+dl[me])} (${sg(dl[me])})`+cline;
  stats(m);$('rnext').hidden=!!cu;$('rnext').textContent='한 판 더 신청';modal('res');if(w===me)[600,760,960].forEach((f,i)=>setTimeout(()=>snd(f,.2),i*140));
  if(AUTO!=null)setTimeout(()=>{if(A.modal==='res'){toLobby();setTimeout(()=>A.view==='lobby'&&A.st==='idle'&&enter(),400+Math.random()*600)}},900);
}

/* 경기 진행 */
let last=0;
function loop(n){
  if(A.view!=='court'||!M)return;requestAnimationFrame(loop);
  let d=Math.min(.05,(n-last)/1000);last=n;
  if(!M.paused){keysMove();padTick();while(d>1e-6&&M&&!M.ended&&!M.paused){const h=Math.min(d,1/120);tick(h);d-=h}}
  if(M&&A.view==='court'){if(++szN>20){szN=0;const w=rc.clientWidth,h=rc.clientHeight;if(w&&(w!==RW||h!==RH))rsize()}draw();padGauge()}
}
let szN=0;

/* 조작: 손가락을 끄는 만큼 내 선수가 움직인다. 서브는 화면을 한 번 누른다 */
const pt=new Map(),keys=new Set();
const viewAt=e=>VIEWS.length>1?(e.clientY>RH/2?VIEWS[0]:VIEWS[1]):VIEWS[0];
const frozen=i=>M.p[i].ai!=null||M.p[i].pad||(M.st==='serve'&&i===M.srv);
rc.addEventListener('pointerdown',e=>{
  e.preventDefault();if(!M||M.paused||M.ended||!VIEWS.length)return;const V=viewAt(e);
  {const lx=V.rot?V.x0+V.vw-e.clientX:e.clientX-V.x0,ly=V.rot?V.y0+V.vh-e.clientY:e.clientY-V.y0,b=fireBtn(V);
    if(Math.hypot(lx-b.x,ly-b.y)<b.r+12&&fireArm(V.i))return} // 집중 단추
  try{rc.setPointerCapture(e.pointerId)}catch(x){}
  const g=V.U(e.clientX,e.clientY);pt.set(e.pointerId,{V,x:e.clientX,y:e.clientY});serveTap(V.i,g?g[0]:null); // 서브는 누른 쪽으로 간다
});
rc.addEventListener('pointermove',e=>{
  if(!M||M.paused||M.ended||!VIEWS.length)return;
  const q=pt.get(e.pointerId);
  if(!q){ // 마우스는 누르지 않아도 가리킨 자리로 간다
    if(e.pointerType==='mouse'&&VIEWS.length===1){const V=VIEWS[0],g=V.U(e.clientX,e.clientY);if(g&&!frozen(V.i)){M.p[V.i].tx=g[0];M.p[V.i].ty=g[1]}}
    return}
  const V=q.V,p=M.p[V.i],G=VIEWS.length>1?1:V.F,sx=1.35/V.k0,sy=sx/Math.max(.6,Math.sin(V.cam.th));
  if(!frozen(V.i)){p.tx+=G*(e.clientX-q.x)*sx;p.ty+=G*(e.clientY-q.y)*sy}
  q.x=e.clientX;q.y=e.clientY;
});
for(const n of['pointerup','pointercancel'])rc.addEventListener(n,e=>pt.delete(e.pointerId));
rc.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(A.view!=='court'||A.modal||!M||e.target.tagName==='BUTTON')return;
  if(M.p[M.me].pad){const k={KeyA:'강타',KeyS:'스핀',KeyD:'로브',KeyF:'드롭',Space:'스핀'}[e.code];if(k&&!e.repeat)padPress(M.me,k);if(/^Arrow|^Space$/.test(e.code)){e.preventDefault();keys.add(e.code)}return}
  if(e.code==='KeyF'&&!e.repeat)fireArm(M.me);
  if(/^Arrow|^Space$/.test(e.code)){e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)serveTap(M.me)}});
addEventListener('keyup',e=>keys.delete(e.code));
function keysMove(){const p=M.p[M.me],F=sgn(M.me);if(p.ai!=null||p.pad)return;const x=keys.has('ArrowRight')-keys.has('ArrowLeft'),y=keys.has('ArrowDown')-keys.has('ArrowUp');
  if(x||y){p.tx=p.x+F*x*2;p.ty=p.y+F*y*2;M.key=true}else if(M.key){p.tx=p.x;p.ty=p.y;M.key=false}}

/* 스틱과 구질 단추(시험 조작. 컴퓨터 연습을 시작할 때 '조작'에서 고른다. 주소에 ?pad 를 붙여도 켜진다).
   왼쪽 스틱은 선수를 움직이고, 오른쪽 단추를 누른 뒤 공이 맞을 때까지는 공을 보낼 방향이 된다. 키보드는 화살표와 A·S·D·F */
const stk={id:null,ox:0,oy:0,x:0,y:0};
function padTick(){
  const p=M.p[M.me];if(!p.pad)return;
  const kx=keys.has('ArrowRight')-keys.has('ArrowLeft'),ky=keys.has('ArrowDown')-keys.has('ArrowUp'),x=stk.id!=null?stk.x:kx,y=stk.id!=null?stk.y:ky,F=sgn(M.me);
  p.ax=Math.abs(x)>.2?clamp(F*x*1.15,-1,1):0;
  if(p.sk||(M.st==='serve'&&M.me===M.srv))return; // 스윙 중과 서브 때는 스틱이 방향만 정한다
  if(Math.hypot(x,y)>.18){p.tx=p.x+F*x*2.2;p.ty=p.y+F*y*2.2;M.key=true}else if(M.key||M.st==='fly'){p.tx=p.x;p.ty=p.y;M.key=false} // 스틱을 놓으면 바로 선다
}
let padG=-1;
function padGauge(){const p=M&&M.p[M.me];if(!p||!p.pad)return;const g=Math.round(clamp(p.fg||0,0,1)*100);if(g===padG)return;padG=g;
  const b=$('kb');b.style.setProperty('--g',g+'%');b.classList.toggle('full',g>=100);b.textContent=g>=100?'불꽃':'강타'}
{const sz=$('stz'),sb=$('stick'),sn=sb.querySelector('i'),R=48;
  const set=e=>{const dx=e.clientX-stk.ox,dy=e.clientY-stk.oy,m=Math.hypot(dx,dy),k=m>R?R/m:1;stk.x=dx*k/R;stk.y=dy*k/R;sn.style.transform=`translate(${dx*k}px,${dy*k}px)`};
  sz.addEventListener('pointerdown',e=>{e.preventDefault();if(stk.id!=null)return;stk.id=e.pointerId;try{sz.setPointerCapture(e.pointerId)}catch(x){}
    const r=sz.getBoundingClientRect();stk.ox=clamp(e.clientX,r.left+58,r.right-20);stk.oy=clamp(e.clientY,r.top+58,r.bottom-58); // 손가락을 댄 곳이 스틱 가운데가 된다
    sb.style.left=stk.ox-r.left+'px';sb.style.top=stk.oy-r.top+'px';sb.classList.add('on');set(e)});
  sz.addEventListener('pointermove',e=>{if(e.pointerId===stk.id)set(e)});
  for(const n of['pointerup','pointercancel','lostpointercapture'])sz.addEventListener(n,e=>{if(e.pointerId!==stk.id)return;stk.id=null;stk.x=stk.y=0;sn.style.transform='';sb.classList.remove('on');sb.style.left=sb.style.top=''});
  for(const b of document.querySelectorAll('#shots button'))b.addEventListener('pointerdown',e=>{e.preventDefault();if(!M||A.view!=='court'||M.paused)return;padPress(M.me,b.dataset.k);b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),130)});
  $('pad').addEventListener('contextmenu',e=>e.preventDefault());}

/* 관전 응원: 관전자가 한마디 하면 관중석 자기 자리 위에 말풍선으로 뜬다. 선수와 다른 관전자에게도 보인다 */
let chT=0,chAt=0;
const CHMAX=40;
function wlog(n,t){ // 관전 채팅창에 한 줄. n이 비면 알림 줄
  const ul=$('chlog'),li=el('li',n?'':'sys');if(n)li.append(el('b','',n));li.append(t);ul.append(li);while(ul.children.length>40)ul.firstChild.remove();ul.scrollTop=ul.scrollHeight}
function cheer(t){
  t=String(t||'').trim().replace(/\s+/g,' ').slice(0,CHMAX);if(!t||A.game!=='watch'||!M)return;
  const now=Date.now();if(now-chAt<800)return;chAt=now;A.say={t,n:now%1e9};pushLobby();
  clearTimeout(chT);chT=setTimeout(()=>{A.say=null;pushLobby()},5000); // 말풍선이 진 뒤에는 지워서, 나중에 들어온 사람에게 묵은 말이 뜨지 않게 한다
}
for(const b of document.querySelectorAll('#chq button'))b.onclick=()=>cheer(b.dataset.t);
$('chf').onsubmit=e=>{e.preventDefault();cheer($('cht').value);$('cht').value='';$('cht').blur()};

function hero(){
  const W=vpW(),hh=Math.max(190,Math.round(vpH()*.28));$('hero').style.height=hh+'px';document.querySelector('#lobby header').style.height=hh-22+'px';
  drawHero($('hero'),W,hh,A.name,A.lk);
}

/* 단추 */
$('enter').onclick=enter;
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)};
$('rsel').onclick=e=>{const b=e.target.closest('button');if(b){A.rtab=b.dataset.r;drawRank()}};
$('mkroom').onclick=()=>{if(!online())return toast('온라인에 연결되지 않았습니다');if(!A.name)return modal('namebox');$('rmt').value='';$('rmt').placeholder=`${A.name} 님의 방`;modal('room');$('rmt').focus()};
$('rmok').onclick=()=>mkRoom($('rmt').value,0);$('rmno').onclick=()=>modal(null);$('rmt').onkeydown=e=>{if(e.key==='Enter')$('rmok').click()};
$('share').onclick=shareSite;
$('admlink').onclick=openAdm;$('admno').onclick=()=>modal(null);
$('admlogin').onsubmit=e=>{e.preventDefault();admLogin()};
$('cmode').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){AF.m=b.dataset.m;drawAdm()}};
$('ck').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){AF.k=+b.dataset.k;drawAdm()}};
$('csave').onclick=admSave;
$('cstop').onclick=()=>arm2($('cstop'),'지금 끝내기',()=>{const c=A.cup;if(c)Net.cupSet(Object.assign({},c,{end:Net.now(),at:Net.now()})).then(()=>{$('admmsg').textContent='대회를 끝냈습니다.'},()=>{$('admmsg').textContent='끝내지 못했습니다.'})});
$('cdel').onclick=()=>arm2($('cdel'),'대회 지우기',()=>Net.cupSet(null).then(()=>{$('admmsg').textContent='대회를 지웠습니다.';admFill()},()=>{$('admmsg').textContent='지우지 못했습니다.'}));
$('admout').onclick=()=>{try{sessionStorage.removeItem('wolchon-adm')}catch(e){}A.adm=false;$('admmsg').textContent='로그아웃했습니다.';drawAdm()};
$('say').onsubmit=e=>{e.preventDefault();sayChat()};
$('snd').onclick=$('snd2').onclick=soundToggle;audSes();drawSnd();
$('face').onclick=()=>{A.lk=(A.lk+1)%1000;ls.set('lk',A.lk);drawMe();hero();pushLobby();drawWho();snd(700,.08)};
$('myrec').onclick=()=>A.name?openRec(A.name):modal('namebox');$('recno').onclick=()=>modal(null);
$('nmok').onclick=()=>{const v=$('nm').value.trim().replace(/\s+/g,' ').slice(0,8);if(!v)return $('nm').focus();
  const r=rec(v);if(r&&A.nmAsk!==v){A.nmAsk=v;$('nmhint').textContent=`${v} 이름으로 이미 기록이 있습니다(${fmt(r.r||1000)}점). 본인이 맞으면 한 번 더 누르세요.`;return} // 남의 이름을 실수로 쓰지 않게
  A.name=v;ls.set('name',v);modal(null);drawMe();hero();drawRank();pushLobby();drawWho()};
$('nm').onkeydown=e=>{if(e.key==='Enter')$('nmok').click()};
$('yes').onclick=()=>{const q=A.prompt,p=q&&A.peers.find(x=>x.id===q.id);if(p&&p.s.inv&&p.s.inv.mid===q.mid)accept(p,p.s.inv);else closeAsk()};
$('no').onclick=()=>{const q=A.prompt;if(q){A.handled.add(q.mid);A.ans={to:q.id,mid:q.mid,ok:0};pushLobby()}closeAsk()};
const OPT={ctl:['조작',[['drag','끌어서 움직이기'],['pad','스틱 + 구질 단추']]],lv:['컴퓨터 실력',LV.map((l,i)=>[i,l.n])],spd:['공 빠르기',[['slow','천천히'],['mid','보통'],['fast','빠르게']]],len:['경기 길이',[['tb','7점'],['g2','2게임'],['g4','4게임']]]};
function opts(ks){
  $('optg').replaceChildren(...ks.flatMap(k=>{const d=el('div','opt');d.setAttribute('role','group');d.setAttribute('aria-label',OPT[k][0]);
    OPT[k][1].forEach(([v,n])=>{const b=el('button','',n);b.setAttribute('aria-pressed',A[k]===v);b.onclick=()=>{A[k]=v;ls.set(k,v);opts(ks)};d.append(b)});return[el('p','lab',OPT[k][0]),d]}));
}
$('cpu').onclick=()=>{A.pick='cpu';$('optt').textContent='컴퓨터와 연습';$('p2box').hidden=true;opts(['ctl','lv','spd','len']);modal('opt')};
$('duel').onclick=()=>{A.pick='duel';$('optt').textContent='폰을 가운데 놓고 마주 앉으세요';$('p2box').hidden=false;$('p2').value=ls.get('p2','');opts(['spd','len']);modal('opt')};
$('optgo').onclick=()=>{if(A.pick==='cpu')startCpu(false);else{const v=$('p2').value.trim().slice(0,8);ls.set('p2',v);startDuel(v)}};
$('optno').onclick=()=>modal(null);
$('exit').onclick=()=>{
  if(!M||A.game==='warm'||A.game==='watch')return toLobby();
  if(A.game==='net'){const pre=M.st==='pre';$('pauset').textContent=pre?'아직 시작 전입니다. 나가면 경기가 취소됩니다':'경기를 포기할까요? 패배로 기록됩니다';$('quit').textContent=pre?'나가기':'포기하기'}
  else{M.paused=true;M.pauseT=perf();pt.clear();keys.clear();$('pauset').textContent='잠시 멈췄습니다';$('quit').textContent='그만두기'}
  modal('pause');
};
function resume(){if(M&&M.paused){const d=perf()-M.pauseT;M.t0+=d;M.sv0+=d;M.walk0+=d;M.kt+=d;if(M.msg){M.msg.end+=d;M.msg.at+=d}for(const f of M.fx)f.at+=d;M.paused=false;last=performance.now()}modal(null)}
$('resume').onclick=resume;$('quit').onclick=()=>{if(A.game==='net'&&M&&giveUp())return;toLobby()};
$('rhome').onclick=toLobby;
$('rnext').onclick=()=>{
  if(A.game==='cpu')return startCpu(false);if(A.game==='duel')return startDuel(M.names[1]);
  const o=A.opp;toLobby();const p=o&&A.peers.find(x=>x.id===o.id&&x.s&&x.s.nm);
  if(p&&p.s.st!=='play')invite(p,1);else toast('상대가 대기실에 없습니다');
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)touched();if(A.st==='idle')pushLobby();if(!document.hidden||!M)return;if(A.game==='warm')toLobby();else if(A.game!=='net'&&!M.paused&&!M.ended)$('exit').click()});
/* 제목이 길어 소리 단추에 닿으면 닿지 않을 만큼만 글씨를 줄인다 */
function fitTitle(){const h=document.querySelector('#lobby h1'),b=$('snd');if(!h||$('lobby').hidden)return;h.style.fontSize='';h.style.webkitTextStroke='';
  const r=document.createRange();r.selectNodeContents(h);const w=r.getBoundingClientRect().width,hr=h.getBoundingClientRect(),room=2*(b.getBoundingClientRect().left-(hr.left+hr.width/2))-20;
  if(w>room&&room>80){const f=parseFloat(getComputedStyle(h).fontSize)*room/w;h.style.fontSize=f+'px';h.style.webkitTextStroke=Math.max(5,f*.18)+'px var(--ink)'}}
const onSize=()=>{hero();fitTitle();if(M)rsize()};addEventListener('resize',onSize);addEventListener('orientationchange',()=>setTimeout(onSize,300));fitTitle();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitTitle);

/* 시작 */
function boot(d){
  if(d&&d.name&&!A.name)A.name=d.name;
  hero();if(document.fonts)document.fonts.ready.then(()=>{hero();if(M)rsize()});
  if(d&&d.msg)$('msg').value=d.msg;
  view('lobby');drawMe();drawWho();drawRooms();drawRank();drawChat();drawCup();modal(A.name?null:'namebox');
  Net.onUp=()=>{drawWho();drawRooms();drawRank();drawChat();if(Net.up)pushLobby()};
  Net.onLobby=l=>{A.peers=l;mm();audience();if(A.view==='lobby'){drawWho();drawRooms()}
    if(QS.has('watch')&&A.st==='idle'&&!A.wj){const p=l.find(x=>x.s&&x.s.st==='play'&&x.s.mid&&x.s.op);if(p)startWatch(p)}};
  Net.onChat=l=>{const n=A.chat.length?A.chat[A.chat.length-1].k:null;A.chat=l;drawChat();
    if(l.length&&l[l.length-1].k!==n&&n!==null&&l[l.length-1].n!==A.name&&A.view==='lobby')snd(880,.06,'sine',.12)};
  Net.onRank=l=>{const r=rateOf(A.name);A.rank=l;drawRank();drawMe();if(rateOf(A.name)!==r)pushLobby()};
  Net.onCup=c=>{const sc=c&&c.sc&&typeof c.sc==='object'?c.sc:{};
    A.cup=c&&c.id&&c.name&&+c.start>1e12&&+c.end>+c.start&&+c.end<41e11?{id:String(c.id).replace(/[^A-Za-z0-9_-]/g,'').slice(0,24),name:String(c.name).slice(0,14),start:+c.start,end:+c.end,
      mn:clamp(Math.round(+c.mn)||0,0,30),sc:sc.m==='fix'?{m:'fix',w:clamp(Math.round(+sc.w)||3,1,20),l:clamp(Math.round(+sc.l)||0,0,10)}:{m:'elo',k:clamp(Math.round(+sc.k)||32,8,64)}}:null;cupRefresh()};
  Net.onCupRank=l=>{A.cupRank=l;cupRefresh()};
  Net.onLog=l=>{A.log=l;if(A.modal==='rec')drawRec()};
  setInterval(cupRefresh,20000);
  pushLobby();
  Net.init().then(ok=>{if(!ok&&!Net.why)Net.why='load';drawWho();drawRank();if(ok){pushLobby();if(AUTO!=null&&A.name)setTimeout(enter,800)}});
  setInterval(mm,500);
}
try{window.claude&&claude.hot&&claude.hot.snapshot&&claude.hot.snapshot(()=>({name:A.name,msg:$('msg').value}))}catch(e){}
if(window.claude&&claude.hot&&claude.hot.ready)claude.hot.ready(boot);else boot(window.claude&&claude.hot&&claude.hot.data);

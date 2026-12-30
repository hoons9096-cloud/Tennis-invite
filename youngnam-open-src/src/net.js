/* 접속 계층. 어디서 열렸느냐에 따라 Firebase(공개 링크), Claude 방(아티팩트), 시험용 통로 중 하나를 쓴다.
   모두 같은 모양이다: 대기실에 내 상태 올리기, 접속자 목록 받기, 경기 방 드나들기, 랭킹 읽고 고치기. */
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const FB_URL='https://tennis-score-a3654-default-rtdb.asia-southeast1.firebasedatabase.app',FB_ROOT='youngnam-open',
  FB_SDK='https://www.gstatic.com/firebasejs/10.12.2/';
const QS=new URLSearchParams(location.search);if(/^#auto/.test(location.hash))QS.set('auto',location.hash.slice(5)||'1');
const Net=(()=>{
  let T=null,off=0;const state={},N={kind:'',id:null,up:false,why:'',onLobby(){},onRank(){},onUp(){},onChat(){},onCup(){},onCupRank(){},onLog(){}};
  const fireK=c=>N.onCup(c&&c.id?c:null),fireKR=l=>N.onCupRank(l),fireL=l=>N.onLog(l.filter(r=>r&&r.a&&r.b));
  const fire=l=>N.onLobby(l),fireR=l=>N.onRank(l),fireC=l=>N.onChat(l.filter(m=>m&&m.t).sort((a,b)=>(a.at||0)-(b.at||0)).slice(-50)),setUp=(u,why)=>{N.up=u;if(why!=null)N.why=why;N.onUp(u)};
  const late=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
  const loadJs=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s);setTimeout(no,12000)});

  function fbase(){
    let db,root,me,conn=false,denied=false,cupRef,cupId=null,cupR=null,cupH=null;const deny=()=>{denied=true;setUp(false,'denied')},live=new Set(),local=!!QS.get('fb');
    const setCup=c=>{const id=c&&c.id||null; // 대회가 바뀌면 그 대회의 순위표로 갈아탄다
      if(id!==cupId){if(cupR)cupR.off('value',cupH);cupId=id;cupR=null;fireKR([]);
        if(id){cupR=root.child('cupr/'+id);cupH=cupR.on('value',s=>{const l=[];s.forEach(x=>{l.push(Object.assign({k:x.key},x.val()))});fireKR(l)},()=>{})}}
      fireK(c)};
    return{
      async init(){
        if(!window.firebase){await loadJs(FB_SDK+'firebase-app-compat.js');await loadJs(FB_SDK+'firebase-database-compat.js')}
        firebase.initializeApp({databaseURL:QS.get('fb')||FB_URL});db=firebase.database();root=db.ref(QS.get('root')||FB_ROOT);
        cupRef=root.child('cup'); // 대회 설정
        me=root.child('lobby').push();N.id=me.key;
        db.ref('.info/connected').on('value',s=>{conn=!!s.val();if(conn){me.onDisconnect().remove();if(Object.keys(state).length)me.set(state).catch(deny);live.forEach(f=>f())}setUp(conn&&!denied,denied?'denied':'')});
        root.child('lobby').on('value',s=>{const l=[];s.forEach(c=>{l.push({id:c.key,s:c.val()||{}})});fire(l)},deny);
        root.child('rank').on('value',s=>{const l=[];s.forEach(c=>{l.push(Object.assign({k:c.key},c.val()))});fireR(l)},deny);
        db.ref('.info/serverTimeOffset').on('value',s=>{off=+s.val()||0});
        cupRef.on('value',s=>setCup(s.val()),()=>setCup(null));
        root.child('log').limitToLast(300).on('value',s=>{const l=[];s.forEach(c=>{l.push(Object.assign({k:c.key},c.val()))});fireL(l)},()=>{});
        root.child('chat').limitToLast(60).on('value',s=>{const l=[];s.forEach(c=>{l.push(Object.assign({k:c.key},c.val()))});fireC(l)},()=>{});
        return true},
      chatSend(m){const r=root.child('chat');r.push(Object.assign({},m,{at:firebase.database.ServerValue.TIMESTAMP})).then(()=>r.get()).then(s=>{const ks=[];s.forEach(c=>{ks.push(c.key)});
        if(ks.length>80)ks.slice(0,ks.length-60).forEach(k=>r.child(k).remove())}).catch(()=>{})},
      logAdd(mid,r){root.child('log/'+mid).transaction(c=>c||r).catch(()=>{})}, // 경기마다 한 줄. 먼저 쓴 쪽 것이 남는다
      cupSet(c){return cupRef.set(c)},
      cupBump(id,k,f){return root.child('cupr/'+id+'/'+k).transaction(c=>f(c?Object.assign({},c):null)).catch(()=>{})},
      async watch(mid,ids,cb){const l=ids.map(id=>{const r=root.child('m/'+mid+'/'+id),h=s=>cb(id,s.val());r.on('value',h);return[r,h]});return{leave(){l.forEach(([r,h])=>r.off('value',h))}}},
      lobbySet(p){if(conn)me.update(p).catch(deny)},
      async join(mid,opp){const ref=root.child('m/'+mid),mine=ref.child(N.id),his=ref.child(opp);let had=false,cb=null;
        const arm=()=>{mine.onDisconnect().update({dc:1});mine.update({dc:null}).catch(()=>{})};arm();live.add(arm); // 끊기면 표시만 남기고, 다시 붙으면 지운다
        const h=s=>{const v=s.val();if(v){had=true;cb(v)}else if(had)cb(null)};
        return{set(p){mine.update(p).catch(()=>{})},on(f){cb=f;his.on('value',h)},leave(){live.delete(arm);his.off('value',h);mine.onDisconnect().cancel();ref.remove().catch(()=>{})}}},
      bump(k,f){return root.child('rank/'+k).transaction(c=>f(c?Object.assign({},c):null)).catch(()=>{})}
    }}

  function croom(){
    let room,db,docs=[],cupId=null,cupUn=null;
    const setCup=c=>{const id=c&&c.id||null;
      if(id!==cupId){if(typeof cupUn==='function')cupUn();cupUn=null;cupId=id;fireKR([]);
        if(id)cupUn=db.collection('cupr_'+id).onSnapshot(s=>fireKR(s.docs.map(d=>Object.assign({k:d.id},d.data()))),()=>{})}
      fireK(c)};
    return{
      async init(){
        room=await late(claude.use('room'),20000);if(!room){setUp(false,'room');return false}
        db=await late(claude.use('db'),5000);
        room.onPeers(ch=>{const m=ch.peers.find(p=>p.sameTab);if(m)N.id=m.peer;
          fire(ch.peers.filter(p=>p.kind==='viewer').map(p=>({id:p.peer,s:p.presence||{}})))},()=>setUp(false,'room'));
        room.onConnection(c=>setUp(c,''),()=>{});
        if(Object.keys(state).length)room.presence(state).catch(()=>{});
        if(db)db.collection('rank').onSnapshot(s=>fireR(s.docs.map(d=>Object.assign({k:d.id},d.data()))),()=>{});
        if(db)db.collection('log').onSnapshot(s=>fireL(s.docs.map(d=>Object.assign({k:d.id},d.data()))),()=>{});
        if(db)db.collection('cup').onSnapshot(s=>{const d=s.docs.find(x=>x.id==='now');setCup(d?d.data():null)},()=>{});
        if(db)db.collection('chat').onSnapshot(s=>{docs=s.docs.map(d=>Object.assign({k:d.id},d.data()));fireC(docs)},()=>{});
        return true},
      chatSend(m){if(!db)return;const k='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); // 글 하나에 문서 하나
        db.doc('chat/'+k).set(Object.assign({},m,{at:Date.now()})).catch(()=>{});
        if(docs.length>80)docs.slice().sort((a,b)=>(a.at||0)-(b.at||0)).slice(0,docs.length-60).forEach(d=>db.doc('chat/'+d.k).delete().catch(()=>{}))},
      async logAdd(mid,r){if(!db)return;try{const ref=db.doc('log/'+mid),s=await ref.get();if(!s.exists)await ref.set(r)}catch(e){}},
      cupSet(c){if(!db)return Promise.reject(new Error('db'));return c?db.doc('cup/now').set(c):db.doc('cup/now').delete()},
      async cupBump(id,k,f){if(!db)return;try{const ref=db.doc('cupr_'+id+'/'+k),s=await ref.get(),v=f(s.exists?Object.assign({},s.data()):null);if(v)await ref.set(v)}catch(e){}},
      async watch(mid,ids,cb){let r=null;const had={};try{r=await late(room.join('m'+mid),6000)}catch(e){}
        const scan=(peers,pick)=>ids.forEach(id=>{const o=peers.find(p=>p.peer===id),v=o&&pick(o);if(v){had[id]=1;cb(id,v)}else if(had[id]&&!o)cb(id,null)});
        const un=r?r.onPeers(ch=>scan(ch.peers,o=>o.presence||{}),()=>{}):room.onPeers(ch=>scan(ch.peers,o=>o.presence&&o.presence.m&&o.presence.m.mid===mid?o.presence.m:null),()=>{});
        return{leave(){un&&un();r&&r.leave().catch(()=>{})}}},
      lobbySet(p){room.presence(p).catch(()=>{})},
      async join(mid,opp){let r=null,had=false,un=null;try{r=await late(room.join('m'+mid),6000)}catch(e){}
        if(!r){const st={mid}; // 따로 방을 못 만들면 대기실 상태에 경기 상태를 얹어 주고받는다
          return{set(p){Object.assign(st,p);room.presence({m:Object.assign({},st)}).catch(()=>{})},
            on(cb){un=room.onPeers(ch=>{const o=ch.peers.find(p=>p.peer===opp),m=o&&o.presence&&o.presence.m;if(m&&m.mid===mid){had=true;cb(m)}else if(had&&!o)cb(null)},()=>cb(null))},
            leave(){un&&un();room.presence({m:null}).catch(()=>{})}}}
        return{set(p){r.presence(p).catch(()=>{})},
          on(cb){un=r.onPeers(ch=>{const o=ch.peers.find(p=>p.peer===opp);if(o){had=true;cb(o.presence||{})}else if(had)cb(null)},()=>cb(null))},
          leave(){un&&un();r.leave().catch(()=>{})}}},
      async bump(k,f){if(!db)return;try{const ref=db.doc('rank/'+k),s=await ref.get(),v=f(s.exists?Object.assign({},s.data()):null);if(v)await ref.set(v)}catch(e){}}
    }}

  function mock(){ // 같은 브라우저의 탭끼리 잇는 시험용 통로. lag, jit(ms), drop(0~1)으로 나쁜 회선을 흉내 낸다
    const lag=+QS.get('lag')||0,jit=+QS.get('jit')||0,drop=+QS.get('drop')||0,RK='wolchon-mock-rank';
    const bc=new BroadcastChannel('wolchon-mock'),id='m'+Math.random().toString(36).slice(2,9),peers=new Map(),chans=new Map(),watchers=new Map(),CK='wolchon-mock-chat';let seq=0;
    const chat=()=>{let l=[];try{l=JSON.parse(localStorage.getItem(CK)||'[]')}catch(e){}fireC(l);return l};
    const KK='wolchon-mock-cup',jget=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
    const logs=()=>{const o=jget('wolchon-mock-log',{});fireL(Object.keys(o).sort().map(k=>Object.assign({k},o[k])));return o};
    const cup=()=>{const c=jget(KK,null),o=c&&c.id?jget(KK+'r-'+c.id,{}):{};fireKR(Object.keys(o).map(k=>Object.assign({k},o[k])));fireK(c)};
    const send=m=>{m.from=id;m.seq=++seq;bc.postMessage(m)};
    const lobby=()=>fire([...peers].map(([k,v])=>({id:k,s:v.s})).concat({id,s:Object.assign({},state)}));
    const rank=()=>{let o={};try{o=JSON.parse(localStorage.getItem(RK)||'{}')}catch(e){}fireR(Object.keys(o).map(k=>Object.assign({k},o[k])));return o};
    function recv(m){
      if(m.t==='L'){const o=peers.get(m.from);if(o&&o.seq>m.seq)return;peers.set(m.from,{s:m.s,seq:m.seq,at:Date.now()});lobby()}
      else if(m.t==='X'){peers.delete(m.from);lobby();for(const c of chans.values())if(c.opp===m.from&&c.cb)c.cb(null);for(const w of watchers.values())if(w.ids.includes(m.from))w.cb(m.from,null)}
      else if(m.t==='M'){const w=watchers.get(m.mid);if(w&&w.ids.includes(m.from))w.cb(m.from,m.s);const c=chans.get(m.mid);if(!c||m.from!==c.opp||m.seq<c.rs)return;c.rs=m.seq;c.cb&&c.cb(m.s)}
      else if(m.t==='R')rank();else if(m.t==='C')chat();else if(m.t==='K')cup();else if(m.t==='G')logs()}
    bc.onmessage=e=>{const m=e.data;if(m.from===id||(m.t==='M'&&m.s&&Math.random()<drop))return;setTimeout(()=>recv(m),lag+Math.random()*jit)};
    return{
      async init(){N.id=id;setUp(true,'');
        setInterval(()=>{send({t:'L',s:Object.assign({},state)});const t=Date.now();let ch=false;for(const[k,v]of peers)if(t-v.at>2500){peers.delete(k);ch=true}if(ch)lobby()},700);
        addEventListener('pagehide',()=>send({t:'X'}));rank();chat();cup();logs();lobby();return true},
      chatSend(m){const l=chat();l.push(Object.assign({k:'c'+Date.now()+id},m,{at:Date.now()}));localStorage.setItem(CK,JSON.stringify(l.slice(-60)));send({t:'C'});chat()},
      async watch(mid,ids,cb){watchers.set(mid,{ids,cb});return{leave(){watchers.delete(mid)}}},
      logAdd(mid,r){const o=logs();if(!o[mid]){o[mid]=r;localStorage.setItem('wolchon-mock-log',JSON.stringify(o));send({t:'G'});logs()}},
      cupSet(c){localStorage.setItem(KK,JSON.stringify(c));send({t:'K'});cup();return Promise.resolve()},
      async cupBump(id,k,f){const o=jget(KK+'r-'+id,{}),v=f(o[k]?Object.assign({},o[k]):null);if(v){o[k]=v;localStorage.setItem(KK+'r-'+id,JSON.stringify(o));send({t:'K'});cup()}},
      lobbySet(){send({t:'L',s:Object.assign({},state)});lobby()},
      async join(mid,opp){const c={opp,rs:0,cb:null,s:{}};chans.set(mid,c);
        return{set(p){Object.assign(c.s,p);send({t:'M',mid,s:JSON.parse(JSON.stringify(c.s))})},on(cb){c.cb=cb},leave(){send({t:'M',mid,s:null});chans.delete(mid)}}},
      async bump(k,f){const o=rank(),v=f(o[k]?Object.assign({},o[k]):null);if(v){o[k]=v;localStorage.setItem(RK,JSON.stringify(o));send({t:'R'});rank()}}
    }}

  N.init=async()=>{
    N.kind=QS.has('mock')?'mock':QS.has('off')?'':window.claude&&typeof claude.use==='function'&&!QS.has('fb')?'room':'firebase';
    if(!N.kind)return false;
    T=N.kind==='mock'?mock():N.kind==='room'?croom():fbase();
    try{const ok=await T.init();if(!ok)T=null;return ok}catch(e){T=null;setUp(false,'load');return false}};
  N.lobbySet=p=>{Object.assign(state,p);for(const k in p)if(p[k]==null)delete state[k];if(T)T.lobbySet(p)};
  N.join=(mid,opp)=>T.join(mid,opp);
  N.watch=(mid,ids,cb)=>T.watch(mid,ids,cb);
  N.chatSend=m=>{if(T)T.chatSend(m)};
  N.bump=(k,f)=>T?Promise.resolve(T.bump(k,f)):Promise.resolve();
  N.logAdd=(mid,r)=>{if(T)T.logAdd(mid,r)};
  N.now=()=>Date.now()+off; // 서버 시각에 맞춘 지금
  N.cupSet=c=>T?Promise.resolve().then(()=>T.cupSet(c)):Promise.reject(new Error('offline'));
  N.cupBump=(id,k,f)=>T?Promise.resolve(T.cupBump(id,k,f)):Promise.resolve();
  return N;
})();

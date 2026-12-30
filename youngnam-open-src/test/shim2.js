// Claude 아티팩트의 room/db를 문서에 적힌 모양대로 흉내 낸 시험용 대역
window.NOJOIN=true;
(()=>{
  const bc=new BroadcastChannel('claude-shim'),me='p'+Math.random().toString(36).slice(2,10),rooms=new Map();
  const R=name=>{let r=rooms.get(name);if(!r){r={name,peers:new Map(),mine:null,subs:new Set(),joined:name===''};rooms.set(name,r)}return r};
  const snap=r=>{const l=[];if(r.joined)l.push(Object.freeze({peer:me,by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:Object.freeze(Object.assign({},r.mine||{})),updatedAt:Date.now()}));
    for(const[k,v]of r.peers)l.push(Object.freeze({peer:k,by:null,isMe:false,sameTab:false,kind:'viewer',guest:false,presence:Object.freeze(v.p),updatedAt:v.at}));return Object.freeze(l)};
  const fire=r=>{if(r.pend)return;r.pend=true;requestAnimationFrame(()=>{r.pend=false;const peers=snap(r);for(const f of r.subs)f({peers,joined:[],left:[],updated:[]})})};
  const tell=r=>{if(r.joined)bc.postMessage({room:r.name,peer:me,p:r.mine||{}})};
  bc.onmessage=e=>{const m=e.data;if(m.db)return dbfire();const r=rooms.get(m.room);if(!r)return;
    if(m.gone)r.peers.delete(m.peer);else r.peers.set(m.peer,{p:m.p,at:Date.now()});if(r.joined)fire(r)};
  setInterval(()=>{for(const r of rooms.values()){tell(r);let ch=false;for(const[k,v]of r.peers)if(Date.now()-v.at>2500){r.peers.delete(k);ch=true}if(ch)fire(r)}},600);
  addEventListener('pagehide',()=>{for(const r of rooms.values())if(r.joined)bc.postMessage({room:r.name,peer:me,gone:1})});
  const api=r=>({name:r.name,
    presence(p){r.mine=r.mine||{};for(const k in p)if(p[k]===null)delete r.mine[k];else r.mine[k]=JSON.parse(JSON.stringify(p[k]));tell(r);fire(r);return Promise.resolve()},
    onPeers(f){r.subs.add(f);Promise.resolve().then(()=>fire(r));return()=>r.subs.delete(f)},
    peers:()=>snap(r),connected:()=>true,onConnection(f){Promise.resolve().then(()=>f(true));return()=>{}},
    emit:()=>Promise.resolve(),on:()=>()=>{},
    leave(){bc.postMessage({room:r.name,peer:me,gone:1});r.joined=false;r.subs.clear();rooms.delete(r.name);return Promise.resolve()}});
  const room=Object.assign(api(R('')),{join(n){if(window.NOJOIN||!/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(n))return Promise.reject({code:'invalid_argument'});const r=R(n);r.joined=true;tell(r);return new Promise(ok=>setTimeout(()=>ok(api(r)),50))}});
  const K='claude-shim-db',load=()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')}catch(e){return{}}},subs=new Set();
  const qs=col=>{const o=load(),docs=Object.keys(o).filter(k=>k.startsWith(col+'/')).sort().map(k=>({id:k.slice(col.length+1),exists:true,data:()=>Object.freeze(Object.assign({},o[k])),metadata:{fromCache:false}}));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}}};
  const dbfire=()=>{for(const s of subs)s.f(qs(s.col))};
  const db={doc(p){if(p.split('/').length%2)throw new TypeError('doc path');if(!/^[A-Za-z0-9_\-.~:@+\/]+$/.test(p))throw new TypeError('bad segment '+p);
      return{get:()=>new Promise(ok=>setTimeout(()=>{const o=load();ok({exists:p in o,data:()=>o[p]&&Object.freeze(Object.assign({},o[p]))})},30)),
        set:v=>new Promise(ok=>setTimeout(()=>{const o=load();o[p]=JSON.parse(JSON.stringify(v));localStorage.setItem(K,JSON.stringify(o));bc.postMessage({db:1});dbfire();ok()},30)),
        delete:()=>new Promise(ok=>setTimeout(()=>{const o=load();delete o[p];localStorage.setItem(K,JSON.stringify(o));bc.postMessage({db:1});dbfire();ok()},30))}},
    collection(col){return{onSnapshot(f){const s={col,f};subs.add(s);setTimeout(()=>f(qs(col)),20);return()=>subs.delete(s)}}}};
  window.claude={use:n=>new Promise(ok=>setTimeout(()=>ok(n==='room'?room:n==='db'?db:null),120))};
})();

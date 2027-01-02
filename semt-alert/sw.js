self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// 알림 글: 누가 들어왔는지, 지금 몇 명인지, 누구인지. 명단이 없는 옛 알림은 예전 글 그대로.
function entryText(raw){
 if(raw==='test')return'아이폰 알림 테스트입니다.';
 let m=null;try{m=JSON.parse(raw)}catch(e){}
 if(!m||m.t!=='entry'||typeof m.who!=='string'||!m.who)return'새 선수가 접속했습니다. 터치하면 경기장을 엽니다.';
 const names=(Array.isArray(m.names)?m.names:[]).filter(x=>typeof x==='string'&&x),n=Math.max(+m.n||0,names.length,1),more=n-names.length;
 return`${m.who} 님 접속 · 지금 ${n}명`+(n>1&&names.length?`\n접속 중: ${names.join(', ')}${more>0?` 외 ${more}명`:''}`:'')
}
self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('S.E.M.T 테니스',{body:entryText(event.data?event.data.text():''),tag:'semt-entry',renotify:true}))
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(clients.openWindow(new URL('../semt-arena.html',self.location.href).href))
});

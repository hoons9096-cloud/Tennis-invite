self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('S.E.M.T 테니스',{body:event.data?.text()==='test'?'아이폰 알림 테스트입니다.':'새 선수가 접속했습니다. 터치하면 경기장을 엽니다.',tag:'semt-entry',renotify:true}))
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(clients.openWindow(new URL('../semt-arena.html',self.location.href).href))
});
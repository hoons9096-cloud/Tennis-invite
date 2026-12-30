// 실제 서버와 같은 상황: 게임 자리는 열려 있고, 대회 설정 자리는 규칙이 없거나(읽기도 막힘) 쓰기가 막혀 있다
const FirebaseServer = require(process.env.FB_SERVER || 'firebase-server');
const s = new FirebaseServer(5002, 'localhost', {});
s.setRules({rules:{'.read':false,'.write':false,'p1-open':{'.read':true,'.write':true},'p2-open':{'.read':true,'.write':true},'p2-cup':{'.read':true,'.write':false}}});
console.log('rules fb server on 5002');

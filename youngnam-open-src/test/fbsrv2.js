const FirebaseServer = require(process.env.FB_SERVER || 'firebase-server');
const s = new FirebaseServer(5001, 'localhost', {});
s.setRules({rules:{'.read':false,'.write':false}});
console.log('locked fb server on 5001');

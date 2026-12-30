const FirebaseServer = require(process.env.FB_SERVER || 'firebase-server');
const s = new FirebaseServer(5000, 'localhost', {});
console.log('fb server on 5000');

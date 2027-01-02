const {onValueCreated}=require('firebase-functions/v2/database');
const {onRequest}=require('firebase-functions/v2/https');
const {defineSecret}=require('firebase-functions/params');
const {initializeApp}=require('firebase-admin/app');
const {getDatabase}=require('firebase-admin/database');
const crypto=require('node:crypto'),push=require('web-push'),roster=require('./roster');
const region='asia-southeast1',instance='tennis-score-a3654-default-rtdb';
initializeApp({databaseURL:'https://'+instance+'.'+region+'.firebasedatabase.app'});
const cfg=defineSecret('SEMT_DEVICE_V1'),opts={region,secrets:[cfg],maxInstances:1,concurrency:1,timeoutSeconds:30};
const slot=c=>getDatabase().ref('semtDevices/'+c.slot);
function seal(c,v){
 const iv=crypto.randomBytes(12),a=crypto.createCipheriv('aes-256-gcm',Buffer.from(c.key,'hex'),iv);
 return Buffer.concat([iv,a.update(JSON.stringify(v)),a.final(),a.getAuthTag()]).toString('base64')
}
function open(c,v){
 const b=Buffer.from(v,'base64'),a=crypto.createDecipheriv('aes-256-gcm',Buffer.from(c.key,'hex'),b.subarray(0,12));
 a.setAuthTag(b.subarray(-16));return JSON.parse(Buffer.concat([a.update(b.subarray(12,-16)),a.final()]).toString())
}
function send(c,s,msg){return push.sendNotification(s,msg,{TTL:90,timeout:8000,vapidDetails:{subject:'https://hoons9096-cloud.github.io/Tennis-invite/',...c.keys}})}
exports.semtPair=onRequest({...opts,cors:['https://hoons9096-cloud.github.io'],invoker:'public'},async(req,res)=>{
 res.set('Cache-Control','no-store');
 if(req.method!=='POST'||!req.is('application/json'))return res.sendStatus(405);
 const c=JSON.parse(cfg.value()),{code,subscription:s,owner}=req.body||{};
 if(!c.code||code!==c.code)return res.sendStatus(403);
 if(typeof owner!=='string'||!owner.trim()||owner.length>24||!/^https:\/\/web\.push\.apple\.com\/[a-zA-Z0-9_./%=-]+$/.test(s?.endpoint)||!s.keys?.auth||!s.keys?.p256dh||JSON.stringify(s).length>4096)return res.sendStatus(400);
 const ref=slot(c),prev=(await ref.get()).val();
 if(prev&&open(c,prev).s.endpoint!==s.endpoint)return res.sendStatus(409);
 try{await send(c,s,'test')}catch{return res.sendStatus(502)}
 await ref.set(seal(c,{owner:owner.trim().toLowerCase(),s}));
 return res.json({ok:true})
});
const seen=new Map();let last=0;
exports.semtEntry=onValueCreated({...opts,instance,ref:'/youngnam-open/semt-open/lobby/{player}/nm'},async e=>{
 const name=e.data.val(),now=Date.now();
 if(typeof name!=='string'||!name.trim()||now-Date.parse(e.time)>90000||now-last<5000)return;
 const c=JSON.parse(cfg.value()),v=(await slot(c).get()).val();if(!v)return;
 const {owner,s}=open(c,v),k=name.trim().toLowerCase();
 for(const [id,t] of seen)if(now-t>90000)seen.delete(id);
 if(k===owner||seen.has(k))return;
 last=now;seen.set(k,now);
 let msg='entry'; // 접속자 명단을 못 읽으면 예전처럼 접속 사실만 알린다
 try{msg=JSON.stringify(roster((await getDatabase().ref('youngnam-open/semt-open/lobby').get()).val(),name))}catch(err){console.error('Lobby read failed')}
 try{await send(c,s,msg)}catch(err){console.error('Push status',err.statusCode||'network')}
});
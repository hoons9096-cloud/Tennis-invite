const {onValueCreated}=require('firebase-functions/v2/database');
const {defineSecret}=require('firebase-functions/params');
const push=require('web-push');
const cfg=defineSecret('SEMT_OWNER_PUSH');
exports.semtEntry=onValueCreated({
 region:'asia-southeast1',instance:'tennis-score-a3654-default-rtdb',
 ref:'/youngnam-open/semt-open/lobby/{player}/nm',secrets:[cfg],maxInstances:1,concurrency:1
},async e=>{
 const name=e.data.val();
 if(typeof name!=='string'||!name.trim()||Date.now()-Date.parse(e.time)>90000)return;
 const {owner,subscription,keys}=JSON.parse(cfg.value());
 if(name.trim().toLowerCase()===owner.trim().toLowerCase())return;
 if(!allow(name.trim().toLowerCase(),Date.now()))return;
 try{await push.sendNotification(subscription,'entry',{TTL:90,vapidDetails:{subject:'https://hoons9096-cloud.github.io/Tennis-invite/',...keys}})}
 catch(err){console.error('Push status',err.statusCode||'network')}
});
const seen=new Map();let last=0;
function allow(name,now){
 for(const [k,t] of seen)if(now-t>90000)seen.delete(k);
 if(seen.has(name)||now-last<5000)return false;
 seen.set(name,now);last=now;return true
}
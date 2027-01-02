// 알림에 넣을 내용: 방금 들어온 사람, 지금 접속자 수와 이름.
// 같은 이름으로 여러 화면을 연 사람은 한 명으로 세고, 방금 들어온 사람을 맨 앞에 둔다.
const clean=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,12):'';
module.exports=function roster(lobby,name){
 const who=clean(name),names=who?[who]:[],has=new Set(who?[who.toLowerCase()]:[]);
 for(const p of Object.values(lobby&&typeof lobby==='object'?lobby:{})){const n=clean(p&&p.nm),k=n.toLowerCase();if(n&&!has.has(k)){has.add(k);names.push(n)}}
 return{t:'entry',who,n:names.length,names:names.slice(0,10)}
};

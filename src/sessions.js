(function(root){
 function list(events){const ended=new Set(),seen=new Set(),sessions=[];for(const event of events||[]){const id=event.sessionId||event.id;if(event.status==='closed'){ended.add(event.rootId||id);continue;}if(ended.has(event.rootId||id)||seen.has(id))continue;seen.add(id);sessions.push(event);}return sessions;}
 function reaction(events,{busy=false,approval=false}={}){
  if(approval)return {status:'waiting',key:'approval'};
  if(busy)return {status:'thinking',key:'chat-busy'};
  const sessions=list(events),real=sessions.filter(event=>!event.demo),candidates=real.length?real:sessions;
  const event=candidates.find(event=>event.status==='waiting')||candidates.find(event=>event.status==='working')||candidates[0];
  return {status:event?.status||'idle',key:event?(event.sessionId||event.id)+':'+event.status:'idle'};
 }
 const exports={list,reaction};if(typeof module!=='undefined')module.exports=exports;else root.AuraSessions=exports;
})(globalThis);

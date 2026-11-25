(function(root){
 function list(events){const ended=new Set(),seen=new Set(),sessions=[];for(const event of events||[]){const id=event.sessionId||event.id;if(event.status==='closed'){ended.add(event.rootId||id);continue;}if(ended.has(event.rootId||id)||seen.has(id))continue;seen.add(id);sessions.push(event);}return sessions;}
 function foreground(events){
  const sessions=list(events),real=sessions.filter(event=>!event.demo),candidates=real.length?real:sessions;
  return candidates.find(event=>event.status==='waiting')||candidates.find(event=>event.status==='working')||candidates[0];
 }
 function compact(events,{busy=false,approval=false,media=null}={}){
  const activity=foreground(events);
  if(approval)return {mode:'approval',activity};
  if(busy)return {mode:'thinking',activity};
  if(activity&&['working','waiting'].includes(activity.status))return {mode:'activity',activity};
  if(media?.available!==false&&typeof media?.title==='string'&&media.title.trim())return {mode:'media',activity,media};
  return {mode:activity?'activity':'idle',activity};
 }
 function reaction(events,{busy=false,approval=false}={}){
  if(approval)return {status:'waiting',key:'approval'};
  if(busy)return {status:'thinking',key:'chat-busy'};
  const event=foreground(events);
  return {status:event?.status||'idle',key:event?(event.sessionId||event.id)+':'+event.status:'idle'};
 }
 function secondary(summary,focus,now=Date.now()){
  return summary.mode==='media'&&Number.isFinite(focus?.until)&&focus.until>now?{mode:'focus',until:focus.until}:null;
 }
 const exports={list,reaction,compact,secondary};if(typeof module!=='undefined')module.exports=exports;else root.AuraSessions=exports;
})(globalThis);

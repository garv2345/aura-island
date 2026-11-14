(function(root){
 function list(events){const ended=new Set(),seen=new Set(),sessions=[];for(const event of events||[]){const id=event.sessionId||event.id;if(event.status==='closed'){ended.add(event.rootId||id);continue;}if(ended.has(event.rootId||id)||seen.has(id))continue;seen.add(id);sessions.push(event);}return sessions;}
 const exports={list};if(typeof module!=='undefined')module.exports=exports;else root.AuraSessions=exports;
})(globalThis);

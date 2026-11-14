const crypto=require('node:crypto');
class Approvals{
 constructor({onChange=()=>{},timeout=120000}={}){this.items=new Map();this.onChange=onChange;this.timeout=timeout;}
 list(){return [...this.items.values()].map(({id,event,expires})=>({id,event,expires}));}
 begin(event,respond){
  if(this.items.size>=8)throw new Error('Too many pending approval requests. Use the source agent.');
  const id=crypto.randomUUID(),expires=Date.now()+this.timeout;
  const finish=decision=>{const item=this.items.get(id);if(!item)return false;clearTimeout(item.timer);this.items.delete(id);respond({decision});this.onChange(this.list());return true;};
  const timer=setTimeout(()=>finish('defer'),this.timeout);timer.unref?.();this.items.set(id,{id,event,expires,timer,finish});this.onChange(this.list());return {id,cancel:()=>finish('defer')};
 }
 resolve(id,decision){if(!['allow','deny'].includes(decision))throw new Error('Choose Allow or Deny.');const item=this.items.get(id);if(!item)throw new Error('This request expired or was already answered.');return item.finish(decision);}
 close(){for(const item of [...this.items.values()])item.finish('defer');}
}
module.exports={Approvals};

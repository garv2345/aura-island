'use strict';
const {spawn}=require('node:child_process'),path=require('node:path');
const ACTIONS=new Set(['play','next','previous','louder','quieter','mute','ping']);
class MediaKeys {
  constructor({spawnImpl=spawn,timeout=3000}={}){this.spawn=spawnImpl;this.timeout=timeout;this.child=null;this.ready=null;this.pending=new Map();this.sequence=0;this.generation=0;this.closed=false;this.cancelStart=null;}
  start(){
    if(this.closed)return Promise.reject(new Error('Media controls are closed.'));
    if(this.ready)return this.ready;
    const generation=++this.generation;
    this.ready=new Promise((resolve,reject)=>{
      const exe=path.join(__dirname,'native','AuraMediaKeys.exe').replace(/app\.asar([\\/])/,'app.asar.unpacked$1');
      let child,settled=false,buffer='';
      const fail=()=>{
        if(generation!==this.generation)return;
        clearTimeout(timer);this.generation++;this.ready=null;this.child=null;
        if(!settled){settled=true;reject(new Error('Windows media controls are unavailable.'));}
        for(const entry of this.pending.values()){clearTimeout(entry.timer);entry.reject(new Error('The media command was interrupted. Try again.'));}this.pending.clear();
        if(child&&!child.killed)child.kill();
      };
      const timer=setTimeout(fail,this.timeout);
      this.cancelStart=()=>{clearTimeout(timer);if(!settled){settled=true;reject(new Error('Media controls closed.'));}};
      try{child=this.spawn(exe,[String(process.pid)],{windowsHide:true,stdio:['pipe','pipe','pipe']});this.child=child;}catch{fail();return;}
      child.stdout.setEncoding('utf8');
      child.stdout.on('data',chunk=>{
        if(generation!==this.generation)return;buffer+=chunk;if(buffer.length>10000){fail();return;}
        let at;while((at=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,at);buffer=buffer.slice(at+1);let message;try{message=JSON.parse(line);}catch{fail();return;}
          if(message.ready===true&&!settled){settled=true;clearTimeout(timer);resolve();}
          else if(Number.isSafeInteger(message.id)){const entry=this.pending.get(message.id);if(entry){this.pending.delete(message.id);clearTimeout(entry.timer);message.ok===true?entry.resolve(true):entry.reject(new Error('Windows rejected the media command.'));}}
        }
      });
      child.stderr.on('data',()=>{});child.stdin.on('error',fail);child.on('error',fail);child.on('exit',fail);
    });
    const startup=this.ready;startup.catch(()=>{if(this.ready===startup)this.ready=null;});return startup;
  }
  async send(action){
    if(!ACTIONS.has(action))throw new Error('Unknown media action');
    await this.start();
    return new Promise((resolve,reject)=>{
      const id=++this.sequence;
      const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error('Windows did not acknowledge the media command.'));},this.timeout);
      this.pending.set(id,{resolve,reject,timer});
      try{this.child.stdin.write(id+' '+action+'\n');}catch{this.pending.delete(id);clearTimeout(timer);reject(new Error('The media command could not be sent.'));}
    });
  }
  close(){this.closed=true;this.cancelStart?.();this.cancelStart=null;const child=this.child;this.child=null;this.ready=null;this.generation++;if(child&&!child.killed)child.kill();for(const entry of this.pending.values()){clearTimeout(entry.timer);entry.reject(new Error('Media controls closed.'));}this.pending.clear();}
}
module.exports={MediaKeys};

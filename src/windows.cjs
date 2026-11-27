const {spawn}=require('node:child_process');const path=require('node:path');
class WindowsBridge{
  constructor(onData,{spawnImpl=spawn}={}){this.spawn=spawnImpl;this.onData=onData;this.child=null;this.key='';this.state={};}
  configure(flags){const key=JSON.stringify(flags);if(key===this.key)return;this.stop();this.key=key;if(!flags.windows&&!flags.media&&!flags.system)return;
    const child=this.spawn(path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'windows-watch.ps1').replace(/app\.asar([\\/])/,'app.asar.unpacked$1'),'-OwnerId',String(process.pid),'-WatchWindows',flags.windows?'1':'0','-ReadMedia',flags.media?'1':'0','-ReadSystem',flags.system?'1':'0','-ReadBluetoothBattery',flags.battery?'1':'0'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
    this.child=child;let buffer='';child.stdout.on('data',c=>{if(this.child!==child)return;buffer+=c;if(buffer.length>100000){this.stop();return;}let at;while((at=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,at);buffer=buffer.slice(at+1);try{const data=JSON.parse(line);Object.assign(this.state,data);this.onData(data);}catch{}}});child.stderr.on('data',()=>{});child.on('error',()=>{if(this.child!==child)return;this.state.error='Windows helper unavailable';this.onData({nativeError:true});});child.on('exit',()=>{if(this.child===child)this.child=null;});
  }
  stop(){const child=this.child;this.child=null;this.key='';if(child&&!child.killed)child.kill();}
}
module.exports={WindowsBridge};

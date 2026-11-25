'use strict';
function newer(candidate,current){
 if(!/^\d+\.\d+\.\d+$/.test(candidate||''))return false;
 const a=candidate.split('.').map(Number),b=current.split('.').map(Number);
 for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return false;
}
class Updates{
 constructor({version,enabled,load=()=>require('electron-updater').autoUpdater,onChange=()=>{},beforeInstall=async()=>{}}){
  this.load=load;this.onChange=onChange;this.beforeInstall=beforeInstall;this.client=null;this.checking=null;this.downloading=null;this.startupTimer=null;
  this.state={currentVersion:version,status:enabled?'idle':'unsupported',version:'',percent:0,supported:!!enabled,message:enabled?'Check for a newer Aura release.':'Install Aura with the Windows setup program to use in-app updates.'};
 }
 snapshot(){return {...this.state};}
 set(changes){const next={...this.state,...changes};if(JSON.stringify(next)===JSON.stringify(this.state))return;this.state=next;this.onChange(this.snapshot());}
 getClient(){
  if(this.client)return this.client;
  const c=this.load();this.client=c;c.autoDownload=false;c.autoInstallOnAppQuit=false;c.allowPrerelease=false;c.allowDowngrade=false;c.disableWebInstaller=true;c.logger=null;
  c.on('update-available',info=>{if(this.state.status==='downloaded')return;if(!newer(info.version,this.state.currentVersion)){this.set({status:'current',version:'',percent:0,message:'You have the latest published version.'});return;}this.set({status:'available',version:info.version,percent:0,message:'Aura '+info.version+' is available.'});});
  c.on('update-not-available',()=>{if(this.state.status!=='downloaded')this.set({status:'current',version:'',percent:0,message:'You have the latest published version.'});});
  c.on('download-progress',p=>{if(this.state.status==='downloading'&&Number.isFinite(p.percent))this.set({percent:Math.max(0,Math.min(100,Math.floor(p.percent)))});});
  c.on('update-downloaded',info=>{if(this.state.status==='downloading'&&newer(info.version,this.state.currentVersion)&&info.version===this.state.version)this.set({status:'downloaded',percent:100,message:'Aura '+info.version+' is ready. Restart when you are ready.'});});
  c.on('error',()=>{if(!['downloaded','unsupported'].includes(this.state.status))this.fail(this.state.status==='downloading'?'download':this.state.status==='installing'?'install':'check');});
  return c;
 }
 fail(phase){this.set({status:'error',percent:0,message:phase==='download'?'The download could not be verified or completed. Check your connection and retry.':phase==='install'?'The installer could not start. Check for updates and try again.':'Could not check for updates. Check your connection and try again.'});return this.snapshot();}
 check(){
  if(!this.state.supported||['downloading','downloaded','installing'].includes(this.state.status))return Promise.resolve(this.snapshot());
  if(this.checking)return this.checking;
  this.set({status:'checking',message:'Checking for updates…',percent:0});
  this.checking=Promise.resolve().then(()=>this.getClient().checkForUpdates()).then(()=>this.snapshot()).catch(()=>this.fail('check')).finally(()=>{this.checking=null;});return this.checking;
 }
 download(){
  if(this.downloading)return this.downloading;
  if(this.state.status==='downloaded')return Promise.resolve(this.snapshot());
  if(this.state.status!=='available')return Promise.reject(new Error('Check for an available update first.'));
  this.set({status:'downloading',percent:0,message:'Downloading Aura '+this.state.version+'…'});
  this.downloading=Promise.resolve().then(()=>this.getClient().downloadUpdate()).then(()=>this.snapshot()).catch(()=>this.fail('download')).finally(()=>{this.downloading=null;});return this.downloading;
 }
 async install(){
  if(this.state.status==='installing')return this.snapshot();
  if(this.state.status!=='downloaded')throw new Error('Download and verify an update before installing.');
  this.set({status:'installing',message:'Saving notes and starting the update…'});
  try{await this.beforeInstall();}catch{this.set({status:'downloaded',message:'Could not save open notes. Try again before restarting.'});return this.snapshot();}
  try{this.getClient().quitAndInstall(true,true);}catch{return this.fail('install');}return this.snapshot();
 }
 scheduleStartup(shouldCheck){if(!this.state.supported||this.startupTimer)return;this.startupTimer=setTimeout(()=>{this.startupTimer=null;if(shouldCheck())this.check();},45000);this.startupTimer.unref?.();}
 dispose(){clearTimeout(this.startupTimer);this.startupTimer=null;}
}
module.exports={Updates,newer};

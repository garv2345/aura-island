// Isolated state/DOM checks. No screenshots, screen capture, or real account data.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'aura-state-audit-')));process.argv.push('--smoke-profile');
require('../src/windows.cjs').WindowsBridge=class{configure(){}stop(){}};
require('../src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
require('../src/codex.cjs').Codex=class{async rateLimits(){return {available:true,rateLimits:{limitId:'codex',primary:{usedPercent:85,windowDurationMins:300,resetsAt:Math.floor(Date.now()/1000)+3600}}};}stop(){}};
let main,settings;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
app.on('browser-window-created',(_,win)=>{if(!main){main=win;win.webContents.once('did-finish-load',()=>audit().catch(error=>{console.error(error);app.exit(1);}));}else settings=win;});
require('../src/main.cjs');
async function audit(){
 const js=(code,win=main)=>win.webContents.executeJavaScript(code,true);
 await sleep(600);await js("window.aura.settings({notifications:false})");await js("chatOutcome='done';expand(false)");
 const connection=await js('window.aura.connection()');
 const post=status=>fetch(connection.endpoint,{method:'POST',headers:{Authorization:'Bearer '+connection.token,'Content-Type':'application/json'},body:JSON.stringify({id:'fixture-codex',sessionId:'fixture-codex',agent:'Fixture Codex',status,title:'Local connection fixture',countsTask:false})});
 for(const [status,mood]of [['working','focus'],['waiting','curious'],['done','happy']]){assert.equal((await post(status)).status,200);await sleep(90);assert.equal(await js('AuraRobo.diagnostics().baseMood'),mood);}
 const statusUrl=connection.endpoint.replace('/event','/status');assert.equal((await fetch(statusUrl)).status,401);const health=await (await fetch(statusUrl,{headers:{Authorization:'Bearer '+connection.token}})).json();assert.equal(health.events,3);assert.equal(health.lastAgent,'Fixture Codex');assert(!('activities' in health));
 await js("window.aura.openSettings('settings')");for(let i=0;i<50&&(!settings||settings.webContents.isLoading());i++)await sleep(100);assert(settings);await sleep(400);
 assert.equal(await js("document.querySelectorAll('.sidebar-group').length",settings),3);assert(await js("document.querySelector('.sidebar-brand').textContent.includes('Aura Island')",settings));assert(await js("document.querySelector('.sidebar-footer .sidebar-profile')!==null",settings));
 assert.equal(await js("document.querySelector('[data-view=settings][aria-current=page]')!==null",settings),true);
 assert.equal(await js("document.querySelectorAll('[data-pref=usageWarning]').length",settings),4);
 assert(await js("document.querySelector('[data-pref-toggle=bluetoothBatteryWarning]')!==null",settings));
 await js('window.aura.usageRefresh()',settings);await sleep(200);assert.equal(await js('state.usageState.status',settings),'ready');assert(await js("document.querySelector('#page').textContent.includes('85% used')",settings));
 const geometry=await js("(()=>{const a=document.querySelector('.sidebar-brand').getBoundingClientRect(),b=document.querySelector('.sidebar-footer').getBoundingClientRect();return a.bottom<b.top&&b.bottom<=innerHeight+1;})()",settings);assert(geometry,'Sidebar header/footer overlap');
 console.log('STATE/SETTINGS PASS: external events change the outer face after chat; authenticated event counters; grouped sidebar; usage controls; native battery controls. No captures taken.');app.exit(0);
}

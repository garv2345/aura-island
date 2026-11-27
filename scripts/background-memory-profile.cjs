// Real helper private-memory comparison in an isolated profile. No captures.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'aura-bg-profile-')));process.argv.push('--smoke-profile');
const run=promisify(execFile),Real=require('../src/windows.cjs').WindowsBridge,RealKeys=require('../src/media-keys.cjs').MediaKeys;let bridge,keys,main;
require('../src/windows.cjs').WindowsBridge=class extends Real{constructor(...args){super(...args);bridge=this;}};
require('../src/media-keys.cjs').MediaKeys=class extends RealKeys{constructor(...args){super(...args);keys=this;}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),js=code=>main.webContents.executeJavaScript(code,true);
async function sample(label){const ids=[...app.getAppMetrics().map(p=>p.pid),bridge.child?.pid,keys.child?.pid].filter(Number.isSafeInteger);const r=await run(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',`@(Get-Process -Id ${ids.join(',')} -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{pid=$_.Id;name=$_.ProcessName;privateBytes=$_.PrivateMemorySize64;workingSetBytes=$_.WorkingSet64} }) | ConvertTo-Json -Compress`],{windowsHide:true});const processes=JSON.parse(r.stdout),rows=Array.isArray(processes)?processes:[processes];return {label,privateMiB:rows.reduce((a,p)=>a+p.privateBytes,0)/1048576,workingSetMiB:rows.reduce((a,p)=>a+p.workingSetBytes,0)/1048576,windowsHelperRunning:!!bridge.child,processes:rows};}
app.on('browser-window-created',(_,win)=>{if(main)return;main=win;win.webContents.once('did-finish-load',()=>audit().catch(e=>{console.error(e);app.exit(1);}));});require('../src/main.cjs');
async function audit(){
 await sleep(700);await js("for(const type of ['mouseenter','mouseleave'])document.addEventListener(type,e=>{if(e.isTrusted)e.stopImmediatePropagation();},true);window.aura.settings({openOnHover:false,notifications:false,startupAnimation:false,backgroundMode:'live'})");await sleep(20000);assert(bridge.child);const live=await sample('Live collapsed after 20s');
 await js("window.aura.settings({backgroundMode:'onDemand'})");await sleep(20000);assert.equal(bridge.child,null);const saver=await sample('Memory Saver collapsed after 20s');
 await js('expand(true)');await sleep(2000);assert(bridge.child,'Opening resumes real helper');await js('expand(false)');await sleep(1200);assert.equal(bridge.child,null,'Collapsing stops real helper again');
 const result={live,saver,privateReductionMiB:live.privateMiB-saver.privateMiB};fs.writeFileSync(path.join(__dirname,'../test-output/background-memory-profile.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));app.exit(0);
}

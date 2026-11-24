// Isolated native mouse-policy/renderer/IPC verification. No screen capture.
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'aura-pointer-audit-'));
app.setPath('userData',profile);process.argv.push('--smoke-profile');
require('../src/windows.cjs').WindowsBridge=class{configure(){}stop(){}};
require('../src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
const ignored=new WeakMap(),original=BrowserWindow.prototype.setIgnoreMouseEvents;
BrowserWindow.prototype.setIgnoreMouseEvents=function(value,options){ignored.set(this,value);return original.call(this,value,options);};
let main,settings;const sleep=ms=>new Promise(r=>setTimeout(r,ms)),js=(code,win=main)=>win.webContents.executeJavaScript(code,true);
async function waitFor(code){for(let i=0;i<60;i++){if(await js(code))return;await sleep(30);}throw Error('Fixture did not settle: '+code);}
app.on('browser-window-created',(_,win)=>{if(!main){main=win;win.webContents.once('did-finish-load',()=>audit().catch(e=>{console.error(e);app.exit(1);}));}else settings=win;});
require('../src/main.cjs');
async function audit(){
 await sleep(500);await js("for(const type of ['mouseenter','mouseleave'])document.addEventListener(type,event=>{if(event.isTrusted)event.stopImmediatePropagation();},true)");await js('window.aura.settings({clickThroughCollapsed:true,openOnHover:false,notifications:false,startupAnimation:false})');
 assert.equal(await js('state.settings.openOnHover'),false);assert.equal(ignored.get(main),true);
 await js("document.querySelector('#island').dispatchEvent(new MouseEvent('mouseenter'))");await sleep(350);
 assert.equal(await js('isOpen'),false,'Hover must not open a click-through notch');assert.equal(ignored.get(main),true);
 await js('window.aura.interact(true)');assert.equal(ignored.get(main),true,'Native policy must reject collapsed capture');
 await js('expand(true);');await sleep(120);await js('window.aura.interact(true)');assert.equal(ignored.get(main),false,'Expanded controls must accept clicks');
 await js('expand(false)');await sleep(50);assert.equal(ignored.get(main),true,'Collapsing must release capture immediately');await sleep(1500);
 await js('window.aura.interact(true)');assert.equal(ignored.get(main),true);
 await js('window.aura.settings({clickThroughCollapsed:true,openOnHover:true})');assert.equal(await js('state.settings.openOnHover'),true);
 await js("document.querySelector('#island').dispatchEvent(new MouseEvent('mouseleave'));document.querySelector('#island').dispatchEvent(new MouseEvent('mouseenter'))");
 await sleep(250);assert.equal(await js('isOpen'),false);assert.equal(ignored.get(main),true,'Quick tab clicks must pass through during the hover delay');
 await waitFor('isOpen');await sleep(70);assert.equal(await js('isOpen'),true,'Deliberate hover must open even with click-through enabled');assert.equal(ignored.get(main),false,'Opened controls must accept clicks');
 await js('expand(false)');await sleep(50);assert.equal(ignored.get(main),true);
 await js("document.querySelector('#island').dispatchEvent(new MouseEvent('mouseleave'));document.querySelector('#island').dispatchEvent(new MouseEvent('mouseenter'));document.querySelector('#island').dispatchEvent(new MouseEvent('mouseleave'))");
 await sleep(1600);assert.equal(await js('isOpen'),false,'Passing across the notch must not open it');assert.equal(ignored.get(main),true);
 const connection=await js('window.aura.connection()');
 const pending=fetch(connection.endpoint.replace('/event','/approval'),{method:'POST',headers:{Authorization:'Bearer '+connection.token,'Content-Type':'application/json'},body:JSON.stringify({id:'pointer-permission',hook:'PermissionRequest',agent:'Pointer fixture',status:'waiting',title:'Original permission fixture',detail:'Test only; no action executes.'})});
 await waitFor('state.approvals.length===1');await js('window.aura.interact(true)');assert.equal(ignored.get(main),false,'Permission buttons must still accept clicks');
 await js("window.aura.approvalDecision({id:state.approvals[0].id,decision:'deny'})");assert.equal((await (await pending).json()).decision,'deny');
 await sleep(100);assert.equal(ignored.get(main),true,'Answering a permission restores click-through');
 await js("window.aura.openSettings('settings')");for(let i=0;i<60&&(!settings||settings.webContents.isLoading());i++)await sleep(50);assert(settings);await sleep(200);
 assert.equal(await js("document.querySelector('[data-pref-toggle=clickThroughCollapsed]').checked",settings),true);
 await js('window.aura.settings({clickThroughCollapsed:false,openOnHover:true})');
 await js("document.querySelector('#island').dispatchEvent(new MouseEvent('mouseleave'));document.querySelector('#island').dispatchEvent(new MouseEvent('mouseenter'))");
 await sleep(400);assert.equal(await js('isOpen'),true,'Ordinary hover opening remains available when click-through is off');
 await js('window.aura.settings({clickThroughCollapsed:true})');await js('expand(false)');await sleep(1500);
 const saved=JSON.parse(fs.readFileSync(path.join(profile,'settings.json'),'utf8'));assert.equal(saved.clickThroughCollapsed,true);assert.equal(saved.openOnHover,true);
 console.log('CLICK-THROUGH PASS: collapsed native window ignores clicks; quick pointer passes remain click-through; deliberate hover opens with interactive controls; collapse releases capture; permissions remain clickable and restore pass-through; legacy hover and persisted settings verified. No captures taken.');app.exit(0);
}

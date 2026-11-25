// Measures layout and spring state only. No screen captures.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'aura-morph-audit-')));process.argv.push('--smoke-profile');
require(root+'/src/windows.cjs').WindowsBridge=class{configure(){}stop(){}};
require(root+'/src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
let main;const sleep=ms=>new Promise(r=>setTimeout(r,ms)),js=code=>main.webContents.executeJavaScript(code,true);
app.on('browser-window-created',(_,win)=>{if(!main){main=win;win.webContents.once('did-finish-load',()=>audit().catch(e=>{console.error(e);app.exit(1);}));}});
require(root+'/src/main.cjs');
async function audit(){
 await sleep(600);await js("for(const type of ['mouseenter','mouseleave'])document.addEventListener(type,event=>{if(event.isTrusted)event.stopImmediatePropagation();},true);window.aura.settings({notifications:false,startupAnimation:false,openOnHover:true,appAnimations:true,performance:'smooth',animationSpeed:'normal',clickThroughCollapsed:true})");await sleep(700);
 const samples=await js(`(async()=>{await expand(true);const rows=[];await new Promise(resolve=>{const start=performance.now();function sample(){const s=motion.snapshot(),p=document.querySelector('#page').getBoundingClientRect();rows.push({t:performance.now()-start,w:s.axes.width.value,h:s.axes.height.value,pw:p.width,reveal:+getComputedStyle(document.querySelector('#workspace')).opacity});if(performance.now()-start<900)requestAnimationFrame(sample);else resolve();}requestAnimationFrame(sample);});return rows;})()`);
 assert(samples[0].h>0,'Height must move on first frame without a staged timer');assert(samples.some(s=>s.h>20&&s.w<700),'Width and height must morph together');
 assert(samples.every(s=>Math.abs(s.pw-740)<1),'Page layout must stay at full width throughout expansion');
 assert(samples.some(s=>s.reveal>0&&s.reveal<1),'Content must reveal gradually');assert.equal(await js('motion.snapshot().active'),false,'Spring stops when settled');
 await js('expand(false)');await sleep(110);assert.equal(await js("document.querySelector('#island').classList.contains('open')"),true,'Retain layout during closing');assert.equal(await js("document.querySelector('#workspace').inert"),true);
 const reversed=await js('(async()=>{const before=motion.snapshot();await expand(true);return {before,after:motion.snapshot()};})()');
 assert.equal(reversed.before.axes.width.value,reversed.after.axes.width.value,'Reversal must not snap position');assert.equal(reversed.before.axes.width.velocity,reversed.after.axes.width.velocity,'Reversal keeps velocity');
 await sleep(1000);assert.equal(await js('isOpen'),true);assert.equal(await js("document.querySelector('#workspace').inert"),false);
 await js('expand(false)');await sleep(1000);assert.equal(await js("document.querySelector('#island').classList.contains('open')"),false);
 await js('window.aura.settings({appAnimations:false})');await js('expand(true)');assert.equal(await js('motion.snapshot().active'),false);assert.equal(await js('motion.snapshot().axes.height.value'),158);await js('expand(false)');assert.equal(await js('motion.snapshot().axes.height.value'),0);
 await js('window.aura.settings({appAnimations:true})');main.webContents.debugger.attach('1.3');await main.webContents.debugger.sendCommand('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await js('expand(true)');assert.equal(await js('motion.snapshot().active'),false);main.webContents.debugger.detach();
 console.log('HOVER MOTION PASS: simultaneous spring axes; stable page width; gradual reveal; interruption preserves position/velocity; closing layout and inert controls; idle stops; disabled/reduced motion. No captures taken.');app.exit(0);
}


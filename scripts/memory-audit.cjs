// Isolated real Electron DOM/IPC checks. No screenshots or account/network requests.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'aura-memory-audit-')));process.argv.push('--smoke-profile');
let main,native;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
require('../src/windows.cjs').WindowsBridge=class{constructor(onData){this.onData=onData;native=this;}configure(){}stop(){}};
require('../src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
require('../src/lyrics.cjs').Lyrics=class{get(){return Promise.resolve({lines:Array.from({length:400},(_,i)=>({at:i*3,text:'Original fixture lyric number '+i})),source:'Local test'});}};
const sample=(position=9,playing=true)=>({available:true,sourceApp:'Spotify.exe',title:'Memory lifecycle fixture',artist:'Aura test',duration:1200,position,playing,color:'#7465b7',sampledAt:Date.now()});
const js=code=>main.webContents.executeJavaScript(code,true).catch(error=>{console.error("Failed fixture expression:",code);throw error;});
app.on('browser-window-created',(_,win)=>{if(main)return;main=win;main.webContents.on('console-message',event=>{if(event.level==='error')console.error(event.message);});main.webContents.once('did-finish-load',()=>audit().catch(e=>{console.error(e);app.exit(1);}));});
require('../src/main.cjs');
async function audit(){
 await sleep(600);await js("settings({notifications:false,openOnHover:false,startupAnimation:false,lyrics:true,dancing:true,musicAmbient:true})");
 native.onData({media:sample()});await js("navigate('music');AuraRobo.setActivity('idle')");await sleep(500);
 assert.equal(await js('AuraCustomizationClient.diagnostics().lyricRows'),400);
 await js("window.fixtureIcon=document.querySelector('#musicSource svg');window.fixtureMutations=0;window.fixtureObserver=new MutationObserver(list=>fixtureMutations+=list.length);fixtureObserver.observe(document.querySelector('#musicSource'),{childList:true});");
 for(let i=0;i<30;i++)native.onData({media:sample()});await sleep(100);
 assert.equal(await js('fixtureMutations'),0,'Repeated timeline samples rebuild icons');
 assert(await js("fixtureIcon===document.querySelector('#musicSource svg')"));
 assert(await js("document.querySelector('.music-bot').classList.contains('robo-dancing')"));
 native.onData({media:sample(45,false)});await sleep(100);assert.equal(await js("document.querySelector('[data-media=play]').getAttribute('aria-label')"),'Play');
 assert.equal(await js("document.querySelector('#musicElapsed').textContent"),'0:45');
 assert.equal(await js('AuraCustomizationClient.diagnostics().lyricTimer'),false);
 native.onData({media:sample(12,true)});await sleep(150);assert.equal(await js("document.querySelector('.lyric-row.active').textContent"),'Original fixture lyric number 4');
 await js("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))");
 assert.deepEqual(await js('JSON.parse(JSON.stringify(AuraCustomizationClient.diagnostics()))'),{audioActive:false,nativeScopes:'{"media":true,"system":false}',lyricTimer:false,lyricRows:0,lyricObserver:false});
 await js("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))");await sleep(100);assert.equal(await js('AuraCustomizationClient.diagnostics().lyricRows'),400);
 for(let i=0;i<12;i++){
  await js("navigate('home')");assert.equal(await js('AuraCustomizationClient.diagnostics().lyricRows'),0);assert.equal(await js('AuraCustomizationClient.diagnostics().lyricObserver'),false);
  await js("navigate('music')");assert.equal(await js('AuraCustomizationClient.diagnostics().lyricRows'),400);
 }
 await js("fixtureObserver.disconnect();fixtureIcon=null;fixtureObserver=null;expand(false);releasePage()");
 const result=await js('({released:pageReleased,children:page.childElementCount,client:AuraCustomizationClient.diagnostics(),motion:AuraMotion.diagnostics()})');assert(result.released);assert.equal(result.children,0);assert.equal(result.client.lyricRows,0);assert.equal(result.client.lyricObserver,false);
 console.log('MEMORY LIFECYCLE PASS: 400 lyric rows released across 12 navigation cycles; no icon rebuilds in 30 timeline updates; pause/seek/dance preserved; hiding releases observer and timers without errors. No captures taken.');app.exit(0);
}

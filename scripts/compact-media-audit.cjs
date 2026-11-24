// Real isolated Electron UI/native IPC fixture. No captures or external accounts.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'aura-compact-media-')));process.argv.push('--smoke-profile');
let native,main;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
require('../src/windows.cjs').WindowsBridge=class{constructor(onData){this.onData=onData;native=this;}configure(){}stop(){}};
require('../src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
require('../src/lyrics.cjs').Lyrics=class{get(){return Promise.resolve({lines:[]});}};
const js=code=>main.webContents.executeJavaScript(code,true);
const sample=(title='Original fixture song',playing=true)=>({available:true,title,artist:'Fixture artist',sourceApp:'Spotify.exe',playing,position:12,duration:180,sampledAt:Date.now()});
app.on('browser-window-created',(_,win)=>{if(main)return;main=win;win.webContents.once('did-finish-load',()=>audit().catch(error=>{console.error(error);app.exit(1);}));});
require('../src/main.cjs');
async function audit(){
 await sleep(500);await js('window.aura.settings({notifications:false,openOnHover:false,startupAnimation:false,mediaInIsland:true})');
 const connection=await js('window.aura.connection()');
 const post=async status=>{assert.equal((await fetch(connection.endpoint,{method:'POST',headers:{Authorization:'Bearer '+connection.token,'Content-Type':'application/json'},body:JSON.stringify({id:'fixture-codex',agent:'Fixture Codex',status,title:'Original local fixture',countsTask:false})})).status,200);await sleep(70);};
 await post('done');native.onData({media:sample()});await sleep(1000);
 assert.equal(await js("document.querySelector('#island').dataset.compact"),'media');
 assert.equal(await js("document.querySelector('#compactText strong').textContent"),'Original fixture song');
 assert((await js("document.querySelector('#statusText').textContent")).includes('Fixture artist · Playing'));
 assert.notEqual(await js("getComputedStyle(document.querySelector('#compactText strong')).display"),'none');
 assert(await js("document.querySelector('#compactText strong').getBoundingClientRect().width>0"));
 assert.equal(await js('compactWidth()'),360);assert.equal(await js('AuraRobo.diagnostics().baseMood'),'neutral');
 for(const status of ['working','waiting']){await post(status);assert.equal(await js("document.querySelector('#island').dataset.compact"),'activity');assert((await js("document.querySelector('#statusText').textContent")).includes('Fixture Codex'));}
 await post('done');assert.equal(await js("document.querySelector('#island').dataset.compact"),'media');
 native.onData({media:sample('Second original track',false)});await sleep(100);assert.equal(await js("document.querySelector('#compactText strong').textContent"),'Second original track');assert((await js("document.querySelector('#statusText').textContent")).includes('Paused'));
 await js("window.summaryMutations=0;window.summaryObserver=new MutationObserver(list=>summaryMutations+=list.length);summaryObserver.observe(document.querySelector('#compactText'),{subtree:true,childList:true,characterData:true});");
 for(let i=0;i<20;i++)native.onData({media:sample('Second original track',false)});await sleep(100);assert.equal(await js('summaryMutations'),0,'Position-only samples must not rebuild the summary');
 await js('summaryObserver.disconnect();window.aura.settings({mediaInIsland:false})');await sleep(100);assert.equal(await js("document.querySelector('#island').dataset.compact"),'activity');
 await js('window.aura.settings({mediaInIsland:true})');await sleep(100);assert.equal(await js("document.querySelector('#island').dataset.compact"),'media');
 native.onData({media:{available:true,title:'',artist:'',playing:false}});await sleep(100);assert.equal(await js("document.querySelector('#island').dataset.compact"),'activity');assert(!await js("document.querySelector('#compactText').title.includes('Second original track')"));
 console.log('COMPACT MEDIA PASS: song/artist visible over completed Codex; active work and questions take priority; completion restores music; pause/track/end/opt-out updates correctly; 20 timeline samples produce no metadata DOM mutations. No captures taken.');app.exit(0);
}

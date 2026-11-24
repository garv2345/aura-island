// Real isolated Electron windows and IPC. No screenshots, recording or real accounts.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'aura-eye-colour-audit-'));
app.setPath('userData',profile);process.argv.push('--smoke-profile');
require('../src/windows.cjs').WindowsBridge=class{configure(){}stop(){}};
require('../src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
let main,settings;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const js=(code,win=main)=>win.webContents.executeJavaScript(code,true);
const colors=win=>js("(()=>{const node=document.querySelector('#brand [data-robo]'),eyes=node.querySelector('.robo-eyes'),shape=eyes.firstElementChild;return {color:getComputedStyle(eyes).color,fill:getComputedStyle(shape).fill,stroke:getComputedStyle(shape).stroke,glow:getComputedStyle(eyes).filter};})()",win);
async function waitFor(code,win=main){for(let i=0;i<60;i++){if(await js(code,win))return;await sleep(30);}throw new Error('Fixture did not settle: '+code);}
app.on('browser-window-created',(_,win)=>{if(!main){main=win;win.webContents.once('did-finish-load',()=>audit().catch(error=>{console.error(error);app.exit(1);}));}else settings=win;});
require('../src/main.cjs');
async function audit(){
 await sleep(500);await js("window.aura.settings({notifications:false,startupAnimation:false,eyeColor:'#ffffff',trafficEyes:true,idleExpressions:false})");
 const connection=await js('window.aura.connection()');
 const post=async status=>{const result=await fetch(connection.endpoint,{method:'POST',headers:{Authorization:'Bearer '+connection.token,'Content-Type':'application/json'},body:JSON.stringify({id:'fixture-eyes',sessionId:'fixture-eyes',agent:'Fixture bot',status,title:'Local colour fixture',countsTask:false})});assert.equal(result.status,200);await sleep(80);};
 await post('working');assert.equal((await colors(main)).fill,'rgb(244, 164, 59)');
 await js("window.aura.openSettings('wardrobe')");for(let i=0;i<60&&(!settings||settings.webContents.isLoading());i++)await sleep(50);assert(settings);await sleep(200);
 await js("document.querySelector('[data-pref=eyeColor][data-value=\"#a2d5fa\"]').click()",settings);
 await waitFor("state.settings.eyeColor==='#a2d5fa'&&state.settings.trafficEyes===false");
 await waitFor("document.querySelector('[data-pref=trafficEyes][data-value=false]').classList.contains('selected')",settings);
 assert.equal((await colors(settings)).fill,'rgb(162, 213, 250)');
 for(const style of ['eyes','robot']){
  await js('window.aura.settings({botStyle:'+JSON.stringify(style)+'})');
  for(const status of ['working','waiting','done','error','idle']){
   await post(status);const color=await colors(main);assert.equal(color.color,'rgb(162, 213, 250)');assert.equal(color.stroke==='none'?color.fill:color.stroke,'rgb(162, 213, 250)');
  }
 }
 await js("window.aura.settings({botStyle:'eyes'})");const glow=(await colors(main)).glow;assert(glow.includes('162, 213, 250')||glow.includes('color(srgb 0.635294 0.835294 0.980392'),'Glow must follow blue instead of hard-coded white: '+glow);
 await js("document.querySelector('[data-pref=trafficEyes][data-value=true]').click()",settings);await waitFor('state.settings.trafficEyes===true');
 for(const [status,color]of [['working','rgb(244, 164, 59)'],['waiting','rgb(244, 164, 59)'],['done','rgb(113, 219, 130)'],['error','rgb(243, 110, 119)'],['idle','rgb(162, 213, 250)']]){await post(status);assert.equal((await colors(main)).color,color);assert.equal((await colors(settings)).color,color);}
 for(const [mood,status,color]of [['focus','working','rgb(244, 164, 59)'],['happy','done','rgb(113, 219, 130)'],['error','error','rgb(243, 110, 119)']]){
  await js('AuraRobo.setActivity("idle");AuraRobo.setMood('+JSON.stringify(mood)+',{react:false});AuraRobo.setActivity('+JSON.stringify(status)+')');assert.equal((await colors(main)).color,color);
 }
 await js("window.aura.settings({faces:false})");await post('working');assert.equal((await colors(main)).fill,'rgb(244, 164, 59)');
 await js("window.aura.settings({eyeColor:'#efb4d6'})");await waitFor('state.settings.trafficEyes===false');await post('error');assert.equal((await colors(main)).fill,'rgb(239, 180, 214)');
 const saved=JSON.parse(fs.readFileSync(path.join(profile,'settings.json'),'utf8'));assert.equal(saved.eyeColor,'#efb4d6');assert.equal(saved.trafficEyes,false);
 console.log('EYE COLOUR PASS: real Wardrobe clicks save fixed mode; main/settings windows and both robot styles render chosen fill/stroke/glow through every agent state; automatic palette can be restored; same-expression transitions refresh; faces-off and persistence verified. No captures taken.');app.exit(0);
}

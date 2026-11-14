const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'aura-nav-audit-')));process.argv.push('--smoke-profile');
require('../src/windows.cjs').WindowsBridge=class{configure(){}stop(){}};
require('../src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
let main,settings;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
app.on('browser-window-created',(_,win)=>{if(!main){main=win;win.webContents.once('did-finish-load',()=>audit().catch(error=>{console.error(error);app.exit(1);}));}else settings=win;});
require('../src/main.cjs');
async function audit(){
  const js=(code,win=main)=>win.webContents.executeJavaScript(code,true);
  await sleep(700);await js("navigate('home')");await sleep(700);
  assert.deepEqual(await js("[...document.querySelectorAll('.island-nav-primary [data-view]')].map(b=>b.textContent.trim())"),['Home','Music','Chat','Clipboard','Note','Files']);
  assert(await js("(()=>{const bar=document.querySelector('#bar').getBoundingClientRect();return [...document.querySelectorAll('#islandActions button')].every(b=>{const r=b.getBoundingClientRect();return r.right<=bar.right&&r.height>0;});})()"));
  assert(await js("(()=>{const b=document.querySelector('.island-nav-primary [data-view=clipboard]'),a=b.querySelector('svg').getBoundingClientRect(),c=b.querySelector('span').getBoundingClientRect();return Math.abs(a.y+a.height/2-c.y-c.height/2)<3;})()"),'Labels must sit beside icons');
  await js("document.querySelector('.island-nav-primary [data-view=note]').click()");assert.equal(await js('current'),'note');assert.equal(await js("document.querySelector('.island-nav-primary [data-view=note]').getAttribute('aria-current')"),'page');
  await js("navigate('home')");await sleep(250);fs.mkdirSync(path.resolve('test-output'),{recursive:true});fs.writeFileSync(path.resolve('test-output/navigation-home.png'),(await main.webContents.capturePage()).toPNG());
  await js("window.aura.openSettings('robo')");for(let i=0;i<50&&(!settings||settings.webContents.isLoading());i++)await sleep(100);assert(settings);await sleep(600);
  assert.equal(await js("document.querySelectorAll('[data-robo-section]').length",settings),4);
  await js("document.querySelector('[data-robo-section=behaviour]').click()",settings);await sleep(700);
  assert(await js("document.querySelector('#page').scrollTop>0",settings));assert.equal(await js("document.querySelector('[data-robo-section=behaviour]').getAttribute('aria-current')",settings),'true');
  fs.writeFileSync(path.resolve('test-output/navigation-robo.png'),(await settings.webContents.capturePage()).toPNG());
  console.log('NAVIGATION UI PASS: one-row labelled tabs, active states, fit, Note routing, Robo section shortcuts and scroll.');app.exit(0);
}

// Isolated update controls and note-flush checks; mocked installer, no captures.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'aura-updater-ui-'));app.setPath('userData',profile);process.argv.push('--smoke-profile');
require('../src/windows.cjs').WindowsBridge=class{configure(){}stop(){}};require('../src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
const {Updates}=require('../src/updates.cjs'),fake=new EventEmitter();let downloads=0,installs=0;
fake.checkForUpdates=async()=>{fake.emit('update-available',{version:'0.4.19'});};fake.downloadUpdate=async()=>{downloads++;fake.emit('download-progress',{percent:42});await new Promise(r=>setTimeout(r,100));fake.emit('update-downloaded',{version:'0.4.19'});};fake.quitAndInstall=()=>{installs++;};
require('../src/updates.cjs').Updates=class extends Updates{constructor(options){super({...options,version:'0.4.18',enabled:true,load:()=>fake});}};
let main,settings;const sleep=ms=>new Promise(r=>setTimeout(r,ms)),js=(code,win=main)=>win.webContents.executeJavaScript(code,true);
app.on('browser-window-created',(_,win)=>{if(!main){main=win;win.webContents.once('did-finish-load',()=>audit().catch(e=>{console.error(e);app.exit(1);}));}else settings=win;});require('../src/main.cjs');
async function audit(){
 await sleep(500);await js("window.aura.settings({notifications:false,startupAnimation:false,openOnHover:false})");await js("navigate('note');document.querySelector('#noteInput').value='Note kept through an explicit update';document.querySelector('#noteInput').dispatchEvent(new Event('input',{bubbles:true}));window.aura.openSettings('settings')");
 for(let i=0;i<70&&(!settings||settings.webContents.isLoading());i++)await sleep(50);assert(settings);await sleep(150);
 assert.equal(await js("document.querySelector('#auraUpdateButton').textContent",settings),'Check for updates');
 await js("document.querySelector('#auraUpdateButton').click()",settings);await sleep(100);assert.equal(await js("document.querySelector('#auraUpdateButton').textContent",settings),'Download update');assert.equal(downloads,0,'A check must never download');
 await js("document.querySelector('#auraUpdateButton').click()",settings);await sleep(30);assert.equal(await js("document.querySelector('#auraUpdateProgress').hidden",settings),false);assert.equal(await js("document.querySelector('#auraUpdateProgress').value",settings),42);assert.equal(installs,0);
 await sleep(200);assert.equal(await js("document.querySelector('#auraUpdateButton').textContent",settings),'Restart and install');assert.equal(downloads,1);assert.equal(installs,0);
 await js('window.aura.updateCheck()',settings);assert.equal(await js("document.querySelector('#auraUpdateButton').textContent",settings),'Restart and install','Repeat checks keep a ready update');
 await js("document.querySelector('#auraUpdateButton').click()",settings);await sleep(200);assert.equal(installs,1);assert.equal(JSON.parse(fs.readFileSync(path.join(profile,'settings.json'),'utf8')).note,'Note kept through an explicit update');assert.equal(fake.autoInstallOnAppQuit,false);
 console.log('UPDATER UI PASS: check/download/progress/ready/install through real IPC; no automatic download or install; repeat checks preserve ready state; open notes saved. Installer mocked. No captures taken.');app.exit(0);
}

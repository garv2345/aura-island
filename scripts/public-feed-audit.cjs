// Anonymous public-feed checks using the real updater. No download or installation.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'aura-public-feed-'));app.setPath('userData',profile);
app.whenReady().then(async()=>{try{
 const {NsisUpdater}=require('electron-updater'),{ElectronHttpExecutor}=require('electron-updater/out/electronHttpExecutor'),{Updates}=require('../src/updates.cjs'),version=require('../package.json').version,url='https://github.com/garv2345/aura-island-releases/releases/latest/download';let downloads=0;
 function service(current){const config=path.join(profile,current+'.yml');fs.writeFileSync(config,`provider: generic\nurl: ${url}\nupdaterCacheDirName: public-feed-fixture\n`);const adapter={version:current,name:'Aura public feed audit',isPackaged:true,appUpdateConfigPath:config,userDataPath:profile,baseCachePath:profile,whenReady:()=>Promise.resolve(),onQuit(){},quit(){throw Error('No installation allowed');}};const client=new NsisUpdater(undefined,adapter);client.httpExecutor=new ElectronHttpExecutor(()=>{});client.setFeedURL({provider:'generic',url});client.downloadUpdate=()=>{downloads++;throw Error('Checks must not download');};client.on('error',e=>console.error(e.message));return new Updates({version:current,enabled:true,load:()=>client});}
 const older=service('0.0.0');await older.check();assert.equal(older.snapshot().status,'available');assert.equal(older.snapshot().version,version);
 const current=service(version);await current.check();assert.equal(current.snapshot().status,'current');assert.equal(downloads,0);
 console.log('PUBLIC FEED PASS: anonymous real updater sees '+version+' for older clients and reports current for matching clients; zero downloads or installs. No captures.');app.exit(0);
 }catch(error){console.error(error);app.exit(1);}});

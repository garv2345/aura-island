// Runs a source snapshot with an isolated profile. Never reads the user's keys.
const { app, BrowserWindow } = require('electron');
const path = require('node:path'), fs = require('node:fs'), os = require('node:os');
const target = path.resolve(process.argv[2] || 'src/main.cjs');
const output = path.resolve(process.argv[3] || 'test-output/profile.json');
const sleep = ms => new Promise(r => setTimeout(r, ms));
process.argv.push('--smoke-profile');
app.setPath('userData',path.join(os.tmpdir(),'aura-profile-'+process.pid));
app.on('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
  try {
    await sleep(1500);
    const measurements=[];
    const sample=label=>{const processes=app.getAppMetrics().map(p=>({type:p.type,pid:p.pid,cpu:p.cpu.percentCPUUsage,workingSetKB:p.memory.workingSetSize,privateKB:p.memory.privateBytes}));measurements.push({label,processes,totalWorkingSetMB:processes.reduce((s,p)=>s+p.workingSetKB,0)/1024,totalPrivateMB:processes.reduce((s,p)=>s+(p.privateKB||0),0)/1024});};
    await win.webContents.executeJavaScript('expand(true)');await sleep(1800);sample('expanded');
    await win.webContents.executeJavaScript('expand(false)');await sleep(20000);sample('collapsed-20s');
    const counters=await win.webContents.executeJavaScript('({ motion: window.AuraMotion?.diagnostics?.() || null, renderer: window.auraDiagnostics?.() || null })');
    fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify({electron:process.versions.electron,measurements,counters},null,2));console.log(JSON.stringify({output,measurements,counters}));app.exit(0);
  } catch(e){console.error(e);app.exit(1);}
}));
require(target);

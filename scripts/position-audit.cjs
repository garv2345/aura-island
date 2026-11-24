// Isolated live native-window geometry and settings UI checks. No captures.
const {app,screen}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'aura-position-audit-'));app.setPath('userData',profile);process.argv.push('--smoke-profile');
require('../src/windows.cjs').WindowsBridge=class{configure(){}stop(){}};
require('../src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}close(){}};
let main,settings;const sleep=ms=>new Promise(r=>setTimeout(r,ms)),js=(code,win=main)=>win.webContents.executeJavaScript(code,true);
app.on('browser-window-created',(_,win)=>{if(!main){main=win;win.webContents.once('did-finish-load',()=>audit().catch(e=>{console.error(e);app.exit(1);}));}else settings=win;});
require('../src/main.cjs');
function inside(){const b=main.getBounds(),a=screen.getPrimaryDisplay().workArea;assert(b.x>=a.x-1&&b.y>=a.y-1&&b.x+b.width<=a.x+a.width+1&&b.y+b.height<=a.y+a.height+1,'Native window must stay inside work area');}
async function world(){const r=await js("(()=>{const r=document.querySelector('#island').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})()"),b=main.getBounds(),z=main.webContents.getZoomFactor();return {x:b.x+r.x*z,y:b.y+r.y*z,right:b.x+(r.x+r.width)*z,bottom:b.y+(r.y+r.height)*z};}
function near(a,b,label){assert(Math.abs(a-b)<2,label+': '+a+' vs '+b);}
async function waitFor(code,win=main){for(let i=0;i<70;i++){if(await js(code,win))return;await sleep(30);}throw Error('Fixture did not settle: '+code);}
async function audit(){
 await sleep(500);await js("for(const type of ['mouseenter','mouseleave'])document.addEventListener(type,event=>{if(event.isTrusted)event.stopImmediatePropagation();},true);window.aura.settings({notifications:false,startupAnimation:false,openOnHover:false,display:'primary',scale:1})");
 for(const dock of require('../src/placement.cjs').anchors){
  await js('window.aura.settings('+JSON.stringify({positionAnchor:dock,positionX:0,positionY:0,float:false})+')');await js('expand(false)');await sleep(850);inside();
  const before=await world();await js('expand(true)');await sleep(120);inside();const during=await world();const [v,h]=dock.split('-');
  if(h==='left')near(before.x,during.x,'Left dock stays anchored during expansion');else if(h==='right')near(before.right,during.right,'Right dock stays anchored during expansion');else near((before.x+before.right)/2,(during.x+during.right)/2,'Horizontal center stays anchored');
  if(v==='top')near(before.y,during.y,'Top dock stays anchored');else if(v==='bottom')near(before.bottom,during.bottom,'Bottom dock stays anchored');else near((before.y+before.bottom)/2,(during.y+during.bottom)/2,'Vertical center stays anchored');
  await sleep(850);inside();const visible=await world(),b=main.getBounds();assert(visible.x>=b.x-1&&visible.y>=b.y-1&&visible.right<=b.x+b.width+1&&visible.bottom<=b.y+b.height+1,'Expanded shell must not be clipped');
 }
 for(const scale of [.85,1.15]){await js('window.aura.settings('+JSON.stringify({scale,positionAnchor:'bottom-right'})+')');await js('expand(false)');await sleep(900);inside();await js('expand(true)');await sleep(900);inside();}
 await js('window.aura.settings({scale:1,positionX:10000,positionY:-10000})');inside();await js('expand(false)');await sleep(900);inside();
 await js("window.aura.openSettings('island')");for(let i=0;i<60&&(!settings||settings.webContents.isLoading());i++)await sleep(50);assert(settings);await sleep(200);
 assert.equal(await js("document.querySelectorAll('.position-grid [data-pref=positionAnchor]').length",settings),9);
 await js("document.querySelector('[data-action=position-browser]').click()",settings);await waitFor('state.settings.positionY===112&&state.settings.positionAnchor==="top-center"');
 await sleep(100);near(main.getBounds().y,screen.getPrimaryDisplay().workArea.y+112,'Browser preset moves away from tabs');assert.equal(await js('document.body.dataset.attached'),'false');
 await js("const input=document.querySelector('[data-position-offset=positionX]');input.value='40';input.dispatchEvent(new Event('change',{bubbles:true}));",settings);await waitFor('state.settings.positionX===40');
 await js("document.querySelector('[data-position-nudge=right]').click()",settings);await waitFor('state.settings.positionX===50');
 await js("document.querySelector('[data-action=position-reset]').click()",settings);await waitFor('state.settings.positionX===0&&state.settings.positionY===0');
 await js("document.querySelector('[data-action=position-browser]').click()",settings);await waitFor('state.settings.positionY===112');
 const saved=JSON.parse(fs.readFileSync(path.join(profile,'settings.json'),'utf8'));assert.equal(saved.positionAnchor,'top-center');assert.equal(saved.positionX,0);assert.equal(saved.positionY,112);
 console.log('POSITION PASS: nine real window docks; stable visible anchors through expansion; screen bounds and app scales; nine-button UI; browser preset; numeric offset; nudge/reset; saved placement. No captures taken.');app.exit(0);
}

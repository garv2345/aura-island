// Real renderer/native IPC with fake media; no screenshots or external accounts.
const {app}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'aura-preview-')));process.argv.push('--smoke-profile');
let main,native;const commands=[],sleep=ms=>new Promise(r=>setTimeout(r,ms)),js=code=>main.webContents.executeJavaScript(code,true);
require(root+'/src/windows.cjs').WindowsBridge=class{constructor(onData){native=this;this.onData=onData;}configure(){}stop(){}};
require(root+'/src/media-keys.cjs').MediaKeys=class{start(){return Promise.resolve();}send(action){commands.push(action);return Promise.resolve();}close(){}};
require(root+'/src/lyrics.cjs').Lyrics=class{get(){return Promise.resolve({lines:[]});}};
const sample=(title='Preview fixture',playing=true)=>({available:true,title,artist:'Fixture artist',sourceApp:'Spotify.exe',playing,position:12,duration:180,sampledAt:Date.now()});
app.on('browser-window-created',(_,win)=>{if(!main){main=win;win.webContents.once('did-finish-load',()=>audit().catch(e=>{console.error(e);app.exit(1);}));}});
require(root+'/src/main.cjs');
const enter="document.querySelector('#island').dispatchEvent(new MouseEvent('mouseenter'))",leave="document.querySelector('#island').dispatchEvent(new MouseEvent('mouseleave'))";
async function audit(){
 await sleep(500);await js("for(const type of ['mouseenter','mouseleave'])document.addEventListener(type,e=>{if(e.isTrusted)e.stopImmediatePropagation();},true);window.aura.settings({notifications:false,startupAnimation:false,openOnHover:true,clickThroughCollapsed:true,mediaInIsland:true})");
 native.onData({media:sample()});await sleep(700);await js(enter);await sleep(250);assert.equal(await js('isOpen'),false,'Quick pointer passes stay collapsed');await sleep(1300);
 assert.equal(await js('current'),'peek');assert.equal(await js('motion.snapshot().axes.width.value'),420);assert.equal(await js('motion.snapshot().axes.height.value'),132);assert(main.getBounds().width<500);
 assert.equal(await js("document.querySelector('#musicTitle').textContent"),'Preview fixture');assert.equal(await js("document.querySelectorAll('#page [data-media]').length"),3);assert.equal(await js("document.querySelector('#lyricsScroll')"),null,'No full lyrics view in preview');
 assert.equal(await js("JSON.parse(AuraCustomizationClient.diagnostics().nativeScopes).media"),true,'Preview subscribes to media');
 for(const action of ['previous','play','next'])await js("document.querySelector('[data-media="+action+"]').click()");await sleep(150);assert.deepEqual(commands,['previous','play','next']);
 native.onData({media:sample('A new track with a very long title '.repeat(8),false)});await sleep(100);assert.equal(await js("document.querySelector('[data-media=play]').getAttribute('aria-label')"),'Play');
 assert(await js("(()=>{const shell=document.querySelector('#island').getBoundingClientRect();return [...document.querySelectorAll('.music-preview button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=shell.left&&r.right<=shell.right&&r.bottom<=shell.bottom;});})()"),'Preview controls must fit shell');
 await js("window.mutations=0;window.observer=new MutationObserver(r=>mutations+=r.length);observer.observe(document.querySelector('.music-preview'),{subtree:true,childList:true,characterData:true})");for(let i=0;i<20;i++)native.onData({media:sample('A new track with a very long title '.repeat(8),false)});await sleep(100);assert.equal(await js('mutations'),0);await js('observer.disconnect()');
 await js("document.querySelector('.preview-open').click()");await sleep(1000);assert.equal(await js('current'),'music');assert.equal(await js('motion.snapshot().axes.width.value'),740);assert(await js("!!document.querySelector('#lyricsScroll')"));
 await js('expand(false)');await sleep(1000);await js(leave+';'+enter);await sleep(1600);assert.equal(await js('current'),'peek');await js(leave);await sleep(1600);assert.equal(await js('isOpen'),false);assert.equal(await js('motion.snapshot().active'),false);
 await js("current='chat';render();document.querySelector('#prompt').value='Keep my unsent draft';");await js(enter);await sleep(1600);assert.equal(await js('chatDraft'),'Keep my unsent draft');assert.equal(await js('current'),'peek');await js("navigate('chat')");assert.equal(await js("document.querySelector('#prompt').value"),'Keep my unsent draft');await js('expand(false)');await sleep(1000);
 await js(leave+';'+enter);await sleep(1600);native.onData({media:{available:false,title:'',playing:false}});await sleep(1100);assert.equal(await js('isOpen'),false,'Unavailable media dismisses preview');
 console.log('MUSIC PREVIEW PASS: deliberate hover; small shell; real control IPC; live pause/title; bounded long text; stable timeline updates; explicit full player; leave closes; chat draft preserved; media ending dismisses. No captures taken.');app.exit(0);
}

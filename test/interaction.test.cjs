const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/renderer.js'),'utf8');
// Exercise the real renderer handlers with a deterministic clock and a tiny DOM.
function fixture(){
  const nodes=new Map(),handlers={},timers=new Map(),delays=[];let next=0;
  const node=id=>{if(!nodes.has(id))nodes.set(id,{dataset:{},textContent:'',classList:{toggle(){}},set innerHTML(value){this.html=value;this.button={};},get innerHTML(){return this.html;}});return nodes.get(id);};
  const context=vm.createContext({state:{settings:{openOnHover:true},activities:[],approvals:[]},hover:false,approvalHoverLock:false,approvalMarkup:'',leaveTimer:null,settingsMode:false,isOpen:false,current:'home',busy:false,chatOutcome:'',lastMoodEvent:'',expansions:0,
    document:{querySelector:node},$:node,esc:String,api:{expand(){}},AuraSessions:require('../src/sessions.js'),currentActivity:()=>null,compactWidth:()=>408,motion:{set(){}},AuraBuddy:{active:()=>false},AuraRobo:{wake(){},setActivity(){}},AuraCustomizationClient:{appearance(){},media:()=>({})},reportInteraction(){},expand(){context.expansions++;},openHover(){context.expansions++;},
    island:{addEventListener:(name,handler)=>handlers[name]=handler},setTimeout:(handler,delay)=>{delays.push(delay);timers.set(++next,handler);return next;},clearTimeout:id=>timers.delete(id)});
  vm.runInContext(source.slice(source.indexOf('function compactSummary('),source.indexOf('function releasePage(')),context);
  vm.runInContext(source.slice(source.indexOf('function updateBar('),source.indexOf('\nfunction render()')),context);
  vm.runInContext(source.split('\n').filter(line=>line.startsWith("island.addEventListener('mouseenter'")||line.startsWith("island.addEventListener('mouseleave'")).join('\n'),context);
  return {context,handlers,node,delays,update:()=>context.updateBar(),flush:()=>{const pending=[...timers.values()];timers.clear();pending.forEach(fn=>fn());}};
}
const request={id:'test-request',event:{agent:'Test bot',title:'Write a file'}};
test('pending permission keeps the notch still and routine updates preserve the clicked button',()=>{
  const f=fixture();f.context.state.approvals=[request];f.update();const button=f.node('#approvalStrip').button;
  f.handlers.mouseenter();f.flush();assert.equal(f.context.expansions,0);
  f.update();assert.equal(f.node('#approvalStrip').button,button);
  f.context.state.approvals=[];f.update();f.flush();assert.equal(f.context.expansions,0);
  f.handlers.mouseleave();f.handlers.mouseenter();f.flush();assert.equal(f.context.expansions,1);
});
test('a permission arriving during the hover delay cancels expansion',()=>{
  const f=fixture();f.handlers.mouseenter();f.context.state.approvals=[request];f.update();f.flush();assert.equal(f.context.expansions,0);
});
test('ordinary hover still opens and click-only mode does not',()=>{
  const f=fixture();f.handlers.mouseenter();f.flush();assert.equal(f.context.expansions,1);
  f.handlers.mouseleave();f.context.state.settings.openOnHover=false;f.handlers.mouseenter();f.flush();assert.equal(f.context.expansions,1);
});
test('a completed chat cannot freeze the outer face while an external agent works',()=>{
  const f=fixture(),moods=[];f.context.AuraRobo.setActivity=value=>moods.push(value);f.context.chatOutcome='done';
  f.context.state.activities=[{id:'external-codex',status:'working'}];f.update();assert.equal(moods.at(-1),'working');
  f.context.state.activities[0].status='waiting';f.update();assert.equal(moods.at(-1),'waiting');
  f.context.state.activities[0].status='done';f.update();assert.equal(moods.at(-1),'done');
});

test('click-through and deliberate hover opening work together after the longer hover delay',()=>{const f=fixture();f.context.state.settings.clickThroughCollapsed=true;f.handlers.mouseenter();assert.equal(f.context.expansions,0);assert.equal(f.delays.at(-1),600);f.flush();assert.equal(f.context.expansions,1);});
test('leaving early or disabling hover cancels a pending hover opening',()=>{const f=fixture();f.context.state.settings.clickThroughCollapsed=true;f.handlers.mouseenter();f.handlers.mouseleave();f.flush();assert.equal(f.context.expansions,0);f.handlers.mouseenter();f.context.state.settings.openOnHover=false;f.flush();assert.equal(f.context.expansions,0);});

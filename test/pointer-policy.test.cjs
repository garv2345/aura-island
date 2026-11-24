const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function fixture(){
 const source=fs.readFileSync(path.join(__dirname,'../src/main.cjs'),'utf8'),calls=[],handlers={};let pending=[];
 const sender={};const context=vm.createContext({data:{clickThroughCollapsed:true},expanded:false,buddyDrag:null,heartbeatTimer:null,interactive:false,win:{webContents:sender,isDestroyed:()=>false,setIgnoreMouseEvents:(ignore,options)=>calls.push({ignore,forward:options.forward})},approvals:{list:()=>pending},handle:(name,fn)=>handlers[name]=fn,clearTimeout(){},setTimeout:fn=>{context.expire=fn;return 1;}});
 vm.runInContext(source.slice(source.indexOf("handle('interact'"),source.indexOf("handle('hide'")),context);
 return {context,calls,setApproval:value=>{pending=value?[{}]:[];},interact:value=>handlers.interact(value,{sender})};
}
test('main process refuses pointer capture while collapsed, including stale renderer requests',()=>{const f=fixture();f.interact(true);assert.equal(f.context.interactive,false);f.context.expanded=true;f.interact(true);assert.equal(f.calls.at(-1).ignore,false);f.context.expanded=false;f.interact(true);assert.equal(f.calls.at(-1).ignore,true);});
test('permission controls and expanded features stay clickable, and legacy mode still works',()=>{const f=fixture();f.setApproval(true);f.interact(true);assert.equal(f.calls.at(-1).ignore,false);f.setApproval(false);f.interact(true);assert.equal(f.calls.at(-1).ignore,true);f.context.data.clickThroughCollapsed=false;f.interact(true);assert.equal(f.calls.at(-1).ignore,false);f.context.expire();assert.equal(f.calls.at(-1).ignore,true);});

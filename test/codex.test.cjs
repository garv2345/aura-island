const {test}=require('node:test'),assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');const {PassThrough,Writable}=require('node:stream');const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {Codex}=require('../src/codex.cjs');
function mock({failed=false,signedOut=false}={}){
  const requests=[],child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.kill=()=>{child.killed=true;};
  const emit=msg=>child.stdout.write(JSON.stringify(msg)+'\n');
  child.stdin=new Writable({write(chunk,_,callback){const m=JSON.parse(chunk);requests.push(m);queueMicrotask(()=>{
    if(m.id!==undefined&&m.method){let result={};if(m.method==='account/read')result={account:signedOut?null:{type:'chatgpt',email:'test@example.invalid',planType:'test'}};
      if(m.method==='account/rateLimits/read')result={rateLimits:{limitId:'codex',primary:{usedPercent:81,windowDurationMins:300,resetsAt:2000000000}}};
      if(m.method==='thread/start')result={thread:{id:'thread-test'}};
      if(m.method==='turn/start')result={turn:{id:'turn-test'}};
      emit({id:m.id,result});
      if(m.method==='turn/start'){emit({method:'item/agentMessage/delta',params:{threadId:'thread-test',delta:'Hello'}});emit({method:'item/completed',params:{threadId:'thread-test',item:{id:'answer',type:'agentMessage',phase:'final_answer',text:'Hello from Codex'}}});emit({method:'turn/completed',params:{threadId:'thread-test',turn:{status:failed?'failed':'completed',error:failed?{message:'Provider failed'}:null}}});}
    }
  });callback();}});
  return {child,requests,emit};
}
test('Codex chat uses isolated home, read-only policy and final completion',async()=>{
  const fake=mock(),home=fs.mkdtempSync(path.join(os.tmpdir(),'aura-test-'));let launchOptions;
  const runtime=new Codex({home,command:()=>'/codex',launch:(_cmd,args,options)=>{launchOptions=options;assert(args.includes('features.shell_tool=false'));return fake.child;}});
  try{assert.equal(await runtime.chat([{role:'user',content:'Hi'}]),'Hello from Codex');assert.equal(launchOptions.env.CODEX_HOME,home);const thread=fake.requests.find(m=>m.method==='thread/start');assert.equal(thread.params.sandbox,'read-only');assert.equal(thread.params.ephemeral,true);assert.equal(thread.params.approvalPolicy,'never');const turn=fake.requests.find(m=>m.method==='turn/start');assert.equal(turn.params.sandboxPolicy.networkAccess,false);}finally{runtime.stop();}
});
test('failed Codex turns do not present partial text as a success',async()=>{const fake=mock({failed:true}),runtime=new Codex({home:fs.mkdtempSync(path.join(os.tmpdir(),'aura-test-')),command:()=>'/codex',launch:()=>fake.child});try{await assert.rejects(runtime.chat([{role:'user',content:'Hi'}]),/Provider failed/);}finally{runtime.stop();}});
test('unsolicited tool requests are rejected and idle runtime is released',async()=>{const fake=mock(),runtime=new Codex({home:fs.mkdtempSync(path.join(os.tmpdir(),'aura-test-')),command:()=>'/codex',launch:()=>fake.child,idleMs:20});await runtime.status();fake.emit({id:900,method:'item/commandExecution/requestApproval',params:{}});await new Promise(r=>setTimeout(r,50));assert(fake.requests.some(m=>m.id===900&&m.error));assert.equal(fake.child.killed,true);});

test('usage reads use the official rate limit endpoint and do not invent signed-out usage',async()=>{
 for(const signedOut of [false,true]){const fake=mock({signedOut}),runtime=new Codex({home:fs.mkdtempSync(path.join(os.tmpdir(),'aura-test-')),command:()=>'/codex',launch:()=>fake.child});try{const result=await runtime.rateLimits();assert.equal(result.available,!signedOut);if(signedOut)assert(!fake.requests.some(request=>request.method==='account/rateLimits/read'));else assert.equal(result.rateLimits.primary.usedPercent,81);}finally{runtime.stop();}}
});

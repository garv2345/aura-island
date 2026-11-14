// Checks the real Windows hook transport against a disposable local receiver.
// Does not write Codex configuration, change hook trust, or post to the real island.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFile}=require('node:child_process'),assert=require('node:assert/strict');
const {commandFor}=require('../src/adapters.cjs');
(async()=>{
 const token=crypto.randomBytes(24).toString('hex');let received;
 const server=http.createServer((req,res)=>{let input='';req.on('data',chunk=>input+=chunk);req.on('end',()=>{if(req.headers.authorization!=='Bearer '+token){res.writeHead(401);res.end();return;}received=JSON.parse(input);res.writeHead(200,{'Content-Type':'application/json'});res.end('{"ok":true}');});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'aura-hook-audit-')),registry=path.join(temp,'registry.json');fs.writeFileSync(registry,JSON.stringify({endpoint:'http://127.0.0.1:'+server.address().port+'/event',token}),{mode:0o600});
 try{
  const exe=path.join(process.env.LOCALAPPDATA,'Programs','Aura Island','Aura Island.exe');
  const script=path.join(process.env.APPDATA,'Aura-Island','adapters','agent-hook.cjs');
  const encoded=commandFor(exe,script,registry,'Codex').split(' ').at(-1);
  await new Promise((resolve,reject)=>{const child=execFile(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',encoded],{windowsHide:true,timeout:15000},error=>error?reject(error):resolve());child.stdin.end(JSON.stringify({hook_event_name:'PreToolUse',session_id:'local-fixture',tool_name:'Local connection fixture'}));});
  assert(received);assert.equal(received.status,'working');assert.equal(received.agent,'Codex');console.log('HOOK TRANSPORT PASS: installed executable and hook script delivered a working event to an isolated receiver.');
 }finally{server.close();fs.unlinkSync(registry);fs.rmdirSync(temp);}
})().catch(error=>{console.error(error.message);process.exitCode=1;});

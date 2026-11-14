'use strict';
const fs=require('node:fs'),path=require('node:path');
function clean(value,max=1000){return String(value||'').replace(/\bBearer\s+\S+/gi,'Bearer [redacted]').replace(/\bsk-[A-Za-z0-9_-]{8,}/g,'[redacted]').slice(0,max);}
function eventFrom(input,agent){
 const hook=input.hook_event_name||input.event_name;
 let status={SessionStart:'idle',SessionEnd:'closed',UserPromptSubmit:'working',PreToolUse:'working',PostToolUse:'working',PermissionRequest:'waiting',Notification:'waiting',Stop:'done',SubagentStart:'working',SubagentStop:'done',PreCompact:'working',PostCompact:'working',PostToolUseFailure:'error',StopFailure:'error',Interrupt:'waiting'}[hook];
 if(!status)return null;
 if(hook==='PostToolUse'&&(input.tool_response?.is_error||Number(input.tool_response?.exit_code||input.tool_response?.exitCode||0)!==0))status='error';
 const session=clean(input.session_id||input.thread_id||'session',90),turn=clean(input.turn_id||'',60),child=clean(input.agent_id||'',60),rootId=agent+':'+session,sessionId=rootId+(child?':'+child:'');
 const cwd=clean(input.cwd,500),project=cwd?path.basename(cwd.replace(/[\\/]+$/,'')):'';
 const labels={SessionStart:'Session ready',SessionEnd:'Session closed',SubagentStart:'Subagent started',SubagentStop:'Subagent completed',PreCompact:'Compacting context',PostCompact:'Context refreshed',Interrupt:'Turn interrupted',Stop:'Work completed',PermissionRequest:'Permission requested'};
 return {id:sessionId+(turn?':'+turn:''),sessionId,rootId,agent,status,hook,cwd,project,countsTask:hook==='Stop'&&!child,title:clean(hook==='UserPromptSubmit'?input.prompt:labels[hook]||input.tool_name||hook,180),detail:clean(input.tool_input?.command||input.last_assistant_message||input.message||input.error||input.prompt||'',5000),file:clean(input.tool_input?.file_path||input.tool_input?.path||'',500)};
}
function decisionOutput(decision){return ['allow','deny'].includes(decision)?{hookSpecificOutput:{hookEventName:'PermissionRequest',decision:{behavior:decision,...(decision==='deny'?{message:'Denied by the user in Aura Island.'}:{})}}}:null;}
async function run(registry,agent){
 try{
  let bytes=0,chunks=[];for await(const chunk of process.stdin){bytes+=chunk.length;if(bytes>1024*1024)return;chunks.push(chunk);}
  const input=JSON.parse(Buffer.concat(chunks).toString()),config=JSON.parse(fs.readFileSync(registry,'utf8')),endpoint=new URL(config.endpoint);
  if(endpoint.protocol!=='http:'||endpoint.hostname!=='127.0.0.1'||endpoint.pathname!=='/event')return;
  const event=eventFrom(input,agent);if(!event)return;
  const approval=event.hook==='PermissionRequest'&&config.approvals===true;
  if(approval)endpoint.pathname='/approval';
  const response=await fetch(endpoint.href,{method:'POST',headers:{Authorization:'Bearer '+config.token,'Content-Type':'application/json'},body:JSON.stringify(event),signal:AbortSignal.timeout(approval?125000:2000)});
  if(approval&&response.ok){const result=await response.json(),output=decisionOutput(result.decision);if(output)process.stdout.write(JSON.stringify(output)+'\n');}
 }catch{/* No decision means the source agent keeps its normal approval prompt. */}
}
if(require.main===module)run(process.argv[2],process.argv[3]||'Agent');
module.exports={clean,eventFrom,decisionOutput};

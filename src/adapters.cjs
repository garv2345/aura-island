'use strict';
const fs=require('node:fs'),path=require('node:path');
const EVENTS=['SessionStart','SessionEnd','UserPromptSubmit','PreToolUse','PostToolUse','PermissionRequest','Stop','SubagentStart','SubagentStop','PreCompact','PostCompact'];
function merge(original,command,enabled,previousCommand,agent='codex'){
  const result=structuredClone(original);if(!result||typeof result!=='object'||Array.isArray(result))throw new Error('Agent settings must be a JSON object.');
  result.hooks||={};if(typeof result.hooks!=='object'||Array.isArray(result.hooks))throw new Error('Existing hook configuration is not an object.');
  for(const [event,groups]of Object.entries(result.hooks)){if(!Array.isArray(groups))throw new Error('An existing hook event is not an array.');result.hooks[event]=groups.flatMap(group=>{if(!Array.isArray(group?.hooks))return [group];const hooks=group.hooks.filter(h=>![command,previousCommand].filter(Boolean).includes(h.command));return hooks.length?[{...group,hooks}]:[];});if(!result.hooks[event].length)delete result.hooks[event];}
  if(enabled)for(const event of [...EVENTS,...(agent==='claude'?['Notification','PostToolUseFailure','StopFailure']:['Interrupt'])]){result.hooks[event]||=[];result.hooks[event].push({hooks:[{type:'command',command,async:!['PermissionRequest','SessionEnd'].includes(event),timeout:event==='PermissionRequest'?135:10}]});}
  if(!Object.keys(result.hooks).length)delete result.hooks;return result;
}
function configure({file,command,enabled,previousCommand,agent}){let original={};if(fs.existsSync(file)){try{original=JSON.parse(fs.readFileSync(file,'utf8'));}catch{throw new Error('Agent settings are not valid JSON. Nothing was changed.');}}const result=merge(original,command,enabled,previousCommand,agent);fs.mkdirSync(path.dirname(file),{recursive:true});if(fs.existsSync(file))fs.copyFileSync(file,file+'.aura-backup-'+Date.now());const tmp=file+'.aura-tmp-'+process.pid;fs.writeFileSync(tmp,JSON.stringify(result,null,2)+'\n',{mode:0o600});fs.renameSync(tmp,file);return result;}
function commandFor(exe,script,registry,agent){
 const quote=s=>"'"+s.replace(/'/g,"''")+"'",args=[script,registry,agent].map(s=>'"'+s.replace(/"/g,'\\"')+'"').join(' ');
 // Explicit pipes are required: Windows treats the packaged Electron executable as a GUI app.
 const code=`$env:ELECTRON_RUN_AS_NODE='1';$OutputEncoding=[Text.UTF8Encoding]::new($false);[Console]::InputEncoding=[Text.UTF8Encoding]::new($false);[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);$payload=[Console]::In.ReadToEnd();$info=New-Object Diagnostics.ProcessStartInfo;$info.FileName=${quote(exe)};$info.Arguments=${quote(args)};$info.UseShellExecute=$false;$info.CreateNoWindow=$true;$info.RedirectStandardInput=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true;$info.StandardInputEncoding=[Text.UTF8Encoding]::new($false);$info.StandardOutputEncoding=[Text.UTF8Encoding]::new($false);$proc=New-Object Diagnostics.Process;$proc.StartInfo=$info;[void]$proc.Start();$errTask=$proc.StandardError.ReadToEndAsync();$proc.StandardInput.Write($payload);$proc.StandardInput.Close();$reply=$proc.StandardOutput.ReadToEnd();$proc.WaitForExit();[Console]::Out.Write($reply);$proc.Dispose();exit 0`;
 return 'powershell.exe -NoLogo -NoProfile -NonInteractive -EncodedCommand '+Buffer.from(code,'utf16le').toString('base64');
}
module.exports={merge,configure,commandFor};

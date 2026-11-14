const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
if(process.platform!=='win32')throw Error('Build the media helper on Windows.');
const root=path.join(__dirname,'../src/native');
const compiler=path.join(process.env.SystemRoot||'C:\\Windows','Microsoft.NET','Framework64','v4.0.30319','csc.exe');
fs.mkdirSync(root,{recursive:true});
execFileSync(compiler,['/nologo','/optimize+','/target:exe','/platform:x64','/out:'+path.join(root,'AuraMediaKeys.exe'),path.join(root,'MediaKeys.cs')],{windowsHide:true,stdio:'inherit'});
console.log('Built persistent Windows media command helper.');

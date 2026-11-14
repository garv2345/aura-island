const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
for(const file of fs.readdirSync(path.join(__dirname,'../src'))){if(!/\.(js|cjs)$/.test(file))continue;const result=spawnSync(process.execPath,['--check',path.join(__dirname,'../src',file)],{stdio:'inherit',windowsHide:true});if(result.status!==0)process.exit(result.status||1);}
console.log('All application JavaScript syntax checks passed.');

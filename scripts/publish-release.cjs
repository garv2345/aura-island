'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process'),yaml=require('js-yaml');
const OWNER='garv2345',REPO='aura-island-releases',API='https://api.github.com';
async function digest(file){const sha256=crypto.createHash('sha256'),sha512=crypto.createHash('sha512');for await(const chunk of fs.createReadStream(file)){sha256.update(chunk);sha512.update(chunk);}return {sha256:sha256.digest('hex'),sha512:sha512.digest('base64')};}
async function validate(directory,version){
 const dir=path.resolve(directory),name='Aura-Island-Setup-'+version+'.exe',manifest=path.join(dir,'latest.yml'),info=yaml.load(fs.readFileSync(manifest,'utf8'));
 if(info.version!==version||info.path!==name||info.files?.length!==1||info.files[0].url!==name)throw Error('Update metadata must name this version’s setup installer.');
 const file=path.join(dir,name),stat=fs.statSync(file),hash=await digest(file);
 if(info.sha512!==hash.sha512||info.files[0].sha512!==hash.sha512||info.files[0].size!==stat.size)throw Error('Installer size or SHA-512 does not match latest.yml. Rebuild before publishing.');
 const files=[name,name+'.blockmap','latest.yml'];
 const assets=[];for(const item of files){const p=path.join(dir,item),size=fs.statSync(p).size;if(!size)throw Error('Empty release asset: '+item);assets.push({name:item,path:p,size,...await digest(p)});}
 const sums=assets.map(a=>a.sha256+'  '+a.name).join('\n')+'\n';fs.writeFileSync(path.join(dir,'SHA256SUMS.txt'),sums);const sumFile=path.join(dir,'SHA256SUMS.txt');assets.push({name:'SHA256SUMS.txt',path:sumFile,size:fs.statSync(sumFile).size,...await digest(sumFile)});return assets;
}
function gitToken(){const r=spawnSync('git',['credential','fill'],{input:'protocol=https\nhost=github.com\n\n',encoding:'utf8',windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'Never'},stdio:['pipe','pipe','pipe']});const token=r.stdout?.split(/\r?\n/).find(line=>line.startsWith('password='))?.slice(9);if(r.status!==0||!token)throw Error('Sign into GitHub with Git/GitHub Desktop before publishing.');return token;}
function authenticatedRequest(token){return async(method,route,body,asset)=>{
 const url=route.startsWith('https://')?route:API+route;if(!url.startsWith(API+'/')&&!url.startsWith('https://uploads.github.com/repos/'+OWNER+'/'+REPO+'/releases/'))throw Error('Unexpected release host.');
 const headers={Accept:'application/vnd.github+json','User-Agent':'Aura-release-publisher',Authorization:'Bearer '+token};
 let payload;if(asset){headers['Content-Type']='application/octet-stream';headers['Content-Length']=String(asset.size);payload=fs.createReadStream(asset.path);}else if(body!==undefined){headers['Content-Type']='application/json';payload=JSON.stringify(body);}
 const response=await fetch(url,{method,headers,body:payload,...(asset?{duplex:'half'}:{}),redirect:'error',signal:AbortSignal.timeout(asset?600000:60000)});
 if(response.status===404&&method==='GET')return null;if(!response.ok)throw Error('GitHub '+method+' failed with HTTP '+response.status+'.');return response.status===204?{}:response.json();
};}
async function publish({directory,version,request}){
 // Validate every asset before creating or publishing anything remotely.
 const assets=await validate(directory,version),base='/repos/'+OWNER+'/'+REPO,tag='v'+version;
 let repo=await request('GET',base);
 if(!repo){const user=await request('GET','/user');if(user.login!==OWNER)throw Error('Use the GitHub account that owns Aura.');repo=await request('POST','/user/repos',{name:REPO,private:false,auto_init:true,description:'Public Aura Island Windows installers and update metadata. Source maintained separately.'});}
 if(repo.private||repo.full_name!==OWNER+'/'+REPO)throw Error('The configured update repository must be public and owned by Aura’s publisher.');
 const latest=await request('GET',base+'/releases/latest');if(latest&&!require('../src/updates.cjs').newer(version,latest.tag_name?.replace(/^v/,'')))throw Error('Publish a version newer than the current public release.');
 let release=await request('GET',base+'/releases/tags/'+tag);
 if(release&&!release.draft)throw Error('This version is already published. Increment the app version instead of replacing it.');
 if(!release)release=await request('POST',base+'/releases',{tag_name:tag,name:'Aura Island '+version,draft:true,prerelease:false,body:'Install the setup program once. Then open Aura → Settings → General → Updates for later releases.\n\nDownloads are verified before installation. Aura waits for your Restart and install click.\n\nThis repository contains public installers and update files. The source repository remains private; packaged Electron code is inspectable.'});
 const upload=release.upload_url.split('{')[0];
 for(const asset of assets){const existing=release.assets?.find(a=>a.name===asset.name);if(existing){if(existing.size!==asset.size||existing.digest!=='sha256:'+asset.sha256)throw Error('Existing draft asset differs: '+asset.name);continue;}await request('POST',upload+'?name='+encodeURIComponent(asset.name),undefined,asset);console.log('Uploaded '+asset.name);}
 const published=await request('PATCH',base+'/releases/'+release.id,{draft:false,make_latest:'true'});if(!published||published.draft)throw Error('Release did not publish.');return published.html_url;
}
if(require.main===module){const root=path.resolve(__dirname,'..'),version=require(path.join(root,'package.json')).version;publish({directory:process.argv[2]||path.join(root,'release'),version,request:authenticatedRequest(gitToken())}).then(url=>console.log('Published '+url)).catch(error=>{console.error(error.message);process.exitCode=1;});}
module.exports={validate,publish};

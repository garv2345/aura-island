const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,webPreferences:{sandbox:true}});try{
 const file=path.resolve('test-output/video-analysis.html');await win.loadFile(file);
 const data=await win.webContents.executeJavaScript(`(async()=>{const v=document.querySelector('video');v.src=${JSON.stringify(pathToFileURL('C:/Users/garvm/Downloads/robo-demo.mp4').href)};await new Promise((r,j)=>{v.onloadedmetadata=r;v.onerror=j});const c=document.createElement('canvas');c.width=1440;c.height=880;const ctx=c.getContext('2d');ctx.fillStyle='#222';ctx.fillRect(0,0,c.width,c.height);for(const [i,t] of [1.65,6.75,11.58,14.8].entries()){await new Promise(r=>{v.onseeked=r;v.currentTime=t});const x=i%2*720,y=Math.floor(i/2)*440;ctx.drawImage(v,0,0,720,420,x,y,720,420);ctx.fillStyle='white';ctx.font='14px sans-serif';ctx.fillText(t+'s',x+10,y+435);}return c.toDataURL('image/png')})()`);
 fs.writeFileSync('test-output/video-gap-review.png',Buffer.from(data.split(',')[1],'base64'));app.exit(0);
 }catch(e){console.error(e);app.exit(1);}});

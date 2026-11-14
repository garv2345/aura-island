const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
app.whenReady().then(async () => {
  const win = new BrowserWindow({show:false,webPreferences:{sandbox:true}});
  try {
    const out=path.resolve('test-output');fs.mkdirSync(out,{recursive:true});
    const html=path.join(out,'video-analysis.html');fs.writeFileSync(html,'<!doctype html><video muted></video>');await win.loadFile(html);
    const result=await win.webContents.executeJavaScript(`(async()=>{
      const v=document.querySelector('video');v.src=${JSON.stringify(pathToFileURL(process.argv[2]).href)};
      await new Promise((resolve,reject)=>{v.onloadedmetadata=resolve;v.onerror=()=>reject(new Error('Video decode failed'));});
      const c=document.createElement('canvas');c.width=1800;c.height=900;const ctx=c.getContext('2d');ctx.fillStyle='#222';ctx.fillRect(0,0,c.width,c.height);
      const duration=v.duration;
      for(let i=0;i<12;i++){v.currentTime=Math.min(duration-.05,i*.15);await new Promise(r=>v.onseeked=r);const x=i%4*450,y=Math.floor(i/4)*300;const scale=450/v.videoWidth;ctx.drawImage(v,0,0,v.videoWidth,420,x,y,450,262.5);ctx.fillStyle='white';ctx.font='14px sans-serif';ctx.fillText(v.currentTime.toFixed(2)+'s',x+12,y+286);}
      return {duration,width:v.videoWidth,height:v.videoHeight,image:c.toDataURL('image/png')};
    })()`);
    fs.writeFileSync(path.join(out,'opening-frames.png'),Buffer.from(result.image.split(',')[1],'base64'));delete result.image;console.log(JSON.stringify(result));app.exit(0);
  } catch(e){console.error(e);app.exit(1);}
});


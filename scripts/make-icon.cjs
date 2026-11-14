// Original code-drawn Aura icon; no external art assets.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const size = 256, pixels = Buffer.alloc((size * 4 + 1) * size);
for (let y=0;y<size;y++) for(let x=0;x<size;x++) {
  const offset=y*(size*4+1)+1+x*4;
  const rounded=(cx,cy,w,h,r)=>{const dx=Math.max(Math.abs(x-cx)-(w/2-r),0),dy=Math.max(Math.abs(y-cy)-(h/2-r),0);return dx*dx+dy*dy<r*r;};
  if(!rounded(128,128,232,232,70)) continue;
  let color=[0,0,0,255];
  if(rounded(91,126,25,65,12)||rounded(165,126,25,65,12))color=[255,255,255,255];
  pixels.set(color,offset);
}
function crc(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),hash=Buffer.alloc(4);len.writeUInt32BE(data.length);hash.writeUInt32BE(crc(Buffer.concat([name,data])));return Buffer.concat([len,name,data,hash]);}
const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
const ico=Buffer.alloc(22);ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12);ico.writeUInt32LE(png.length,14);ico.writeUInt32LE(22,18);
fs.writeFileSync(path.join(__dirname,'../src/icon.png'),png);fs.writeFileSync(path.join(__dirname,'../src/icon.ico'),Buffer.concat([ico,png]));

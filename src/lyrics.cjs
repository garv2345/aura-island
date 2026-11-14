const wait=ms=>new Promise(r=>setTimeout(r,ms));
function parseLrc(text){return String(text||'').split('\n').slice(0,2000).flatMap(line=>{const matches=[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)],words=line.replace(/^(?:\[\d+:\d+(?:\.\d+)?\])+\s*/,'').trim();return matches.map(m=>({at:Number(m[1])*60+Number(m[2]),text:words.slice(0,1000)}));}).sort((a,b)=>a.at-b.at);}
class Lyrics{
  constructor(fetcher=fetch){this.fetcher=fetcher;this.cache=new Map();this.pending=new Map();this.queue=Promise.resolve();this.last=0;this.retryAt=0;}
  get(song){if(!song?.title||!song.artist)return Promise.resolve({lines:[],error:'Play a song with title and artist metadata.'});const key=song.artist+'|'+song.title;if(this.cache.has(key))return Promise.resolve(this.cache.get(key));if(this.pending.has(key))return this.pending.get(key);
    const job=this.queue.catch(()=>{}).then(async()=>{if(Date.now()<this.retryAt)return {lines:[],error:'Lyrics service is busy. Please try another track later.'};await wait(Math.max(0,300-(Date.now()-this.last)));this.last=Date.now();const query=new URLSearchParams({track_name:String(song.title).slice(0,200),artist_name:String(song.artist).slice(0,200)});if(song.duration>=1&&song.duration<=3600)query.set('duration',String(Math.round(song.duration)));
      const response=await this.fetcher('https://lrclib.net/api/get?'+query,{headers:{'User-Agent':'Aura-Island/0.4.3 (local academic desktop client)'},signal:AbortSignal.timeout(10000)});
      if([429,503].includes(response.status)){const raw=response.headers.get('retry-after'),seconds=Number(raw);const delay=Number.isFinite(seconds)&&seconds>0?seconds*1000:Math.max(1000,Date.parse(raw)-Date.now()||1000);this.retryAt=Date.now()+delay+Math.random()*delay*.2;return {lines:[],error:'Lyrics service asked Aura to wait. Try again later.'};}
      if(!response.ok)return {lines:[],error:'No lyrics found for this track.'};const json=await response.json();const result={lines:parseLrc(json.syncedLyrics),plain:String(json.plainLyrics||'').slice(0,12000),source:'LRCLIB',track:key};this.cache.set(key,result);if(this.cache.size>8)this.cache.delete(this.cache.keys().next().value);return result;
    }).finally(()=>this.pending.delete(key));this.pending.set(key,job);this.queue=job;return job;
  }
}
module.exports={Lyrics,parseLrc};

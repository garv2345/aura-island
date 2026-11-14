(function(root){
  'use strict';
  function position(media,now=Date.now()){
    const start=Number.isFinite(media.position)?Math.max(0,media.position):0;
    const elapsed=media.playing&&Number.isFinite(media.sampledAt)?Math.max(0,(now-media.sampledAt)/1000):0;
    const value=start+elapsed;
    return Number.isFinite(media.duration)&&media.duration>0?Math.min(value,media.duration):value;
  }
  function frame(lines,seconds,duration=0){
    let index=-1;
    for(let i=0;i<lines.length;i++){if(lines[i].at<=seconds)index=i;else break;}
    if(index<0)return {index:-1,progress:0,word:-1,interval:600};
    const line=lines[index],next=lines[index+1]?.at;
    const end=Number.isFinite(next)&&next>line.at?next:duration>line.at?duration:line.at+6;
    const progress=Math.max(0,Math.min(1,(seconds-line.at)/Math.max(.1,end-line.at)));
    const count=line.text.trim().split(/\s+/).filter(Boolean).length;
    return {index,progress,word:count?Math.min(count-1,Math.floor(progress*count)):-1,interval:Math.max(280,Math.min(800,(end-line.at)*1000/Math.max(1,count)))};
  }
  function time(value){const seconds=Math.floor(Math.max(0,Number.isFinite(value)?value:0));return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
  const api={position,frame,time};if(typeof module!=='undefined')module.exports=api;else root.AuraMusicTiming=api;
})(typeof window==='undefined'?globalThis:window);

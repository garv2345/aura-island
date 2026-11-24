(function () {
  'use strict';
  const eyes = {
    neutral: '<rect x="70" y="81" width="17" height="25" rx="8.5"/><rect x="113" y="81" width="17" height="25" rx="8.5"/>',
    happy: '<path d="M70 97 Q78 80 87 97 M113 97 Q121 80 130 97" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>',
    focus: '<rect x="67" y="91" width="22" height="8" rx="4"/><rect x="111" y="91" width="22" height="8" rx="4"/>',
    wink: '<rect x="70" y="80" width="17" height="26" rx="8"/><path d="M113 96 Q122 83 131 96" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
    love: '<path d="M79 106 L67 92 C60 81 76 76 79 86 C83 76 98 81 91 92 Z M122 106 L110 92 C103 81 119 76 122 86 C126 76 141 81 134 92 Z"/>',
    dizzy: '<path d="M79 94 c12 -16 -17 -22 -15 -3 c2 22 30 16 26 -2 M122 94 c12 -16 -17 -22 -15 -3 c2 22 30 16 26 -2" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    sleepy: '<path d="M69 90 Q79 104 89 90 M111 90 Q121 104 131 90" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
    curious: '<rect x="70" y="85" width="16" height="17" rx="8"/><rect x="113" y="77" width="18" height="30" rx="9"/>',
    thinking: '<circle cx="79" cy="93" r="7"/><circle cx="122" cy="93" r="7"/><path d="M68 73 L87 69 M113 69 L132 73" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    error: '<path d="M69 83 L87 103 M87 83 L69 103 M113 83 L131 103 M131 83 L113 103" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
    ,surprised:'<rect x="68" y="75" width="20" height="34" rx="10"/><rect x="112" y="75" width="20" height="34" rx="10"/>'
    ,sad:'<path d="M69 101 Q79 87 89 101 M111 101 Q121 87 131 101" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>'
  };
  const labels = { neutral:'Ready', happy:'Happy', focus:'Focused', wink:'Wink', love:'Loved', dizzy:'Dizzy', sleepy:'Sleepy', curious:'Curious', thinking:'Thinking', error:'Oops',surprised:'Surprised',sad:'Sad' };
  let prefs={...AuraPreferences.defaults},mood = 'neutral', baseMood='neutral',blinkTimer, sleepTimer, restoreTimer,personalityTimer,danceTimer,musicPlaying=false,lastDanceKey='',lastDanceAt=0,danceAnimations=new Set(), gazeFrame = 0, lastInteraction = 0, animations = new Set();
  const counters = { blinks: 0, reactions: 0, gazeFrames: 0,pokes:0,dancePulses:0 };
  let pokeTimes=[],pokeAnimation;
  const nodes = () => document.querySelectorAll('[data-robo]');
  function svg() { return `<svg viewBox="0 0 200 155" aria-hidden="true"><g class="robo-shell"><path class="antenna" d="M100 48 V29"/><circle class="antenna-tip" cx="100" cy="24" r="7"/><rect class="robo-ear" x="17" y="73" width="18" height="35" rx="9"/><rect class="robo-ear" x="165" y="73" width="18" height="35" rx="9"/><rect class="robo-head" x="26" y="47" width="148" height="89" rx="44"/><path class="robo-shine" d="M49 72 Q65 54 92 56"/><rect class="robo-visor" x="43" y="65" width="114" height="54" rx="27"/><g class="robo-gaze"><g class="robo-eyes">${eyes[mood]}</g></g><g class="outfit-layer"></g></g><g class="robo-zzz"><text x="167" y="49">z</text><text x="178" y="29">z</text></g></svg>`; }
  const outfits={none:'',party:'<path d="M65 53 L100 -3 L135 53 Z" fill="#bf82df"/><circle cx="100" cy="-3" r="7" fill="#f8d96b"/><circle cx="91" cy="28" r="4" fill="#fff"/><circle cx="108" cy="42" r="4" fill="#f6da77"/>',crown:'<path d="M62 47 L57 15 L82 30 L100 3 L119 30 L143 15 L138 47 Z" fill="#f2d05b"/><circle cx="100" cy="33" r="5" fill="#e6749b"/>',sunglasses:'<path d="M53 81 H88 V99 Q68 114 53 97 Z M112 81 H147 V97 Q133 114 112 99 Z" fill="#272636" stroke="#76728b" stroke-width="4"/><path d="M88 87 Q100 80 112 87" fill="none" stroke="#76728b" stroke-width="4"/>'};
  function refresh() { const stateColor=baseMood==='error'?prefs.errorColor:baseMood==='happy'?prefs.doneColor:['focus','thinking','curious'].includes(baseMood)?prefs.workColor:null;for (const node of nodes()) { if (!node.firstElementChild) node.innerHTML = svg(); node.querySelector('svg').setAttribute('viewBox',document.body.dataset.bot==='eyes'&&node.dataset.full!=='true'?'45 62 110 62':'0 -12 200 174');node.dataset.mood = mood;node.classList.toggle('robo-dancing',canDance()); node.setAttribute('aria-label',prefs.botName+': '+labels[mood]);node.style.color=prefs.trafficEyes&&stateColor?stateColor:prefs.eyeColor;node.querySelector('.robo-eyes').innerHTML = eyes[prefs.faces?mood:'neutral'];node.querySelector('.outfit-layer').innerHTML=outfits[AuraPreferences.outfit(prefs,prefs.progress?.tasks||0)]||''; } }
  function animate(el, frames, options) { if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return; const a = el.animate(frames, options); animations.add(a); a.finished.catch(()=>{}).finally(()=>animations.delete(a)); }
  function poke(node){
    const now=Date.now();pokeTimes=pokeTimes.filter(t=>now-t<1800);pokeTimes.push(now);counters.pokes++;wake();
    const dizzy=pokeTimes.length>=4;
    setMood(dizzy?'dizzy':['happy','wink','love'][(pokeTimes.length-1)%3],{temporary:dizzy?2800:1400,react:false});
    if(!node||matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden)return;
    pokeAnimation?.cancel();const shell=node.querySelector('.robo-shell');
    if(!shell)return;
    const a=shell.animate([{transform:'rotate(0deg) scale(1)'},{transform:'rotate(-16deg) translateY(-4px) scale(1.08,.94)',offset:.16},{transform:'rotate(15deg) translateY(-7px) scale(.96,1.06)',offset:.36},{transform:'rotate(-10deg) translateY(-2px)',offset:.57},{transform:'rotate(7deg)',offset:.76},{transform:'rotate(0deg) scale(1)'}],{duration:dizzy?850:560,easing:'ease-out'});
    pokeAnimation=a;animations.add(a);a.finished.catch(()=>{}).finally(()=>{animations.delete(a);if(pokeAnimation===a)pokeAnimation=null;});
  }
  document.addEventListener('click',e=>{const node=e.target.closest('[data-robo]')||e.target.closest('.hub-bot,#brand')?.querySelector('[data-robo]');if(!node||document.body.classList.contains('buddy-dragging'))return;e.preventDefault();e.stopImmediatePropagation();poke(node);});
  function setMood(next, { temporary = 0, react = true } = {}) {
    if (!eyes[next]) return; clearTimeout(restoreTimer); if (mood === next) { refresh(); if(temporary)restoreTimer=setTimeout(()=>setMood(baseMood),temporary); return; }
    mood = next; refresh();
    const label=document.querySelector('#moodLabel');if(label)label.textContent=labels[mood];
    if (react) { counters.reactions++; for (const node of nodes()) animate(node.querySelector('.robo-shell'), [{transform:'translateY(0) scale(1)'},{transform:'translateY(3px) scale(1.035,.95)',offset:.25},{transform:'translateY(-3px) scale(.98,1.025)',offset:.55},{transform:'translateY(0) scale(1)'}], {duration:480,easing:'cubic-bezier(.2,.7,.2,1)'}); }
    scheduleBlink(); if (temporary) restoreTimer = setTimeout(()=>setMood(baseMood),temporary);
  }
  function scheduleBlink() {
    clearTimeout(blinkTimer); if (!prefs.blinking||mood === 'sleepy' || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    blinkTimer = setTimeout(()=>{ counters.blinks++; for(const node of nodes()) animate(node.querySelector('.robo-eyes'),[{transform:'scaleY(1)'},{transform:'scaleY(.08)',offset:.48},{transform:'scaleY(1)'}],{duration:155});scheduleBlink(); }, 4200 + Math.random()*4200);
  }
  function personality(){clearTimeout(personalityTimer);personalityTimer=null;if(!prefs.idleExpressions||!prefs.faces||prefs.performance==='light'||baseMood!=='neutral'||document.hidden)return;personalityTimer=setTimeout(()=>{personalityTimer=null;if(baseMood!=='neutral'||mood==='sleepy')return;const next=['curious','happy','wink'][Math.floor(Math.random()*3)];setMood(next,{temporary:1300});personality();},9000+Math.random()*6000);}
  function setActivity(status){const next={working:'focus',waiting:'curious',done:'happy',error:'error',thinking:'thinking',idle:'neutral'}[status]||'neutral';baseMood=next;clearTimeout(personalityTimer);setMood(next);if(next==='neutral')personality();wake();}
  function wake() { clearTimeout(sleepTimer); if (mood === 'sleepy') setMood(baseMood); if(!personalityTimer&&baseMood==='neutral')personality();if(prefs.sleepEffect)sleepTimer = setTimeout(()=>{ if (!['focus','thinking','error'].includes(baseMood)){clearTimeout(personalityTimer);personalityTimer=null;setMood('sleepy');} },prefs.sleepMinutes*60000); }
  function canDance(){return !['focus','thinking','error','curious'].includes(baseMood)&&musicPlaying&&prefs.dancing&&prefs.performance!=='light'&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches;}
  function music(playing){
    musicPlaying=playing;clearTimeout(danceTimer);
    for(const node of nodes())node.classList.toggle('robo-dancing',canDance());
    if(!canDance()){for(const animation of danceAnimations)animation.cancel();danceAnimations.clear();lastDanceKey='';}
  }
  function lyricPulse({key,interval=500,line=false}){
    if(!canDance()||key===lastDanceKey)return;
    const now=performance.now();if(now-lastDanceAt<250)return;lastDanceAt=now;lastDanceKey=key;counters.dancePulses++;
    const direction=counters.dancePulses%2?1:-1,tilt=(line?11:6)*direction,lift=line?-7:-4;
    for(const node of nodes()){
      const shell=node.querySelector('.robo-shell');if(!shell)continue;
      for(const animation of [...danceAnimations])if(animation.effect?.target===shell){animation.cancel();danceAnimations.delete(animation);}
      const animation=shell.animate([{transform:'rotate(0deg) translateY(0) scale(1)'},{transform:`rotate(${tilt}deg) translateY(${lift}px) scale(1.04,.97)`,offset:.35},{transform:`rotate(${-tilt*.45}deg) translateY(-1px) scale(.98,1.03)`,offset:.72},{transform:'rotate(0deg) translateY(0) scale(1)'}],{duration:Math.max(280,Math.min(650,interval)),easing:'cubic-bezier(.2,.65,.3,1)'});
      animations.add(animation);danceAnimations.add(animation);animation.finished.catch(()=>{}).finally(()=>{animations.delete(animation);danceAnimations.delete(animation);});
    }
  }
  function configure(next){prefs={...prefs,...next};refresh();scheduleBlink();wake();music(musicPlaying);}
  document.addEventListener('pointermove',e=>{
    if (document.hidden) return; const now=performance.now(); if(now-lastInteraction>1000){wake();lastInteraction=now;}
    if(gazeFrame) return; const x=e.clientX,y=e.clientY;
    gazeFrame=requestAnimationFrame(()=>{gazeFrame=0;counters.gazeFrames++;for(const node of nodes()){const r=node.getBoundingClientRect(); if(!r.width) continue;const dx=Math.max(-4,Math.min(4,(x-r.x-r.width/2)/45)),dy=Math.max(-2,Math.min(3,(y-r.y-r.height/2)/65));node.querySelector('.robo-gaze').style.transform=`translate(${dx}px,${dy}px)`;}});
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(blinkTimer);clearTimeout(sleepTimer);clearTimeout(danceTimer);for(const node of nodes())node.classList.remove('robo-dancing');clearTimeout(personalityTimer);personalityTimer=null;for(const a of animations)a.cancel();}else{scheduleBlink();wake();music(musicPlaying);}});
  window.AuraRobo = { poke,setMood,setActivity,configure,music,lyricPulse, refresh, wake, moods: labels, diagnostics:()=>({...counters,mood,baseMood,animations:animations.size,musicPlaying,danceAllowed:canDance(),gazeActive:!!gazeFrame}) };
  refresh(); scheduleBlink(); wake();
})();

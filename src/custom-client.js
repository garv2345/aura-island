(function(){
  let ctx,scopeKey='',widgetTimer,lyricTimer,guardTimer,shortcutCapture=null,audio=null,audioClose,voiceUsed=false,battery=null,media={},system={},lyricTrack='',lyrics={lines:[]},saving=false,lyricNode=null,renderedLyrics=null,lyricAt=-2,lyricRows=[],danceKey='',danceLine=-1,lyricResize=null;
  const $=s=>document.querySelector(s),p=()=>ctx.state().settings;
  function clock(){if(!ctx)return new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});return new Date().toLocaleTimeString(p().language,{hour:'numeric',minute:'2-digit',...(p().clockFormat==='auto'?{}:{hour12:p().clockFormat==='12'})});}
  function rgba(hex,a){return `rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${a})`;}
  function appearance(){if(!ctx)return;const s=p();document.body.dataset.material=s.material;document.body.dataset.performance=s.performance;document.body.dataset.showEyes=String(s.showEyes);document.documentElement.style.setProperty('--robo-body',s.bodyColor);const palette={blue:'#4375c4',purple:'#805ac3',pink:'#b4649b',green:'#4d9a7e',orange:'#b87a48',grey:'#72727e'};const mood=AuraRobo.diagnostics().baseMood;const automatic=mood==='happy'?s.doneColor:mood==='error'?s.errorColor:['focus','thinking','curious'].includes(mood)?s.workColor:'#252532';let tint=palette[s.glassColor]||automatic;if(s.musicColor&&/^#[0-9a-f]{6}$/i.test(media.color||''))tint=media.color;document.documentElement.style.setProperty('--glass-background',rgba(tint,1-s.transparency/100));}
  function widgets(){if(!ctx)return;for(const side of ['Left','Right']){const id=p()[side.toLowerCase()+'Widget'];let text='';if(id==='time')text=clock();if(id==='cpu')text=(ctx.stats().cpu??'—')+'% CPU';if(id==='ram')text=(ctx.stats().memory??'—')+'% RAM';if(id==='battery')text=(battery?.level!==undefined?Math.round(battery.level*100):system.battery??'—')+'%'+((battery?.charging??system.charging)?' ⚡':'');if(id==='wifi')text=system.wifi===undefined?'Wi-Fi ·':system.wifi?'Wi-Fi on':'Wi-Fi off';if(id==='bluetooth')text=system.bluetooth?'BT '+system.bluetooth:'Bluetooth ·';const node=$('#idle'+side);if(node){node.textContent=text;node.title=id==='bluetooth'?'Open Windows Bluetooth settings':id==='wifi'?'Open Windows Wi-Fi settings':text;}}
    $('#island').dataset.widgets=String([p().leftWidget,p().rightWidget].some(v=>v!=='nothing'));}
  function subscribe(){if(!ctx)return;const s=p(),needs={media:ctx.open()&&['music','home','peek'].includes(ctx.current()),system:[s.leftWidget,s.rightWidget].some(v=>['wifi','bluetooth'].includes(v)||v==='battery'&&!battery)};const key=JSON.stringify(needs);if(key!==scopeKey){scopeKey=key;ctx.api.nativeSubscribe(needs).then(onNative).catch(()=>{});}}
  function ensureLyrics(){
    if(!ctx)return;
    if(!p().lyrics){lyricTrack='';lyrics={lines:[],error:'Lyrics are off. Enable them to follow the song.'};return;}
    if(!media.title||!media.artist){lyricTrack='';lyrics={lines:[],error:'Play a song with title and artist information.'};return;}
    const key=media.artist+'|'+media.title;
    if(key===lyricTrack)return;
    lyricTrack=key;lyrics={lines:[],loading:true};danceKey='';danceLine=-1;
    ctx.api.lyrics().then(result=>{if(lyricTrack!==key)return;lyrics=result;updateLyrics();}).catch(()=>{if(lyricTrack!==key)return;lyrics={lines:[],error:'Lyrics are unavailable right now. Your music can keep playing.'};updateLyrics();});
  }
  function releaseLyricsView(){
    lyricResize?.disconnect();lyricResize=null;lyricNode=null;renderedLyrics=null;lyricRows=[];lyricAt=-2;
  }
  function setIcon(selector,name,tail=''){
    const node=$(selector);if(node&&node.dataset.mediaIcon!==name+tail){node.dataset.mediaIcon=name+tail;node.innerHTML=AuraIcons.icon(name)+tail;}
  }
  function onNative(data){
    if(!data)return;if(data.system){Object.assign(system,data.system);widgets();}
    if(data.media){
      const incoming={...data.media,suspended:!!data.media.suspended},changed=incoming.title!==media.title||incoming.artist!==media.artist;
      const visualChanged=['title','artist','sourceApp','playing','color','available','error','duration','suspended'].some(key=>incoming[key]!==media[key]);
      const seeked=Math.abs(AuraMusicTiming.position(media)-AuraMusicTiming.position(incoming))>.75;
      media=incoming.title?{...(changed?{position:0,duration:0}:media),...incoming}:{...incoming,playing:false,position:0,duration:0};
      if(changed)ensureLyrics();
      if(visualChanged){updateMusic();appearance();ctx.updateBar();}
      else if(seeked||media.playing&&!lyricTimer)updateLyrics();
    }
  }
  function updateMusic(){
    const player=AuraIcons.player(media),spotify=player.icon==='spotify';
    if($('#hubMusicIcon')){setIcon('#hubMusicIcon',media.sourceApp?player.icon:'spotify');$('#hubMusicIcon').classList.toggle('spotify',!media.sourceApp||spotify);}
    if($('#hubMusicName'))$('#hubMusicName').textContent=media.sourceApp?player.name:'Spotify';
    const hubState=$('#hubMusicState');if(hubState){hubState.textContent=media.suspended?'Open to refresh':media.playing?'Playing':media.title?'Paused':'Ready';hubState.dataset.playing=String(!!media.playing);}
    if($('#hubMusicTrack')){$('#hubMusicTrack').textContent=media.title||'Music';$('#hubMusicTrack').title=[media.title,media.artist].filter(Boolean).join(' · ');}
    if($('#musicSource')){setIcon('#musicSource',player.icon,'<span>'+ctx.esc(player.name)+'</span>');}
    if($('#musicAlbum')){setIcon('#musicAlbum',player.icon);$('#musicAlbum').classList.toggle('spotify',spotify);}
    const play=document.querySelector('[data-media="play"]');if(play){const label=media.playing?'Pause':'Play';setIcon('[data-media="play"]',media.playing?'pause':'play');play.disabled=!!media.suspended;play.title=media.suspended?'Refreshing media…':label;play.setAttribute('aria-label',media.suspended?'Refreshing media':label);}
    if($('#musicTitle'))$('#musicTitle').textContent=media.title||'Your next favourite.';
    if($('#musicArtist'))$('#musicArtist').textContent=media.artist||(media.available===false?'Windows media access is unavailable.':'Play a song in your music app.');
    const island=$('#island');island.dataset.music=String(!!media.playing);island.dataset.musicAmbient=String(!!p().musicAmbient);island.dataset.musicMotion=String(!!(p().dancing||p().musicAmbient)&&p().performance!=='light'&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches);island.style.setProperty('--music-color',/^#[0-9a-f]{6}$/i.test(media.color||'')?media.color:'#a88aff');
    const experience=$('#musicExperience');if(experience){experience.dataset.ambient=String(!!p().musicAmbient);experience.style.setProperty('--music-color',/^#[0-9a-f]{6}$/i.test(media.color||'')?media.color:'#9675ed');}
    AuraRobo.music(!!media.playing);updateLyrics();
  }
  function centerLyric(instant=false){
    const active=lyricRows[lyricAt],scroll=$('#lyricsScroll');
    if(!active||!scroll||!ctx.open()||ctx.current()!=='music')return;
    const target=Math.max(0,scroll.scrollTop+active.getBoundingClientRect().top-scroll.getBoundingClientRect().top-scroll.clientHeight/2+active.getBoundingClientRect().height/2);
    scroll.scrollTo({top:target,behavior:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function updateLyrics(){
    clearTimeout(lyricTimer);lyricTimer=null;if(!ctx)return;
    const visible=ctx.open()&&ctx.current()==='music'&&!document.hidden;
    const pos=AuraMusicTiming.position(media),lines=p().lyrics?lyrics.lines||[]:[],frame=AuraMusicTiming.frame(lines,pos,media.duration);
    const island=$('#island'),words=frame.index>=0?lines[frame.index].text.trim().split(/\s+/).length:0;island.style.setProperty('--music-pulse',String(media.playing?.5+.35*Math.pow(Math.sin(frame.progress*Math.max(1,words)*Math.PI),2):0));island.style.setProperty('--music-rise-duration',Math.max(1.4,Math.min(3.2,frame.interval*4/1000))+'s');
    const experience=$('#musicExperience');if(experience)experience.dataset.playing=String(!!media.playing&&visible);
    const progress=$('#musicProgress');if(progress){const value=media.duration>0?Math.min(100,pos/media.duration*100):0;progress.style.width=value+'%';progress.parentElement.setAttribute('aria-valuenow',String(Math.round(value)));}
    if($('#musicElapsed'))$('#musicElapsed').textContent=AuraMusicTiming.time(pos);
    if($('#musicDuration'))$('#musicDuration').textContent=AuraMusicTiming.time(media.duration);
    const node=$('#lyricLines');
    if(!node||!visible)releaseLyricsView();
    if(node&&visible){
      if(node!==lyricNode||renderedLyrics!==lyrics){
        lyricNode=node;renderedLyrics=lyrics;lyricAt=-2;lyricResize?.disconnect();lyricResize=new ResizeObserver(()=>centerLyric(true));lyricResize.observe($('#lyricsScroll'));
        node.dataset.mode=lines.length?'synced':lyrics.plain?'plain':'message';
        node.innerHTML=lines.length?lines.map(line=>'<li class="lyric-row'+(!line.text.trim()?' instrumental':'')+'">'+ctx.esc(line.text||'•••')+'</li>').join(''):lyrics.plain?'<li class="lyrics-plain">'+ctx.esc(lyrics.plain)+'</li>':'<li class="lyrics-message">'+ctx.esc(lyrics.error||(lyrics.loading?'Finding your lyrics…':'Play a song to bring this space to life.'))+'</li>';
        lyricRows=[...node.querySelectorAll('.lyric-row')];
        const credit=$('#lyricsCredit');if(credit&&p().lyrics)credit.textContent=lines.length?'Lyrics by LRCLIB · word highlights follow line timing':lyrics.plain?'Lyrics by LRCLIB · timing unavailable':'Lyrics by LRCLIB';
      }
      if(frame.index!==lyricAt){
        if(lyricAt>=0&&lyricRows[lyricAt])lyricRows[lyricAt].textContent=lines[lyricAt]?.text||'•••';
        lyricAt=frame.index;
        lyricRows.forEach((row,i)=>{row.classList.toggle('active',i===lyricAt);row.classList.toggle('past',i<lyricAt);if(i===lyricAt)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');});
        const active=lyricRows[lyricAt];
        if(active){
          if(p().wordByWord&&lines[lyricAt].text.trim())active.innerHTML=lines[lyricAt].text.trim().split(/\s+/).map(word=>'<span class="lyric-word">'+ctx.esc(word)+'</span>').join(' ');
          centerLyric();
        }
      }
      const words=lyricRows[lyricAt]?.querySelectorAll('.lyric-word')||[];
      words.forEach((word,i)=>word.style.setProperty('--word-fill',Math.max(0,Math.min(1,frame.progress*words.length-i))*100+'%'));
    }
    if(media.playing&&!document.hidden&&p().dancing&&frame.index>=0&&frame.word>=0){
      const key=lyricTrack+'|'+frame.index+'|'+frame.word;
      if(key!==danceKey){danceKey=key;AuraRobo.lyricPulse({key,interval:frame.interval,line:frame.index!==danceLine});danceLine=frame.index;}
    }
    if(media.playing&&!document.hidden&&(visible||p().dancing&&p().lyrics))lyricTimer=setTimeout(updateLyrics,p().performance==='light'?1000:200);
  }
  function refresh(){if(!ctx)return;appearance();widgets();subscribe();ensureLyrics();updateMusic();if(ctx.current()==='guardPrompt')guardTick();}
  async function save(changes,{redraw=true}={}){const top=$('#page').scrollTop;try{await ctx.settings(changes);if(redraw){ctx.render();$('#page').scrollTop=top;}refresh();}catch{ctx.render();$('#page').scrollTop=top;} }
  function value(raw){if(raw==='true')return true;if(raw==='false')return false;if(/^[\d.]+$/.test(raw))return Number(raw);return raw;}
  function updateUpdater(){const button=$('#auraUpdateButton');if(!button)return;const u=AuraCustomize.updateModel(ctx.state().updateState);button.dataset.action=u.action;button.textContent=u.label;button.disabled=u.disabled;$('#auraUpdateStatus').textContent=u.message;const progress=$('#auraUpdateProgress');progress.hidden=!u.progress;progress.value=u.percent;}
  async function action(name,button){const api=ctx.api;
    if(name==='update-installer')return api.external('https://github.com/garv2345/aura-island-releases/releases/latest');
    if(['update-check','update-download','update-install'].includes(name)){const method={'update-check':'updateCheck','update-download':'updateDownload','update-install':'updateInstall'}[name];ctx.state().updateState=await api[method]();updateUpdater();return;}
    if(name==='position-browser')return save({positionAnchor:'top-center',positionX:0,positionY:112,float:false});
    if(name==='position-reset')return save({positionAnchor:'top-center',positionX:0,positionY:0,float:false});
    if(name==='save-bot-name')return save({botName:$('#botName').value});
    if(name==='save-guard-custom')return save({guardCustom:$('#guardCustom').value});
    if(name==='reset-shortcuts')return save({shortcuts:structuredClone(AuraPreferences.defaults.shortcuts)});
    if(name==='reset-preferences'){const settings=await api.resetPreferences();ctx.replaceSettings(settings);ctx.render();refresh();return;}
    if(name==='restart')return api.restart();
    if(name==='graphics-settings')return api.systemSettings('graphics');
    if(name==='test-guard')return api.guardTest();
    if(name==='guard-back'||name==='guard-anyway')return api.guardChoice(name==='guard-back'?'back':'anyway');
    if(name==='refresh-usage'){await ctx.api.usageRefresh();return;}
    if(name==='test-sound')return sound('done',true);
    if(name==='test-voice')return api.speak({test:true,text:'Hello. I am '+p().botName+'. Your desktop companion.'});
    if(name==='stop-voice')return api.speechStop();
    if(name==='voice'){voiceUsed=true;return;}
    if(name==='add-custom-app'||name==='choose-custom-program'){const result=await api.customAppAdd({name:$('#customAppName').value,url:$('#customAppUrl').value,program:name==='choose-custom-program'});ctx.replaceSettings(result);ctx.render();return;}
    if(name==='save-profile-name')return save({profileName:$('#profileName').value});
  }
  function sound(kind,test=false){if(!ctx||(!p().trafficSounds&&!test)||p().soundVolume===0)return;const freqs={done:[784,1046],waiting:[659,880],error:[220,164],working:[440]};const notes=freqs[kind];if(!notes)return;clearTimeout(audioClose);try{audio||=new AudioContext();audio.resume().catch(()=>{});const now=audio.currentTime,pack=p().soundPack;notes.forEach((freq,i)=>{const osc=audio.createOscillator(),gain=audio.createGain();osc.type=pack==='8bit'?'square':'sine';osc.frequency.value=freq*(pack==='bells'?1.5:1);const start=now+i*.13;gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(p().soundVolume/100*(pack==='soft'?.045:.08),start+.015);gain.gain.exponentialRampToValueAtTime(.0001,start+.32);osc.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+.34);});audioClose=setTimeout(()=>{audio?.close();audio=null;},1500);}catch{}}
  function guardTick(){clearTimeout(guardTimer);const prompt=ctx.guard();const node=$('#guardCountdown');if(!node||!prompt)return;const seconds=Math.max(0,Math.ceil((prompt.until-Date.now())/1000));node.textContent=seconds?String(seconds):'Ready';const go=$('[data-action=guard-anyway]');if(go)go.disabled=seconds>0;if(seconds)guardTimer=setTimeout(guardTick,250);}
  function onUpdate(update){if(update.updateState){ctx.state().updateState=update.updateState;updateUpdater();}if(update.nativeState)onNative(update.nativeState);if(update.signal){sound(update.signal);appearance();}if(update.settings)refresh();if(update.guardPrompt!==undefined)refresh();}
  function chatFinished(text){if(p().speakMode==='always'||p().speakMode==='whenTalk'&&voiceUsed)ctx.api.speak({text}).catch(()=>{});voiceUsed=false;}
  function initialize(options){ctx=options;AuraCustomize.init({state:ctx.state(),esc:ctx.esc});
    if(navigator.getBattery)navigator.getBattery().then(b=>{battery=b;const update=()=>{widgets();subscribe();};b.addEventListener('levelchange',update);b.addEventListener('chargingchange',update);update();}).catch(()=>{});
    for(const side of ['Left','Right'])$('#idle'+side).onclick=()=>{const which=p()[side.toLowerCase()+'Widget'];if(['wifi','bluetooth'].includes(which))ctx.api.systemSettings(which);else ctx.expand(true);};
    document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;try{
      if(b.dataset.roboSection){document.querySelector('#robo-'+b.dataset.roboSection)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});document.querySelectorAll('[data-robo-section]').forEach(node=>node.setAttribute('aria-current',String(node===b)));return;}
      if(b.dataset.positionNudge){const direction=b.dataset.positionNudge,axis=['left','right'].includes(direction)?'positionX':'positionY',step=['left','up'].includes(direction)?-10:10;return save({[axis]:(Number(p()[axis])||0)+step});}
      if(b.dataset.pref)return save({[b.dataset.pref]:value(b.dataset.value)});
      if(b.dataset.outfit)return save({outfit:b.dataset.outfit});
      if(b.dataset.guardSite){const list=p().guardSites.includes(b.dataset.guardSite)?p().guardSites.filter(v=>v!==b.dataset.guardSite):[...p().guardSites,b.dataset.guardSite];return save({guardSites:list});}
      if(b.dataset.previewState){AuraRobo.setActivity(b.dataset.previewState);setTimeout(()=>ctx.updateBar(true),1800);return;}
      if(b.dataset.demoStatus){await ctx.api.testEvent(b.dataset.demoStatus);return;}
      if(b.dataset.captureShortcut){shortcutCapture={id:b.dataset.captureShortcut,node:b};b.textContent='Press shortcut… (Esc cancels)';b.classList.add('capturing');return;}
      if(b.dataset.openCustom)return await ctx.api.customAppOpen(b.dataset.openCustom);
      if(b.dataset.removeCustom){const s=await ctx.api.customAppRemove(b.dataset.removeCustom);ctx.replaceSettings(s);ctx.render();return;}
      if(b.dataset.adapterUpdate){const s=await ctx.api.adapterSet({agent:b.dataset.adapterUpdate,enabled:true});ctx.replaceSettings(s);ctx.render();ctx.toast('Hooks updated. Review the changed permission hook in your agent.');return;}
      if(b.dataset.adapter){const s=await ctx.api.adapterSet({agent:b.dataset.adapter,enabled:!p().adapters?.[b.dataset.adapter]});ctx.replaceSettings(s);ctx.render();ctx.toast(s.adapters[b.dataset.adapter]?'Adapter installed. Review the hooks in your agent before use.':'Aura adapter removed. Other hooks were kept.');return;}
      if(b.dataset.action)await action(b.dataset.action,b);
    }catch(e){ctx.toast(e.message.replace(/^Error invoking remote method '[^']+': Error: /,''));}});
    document.addEventListener('change',e=>{const t=e.target;if(t.dataset.positionOffset){const key=t.dataset.positionOffset;save({[key]:Number(t.value)},{redraw:false}).then(()=>{t.value=p()[key];});}if(t.dataset.prefToggle)save({[t.dataset.prefToggle]:t.checked});if(t.dataset.appToggle){const list=p().appsEnabled.includes(t.dataset.appToggle)?p().appsEnabled.filter(v=>v!==t.dataset.appToggle):[...p().appsEnabled,t.dataset.appToggle];save({appsEnabled:list});}if(t.dataset.prefColor)save({[t.dataset.prefColor]:t.value});if(t.dataset.prefRange)save({[t.dataset.prefRange]:Number(t.value)},{redraw:false});});
    document.addEventListener('input',e=>{const t=e.target;if(t.id==='prefSearch'){const q=t.value.toLowerCase();document.querySelectorAll('.pref-row').forEach(row=>row.hidden=!row.textContent.toLowerCase().includes(q));}if(t.dataset.prefRange){t.nextElementSibling.textContent=t.value+'%';if(t.dataset.prefRange==='transparency'){p().transparency=Number(t.value);appearance();}}});
    document.addEventListener('keydown',async e=>{if(!shortcutCapture)return;e.preventDefault();e.stopImmediatePropagation();if(e.key==='Escape'){shortcutCapture=null;ctx.render();return;}if(['Control','Alt','Shift','Meta'].includes(e.key))return;if(!e.ctrlKey&&!e.altKey&&!e.metaKey){ctx.toast('Include Control, Alt or Windows.');return;}const keys=[e.ctrlKey?'Control':'',e.altKey?'Alt':'',e.shiftKey?'Shift':'',e.metaKey?'Super':'',e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key].filter(Boolean).join('+');const id=shortcutCapture.id;shortcutCapture=null;await save({shortcuts:{...p().shortcuts,[id]:keys}});},true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(lyricTimer);lyricTimer=null;releaseLyricsView();$('#island').style.setProperty('--music-pulse','0');const experience=$('#musicExperience');if(experience)experience.dataset.playing='false';}else refresh();});
    refresh();
  }
  window.AuraCustomizationClient={initialize,refresh,releasePage:releaseLyricsView,onUpdate,appearance,widgets,clock,date:()=>new Date().toLocaleDateString(ctx?p().language:undefined,{weekday:'short',day:'numeric',month:'short'}),chatFinished,guardTick,media:()=>media,diagnostics:()=>({audioActive:!!audio,nativeScopes:scopeKey,lyricTimer:!!lyricTimer,lyricRows:lyricRows.length,lyricObserver:!!lyricResize})};
})();

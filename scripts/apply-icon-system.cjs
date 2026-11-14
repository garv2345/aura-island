const fs=require('fs');function edit(file,fn){let s=fs.readFileSync(file,'utf8');const replace=(from,to)=>{if(!s.includes(from))throw new Error(file+': missing '+from.slice(0,70));s=s.replace(from,to);};fn(replace);fs.writeFileSync(file,s);}
edit('src/index.html',r=>{r('<link rel="stylesheet" href="island.css">','<link rel="stylesheet" href="island.css"><link rel="stylesheet" href="icons.css">');r('<script src="preferences.js">','<script src="icons.js"></script><script src="preferences.js">');r('title="Open Aura · meet Robo in Utilities"','title="Open or collapse Aura"');r('Settings <kbd>⌘</kbd>','Settings');});
edit('src/renderer.js',r=>{
r("const api = window.aura;","const api = window.aura;\nconst icon=name=>AuraIcons.icon(name);\nfor(const b of document.querySelectorAll('#islandActions button')){const name=b.id==='settingsIcon'?'settings':b.dataset.view;b.innerHTML=icon(name)+'<span>'+({home:'Home',chat:'Chat',tools:'Tools',settings:'Settings'}[name])+'</span>';}\ndocument.querySelector('#fold').innerHTML=icon('collapse');");
r('${navLabel(id,label)}</button>','${icon(id)}<span>${navLabel(id,label).replace(/^\\S+\\s{2}/u,\'\')}</span></button>');
r("${esc(media.title||'Music')}","${esc(media.sourceApp?AuraIcons.player(media).name:'Spotify / music')}");
r('<button data-view="music"><span class="hub-icon green">♫</span><span><strong>', '<button data-view="music" title="Spotify and Windows media controls" aria-label="Open Spotify and music controls"><span id="hubMusicIcon" class="hub-icon spotify">${icon(media.sourceApp?AuraIcons.player(media).icon:\'spotify\')}</span><span><strong id="hubMusicName">');
r("<small>${esc(media.artist||'Playback controls')}</small>","<small id=\"hubMusicTrack\">${esc(media.title||'Play, pause and skip')}</small>");
r('<button data-view="focus"><span class="hub-icon amber">◷</span>','<button data-view="focus" title="Start or manage a focus timer"><span class="hub-icon amber">${icon(\'focus\')}</span>');
r('<button data-view="chat"><span class="hub-icon blue">◌</span>','<button data-view="chat" title="Chat with Aura"><span class="hub-icon blue">${icon(\'chat\')}</span>');
r('<span class="hub-icon purple">⚙</span>','<span class="hub-icon purple">${icon(\'settings\')}</span>');
r("function liveMusicView(){", "function legacyLiveMusicView(){");

});


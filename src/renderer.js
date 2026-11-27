'use strict';
const api = window.aura;
const icon=name=>AuraIcons.icon(name);
document.querySelector('#islandActions').innerHTML='<div class="island-nav-primary" role="navigation" aria-label="Island features">'+[['home','home','Home'],['music','music','Music'],['chat','chat','Chat'],['clipboard','clipboard','Clipboard'],['note','note','Note'],['files','files','Files']].map(([view,glyph,label])=>'<button data-view="'+view+'" title="'+label+'">'+icon(glyph)+'<span>'+label+'</span></button>').join('')+'</div><div class="island-nav-controls"><button data-action="quick-menu" title="More features" aria-label="More features">'+icon('grid')+'</button><button id="volumeShortcut" data-action="volume-menu" title="Volume controls" aria-label="Volume controls">'+icon('volume')+'</button><button id="settingsIcon" title="Settings" aria-label="Open full settings">'+icon('settings')+'</button></div>';

document.querySelector('#fold').innerHTML=icon('collapse');
document.querySelector('#secondaryActivity').insertAdjacentHTML('afterbegin',icon('focus'));
const settingsMode=new URLSearchParams(location.search).get('settings')==='1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let state = { settings: {}, activities: [], clips: [] }, current = 'home', isOpen = false, busy = false, messages = [], attachedImage = null, projectFiles = [], projectText = '', selectedFile = '', weather = null, stats = {}, noteTimer, leaveTimer, toastTimer;
if(settingsMode){isOpen=true;current=new URLSearchParams(location.search).get('view')||'settings';document.body.classList.add('settings-window');document.querySelector('#island').classList.add('open');}
const tabs = [['home','⌂  Home'],['connect','⌁  Connections'],['ai','◌  AI & Chat'],['chat','◌  Chat'],['apps','▦  Apps'],['tools','▦  Utilities'],['robo','··  Robo'],['wardrobe','♛  Wardrobe'],['account','♙  Account'],['settings','⚙  General'],['notifications','♧  Notifications'],['island','▰  Island'],['guard','◇  Focus guard'],['project','⌘  Project'],['about','○  About']];
const page = $('#page');
let reclaimTimer, clockTimer, systemTimer, heartbeatTimer, expansionRequest = 0, hover = false, pageReleased = false, lastMoodEvent = '', lastClock = '', chatDraft = '', approvalMarkup = '', approvalHoverLock = false, hoverActivity = 'primary';
const settingsViews=new Set(['connect','ai','apps','robo','wardrobe','account','settings','notifications','island','guard','eventSetup','about','project']);
function islandLayout(){if(current==='focusPeek')return {width:320,height:132};if(current==='peek')return {width:420,height:132};return {width:740,height:current==='home'?158+(quickMenu||volumeMenu?52:0)+(state.approvals?.length?174:0):current==='chat'?452:current==='music'?500:current==='tools'?340:430};}
function motionOptions(){return {response:state.settings.animationSpeed==='fast'?.3:.44,fps:state.settings.performance==='light'?30:state.settings.performance==='max'?0:60,damping:.82,immediate:matchMedia('(prefers-reduced-motion: reduce)').matches||state.settings.appAnimations===false};}
function resizeIsland(){
  if(settingsMode||!isOpen)return;
  const layout=islandLayout();document.body.dataset.view=current;
  document.documentElement.style.setProperty('--island-page-height',(layout.height-12)+'px');
  document.documentElement.style.setProperty('--island-content-width',layout.width+'px');
  api.expand({open:true,width:layout.width+24,height:layout.height+64});
  motion.set({width:layout.width,height:layout.height,radius:26,openness:1},motionOptions());
}
let selectedSession='',quickMenu=false,volumeMenu=false;
function currentActivity(){const sessions=AuraSessions.list(state.activities);return sessions.find(e=>(e.sessionId||e.id)===selectedSession)||sessions[0];}
let codexConnection={checked:false},chatOutcome='',streamTimer,streamText='';
const motion = AuraMotion.create({width:176,height:0,radius:24,openness:0}, values => {
  $('#island').style.width = values.width.toFixed(2)+'px';
  $('#island').style.borderRadius = values.radius.toFixed(2)+'px';
  $('#workspace').style.height = Math.max(0,values.height).toFixed(2)+'px';
  const progress=Math.max(0,Math.min(1,values.openness)), reveal=Math.max(0,Math.min(1,(progress-.18)/.72));
  const opacity=reveal*reveal*(3-2*reveal);
  $('#island').style.setProperty('--content-reveal',opacity.toFixed(4));
  $('#island').style.setProperty('--content-offset',((1-opacity)*8).toFixed(2)+'px');
  $('#island').style.setProperty('--bar-height',(48-4*progress).toFixed(2)+'px');
}, () => {
  if(!isOpen){$('#island').classList.remove('open');$('#island').dataset.transition='closed';api.expand({open:false,width:compactWidth()+24});}
  else $('#island').dataset.transition='open';
});
$('#island').style.width = '176px';
function compactSummary(){return AuraSessions.compact(state.activities,{busy,approval:!!state.approvals?.length,media:state.settings.mediaInIsland===false?null:AuraCustomizationClient.media()});}
function compactWidth() {const summary=compactSummary();if(summary.mode==='approval')return 408;if(AuraSessions.secondary(summary,state.focus))return 460;return summary.mode==='media'||summary.mode==='thinking'||['working','waiting','done','error'].includes(summary.activity?.status)?360:[state.settings.leftWidget,state.settings.rightWidget].some(v=>v&&v!=='nothing')?320:176;}

function releasePage() {
  if (isOpen) return;
  if(current==='chat'&&$('#prompt'))chatDraft=$('#prompt').value;
  AuraCustomizationClient.releasePage();page.replaceChildren(); pageReleased = true;
  // Preserve message text/drafts in JS, but release the potentially large source preview DOM.
  if (current !== 'project') projectText = '';
}
function scheduleClock() {
  clearTimeout(clockTimer); if (document.hidden) return;
  const text = AuraCustomizationClient.clock();
  if (text !== lastClock) { $('#clock').textContent = text;if($('#hubClock'))$('#hubClock').textContent=text;if($('#hubDate'))$('#hubDate').textContent=AuraCustomizationClient.date();lastClock = text; }
  tickFocus();
  AuraCustomizationClient.widgets();
  clockTimer = setTimeout(scheduleClock,state.focus ? 1000 : 60000-Date.now()%60000+40);
}
function scheduleSystem() { clearTimeout(systemTimer);if(document.hidden)return;const widgets=[state.settings.leftWidget,state.settings.rightWidget].some(v=>['cpu','ram'].includes(v)); if (settingsMode&&isOpen&&current==='home'||widgets) { pollSystem(); systemTimer = setTimeout(scheduleSystem,widgets?5000:4000); } }
function toast(s) { $('#toast').textContent = s; $('#toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 4200); }
async function call(name, arg) { try { return await api[name](arg); } catch (e) { toast(e.message.replace(/^Error invoking remote method '[^']+': Error: /,'')); throw e; } }
function button(label, action, style = 'secondary', extra = '') { return `<button class="${style}" data-action="${action}" ${extra}>${label}</button>`; }
function empty(symbol, title, text) { return `<div class="empty"><div class="symbol">${symbol}</div><h2>${title}</h2>${text}</div>`; }
function theme() { const t = {noir:['#fff','255,255,255'],violet: ['#bba0ff','187,160,255'], mint: ['#9ddfc8','157,223,200'], amber: ['#e9c58e','233,197,142'] }[state.settings.theme] || ['#fff','255,255,255']; document.documentElement.style.setProperty('--accent',t[0]); document.documentElement.style.setProperty('--accent-rgb',t[1]);document.body.dataset.theme=state.settings.theme;document.body.dataset.bot=state.settings.botStyle||'eyes';const [vertical,horizontal]=(state.settings.positionAnchor||'top-center').split('-');document.body.dataset.dockVertical=vertical;document.body.dataset.dockHorizontal=horizontal;document.body.dataset.attached=String(!state.settings.float&&vertical==='top'&&!state.settings.positionY);AuraRobo.configure(state.settings);AuraCustomizationClient.appearance();scheduleSystem();scheduleClock();$('#compactText strong').textContent=state.settings.botName||'Aura'; }
async function expand(on) {
  if(settingsMode){if(!on)api.closeSettings();return;}
  clearTimeout(leaveTimer);
  if (on === isOpen) return;
  clearTimeout(reclaimTimer);
  isOpen = on;
  const request=++expansionRequest;
  if (on) { const layout=islandLayout();await api.expand({open:true,width:layout.width+24,height:layout.height+64}); if (!isOpen||request!==expansionRequest) return; if(pageReleased) { pageReleased = false; render(); } AuraRobo.wake(); }
  $('#island').dataset.transition=on?'opening':'closing';
  if(on)$('#island').classList.add('open');
  $('#workspace').inert=!on;
  $('#islandActions').inert=!on;
  if(on)resizeIsland();else motion.set({width:compactWidth(),height:0,radius:24,openness:0},{...motionOptions(),damping:.9});
  scheduleSystem();
  AuraCustomizationClient.refresh();
  if (!on) reclaimTimer=setTimeout(releasePage,8000);
  reportInteraction();
}
function navigate(view) { if(!settingsMode&&settingsViews.has(view)){api.openSettings(view);expand(false);return;}current = view;render();if(isOpen)resizeIsland();else expand(true); }
function openHover(){
  if(settingsMode||isOpen||state.approvals?.length)return;
  const summary=compactSummary();
  if(summary.mode==='media'){
    if(current==='chat'&&$('#prompt'))chatDraft=$('#prompt').value;
    current=hoverActivity==='focus'&&AuraSessions.secondary(summary,state.focus)?'focusPeek':'peek';render();
  }else if(['peek','focusPeek'].includes(current)){current='home';render();}
  return expand(true);
}
function updateBar(force=false) {
  const request=state.approvals?.[0];document.querySelector('#island').dataset.approval=String(!!request);
  if(request){if(hover)approvalHoverLock=true;clearTimeout(leaveTimer);}
  const nextApprovalMarkup=request?'<span title="Open the island to review the full action">'+esc(request.event.agent+' · '+(request.event.detail||request.event.title))+'</span><button class="approval-allow" data-approval="'+request.id+'" data-decision="allow">Allow</button><button class="approval-deny" data-approval="'+request.id+'" data-decision="deny">Deny</button>':'';
  if(nextApprovalMarkup!==approvalMarkup){approvalMarkup=nextApprovalMarkup;document.querySelector('#approvalStrip').innerHTML=approvalMarkup;}
  const summary=compactSummary(),latest=summary.activity,showMedia=summary.mode==='media';
  const secondary=AuraSessions.secondary(summary,state.focus),secondaryKind=secondary?'focus':'',secondaryChanged=$('#island').dataset.secondary!==secondaryKind;
  $('#island').dataset.secondary=secondaryKind;
  $('#secondaryActivity').hidden=!secondary;
  if(!settingsMode&&isOpen&&(current==='peek'&&!showMedia||current==='focusPeek'&&(!(state.focus?.until>Date.now())||['approval','thinking'].includes(summary.mode)||summary.mode==='activity'&&['working','waiting'].includes(latest?.status))))expand(false);
  $('#island').dataset.compact=summary.mode;
  $('#island').dataset.signal=showMedia?'media':request?'waiting':latest?.status||'idle';
  let text=busy?(state.settings.chatProvider==='codex'?'Codex':state.settings.chatProvider==='claude'?'Claude':'Aura')+' is thinking…':latest?`${latest.demo?'DEMO · ':''}${latest.agent} · ${{working:'Working',waiting:'Needs you',done:'Done',error:'Needs attention',idle:'Ready'}[latest.status]||latest.status}`:'A little space for your big ideas';
  const title=showMedia?summary.media.title.trim():state.settings.botName||'Aura';
  if(showMedia)text=[summary.media.artist,summary.media.suspended?'Open to refresh':summary.media.playing?'Playing':'Paused'].filter(Boolean).join(' · ');
  if($('#compactText strong').textContent!==title)$('#compactText strong').textContent=title;
  $('#compactText').title=showMedia?[title,summary.media.artist].filter(Boolean).join(' · '):text;
  if($('#statusText').textContent!==text)$('#statusText').textContent=text;
  $('#island').classList.toggle('busy',latest?.status==='working');
  $('#island').dataset.active=String(showMedia||busy||['working','waiting','done','error'].includes(latest?.status));
  $('#footerStatus').textContent=busy?'Waiting for your AI provider…':'Your desktop, in flow.';
  const reaction=showMedia?{status:'idle',key:'media'}:AuraSessions.reaction(state.activities,{busy,approval:!!request}),event=reaction.key;
  if(force||event!==lastMoodEvent||secondaryChanged){lastMoodEvent=event;AuraRobo.setActivity(reaction.status);AuraCustomizationClient.appearance();if(!isOpen){const width=compactWidth();api.expand({open:false,width:width+24,prepare:true});motion.set({width});}}
}
function sidebarView(){
  const groups=[['WORKSPACE',['home','connect','ai','chat','apps','tools','project']],['ROBO',['robo','wardrobe']],['SETTINGS',['account','settings','notifications','island','guard','about']]];
  const item=id=>{const entry=tabs.find(tab=>tab[0]===id);return `<button data-view="${id}" class="${current===id?'active':''}" ${current===id?'aria-current="page"':''}>${icon(id)}<span>${navLabel(id,entry[1]).replace(/^\S+\s{2}/u,'')}</span></button>`;};
  return `<div class="sidebar-brand"><span class="sidebar-brand-icon">${icon('island')}</span><span><strong>Aura Island</strong><small>Settings & workspace</small></span><b>v${esc(state.version||'0.4.20')}</b></div><div class="sidebar-scroll">${groups.map(([label,ids])=>`<section class="sidebar-group"><h2>${label}</h2>${ids.map(item).join('')}</section>`).join('')}${(state.settings.customApps||[]).length?`<section class="sidebar-group"><h2>YOUR SHORTCUTS</h2>${state.settings.customApps.map(app=>`<button data-open-custom="${app.id}">↗ <span>${esc(app.name)}</span></button>`).join('')}</section>`:''}</div><div class="sidebar-footer"><button data-view="robo" class="sidebar-profile"><span class="robo-character" data-robo role="img"></span><span><strong>${esc(state.settings.botName||'Aura')}</strong><small>${Number(state.settings.progress?.tasks)||0} tasks completed</small></span></button><button data-view="island" class="sidebar-appearance" title="Appearance" aria-label="Appearance">${icon('settings')}</button></div>`;
}
function render() {
  for(const b of document.querySelectorAll('#islandActions [data-view]')){if(b.dataset.view===current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  if(settingsMode)$('#nav').innerHTML = sidebarView();
  AuraCustomize.init({state,esc});
  const views = { home:homeView,activity:activityView,chat:chatView,ai:aiView,tools:utilityView,apps:()=>AuraCustomize.apps(),project:projectView,settings:()=>AuraCustomize.general(),note:noteView,clipboard:clipboardView,files:filesView,focus:focusView,weather:weatherView,music:liveMusicView,peek:musicPreviewView,focusPeek:focusPreviewView,calendar:calendarView,connect:connectionsView,eventSetup:connectView,about:aboutView,account:accountView,robo:()=>AuraCustomize.robo(),wardrobe:()=>AuraCustomize.wardrobe(),island:()=>AuraCustomize.island(),notifications:()=>AuraCustomize.notifications(),guard:()=>AuraCustomize.guard(),guardPrompt:guardView };
  page.innerHTML = (!settingsMode&&current==='home'?islandHomeView:(views[current] || homeView))();
  pageReleased = false; AuraRobo.refresh();
  if(state.settings.appAnimations){page.classList.remove('page-enter'); void page.offsetWidth; page.classList.add('page-enter');}
  scheduleSystem();
  if (current === 'chat') { $('.messages').scrollTop = $('.messages').scrollHeight; $('#prompt').value=chatDraft; }
  if (current === 'note') { $('#noteInput').value = state.settings.note || ''; }
  if (current === 'focus'||current==='focusPeek') tickFocus();
  if (current === 'eventSetup') loadConnection();
  if (current === 'project' && state.project && !projectFiles.length) loadProject();
  if (current === 'weather' && !weather) loadWeather();
  if(current==='ai'&&!codexConnection.checked&&!codexConnection.loading)refreshCodex();
  updateBar();
  AuraCustomizationClient.refresh();
}
function approvalPanel(){const a=state.approvals?.[0];return a?'<section class="approval-full"><strong>'+esc(a.event.agent)+' needs your permission</strong><pre>'+esc(a.event.detail||a.event.file||a.event.title)+'</pre><div class="row"><small class="muted">'+state.approvals.length+' pending · expires after two minutes</small><button class="approval-deny" data-approval="'+a.id+'" data-decision="deny">Deny</button><button class="approval-allow" data-approval="'+a.id+'" data-decision="allow">Allow once</button></div></section>':'';}
function islandHomeView(){
 const sessions=AuraSessions.list(state.activities),latest=currentActivity(),status=busy?'thinking':latest?.status||'idle',agent=latest?.agent||(state.settings.chatProvider==='codex'?'Codex':'Aura'),media=AuraCustomizationClient.media(),which=Math.max(0,sessions.indexOf(latest));
 const menus=quickMenu?'<div class="quick-menu">'+[['clipboard','clipboard','Clipboard'],['chat','chat','Ask Aura'],['tools','grid','Utilities'],['note','note','Quick note'],['files','files','File shelf'],['activity','activity','AI history']].map(([view,i,label])=>'<button data-view="'+view+'">'+icon(i)+label+'</button>').join('')+'</div>':volumeMenu?'<div class="volume-popup">'+[['quieter','Volume −'],['mute','Mute'],['louder','Volume +']].map(([a,label])=>'<button data-media="'+a+'">'+icon(a==='mute'?'muted':'volume')+' '+label+'</button>').join('')+'</div>':'';
 return menus+approvalPanel()+'<div class="island-hub"><div class="hub-agent">'+(sessions.length>1?'<button class="session-cycle" data-action="next-session" title="Switch AI session">'+(which+1)+'/'+sessions.length+'</button>':'')+'<button class="hub-bot" title="Poke to play · drag onto a window to ask about it" aria-label="Play with Aura or drag onto a window"><span class="robo-character" data-robo data-full="true" role="img"></span></button><button class="hub-info hub-copy" data-view="activity" title="Open AI activity"><strong><span class="hub-project">'+esc(latest?.project||agent)+'</span>'+(latest?.project?'<span class="hub-agent-label">'+esc(agent)+'</span>':'')+'</strong><span class="hub-state '+esc(status)+'">● '+esc({working:'Working',waiting:'Needs your decision',done:'Done',error:'Needs attention',thinking:'Thinking',idle:'Ready'}[status]||status)+'</span><span class="hub-title">'+esc(latest?.demo?'Demo · '+latest.title:latest?.file||latest?.title||'No active session')+'</span><span class="hub-detail">'+esc(busy?'Writing your answer…':latest?.detail?.slice(0,180)||'Start your agent, or ask Aura a question.')+'</span></button></div><div class="hub-tiles"><button data-view="music" title="Spotify and Windows media controls" aria-label="Open Spotify and music controls"><span id="hubMusicIcon" class="hub-icon spotify">'+icon(media.sourceApp?AuraIcons.player(media).icon:'spotify')+'</span><span class="hub-music-copy"><span class="hub-music-heading"><strong id="hubMusicName">'+esc(media.sourceApp?AuraIcons.player(media).name:'Spotify')+'</strong><span id="hubMusicState" data-playing="'+!!media.playing+'">'+(media.playing?'Playing':media.title?'Paused':'Ready')+'</span></span><small id="hubMusicTrack">'+esc(media.title||'Music')+'</small></span></button><button data-view="focus" title="Focus timer"><span class="hub-icon amber">'+icon('focus')+'</span><span><strong id="hubFocus">'+(state.focus?'In focus':'25:00')+'</strong><small>Focus</small></span></button><button class="hub-clock" data-view="calendar" title="Local agenda"><span><strong id="hubClock">'+esc(AuraCustomizationClient.clock())+'</strong><small id="hubDate">'+esc(AuraCustomizationClient.date())+'</small></span></button><button id="hubSettings" data-view="settings" title="Open full settings"><span class="hub-icon purple">'+icon('settings')+'</span><span><strong>Settings</strong><small>Colours, sound and apps</small></span></button></div></div>';
}

function navLabel(id,fallback){const translations={hi:{home:'⌂  होम',connect:'⌁  कनेक्शन',ai:'◌  AI और चैट',chat:'◌  चैट',apps:'▦  ऐप्स',tools:'▦  टूल्स',robo:'··  रोबो',wardrobe:'♛  रूप-रंग',settings:'⚙  सामान्य',notifications:'♧  सूचनाएँ',island:'▰  आइलैंड',guard:'◇  फ़ोकस गार्ड',project:'⌘  प्रोजेक्ट'},nl:{home:'⌂  Thuis',connect:'⌁  Verbindingen',chat:'◌  Chat',apps:'▦  Apps',tools:'▦  Hulpmiddelen',settings:'⚙  Algemeen',notifications:'♧  Meldingen',island:'▰  Eiland',guard:'◇  Focusbewaker'},es:{home:'⌂  Inicio',connect:'⌁  Conexiones',tools:'▦  Utilidades',settings:'⚙  General',notifications:'♧  Avisos',island:'▰  Isla',guard:'◇  Concentración',project:'⌘  Proyecto'},pt:{home:'⌂  Início',connect:'⌁  Conexões',tools:'▦  Ferramentas',settings:'⚙  Geral',notifications:'♧  Notificações',island:'▰  Ilha',project:'⌘  Projeto'},de:{home:'⌂  Start',connect:'⌁  Verbindungen',tools:'▦  Werkzeuge',settings:'⚙  Allgemein',notifications:'♧  Mitteilungen',island:'▰  Insel',project:'⌘  Projekt'},fr:{home:'⌂  Accueil',connect:'⌁  Connexions',tools:'▦  Outils',settings:'⚙  Général',notifications:'♧  Notifications',island:'▰  Îlot',project:'⌘  Projet'}};return translations[state.settings.language]?.[id]||fallback;}
function utilityView(){const items=utilities.filter(([id])=>['robo','about'].includes(id)||state.settings.appsEnabled.includes(id));return `<h1>Your essentials</h1><p class="sub">Choose what appears here in Apps.</p><div class="grid">${items.map(([id,icon,title,desc])=>`<button class="card row" data-view="${id}" style="text-align:left"><span style="color:var(--accent);width:28px">${AuraIcons.icon(id)}</span><div><h3>${title}</h3><span class="small muted">${desc}</span></div></button>`).join('')}</div>`;}
function guardView(){const prompt=state.guardPrompt;return `<div class="guard-center"><div class="eyebrow">A MOMENT FOR YOURSELF</div><h1>Take a breath.</h1><p class="sub">${esc(prompt?.name||'A distraction')} can wait a moment.</p><div class="guard-countdown" id="guardCountdown">…</div><div class="row" style="justify-content:center">${button('Go back','guard-back','primary')}${button('Open anyway','guard-anyway','secondary','disabled')}</div><p class="small muted">You choose what happens next.</p></div>`;}
function focusPreviewView(){
  return '<section class="focus-preview" aria-label="Focus timer preview"><div class="focus-preview-heading">'+icon('focus')+'<span>Focus session</span><button data-view="focus" title="Open timer settings">Timer settings</button></div><div class="focus-preview-bottom"><strong id="timer" role="timer">25:00</strong><button class="preview-open" data-view="peek">'+icon('music')+' Music</button><button class="preview-open" data-action="focus-stop">End session</button></div></section>';
}
function musicPreviewView(){
  const media=AuraCustomizationClient.media(),player=AuraIcons.player(media);
  return '<section class="music-preview" aria-label="Music preview"><div class="preview-track"><span id="musicAlbum" class="preview-player">'+icon(player.icon)+'</span><div><h2 id="musicTitle">'+esc(media.title)+'</h2><p id="musicArtist">'+esc(media.artist||player.name)+'</p></div></div><div class="preview-bottom"><div class="preview-transport">'+[['previous','Previous track'],['play',media.playing?'Pause':'Play'],['next','Next track']].map(([action,label])=>'<button data-media="'+action+'" aria-label="'+label+'" title="'+label+'">'+icon(action==='play'&&media.playing?'pause':action)+'</button>').join('')+'</div>'+(AuraSessions.secondary(compactSummary(),state.focus)?'<button class="preview-open" data-view="focusPeek">'+icon('focus')+' Timer</button>':'')+'<button class="preview-open" data-view="music">Open player '+icon('next')+'</button></div></section>';
}
function liveMusicView(){
  const media=AuraCustomizationClient.media(),player=AuraIcons.player(media);
  return `<div class="music-experience" id="musicExperience" data-playing="${!!media.playing}" data-ambient="${!!state.settings.musicAmbient}"><section class="music-player"><div class="music-source" id="musicSource">${icon(player.icon)}<span>${esc(player.name)}</span></div><div class="music-bot-stage"><div class="music-bot-halo"></div><span class="robo-character music-bot" data-robo data-full="true" role="img"></span><span class="music-equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div><div class="music-track"><span class="music-eyebrow">NOW PLAYING</span><h1 id="musicTitle">${esc(media.title||'Your next favourite.')}</h1><p id="musicArtist">${esc(media.artist||'Play a song in your music app.')}</p></div><div class="music-timeline"><div class="music-progress" role="progressbar" aria-label="Playback position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="musicProgress"></i></div><div class="music-times"><span id="musicElapsed">0:00</span><span id="musicDuration">0:00</span></div></div><div class="music-transport">${[['previous','Previous track'],['play',media.playing?'Pause':'Play'],['next','Next track']].map(([action,label])=>`<button class="media-control ${action==='play'?'big':''}" data-media="${action}" title="${label}" aria-label="${label}">${icon(action==='play'&&media.playing?'pause':action)}</button>`).join('')}</div><div class="music-volume">${[['quieter','volume','Lower volume'],['mute','muted','Toggle mute'],['louder','volume','Raise volume']].map(([action,glyph,label])=>`<button data-media="${action}" aria-label="${label}" title="${label}">${icon(glyph)}${action==='quieter'?'−':action==='louder'?'+':''}</button>`).join('')}</div><button class="music-toggle ${state.settings.dancing?'selected':''}" data-pref="dancing" data-value="${!state.settings.dancing}" aria-pressed="${!!state.settings.dancing}">Robot dance ${state.settings.dancing?'on':'off'}</button></section><section class="music-lyrics-stage"><div class="lyric-ambient" aria-hidden="true"><i></i><i></i></div><div class="music-lyrics-heading"><span>LYRICS</span><button class="music-toggle ${state.settings.musicAmbient?'selected':''}" data-pref="musicAmbient" data-value="${!state.settings.musicAmbient}" aria-pressed="${!!state.settings.musicAmbient}">Ambient ${state.settings.musicAmbient?'on':'off'}</button></div><div class="lyrics-scroll" id="lyricsScroll" tabindex="0" aria-label="Song lyrics"><ol id="lyricLines"></ol></div><p class="music-lyrics-credit" id="lyricsCredit">${state.settings.lyrics?'Lyrics by LRCLIB · following the music':'Lyrics are off'}${!state.settings.lyrics?' <button data-pref="lyrics" data-value="true">Enable lyrics</button>':''}</p></section></div>`;
}

function connectionsView(){return AuraPanels.hero('Connections','Which agents Aura keeps an eye on')+`<div class="card"><h3>Live agent connection</h3><p class="small muted">${state.agentConnection?.events?`${state.agentConnection.events} events received this launch · latest from ${esc(state.agentConnection.lastAgent)} at ${new Date(state.agentConnection.lastEventAt).toLocaleTimeString()}`:'No agent events received since Aura started. If your adapter is installed, review and trust Aura’s hooks in Codex Settings → Hooks, then start a new turn. A configured adapter does not mean events are arriving.'}</p></div><div class="spacer"></div><p class="sub">Aura’s own Codex chat reports activity automatically. For terminal and editor sessions, install the matching status adapter.</p>${[['codex','Codex','~/.codex/hooks.json'],['claude','Claude Code','~/.claude/settings.json']].map(([id,label,file])=>`<div class="provider-card"><div class="row between"><div><h2>${label}</h2><span class="small muted">${state.settings.adapters?.[id]?'Adapter configured · waiting for agent events':'Not configured for external sessions'}</span></div><button class="${state.settings.adapters?.[id]?'secondary':'primary'}" data-adapter="${id}">${state.settings.adapters?.[id]?'Remove adapter':'Install adapter'}</button>${state.settings.adapters?.[id]?`<button class="secondary" data-adapter-update="${id}">Update hooks</button>`:''}</div><p class="small muted">Updates ${file}. Existing hooks are preserved and a backup is created.</p></div>`).join('')}<p class="small muted">Codex requires hook review: open /hooks in the CLI or Settings → Hooks in Codex and trust Aura’s command. Claude Code may ask you to review settings. Lifecycle hooks report status locally. Permission requests wait for your explicit Allow or Deny in Aura; if Aura is unavailable or the request expires, the agent keeps its normal approval prompt. Review the changed synchronous permission hook after updating.</p><div class="row">${button('Chat sign-in','ai')}${button('Advanced event endpoint','eventSetup')}</div><div class="spacer"></div><div class="card"><h3>Google account</h3><p class="small muted">Google OAuth is not configured for this project. Aura does not reuse TwoCode’s Google client or login. Local agenda is available in Utilities.</p></div>`;}
function accountView(){return AuraPanels.hero('Account','Your local profile and AI sign-in')+`<div class="pref-group"><div class="pref-row"><div class="pref-copy"><strong>Display name</strong><span>Kept on this laptop.</span></div><div class="row"><input id="profileName" value="${esc(state.settings.profileName)}" maxlength="40" placeholder="Your name">${button('Save','save-profile-name','primary')}</div></div><div class="pref-row"><div class="pref-copy"><strong>Codex sign-in</strong><span>${codexConnection.connected?esc(codexConnection.account?.email||'Connected'):'Check your sign-in in AI & Chat.'}</span></div>${button('AI & Chat','ai')}</div></div><p class="pref-note">Aura needs no separate product account, subscription or store login. No usage statistics are sent.</p>`;}
function homeView(){return AuraPanels.home({state,stats,esc,button});}
function activityView() { return `<div class="row between"><div><h1>AI activity</h1><p class="sub">Agent events, as they happen.</p></div><div class="row">${button('Connect agent','connect')}${button('Demo','demo','primary')}${button('Clear','clear-activity')}</div></div>${state.activities.length ? state.activities.map(a => `<article class="activity"><div class="row between"><div class="row"><strong>${esc(a.title)}</strong>${a.demo ? '<span class="tag demo">SIMULATED</span>' : ''}</div><span class="tag ${a.status}">${esc(a.status.toUpperCase())}</span></div><p>${esc(a.detail)}</p>${a.file ? `<div class="code">${esc(a.file)}</div>` : ''}<div class="row between"><span class="small muted">${esc(a.agent)}</span><time>${new Date(a.time).toLocaleTimeString()}</time></div></article>`).join('') : empty('◎','Your agents have a home.','Connect an event source or run the labelled demo to see the island react.')}<p class="small muted">Permission requests from the current adapter can be answered with Allow or Deny in Aura. Other event sources remain informational.</p>`; }
function chatView(){return AuraPanels.chat({state,messages,busy,attachedImage,esc,button,empty});}
const utilities = [['files','↗','File shelf','Keep a few files close.'],['clipboard','▣','Clipboard','Your last eight copies.'],['note','≡','Quick note','Catch a thought.'],['focus','◷','Focus timer','A little uninterrupted time.'],['music','♫','Media controls','Play, pause, skip and volume.'],['calendar','▦','Local agenda','Plan what comes next.'],['weather','☀','Weather','Outside, at a glance.'],['about','✧','Showcase guide','Present your project.']];
utilities.unshift(['robo','☻','Meet Robo','Expressions with a little personality.']);
function roboView() { return `<div class="row between"><div><div class="eyebrow">A LITTLE MORE ALIVE</div><h1>A face for every moment.</h1><p class="sub">Curious eyes, a warm hello, and a little rest when things get quiet.</p></div><span class="tag">VECTOR CHARACTER</span></div><div class="robo-stage"><span class="robo-character" data-robo role="img"></span><div><div class="mood-name" id="moodLabel">${esc(AuraRobo.moods[AuraRobo.diagnostics().mood])}</div><p class="muted small">Move your cursor. Say hello.<br>The character rests automatically when idle.</p></div></div><div class="mood-grid">${Object.entries(AuraRobo.moods).map(([id,label])=>`<button data-mood="${id}">${label}</button>`).join('')}</div><p class="small muted">Working → focused · waiting → curious · complete → happy. No video loops or sprite sheets running in the background.</p>`; }
function toolsView() { return `<h1>Small tools. More flow.</h1><p class="sub">The things you reach for, together in one place.</p><div class="grid">${utilities.map(([id,icon,title,desc]) => `<button class="card row" data-view="${id}" style="text-align:left"><span style="font-size:24px;color:var(--accent);width:32px">${icon}</span><div><h3>${title}</h3><span class="small muted">${desc}</span></div><span style="margin-left:auto;color:#777">↗</span></button>`).join('')}</div>`; }
function noteView() { return `<div class="row between"><div><h1>Quick note</h1><p class="sub">A thought worth keeping.</p></div><span class="save-status" id="noteStatus">Saved on this laptop</span></div><textarea id="noteInput" class="note" aria-label="Quick note" placeholder="Start with a title. Let your thoughts follow…" maxlength="30000"></textarea>`; }
function clipboardView() { return `<div class="row between"><div><h1>Clipboard</h1><p class="sub">Click an item to copy it. Kept in memory only.</p></div>${button(state.settings.clipboard ? 'Disable history' : 'Enable history','toggle-clips','primary')}</div>${state.clipboardError?`<p role="status" class="small muted">${esc(state.clipboardError)}</p>`:''}${state.clips.length ? `<div class="clips">${state.clips.map((c,i) => `<button class="clip" data-copy="${i}">${esc(c.slice(0,700))}</button>`).join('')}</div>` : empty('▣',state.settings.clipboard ? 'Copy something to begin.' : 'Clipboard history is off.', 'Enable it when you need it. Disabling clears the history. Sensitive copied text may appear here.')}`; }
function filesView() { return `<div class="row between"><div><h1>File shelf</h1><p class="sub">A temporary home for the files you need next.</p></div>${button('Choose files','choose-files','primary')}</div><div class="dropzone" id="dropzone">Drop files anywhere on the island to add them. Files stay in their original location.</div>${(state.files || []).map((f,i) => `<div class="file"><span style="color:var(--accent)">▤</span><div class="name"><strong class="small">${esc(f.name)}</strong><div class="muted small">${(f.size/1024).toFixed(1)} KB</div></div><button class="secondary" data-file-open="${i}">Open</button><button class="secondary" data-file-reveal="${i}">Show</button><button class="secondary" data-file-remove="${i}" aria-label="Remove ${esc(f.name)}">×</button></div>`).join('')}`; }
function focusView() { return `<div class="center"><div class="eyebrow">ONE THING AT A TIME</div><h1>Protect a little focus.</h1><p class="sub">Close the noise. Give your idea some room.</p><div class="timer" id="timer">25:00</div><div class="row" style="justify-content:center">${[5,15,25,50].map(m => button(m + ' minutes','focus-start','secondary',`data-minutes="${m}"`)).join('')}</div><div class="spacer"></div>${button(state.focus ? 'Stop session' : 'Start 25-minute session',state.focus ? 'focus-stop' : 'focus-start','primary','data-minutes="25"')}<p class="small muted">Aura will notify you when it’s time for a break.</p></div>`; }
function weatherView() { return `<div class="row between"><div><h1>Outside, at a glance.</h1><p class="sub">Live weather from Open-Meteo.</p></div>${button('Refresh','weather-refresh')}</div>${weather ? `<div class="card center"><div class="eyebrow">${esc(weather.name)}</div><div class="weather">${Math.round(weather.temperature_2m)}°</div><p>${weather.weather_code === 0 ? 'Clear skies' : weather.weather_code < 4 ? 'Some clouds in the sky' : weather.weather_code < 50 ? 'Misty conditions' : 'Rain or snow possible'}</p><p class="muted small">Wind ${weather.wind_speed_10m} km/h</p></div>` : empty('☀','Checking the sky…','Set your city in Settings. Weather needs an internet connection.')}`; }
function calendarView() { const events = [...(state.settings.events || [])].sort((a,b) => a.when.localeCompare(b.when)); return `<h1>Make space for what’s next.</h1><p class="sub">Your local agenda. Stored on this laptop.</p><form id="eventForm" class="row"><input id="eventTitle" placeholder="Event title" aria-label="Event title" maxlength="120" required><input id="eventWhen" type="datetime-local" aria-label="Event date and time" required><button class="primary">Add</button></form><div class="spacer"></div>${events.length ? events.map(e => `<div class="file"><div class="name"><h3>${esc(e.title)}</h3><span class="small muted">${new Date(e.when).toLocaleString()}</span></div><button class="secondary" data-event-delete="${e.id}">Remove</button></div>`).join('') : empty('▦','A little breathing room.','Add your next presentation, meeting or deadline.')}<p class="small muted">Local planning only. Calendar sync and event reminders are not enabled.</p>`; }
function projectView() { return `<div class="row between"><div><h1>Project space</h1><p class="sub">${state.project ? esc(state.project) : 'Choose a folder to explore and discuss your code.'}</p></div>${button('Choose folder','choose-project','primary')}</div>${state.project ? `<div class="row" style="margin-bottom:10px"><input id="fileSearch" placeholder="Filter files…" aria-label="Filter project files"><span class="small muted">${projectFiles.length} files</span>${button('Ask about file','ask-file')}</div><div class="project-layout"><div class="tree" id="tree">${treeItems(projectFiles)}</div><pre class="preview" id="preview">${esc(projectText || 'Choose a file on the left.\n\nRead-only preview · up to 200 KB per file\n.env files and common build folders are excluded.')}</pre></div>` : empty('⌘','An idea starts with a folder.','Aura reads only the project you select. Nothing is sent to AI until you send a message.')}`; }
function treeItems(files) { return files.map(f => `<button data-project-file="${esc(f)}">${esc(f)}</button>`).join(''); }
function settingsView(){return AuraPanels.settings({state,esc,button,toggle});}
function aiView(){return AuraPanels.ai({state,connection:codexConnection,esc,button});}
function toggle(id,label,on) { return `<label class="setting-row"><span>${label}</span><input type="checkbox" data-setting="${id}" ${on ? 'checked' : ''}></label>`; }
function connectView() { return `<h1>Bring your agent into Aura.</h1><p class="sub">Authenticated local events. Custom adapters can post activity from your tools.</p><div class="card"><h3>Local receiver</h3><p class="small muted">The port and token are generated each launch. Keep the token private. No inbound network or firewall setup is needed.</p><div id="connectionInfo" class="code">Loading connection…</div><div class="spacer"></div>${button('Copy PowerShell example','copy-hook')}</div><p class="sub" style="margin-top:14px">Supported statuses: working, waiting, done, error. Reuse an id to update a session. This build receives events; use Connections to install or update the agent-specific lifecycle and permission hooks.</p>`; }
let connection;
async function loadConnection() { connection = await call('connection'); if (current !== 'eventSetup') return; $('#connectionInfo').textContent = connection.endpoint ? `Endpoint: ${connection.endpoint}\nToken: ${connection.token.slice(0,8)}… (full token included in copied example)` : connection.error; }
function aboutView() { return `<div class="eyebrow">BUILT FOR YOUR SHOWCASE</div><h1>Meet Aura Island.</h1><p class="sub">An original Windows companion inspired by ambient desktop interfaces.</p><div class="grid"><div class="card"><h2>A three-minute demonstration</h2><ol class="help-list"><li>Collapse Aura, then hover to expand.</li><li>Run the labelled AI activity demo.</li><li>Show notes, clipboard and the file shelf.</li><li>Start a focus timer and control music.</li><li>Browse a project and ask AI about a file.</li></ol></div><div class="card"><h2>How it works</h2><p class="muted small">An isolated Electron renderer draws the island. A preload bridge exposes specific actions to the main process. Native Windows helpers handle media keys. A token-protected loopback server receives agent events.</p><p class="muted small">Utilities run locally. Weather and AI need internet. Screenshot context is sent only on an explicit chat submission.</p></div></div><div class="spacer"></div><p class="small muted">Version ${esc(state.version)} · Original code and branding. TwoCode assets and implementation are not bundled. Voice: use Windows voice typing (Win+H) in the message field. Local Whisper, phone transfer and autonomous editing are outside this build. Drag Aura onto a window to attach context for an explicit chat question.</p>`; }
async function settings(p) { state.settings = await call('settings',p); theme(); }
async function loadWeather() { try { weather = await call('weather'); if (current === 'weather') render(); } catch {} }
async function loadProject() { try { projectFiles = await call('projectList'); if (current === 'project') render(); } catch {} }
async function submitChat() {
  if (busy) return; const text = $('#prompt').value.trim(); if (!text) return;
  if(state.settings.chatProvider==='codex'){await refreshCodex(false);if(!codexConnection.connected){chatDraft=text;navigate('ai');toast('Sign in to Codex to chat.');return;}}
  else if (!(state.settings.chatProvider==='claude'?state.settings.hasClaudeKey:state.settings.hasKey)) { navigate('ai');toast('Add your API key in AI & Chat first.'); return; }
  chatDraft='';chatOutcome='';streamText='';messages.push({role:'user',content:text}); messages=messages.slice(-32); busy = true; render();
    try { const answer = await call('chat',{messages,image:attachedImage}); messages.push({role:'assistant',content:answer}); attachedImage = null;chatOutcome='done';AuraCustomizationClient.chatFinished(answer); } catch { chatOutcome='error';messages.push({role:'assistant',content:'The request did not complete. Check the connection in AI & Chat and try again.'}); } finally { busy = false;clearTimeout(streamTimer); if (current === 'chat') render();else updateBar(); }
}
async function refreshCodex(redraw=true){codexConnection={...codexConnection,loading:true};try{const result=await api.codexStatus();codexConnection={...result,checked:true,loading:false};}catch(e){codexConnection={checked:true,connected:false,error:e.message,loading:false};}if(redraw&&current==='ai')render();return codexConnection;}
function codexEvent(event){
  if(event.type==='delta'){streamText=event.text;if(!streamTimer)streamTimer=setTimeout(()=>{streamTimer=null;const node=$('#streamText');if(node){node.textContent=streamText;const list=$('.messages');list.scrollTop=list.scrollHeight;}},80);}
  if(event.type==='login'){codexConnection.pending=false;if(event.success){refreshCodex();toast('Codex connected. Aura can now chat.');}else{codexConnection.error=event.error||'Sign-in cancelled.';if(current==='ai')render();}}
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  try {
    if(b.dataset.approval){clearTimeout(leaveTimer);approvalHoverLock=true;await call('approvalDecision',{id:b.dataset.approval,decision:b.dataset.decision});return;}
    if(b.dataset.action==='next-session'){const sessions=AuraSessions.list(state.activities),at=sessions.indexOf(currentActivity());selectedSession=sessions[(at+1)%sessions.length]?.sessionId||sessions[(at+1)%sessions.length]?.id||'';render();return;}
    if(b.dataset.action==='quick-menu'||b.dataset.action==='volume-menu'){quickMenu=b.dataset.action==='quick-menu'?!quickMenu:false;volumeMenu=b.dataset.action==='volume-menu'?!volumeMenu:false;if(current!=='home')navigate('home');else{render();resizeIsland();}return;}
    if (b.dataset.view) {quickMenu=false;volumeMenu=false;return navigate(b.dataset.view);}
    if (b.dataset.mood) { AuraRobo.setMood(b.dataset.mood); if($('#moodLabel'))$('#moodLabel').textContent=AuraRobo.moods[b.dataset.mood]; document.querySelectorAll('[data-mood].selected').forEach(n=>n.classList.remove('selected'));b.classList.add('selected');return; }
    if (b.dataset.theme) { await settings({theme:b.dataset.theme}); return render(); }
    if (b.dataset.copy) {} // index zero is handled below too.
    if ('copy' in b.dataset) { await call('copy',state.clips[Number(b.dataset.copy)]); return toast('Copied to clipboard'); }
    if (b.dataset.media) { await call('media',b.dataset.media); return toast(['louder','quieter','mute'].includes(b.dataset.media)&&state.settings.volumeBar?{louder:'Volume increased ▰▰▰',quieter:'Volume decreased ▰▰',mute:'Mute toggled'}[b.dataset.media]:'Media command sent'); }
    if ('fileOpen' in b.dataset) return await call('openFile',state.files[+b.dataset.fileOpen].path);
    if ('fileReveal' in b.dataset) return await call('revealFile',state.files[+b.dataset.fileReveal].path);
    if ('fileRemove' in b.dataset) { state.files = await call('removeFile',state.files[+b.dataset.fileRemove].path); return render(); }
    if (b.dataset.projectFile) { selectedFile = b.dataset.projectFile; projectText = await call('projectRead',selectedFile); $('#preview').textContent = projectText; return; }
    if (b.dataset.eventDelete) { state.settings.events = await call('calendarDelete',b.dataset.eventDelete); return render(); }
    const a = b.dataset.action;
    if (['activity','connect','eventSetup','chat','settings','ai','robo'].includes(a)) return navigate(a);
    if (a === 'demo') { await call('demo'); navigate('activity'); toast('Presentation demo · simulated events'); }
    else if (a === 'clear-activity') { await call('activityClear'); }
    else if (a === 'chat-clear') { if (busy) return; messages = []; attachedImage = null; render(); }
    else if (a === 'capture') { attachedImage = await call('capture'); navigate('chat'); }
    else if (a === 'remove-image') { attachedImage = null; render(); }
    else if (a === 'voice') { $('#prompt').focus(); toast('Press Windows + H to dictate into this message field.'); }
    else if (a === 'toggle-clips') { await settings({clipboard:!state.settings.clipboard}); state.clips = await call('clips'); render(); }
    else if (a === 'choose-files') { state.files = await call('files',{choose:true}); render(); }
    else if (a === 'focus-start') { state.focus = await call('focus',{minutes:Number(b.dataset.minutes || 25)}); render(); }
    else if (a === 'focus-stop') { state.focus = await call('focus',{stop:true}); render(); }
    else if (a === 'weather-refresh') { weather = null; render(); }
    else if (a === 'choose-project') { state.project = await call('projectChoose'); projectFiles = []; projectText = ''; selectedFile = ''; render(); }
    else if (a === 'ask-file') { if (!selectedFile) return toast('Select a project file first.'); navigate('chat'); $('#prompt').value = `Explain this file (${selectedFile}) and suggest improvements:\n\n${projectText.slice(0,14000)}`; toast('File added to your draft. Press Send to share with AI.'); }
    else if (a === 'save-city') { await settings({city:$('#city').value}); weather = null; toast('City saved'); }
    else if (a === 'save-ai') { await settings({chatProvider:'api',apiBase:$('#apiBase').value,model:$('#model').value,apiKey:$('#apiKey').value}); render(); toast('API connection saved'); }
    else if(a==='save-claude'){await settings({chatProvider:'claude',claudeBase:$('#claudeBase').value,claudeModel:$('#claudeModel').value,claudeWorkspace:$('#claudeWorkspace').value,claudeKey:$('#claudeKey').value});render();toast('Claude connection saved');}
    else if(a==='remove-claude-key'){await settings({clearClaudeKey:true});render();}
    else if(a==='codex-status')await refreshCodex();
    else if(a==='codex-login'){await call('codexLogin');codexConnection={...codexConnection,pending:true,error:null};await settings({chatProvider:'codex'});render();toast('Finish signing in in your browser.');}
    else if(a==='codex-cancel'){await call('codexCancelLogin');codexConnection.pending=false;render();}
    else if(a==='codex-logout'){await call('codexLogout');codexConnection={connected:false,checked:true};render();}
    else if(a==='use-codex'){await settings({chatProvider:'codex'});render();}
    else if(a==='save-codex-model'){await settings({codexModel:$('#codexModel').value});toast('Codex model saved');}
    else if (a === 'remove-key') { await settings({clearKey:true}); render(); toast('API key removed'); }
    else if (a === 'hide') { expand(false); await call('hide'); }
    else if (a === 'quit') await call('quit');
    else if (a === 'copy-hook' && connection?.endpoint) { await call('copy',`$event = @{ id = 'my-session'; agent = 'My agent'; status = 'working'; title = 'Reading project'; detail = 'Inspecting files' } | ConvertTo-Json\nInvoke-RestMethod -Uri '${connection.endpoint}' -Method Post -ContentType 'application/json' -Headers @{ Authorization = 'Bearer ${connection.token}' } -Body $event`); toast('PowerShell example copied. Token is private.'); }
  } catch {}
});
document.addEventListener('change',async e => { try { if (e.target.dataset.setting) await settings({[e.target.dataset.setting]:e.target.checked}); else if (e.target.id === 'scale') await settings({scale:Number(e.target.value)}); else if (e.target.id === 'display') await settings({display:e.target.value});else if(e.target.id==='botStyle')await settings({botStyle:e.target.value}); } catch { render(); } });
document.addEventListener('input',e => {
  if(e.target.id==='prompt')chatDraft=e.target.value;
  if (e.target.id === 'noteInput') { state.settings.note = e.target.value; $('#noteStatus').textContent = 'Saving…'; clearTimeout(noteTimer); noteTimer = setTimeout(async () => { try { await call('note',state.settings.note); if ($('#noteStatus')) $('#noteStatus').textContent = 'Saved on this laptop'; } catch {} },400); }
  if (e.target.id === 'fileSearch') $('#tree').innerHTML = treeItems(projectFiles.filter(f => f.toLowerCase().includes(e.target.value.toLowerCase())));
});
document.addEventListener('submit',async e => { e.preventDefault(); try { if (e.target.id === 'chatForm') await submitChat(); if (e.target.id === 'eventForm') { state.settings.events = await call('calendarSave',{title:$('#eventTitle').value,when:$('#eventWhen').value}); render(); } } catch {} });
let pokes=[];
$('#brand').onclick = () => {if(!isOpen)expand(true);};
$('#bar').onclick = event=>{if(!event.target.closest('button')&&!event.target.closest('#approvalStrip'))expand(!isOpen);};
$('#fold').onclick = () => expand(false);
$('#settingsShortcut').onclick = () => settingsMode?navigate('settings'):api.openSettings('settings');
$('#settingsIcon').onclick=()=>{api.openSettings('settings');if(!settingsMode)expand(false);};
const island = $('#island');
function reportInteraction() {if(settingsMode)return; clearTimeout(heartbeatTimer);const pass=state.settings.clickThroughCollapsed&&!isOpen&&!state.approvals?.length;const active=!pass&&(hover||(isOpen&&document.hasFocus()&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)));api.interact(active);if(active)heartbeatTimer=setTimeout(reportInteraction,1000); }
island.addEventListener('mouseenter',()=>{if(settingsMode||AuraBuddy.active())return;hoverActivity='primary';hover=true;clearTimeout(leaveTimer);reportInteraction();AuraRobo.wake();if(state.settings.openOnHover&&!isOpen&&!approvalHoverLock&&!state.approvals?.length)leaveTimer=setTimeout(()=>{if(state.settings.openOnHover&&hover&&!isOpen&&!approvalHoverLock&&!state.approvals?.length)openHover();},state.settings.clickThroughCollapsed?600:230);});
island.addEventListener('mouseleave',()=>{if(settingsMode||AuraBuddy.active())return;hover=false;approvalHoverLock=false;clearTimeout(leaveTimer);reportInteraction();if(!state.approvals?.length&&isOpen&&['home','activity','music','peek','focusPeek','weather','tools'].includes(current))leaveTimer=setTimeout(()=>{if(!hover&&!state.approvals?.length&&!AuraBuddy.active())expand(false);},state.settings.clickThroughCollapsed?450:1200);});
$('#secondaryActivity').addEventListener('mouseenter',()=>{hoverActivity='focus';});
island.addEventListener('mousemove',event=>{if(!isOpen)hoverActivity=event.target.closest('#secondaryActivity')?'focus':'primary';});
document.addEventListener('focusin',reportInteraction);document.addEventListener('focusout',()=>setTimeout(reportInteraction,0));
document.addEventListener('keydown',e => { AuraRobo.wake();if (e.key === 'Escape'&&!AuraBuddy.active()) expand(false); });
document.addEventListener('dragover',e => { e.preventDefault(); expand(true); $('#dropzone')?.classList.add('over'); });
document.addEventListener('drop',async e => { e.preventDefault(); try { state.files = await call('addFiles',[...e.dataTransfer.files].map(api.filePath)); navigate('files'); } catch {} });
api.subscribe(update => { if(update.updateState&&Object.keys(update).length===1){state.updateState=update.updateState;AuraCustomizationClient.onUpdate(update);return;}if(update.nativeState&&Object.keys(update).length===1&&!AuraBuddy.active()){state.nativeState={...state.nativeState,...update.nativeState};AuraCustomizationClient.onUpdate(update);return;}const oldActivity=JSON.stringify(state.activities[0]);if(update.buddyCancelled)document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));if(AuraBuddy.active()){Object.assign(state,update);return;}if(update.codexEvent)codexEvent(update.codexEvent);const oldFocus = !!state.focus; Object.assign(state,update); if (update.settings) theme();if(update.navigate)navigate(update.navigate);else if (update.open) expand(true);if(update.focusPrompt)setTimeout(()=>$('#prompt')?.focus(),100); if (isOpen&&(update.activities && (current === 'activity'||current==='home'&&!state.approvals?.length&&oldActivity!==JSON.stringify(state.activities[0])) || update.clips && current === 'clipboard' || oldFocus !== !!state.focus && current === 'focus')) render(); if(update.approvals){if(isOpen&&current==='home'){render();resizeIsland();}updateBar(true);}if(oldFocus!==!!state.focus){scheduleClock();if(['home','peek','focusPeek'].includes(current)&&isOpen)render();}if(update.agentConnection&&isOpen&&current==='connect'||update.usageState&&isOpen&&['settings','notifications','account'].includes(current))render();AuraCustomizationClient.onUpdate(update);if(update.settings||update.approvals)reportInteraction();updateBar(); });
function tickFocus() { const seconds = state.focus ? Math.max(0,Math.ceil((state.focus.until-Date.now())/1000)) : 1500; const text = `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`; if ($('#timer')) $('#timer').textContent = text;if($('#hubFocus'))$('#hubFocus').textContent=state.focus?text:'25:00'; $('#focusPill').textContent = state.focus ? text : '';
 const countdown=$('#secondaryCountdown');if(countdown.textContent!==text)countdown.textContent=text;
 $('#secondaryActivity').ariaLabel='Focus timer: '+text+' remaining. Open timer controls';
 const secondaryKind=AuraSessions.secondary(compactSummary(),state.focus)?'focus':'';
 if($('#island').dataset.secondary!==secondaryKind)updateBar(true); }
scheduleClock();
async function pollSystem() { try { stats = await api.system();AuraCustomizationClient.widgets(); if (current === 'home' && $('#cpuMetric')) { $('#cpuMetric').innerHTML = `${stats.cpu}<span class="small muted"> % CPU</span>`; $('#ramMetric').innerHTML = `${stats.memory}<span class="small muted"> % RAM</span>`; $('#cpuBar').style.width = stats.cpu+'%'; $('#ramBar').style.width = stats.memory+'%'; } } catch {} }
document.addEventListener('visibilitychange',()=>{scheduleClock();scheduleSystem();if(document.hidden){clearTimeout(heartbeatTimer);api.interact(false);}else reportInteraction();});
window.auraFlushBeforeUpdate=async()=>{clearTimeout(noteTimer);if($('#noteInput'))await api.note($('#noteInput').value);};
window.auraDiagnostics=()=>({isOpen,pageReleased,systemPolling:!!systemTimer&&isOpen&&current==='home',interactionHeartbeat:!!heartbeatTimer&&(hover||document.hasFocus()),robo:AuraRobo.diagnostics()});
(async () => { state = await api.state();AuraBuddy.initialize({api,settingsMode,toast,accept:result=>{attachedImage=result.image;chatDraft='Explain what is happening in '+result.title+'.';navigate('chat');toast('Window attached. Press Send to share it with your AI.');}});AuraCustomizationClient.initialize({state:()=>state,stats:()=>stats,current:()=>current,open:()=>isOpen,guard:()=>state.guardPrompt,api,settings,replaceSettings:s=>{state.settings=s;theme();},render,navigate,expand,esc,toast,updateBar:()=>updateBar(true)}); theme(); render();if(state.settings.startupAnimation)AuraRobo.setMood('happy',{temporary:1400});reclaimTimer=setTimeout(releasePage,8000); })().catch(e => toast('Could not load Aura: '+e.message));

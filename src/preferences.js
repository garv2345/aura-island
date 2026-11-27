(function(root){
  'use strict';
  const defaults={backgroundMode:'live',checkUpdatesOnStartup:true,positionAnchor:'top-center',positionX:0,positionY:0,mediaInIsland:true,clickThroughCollapsed:false,usageWarning:80,bluetoothBatteryWarning:true,musicAmbient:true,botName:'Aura',profileName:'',faces:true,blinking:true,idleExpressions:true,dancing:true,sleepEffect:true,sleepMinutes:10,startupAnimation:true,hunger:true,trafficEyes:true,trafficPreset:'classic',workColor:'#f4a43b',doneColor:'#71db82',errorColor:'#f36e77',bodyColor:'#eff2e9',eyeColor:'#ffffff',outfit:'best',material:'black',transparency:60,glassColor:'automatic',musicColor:false,leftWidget:'nothing',rightWidget:'nothing',showEyes:true,clockFormat:'auto',lyrics:true,wordByWord:true,volumeBar:true,radioShortcuts:true,language:'en',animationSpeed:'normal',performance:'automatic',gameMode:false,appAnimations:true,soundVolume:70,trafficSounds:false,soundPack:'classic',batteryWarning:true,speakMode:'never',testMode:false,safeGraphics:false,notifyDone:true,notifyQuestion:true,notifyError:true,notifyFocus:true,guardEnabled:false,guardSites:['YouTube','TikTok','Instagram'],guardCustom:'',guardWait:5,guardCooldown:5,appsEnabled:['music','focus','files','clipboard','note','calendar','weather','project'],shortcuts:{open:'Control+Alt+Space',hide:'Control+Alt+H',talk:'Control+Alt+R',home:'Control+Alt+Shift+1',music:'Control+Alt+Shift+2',activity:'Control+Alt+Shift+3',focus:'Control+Alt+Shift+4',clipboard:'Control+Alt+Shift+5',note:'Control+Alt+Shift+6'}};
  const enums={backgroundMode:['live','onDemand'],positionAnchor:['top-left','top-center','top-right','middle-left','middle-center','middle-right','bottom-left','bottom-center','bottom-right'],usageWarning:[0,70,80,90],trafficPreset:['classic','soft','accessible'],outfit:['best','none','party','sunglasses','crown'],material:['black','glass'],glassColor:['automatic','blue','purple','pink','green','orange','grey'],leftWidget:['nothing','time','battery','cpu','ram','wifi','bluetooth'],rightWidget:['nothing','time','battery','cpu','ram','wifi','bluetooth'],clockFormat:['auto','12','24'],language:['en','nl','es','pt','de','fr','hi'],animationSpeed:['fast','normal'],performance:['automatic','light','smooth','max'],soundPack:['classic','8bit','soft','bells'],speakMode:['whenTalk','always','never']};
  const numeric={positionX:[-10000,10000],positionY:[-10000,10000],sleepMinutes:[1,60],transparency:[0,85],soundVolume:[0,100],guardWait:[3,30],guardCooldown:[1,60]};
  const colors=['workColor','doneColor','errorColor','bodyColor','eyeColor'];
  const palettes={classic:['#f4a43b','#71db82','#f36e77'],soft:['#f1c989','#a8e7c3','#f2a3ab'],accessible:['#f7c94c','#66a7f6','#df80db']};
  function patch(input){
    const out={};if(!input||typeof input!=='object')return out;
    for(const [key,value]of Object.entries(defaults))if(typeof value==='boolean'&&typeof input[key]==='boolean')out[key]=input[key];
    for(const [key,values]of Object.entries(enums))if(values.includes(input[key]))out[key]=input[key];
    for(const [key,[min,max]]of Object.entries(numeric))if(typeof input[key]==='number'&&Number.isFinite(input[key]))out[key]=Math.round(Math.max(min,Math.min(max,input[key])));
    for(const key of colors)if(typeof input[key]==='string'&&/^#[0-9a-f]{6}$/i.test(input[key]))out[key]=input[key];
    for(const key of ['botName','profileName','guardCustom'])if(typeof input[key]==='string')out[key]=input[key].replace(/[\x00-\x1f]/g,'').trim().slice(0,key==='guardCustom'?240:40);
    if(out.botName==='')out.botName='Aura';
    if(Array.isArray(input.appsEnabled))out.appsEnabled=[...new Set(input.appsEnabled.filter(v=>defaults.appsEnabled.includes(v)))];
    if(Array.isArray(input.guardSites))out.guardSites=[...new Set(input.guardSites.filter(v=>typeof v==='string').map(v=>v.trim().slice(0,40)).filter(Boolean))].slice(0,20);
    if(input.shortcuts&&typeof input.shortcuts==='object'){out.shortcuts={};for(const key of Object.keys(defaults.shortcuts)){const s=input.shortcuts[key];if(typeof s==='string'&&/^[A-Za-z0-9+ -]{1,80}$/.test(s)&&/Control|Alt|Shift|Super|CommandOrControl/.test(s))out.shortcuts[key]=s;}}
    // Selecting a wardrobe eye colour is an explicit fixed-colour choice.
    // A caller can still explicitly select agent-status colours in the same patch.
    if(out.eyeColor&&typeof input.trafficEyes!=='boolean')out.trafficEyes=false;
    if(out.trafficPreset){[out.workColor,out.doneColor,out.errorColor]=palettes[out.trafficPreset];}
    return out;
  }
  function outfit(preferences,tasks=0){if(preferences.outfit==='best')return tasks>=30?'crown':tasks>=15?'sunglasses':tasks>=5?'party':'none';return preferences.outfit;}
  function hunger(preferences,progress){return preferences.hunger?Math.max(0,Math.round(100-(Date.now()-(progress.lastFedAt||Date.now()))/3600000*4)):100;}
  const exports={defaults,enums,patch,palettes,outfit,hunger};if(typeof module!=='undefined')module.exports=exports;else root.AuraPreferences=exports;
})(globalThis);

'use strict';
function policy(settings,scopes=[],active=false){
 const paused=settings.backgroundMode==='onDemand'&&!active;
 return {paused,flags:{windows:!paused&&!!(settings.guardEnabled||settings.gameMode),media:!paused&&!!(scopes.some(s=>s.media)||settings.mediaInIsland||settings.dancing||settings.musicColor||settings.lyrics),system:!paused&&!!(scopes.some(s=>s.system)||settings.batteryWarning||settings.bluetoothBatteryWarning),battery:!paused&&!!settings.bluetoothBatteryWarning}};
}
module.exports={policy};

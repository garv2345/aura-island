'use strict';
function fiveHourWindow(value){
  const buckets=Object.values(value?.rateLimitsByLimitId||{});if(value?.rateLimits)buckets.unshift(value.rateLimits);
  for(const bucket of buckets)for(const window of [bucket.primary,bucket.secondary]){
    if(window?.windowDurationMins===300&&Number.isFinite(window.usedPercent)&&window.usedPercent>=0&&window.usedPercent<=100&&Number.isFinite(window.resetsAt))return {usedPercent:window.usedPercent,resetsAt:window.resetsAt,limitId:String(bucket.limitId||'codex')};
  }
  return null;
}
class Alerts{
  constructor(){this.seen=new Set();this.battery=new Set();}
  usage(result,threshold,now=Date.now()){
    const window=fiveHourWindow(result);if(![70,80,90].includes(threshold)||!window||window.resetsAt*1000<=now||window.usedPercent<threshold)return null;
    const key=window.limitId+':'+window.resetsAt+':'+threshold;if(this.seen.has(key))return null;this.seen.add(key);if(this.seen.size>100)this.seen.delete(this.seen.values().next().value);
    return {title:'Codex usage warning',body:Math.round(window.usedPercent)+'% of your five-hour limit is used.'};
  }
  batteries(system,settings){
    const result=[];
    const check=(id,name,percent,charging,threshold)=>{if(!Number.isFinite(percent)||percent<0||percent>100)return;if(charging||percent>threshold+5){this.battery.delete(id);return;}if(percent<=threshold&&!this.battery.has(id)){this.battery.add(id);result.push({title:'Low battery',body:name+' is at '+Math.round(percent)+'%.'});}};
    if(settings.batteryWarning)check('laptop','Laptop battery',system?.battery,system?.charging,15);else this.battery.delete('laptop');
    if(settings.bluetoothBatteryWarning)for(const item of system?.batteryDevices||[])check('device:'+item.name,String(item.name).slice(0,80),item.percent,false,10);
    else for(const id of this.battery)if(id.startsWith('device:'))this.battery.delete(id);
    return result;
  }
}
module.exports={Alerts,fiveHourWindow};

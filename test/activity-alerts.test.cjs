const {test}=require('node:test'),assert=require('node:assert/strict');
const {reaction}=require('../src/sessions.js'),{Alerts,fiveHourWindow}=require('../src/alerts.cjs');
test('outer face follows active external work even after a previous chat completes',()=>{
  const events=[{id:'done-chat',status:'done'},{id:'codex-working',status:'working'}];assert.equal(reaction(events).status,'working');
  events[1].status='waiting';assert.equal(reaction(events).status,'waiting');assert.equal(reaction(events,{busy:true}).status,'thinking');assert.equal(reaction(events,{busy:true,approval:true}).status,'waiting');
});
test('closed sessions and simulations do not hide live Codex state',()=>{
  assert.equal(reaction([{id:'demo',status:'waiting',demo:true},{id:'work',status:'working'}]).status,'working');
  assert.equal(reaction([{id:'root',rootId:'root',status:'closed'},{id:'turn',rootId:'root',status:'working'}]).status,'idle');
});
const limits=(usedPercent,resetsAt=10000)=>({rateLimits:{limitId:'codex',primary:{usedPercent,windowDurationMins:300,resetsAt}}});
test('usage warnings use real five-hour windows, threshold and reset deduplication',()=>{
  const alerts=new Alerts();assert.equal(alerts.usage(limits(79),80,1000),null);assert(alerts.usage(limits(80),80,1000));assert.equal(alerts.usage(limits(95),80,1000),null);assert(alerts.usage(limits(90,20000),80,1000));assert.equal(alerts.usage(limits(99),0,1000),null);assert.equal(alerts.usage(limits(99,1),80,5000),null);
  assert.equal(fiveHourWindow({rateLimits:{primary:{usedPercent:99,windowDurationMins:60,resetsAt:10000}}}),null);
});
test('battery warnings exclude unknown values and charge state and recover after charging',()=>{
  const alerts=new Alerts(),settings={batteryWarning:true,bluetoothBatteryWarning:true};assert.equal(alerts.batteries({battery:null},settings).length,0);
  assert.equal(alerts.batteries({battery:8,charging:true},settings).length,0);assert.equal(alerts.batteries({battery:8,charging:false,batteryDevices:[{name:'Fixture headphones',percent:9}]},settings).length,2);
  assert.equal(alerts.batteries({battery:7,batteryDevices:[{name:'Fixture headphones',percent:8}]},settings).length,0);
  alerts.batteries({battery:30,batteryDevices:[{name:'Fixture headphones',percent:40}]},settings);assert.equal(alerts.batteries({battery:9},settings).length,1);
});

const {test}=require('node:test'),assert=require('node:assert/strict'),{compact,secondary}=require('../src/sessions.js');
const track={title:'Fixture music',playing:true},focus={until:2000};
test('music and an unexpired timer coexist, including paused media',()=>{for(const playing of [true,false])assert.equal(secondary(compact([],{media:{...track,playing}}),focus,1000).mode,'focus');});
test('expired, stopped or invalid timers cannot leave a secondary activity behind',()=>{for(const timer of [null,{}, {until:1000},{until:999},{until:Infinity}])assert.equal(secondary(compact([],{media:track}),timer,1000),null);});
test('permissions, live work, missing media and disabled music display suppress the timer bubble',()=>{for(const options of [{media:track,approval:true},{media:track,busy:true},{media:null}])assert.equal(secondary(compact([],options),focus,1000),null);assert.equal(secondary(compact([{id:'live',status:'working'}],{media:track}),focus,1000),null);});

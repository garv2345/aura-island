const {test}=require('node:test'),assert=require('node:assert/strict');
const {position,frame,time}=require('../src/music-timing.js');
const lines=[{at:4,text:'First four words here'},{at:8,text:'Next line'},{at:12,text:''}];
test('playback timing follows pause, seeks and duration without moving ahead of future samples',()=>{
  assert.equal(position({position:4,sampledAt:1000,playing:true,duration:10},3000),6);
  assert.equal(position({position:4,sampledAt:1000,playing:false},3000),4);
  assert.equal(position({position:2,sampledAt:3000,playing:true},3000),2);
  assert.equal(position({position:9,sampledAt:1000,playing:true,duration:10},9000),10);
  assert.equal(position({position:2,sampledAt:5000,playing:true},3000),2);
});
test('lyric focus and word progress reset correctly when seeking backwards and across instrumental gaps',()=>{
  assert.equal(frame(lines,2).index,-1);assert.equal(frame(lines,6).index,0);assert.equal(frame(lines,6).word,2);
  assert.equal(frame(lines,10).index,1);assert.equal(frame(lines,5).index,0);
  assert.equal(frame(lines,13).word,-1);assert.equal(frame([],100).index,-1);
  assert(Number.isFinite(frame([{at:0,text:'one'},{at:0,text:'two'}],0).progress));
  assert.equal(time(65.8),'1:05');assert.equal(time(NaN),'0:00');
});

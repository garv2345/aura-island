const {test}=require('node:test');const assert=require('node:assert/strict');
const {advance}=require('../src/motion.js');
test('spring overshoots gently and settles precisely',()=>{let axis={value:304,velocity:0},peak=304;for(let i=0;i<180;i++){axis=advance(axis,836,1/60);peak=Math.max(peak,axis.value);}assert(peak>836);assert(peak<852);assert.equal(axis.value,836);assert.equal(axis.velocity,0);});
test('reversing a spring preserves velocity and converges to new target',()=>{let axis={value:304,velocity:0};for(let i=0;i<8;i++)axis=advance(axis,836,1/60);assert(axis.velocity>0);const previous=axis.value;axis=advance(axis,304,1/240);assert(axis.value>previous);for(let i=0;i<180;i++)axis=advance(axis,304,1/60, .38,1);assert.equal(axis.value,304);});
test('a suspended frame does not destabilize the integrator',()=>{const axis=advance({value:0,velocity:0},518,600);assert(Number.isFinite(axis.value));assert(axis.value>0&&axis.value<518);});

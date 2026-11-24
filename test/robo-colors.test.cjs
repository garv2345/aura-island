const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function fixture(){
 const children=new Map();const node={firstElementChild:true,dataset:{},style:{},classList:{toggle(){}},setAttribute(){},querySelector(selector){if(!children.has(selector))children.set(selector,{setAttribute(){},innerHTML:''});return children.get(selector);}};
 const context=vm.createContext({window:{},document:{hidden:false,body:{dataset:{bot:'eyes'},classList:{contains:()=>false}},querySelectorAll:()=>[node],querySelector:()=>null,addEventListener(){}},AuraPreferences:require('../src/preferences.js'),matchMedia:()=>({matches:true}),setTimeout:()=>1,clearTimeout(){},performance:{now:()=>0},requestAnimationFrame(){}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/robo.js'),'utf8'),context);
 return {robo:context.window.AuraRobo,node};
}
test('an activity transition refreshes traffic colour even if the expression already matches',()=>{
 const {robo,node}=fixture();robo.configure({eyeColor:'#a2d5fa',trafficEyes:true,idleExpressions:false});
 for(const [status,mood,color]of [['working','focus','#f4a43b'],['done','happy','#71db82'],['error','error','#f36e77']]){
  robo.setActivity('idle');robo.setMood(mood,{react:false});assert.equal(node.style.color,'#a2d5fa');robo.setActivity(status);assert.equal(node.style.color,color);
 }
});
test('fixed eye colour survives every agent state and the status toggle restores automatic colours',()=>{
 const {robo,node}=fixture();robo.configure({eyeColor:'#efb4d6',trafficEyes:false,idleExpressions:false});
 for(const status of ['idle','working','waiting','done','error']){robo.setActivity(status);assert.equal(node.style.color,'#efb4d6');}
 robo.configure({trafficEyes:true});assert.equal(node.style.color,'#f36e77');robo.configure({trafficEyes:false});assert.equal(node.style.color,'#efb4d6');
});

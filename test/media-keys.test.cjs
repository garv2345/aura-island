const {test}=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),{PassThrough,Writable}=require('node:stream');
const {MediaKeys}=require('../src/media-keys.cjs');
function fixture(timeout=200){
  const children=[],writes=[];
  const keys=new MediaKeys({timeout,spawnImpl:()=>{const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.stdin=new Writable({write(chunk,encoding,done){writes.push(chunk.toString());done();}});child.kill=()=>{child.killed=true;};children.push(child);return child;}});
  return {keys,children,writes,ready:()=>children.at(-1).stdout.write('{"ready":true}\n'),ack:(id,ok=true)=>children.at(-1).stdout.write(JSON.stringify({id,ok})+'\n')};
}
test('rapid media commands share one preloaded helper and preserve every click',async()=>{
  const f=fixture();const commands=['play','next','previous','louder','louder','quieter','mute'];const sent=commands.map(command=>f.keys.send(command));f.ready();await new Promise(r=>setImmediate(r));assert.equal(f.children.length,1);assert.deepEqual(f.writes,commands.map((command,i)=>(i+1)+' '+command+'\n'));for(let i=commands.length;i>=1;i--)f.ack(i);await Promise.all(sent);f.keys.close();
});
test('invalid commands do not start a process and failed commands are never replayed',async()=>{
  const f=fixture();await assert.rejects(f.keys.send('play; calc.exe'));assert.equal(f.children.length,0);
  const sent=f.keys.send('play');f.ready();await new Promise(r=>setImmediate(r));f.children[0].emit('exit',1);await assert.rejects(sent);assert.equal(f.writes.length,1);
  const retry=f.keys.send('next');f.ready();await new Promise(r=>setImmediate(r));f.ack(2);await retry;assert.equal(f.children.length,2);assert.equal(f.writes[1],'2 next\n');f.keys.close();
});
test('closing while the helper starts rejects waiting commands',async()=>{
  const f=fixture();const sent=f.keys.send('play');f.keys.close();await assert.rejects(sent);assert(f.children[0].killed);
});
test('late acknowledgements do not resend timed-out toggles',async()=>{
  const f=fixture(25);const sent=f.keys.send('play');f.ready();await assert.rejects(sent,/acknowledge/);f.ack(1);assert.equal(f.writes.length,1);assert.equal(f.keys.pending.size,0);f.keys.close();
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {assessScene} from '../src/scene-state.mjs';
import {assessRobustScene} from '../src/robust-recognition.mjs';
import {makeViews,blank} from '../tools/synthetic.mjs';
import {createLocalServer} from '../tools/serve.mjs';
for(const [name,fn] of [['baseline',assessScene],['robust',assessRobustScene]]){
 test(name+' strict mode accepts three compatible lines, rejects missing third',()=>{
  const v=makeViews({x:0,y:-103}).map(x=>({...x,empty:x.before}));
  const r=fn(v,{requireThree:true});assert.equal(r.report.field,'T20');assert.equal(r.report.cameras,3);
  v[2].after=v[2].settled=blank();assert.equal(fn(v,{requireThree:true}).report.reason,'too-few-cameras');
  assert.equal(fn(v).report.cameras,2);
 });
 test(name+' strict mode does not invent a position from two cameras',()=>{
  const v=makeViews({x:0,y:-103},[0,60]).map(x=>({...x,empty:x.before}));const r=fn(v,{requireThree:true});
  assert.equal(r.report.position,null);assert.equal(r.report.autoCommit,false);
 });
}
test('real local HTTP server serves new checkpoint dependency',async()=>{
 const server=createLocalServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const url='http://127.0.0.1:'+server.address().port;
  const r=await fetch(url+'/src/session-checkpoint.mjs');assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/javascript/);
  assert.match(await r.text(),/checkpointStore/);
  const a=await fetch(url+'/app.mjs');assert.match(await a.text(),/session-checkpoint.mjs/);
 }finally{await new Promise(r=>server.close(r));}
});

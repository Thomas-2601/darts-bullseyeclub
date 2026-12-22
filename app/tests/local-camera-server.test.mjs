import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {createLocalServer} from '../tools/serve.mjs';
import {bridgeDemo} from '../modules/src/index.mjs';
import {localCameraAllowed,localCameraStatus,localCameraJournal} from '../web/local-camera-client.mjs';
async function withServer(cameraDir,fn){
 const {server,inbox}=await createLocalServer({cameraDir,scanMs:100000});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{await fn('http://127.0.0.1:'+server.address().port,inbox);}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
}
test('local app server works without camera opt-in',()=>withServer(null,async(base)=>{
 const r=await fetch(base+'/web/');assert.equal(r.status,200);assert.match(await r.text(),/BullseyeClub/);
 const status=await (await fetch(base+'/api/local-camera/status')).json();assert.equal(status.enabled,false);
 assert.equal((await fetch(base+'/api/local-camera/journal/'+'a'.repeat(64))).status,404);
}));
test('local inbox status and exact journal version through real HTTP; deny mutation and remote origins',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'darts-http-'));
 try{await withServer(root,async(base,inbox)=>{
  const raw={...bridgeDemo(),source:'measurement'};await fs.writeFile(path.join(inbox.paths.input,'sample.json'),JSON.stringify(raw));await inbox.scan();
  const loc=new URL(base),request=(p,o)=>fetch(base+p,o);
  const s=await localCameraStatus(loc,request);assert.equal(s.enabled,true);assert.equal(s.journals[0].revision,2);
  const journal=await localCameraJournal(s.journals[0],loc,request);assert.equal(journal.events.length,4);
  assert.equal((await fetch(base+'/api/local-camera/status',{method:'POST'})).status,405);
  assert.equal((await fetch(base+'/api/local-camera/status',{headers:{Origin:'https://example.org'}})).status,403);
  assert.equal((await fetch(base+'/api/local-camera/status',{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
  const status=await new Promise((resolve,reject)=>http.get(base+'/api/local-camera/status',{headers:{Host:'example.org'}},r=>{r.resume();resolve(r.statusCode);}).on('error',reject));assert.equal(status,403);
  assert.equal((await fetch(base+'/api/local-camera/journal/'+s.journals[0].id+'?version='+'0'.repeat(64))).status,409);
  assert.equal((await fetch(base+'/api/local-camera/secret')).status,404);
 });}finally{await fs.rm(root,{recursive:true,force:true});}
});
test('public site cannot make local bridge requests; malformed IDs fail before request',async()=>{
 assert.equal(localCameraAllowed(new URL('https://example.org')),false);
 const request=()=>{throw Error('must not fetch');};
 await assert.rejects(localCameraStatus(new URL('https://example.org'),request),/Windows-PC/);
 await assert.rejects(localCameraJournal({id:'../../file',version:'x'},new URL('http://localhost:8080'),request),/Journal-ID/);
});

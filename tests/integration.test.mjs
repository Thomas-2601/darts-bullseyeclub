import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {options,startBoth} from '../tools/start-test.mjs';
import {transfer,toJournal} from '../tools/transfer-session.mjs';
import {createVisitSession,confirmEmpty,confirmDart,correctDart,finishSession,exportLabSession} from '../camera/src/visit-session.mjs';
import {assessScene} from '../camera/src/scene-state.mjs';
import {makeViews} from '../camera/tools/synthetic.mjs';
import {normalizeLabSession,labHistory} from '../app/modules/src/performance-lab.mjs';
import {previewBridgeImport,mergeCaptureJournal} from '../app/modules/src/capture-bridge.mjs';
const date=i=>new Date(Date.UTC(2026,11,23,12,0,i)).toISOString();
function fixture(){
 let s=createVisitSession({sessionId:'synthetic-integration-fixture',boardId:'fixture-board',calibrationId:'fixture-cal',equipmentId:'fixture-equipment',startedAt:date(0),target:'T20'});
 s=confirmEmpty(s,{at:date(1),scene:{kind:'empty-board'},operatorConfirmed:true});
 const scene=assessScene(makeViews({x:0,y:-103}).map(v=>({...v,empty:v.before})));
 for(let i=2;i<=4;i++)s=confirmDart(s,{at:date(i),scene,actual:'T20',operatorConfirmed:true});
 s=correctDart(s,{at:date(5),eventId:s.entries[1].id,actual:'S20',operatorConfirmed:true});
 s=confirmEmpty(s,{at:date(6),scene:{kind:'empty-board'},operatorConfirmed:true});
 s=confirmDart(s,{at:date(7),scene:{kind:'unchanged'},actual:'MISS',operatorConfirmed:true});
 s=finishSession(s,{at:date(8),operatorConfirmed:true});return exportLabSession(s);
}
test('real Camera Lab export accepted by app, corrected and missed positions stay unknown',()=>{
 const f=fixture(),canonical=normalizeLabSession(f,{playerId:'fixture-player'}),r=labHistory([],canonical);
 assert.equal(r.added,true);assert.equal(canonical.darts.length,4);assert.ok(canonical.darts[0].position);assert.equal(canonical.darts[1].position,null);assert.equal(canonical.darts[3].position,null);
 assert.equal(labHistory(r.history,canonical).added,false);
 const j=toJournal(f),result=mergeCaptureJournal(null,j,{playerId:'fixture-player'});
 assert.deepEqual(result.snapshots,[canonical]);assert.equal(result.cursor,5);
});
test('transfer rejects demos, wrong revision, event order and invalid position',()=>{
 const f=fixture();assert.throws(()=>toJournal({...f,source:'demo'}));assert.throws(()=>toJournal({...f,revision:2}));assert.throws(()=>toJournal({...f,darts:[...f.darts].reverse()}));assert.throws(()=>toJournal({...f,darts:f.darts.map((d,i)=>i===0?{...d,position:{x:999,y:999}}:d)}));
});
test('launcher defaults isolated app port and rejects collisions or nonlocal flags',()=>{
 assert.equal(options([]).appPort,8086);assert.equal(options([]).cameraPort,8091);assert.throws(()=>options(['--app-port=8091']));assert.throws(()=>options(['--host=0.0.0.0']));assert.throws(()=>options(['--app-port=80']));
});
test('both local services, atomic file transfer, inbox and preview idempotence',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'darts-r1-'));const r=await startBoth({appPort:0,cameraPort:0,cameraDir:path.join(dir,'camera')});
 t.after(async()=>{await r.close();await fs.rm(dir,{recursive:true,force:true});});
 assert.equal(r.app.address().address,'127.0.0.1');assert.equal(r.camera.address().address,'127.0.0.1');
 assert.equal((await fetch(r.appUrl)).status,200);assert.equal((await fetch(r.cameraUrl)).status,200);
 assert.equal((await fetch(new URL('/library',r.cameraUrl))).status,200);
 const file=path.join(dir,'fixture.json'),f=fixture();await fs.writeFile(file,JSON.stringify(f));
 const first=await transfer(file,r.inbox.paths.input);assert.equal(first.duplicate,false);assert.equal((await transfer(file,r.inbox.paths.input)).duplicate,true);
 await r.inbox.scan();const response=await fetch(new URL('/api/local-camera/status',r.appUrl)),status=await response.json();
 assert.equal(status.journals.length,1);assert.equal(status.journals[0].darts,4);
 const j=status.journals[0],raw=await fetch(new URL('/api/local-camera/journal/'+j.id+'?version='+j.version,r.appUrl)).then(x=>x.json());
 const db={profile:{id:'fixture-player'},labHistory:[],captureJournals:[],matches:[{id:'unchanged'}]};
 const preview=previewBridgeImport(db,raw,{playerId:'fixture-player'});
 assert.equal(preview.addedSnapshots,1);assert.deepEqual(preview.db.labHistory[0],normalizeLabSession(f,{playerId:'fixture-player'}));assert.deepEqual(preview.db.matches,db.matches);assert.equal(db.labHistory.length,0);
 assert.equal(previewBridgeImport(preview.db,raw,{playerId:'fixture-player'}).addedSnapshots,0);
 assert.equal((await fetch(new URL('/api/local-camera/status',r.appUrl),{method:'POST'})).status,405);
 assert.equal((await fetch(new URL('/api/local-camera/status',r.appUrl),{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
});
test('occupied camera port rejects combined start and releases app port',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'darts-conflict-')),held=net.createServer();await new Promise(r=>held.listen(0,'127.0.0.1',r));
 t.after(async()=>{await new Promise(r=>held.close(r));await fs.rm(dir,{recursive:true,force:true});});
 const temporary=net.createServer();await new Promise(r=>temporary.listen(0,'127.0.0.1',r));const appPort=temporary.address().port;await new Promise(r=>temporary.close(r));
 await assert.rejects(startBoth({appPort,cameraPort:held.address().port,cameraDir:dir}),{code:'EADDRINUSE'});
 const again=net.createServer();await new Promise(r=>again.listen(appPort,'127.0.0.1',r));await new Promise(r=>again.close(r));assert.equal(held.listening,true);
});
test('direct camera POST requires local origin, explicit header, genuine completed data and is idempotent',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'darts-r2-'));const r=await startBoth({appPort:0,cameraPort:0,cameraDir:dir});t.after(async()=>{await r.close();await fs.rm(dir,{recursive:true,force:true});});
 const url=new URL('/api/transfer/session',r.cameraUrl),origin=url.origin,headers={'Origin':origin,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json','X-Darts-Transfer':'confirmed-session'};
 const send=(data,h=headers)=>fetch(url,{method:'POST',headers:h,body:JSON.stringify(data)});
 assert.equal((await send(fixture(),{...headers,Origin:'http://evil.example'})).status,403);
 assert.equal((await send(fixture(),{...headers,'X-Darts-Transfer':'no'})).status,403);
 assert.equal((await send({...fixture(),source:'demo'})).status,400);
 assert.equal((await send(fixture())).status,200);
 assert.equal((await (await send(fixture())).json()).duplicate,true);
 await r.inbox.scan();assert.equal(r.inbox.status().journals.length,1);
 const status=await fetch(new URL('/api/transfer/status',r.cameraUrl)).then(x=>x.json());assert.equal(status.appPort,r.app.address().port);
});

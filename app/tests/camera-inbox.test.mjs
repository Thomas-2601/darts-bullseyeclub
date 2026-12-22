import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createCameraInbox} from '../tools/camera-inbox.mjs';
import {labCsvTemplate,bridgeDemo,previewBridgeImport} from '../modules/src/index.mjs';
const date='2026-12-20T12:00:00Z';
const csv=(r,h,session='s')=>labCsvTemplate()+['measurement',session,r,'board','cal','setup',date,date,'d1','v1',1,date,h,'D20','','','',''].join(',')+'\r\n';
async function temp(fn){const root=await fs.mkdtemp(path.join(os.tmpdir(),'darts-inbox-'));try{await fn(root);}finally{await fs.rm(root,{recursive:true,force:true});}}
test('inbox resolves out-of-order CSV revisions, duplicates across restart and never deletes input',()=>temp(async root=>{
 const i=await createCameraInbox(root),p=i.paths.input;
 await fs.writeFile(path.join(p,'a.csv'),csv(2,'D20'));await fs.writeFile(path.join(p,'z.csv'),csv(1,'S20'));
 const s=await i.scan();assert.equal(s.error,null);assert.equal(s.journals.length,1);assert.equal(s.journals[0].revision,2);assert.equal(s.files.filter(x=>x.state==='added').length,2);
 const j=await i.getJournal(s.journals[0].id,s.journals[0].version);
 assert.deepEqual(j.events.map(e=>e.type),['throw','checkpoint','correct','checkpoint']);
 const next=await createCameraInbox(root),r=await next.scan();assert.equal(r.journals[0].version,s.journals[0].version);assert.equal(r.files.filter(x=>x.state==='duplicate').length,2);assert.deepEqual((await fs.readdir(p)).sort(),['a.csv','z.csv']);
 const db={profile:{id:'p'},labHistory:[]};assert.equal(previewBridgeImport(db,j,{playerId:'p'}).db.labHistory.length,2);
}));
test('revision gap retries once missing file arrives; conflicting old snapshot is rejected',()=>temp(async root=>{
 const i=await createCameraInbox(root),p=i.paths.input;
 await fs.writeFile(path.join(p,'rev2.csv'),csv(2,'D20'));
 let s=await i.scan();assert.equal(s.journals.length,0);assert.equal(s.files[0].state,'error');
 await fs.writeFile(path.join(p,'rev1.csv'),csv(1,'S20'));s=await i.scan();assert.equal(s.journals[0].revision,2);
 await fs.writeFile(path.join(p,'rev1.csv'),csv(1,'T20'));const r=await i.scan();assert.equal(r.journals[0].version,s.journals[0].version);assert.match(r.files.find(x=>x.name==='rev1.csv').reason,/Konflikt/);
}));
test('full journal and incremental deltas, no false correction or duplicates',()=>temp(async root=>{
 const i=await createCameraInbox(root),p=i.paths.input,m={...bridgeDemo(),source:'measurement'};
 await fs.writeFile(path.join(p,'first.json'),JSON.stringify({...m,events:m.events.slice(0,2)}));
 let s=await i.scan();assert.equal(s.journals[0].cursor,2);
 await fs.writeFile(path.join(p,'second.json'),JSON.stringify({...m,events:m.events.slice(2)}));s=await i.scan();assert.equal(s.journals[0].revision,2);assert.equal(s.journals[0].cursor,4);
 assert.equal((await i.scan()).files.every(x=>x.state==='duplicate'),true);
}));
test('dirty journal visible without fabricated checkpoint; tampered file rejected',()=>temp(async root=>{
 const i=await createCameraInbox(root),m={...bridgeDemo(),source:'measurement'};await fs.writeFile(path.join(i.paths.input,'data.json'),JSON.stringify({...m,events:m.events.slice(0,1)}));
 const s=await i.scan();assert.equal(s.journals[0].dirty,true);assert.equal(s.journals[0].revision,0);
 const old=s.journals[0];await fs.writeFile(path.join(i.paths.input,'data.json'),JSON.stringify({...m,events:m.events.slice(0,2)}));await i.scan();await assert.rejects(i.getJournal(old.id,old.version),/geändert/);
 await assert.rejects(i.getJournal('../secret',old.version));
}));
test('demo and malformed files do not produce journal; scanner lock and limits fail closed',()=>temp(async root=>{
 const i=await createCameraInbox(root);await fs.writeFile(path.join(i.paths.input,'demo.json'),JSON.stringify(bridgeDemo()));await fs.writeFile(path.join(i.paths.input,'bad.csv'),'bad');
 const s=await i.scan();assert.equal(s.journals.length,0);assert.equal(s.files.filter(x=>x.state==='error').length,2);
 const lock=path.join(root,'.scan.lock');await fs.writeFile(lock,'busy');const r=await i.scan();assert.match(r.error,/Sperrdatei/);assert.equal(await fs.readFile(lock,'utf8'),'busy');
}));
test('symlink input excluded and separate session identity produces distinct journals',t=>temp(async root=>{
 const i=await createCameraInbox(root);await fs.writeFile(path.join(root,'outside.csv'),csv(1,'D20','private'));
 try{await fs.symlink(path.join(root,'outside.csv'),path.join(i.paths.input,'link.csv'));}catch(e){if(e.code==='EPERM'){t.skip('Windows ohne Symlink-Recht');return;}throw e;}
 await fs.writeFile(path.join(i.paths.input,'a.csv'),csv(1,'D20','a'));await fs.writeFile(path.join(i.paths.input,'b.csv'),csv(1,'S20','b'));
 const s=await i.scan();assert.equal(s.journals.length,2);assert.match(s.files.find(x=>x.name==='link.csv').reason,/reguläre/);
}));

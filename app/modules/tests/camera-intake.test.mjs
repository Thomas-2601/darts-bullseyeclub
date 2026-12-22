import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const date='2026-12-20T12:00:00Z',end='2026-12-20T12:10:00Z';
const make=(rev,darts=[['d1','v1',1,'S20','T20','','','',''],['d2','v1',2,'T20','T20',0,-103,0,-103]],opts={})=>M.labCsvTemplate()+darts.map(x=>[opts.source??'measurement',opts.session??'session',rev,'board','cal','setup',date,opts.end??end,...x.slice(0,3),date,...x.slice(3)].join(',')).join('\r\n')+'\r\n';
test('canonical initial CSV gives throw+checkpoint, missing positions stay null',()=>{
 const r=M.csvToJournal(make(1));assert.equal(r.added,3);assert.equal(r.darts,2);assert.equal(r.journal.events[0].dart.position,null);assert.deepEqual(r.journal.events[1].dart.position,{x:0,y:-103});
 const r2=M.mergeCaptureJournal(null,r.journal,{playerId:'local-camera-bridge'});assert.equal(r2.snapshots.length,1);assert.deepEqual(r2.snapshots[0],M.importLabCsv(make(1),{playerId:'local-camera-bridge'}));
});
test('same snapshot idempotent and changed same revision rejected',()=>{
 const {journal}=M.csvToJournal(make(1));assert.equal(M.csvToJournal(make(1),journal).added,0);
 assert.throws(()=>M.csvToJournal(make(1,[['d1','v1',1,'D20','T20','','','','']]),journal),/Konflikt/);
});
test('correction preserves stable identity and replay produces genuine revised snapshot',()=>{
 const {journal}=M.csvToJournal(make(1));
 const csv=make(2,[['d1','v1',1,'T20','T20',0,-103,0,-103],['d2','v1',2,'T20','T20',0,-103,0,-103]]);
 const r=M.csvToJournal(csv,journal);assert.equal(r.added,2);assert.equal(r.journal.events[3].type,'correct');assert.equal(r.journal.events[3].dart.id,'d1');
 const db={profile:{id:'p'},labHistory:[]},p=M.previewBridgeImport(db,r.journal,{playerId:'p'});
 assert.equal(p.db.labHistory.length,2);assert.equal(M.latestLabSessions(p.db.labHistory,'p')[0].darts[0].hit,'T20');
});
test('tail retract and append emits explicit events, no phantom hits',()=>{
 const {journal}=M.csvToJournal(make(1));
 const csv=make(2,[['d1','v1',1,'S20','T20','','','',''],['d3','v1',2,'MISS','','','','','']]);
 const r=M.csvToJournal(csv,journal);assert.deepEqual(r.journal.events.slice(3).map(e=>e.type),['retract','throw','checkpoint']);assert.equal(r.journal.events[4].dart.hit,'MISS');assert.equal(r.journal.events[4].dart.target,null);
});
test('reject bad revisions, other setup, duplicate IDs, changed capture order, demo',()=>{
 const {journal}=M.csvToJournal(make(1));
 assert.throws(()=>M.csvToJournal(make(2)),/Revision 1/);
 assert.throws(()=>M.csvToJournal(make(3),journal),/fortlaufend/);
 assert.throws(()=>M.csvToJournal(make(2,undefined,{session:'other'}),journal),/anderen/);
 assert.throws(()=>M.csvToJournal(make(2),journal),/ohne geänderte/);
 assert.throws(()=>M.csvToJournal(make(1,undefined,{source:'demo'})));
 const bad=make(2,[['d1','v2',1,'S20','T20','','','',''],['d2','v2',2,'T20','T20',0,-103,0,-103]]);
 assert.throws(()=>M.csvToJournal(bad,journal),/Korrektur/);
});

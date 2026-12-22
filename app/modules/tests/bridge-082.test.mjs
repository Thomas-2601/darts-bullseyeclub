import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const playerId='p', opts={playerId};
const example=()=>({...M.bridgeDemo(),source:'measurement'});
const db=()=>({version:1,profile:{id:playerId},matches:[{id:'m'}],active:{kind:'match'},labHistory:[]});
test('full journal gives two immutable revisions and corrected field',()=>{const r=M.mergeCaptureJournal(null,example(),opts);assert.equal(r.cursor,4);assert.equal(r.corrections,1);assert.equal(r.snapshots[0].darts[0].hit,'S20');assert.equal(r.snapshots[1].darts[0].hit,'T20');assert.equal(r.dirty,false);});
test('incremental reconnect equals full replay',()=>{const b=example(),a=M.mergeCaptureJournal(null,{...b,events:b.events.slice(0,2)},opts),r=M.mergeCaptureJournal(a.journal,{...b,events:b.events.slice(2)},opts);assert.deepEqual(r.journal,M.mergeCaptureJournal(null,b,opts).journal);assert.deepEqual(r.snapshots,M.mergeCaptureJournal(null,b,opts).snapshots);});
test('full retransmission idempotent',()=>{const d=db(),b=example(),a=M.previewBridgeImport(d,b,opts),r=M.previewBridgeImport(a.db,b,opts);assert.equal(r.duplicates,4);assert.equal(r.added,0);assert.equal(r.addedSnapshots,0);assert.equal(r.db.labHistory.length,2);assert.equal(d.labHistory.length,0);assert.equal(r.db.active,d.active);assert.equal(r.db.matches,d.matches);});
test('sequence gap rejected, no mutation',()=>{const b=example(),d=db();assert.throws(()=>M.previewBridgeImport(d,{...b,events:[b.events[0],b.events[2]]},opts),/Sequenzlücke/);assert.equal(d.labHistory.length,0);});
test('conflicting retransmission rejected',()=>{const b=example(),r=M.mergeCaptureJournal(null,b,opts);const c=structuredClone(b);c.events[0].dart.hit='T20';assert.throws(()=>M.mergeCaptureJournal(r.journal,c,opts),/Konflikt/);});
test('duplicate event ID with new sequence rejected',()=>{const b=example();b.events[2].eventId=b.events[0].eventId;assert.throws(()=>M.mergeCaptureJournal(null,b,opts));});
test('out-of-order batch rejected',()=>{const b=example();[b.events[2],b.events[3]]=[b.events[3],b.events[2]];assert.throws(()=>M.mergeCaptureJournal(null,b,opts));});
test('different setup and player cannot append',()=>{const b=example(),a=M.mergeCaptureJournal(null,b,opts);assert.throws(()=>M.mergeCaptureJournal(a.journal,{...b,equipmentId:'other'},opts));assert.throws(()=>M.mergeCaptureJournal(a.journal,b,{playerId:'q'}));});
test('no target or position means unknown, not invented',()=>{const b=example();b.events=b.events.slice(0,2);Object.assign(b.events[0].dart,{target:null,position:null,targetPosition:null});const r=M.mergeCaptureJournal(null,b,opts),d=r.snapshots[0].darts[0];assert.equal(d.target,null);assert.equal(d.position,null);assert.equal(d.geometryMatches,null);});
test('bad geometry preserved and marked',()=>{const b=example();b.events=b.events.slice(0,2);b.events[0].dart.hit='D20';const r=M.mergeCaptureJournal(null,b,opts);assert.equal(r.snapshots[0].darts[0].geometryMatches,false);});
test('correct cannot change timestamp, visit or dart slot',()=>{for(const patch of [{visitId:'other'},{dartNo:2},{capturedAt:'2026-01-01T12:00:01Z'}]){const b=example();Object.assign(b.events[2].dart,patch);assert.throws(()=>M.mergeCaptureJournal(null,b,opts));}});
test('reject correction of unknown dart',()=>{const b=example();b.events[2].dart.id='unknown';assert.throws(()=>M.mergeCaptureJournal(null,b,opts));});
test('reject repeated checkpoint unchanged',()=>{const b=example();b.events[2]={...b.events[2],type:'checkpoint'};assert.throws(()=>M.mergeCaptureJournal(null,b,opts),/Kein neuer/);});
test('uncheckpointed darts stored but not counted in lab',()=>{const b=example();b.events=b.events.slice(0,1);const r=M.previewBridgeImport(db(),b,opts);assert.equal(r.dirty,true);assert.equal(r.db.labHistory.length,0);assert.equal(r.db.captureJournals.length,1);});
test('retraction keeps history and permits fresh ID in slot',()=>{const b=example(),a=b.events[0],at=a.at;b.events=[a,{seq:2,eventId:'e2',type:'retract',at,dartId:'d1'},{seq:3,eventId:'e3',type:'throw',at,dart:{...a.dart,id:'d2'}},{seq:4,eventId:'e4',type:'checkpoint',at}];const r=M.mergeCaptureJournal(null,b,opts);assert.equal(r.retractions,1);assert.equal(r.darts[0].id,'d2');b.events[2].dart.id='d1';assert.throws(()=>M.mergeCaptureJournal(null,b,opts));});
test('retract published single dart rejected',()=>{const b=example();b.events=[...b.events.slice(0,2),{seq:3,eventId:'e3',type:'retract',at:b.startedAt,dartId:'d1'}];assert.throws(()=>M.mergeCaptureJournal(null,b,opts));});
test('demo never stored; explicit preview allowed',()=>{assert.throws(()=>M.previewBridgeImport(db(),M.bridgeDemo(),opts));assert.equal(M.mergeCaptureJournal(null,M.bridgeDemo(),{...opts,allowDemo:true}).cursor,4);});
test('malformed dates rejected',()=>{const b=example();b.startedAt='2026-02-31T12:00:00Z';assert.throws(()=>M.mergeCaptureJournal(null,b,opts));});
test('lab conflict prevents journal commit atomically',()=>{const b=example(),d=db(),r=M.mergeCaptureJournal(null,b,opts);d.labHistory=[{...r.snapshots[0],equipmentId:'conflict'}];assert.throws(()=>M.previewBridgeImport(d,b,opts));assert.equal(d.captureJournals,undefined);});
const history=()=>Array.from({length:6},(_,i)=>{const s=M.labDemo(playerId),day='0'+(i+1),startedAt='2026-01-'+day+'T12:00:00.000Z',endedAt='2026-01-'+day+'T12:01:00.000Z';return {...s,source:'measurement',sessionId:'s'+i,startedAt,endedAt,darts:s.darts.map((d,j)=>({...d,hit:i<3?'S20':'T20',date:startedAt}))};});
const filter={playerId,source:'measurement',boardId:'demo-board',calibrationId:'demo-cal',equipmentId:'demo-setup',target:'T20'};
test('trend weighted cohorts with latest revision only',()=>{const h=history();h.push({...h[5],revision:2});const r=M.labTrendSeries(h,filter);assert.equal(r.points.length,6);assert.equal(r.points.at(-1).revision,2);assert.equal(r.comparison.hitDelta,100);assert.equal(r.comparison.errorDeltaMm,0);});
test('trend suppresses insufficient and overlapping cohorts',()=>{const h=history();assert.equal(M.labTrendSeries(h.slice(1),filter).comparison.hitDelta,null);h[2].endedAt=h[4].endedAt;assert.equal(M.labTrendSeries(h,filter).comparison.hitDelta,null);});
test('trend does not mix setups or missing target positions',()=>{const h=history();h[0].equipmentId='other';assert.equal(M.labTrendSeries(h,filter).points.length,5);h[0].equipmentId=filter.equipmentId;h[0].darts=h[0].darts.map(d=>({...d,targetPosition:null}));const r=M.labTrendSeries(h,filter);assert.equal(r.comparison.hitDelta,100);assert.equal(r.comparison.errorDeltaMm,null);});
test('1000-dart journal survives chunked transfer, overlap, corrections and checkpoints',()=>{
 const b=example(),events=[],start=Date.parse(b.startedAt);
 const push=e=>events.push({...e,seq:events.length+1,eventId:'msg-'+(events.length+1),at:new Date(start+events.length*1000).toISOString()});
 for(let i=0;i<1000;i++){
  const capturedAt=new Date(start+events.length*1000).toISOString();
  const dart={id:'w'+i,visitId:'v'+Math.floor(i/3),dartNo:i%3+1,capturedAt,hit:'S20',target:'T20',position:{x:0,y:-110},targetPosition:{x:0,y:-103}};
  push({type:'throw',dart});
  if(i%20===0)push({type:'correct',dart:{...dart,hit:'T20',position:{x:0,y:-103}}});
  if((i+1)%250===0)push({type:'checkpoint'});
 }
 b.events=events;
 const full=M.mergeCaptureJournal(null,b,opts);
 let journal=null,result;
 for(let i=0;i<events.length;i+=200){result=M.mergeCaptureJournal(journal,{...b,events:events.slice(Math.max(0,i-5),i+200)},opts);journal=result.journal;}
 assert.equal(result.cursor,1054);assert.equal(result.corrections,50);assert.equal(result.darts.length,1000);assert.equal(result.snapshots.length,4);assert.deepEqual(result.snapshots,full.snapshots);assert.deepEqual(result.journal,full.journal);
});

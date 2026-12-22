import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeLabSession,LAB_SCHEMA,labHistory} from '../src/performance-lab.mjs';
import {sessionQuality,precisionReport} from '../src/lab-precision.mjs';
import {importLabCsv,labCsvTemplate,LAB_CSV_HEADER} from '../src/lab-csv.mjs';
const date='2026-12-20T12:00:00Z',end='2026-12-20T12:05:00Z';
const make=(id='a',options={})=>{
 const d=Array.from({length:60},(_,i)=>({id:id+'-d'+i,visitId:'v'+Math.floor(i/3),dartNo:i%3+1,capturedAt:date,target:'T20',hit:i%3===0?'S20':'T20',position:{x:0,y:i%3===0?-113:-103},targetPosition:{x:0,y:-103}}));
 return normalizeLabSession({schema:LAB_SCHEMA,source:'measurement',sessionId:id,revision:1,boardId:'b',calibrationId:'c',equipmentId:'e',coordinates:'board-mm-x-right-y-down',startedAt:date,endedAt:end,darts:d,...options},{playerId:'p'});
};
const report=(h,reference=h[0],opts={})=>precisionReport(h,{reference,target:'T20',asOf:end,...opts});
test('precision: exact empirical quantiles, signed bias, complete paired visits',()=>{
 const s=make(),r=report([s]);assert.equal(r.attempts,60);assert.equal(r.hits,40);
 assert.equal(r.spatial.r50,0);assert.equal(r.spatial.r80,10);assert.equal(r.spatial.r90,10);assert.equal(r.spatial.biasY,-10/3);assert.equal(r.spatial.within10,100);
 assert.deepEqual(r.rows.map(x=>x.hitPct),[0,100,100]);assert.equal(r.patterns.two,20);assert.equal(r.advice.dartNo,1);assert.equal(r.topMisses[0].field,'S20');
});
test('precision: complete spatial cohort enforced',()=>{
 const s=make();s.darts[0].position=null;s.darts[0].geometryMatches=null;
 const r=report([s]);assert.equal(r.spatial.comparable,false);assert.equal(r.spatial.r90,null);assert.equal(r.attempts,60);assert.equal(r.spatial.sample,59);
});
test('precision: conflicting geometry not usable but score kept',()=>{
 const s=make();s.darts[0].geometryMatches=false;
 const q=sessionQuality(s);assert.equal(q.geometryConflicts,1);assert.equal(q.usableCoordinates,59);assert.equal(report([s]).spatial.comparable,false);
});
test('precision: changing target point disables spatial aggregate',()=>{
 const s=make();s.darts[0].targetPosition={x:1,y:-103};assert.equal(report([s]).spatial.comparable,false);
});
test('precision: small sample hides position rates and distance but preserves counts',()=>{
 const s=make();s.darts=s.darts.slice(0,9);const r=report([s]);assert.equal(r.completeVisits,3);assert.deepEqual(r.rows.map(x=>x.hitPct),[null,null,null]);assert.equal(r.spatial.r50,null);
});
test('precision: incomplete or mixed target visits do not enter paired cohort',()=>{
 const s=make();s.darts[0].target='D20';s.darts.pop();const r=report([s]);assert.equal(r.completeVisits,18);assert.equal(r.rows[0].hitPct,null);assert.equal(r.attempts,58);
});
test('precision: exclude other source, board, setup, player, future and demo',()=>{
 const s=make(),other=make('b',{equipmentId:'other'}),future=make('f');future.startedAt='2027-01-01T12:00:00Z';future.endedAt='2027-01-01T12:01:00Z';
 const demo={...make('d'),source:'demo'},player={...make('p'),playerId:'other'},cal={...make('q'),calibrationId:'other'},board={...make('z'),boardId:'other'};
 assert.equal(report([s,other,future,demo,player,cal,board]).sessions,1);
});
test('precision: latest revision used, duplicates not counted',()=>{
 const a=make(),b={...a,revision:2,darts:a.darts.slice(0,30)};assert.equal(report([a,b]).attempts,30);
});
test('precision: overlapping sessions blocked',()=>{
 const a=make(),b=make('b');assert.equal(report([a,b]).blocked,true);
});
test('precision: duplicate dart identity blocks even non-overlapping sessions',()=>{
 const a=make(),b={...make('b'),startedAt:'2026-12-20T11:00:00Z',endedAt:'2026-12-20T11:05:00Z',darts:a.darts};assert.equal(report([a,b]).duplicates,60);assert.equal(report([a,b]).blocked,true);
});
test('precision: quality reports unknown targets and no coordinates separately',()=>{
 const s=make();s.darts[0].target=null;s.darts[0].targetPosition=null;s.darts[1].position=null;s.darts[1].geometryMatches=null;
 const q=sessionQuality(s);assert.equal(q.unknownTargets,1);assert.equal(q.missingCoordinates,1);assert.equal(q.measuredAim,58);
});
const row=(changes={})=>{const r=['measurement','csv',1,'b','c','e',date,end,'d1','v1',1,date,'T20','T20',0,-103,0,-103];for(const [i,v] of Object.entries(changes))r[i]=v;return r.join(',');};
const csv=(...rows)=>LAB_CSV_HEADER+'\r\n'+rows.join('\r\n')+'\r\n';
const read=x=>importLabCsv(x,{playerId:'p'});
test('CSV: canonical import, BOM, duplicate idempotent on save',()=>{
 const s=read('\uFEFF'+csv(row()));assert.equal(s.darts[0].geometryMatches,true);assert.equal(s.playerId,'p');assert.equal(labHistory(labHistory([],s).history,s).added,false);
});
test('CSV: quoted commas, doubled quotes, LF and optional coordinates',()=>{
 const s=read(csv(row({3:'"Board, ""oben"""',14:'',15:'',16:'',17:''})).replaceAll('\r\n','\n'));
 assert.equal(s.boardId,'Board, "oben"');assert.equal(s.darts[0].position,null);
});
test('CSV: multiple visits valid in one session',()=>{
 const r=read(csv(row(),row({8:'d2',10:2}),row({8:'d3',9:'v2',10:1})));assert.equal(r.darts.length,3);
});
test('CSV: multiple sessions and incomplete coordinates rejected',()=>{
 assert.throws(()=>read(csv(row(),row({1:'other',8:'d2'}))));assert.throws(()=>read(csv(row({14:''}))));
});
test('CSV: invalid dart, target coordinate and missing sequence rejected',()=>{
 assert.throws(()=>read(csv(row({12:'T25'}))));assert.throws(()=>read(csv(row({17:-150}))));assert.throws(()=>read(csv(row({10:2}))));
});
test('CSV: malformed header, unclosed quote, extra columns rejected',()=>{
 assert.throws(()=>read(labCsvTemplate()));assert.throws(()=>read(csv(row({3:'"unterminated'}))));assert.throws(()=>read(csv(row()+',extra')));assert.throws(()=>read('"'+LAB_CSV_HEADER+'"\n'+row()));
});
test('CSV: no inference or demo import; invalid decimal rejected',()=>{
 assert.throws(()=>read(csv(row({0:'demo'}))));assert.throws(()=>read(csv(row({14:'1e2'}))));assert.throws(()=>read(csv(row({14:'NaN'}))));const s=read(csv(row({13:'',16:'',17:''})));assert.equal(s.darts[0].target,null);
});

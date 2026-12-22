import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
import * as E from '../../engine/src/engine/index.js';
const p='p',start='2026-12-01T10:00:00.000Z',end='2026-12-08T10:00:00.000Z',goals={average:50,checkout:20,trainingDarts:3};
const cycle=()=>M.createDevelopmentCycle({cycleId:'c',playerId:p,startedAt:start,days:7,goals});
function train(id,startedAt,endedAt,playerId=p){let s=M.createSession('segment',{id,playerId,seed:1,startedAt,options:{target:'D20',limit:3}});for(let i=0;i<3;i++)s=M.recordDart(s,'D20');return M.completeSession(s,endedAt);}
function leg(id,date,mode=501,startRule='straight'){
 const m=E.createMatch({mode,start:startRule,end:'double',players:[{name:'T'}],seed:1});
 if(startRule==='double')E.throwDart(m,E.dart(20,2));
 for(let j=0;j<3;j++)E.throwDart(m,E.dart(0,0));
 for(let i=0;i<20&&!m.finished;i++){const rem=E.currentPlayer(m).remaining,route=E.bestRoute(rem,'double',3-m.visitDarts);const d=route?route[0]:E.dart(20,3);E.throwDart(m,d,d);}
 assert.ok(m.finished);return M.adaptEngineMatch(E.toRecord(m),{matchId:id,date,playerIds:[p]}).legs;
}
test('cycle immutable duration and validated targets',()=>{const c=cycle();assert.equal(c.endsAt,end);assert.throws(()=>M.createDevelopmentCycle({cycleId:'x',playerId:p,startedAt:start,days:3,goals}));assert.throws(()=>M.developmentCycleReport({...c,endsAt:start},{},{playerId:p,asOf:end}));});
test('cycle rejects overlap and duplicate ID; permits adjacent cycle',()=>{const c=cycle(),a=M.appendDevelopmentCycle([],c);assert.throws(()=>M.appendDevelopmentCycle(a,{...c,id:'b'}));assert.throws(()=>M.appendDevelopmentCycle(a,c));const next=M.createDevelopmentCycle({cycleId:'b',playerId:p,startedAt:end,days:7,goals});assert.equal(M.appendDevelopmentCycle(a,next).length,2);});
test('cycle training exact boundary, exclude partial-overlap and other people',()=>{const c=cycle(),training=[train('a',start,'2026-12-01T11:00:00Z'),train('b','2026-11-30T09:00:00Z','2026-12-01T11:00:00Z'),train('c','2026-12-07T10:00:00Z',end),train('d',start,'2026-12-01T11:00:00Z','other')];const r=M.developmentCycleReport(c,{training},{playerId:p,asOf:end});assert.equal(r.current.trainingDarts,3);assert.equal(r.goals.find(g=>g.key==='trainingDarts').state,'achieved');assert.equal(r.achieved,1);});
test('ongoing cycle does not grant achieved reward early; equal elapsed baseline',()=>{const c=cycle(),asOf='2026-12-02T10:00:00Z',training=[train('a',start,'2026-12-01T11:00:00Z'),train('b','2026-11-30T11:00:00Z','2026-11-30T12:00:00Z'),train('old','2026-11-29T11:00:00Z','2026-11-29T12:00:00Z')];const r=M.developmentCycleReport(c,{training},{playerId:p,asOf});assert.equal(r.baseline.trainingDarts,3);assert.equal(r.elapsedDays,1);assert.equal(r.goals.find(g=>g.key==='trainingDarts').state,'on-target');assert.equal(r.achieved,0);});
test('cycle actual scoring isolates mode, in-rule and timestamp; enough sample',()=>{const legs=Array.from({length:9},(_,i)=>leg('m'+i,'2026-12-02T10:00:00Z')).flat();legs.push(...leg('m301','2026-12-02T10:00:00Z',301),...leg('d','2026-12-02T10:00:00Z',501,'double'),...leg('past','2026-11-30T10:00:00Z'),...leg('end',end));const r=M.developmentCycleReport(cycle(),{legs},{playerId:p,asOf:end});assert.equal(r.current.legs,9);assert.ok(r.current.darts>=90);assert.equal(r.goals.find(g=>g.key==='average').sufficient,true);});
test('cycle insufficient known data not counted as failed score',()=>{const r=M.developmentCycleReport(cycle(),{}, {playerId:p,asOf:end});assert.equal(r.goals.find(g=>g.key==='average').state,'insufficient');assert.equal(r.goals.find(g=>g.key==='trainingDarts').state,'missed');assert.throws(()=>M.developmentCycleReport(cycle(),{},{playerId:'q',asOf:end}));});
const season=()=>M.createSeason({careerId:'ca',playerId:p,playerName:'T',legsToWin:1,seed:41,ladderVersion:2});
const mission=s=>M.createSeasonMission(s,{createdAt:start,targetRank:4,targetWins:3,average:40,checkout:20});
function playHuman(c,at){
 const f=M.nextHumanFixture(c);if(!f)throw Error('fixture absent');
 const m=M.createFixtureMatch(c,f.id,E);
 for(let i=0;i<300&&!m.finished;i++){
  const p=E.currentPlayer(m);if(p.bot)E.playBotVisit(m);
  else {const r=E.bestRoute(p.remaining,'double',3-m.visitDarts),d=r?r[0]:E.dart(20,3);E.throwDart(m,d,d);}
 }
 assert.ok(m.finished);return M.commitFixtureResult(c,f.id,E.toRecord(m),at);
}
test('season goal locked before results, provisional rank and no automatic achievement',()=>{const s=season(),m=mission(s);const r=M.seasonMissionReport(s,m,{playerId:p,asOf:start});assert.equal(r.goals[0].state,'provisional');assert.equal(r.goals[0].value,null);assert.equal(r.achieved,0);assert.equal(r.total,7);assert.throws(()=>M.createSeasonMission(s,{createdAt:start,targetRank:9}));});
test('season goal cannot be retrospectively created and future results omitted',()=>{const s=season(),m=mission(s),later=playHuman(s,'2026-12-03T10:00:00Z');assert.throws(()=>mission(later));const r=M.seasonMissionReport(later,m,{playerId:p,asOf:'2026-12-02T10:00:00Z'});assert.equal(r.played,0);const r2=M.seasonMissionReport(later,m,{playerId:p,asOf:end});assert.equal(r2.played,1);assert.equal(r2.complete,false);assert.equal(r2.achieved,0);});
test('completed season missions assessed only at finish',()=>{let s=season();const m=mission(s),at='2026-12-03T10:00:00Z';while(M.currentRound(s)!=null){s=playHuman(s,at);s=M.simulateRoundBots(s,E,{endedAt:at}).competition;}const r=M.seasonMissionReport(s,m,{playerId:p,asOf:end});assert.equal(r.complete,true);assert.equal(r.played,7);assert.equal(r.goals[0].value,M.seasonSummary(s).rank);assert.ok(r.goals.every(g=>['achieved','missed','insufficient'].includes(g.state)));});
test('mission identity and tampering reject',()=>{const s=season(),m=mission(s);assert.throws(()=>M.seasonMissionReport(s,{...m,targetWins:100},{playerId:p,asOf:end}));assert.throws(()=>M.seasonMissionReport(s,m,{playerId:'q',asOf:end}));});
const setup=()=>M.createEquipment({id:'eq',playerId:p,name:'23 g',weightGrams:23,createdAt:start});
test('equipment validation, unique ID, archive without mutation',()=>{const e=setup(),old=M.addEquipment([],e);assert.throws(()=>M.addEquipment(old,e));const a=M.archiveEquipment(old,e.id,{playerId:p,at:end});assert.equal(old[0].archivedAt,null);assert.equal(a[0].archivedAt,end);assert.throws(()=>M.archiveEquipment(old,e.id,{playerId:'q',at:end}));assert.throws(()=>M.createEquipment({...e,weightGrams:0}));});
const lab=(i,source='measurement')=>{const s=M.labDemo(p),d='0'+i;return {...s,sessionId:'s'+i,source,equipmentId:'eq',startedAt:'2026-12-'+d+'T10:00:00.000Z',endedAt:'2026-12-'+d+'T10:01:00.000Z'};};
test('equipment usage distinct setup, external IDs and no demo',()=>{const e=setup(),r=M.equipmentUsage([e],[lab(1),{...lab(2),equipmentId:'old'},lab(3,'demo')],{playerId:p});assert.equal(r.setups[0].sessions,1);assert.equal(r.setups[0].darts,36);assert.deepEqual(r.unregistered,['old']);});
const coachOpts={playerId:p,source:'measurement',boardId:'demo-board',calibrationId:'demo-cal',equipmentId:'eq',asOf:end};
test('lab coach uses multiple eligible sessions and targets',()=>{const r=M.labCoach([lab(1),lab(2)],coachOpts);assert.equal(r.recommendations[0].target,'T20');assert.equal(r.recommendations[0].attempts,72);assert.equal(r.recommendations[0].options.limit,30);assert.equal(r.recommendations[0].focus,'ring');});
test('lab coach does not combine mismatching setup, old revision or demo',()=>{const a=lab(1),b=lab(2);const r=M.labCoach([a,{...a,revision:2},b,{...lab(3),equipmentId:'old'},lab(4,'demo')],coachOpts);assert.equal(r.recommendations[0].attempts,72);assert.equal(M.labCoach([a],coachOpts).recommendations.length,0);});
test('lab coach rejects overlap and ignores future sessions',()=>{const a=lab(1),b=lab(2);assert.equal(M.labCoach([{...a,endedAt:b.endedAt},b],coachOpts).recommendations.length,0);assert.equal(M.labCoach([a,lab(9)],coachOpts).recommendations.length,0);});
test('selective restore independent cycles and archived setup without overwriting existing state',()=>{
 const db={version:1,profile:{id:p,name:'T'},active:{kind:'match'},matches:[{id:'m'}]},archived=M.archiveEquipment([setup()],'eq',{playerId:p,at:end})[0],source={next:{...db,developmentCycles:[cycle()],equipmentSetups:[archived],seasonMissions:[{seasonId:'s'}]}};
 const r=M.previewSelectiveBackup(db,source);assert.equal(r.summary.developmentCycles.added,1);assert.equal(r.summary.equipmentSetups.added,1);assert.equal(r.db.equipmentSetups[0].archivedAt,end);assert.equal(r.db.active,db.active);assert.equal(r.db.matches,db.matches);assert.equal(r.skipped.seasonMissions,1);assert.equal(M.previewSelectiveBackup(r.db,source).summary.equipmentSetups.duplicates,1);
});
test('selective restore rejects altered end date and overlapping cycles atomically',()=>{
 const db={version:1,profile:{id:p,name:'T'},developmentCycles:[cycle()]},a={...cycle(),id:'other'};
 assert.throws(()=>M.previewSelectiveBackup(db,{next:{...db,developmentCycles:[a]}}));assert.throws(()=>M.previewSelectiveBackup(db,{next:{...db,developmentCycles:[{...a,endsAt:start}]}}));assert.equal(db.developmentCycles.length,1);
});

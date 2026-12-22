import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as A from '../web/active-conflict.mjs';
import * as B from '../web/verified-backup.mjs';
import * as M from '../modules/src/index.mjs';
const date=n=>'2026-01-'+String(n).padStart(2,'0')+'T12:00:00Z';
function fixture(){
 let a=S.newMatch({mode:101,seed:42,players:[{name:'Thomas'}]},['local-player']);
 for(const hit of ['T20','S1','D20'])a=S.matchAction(a,{type:'dart',hit});
 const db=S.finishMatch({...S.fresh(),active:a},date(1)),p=M.createFollowup(S.getAdaptedMatches(db),{matchId:a.id,playerId:db.profile.id,createdAt:date(2)});
 return {...db,matchFollowups:[p]};
}
function active(db,n,phase){
 const p=db.matchFollowups[0];let s=M.createSession(p.mode,{id:'t'+n,playerId:db.profile.id,startedAt:date(n),options:p.options,seed:1});
 for(let i=0;i<30;i++)s=M.recordDart(s,'S20');
 return {...db,active:{kind:'training',session:s,followupLink:{matchId:p.matchId,phase}}};
}
test('completed training and link commit together, save again cannot duplicate',()=>{
 const db=active(fixture(),2,'baseline'),raw=JSON.stringify(db),n=A.finishActive(db,date(2));
 assert.equal(JSON.stringify(db),raw);assert.equal(n.active,null);assert.deepEqual(n.matchFollowups[0].links,['t2']);assert.equal(n.trainingSessionsV1.length,1);
 assert.throws(()=>A.finishActive(n,date(2)),/Keine/);
 const second=active(n,2,'practice1');assert.throws(()=>A.finishActive(second,date(2)));
});
test('wrong phase and double link reject without mutation',()=>{
 const db=active(fixture(),2,'retest'),raw=JSON.stringify(db);assert.throws(()=>A.finishActive(db,date(2)),/phase/i);assert.equal(JSON.stringify(db),raw);
 assert.throws(()=>A.finishActive({...db,active:{...db.active,programLink:{}}},date(2)),/mehrfach/);
});
test('verified backup adds plan and sessions; restores verified extension and ignores older prefix',()=>{
 const db=A.finishActive(active(fixture(),2,'baseline'),date(2)),n=A.finishActive(active(db,3,'practice1'),date(3));
 const p=B.previewVerifiedBackup(S.fresh(),{next:db});assert.equal(p.summary.matchFollowups.added,1);assert.deepEqual(p.db.matchFollowups,db.matchFollowups);
 const q=B.previewVerifiedBackup(p.db,{next:n});assert.equal(q.summary.matchFollowups.added,1);assert.deepEqual(q.db.matchFollowups,n.matchFollowups);assert.equal(q.db.trainingSessionsV1.length,2);
 const r=B.previewVerifiedBackup(q.db,{next:db});assert.equal(r.summary.matchFollowups.duplicates,1);assert.deepEqual(r.db.matchFollowups,n.matchFollowups);
});
test('backup missing match skips plan but retains completed training; tamper rejects atomically',()=>{
 const db=A.finishActive(active(fixture(),2,'baseline'),date(2));
 const p=B.previewVerifiedBackup(S.fresh(),{next:{...db,matches:[]}});assert.equal(p.summary.matchFollowups.skipped,1);assert.equal(p.db.trainingSessionsV1.length,1);
 const bad=structuredClone(db);bad.matchFollowups[0].links=['missing'];assert.throws(()=>B.previewVerifiedBackup(S.fresh(),{next:bad}),/passt nicht/);
 const bad2=structuredClone(db);bad2.matchFollowups[0].createdAt=new Date(date(1)).toISOString();assert.throws(()=>B.previewVerifiedBackup(db,{next:bad2}),/Konflikt/);
});
test('staged discard does not link a completed exercise',()=>{
 const db=active(fixture(),2,'baseline'),n=A.stageReplacement(db,db.active,'discard',date(2));assert.equal(n.active,null);assert.equal(n.trainingSessionsV1.length,0);assert.deepEqual(n.matchFollowups[0].links,[]);
});

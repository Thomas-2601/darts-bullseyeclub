import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyAimError,checkoutErrorReport,recoveryBranch,createRecoveryVisit,recoveryVisitState,recoveryThrow,recoveryUndo,recoveryQuestions,checkRecoveryAnswer} from '../src/checkout-recovery.mjs';
import {field,canFinish,outAllowed,FIELDS} from '../src/darts.mjs';
const profile={rows:[{target:'T20',attempts:60,sessions:2,hits:{T20:20,S20:25,S1:10,MISS:5}},{target:'D16',attempts:30,sessions:2,hits:{D16:20,S16:10}}]};
test('field direction & ring are disjoint including bull and wrap',()=>{
 for(const [a,h,c] of [['T20','T20','exact'],['T20','S20','wrongRing'],['T20','S1','clockwise'],['T20','T5','counterclockwise'],['S5','S20','clockwise'],['D16','MISS','miss'],['DB','SB','wrongRing'],['DB','S20','other'],['T20','S19','other']])assert.equal(classifyAimError(a,h),c);
 assert.throws(()=>classifyAimError('MISS','S20'));
});
test('report sums, evidence and recommended target, no unknown data invented',()=>{
 const r=checkoutErrorReport(profile);assert.equal(r.rows[0].target,'T20');assert.equal(r.rows[0].dominant,'wrongRing');assert.equal(r.recommendation.options.target,'T20');
 for(const x of r.rows)assert.equal(Object.values(x.counts).reduce((a,b)=>a+b),x.attempts);
 assert.equal(checkoutErrorReport({rows:[]}).recommendation,null);assert.equal(checkoutErrorReport({...profile,blocked:true}).rows.length,0);
});
test('small sample not eligible and malformed counts fail',()=>{
 assert.equal(checkoutErrorReport({rows:[{target:'D20',attempts:29,sessions:2,hits:{MISS:29}}]}).recommendation,null);
 assert.throws(()=>checkoutErrorReport({rows:[{target:'D20',attempts:2,sessions:1,hits:{MISS:1}}]}));
 assert.throws(()=>checkoutErrorReport({rows:[profile.rows[0],profile.rows[0]]}));
});
test('80 with single instead of triple leaves 60 and two darts',()=>{
 assert.deepEqual(recoveryBranch(80,3,'double','S20'),{status:'possible',remaining:60,remainingDarts:2});
 assert.equal(recoveryBranch(170,3,'double','S20').status,'no-finish');
});
test('bust rolls back whole sandbox visit; undo reconstructs state',()=>{
 let v=createRecoveryVisit(80);v=recoveryThrow(v,'S20');v=recoveryThrow(v,'T20');
 let s=recoveryVisitState(v);assert.equal(s.status,'bust');assert.equal(s.rest,80);assert.equal(s.dartsLeft,0);
 assert.throws(()=>recoveryThrow(v,'D20'));v=recoveryUndo(v);s=recoveryVisitState(v);assert.equal(s.rest,60);assert.equal(s.dartsLeft,2);
 v=recoveryThrow(v,'S20');v=recoveryThrow(v,'D20');assert.equal(recoveryVisitState(v).status,'finish');
});
test('no finish during visit still allows setup; finishing rule differs',()=>{
 let v=createRecoveryVisit(170);v=recoveryThrow(v,'S20');assert.equal(recoveryVisitState(v).finishPossible,false);
 v=recoveryThrow(v,'T20');v=recoveryThrow(v,'T20');assert.equal(recoveryVisitState(v).rest,30);assert.equal(recoveryVisitState(v).status,'end');
 assert.equal(recoveryBranch(60,1,'master','T20').status,'finish');assert.equal(recoveryBranch(60,1,'double','T20').status,'bust');assert.equal(recoveryBranch(1,1,'straight','S1').status,'finish');
});
test('branches agree with rule arithmetic for all rests, actual fields and darts',()=>{
 for(const rule of ['double','straight','master'])for(let r=1;r<=180;r++)for(let n=1;n<=3;n++)for(const f of FIELDS){
 const b=recoveryBranch(r,n,rule,f),left=r-field(f).points;
 const bust=left<0||(left===0&&!outAllowed(f,rule))||(left===1&&rule!=='straight');
 assert.equal(b.status,bust?'bust':left===0?'finish':n>1&&canFinish(left,n-1,rule)?'possible':'no-finish');
 }
});
test('quiz is seeded, unique, and selected real target mistakes max half',()=>{
 const q=recoveryQuestions(profile,42);assert.deepEqual(q,recoveryQuestions(profile,42));assert.equal(q.length,10);assert.equal(new Set(q.map(x=>x.id)).size,10);assert.ok(q.filter(x=>x.personal).length>0&&q.filter(x=>x.personal).length<=5);
 assert.ok(recoveryQuestions({rows:[]},42).every(x=>!x.personal));
});
test('all fixed scenarios have finishable intended first dart',()=>{
 for(const q of recoveryQuestions({rows:[]},3,24)){const b=recoveryBranch(q.rest,q.darts,q.rule,q.aim);assert.ok(['possible','finish'].includes(b.status),JSON.stringify(q));}
});
test('quiz permits legal alternate paths, not wrong totals or wrong doubles',()=>{
 const q={rest:80,darts:3,rule:'double',hit:'S20'};
 for(const a of ['S20 D20','T12 D12','T16 D6'])assert.equal(checkRecoveryAnswer(q,a).correct,true);
 for(const a of ['T20','S20 S20 S20','T20 D20','KEIN FINISH','MISS D20','garbage'])assert.equal(checkRecoveryAnswer(q,a).correct,false);
 assert.equal(checkRecoveryAnswer({rest:2,darts:1,rule:'double',hit:'S1'},'BUST').correct,true);
 assert.equal(checkRecoveryAnswer({rest:40,darts:1,rule:'double',hit:'D20'},'FINISH').correct,true);
 assert.equal(checkRecoveryAnswer({rest:170,darts:3,rule:'double',hit:'S20'},'KEIN FINISH').correct,true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const opts={playerId:'p',asOf:'2026-12-21T12:00:00Z'};
const at=d=>d.includes('T')?d:d.length===2?'2026-12-'+d+'T10:00:00Z':d+'T10:00:00Z';
function session(id,day,mode,options,hits,playerId='p'){
 let s=M.createSession(mode,{id,playerId,startedAt:at(day),options});
 for(const h of hits)s=M.recordDart(s,h);
 return M.completeSession(s,at(day));
}
const score=(id,day,n=30,good=true,playerId='p')=>session(id,day,'ton-hunt',{rounds:10,threshold:n},Array(30).fill(good?'T20':'MISS'),playerId);
const dbl=(id,day,n,target='D20')=>session(id,day,'segment',{target,limit:30},[...Array(n).fill(target),...Array(30-n).fill('MISS')]);
function co(id,day,rest,path){return session(id,day,'checkout-random',{min:rest,max:rest,darts:3,attempts:10},Array.from({length:10},()=>path).flat())}
const run=(xs,extra={})=>M.trainingLadders(xs,{...opts,...extra});
const track=(xs,id='scoring',extra={})=>run(xs,extra).tracks.find(t=>t.id===id);
test('initial tiers and deterministic recommendation, no fictional tests',()=>{const r=run([]);assert.equal(r.next,'scoring');assert.equal(r.tracks.length,4);assert.ok(r.tracks.every(t=>t.level===1&&t.totalTests===0&&t.available));});
test('three separate scoring passes promote exactly one level and reset streak',()=>{const r=track(['17','18','19'].map(d=>score(d,d)));assert.equal(r.level,2);assert.equal(r.stage.options.threshold,45);assert.equal(r.passStreak,0);assert.deepEqual(r.transitions,[{day:'2026-12-19',from:1,to:2,reason:'promotion'}]);});
test('same-day duplicates do not inflate progression or use upcoming tier',()=>{const r=track([score('a','17'),score('b','17'),score('c','18'),score('d','19'),score('e','19',45)]);assert.equal(r.level,2);assert.equal(r.totalTests,3);assert.equal(r.passStreak,0);});
test('wrong difficulty and other player ignored, old tier no longer scores',()=>{const r=track([score('a','17',45),score('b','17',30,true,'q'),score('c','17'),score('d','18'),score('e','19'),score('f','20')]);assert.equal(r.level,2);assert.equal(r.totalTests,3);});
test('three low results step back after promotion, not below first tier',()=>{const a=['11','12','13'].map(d=>score(d,d));const b=['14','15','16'].map(d=>score(d,d,45,false));const r=track([...a,...b,...['17','18','19'].map(d=>score(d,d,30,false))]);assert.equal(r.level,1);assert.equal(r.transitions.length,2);assert.equal(r.lowStreak,3);});
test('middle result breaks pass and low series',()=>{const mid=session('b','18','ton-hunt',{rounds:10,threshold:30},[...Array(15).fill('T20'),...Array(15).fill('MISS')]);assert.equal(track([score('a','17'),mid,score('c','19')]).passStreak,1);});
test('D20 and D16 tracked separately, threshold changes without changing drill',()=>{const xs=['17','18','19'].map(d=>dbl(d,d,3));const r=run(xs);assert.equal(r.tracks.find(t=>t.id==='D20').level,2);assert.equal(r.tracks.find(t=>t.id==='D20').stage.pass,20);assert.equal(r.tracks.find(t=>t.id==='D16').level,1);});
test('fixed checkout rest only, actual attempts counted even with early finishes',()=>{const xs=['17','18','19'].map(d=>co(d,d,40,['D20']));const r=track(xs,'checkout');assert.equal(r.level,2);assert.equal(r.stage.options.min,60);assert.equal(r.stage.options.max,60);assert.equal(r.observations[0].attempts,10);});
test('pause before another observation resets streak, not skill level',()=>{const r=track([score('a','2026-10-01'),score('b','2026-10-02'),score('c','20')]);assert.equal(r.passStreak,1);assert.equal(r.level,1);const old=track([score('a','2026-10-01')]);assert.equal(old.expired,true);assert.equal(old.passStreak,0);});
test('today locks only accepted track; future and incomplete excluded',()=>{const r=run([score('a','21'),score('b','22'),M.createSession('ton-hunt',{id:'draft',playerId:'p',startedAt:opts.asOf,options:{rounds:10,threshold:30}})]);assert.equal(r.tracks[0].available,false);assert.equal(r.tracks[0].nextDay,'2026-12-22');assert.equal(r.tracks[0].totalTests,1);assert.equal(r.next,'D20');});
test('12-week windows are consecutive; transitions derived from older history retained',()=>{const xs=['2026-09-01','2026-09-02','2026-09-03'].map(d=>score(d,d));const r=track(xs);assert.equal(r.milestones.length,3);assert.equal(r.milestones[0].startLevel,2);assert.equal(r.milestones[2].to,'2026-12-21');assert.equal(r.milestones.reduce((s,x)=>s+x.tests,0),0);assert.equal(r.level,2);});
test('highest tier confirmed only after further three passes, never exceeds six',()=>{const xs=[];let day='2026-11-01';for(const n of [30,45,60,80,100,120])for(let i=0;i<3;i++){xs.push(score(day,day,n));day=M.shiftDay(day,1)}const r=track(xs,'scoring',{asOf:'2026-11-20T12:00:00Z'});assert.equal(r.level,6);assert.equal(r.transitions.length,5);assert.equal(r.mastered,true);});
test('program ladder preview rotates tracks, preserves diagnostics, past and active blocks',()=>{
 const p=M.createProgram({},{programId:'prog',playerId:'p',asOf:'2026-12-01T10:00:00Z',weeks:4});
 const active=p.sessions.find(x=>x.phase==='development'&&x.day>'2026-12-10');
 const t=M.previewProgramReplan(p,{training:[]},{playerId:'p',asOf:'2026-12-10T12:00:00Z',goal:'ladder',activeBlockId:active.blocks[0].id});
 assert.equal(t.program.goal,'ladder');assert.ok(t.changedDays.length>0);assert.equal(t.program.revision,1);assert.deepEqual(t.program.sessions[0],p.sessions[0]);assert.deepEqual(t.program.sessions.at(-1),p.sessions.at(-1));assert.deepEqual(t.program.sessions.find(x=>x.day===active.day),active);assert.ok(t.changedDays.every(d=>d>'2026-12-10'));assert.equal(t.program.sessions.find(x=>x.day===t.changedDays[0]).blocks.length,2);
 const again=M.previewProgramReplan(t.program,{training:[]},{playerId:'p',asOf:'2026-12-10T12:00:00Z',goal:'ladder',activeBlockId:active.blocks[0].id});assert.equal(again.changedDays.length,0);
});
test('program preview uses measured level and does not change linked development days',()=>{
 const p=M.createProgram({},{programId:'prog',playerId:'p',asOf:'2026-12-01T10:00:00Z',weeks:4});
 const old=p.sessions.find(x=>x.phase==='development'&&x.day>'2026-12-10'),linked={...p,links:{[old.blocks[0].id]:'orphan'}};
 const rows=['02','03','04'].map(d=>score(d,d));
 const t=M.previewProgramReplan(linked,{training:rows},{playerId:'p',asOf:'2026-12-10T12:00:00Z',goal:'ladder'});
 assert.deepEqual(t.program.sessions.find(x=>x.day===old.day),old);
 const planned=t.program.sessions.filter(x=>t.changedDays.includes(x.day)).flatMap(x=>x.blocks).filter(b=>b.mode==='ton-hunt');assert.ok(planned.length);assert.ok(planned.every(b=>b.config.threshold===45));assert.equal(t.program.replanHistory[0].evidence[0].level,2);
});

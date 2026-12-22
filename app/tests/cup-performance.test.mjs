import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as C from '../web/double-cup.mjs';
import * as P from '../web/cup-performance.mjs';
const date='2026-12-20T11:00:00Z';
const make=(id='cup')=>C.createCup({id,name:'Club',players:['A','B','C','D'].map(name=>({id:name,name})),seed:12,legs:1,createdAt:date});
function play(db,c){const row=C.cupView(c).rows.find(r=>r.ready),f=C.cupFixture(c,row.id);let a=S.newMatch({...f.options,seed:12},f.playerIds,{doubleCupId:c.id,matchId:row.id});for(const hit of ['T20','T20','T20','MISS','MISS','MISS','T20','T20','T20','MISS','MISS','MISS','T20','T19','D12'])a=S.matchAction(a,{type:'dart',hit,aim:hit==='D12'?'D12':null});return S.finishMatch({...db,active:a},date);}
test('cup report uses actual dart counts and explicit checkout targets; no unrelated games',()=>{let c=make(),db=play({...S.fresh(),doubleCups:[c]},c);c=db.doubleCups[0];const r=P.tournamentReport(c,db.matches);assert.equal(r.matchesPlayed,1);assert.equal(r.rows[0].average,167);assert.equal(r.rows[0].checkout,100);assert.equal(r.rows[0].checkoutAttempts,1);assert.equal(r.rows[0].n180,2);assert.equal(r.rows[0].highFinish,141);assert.equal(r.rows.filter(x=>x.matches===0).length,2);assert.deepEqual(r.results[0].score,[1,0]);});
test('new cup has empty report, actual ready encounters and unknown average',()=>{const r=P.tournamentReport(make(),[]);assert.equal(r.ready.length,2);assert.equal(r.matchesPlayed,0);assert.ok(r.rows.every(x=>x.average===null&&x.checkout===null));});
test('report rejects orphan records rather than silently claiming statistics',()=>{let c=make(),db=play({...S.fresh(),doubleCups:[c]},c);assert.throws(()=>P.tournamentReport(db.doubleCups[0],[]),/fehlt/);});
test('history and final placement after all real fixtures',()=>{let c=make(),db={...S.fresh(),doubleCups:[c]};for(let i=0;i<8&&!C.cupView(c).finished;i++){db=play(db,c);c=db.doubleCups[0];}const r=P.tournamentReport(c,db.matches),h=P.tournamentHistory([c,make('future')]);assert.ok(r.finished);assert.equal(r.rows[0].rank,1);assert.equal(h.complete.length,1);assert.equal(h.active.length,1);assert.equal(h.complete[0].champion,r.champion);});

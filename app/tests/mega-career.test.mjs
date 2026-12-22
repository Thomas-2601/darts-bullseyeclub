import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
const date='2026-12-20T12:00:00Z',opts={playerId:'p',asOf:date};
function create(division=1,ladderVersion=2){return M.createSeason({careerId:'c',playerId:'p',playerName:'Thomas',division,ladderVersion,seed:123,legsToWin:1});}
function perfectHuman(c,f){
 const m=E.createMatch({...M.fixtureOptions(c,f.id),keepHistory:false});
 let n=0;
 while(!m.finished&&n++<1000){
  const p=E.currentPlayer(m);
  if(p.bot!=null)E.playBotVisit(m);
  else {const route=E.bestRoute(p.remaining,'double',3-m.visitDarts);E.throwDart(m,route?.[0]??E.dart(20,3));}
 }
 assert.ok(m.finished);
 return M.commitFixtureResult(c,f.id,E.toRecord(m),date);
}
function full(c){let n=0;while(M.currentRound(c)!=null&&n++<20){const f=M.nextHumanFixture(c);if(f)c=perfectHuman(c,f);const r=M.simulateRoundBots(c,E,{endedAt:date});assert.equal(r.unfinished.length,0);c=r.competition;}assert.equal(M.currentRound(c),null);return c;}
test('nine new divisions and 1–10 bot range, legacy five remain',()=>{assert.equal(M.CAREER_DIVISIONS.length,9);assert.equal(M.DIVISIONS.length,5);for(let n=1;n<=9;n++){const c=create(n);assert.equal(c.ladderVersion,2);assert.equal(c.fixtures.length,28);assert.ok(c.players.slice(1).every(p=>p.bot>=n&&p.bot<=n+1));}assert.equal(create(5,1).ladderVersion,undefined);assert.throws(()=>create(6,1));assert.throws(()=>create(10));});
test('calendar deterministic with weekly schedule, no invented result',()=>{const c=create(),p=M.careerCalendar(c,{firstDay:'2026-12-20'});assert.equal(p.length,7);assert.equal(p[1].plannedDay,'2026-12-27');assert.equal(p[6].plannedDay,'2027-01-31');assert.ok(p.every(x=>!x.complete&&x.fixtures.every(f=>f.result===null)));});
test('major qualification refuses unfinished season',()=>{const c=create(9);assert.ok(M.majorEligibility(c).every(x=>!x.qualified));assert.throws(()=>M.createCareerMajor(c,'championship'));});
let finished;
test('real engine plays all 28 matches at top division and career data accurate',()=>{finished=full(create(9));const s=M.seasonSummary(finished);assert.equal(s.complete,true);assert.ok(s.rank<=2);assert.equal(s.nextDivision,9);const stats=M.careerHistory([finished],opts);assert.equal(stats.seasons[0].played,7);assert.equal(stats.rivals.length,7);assert.equal(stats.statistics.legs,7);assert.equal(stats.titles.length,1);});
test('eligible major uses actual cup engine, advances through bracket and title history',()=>{const c=finished??full(create(9));assert.ok(M.majorEligibility(c).every(x=>x.qualified));let cup=M.createCareerMajor(c,'championship',{legsToWin:1});assert.equal(cup.majorId,'championship');cup=full(cup);assert.equal(cup.champion,'p');assert.equal(cup.fixtures.length,7);const h=M.careerHistory([c,cup],opts);assert.equal(h.titles.length,2);assert.equal(h.statistics.legs,10);assert.ok(h.rivals.some(r=>r.played>1));});
test('new ladder persists across season; legacy not silently migrated',()=>{const c=finished??full(create(9)),n=M.nextSeason(c);assert.equal(n.ladderVersion,2);assert.equal(n.seasonNo,2);assert.equal(n.division,9);assert.equal(n.players[1].id,c.players[1].id);const legacy=full(create(5,1)),v=M.nextSeason(legacy);assert.equal(v.ladderVersion,undefined);assert.equal(v.division,5);});
test('career history excludes future title and results, duplicate competitions rejected',()=>{const c=finished??full(create(9)),h=M.careerHistory([c],{...opts,asOf:'2026-12-19T12:00:00Z'});assert.equal(h.titles.length,0);assert.equal(h.seasons[0].played,0);assert.equal(h.statistics,null);assert.throws(()=>M.careerHistory([c,c],opts));});

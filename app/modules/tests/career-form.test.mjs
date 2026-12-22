import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../engine/src/engine/index.js';
import * as M from '../src/index.mjs';
const date='2026-12-01T10:00:00.000Z',opts={playerId:'p',asOf:'2026-12-20T10:00:00.000Z'};
const season=(legsToWin=1)=>M.createSeason({careerId:'c',playerId:'p',playerName:'Thomas',legsToWin,seed:42,doubleRound:true,ladderVersion:2});
function round(s,day){
 const f=M.nextHumanFixture(s),m=M.createFixtureMatch(s,f.id,E),endedAt=new Date(Date.parse(date)+day*86400000).toISOString();
 for(let i=0;i<500&&!m.finished;i++){
  const p=E.currentPlayer(m);
  if(p.bot)E.playBotVisit(m);
  else{const r=E.bestRoute(p.remaining,'double',3-m.visitDarts),hit=r?r[0]:E.dart(20,3);E.throwDart(m,hit,hit);}
 }
 assert.ok(m.finished);
 return M.simulateRoundBots(M.commitFixtureResult(s,f.id,E.toRecord(m),endedAt),E,{endedAt}).competition;
}
test('empty career form shows next opponent and unknown average',()=>{const r=M.careerForm(season(),opts);assert.equal(r.total.matches,0);assert.equal(r.total.average,null);assert.equal(r.next.versus.matches,0);assert.equal(r.averageDelta,null);});
test('own career form excludes simulated bot-only fixtures and future match results',()=>{let s=round(round(season(),1),2);const r=M.careerForm(s,opts);assert.equal(r.total.matches,2);assert.equal(r.total.wins,2);assert.equal(r.streak.count,2);assert.equal(r.form.length,2);assert.equal(r.total.average,167);const early=M.careerForm(s,{...opts,asOf:'2026-12-02T10:00:00Z'});assert.equal(early.total.matches,1);assert.equal(early.averageDelta,null);});
test('ten actual matches produce equal five-match windows and measured delta',()=>{let s=season();for(let i=1;i<=10;i++)s=round(s,i);const r=M.careerForm(s,opts);assert.equal(r.total.matches,10);assert.equal(r.recent.matches,5);assert.equal(r.previous.matches,5);assert.equal(r.recent.darts,45);assert.equal(r.averageDelta,null);assert.equal(r.checkoutDelta,null);assert.ok(r.next.versus.matches>=1);});
test('player identity and inconsistent winner rejected',()=>{const s=round(season(),1);assert.throws(()=>M.careerForm(s,{...opts,playerId:'other'}));const altered=structuredClone(s),f=altered.fixtures.find(f=>f.result&&(f.home==='p'||f.away==='p'));f.result.winnerId=f.home==='p'?f.away:f.home;assert.throws(()=>M.careerForm(altered,opts),/nicht konsistent/);});
test('two adequately sized five-match windows expose measured average delta',()=>{let s=season(2);for(let i=1;i<=10;i++)s=round(s,i);const r=M.careerForm(s,opts);assert.ok(r.recent.darts>=90);assert.ok(r.previous.darts>=90);assert.equal(r.averageDelta,0);assert.equal(r.checkoutDelta,null);});

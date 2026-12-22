import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../engine/src/engine/index.js';
import * as M from '../src/index.mjs';
const date='2026-12-01T10:00:00.000Z',opts={playerId:'p',asOf:'2026-12-20T10:00:00.000Z'};
const season=(extra={})=>M.createSeason({careerId:'c',playerId:'p',playerName:'Thomas',legsToWin:2,seed:42,doubleRound:true,ladderVersion:2,...extra});
function round(s,day){
 const f=M.nextHumanFixture(s),m=M.createFixtureMatch(s,f.id,E),endedAt=new Date(Date.parse(date)+day*86400000).toISOString();
 for(let i=0;i<1000&&!m.finished;i++){
  const p=E.currentPlayer(m);
  if(p.bot)E.playBotVisit(m);
  else{const r=E.bestRoute(p.remaining,'double',3-m.visitDarts),hit=r?r[0]:E.dart(20,3);E.throwDart(m,hit,hit);}
 }
 assert.ok(m.finished);
 return M.simulateRoundBots(M.commitFixtureResult(s,f.id,E.toRecord(m),endedAt),E,{endedAt}).competition;
}
const a=(()=>{let s=season();for(let i=1;i<=5;i++)s=round(s,i);return s;})();
const b=(()=>{let s=season({seasonNo:2});for(let i=6;i<=9;i++)s=round(s,i);return s;})();
test('preparation: no imaginary form or forecast, three runnable drills',()=>{const r=M.careerPreparation(season(),opts);assert.ok(r.next);assert.equal(r.human.matches,0);assert.equal(r.rival.matches,0);assert.equal(r.averageGap,null);assert.equal(r.checkoutGap,null);assert.equal(r.drills.length,3);for(const d of r.drills)assert.ok(M.createSession(d.mode,{id:'t',playerId:'p',startedAt:date,options:d.options}));});
test('preparation: actual previous bot and human appearances isolated',()=>{const r=M.careerPreparation(a,opts);assert.equal(r.human.matches,5);assert.equal(r.rival.matches,5);assert.equal(r.human.wins,5);assert.equal(r.human.average,167);assert.ok(r.rival.darts>0);assert.ok(r.averageGap>0);assert.ok(r.direct.matches<=1);});
test('preparation: future excluded and minimum sample enforced',()=>{const r=M.careerPreparation(a,{...opts,asOf:'2026-12-02T10:00:00Z'});assert.equal(r.human.matches,1);assert.equal(r.rival.matches,1);assert.equal(r.averageGap,null);});
test('preparation: no available human fixture when waiting for bots',()=>{let s=season();const f=M.nextHumanFixture(s),m=M.createFixtureMatch(s,f.id,E);while(!m.finished){if(E.currentPlayer(m).bot)E.playBotVisit(m);else{const r=E.bestRoute(E.currentPlayer(m).remaining,'double',3-m.visitDarts),hit=r?r[0]:E.dart(20,3);E.throwDart(m,hit,hit);}}s=M.commitFixtureResult(s,f.id,E.toRecord(m),date);assert.equal(M.careerPreparation(s,opts).next,null);});
test('preparation: wrong player or duplicate fixture rejected',()=>{assert.throws(()=>M.careerPreparation(a,{...opts,playerId:'other'}));assert.throws(()=>M.careerPreparation({...a,fixtures:[...a.fixtures,a.fixtures[0]]},opts));});
test('preparation: manipulated leg count rejected',()=>{const s=structuredClone(a);s.fixtures.find(f=>f.result&&(f.home==='p'||f.away==='p')).result.homeLegs++;assert.throws(()=>M.careerPreparation(s,opts),/Inkonsistente Karriere-Legs/);});
test('preparation: input immutable',()=>{const before=JSON.stringify(a);M.careerPreparation(a,opts);assert.equal(JSON.stringify(a),before);});
test('season comparison: equal first four matches from same career',()=>{const rows=M.careerSeasonTrend([b,a],opts);assert.equal(rows.length,2);assert.equal(rows[1].total.matches,4);assert.equal(rows[1].comparison.matches,4);assert.equal(rows[1].comparison.previous.matches,4);assert.equal(rows[1].comparison.averageDelta,null);assert.equal(rows[1].comparison.winDelta,0);});
test('season comparison: same five match sample produces average difference',()=>{const b5=round(b,10);const r=M.careerSeasonTrend([a,b5],opts)[1];assert.equal(r.comparison.matches,5);assert.equal(r.comparison.averageDelta,0);});
test('season comparison: no different formats',()=>{const c={...b,legsToWin:3};const r=M.careerSeasonTrend([a,c],opts)[1];assert.equal(r.comparison,null);assert.match(r.reason,/Ligaformat/);});
test('season comparison: no mixing career identities, players or cups',()=>{const r=M.careerSeasonTrend([a,{...b,careerId:'other'},{...b,playerId:'other'},{...b,type:'cup'}],opts);assert.equal(r.length,2);assert.ok(r.every(x=>x.comparison===null));});
test('season comparison: future and insufficient results excluded',()=>{const r=M.careerSeasonTrend([a,b],{...opts,asOf:'2026-12-07T10:00:00Z'})[1];assert.equal(r.total.matches,1);assert.equal(r.comparison,null);});
test('season comparison: no duplicate seasons and no mutation',()=>{assert.throws(()=>M.careerSeasonTrend([a,a],opts));const before=JSON.stringify([a,b]);M.careerSeasonTrend([a,b],opts);assert.equal(JSON.stringify([a,b]),before);});

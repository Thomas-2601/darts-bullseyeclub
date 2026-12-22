import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../engine/src/engine/index.js';
import {createSeason,standings,seasonSummary,nextSeason,nextHumanFixture,createFixtureMatch,commitFixtureResult,simulateBotFixture,simulateRoundBots,createCup,careerRecords,currentRound,summarizeEngineMatches} from '../modules/src/index.mjs';
const date='2026-12-20T12:00:00Z',base={careerId:'career',playerId:'p',playerName:'Thomas',seed:42,legsToWin:1};
const league=(opts={})=>createSeason({...base,...opts});
function finish(c,f,winner){
  const m=createFixtureMatch(c,f.id,engine);
  const route=[engine.dart(20,3),engine.dart(20,3),engine.dart(20,3),engine.dart(20,3),engine.dart(20,3),engine.dart(20,3),engine.dart(20,3),engine.dart(19,3),engine.dart(12,2)];
  let i=0,leg=m.legNo;
  while(!m.finished){
    if(m.legNo!==leg){leg=m.legNo;i=0;}
    engine.throwDart(m,engine.currentIndex(m)===winner?route[i++]:engine.dart(0));
  }
  return engine.toRecord(m);
}
test('league eight players, seven rounds, unique pairings',()=>{const s=league();assert.equal(s.players.length,8);assert.equal(s.fixtures.length,28);assert.equal(new Set(s.fixtures.map(f=>[f.home,f.away].sort().join(':'))).size,28);for(let r=1;r<=7;r++){const fs=s.fixtures.filter(f=>f.round===r);assert.equal(new Set(fs.flatMap(f=>[f.home,f.away])).size,8);}});
test('double round robin has 56 fixtures and reverse home/away',()=>{const s=league({doubleRound:true});assert.equal(s.fixtures.length,56);for(const f of s.fixtures.slice(0,28))assert.ok(s.fixtures.some(x=>x.home===f.away&&x.away===f.home));});
test('determinism and tier level bounds',()=>{const s=league({division:5});assert.deepEqual(s,league({division:5}));assert.ok(s.players.slice(1).every(p=>p.bot===9||p.bot===10));});
test('human fixture and round gating',()=>{const s=league();assert.ok(nextHumanFixture(s));assert.throws(()=>createFixtureMatch(s,s.fixtures.find(f=>f.round===2).id,engine));});
test('commit genuine engine result, immutable and idempotent',()=>{const s=league(),f=nextHumanFixture(s),r=finish(s,f,f.home==='p'?0:1);const next=commitFixtureResult(s,f.id,r,date);assert.equal(s.fixtures.find(x=>x.id===f.id).result,null);assert.equal(standings(next).find(x=>x.id==='p').points,2);assert.equal(commitFixtureResult(next,f.id,r,date),next);assert.throws(()=>commitFixtureResult(next,f.id,r,'2026-12-21T12:00:00Z'));});
test('unplayed or wrong-rule match cannot be committed',()=>{const s=league(),f=nextHumanFixture(s);assert.throws(()=>commitFixtureResult(s,f.id,engine.toRecord(createFixtureMatch(s,f.id,engine)),date));const r=finish(s,f,0);r.config.mode=301;assert.throws(()=>commitFixtureResult(s,f.id,r,date));});
test('bot sim never plays human, hard cap leaves fixture open',()=>{const s=league(),human=nextHumanFixture(s),bot=s.fixtures.find(f=>f.round===1&&f.home!=='p'&&f.away!=='p');assert.throws(()=>simulateBotFixture(s,human.id,engine,{endedAt:date}));const r=simulateBotFixture(s,bot.id,engine,{endedAt:date,maxDarts:1});assert.equal(r.finished,false);assert.equal(r.competition,s);});
test('simulate bot round completes 3 bot fixtures only',()=>{const s=league();const r=simulateRoundBots(s,engine,{endedAt:date});assert.equal(r.completed.length,3);assert.equal(r.unfinished.length,0);assert.ok(nextHumanFixture(r.competition));});
function playSeason(winHuman,division=2){let s=league({division});for(const f of s.fixtures){const w=f.home==='p'?(winHuman?0:1):f.away==='p'?(winHuman?1:0):0;s=commitFixtureResult(s,f.id,finish(s,f,w),date);}return s;}
test('promotion after complete season and next season ID',()=>{const s=playSeason(true),r=seasonSummary(s);assert.equal(r.rank,1);assert.equal(r.movement,'promoted');const n=nextSeason(s);assert.equal(n.division,3);assert.equal(n.seasonNo,2);assert.notEqual(s.id,n.id);});
test('relegation and no early advancement',()=>{assert.throws(()=>nextSeason(league()));const s=playSeason(false),r=seasonSummary(s);assert.equal(r.rank,8);assert.equal(r.movement,'relegated');assert.equal(nextSeason(s).division,1);});
test('top/bottom tiers cap movement',()=>{assert.equal(seasonSummary(playSeason(true,5)).movement,'stay');assert.equal(seasonSummary(playSeason(false,1)).movement,'stay');});
test('cup creates next round only after all fixtures and final champion',()=>{let c=createCup({season:league(),legsToWin:1});assert.equal(c.fixtures.length,4);let count=0;while(!c.champion){const f=c.fixtures.find(x=>!x.result);c=commitFixtureResult(c,f.id,finish(c,f,0),date);count++;if(count===1)assert.equal(c.fixtures.length,4);}assert.equal(count,7);assert.equal(c.fixtures.length,7);assert.equal(currentRound(c),null);assert.ok(c.players.some(p=>p.id===c.champion));});
test('career match stats derive from original X01 records, duplicates rejected',()=>{const s=league(),f=nextHumanFixture(s),n=commitFixtureResult(s,f.id,finish(s,f,0),date),r=careerRecords([n]);assert.equal(r.length,1);assert.equal(summarizeEngineMatches(r).reduce((a,p)=>a+p.matchWins,0),1);assert.throws(()=>careerRecords([n,n]));});
test('bot identities scoped to career and stable across seasons',()=>{const a=league(),b=league({careerId:'another'}),c=league({seasonNo:2});assert.notEqual(a.players[1].id,b.players[1].id);assert.equal(a.players[1].id,c.players[1].id);});

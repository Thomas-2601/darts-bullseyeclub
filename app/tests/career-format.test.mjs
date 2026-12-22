import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../engine/src/engine/index.js';
import {createSeason,simulateRoundBots,currentRound,nextSeason} from '../modules/src/index.mjs';

test('Karriere mit 301 und Best-of-Sätzen: Bot-Spiele laufen und werden validiert',()=>{
  const c0=createSeason({careerId:'k1',playerId:'me',playerName:'Ich',seed:7,legsToWin:2,mode:301,setsToWin:2});
  assert.equal(c0.mode,301);assert.equal(c0.setsToWin,2);
  const r=simulateRoundBots(c0,engine,{endedAt:'2026-12-22T10:00:00.000Z'}),c=r.competition;assert.equal(r.unfinished.length,0);
  const done=c.fixtures.filter(f=>f.result);
  assert.ok(done.length>0);
  for(const f of done){assert.equal(f.result.record.config.mode,301);assert.equal(f.result.record.config.sets.n,2);assert.equal(Math.max(f.result.homeLegs,f.result.awayLegs),2);}
});
test('Standardformat bleibt unverändert (kein mode/setsToWin-Feld)',()=>{
  const c=createSeason({careerId:'k2',playerId:'me',playerName:'Ich',seed:7});
  assert.equal('mode' in c,false);assert.equal('setsToWin' in c,false);
  assert.throws(()=>createSeason({careerId:'k3',playerId:'me',playerName:'Ich',mode:123}));
});

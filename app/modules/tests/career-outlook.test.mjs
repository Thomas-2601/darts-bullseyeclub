import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeason,standings,seasonSummary} from '../src/career.mjs';
import {careerOutlook} from '../src/career-outlook.mjs';
const opts={playerId:'p',asOf:'2026-12-20T12:00:00Z'};
const season=(doubleRound=false,division=3,ladderVersion=2)=>createSeason({careerId:'c',playerId:'p',playerName:'Thomas',seed:42,division,ladderVersion,doubleRound,legsToWin:3});
const add=(f,winner,day=10)=>({...f,result:{homeLegs:winner===f.home?3:1,awayLegs:winner===f.away?3:1,winnerId:winner,endedAt:'2026-12-'+String(day).padStart(2,'0')+'T10:00:00Z'}});
const fill=(s,predicate,winner,day)=>({...s,fixtures:s.fixtures.map(f=>predicate(f)?add(f,winner(f),day):f)});
const own=f=>f.home==='p'||f.away==='p';
test('empty season has honest range, all own outcome combinations and no arbitrary current rank',()=>{
 const s=season(),r=careerOutlook(s,opts);
 assert.equal(r.rank,null);assert.equal(r.remaining,7);assert.equal(r.maximumPoints,14);assert.deepEqual([r.bestRank,r.worstRank],[1,8]);assert.equal(r.rows.reduce((a,x)=>a+x.scenarios,0),128);assert.equal(r.timeline.length,0);assert.equal(r.topTwo,'open');
 assert.equal(r.rows[7].topTwo,'guaranteed');assert.equal(r.guaranteedTopTwoWins,7);assert.equal(r.promotionEligible,true);
});
test('double round covers all 2^14 outcomes without mutation',()=>{
 const s=season(true),before=JSON.stringify(s),r=careerOutlook(s,opts);
 assert.equal(r.remaining,14);assert.equal(r.rows.length,15);assert.equal(r.rows.reduce((a,x)=>a+x.scenarios,0),16384);assert.equal(JSON.stringify(s),before);
});
test('complete league agrees with existing standings and movement',()=>{
 const s=fill(season(),()=>true,f=>own(f)?'p':f.home),r=careerOutlook(s,opts);
 const rank=standings(s).find(x=>x.id==='p').rank;assert.equal(rank,1);assert.equal(r.remaining,0);assert.equal(r.bestRank,rank);assert.equal(r.worstRank,rank);assert.equal(r.movement,seasonSummary(s).movement);assert.equal(r.timeline.length,7);assert.equal(r.timeline.at(-1).rank,rank);
});
test('complete losing season is relegated and cannot reach top six',()=>{
 const s=fill(season(),()=>true,f=>own(f)?(f.home==='p'?f.away:f.home):f.home),r=careerOutlook(s,opts);
 assert.equal(r.rank,8);assert.equal(r.topSix,'impossible');assert.equal(r.topTwo,'impossible');assert.equal(r.movement,'relegated');
});
test('promotion and relegation eligibility follows both ladder versions',()=>{
 assert.equal(careerOutlook(season(false,1),opts).relegationEligible,false);
 assert.equal(careerOutlook(season(false,9),opts).promotionEligible,false);
 assert.equal(careerOutlook(season(false,5,1),opts).promotionEligible,false);
});
test('as-of excludes future scores and only completed contiguous rounds enter timeline',()=>{
 let s=fill(season(),f=>f.round===1,f=>f.home);
 s=fill(s,f=>f.round===2,f=>f.home,21);
 const r=careerOutlook(s,opts);assert.equal(r.timeline.length,1);assert.equal(r.remaining,6);
 const partial=fill(season(),f=>f.round===1&&own(f),f=>'p');
 assert.equal(careerOutlook(partial,opts).timeline.length,0);
});
test('points max is exact, with remaining own fixtures and opposing maximum',()=>{
 const s=fill(season(),f=>f.round===1,f=>own(f)?'p':f.home),r=careerOutlook(s,opts);
 assert.equal(r.points,2);assert.equal(r.maximumPoints,14);assert.equal(r.remainingFixtures.length,6);
 assert.equal(r.rows[0].points,2);assert.equal(r.rows[6].points,14);
 assert.equal(r.rivals.find(x=>x.id==='p').maxPoints,14);
});
test('late-season bounds encompass every exact scoreline outcome for open fixtures',()=>{
 const s=fill(season(),f=>f.round<7,f=>f.home),r=careerOutlook(s,opts),open=s.fixtures.filter(f=>!f.result);
 for(let mask=0;mask<16;mask++){
  const t={...s,fixtures:s.fixtures.map(f=>f.result?f:add(f,(mask>>open.indexOf(f))&1?f.home:f.away))};
  const rank=standings(t).find(x=>x.id==='p').rank;
  const wins=t.fixtures.filter(f=>f.round===7&&f.result.winnerId==='p').length;
  assert.ok(rank>=r.rows[wins].bestRank&&rank<=r.rows[wins].worstRank);
 }
});
test('invalid IDs, missing fixtures and impossible score rejected',()=>{
 const s=season();assert.throws(()=>careerOutlook(s,{...opts,playerId:'wrong'}));
 assert.throws(()=>careerOutlook({...s,fixtures:s.fixtures.slice(1)},opts));
 const t=fill(s,f=>f.round===1,f=>f.home);t.fixtures[0].result.homeLegs=4;assert.throws(()=>careerOutlook(t,opts));
});
test('subset inequalities match exhaustive points-only extrema over eight open fixtures',()=>{
 for(let seed=0;seed<12;seed++){
  const s=fill(season(),f=>f.round<=5,f=>((f.round*31+f.id.charCodeAt(f.id.length-1)*17+seed*7)%11)<5?f.home:f.away);
  const open=s.fixtures.filter(f=>!f.result),expected=Array.from({length:3},()=>({best:8,worst:1})),r=careerOutlook(s,opts);
  for(let mask=0;mask<2**open.length;mask++){
   const t={...s,fixtures:s.fixtures.map(f=>f.result?f:add(f,(mask>>open.indexOf(f))&1?f.home:f.away))};
   const pts=standings(t),p=pts.find(x=>x.id==='p').points,k=t.fixtures.filter(f=>f.round>5&&f.result.winnerId==='p').length;
   expected[k].best=Math.min(expected[k].best,1+pts.filter(x=>x.id!=='p'&&x.points>p).length);
   expected[k].worst=Math.max(expected[k].worst,1+pts.filter(x=>x.id!=='p'&&x.points>=p).length);
  }
  assert.deepEqual(r.rows.map(x=>({best:x.bestRank,worst:x.worstRank})),expected);
 }
});

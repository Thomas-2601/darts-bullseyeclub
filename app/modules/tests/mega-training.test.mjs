import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
import * as E from '../../engine/src/engine/index.js';
const date='2026-12-20T12:00:00Z';
const make=(mode,options={},seed=12)=>M.createSession(mode,{id:'s',playerId:'p',startedAt:date,seed,options});
const play=(s,arr)=>arr.reduce((a,h)=>M.recordDart(a,h),s);
const ev=(mode,options,arr)=>M.evaluate(play(make(mode,options),arr));
test('36 modes without changing previous IDs',()=>{assert.equal(Object.keys(M.MODES).length,36);assert.equal(Object.keys(M.ADVANCED_MODES).length,19);assert.ok(M.MODES['scoring-duel']);assert.ok(M.MODES['bobs-27']);});
for(const mode of Object.keys(M.ADVANCED_MODES))test(mode+' terminates deterministically, actual dart count and undo',()=>{
 for(const seed of [12,98765]){
  let s=make(mode,{},seed),n=0;
  while(!M.evaluate(s).done&&n++<1000){
   const r=M.evaluate(s);let h='T20';
   if(r.rest!=null){const route=E.bestRoute(r.rest,'double',r.visitDartsLeft);h=n%5===0?'MISS':route?.length?E.label(route[0]):'S1';if(h==='Fehl')h='MISS';}
   else if(typeof r.target==='string')h=n%4===0?'MISS':r.target;
   s=M.recordDart(s,h);
  }
  const r=M.evaluate(s);assert.ok(r.done,mode);assert.equal(r.darts,s.events.length);assert.equal(Object.values(r.hitCounts).reduce((a,b)=>a+b,0),r.darts);
  assert.deepEqual(M.evaluate(JSON.parse(JSON.stringify(s))),r);assert.throws(()=>M.recordDart(s,'S1'));assert.equal(M.evaluate(M.undoDart(s)).darts,r.darts-1);
  assert.equal(M.completeSession(s,date).result.darts,r.darts);
 }
});
test('180 hunt counts full 180 only',()=>assert.equal(ev('180-hunt',{rounds:2},['T20','T20','T20','T20','T20','S20']).score,1));
test('ton hunt thresholds use actual visit total',()=>assert.equal(ev('ton-hunt',{rounds:2,threshold:100},['T20','S20','S20','T20','S20','S19']).score,1));
test('scoring ladder moves after win and loss, clamped',()=>{const r=ev('scoring-ladder',{rounds:3,start:160,step:40},['T20','T20','T20','MISS','MISS','MISS','T20','T20','T20']);assert.deepEqual(r.history.map(x=>x.targetScore),[160,180,140]);assert.equal(r.targetScore,180);assert.equal(r.score,2);});
test('score race allows overshoot and preserves actual darts',()=>{const r=ev('score-race',{goalPoints:100,limit:10},['T20','T20']);assert.equal(r.score,120);assert.equal(r.reason,'goal');assert.equal(r.darts,2);});
test('single clock exact ring required',()=>{const r=ev('single-clock',{limit:3},['D1','S1','S2']);assert.equal(r.score,2);assert.equal(r.target,'S3');});
test('bull outer and inner distinct',()=>{const r=ev('bull-practice',{limit:2,target:'DB'},['SB','DB']);assert.equal(r.score,1);assert.deepEqual(r.targets.DB,{attempts:2,hits:1});});
test('double ladder requires configurable number of hits',()=>{const r=ev('double-ladder',{limit:3,hitsPerTarget:2},['D20','S20','D20']);assert.equal(r.target,'D16');assert.equal(r.score,1);});
test('triple ladder order descending',()=>{const r=ev('triple-ladder',{limit:2,hitsPerTarget:1},['T20','T19']);assert.equal(r.target,'T18');assert.equal(r.score,2);});
test('neighbors around 20 are 5 and 1',()=>{const r=ev('neighbor-switch',{limit:3,segment:20},['S20','S5','S1']);assert.equal(r.score,3);});
test('ring cycle exact hits',()=>{const r=ev('bed-cycle',{limit:3,segment:20},['S20','D20','T20']);assert.equal(r.score,3);});
test('fixed rest after finish resets task',()=>{const r=ev('finish-40',{attempts:2},['D20','S20','D10']);assert.equal(r.successes,2);assert.equal(r.darts,3);});
test('bust counts actual one dart but consumes three slots',()=>{const r=ev('finish-32',{attempts:1},['T20']);assert.equal(r.darts,1);assert.equal(r.history[0].usedSlots,3);assert.equal(r.history[0].actualDarts,1);assert.equal(r.successes,0);});
test('checkout 170 with 3 darts',()=>{const r=ev('finish-170',{attempts:1},['T20','T20','DB']);assert.equal(r.successes,1);});
test('9-dart checkout preserves previous visit after bust',()=>{const r=ev('pressure-9',{attempts:1},['T20','S20','S1','T20','D20']);assert.equal(r.successes,1);assert.equal(r.darts,5);assert.equal(r.history[0].usedSlots,7);});
test('sudden death ends first failure, not after presets exhausted',()=>{const r=ev('checkout-sudden',{min:40,max:40,attempts:10},['T20']);assert.equal(r.done,true);assert.equal(r.reason,'streak-ended');});
test('checkout streak ends at goal; failures reset progress',()=>{const r=ev('checkout-streak',{min:40,max:40,attempts:5,streakGoal:2},['D20','T20','D20','D20']);assert.equal(r.successes,3);assert.equal(r.score,3);assert.equal(r.streak,2);assert.equal(r.done,true);});
test('invalid advanced configs rejected',()=>{assert.throws(()=>make('finish-170',{darts:1}));assert.throws(()=>make('bull-practice',{target:'T20'}));assert.throws(()=>make('score-race',{limit:0}));assert.throws(()=>make('checkout-streak',{attempts:2,streakGoal:3}));});
test('older mode records untouched by new mode catalog',()=>{const r=ev('segment',{target:'D20',limit:2},['D20','S20']);assert.equal(r.score,40);assert.deepEqual(r.targets.D20,{attempts:2,hits:1});});
test('score race record compares minimum darts on successful runs only',()=>{let a=play(make('score-race',{goalPoints:100,limit:3}),['T20','T20']);a=M.completeSession(a,date);let b=play({...make('score-race',{goalPoints:100,limit:3}),id:'b'},['S20','S20','MISS']);b=M.completeSession(b,date);assert.equal(M.personalBest([a,b],a).id,'s');assert.equal(M.playerProgress({training:[a,b]},{playerId:'p',asOf:date}).records[0].metric,'darts');});

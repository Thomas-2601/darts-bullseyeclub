import test from 'node:test';
import assert from 'node:assert/strict';
import {matchReview,reviewMatches,createSession} from '../src/index.mjs';
const date=n=>'2026-12-'+String(n).padStart(2,'0')+'T12:00:00Z';
const visit=(rest,hits,score,{bust=false,finish=false,outRule='double',unknown=false}={})=>({restBefore:rest,scoredPoints:score,bust,finish,outRule,dartsThrown:unknown?null:hits.length,darts:unknown?null:hits.map(hit=>({hit}))});
const match=(id,n,vs,{mode=501,inRule='straight',finished=true,playerId='p',bot=false}={})=>({match:{matchId:id,date:date(n),mode,finished,winnerId:playerId,participants:[{playerId,name:'Thomas',isBot:bot}]},legs:[{legId:id+':1',matchId:id,setId:id+':s',date:date(n),mode,inRule,players:[{playerId,name:'Thomas',isBot:bot,won:true,visits:vs}]}]});
const score=visit(501,['S20','S20','S20'],60);
const d40=visit(40,['D20'],40,{finish:true});
const fail=visit(40,['MISS','MISS','MISS'],0);
const bust=visit(40,['T20'],0,{bust:true});
const review=(m,history=[])=>matchReview([...history,m],{matchId:m.match.matchId,playerId:'p'});
test('actual darts and bust credits; direct double is not inferred aim',()=>{
 const r=review(match('a',20,[score,fail,bust,d40]));
 assert.equal(r.stats.average3,300/8);assert.equal(r.stats.checkoutDartPct,null);assert.equal(r.scoring.average,60);
 assert.deepEqual(r.directDoubles,[{key:'D20',opportunities:5,successes:1,pct:20}]);
 assert.equal(r.stats.busts,1);assert.equal(r.drill.mode,'segment');assert.equal(r.drill.options.target,'D20');
 assert.equal(createSession(r.drill.mode,{id:'t',playerId:'p',seed:1,startedAt:date(20),options:r.drill.options}).config.limit,30);
});
test('direct doubles are located dart by dart after setup',()=>{
 const r=review(match('a',20,[visit(60,['S20','MISS','D20'],60,{finish:true})]));
 assert.deepEqual(r.directDoubles,[{key:'D20',opportunities:2,successes:1,pct:50}]);assert.equal(r.drill.reason,'baseline');
});
test('repeated checkout rest generates exact valid training target',()=>{
 const misses=visit(100,['MISS','MISS','MISS'],0);
 const r=review(match('a',20,[misses,misses,visit(100,['T20','D20'],100,{finish:true})]));
 assert.equal(r.drill.reason,'finishable-rest');assert.deepEqual(r.drill.options,{min:100,max:100,darts:3,attempts:10});
 assert.equal(createSession(r.drill.mode,{id:'t',playerId:'p',seed:1,startedAt:date(20),options:r.drill.options}).config.min,100);
});
test('baseline comparison weighted by actual darts, same rules and strictly earlier',()=>{
 const vs=Array(10).fill(score);const current=match('cur',20,[score,d40]);
 const history=[match('a',1,vs),match('b',2,vs),match('c',3,vs),match('different',4,vs,{mode:301}),match('in',5,vs,{inRule:'double'}),match('out',6,[visit(501,['S20'],20,{outRule:'straight'})]),match('future',21,vs),match('same',20,vs),match('open',8,vs,{finished:false}),match('friend',9,vs,{playerId:'friend'})];
 const r=review(current,history);assert.deepEqual(r.reference,{matches:3,darts:90,average:60,delta:15});
});
test('insufficient and unknown counts never produce a comparison',()=>{
 const r=review(match('cur',20,[score]),[match('a',1,[score]),match('b',2,[score]),match('c',3,[score])]);assert.equal(r.reference.average,null);
 const u=review(match('u',20,[visit(501,[],60,{unknown:true})]));assert.equal(u.scoring.average,null);assert.equal(u.stats.average3,null);
});
test('nonstandard in/out do not infer direct double or recommend Double-Out training',()=>{
 const d=review(match('a',20,[fail,fail,fail,d40],{inRule:'double'}));assert.deepEqual(d.directDoubles,[]);assert.equal(d.drill.reason,'baseline');
 const misses=visit(60,['MISS','MISS','MISS'],0,{outRule:'straight'});
 const s=review(match('b',20,[misses,misses]));assert.deepEqual(s.directDoubles,[]);assert.equal(s.drill.reason,'baseline');
});
test('missing match, bots, unfinished and duplicate IDs',()=>{
 const m=match('a',20,[score]);assert.equal(matchReview([m],{matchId:'missing',playerId:'p'}),null);
 assert.equal(reviewMatches([match('b',20,[score],{bot:true}),match('c',20,[score],{finished:false})],'p').length,0);
 assert.throws(()=>reviewMatches([m,m],'p'),/Duplicate/);
});
test('checkout bust does not count earlier non-credited throws as successful',()=>{
 const r=review(match('a',20,[visit(40,['S20','T20'],0,{bust:true})]));
 assert.deepEqual(r.directDoubles.map(x=>[x.key,x.successes]),[['D10',0],['D20',0]]);
});
test('reference window is capped at ten and leg IDs preserve opponents separately',()=>{
 const history=Array.from({length:12},(_,i)=>match('h'+i,i+1,Array(10).fill(score)));
 const current=match('cur',20,[score,d40]);
 current.match.participants.push({playerId:'friend',name:'Vanessa',isBot:false});
 current.legs[0].players.push({playerId:'friend',name:'Vanessa',isBot:false,won:false,visits:[visit(501,['S20'],20)]});
 const second=structuredClone(current.legs[0]);second.legId='cur:2';second.players[0].won=false;second.players[1].won=true;current.legs.push(second);
 const r=review(current,history);assert.equal(r.reference.matches,10);assert.equal(r.reference.darts,300);
 assert.equal(r.legs.length,2);assert.equal(r.stats.wins,1);assert.equal(r.opponents[0].wins,1);assert.equal(r.opponents[0].average3,60);
});

import {finishWeakness} from '../src/index.mjs';
test('Finish-Schwächen über mehrere Matches: schwächstes Double und Rest, mit startbarer Übung',()=>{
 const misses=visit(100,['MISS','MISS','MISS'],0);
 const ms=[match('a',18,[misses,misses,fail,fail,visit(100,['T20','D20'],100,{finish:true})]),match('b',19,[fail,fail,d40,misses]),match('c',20,[score,d40])];
 const w=finishWeakness(ms,{playerId:'p'});
 assert.equal(w.matchesUsed,3);assert.ok(w.enough);
 const d20=w.doubles.find(x=>x.key==='D20');assert.ok(d20&&d20.pct<=60&&d20.opportunities>=3);
 const rest=w.rests.find(x=>Number(x.key)===100);assert.ok(rest);assert.deepEqual(rest.drill.options,{min:100,max:100,darts:3,attempts:10});
 for(const x of [...w.doubles,...w.rests])assert.ok(createSession(x.drill.mode,{id:'t',playerId:'p',seed:1,startedAt:date(20),options:x.drill.options}));
 assert.equal(finishWeakness([],{playerId:'p'}).enough,false);
});

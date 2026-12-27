import test from 'node:test';
import assert from 'node:assert/strict';
import {sparringCenter,profileRows,referenceLevels,sparringChoice} from '../web/sparring-center.mjs';
import {BOT_TYPES} from '../web/bot-preferences.mjs';
import {REFERENCE_ROWS} from '../web/sparring-reference.mjs';
const date='2026-12-21T12:00:00Z',profile='p',opts={playerId:profile,asOf:date};
function match(id,day='2026-12-20',n=30,points=15,extra={}){
 return {id,date:day+'T10:00:00Z',playerIds:[profile],record:{finished:true,config:{mode:501,start:'straight',end:'double'},players:[{name:'P',bot:null}],log:Array.from({length:n},()=>({player:0,creditedPoints:points})),...extra}};
}
// V2: Referenz stammt aus tools/bots4.mjs (5.000 Legs je Stil, Stufe und Seed) statt aus 20 Legs mit dem alten Computergegner
test('reference is complete from 500,000 simulated legs',()=>{
 assert.equal(REFERENCE_ROWS.length,100);
 assert.equal(REFERENCE_ROWS.reduce((n,r)=>n+r.completed,0),500000);
 assert.equal(REFERENCE_ROWS.reduce((n,r)=>n+r.aborted,0),0);
 for(const type of BOT_TYPES){const refs=referenceLevels(type);assert.equal(refs.length,10);assert.ok(refs.every(x=>x.legs===10000&&Number.isFinite(x.average))); }
});
test('cold start labels estimate and challenges',()=>{
 const r=sparringCenter([], {...opts,estimate:45});
 assert.equal(r.source,'estimate');assert.equal(r.base,45);assert.deepEqual(r.recommendations.map(x=>x.target),[45,50,55]);
 assert.equal(r.recent.average,null);assert.equal(r.recent.matches,0);
});
test('recent measured actual dart weighting, not a match average',()=>{
 const r=sparringCenter([match('a','2026-12-10',30,10),match('b','2026-12-11',30,20),match('c','2026-12-11',60,30)],opts);
 assert.equal(r.source,'30d');assert.equal(r.base,67.5);assert.equal(r.recent.darts,120);assert.equal(r.recent.days,2);
});
test('90 day fallback and stale data exclusion',()=>{
 const r=sparringCenter([match('a','2026-10-10'),match('b','2026-11-11'),match('c','2026-12-10'),match('old','2026-08-01')],opts);
 assert.equal(r.source,'90d');assert.equal(r.base,45);assert.equal(r.long.matches,3);assert.equal(r.recent.matches,1);
});
test('single day sample not sufficient even after many darts',()=>{
 assert.equal(sparringCenter(['a','b','c'].map(x=>match(x)),opts).source,'estimate');
});
test('exclude other players, duplicates, future, partial, rules and invalid log',()=>{
 const a=match('a'),bad=match('b','2026-12-19',30,61),foreign={...match('c'),playerIds:['other']};
 const rows=profileRows([a,a,bad,foreign,match('d','2026-12-22'),match('e','2026-12-20',30,15,{finished:false}),match('f','2026-12-20',30,15,{config:{mode:301,start:'straight',end:'double'}})],opts);
 assert.equal(rows.length,1);
});
test('select closest simulated level for chosen style, report gaps',()=>{
 for(const type of BOT_TYPES){
 const r=sparringCenter([],{...opts,type,estimate:59}),refs=referenceLevels(type);
 for(const x of r.recommendations){assert.ok(refs.every(v=>Math.abs(v.average-x.target)>=Math.abs(x.delta)-1e-8));assert.equal(x.selected.type,type);}
 }
 assert.ok(sparringCenter([],{...opts,estimate:150}).recommendations.every(x=>x.outside));
});
test('head-to-head only exact v4 type and level; no win prediction',()=>{
 const r=sparringCenter([],opts),level=r.recommendations[0].selected.level;
 const m=match('a');m.playerIds.push('bot:'+level);m.record.players.push({name:'Bot',bot:level,type:'balanced'});m.record.config.botVersion=4;m.record.winner=0;m.record.log.push(...Array.from({length:15},()=>({player:1,creditedPoints:12})));
 const x=sparringCenter([m],opts).recommendations[0];assert.deepEqual(x.history,{matches:1,wins:1,playerAverage:45,botAverage:36});
 assert.equal(sparringCenter([m],{...opts,type:'doubles'}).recommendations[0].history.matches,0);
 m.record.config.botVersion=2;assert.equal(sparringCenter([m],opts).recommendations[0].history.matches,0,'Duelle gegen das alte Computermodell zählen hier nicht mit');
});
test('invalid inputs rejected',()=>{
 assert.throws(()=>sparringCenter([],{...opts,type:'bad'}));assert.throws(()=>sparringCenter([],{...opts,estimate:0}));
 assert.throws(()=>sparringChoice(sparringCenter([],opts),'__proto__'));
});

// JDC Challenge und Catch 40: Regeln und Vergleich der Punktzahl. Alle Würfe sind erzeugt.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const neu=(mode,hits=[],{id='e',t='2027-01-01T12:00:00Z',ende=false}={})=>{const s={...M.createSession(mode,{id,playerId:'ich',startedAt:t}),events:hits.map(hit=>({hit}))};return ende?M.completeSession(s,t):s;};
const zahl=(n,...r)=>r.map(x=>x+n),perfekt=[...[10,11,12,13,14,15].flatMap(n=>zahl(n,'S','D','T')),...M.JDC_ZIELE.slice(18,39),...[15,16,17,18,19,20].flatMap(n=>zahl(n,'S','D','T'))];
test('JDC Challenge: 57 Darts, höchstens 3.380 Punkte, drei Teile',()=>{
 const r=M.evaluate(neu('jdc-challenge',perfekt));assert.deepEqual([r.done,r.darts,r.score,r.teile,r.shanghais,r.hits],[true,57,3380,[1050,1100,1230],12,57]);
 assert.equal(M.evaluate(neu('jdc-challenge',Array(57).fill('MISS'))).score,0);assert.throws(()=>M.recordDart(neu('jdc-challenge',perfekt),'S1'));
});
test('JDC Challenge: 100 extra nur für alle drei Ringe in derselben Aufnahme, Teil 2 zählt nur das genaue Feld',()=>{
 const p=h=>M.evaluate(neu('jdc-challenge',h));
 assert.equal(p(['T10','T10','T10']).score,90);assert.equal(p(['S10','D10','S10','T11','S1','S1']).score,40+33);assert.equal(p(['S10','D10','MISS','T11']).shanghais,0);assert.equal(p(['T10','S10','D10']).score,160);
 const vor=Array(18).fill('MISS'),teil2=h=>p([...vor,...h]);assert.deepEqual([teil2([]).target,teil2([]).teil],['D1',2]);assert.equal(teil2(['D1','S2','D4']).score,50);
 const bull=[...vor,...Array(20).fill('MISS')];assert.equal(p(bull).target,'DB');assert.equal(p([...bull,'SB']).score,0);assert.equal(p([...bull,'DB']).score,100);assert.deepEqual([p([...bull,'DB']).target,p([...bull,'DB']).teil],[15,3]);
});
const wege={99:['T19','S10','D16']},zwei=n=>{for(const a of ['T20','T19','T18','T17','T16','T15','T14','T13','T12','T11','T10','DB'])for(let d=1;d<=21;d++){const D=d===21?'DB':'D'+d;if(M.field(a).points+M.field(D).points===n)return [a,D];}return wege[n];};
test('Catch 40: Reste 61 bis 100 der Reihe nach, 3 / 2 / 1 Punkte, höchstens 120',()=>{
 const alle=Array.from({length:40},(_,i)=>i+61),r=M.evaluate(neu('catch-40',alle.flatMap(zwei)));assert.deepEqual([r.done,r.score,r.successes,r.darts],[true,120,40,81]);assert.deepEqual(r.history.map(h=>h.target),alle);
 const p=h=>M.evaluate(neu('catch-40',h));assert.equal(p(['T15','D8']).score,3);assert.equal(p(['S1','S20','D20']).score,2);assert.equal(p(['MISS','MISS','MISS','T15','D8']).score,1);
 const aus=p(Array(6).fill('MISS'));assert.deepEqual([aus.score,aus.attempts,aus.rest],[0,1,62]);
});
test('Catch 40: überworfen gilt der Rest vom Beginn der Aufnahme, die übrigen Darts der Aufnahme sind weg',()=>{
 const r=M.evaluate(neu('catch-40',['T20']));assert.deepEqual([r.rest,r.dartsLeft],[61,3]);assert.equal(M.evaluate(neu('catch-40',['T20','T15','D8'])).score,1);
});
test('Vergleich: nur gleiche Übung, gleiche Person und frühere, beendete Einheiten',()=>{
 const miss=n=>[...perfekt.slice(0,n),...Array(57-n).fill('MISS')],alt=[neu('jdc-challenge',miss(6),{id:'a',t:'2026-12-01T12:00:00Z',ende:true}),neu('jdc-challenge',miss(3),{id:'b',t:'2026-12-20T12:00:00Z',ende:true}),{...neu('jdc-challenge',miss(18),{id:'c',t:'2026-12-21T12:00:00Z',ende:true}),playerId:'andere'},neu('jdc-challenge',miss(30),{id:'d',t:'2027-02-01T12:00:00Z',ende:true}),neu('halve-it',Array(27).fill('S20'),{id:'h',t:'2026-12-22T12:00:00Z',ende:true})];
 const u=M.punkteUebung(neu('jdc-challenge',miss(9),{ende:true}),alt);assert.deepEqual([u.anzahl,u.bestes.id,u.letztes.id,u.neu,u.score,u.max],[2,'a','b',true,160+166+172,3380]);
 const erst=M.punkteUebung(neu('jdc-challenge',miss(9)),[]);assert.deepEqual([erst.neu,erst.bestes,erst.fertig],[false,null,true]);assert.equal(M.punkteUebung(neu('high-score'),alt),null);
 const c=M.punkteUebung(neu('catch-40',['T15','D8',...Array(6).fill('MISS')]),[]);assert.deepEqual([c.je,c.offen],[[1,0,0,1],[62]]);
});
test('Checkout-Diagnose liest Catch 40 mit sechs Darts je Rest',()=>{
 const alle=Array.from({length:40},(_,i)=>i+61),s=neu('catch-40',alle.flatMap((n,i)=>i%2?Array(6).fill('MISS'):zwei(n)),{ende:true}),d=M.checkoutDiagnosis([s],{playerId:'ich',asOf:'2027-01-01T20:00:00Z',budget:6});assert.deepEqual([d.total.attempts,d.total.successes],[40,20]);
});

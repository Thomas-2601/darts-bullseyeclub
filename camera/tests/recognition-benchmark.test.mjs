import test from 'node:test';
import assert from 'node:assert/strict';
import {PROTOCOL,emptyLedger,normalizeTrial,normalizeLedger,mergeLedgers,summarize,outcome,compare,interval} from '../src/recognition-benchmark.mjs';
let n=0;
const t=(over={})=>({id:'trial-'+(++n),source:'own',condition:'room1',version:'R8',kind:'throw',actual:'T20',proposals:['T20'],latencyMs:null,...over});
const ledger=trials=>({schema:PROTOCOL,trials});
test('correct, missing, wrong, duplicate and explicit MISS are separate outcomes',()=>{
 const rows=[t(),t({proposals:[]}),t({proposals:['S20']}),t({proposals:['T20','T20']}),t({actual:'MISS',proposals:['MISS']}),t({actual:'MISS',proposals:[]})];
 assert.deepEqual(rows.map(outcome),['correct','no-proposal','wrong','multiple','correct','no-proposal']);
 const s=summarize(rows);assert.equal(s.accuracy.rate,2/6);assert.equal(s.landedAccuracy.rate,1/4);assert.equal(s.proposalCoverage.rate,4/6);assert.equal(s.missing,2);assert.equal(s.multiple,1);assert.equal(s.wrong,1);
});
test('empty board and removal false alarms cannot raise throw accuracy',()=>{
 const s=summarize([t(),t({kind:'empty',actual:null,proposals:[]}),t({kind:'empty',actual:null,proposals:['MISS']}),t({kind:'removal',actual:null,proposals:['T20']})]);
 assert.equal(s.accuracy.n,1);assert.equal(s.falsePositive.empty.rate,.5);assert.equal(s.falsePositive.removal.rate,1);
});
test('validates actual, proposals, source, latency, condition and protocol',()=>{
 for(const bad of [{actual:'T25'},{kind:'empty'},{source:'unknown'},{proposals:['20']},{condition:' '},{latencyMs:-1},{latencyMs:1.5},{proposals:[],latencyMs:10},{proposals:Array(11).fill('T20')},{id:'\nabc'}])assert.throws(()=>normalizeTrial(t(bad)));
 assert.throws(()=>normalizeLedger({schema:'bad',trials:[]}));
});
test('idempotent merge, rejects conflicting IDs without mutating original',()=>{
 const a=ledger([t()]),b=ledger([a.trials[0],t()]);const result=mergeLedgers(a,b);
 assert.equal(result.added,1);assert.equal(result.duplicates,1);assert.equal(a.trials.length,1);
 assert.throws(()=>mergeLedgers(a,ledger([{...a.trials[0],actual:'S20'}])));assert.throws(()=>normalizeLedger(ledger([a.trials[0],a.trials[0]])));
});
test('Wilson intervals not overconfident with low sample counts',()=>{assert.equal(interval(0,0),null);assert.equal(interval(1,1).high,1);assert.ok(interval(1,1).low<.3);assert.ok(interval(0,10).high>.2);});
test('latency only measured throw proposals, field-level metrics exact',()=>{
 const s=summarize([t({latencyMs:100}),t({latencyMs:900}),t({kind:'empty',actual:null,latencyMs:10}),t({actual:'S1',proposals:[]})]);
 assert.deepEqual(s.latency,{n:2,median:500,p95:900});assert.equal(s.byField.S1.rate,0);
});
test('comparison only shows descriptive delta for matched mix and sufficient samples',()=>{
 const trials=[];for(const source of ['own','autodarts']){
 const version=source==='own'?'R8':'AD';
 for(const actual of ['S20','D20','T20','DB','MISS'])for(let i=0;i<15;i++)trials.push(t({source,version,actual,proposals:source==='own'||i>0?[actual]:[]}));
 for(const kind of ['empty','removal'])for(let i=0;i<20;i++)trials.push(t({source,version,kind,actual:null,proposals:[]}));
 }
 const c=compare(ledger(trials),'room1','R8','AD');assert.equal(c.comparable,true);assert.ok(Math.abs(c.delta-5/75)<1e-10);
 assert.equal(compare(ledger(trials.slice(1)),'room1','R8','AD').delta,null);
 assert.equal(compare(ledger(trials),'different','R8','AD').delta,null);
 const changed=trials.map((x,i)=>i===0?{...x,actual:'S19'}:x);assert.equal(compare(ledger(changed),'room1','R8','AD').delta,null);
});
test('empty ledger returns null rates rather than invented accuracy',()=>{assert.equal(summarize(emptyLedger().trials).accuracy,null);assert.equal(compare(emptyLedger(),'room1','R8','AD').comparable,false);});

import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeThrow,createAutodartsSource} from '../tools/autodarts-source.mjs';

test('normalizeThrow erkennt gängige Autodarts-Formen',()=>{
  const cases=[
    [{segment:{name:'T20',number:20,bed:'Triple',multiplier:3}},'T20'],
    [{segment:{name:'S5',number:5,bed:'SingleInner',multiplier:1}},'S5'],
    [{segment:{name:'D16',number:16,bed:'Double',multiplier:2}},'D16'],
    [{segment:{name:'25',number:25,bed:'SingleBull',multiplier:1}},'SB'],
    [{segment:{name:'Bull',number:25,bed:'DoubleBull',multiplier:2}},'DB'],
    [{segment:{name:'D25',number:25,multiplier:2}},'DB'],
    [{segment:{number:19,bed:'Triple'}},'T19'],
    [{segment:{number:7,multiplier:1}},'S7'],
    [{segment:{name:'Out',number:0,bed:'Outside',multiplier:0}},'MISS'],
    ['t20','T20'],[{field:'D8'},'D8'],[{hit:'MISS'},'MISS'],
    [{segment:{name:'X99'}},null],[{foo:1},null],[null,null],[42,null],['T21',null]
  ];
  for(const [i,o] of cases)assert.equal(normalizeThrow(i),o,JSON.stringify(i));
});

function fake(states){
  let i=0;
  return async()=>{const d=states[Math.min(i++,states.length-1)];if(d instanceof Error)throw d;return {ok:true,json:async()=>d};};
}
const T=n=>({segment:{name:n}});

test('Quelle: erster Stand ist Ausgangslage, danach nur neue Würfe',async()=>{
  const s=createAutodartsSource({fetcher:fake([
    {status:'running',throws:[T('S20')]},
    {status:'running',throws:[T('S20')]},
    {status:'running',throws:[T('S20'),T('T19')]},
    {status:'running',throws:[T('S20'),T('T19'),T('T19')]},
    {status:'running',throws:[]},
    {status:'running',throws:[T('D1')]}
  ])});
  for(let i=0;i<6;i++)await s.pollOnce();
  assert.deepEqual(s.since(0).map(e=>e.hit),['T19','T19','D1']);
  assert.equal(s.status().seq,3);
  assert.deepEqual(s.since(2).map(e=>e.hit),['D1']);
});

test('Quelle: Entnahme und gleiche Würfe in neuer Aufnahme werden erkannt',async()=>{
  const s=createAutodartsSource({fetcher:fake([
    {throws:[]},{throws:[T('T20'),T('T20'),T('T20')]},{throws:[]},{throws:[T('T20')]}
  ])});
  for(let i=0;i<4;i++)await s.pollOnce();
  assert.equal(s.since(0).length,4);
});

test('Quelle: Fehler, unbekanntes Format, Wiederverbindung',async()=>{
  const s=createAutodartsSource({fetcher:fake([
    new Error('ECONNREFUSED'),{throws:[]},{throws:[{weird:true}]}
  ])});
  await s.pollOnce();assert.equal(s.status().reachable,false);
  await s.pollOnce();assert.equal(s.status().reachable,true);
  await s.pollOnce();assert.equal(s.status().unknown,1);assert.match(s.status().lastUnknown,/weird/);
  assert.equal(s.since(0).length,0);
});

import {extractPos} from '../tools/autodarts-source.mjs';
test('Position aus Autodarts: mm oder normiert, sonst keine',()=>{
  assert.deepEqual(extractPos({segment:{name:'T20'},coords:{x:12.5,y:-40}}),{x:12.5,y:-40,unit:'mm'});
  assert.deepEqual(extractPos({x:0.5,y:-1}),{x:85,y:-170,unit:'norm'});
  assert.equal(extractPos({segment:{name:'T20'}}),null);
  assert.equal(extractPos('T20'),null);
});

test('Diagnose: zeigt Struktur und Wurfbeispiele, entfernt Namen, IDs und Schlüssel',async()=>{
  const state={connected:true,running:true,status:'Throw detected',apiKey:'GEHEIM-123',user:{email:'a@b.de'},boardId:'xyz',
    throws:[{segment:{name:'T20',number:20,bed:'Triple',multiplier:3},coords:{x:0.01,y:0.58},playerToken:'GEHEIM-456',id:'abcdefghijklmnopqrstuvwxyz'}]};
  let n=0;const s=createAutodartsSource({fetcher:async()=>({ok:true,json:async()=>(n++===0?{...state,throws:[]}:state)})});
  await s.pollOnce();await s.pollOnce();
  const d=s.diagnose(),txt=JSON.stringify(d);
  assert.equal(d.hasThrowsKey,true);assert.equal(d.recognizedThrows,1);assert.equal(d.pollsWithThrows,1);
  assert.deepEqual(d.throwSamples[0].segment,{name:'T20',number:20,bed:'Triple',multiplier:3});
  assert.equal(d.throwSamples[0].coords.x,0.01);
  for(const secret of ['GEHEIM-123','GEHEIM-456','a@b.de','xyz','abcdefghijklmnopqrstuvwxyz'])assert.ok(!txt.includes(secret),secret);
  assert.ok(d.structure.some(x=>x.startsWith('$.throws[].coords.x : number')));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeMisses,classifyMiss} from '../modules/src/miss-analysis.mjs';

test('classifyMiss: Nachbarn auf dem Board, Ring, außerhalb',()=>{
  assert.equal(classifyMiss('T20','S20'),'ring');
  assert.equal(classifyMiss('T20','S5'),'left');
  assert.equal(classifyMiss('T20','D1'),'right');
  assert.equal(classifyMiss('D16','S8'),'right');   // 16 -> rechts 8
  assert.equal(classifyMiss('D16','S7'),'left');
  assert.equal(classifyMiss('T20','S19'),'far');
  assert.equal(classifyMiss('D20','MISS'),'out');
  assert.equal(classifyMiss('DB','SB'),'ring');
});

const rec=(target,hits)=>({playerId:'p',mode:'segment',config:{target,limit:30},events:hits.map(h=>({hit:h}))});

test('Training: Quote, Tendenz und Empfehlung',()=>{
  const hits=[...Array(4).fill('D16'),...Array(8).fill('S8')];
  const r=analyzeMisses({trainings:[rec('D16',hits)],playerId:'p'});
  assert.equal(r.totalAttempts,12);
  const row=r.rows[0];
  assert.equal(row.target,'D16');assert.equal(row.hits,4);assert.equal(row.tendency,'right');
  assert.equal(r.weak[0].target,'D16');
  assert.match(r.suggestions[0].text,/rechts daneben/);
  assert.deepEqual(r.suggestions[0].exercise,{mode:'segment',options:{target:'D16',limit:30}});
});

test('zu wenig Daten: keine Empfehlung',()=>{
  const r=analyzeMisses({trainings:[rec('D20',['S20','D20'])],playerId:'p'});
  assert.equal(r.enoughData,false);assert.equal(r.suggestions.length,0);
});

// Seit 2.0 sind Darts mit passendem Rest Finishchancen. Ohne bekanntes Ziel gehen sie in keine Quote ein.
test('Match: Finish-Doubles aus dem Rest sind Finishchancen, keine Versuche',()=>{
  const leg=[{players:[{playerId:'p',visits:[
    {restBefore:100,outRule:'double',darts:[{hit:'T20',target:null},{hit:'S20',target:null},{hit:'S20',target:null}]}, // kein Ziel ableitbar
    {restBefore:32,outRule:'double',darts:[{hit:'S16',target:null},{hit:'D8',target:null},{hit:'MISS',target:null}]},  // D16 verfehlt, dann Rest 16 -> D8 getroffen
    {restBefore:40,outRule:'straight',darts:[{hit:'S20',target:null}]}  // Straight-Out: keine Ableitung
  ]}]}];
  const r=analyzeMisses({legs:leg,playerId:'p',minAttempts:1});
  const t=Object.fromEntries(r.nurChancen.map(x=>[x.target,x]));
  assert.equal(r.totalAttempts,0);assert.equal(r.rows.length,0);assert.equal(r.overallRate,null);assert.equal(r.chancen,4); // D20 und D10 (Rest 40, 20 nach T20), D16, D8
  assert.equal(t.D16.chancen.n,1);assert.equal(t.D16.chancen.hits,0);assert.equal(t.D16.attempts,0);assert.equal(t.D16.rate,null);
  assert.equal(t.D8.chancen.hits,1);
});

import {targetCenterMm,spreadStats} from '../modules/src/miss-analysis.mjs';
test('Zielmittelpunkt und Streuung aus Positionen',()=>{
  const t20=targetCenterMm('T20');assert.ok(Math.abs(t20.x)<1e-9&&Math.abs(t20.y-103)<1e-9);
  const d6=targetCenterMm('D6');assert.ok(d6.x>160&&Math.abs(d6.y)<1);
  assert.deepEqual(targetCenterMm('DB'),{x:0,y:0});assert.equal(targetCenterMm('X1'),null);
  const recs=Array.from({length:6},(_,i)=>({t:'T20',x:8+i%2,y:103-5}));
  const s=spreadStats(recs)[0];
  assert.equal(s.n,6);assert.ok(s.meanX>7&&s.meanY<-4);assert.match(s.text,/rechts und unten/);assert.equal(s.enough,true);
});

import {weeklyReview} from '../modules/src/miss-analysis.mjs';
test('Wochen-Rückblick: besser und schlechter je Zielfeld',()=>{
  const now=Date.parse('2026-12-22T12:00:00Z'),day=86400000;
  const mk=(daysAgo,target,hits)=>({id:'s'+daysAgo+target,playerId:'p',mode:'segment',startedAt:new Date(now-daysAgo*day).toISOString(),config:{target},events:hits.map(h=>({hit:h}))});
  const trainings=[
    mk(10,'T20',['T20','S20','S20','S1','S20','T20']),   // Vorwoche 2/6
    mk(2,'T20',['T20','T20','T20','S20','T20','S5']),    // diese Woche 4/6
    mk(9,'D16',['D16','D16','D16','S16','D16']),         // Vorwoche 4/5
    mk(1,'D16',['S16','S8','S16','D16','S8'])            // diese Woche 1/5
  ];
  const r=weeklyReview({legs:[],trainings,playerId:'p',now});
  assert.equal(r.enough,true);
  assert.equal(r.improved[0].target,'T20');assert.equal(r.worse[0].target,'D16');
  assert.ok(r.improved[0].diff>0.3&&r.worse[0].diff<-0.3);
});

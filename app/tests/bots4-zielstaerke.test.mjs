import test from 'node:test';import assert from 'node:assert/strict';
import * as E from '../engine/src/engine/index.js';import * as S from '../web/store.mjs';import * as C from '../web/cpu-profile.mjs';import * as F from '../web/full-backup.mjs';
import {feineStufe,MITTEL} from '../engine/src/engine/bot4-ziel.js';import {KALIBRIERUNG} from '../engine/src/engine/bot4-kalibrierung.js';import {REFERENCE_ROWS} from '../web/sparring-reference.mjs';
const opt=(target,o={})=>({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},botVersion:4,strength:{version:4,target},players:[{name:'Ich',bot:null},{name:'CPU',bot:5,type:'scorer'}],seed:7,...o});
const ids=['local-player','cpu-strength'],STILE=Object.keys(MITTEL);
test('Ganze Stufen bleiben ganze Stufen, dazwischen steigt die Stufe mit dem Ziel',()=>{
 for(const s of STILE){MITTEL[s].forEach((a,i)=>{if(a>=20&&a<=110)assert.equal(feineStufe(a,s),i+1);});
  let v=0;for(let z=20;z<=110;z+=0.5){const x=feineStufe(z,s);assert.ok(x>=1&&x<=10&&x>=v,s+' '+z);v=x;}}
 for(const z of [19.9,110.1,NaN,'60',null])assert.throws(()=>feineStufe(z,'balanced'));assert.throws(()=>feineStufe(60,'erfunden'));
});
test('Die festen Mittelwerte passen zur Simulation, aus der sie stammen',()=>{
 for(const s of STILE)MITTEL[s].forEach((a,i)=>{const r=REFERENCE_ROWS.filter(x=>x.type===s&&x.level===i+1);assert.equal(a,Math.round(300*r.reduce((n,x)=>n+x.points,0)/r.reduce((n,x)=>n+x.darts,0))/100);});
 assert.equal(KALIBRIERUNG.kennung,'raum-1');
});
test('Der simulierte Average trifft das Ziel zwischen zwei Stufen',()=>{
 for(const [ziel,stil] of [[35,'balanced'],[55,'scorer'],[75,'doubles'],[95,'streaky']]){let d=0;const n=600;
  for(let i=0;i<n;i++){const m=E.createMatch({mode:501,botVersion:4,strength:{version:4,target:ziel},players:[{name:'C',bot:5,type:stil}],seed:1000+i,keepHistory:false});while(!m.finished)E.playBotVisit(m);d+=m.log.length;}
  assert.ok(Math.abs(1503*n/d-ziel)<2.5,ziel+' '+stil+': '+(1503*n/d).toFixed(1));}
});
test('Partie mit Zielstärke: speichern, wiedergeben, sichern und verändert ablehnen',async()=>{
 let a=S.newMatch(opt(63.4),ids);assert.equal(a.engineVersion,S.BOT4_ZIEL_ENGINE_VERSION);a={...a,cpuPreset:'equal'};
 for(const l of [['T20','T20','T20'],['T20','T20','T20'],['T20','T19','D12']]){for(const hit of l)a=S.matchAction(a,{type:'dart',hit});if(!S.replay(a).finished)a=S.matchAction(a,{type:'bot'});}
 const m=S.replay(a);assert.deepEqual(E.toRecord(S.replay(JSON.parse(JSON.stringify(a)))),E.toRecord(m));
 const x=E.exportMatch(m);assert.deepEqual(E.toRecord(E.importMatch(JSON.parse(JSON.stringify(x)))),E.toRecord(m));
 const falsch=JSON.parse(JSON.stringify(x));falsch.config.strength.target=100;assert.throws(()=>E.importMatch(falsch),/nicht reproduzierbar/);
 const d=S.finishMatch({...S.fresh(),active:a},'2026-12-27T11:00:00Z');assert.equal(d.cpuAdaptiveByProfile[C.adaptiveKey('local-player','equal','scorer')],63.4);
 const zurueck=F.restoreSnapshot(S.fresh(),await F.inspectSnapshot(JSON.stringify(await F.makeSnapshot(d))));assert.deepEqual(zurueck.matches,d.matches);
});
test('Zielstärke Version 4 gilt nur mit Computergegner 4 im 501-Sparring',()=>{
 assert.throws(()=>S.newMatch(opt(60,{botVersion:1}),ids));assert.throws(()=>S.newMatch(opt(60,{mode:301}),ids));assert.throws(()=>S.newMatch(opt(60,{strength:{version:2,target:60,seed:1}}),ids));
 assert.throws(()=>S.newMatch(opt(15),ids));assert.throws(()=>S.newMatch(opt(60,{strength:{version:4,target:60,seed:1}}),ids));
 assert.throws(()=>E.createMatch(opt(60,{strength:undefined,players:[{name:'a',bot:null},{name:'b',bot:5,strength:{version:4,target:60}}]})));
});

// Abläufe aus dem echten Praxistest vom 27.12.2026 (Autodarts am Board), nachgestellt mit Testspielern.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../web/praxistest.mjs';
import * as S from '../web/store.mjs';
import {D,NETZ,match,start} from './wurf-stand.mjs';

test('PB1 Autodarts startet neu, sieht den steckenden Dart nicht mehr: die Aufnahme geht weiter, nichts zählt doppelt',async()=>{
 const s=await start(match());await s.board([D('S20')]);await s.board(NETZ,9000);await s.board([],5000);await s.board([D('S15')],18000);await s.board([D('S15'),D('S14',1)],4000);
 const v=s.ansicht();assert.equal(v.grund,'luecke');assert.deepEqual(v.seitdem,['S15','S14']);assert.equal(v.optionen[0].id,'bereits','die harmlose Wahl steht oben');assert.equal(v.optionen[0].label,'Aufnahme geht weiter');assert.match(v.optionen[0].was,/Danach zählen S15, S14 für Anna/);assert.equal(v.optionen[0].text,'Anna: 481 → 452 · Danach: Ben, Dart 1');
 assert.equal(s.waehle('bereits').ok,true);assert.deepEqual(s.treffer,['S20','S15','S14']);assert.deepEqual(s.rest,[452,501]);assert.equal(s.m.turn,1);
});
test('PB2 Wer die gemeldeten Darts zusätzlich einträgt, wird vor dem Doppelzählen gewarnt',async()=>{
 const s=await start(match());await s.board([D('S20')]);await s.board(NETZ,9000);await s.board([],5000);await s.board([D('S15')],18000);await s.board([D('S15'),D('S14',1)],4000);
 const o=s.ansicht({hits:['S15','S14']}).optionen.find(x=>x.id==='uebernehmen');assert.match(o.warnung,/S15, S14 zählen dann zweimal/);assert.match(o.was,/Wertet S15, S14 für Anna\. Danach zählen S15, S14 für Ben/);
 assert.equal(s.ansicht({hits:['S1','S14']}).optionen.find(x=>x.id==='uebernehmen').warnung,undefined);assert.equal(s.ansicht().optionen.find(x=>x.id==='uebernehmen').warnung,undefined,'zwei Fehlwürfe sind keine Doppelzählung');
 assert.equal(s.waehle('uebernehmen',{hits:['MISS','MISS']}).ok,true);assert.deepEqual(s.rest,[481,472],'wirklich zu Ende: die neuen Darts gehören Ben');
});
test('PB2b Dieselbe Warnung, wenn die App nur ein leeres Board ohne Ausfall gesehen hat',async()=>{
 const s=await start(match());await s.board([D('S20')]);await s.board([]);await s.board([D('S15')],18000);await s.board([D('S15'),D('S14',1)],4000);
 const v=s.ansicht({hits:['S15','S14']});assert.equal(v.grund,'unvollstaendig');assert.deepEqual(v.seitdem,['S15','S14']);assert.match(v.optionen.find(x=>x.id==='uebernehmen').warnung,/zweimal/);assert.match(v.optionen.find(x=>x.id==='bereits').was,/Danach zählen S15, S14 für Anna/);
 s.waehle('bereits');assert.deepEqual(s.rest,[452,501]);
});
test('PB3 Entnahme-Zustand mit Darts am Board, wie ihn Autodarts vor fast jedem Wurf meldet, beendet keine Aufnahme',async()=>{
 const s=await start(match());let zustand='Throw';const alt=s.src;s.src=null;
 const {createAutodartsSource}=await import('../tools/autodarts-source.mjs');s.src=createAutodartsSource({uhr:()=>s.t,interval:1e9,fetcher:async()=>({ok:true,json:async()=>({status:zustand,throws:s.liste})})});alt.stop?.();
 const b=async(z,l)=>{zustand=z;await s.board(l,300);};
 await b('Throw',[]);await b('Takeout in progress',[]);await b('Throw',['S17']);await b('Takeout in progress',['S17']);await b('Throw',['S17','S5']);await b('Takeout in progress',['S17','S5']);await b('Takeout',['S17','S5','S1']);await b('Takeout in progress',['S17','S5','S1']);await b('Throw',[]);await b('Throw',['S19']);
 assert.deepEqual(s.treffer,['S17','S5','S1','S19']);assert.deepEqual(s.rest,[478,482]);assert.equal(s.ansicht(),null);
});
const lauf=(...h)=>h.reduce((a,x)=>S.matchAction(a,x.id?{type:'dart',hit:x.h,cameraEvent:JSON.stringify(['autodarts',x.id])}:{type:'dart',hit:x}),S.newMatch({mode:101,start:'straight',end:'straight',legs:{type:'firstTo',n:50},sets:{type:'firstTo',n:1},starter:{policy:'alternate',first:0},seed:1,players:[{name:'Spieler 1',bot:null},{name:'Spieler 2',bot:null}]},['praxistest-1','praxistest-2']));
const leer={ziele:{},antworten:{},ereignisse:[],roh:[],wuerfe:{}};
test('PB4 Nach dem Überwerfen weitergeworfen: im Ergebnis fehlt nichts',()=>{
 const a=lauf('T20','MISS','MISS','MISS','MISS','MISS',{h:'T20',id:'e:1'}),key=P.aufnahmen(a).at(-1).key,at=n=>'2026-12-27T14:02:0'+n+'.000Z';
 const p=P.antworte({...leer,wuerfe:{'e:1':{at:at(2),hit:'T20'}},ereignisse:[4,5].map((n,i)=>({at:at(n),typ:'wertung',art:'nach-zugende',hit:'S17',id:'e:'+(2+i)}))},a,key,{wahr:['T20','S17','S3']});
 const z=P.ergebnis(p,a).zahlen;assert.equal(z.fehlend,0);assert.equal(z.nachEnde,2);assert.equal(z.bestaetigt,1);
 const q=P.ergebnis({...p,ereignisse:[]},a).zahlen;assert.equal(q.fehlend,2,'ohne Beleg aus Autodarts bleibt es ein Fehler');
});
test('PB5 Von Hand eingetragen und gleich danach von Autodarts gemeldet: das Ergebnis nennt die Doppelzählung',()=>{
 const a=lauf({h:'S20',id:'e:1'},'S15','S14',{h:'S15',id:'e:2'},{h:'S14',id:'e:3'}),e=P.ergebnis(leer,a);assert.equal(e.zahlen.handUndAutodarts,2);assert.equal(e.urteil,'auffällig');
 assert.equal(P.ergebnis(leer,lauf({h:'S20',id:'e:1'},'S15','S14',{h:'S15',id:'e:2'},{h:'S1',id:'e:3'})).zahlen.handUndAutodarts,0);assert.equal(P.ergebnis(leer,lauf({h:'S20',id:'e:1'},'MISS','MISS',{h:'S15',id:'e:2'})).zahlen.handUndAutodarts,0);
});

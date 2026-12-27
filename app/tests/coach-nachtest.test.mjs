// Jede Empfehlung nennt Übung, Umfang und den Tag des Nachtests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {coachAnsicht} from '../web/coach-ansicht.mjs';
import * as M from '../modules/src/index.mjs';
const CA=coachAnsicht({esc:x=>String(x),btn:(a,t)=>'['+a+'|'+t+']',card:(t,b)=>t+b});
const einheit=(tag,treffer)=>{let s=M.createSession('segment',{id:'s'+tag,playerId:'ich',startedAt:tag+'T10:00:00.000Z',options:{target:'D16',limit:30}});for(let i=0;i<30;i++)s=M.recordDart(s,i<treffer?'D16':'S16');return {...s,endedAt:tag+'T10:10:00.000Z'};};
const training=['2026-12-20','2026-12-22','2026-12-24','2026-12-26'].map(t=>einheit(t,6));
const k=M.uebungsKennzahlen({training},{playerId:'ich',asOf:'2026-12-27T12:00:00.000Z',ziele:{'feld|D16':30}});
test('Ohne Plan: Messwert, Ziel, Übung mit Umfang und Datum des Nachtests',()=>{
 const v=M.empfehlungen(k)[0];assert.equal(v.nachtest,'2026-12-30');
 const h=CA.ohnePlan(v,k);for(const w of ['24 von 120','20 %','30 %','D16 · 30 Darts','Am Mi 30.12. wiederholst du denselben Test'])assert.ok(h.includes(w),w+' fehlt in '+h);
});
test('Messaufgabe ohne belegte Schwäche nennt die Übung, verspricht aber keinen Nachtest',()=>{
 const leer=M.uebungsKennzahlen({},{playerId:'ich',asOf:'2026-12-27T12:00:00.000Z'}),h=CA.ohnePlan(M.messaufgaben(leer)[0],leer);assert.ok(h.includes('10 Aufnahmen'));assert.ok(!h.includes('wiederholst'));
});
test('Mit Plan steht der nächste Vergleichstest in der Tageskarte',()=>{
 const b=(id,zweck)=>({id,mode:'segment',options:{target:'D16',limit:30},estimatedMinutes:5,status:'open',zweck,reason:'x'});
 const sessions=[{day:'2026-12-27',phase:'development',blocks:[b('a','haupt')]},{day:'2026-12-29',phase:'development',blocks:[b('b','haupt')]},{day:'2026-12-31',phase:'development',blocks:[b('c','haupt'),b('d','kontrolle')]}];
 const h=CA.heuteKarte({program:{id:'p',schwerpunkt:{titel:'D16',seit:'2026-12-27',text:'x'}},fortschritt:{sessions},naechste:{...b('a','haupt'),tag:'2026-12-27',heute:true},heute:'2026-12-27',tempo:{geschaetzt:true}});
 assert.ok(h.includes('Nächster Vergleichstest: Do 31.12.'),h);
});

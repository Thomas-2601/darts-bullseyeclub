// Texte der Auswertung: „erste Einheit“ und „erstes Spiel“ stehen nur da, wenn es wirklich nichts Früheres gibt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {einheitAnsicht} from '../web/einheit-ansicht.mjs';
const EA=einheitAnsicht({esc:x=>String(x),card:(t,h)=>t+h,CH:{lineChart:()=>''},TK:{},TK_START:{}}),alt=[{id:'a',t:'2026-10-04T18:00:00Z',n:60,wert:30}];
test('Lange Pause: kein erstes Mal, sondern der Tag der letzten Einheit oder des letzten Spiels',()=>{
 const spiel=reihe=>EA.spielVergleich({vergleich:null,reihe},'501 mit Double Out'),einheit=reihe=>EA.verlauf({mass:{einheit:'%'},vergleich:null,verlauf:null,reihe});
 assert.match(spiel([]),/erstes Spiel dieser Art/);assert.match(spiel(alt),/kein gleiches Spiel \(501 mit Double Out\), das letzte war am 04\.10\.2026/);assert.doesNotMatch(spiel(alt),/erstes/);
 assert.match(einheit([]),/erste Einheit dieser Art/);assert.match(einheit(alt),/keine gleiche Einheit, die letzte war am 04\.10\.2026/);assert.doesNotMatch(einheit(alt),/erste /);
});

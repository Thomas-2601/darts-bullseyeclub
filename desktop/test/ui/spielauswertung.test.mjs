// Auswertung nach Spielen in der echten Oberfläche mit simuliertem Board. Alle Spieler und Würfe sind erzeugt.
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import {browser} from './stand.mjs';
import {match,start,mensch} from './helfer.mjs';
import * as V from '../../../app/web/modes.mjs';
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const hat=(s,w)=>s.warte("document.querySelector('#app').innerText.includes("+JSON.stringify(w)+")",w),punkte=s=>s.js("document.querySelectorAll('.ea-paar figure:first-child circle.tk-p').length");
const F={S20:[2,130],T20:[0,103],S1:[40,123],S5:[-40,123],D1:[51,158],S19:[-40,-123]},d=n=>({segment:{name:n},coords:{x:F[n][0],y:F[n][1]}});
const wurf=async(a,...l)=>{for(let i=1;i<=l.length;i++)await a.board(l.slice(0,i).map(d));await a.board([]);};
test('Spiele',{concurrency:2},async t=>{await Promise.all([
 t.test('X01: Trefferbild und Zahlen live, am Ende und im gespeicherten Bericht, je Person',{timeout:60000},async t=>{
  const {a,s}=await start(B,t,match({mode:101}));await s.aktion('ansicht:analyse');
  await wurf(a,'S20','S20','S1');await wurf(a,'S19','S19','S19');await hat(s,'Getroffene Zahlen');assert.equal(await punkte(s),3,'nur die Darts von Anna');
  await wurf(a,'S20','S5','S5');await wurf(a,'S5','S5','S5');await wurf(a,'S20','S5','S1');await wurf(a,'S5','S5','S5');await wurf(a,'S1','S1','D1');
  await hat(s,'Match beendet');for(const w of ['Trefferkarte','Heatmap','Getroffene Zahlen','Gegenüber früher','erstes Spiel dieser Art (101 mit Double Out)','Restverlauf'])await hat(s,w);assert.equal(await punkte(s),12);
  await s.aktion('bericht-wer:1');await s.warte("document.querySelector('.ea-felder li b').innerText==='5'",'Zahlen von Ben');assert.equal(await punkte(s),9);assert.ok(await s.js("document.activeElement.dataset.action==='bericht-wer:1'"),'Fokus bleibt auf der Wahl');
  await s.aktion('finish-match');await s.warte("!JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active");await s.js("location.hash='stats'");await s.warte("!!document.querySelector('#alter-bericht .ea-paar')",'Trefferbild im gespeicherten Bericht');assert.equal(await punkte(s),12);assert.deepEqual(s.fehler,[]);
 }),
 t.test('Cricket: Trefferbild live, kein erfundener Vergleich, schmales Fenster ohne Überbreite',{timeout:60000},async t=>{
  const c=V.newMode({id:'c1',game:'cricket-standard',players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5}),{a,s}=await start(B,t,c,{fenster:{breite:390,hoehe:844}});await s.aktion('ansicht:analyse');
  await wurf(a,'T20','S20','S1');await wurf(a,'S19','S19','S19');await hat(s,'Getroffene Zahlen');assert.equal(await punkte(s),3);const x=await s.text('#app');assert.ok(!x.includes('Gegenüber früher')&&!x.includes('Zielversuch'));
  assert.ok(await s.js('document.documentElement.scrollWidth<=innerWidth'),'keine Überbreite');assert.deepEqual(s.fehler,[]);
 })]);});

// Auswertung nach Spielen in der echten Oberfläche mit simuliertem Board. Alle Spieler und Würfe sind erzeugt.
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import {browser} from './stand.mjs';
import {match,start,mensch} from './helfer.mjs';
import * as V from '../../../app/web/modes.mjs';
import * as T from '../../../app/web/team-match.mjs';
import * as M from '../../../app/modules/src/index.mjs';
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const hat=(s,w)=>s.warte("document.querySelector('#app').innerText.includes("+JSON.stringify(w)+")",w),punkte=s=>s.js("document.querySelectorAll('.ea-paar figure:first-child circle.tk-p').length");
const bild=async(s,n)=>{if(process.env.BILDER){await s.bild(process.env.BILDER+'/'+n+'.png',true);}};
const F={S20:[2,130],T20:[0,103],S1:[40,123],S5:[-40,123],D1:[51,158],S19:[-40,-123]},d=n=>({segment:{name:n},coords:{x:F[n][0],y:F[n][1]}});
const wurf=async(a,...l)=>{for(let i=1;i<=l.length;i++)await a.board(l.slice(0,i).map(d));await a.board([]);};
const ende=(id,tage,n)=>{const t=new Date(Date.now()-tage*864e5).toISOString();return M.completeSession({...M.createSession('jdc-challenge',{id,playerId:'ich',startedAt:t}),events:M.JDC_ZIELE.map((z,i)=>({hit:i<n?typeof z==='number'?'S'+z:z:'MISS'}))},t);};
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
  await wurf(a,'T20','S20','S1');await wurf(a,'S19','S19','S19');await hat(s,'Getroffene Zahlen');assert.equal(await punkte(s),3);await bild(s,'cricket-live');const x=await s.text('#app');assert.ok(!x.includes('Gegenüber früher')&&!x.includes('Zielversuch'));
  assert.ok(await s.js('document.documentElement.scrollWidth<=innerWidth'),'keine Überbreite');assert.deepEqual(s.fehler,[]);
 }),
 t.test('Doppel: jeder Mitspieler mit eigenen Darts, live, am Ende und gespeichert',{timeout:60000},async t=>{
  const freunde=[['v','Ben'],['c','Cora'],['d','Dirk']].map(([id,name])=>({id,name})),team=T.newTeam({id:'t1',teams:[{name:'Team A',players:['Anna','Ben']},{name:'Team B',players:['Cora','Dirk']}],playerIds:['ich','v','c','d'],options:{mode:101,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},seed:3}}),{a,s}=await start(B,t,team,{extra:{friends:freunde}}),erste=()=>s.js("document.querySelector('.ea-felder li b').innerText");await s.aktion('ansicht:analyse');
  await wurf(a,'S20','S20','S19');await hat(s,'Getroffene Zahlen');assert.equal(await punkte(s),3);await wurf(a,'S5','S5','S5');await wurf(a,'S20','S5','S5');assert.equal(await punkte(s),3,'Darts von Ben zählen nicht bei Anna');
  await wurf(a,'S1','S1','S1');await wurf(a,'S5','S5','D1');await s.warte("!!document.querySelector('[data-action=finish-team]')",'Doppel beendet');
  await hat(s,'Getroffene Zahlen');assert.equal(await punkte(s),6);await bild(s,'doppel-ende');await s.aktion('bericht-wer:1');await s.warte("document.querySelectorAll('.ea-paar figure:first-child circle.tk-p').length===3",'Darts von Ben');
  await s.aktion('finish-team');await s.warte("!JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active");await s.js("location.hash='play'");await s.warte("!!document.querySelector('#andere-spiele')");await s.js("document.querySelector('#andere-spiele').open=true");await s.aktion('anderes-spiel:t1');await s.warte("!!document.querySelector('#alter-bericht .ea-paar')",'Auswertung des gespeicherten Doppels');
  assert.equal(await punkte(s),6);await s.aktion('bericht-wer:2');assert.equal(await erste(),'5');await bild(s,'doppel-gespeichert');await s.aktion('anderes-spiel:t1');await s.warte("!document.querySelector('#alter-bericht')");assert.deepEqual(s.fehler,[]);
 }),
 t.test('Partyspiele: Auswahl, Würfe über das Board, Rauswurf, Korrektur und Speichern',{timeout:60000},async t=>{
  const {a,s}=await start(B,t,null,{hash:'play'});await s.aktion('vb:familie:party');await hat(s,'Von 0 auf genau 301');await bild(s,'party-auswahl');
  await s.aktion('vb:spiel:golf9');await hat(s,'Golf · 9 Löcher starten');await hat(s,'Wenigste Schläge gewinnen');
  await s.aktion('vb:spiel:gotcha');await s.aktion('vb:wer:freunde');await s.js("document.querySelector('.vb-chip[aria-pressed=false]')?.click()");await s.warte("!document.querySelector('.vb-los').disabled",'Gotcha startbar');await s.klick('.vb-los');await hat(s,'Genau 301 gewinnt');
  const stand=(...l)=>s.warte("[...document.querySelectorAll('.scoreboard .big')].map(e=>e.innerText).join()==="+JSON.stringify(l.join()),'Stand '+l);
  await wurf(a,'S20','S5','S5');await stand(30,0);await hat(s,'D15 wirft');await wurf(a,'S20','S5','S5');await stand(0,30);await hat(s,'zurück auf 0');await bild(s,'gotcha');
  await s.klick('.sp-letzte [data-action="wk:5"]');await s.warte("document.querySelector('#korrektur').open");await s.klick('.kor-nah [data-action="kf:S20"]');await s.aktion('kor-ja');await stand(30,45);const db=await s.db();assert.equal(db.active.actions.length,6);assert.deepEqual(s.fehler,[]);
 }),
 t.test('Golf: Doppel beendet das Loch, Ergebnis mit Trefferbild, gespeichert',{timeout:60000},async t=>{
  let g=V.newMode({id:'g1',game:'golf9',players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5});for(let i=1;i<=8;i++)for(const hit of ['D'+i,'S'+i,'S'+i,'S'+i])g=V.modeAction(g,{type:'dart',hit});
  const {a,s}=await start(B,t,g);await hat(s,'Loch 9 / 9');if(process.env.BILDER)await new Promise(r=>setTimeout(r,600));await bild(s,'golf');await wurf(a,'S1','S5','S1');await hat(s,'Ben am Wurf');await wurf(a,'S5','S5','S5');await s.warte("!!document.querySelector('[data-action=finish-mode]')",'Golf beendet');await hat(s,'Getroffene Zahlen');await bild(s,'golf-ende');
  await s.aktion('finish-mode');await s.warte("!JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active");const r=(await s.db()).modeMatches[0];assert.equal(r.winner,0);assert.deepEqual(r.players.map(p=>p.score),[13,37]);
  await s.js("location.hash='play'");await s.warte("!!document.querySelector('#andere-spiele')");await s.js("document.querySelector('#andere-spiele').open=true");await hat(s,'Golf');await s.aktion('anderes-spiel:g1');await s.warte("!!document.querySelector('#alter-bericht')",'gespeichertes Golf');assert.deepEqual(s.fehler,[]);
 }),
 t.test('Gespeichertes Cricket: Trefferbild je Person, ohne Positionen ein klarer Hinweis',{timeout:60000},async t=>{
  let c=V.newMode({id:'c2',game:'cricket-standard',players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5});const zug=(...l)=>{for(const hit of l)c=V.modeAction(c,{type:'dart',hit});};
  for(const n of ['T20','T19','T18','T17','T16','T15']){zug(n,'S20','S20');if(V.replayMode(c).finished)break;zug('S1','S1','MISS');}zug('DB','DB');assert.ok(V.replayMode(c).finished,'erzeugtes Spiel ist beendet');
  const fertig=V.finishMode({active:c,modeMatches:[]},new Date(Date.now()-864e5).toISOString()).modeMatches,{s}=await start(B,t,null,{hash:'play',extra:{modeMatches:fertig}});
  await s.js("document.querySelector('#andere-spiele').open=true");await s.aktion('anderes-spiel:c2');await hat(s,'braucht es Positionen aus Autodarts');await hat(s,'Getroffene Zahlen');assert.equal(await s.js("document.querySelector('.ea-felder li b').innerText"),'20');await s.aktion('bericht-wer:1');await s.warte("document.querySelector('.ea-felder li b').innerText==='1'",'Zahlen von Ben');assert.deepEqual(s.fehler,[]);
 }),
 t.test('JDC Challenge: Hinweise, 57 Darts, Ergebnis mit Vergleich zum Bestwert',{timeout:60000},async t=>{
  const {a,s}=await start(B,t,null,{hash:'training'});await s.aktion('train-setup:jdc-challenge');await s.klick('#training-form button[type=submit]');await hat(s,'S10, D10 und T10: 100 Punkte extra');await hat(s,'0 von 57 Darts');
  await wurf(a,'S20','S20','S20');await hat(s,'3 von 57 Darts');await bild(s,'jdc-live');
 }),
 t.test('JDC Challenge: Ergebnis, Teile und Vergleich zum Bestwert',{timeout:60000},async t=>{
  const session={...M.createSession('jdc-challenge',{id:'j3',playerId:'ich',startedAt:new Date(Date.now()-6e5).toISOString()}),events:M.JDC_ZIELE.slice(0,54).map((n,i)=>({hit:i%3===2?'MISS':typeof n==='number'?'S'+n:n}))},{a,s}=await start(B,t,{kind:'training',session},{extra:{trainingSessionsV1:[ende('j1',9,30),ende('j2',4,20)]}});await hat(s,'54 von 57 Darts');
  await wurf(a,'S20','S20','S20');await hat(s,'Dein Ergebnis');await hat(s,'Neuer Bestwert.');await hat(s,'Teil 2, Doppel');await hat(s,'Trefferkarte');await bild(s,'jdc-ende');assert.deepEqual(s.fehler,[]);
 }),
 t.test('Catch 40: nächster Rest, Punkte und Rechenweg',{timeout:60000},async t=>{
  const {a,s}=await start(B,t,null,{hash:'training'});await s.aktion('train-setup:catch-40');assert.equal(await s.js("document.querySelectorAll('#training-form input').length"),0,'feste Aufgabe, nichts einzustellen');await s.klick('#training-form button[type=submit]');await hat(s,'0 von 40 Versuchen');assert.equal(await s.js("document.querySelector('.sp-training .big').innerText"),'61');
  await wurf(a,'S20','S1','S20');assert.equal(await s.js("document.querySelector('.sp-training .big').innerText"),'20');await bild(s,'catch-live');await wurf(a,'S19');await s.warte("document.querySelector('.sp-training .big').innerText==='62'",'nächster Rest');await hat(s,'1 von 40 Versuchen');assert.deepEqual(s.fehler,[]);
 })]);});

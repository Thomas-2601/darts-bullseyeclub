// Spieleabend in der echten Oberfläche mit simuliertem Board: Warteliste, früheres Leg, Spielende, Bestenliste, gemeinsame Filter. Alle Spieler und Würfe sind erzeugt.
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import {browser} from './stand.mjs';
import {match,start,mensch} from './helfer.mjs';
import * as S from '../../../app/web/store.mjs';
import * as V from '../../../app/web/modes.mjs';
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const hat=(s,w)=>s.warte("document.querySelector('#app').innerText.includes("+JSON.stringify(w)+")",w),bild=async(s,n,ganz=false)=>{if(process.env.BILDER){await new Promise(r=>setTimeout(r,1000));await s.bild(process.env.BILDER+'/'+n+'.png',ganz);}};
const wurf=async(a,...l)=>{for(let i=1;i<=l.length;i++)await a.board(l.slice(0,i));await a.board([]);},seite=(s,h)=>s.js('location.hash='+JSON.stringify(h)).then(()=>s.warte("document.body.dataset.page==="+JSON.stringify(h),h));
const setze=(s,sel,v)=>s.js("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}));})()"),wert=(s,sel)=>s.js("document.querySelector("+JSON.stringify(sel)+")?.value");
const sichtbar=(s,akt)=>s.js("(()=>{const r=document.querySelector('[data-action="+JSON.stringify(akt)+"]').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;})()"),los=s=>s.js("document.querySelector('.vb-los').click()");
const friends=[{id:'v',name:'Ben'},{id:'c',name:'Cora'},{id:'d',name:'Dirk'}],regeln={matchDefaults:{mode:101,start:'straight',end:'double',legs:1,sets:1,starter:'alternate'}},fenster={breite:1366,hoehe:768};
function solo(hits,id,date){let a={...match({mode:101,players:[mensch('Anna')]},['ich'],[mensch('Anna')]),id};for(const hit of hits)a=S.matchAction(a,{type:'dart',hit});return S.finishMatch({...S.fresh(),active:a},date).matches[0];}
test('Spieleabend',{concurrency:3},async t=>{await Promise.all([
 t.test('Warteliste: Gewinner bleibt, der Nächste beginnt, auch ohne das eigene Profil',{timeout:80000},async t=>{
  const {a,s}=await start(B,t,null,{hash:'play',extra:{friends,...regeln},ls:{'bullseyeclub.vorbereitung.ich':JSON.stringify({wer:'freunde',freunde:['v']})},fenster});
  await s.js("document.querySelector('.warteliste').open=true");await s.klick('[data-action="warte:dazu:c"]');await hat(s,'Warteliste (1)');await s.klick('[data-action="warte:dazu:d"]');await hat(s,'Warteliste (2)');await bild(s,'warteliste',true);
  await s.klick('[data-action="warte:hoch:d"]');await s.warte("document.querySelector('.warteliste li span').innerText==='Dirk'");await s.klick('[data-action="warte:hoch:c"]');await s.warte("document.querySelector('.warteliste li span').innerText==='Cora'");
  await los(s);await hat(s,'Anna am Wurf');await wurf(a,'T20','S1','D20');await hat(s,'Als Nächstes: Cora gegen Anna.');await hat(s,'Danach: Dirk, Ben.');for(const k of ['warte-weiter','finish-match','revanche'])assert.ok(await sichtbar(s,k),k+' ohne Scrollen');await bild(s,'ende-warteliste');
  await s.js("(()=>{const b=document.querySelector('[data-action=warte-weiter]');b.click();b.click();})()");await hat(s,'Cora am Wurf');let d=await s.db();assert.equal(d.matches.length,1);assert.deepEqual(d.active.playerIds,['c','ich']);
  await wurf(a,'T20','S1','D20');await hat(s,'Als Nächstes: Dirk gegen Cora.');await s.klick('[data-action="warte-weiter"]');await hat(s,'Dirk am Wurf');
  await wurf(a,'T20','S1','D20');await hat(s,'Als Nächstes: Ben gegen Dirk.');assert.ok(!(await s.text('#app')).includes('Persönliche Matchanalyse'),'keine fremde Analyse ohne eigenes Profil');await s.klick('[data-action="finish-match"]');await s.warte("document.body.dataset.page==='stats'");
  d=await s.db();assert.deepEqual(d.matches.map(m=>[m.playerIds.join(),m.record.winner]),[['v','ich'].reverse(),['c','ich'],['d','c']].map(x=>[x.join(),0]));assert.equal(d.active,null);await seite(s,'club');await seite(s,'home');assert.deepEqual(s.fehler,[]);
 }),
 t.test('Früheres Leg: Vergleich je Aufnahme, Ergebnis, TV-Ansicht und Neuladen',{timeout:80000},async t=>{
  const matches=[solo(['S20','S20','S20','S1','D20'],'alt1','2026-12-20T18:00:00.000Z'),solo(['S20','S20','S20','S1','MISS','MISS','D20'],'alt2','2026-12-22T18:00:00.000Z')];
  const {a,s}=await start(B,t,null,{hash:'play',extra:{friends,matches,...regeln},ls:{'bullseyeclub.vorbereitung.ich':JSON.stringify({wer:'allein'})},fenster});
  await hat(s,'Bestes · 5 Darts');await hat(s,'Letztes · 7 Darts');await s.klick('[data-action="vb:geist:bestes"]');await hat(s,'Dein Leg vom 20.12.2026 läuft mit');await bild(s,'frueheres-leg-wahl',true);await los(s);
  await hat(s,'brauchte 5 Darts');await hat(s,'Erste Aufnahme damals: 60');await wurf(a,'T20','S1','MISS');await hat(s,'1 Punkt vorn');await hat(s,'Damals Rest 41 nach 1 Aufnahme, danach 41 Punkte');await bild(s,'frueheres-leg');
  await s.neuLaden();await hat(s,'1 Punkt vorn');await s.aktion('ansicht:tv');await s.warte("!!document.querySelector('.v-tv .geist')");assert.ok(await s.js("(()=>{const r=document.querySelector('.geist').getBoundingClientRect(),q=document.querySelector('.scoreboard .big').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&q.bottom<=innerHeight;})()"),'Vergleich und Punktestand ohne Scrollen');await bild(s,'frueheres-leg-tv');await s.aktion('ansicht:standard');
  await wurf(a,'D20');await hat(s,'1 Dart schneller als damals');await hat(s,'Heute 4 Darts, damals 5');await bild(s,'frueheres-leg-ende');await s.klick('[data-action="revanche"]');await hat(s,'brauchte 5 Darts');
  const d=await s.db();assert.equal(d.matches.length,3);assert.equal('geist' in d.matches[2],false);assert.deepEqual(s.fehler,[]);
 }),
 t.test('Golf: Revanche, danach Bestenliste mit Siegen und Bestwert',{timeout:80000},async t=>{
  let g=V.newMode({id:'g1',game:'golf9',players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5});for(let i=1;i<=8;i++)for(const hit of ['D'+i,'S'+i,'S'+i,'S'+i])g=V.modeAction(g,{type:'dart',hit});
  const {a,s}=await start(B,t,g,{extra:{friends},fenster});await hat(s,'Loch 9 / 9');await wurf(a,'D9');await hat(s,'Ben am Wurf');await wurf(a,'S5','S5','S5');await s.warte("!!document.querySelector('[data-action=finish-mode]')");for(const k of ['finish-mode','revanche'])assert.ok(await sichtbar(s,k),k+' ohne Scrollen');await bild(s,'golf-ende');
  await s.klick('[data-action="revanche"]');await hat(s,'Ben am Wurf');let d=await s.db();assert.deepEqual([d.modeMatches.length,d.active.playerIds.join(),d.active.game],[1,'v,ich','golf9']);
  await seite(s,'club');await hat(s,'Golf · 9 Löcher');const z=await s.js("[...document.querySelectorAll('.bestenliste tr')].slice(1).map(r=>[...r.cells].map(c=>c.innerText.trim()))");assert.deepEqual(z.map(r=>r.slice(0,3)),[['1','Anna','1 von 1'],['2','Ben','0 von 1']]);assert.ok(z[0][3].startsWith('9 Schläge')&&z[1][3].startsWith('37 Schläge'),JSON.stringify(z));await bild(s,'bestenliste',true);assert.deepEqual(s.fehler,[]);
 }),
 t.test('Gemeinsame Filter über drei Seiten, restliche Trainingszeit auf der Startseite',{timeout:80000},async t=>{
  const {s}=await start(B,t,null,{hash:'home',extra:{friends,matches:[solo(['T20','S1','D20'],'alt1',new Date(Date.now()-864e5).toISOString())]},fenster});await hat(s,'Heute noch etwa 18 min');await hat(s,'für 3 Übungen');await bild(s,'start');
  await seite(s,'stats');await setze(s,'[data-an=tage]','90');await seite(s,'camera');await s.warte("document.querySelector('[data-tk=tage]')?.value==='90'",'Trefferbild 90 Tage');await seite(s,'level');await s.warte("document.querySelector('[data-ls=zeit]')?.value==='90'",'Leistungscenter 90 Tage');
  await setze(s,'[data-ls=zeit]','alles');await seite(s,'stats');assert.equal(await wert(s,'[data-an=tage]'),'0');await setze(s,'[data-an=spieler]','v');await setze(s,'[data-an=quelle]','match');assert.equal(await wert(s,'#stat-player'),'v');
  await seite(s,'camera');assert.deepEqual([await wert(s,'[data-tk=spieler]'),await wert(s,'[data-tk=quelle]')],['v','match']);await seite(s,'level');await hat(s,'zeigt immer dein eigenes Profil: Anna');await seite(s,'stats');await s.aktion('an-weg');await seite(s,'level');assert.equal(await wert(s,'[data-ls=zeit]'),'30');assert.ok(!(await s.text('#app')).includes('zeigt immer dein eigenes Profil'));assert.deepEqual(s.fehler,[]);
 })
,
 t.test('Handybreite: Vergleich, Spielende und Warteliste ohne Überlauf',{timeout:80000},async t=>{
  const passt=async(s,w)=>assert.ok(await s.js('document.documentElement.scrollWidth<=innerWidth'),w+': nichts ragt heraus'),lang={id:'c',name:'Maximiliane Oberhuber-Lindenthal'};
  const {a,s}=await start(B,t,null,{hash:'play',extra:{friends:[friends[0],lang],...regeln},ls:{'bullseyeclub.vorbereitung.ich':JSON.stringify({wer:'freunde',freunde:['v']})},fenster:{breite:390,hoehe:844}});
  await s.js("document.querySelector('.warteliste').open=true");await s.aktion('warte:dazu:c');await hat(s,'Warteliste (1)');await passt(s,'Warteliste');await bild(s,'handy-warteliste',true);await los(s);await hat(s,'Anna am Wurf');await wurf(a,'T20','S1','D20');await hat(s,'Als Nächstes');await passt(s,'Spielende');assert.ok(await sichtbar(s,'warte-weiter'),'nächste Runde ohne Scrollen');await bild(s,'handy-ende');
  await seite(s,'club');await passt(s,'Rangliste');assert.deepEqual(s.fehler,[]);
 })
])});

// Leistungsansicht in der echten Oberfläche: alle Bereiche, Zeiträume, Anteile, Übungsstart, Neustart. Alle Daten sind künstlich.
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import {browser,pause} from './stand.mjs';
import * as H from './helfer.mjs';
import {kuenstlich} from '../../../app/tests/kuenstlich.mjs';
import {LEISTUNG_TABS,ZEITRAEUME} from '../../../app/web/leistung-ansicht.mjs';
const nur=process.env.NUR,DB="JSON.parse(localStorage.getItem('darts-tracker-next-v1'))";
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const bild=(s,n)=>process.env.BILDER?s.bild(process.env.BILDER+'/'+n+'.png',!!process.env.GANZ):null;
const setze=(s,sel,v)=>s.js("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");e.value="+JSON.stringify(String(v))+";e.dispatchEvent(new Event('change',{bubbles:true}));})()"),app=(s,w)=>s.warte("document.querySelector('#app').innerText.includes("+JSON.stringify(w)+")",w);
const sauber=async(s,wo)=>{const t=await s.js("document.querySelector('#app').innerText");for(const x of ['NaN','undefined','null','Infinity','[object'])assert.ok(!t.includes(x),wo+': '+x);assert.ok(await s.js("document.documentElement.scrollWidth<=innerWidth+1"),wo+' läuft seitlich über');};
test('Leistungsansicht',{concurrency:3},async T=>{
 const fall=(name,fn)=>{if(!nur||name.includes(nur))return T.test(name,{timeout:90000},fn);};
 await Promise.all([
 fall('Alle Bereiche und Zeiträume mit zwölf Wochen Daten',async t=>{
  const k=kuenstlich({}),{s}=await H.start(B,t,null,{hash:'level',extra:{trainingSessionsV1:k.training,matches:k.matches},ls:{'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(k.wuerfe)}});
  await app(s,'Scoring-Average');await pause(400);
  for(const [id] of LEISTUNG_TABS){await s.aktion('ls-tab:'+id);await s.warte("document.querySelector('[data-action=\"ls-tab:"+id+"\"]').getAttribute('aria-pressed')==='true'");await pause(250);await sauber(s,id);await bild(s,'leistung-'+id);}
  for(const [z] of ZEITRAEUME.filter(x=>x[0]!=='programm')){await setze(s,'[data-ls=zeit]',z);for(const id of ['ueberblick','scoring','doppel','phasen']){await s.aktion('ls-tab:'+id);await sauber(s,z+' '+id);}}
  await s.aktion('ls-tab:doppel');await setze(s,'[data-ls=doppel]','D8');await app(s,'30 Darts auf D8');
  // Von der Kennzahl zu den Würfen und zur Einheit
  await s.klick('[data-action="tk-ziel:D8"]');await s.warte("location.hash.includes('camera')&&document.querySelector('[data-tk=ziel]').value==='D8'",'Trefferbild D8');
  await s.js("location.hash='level'");await app(s,'Dein Leistungscenter');await s.aktion('ls-tab:scoring');await s.js("document.querySelector('.ls-basis').open=true");await s.klick('.ls-basis [data-action^="tk-einheit:"]');await s.warte("location.hash.includes('camera')");
  assert.deepEqual(s.fehler,[]);
 }),
 fall('Leeres Profil: klare Hinweise, keine erfundenen Werte',async t=>{
  const {s}=await H.start(B,t,null,{hash:'level'});await app(s,'Dein Leistungscenter');await pause(500);
  for(const [id] of LEISTUNG_TABS){await s.aktion('ls-tab:'+id);await sauber(s,'leer '+id);await bild(s,'leer-'+id);}
  await s.aktion('ls-tab:scoring');await app(s,'Noch keine Einheiten mit festem Scoringziel');assert.deepEqual(s.fehler,[]);
 }),
 fall('Anteile ändern, Plan übernimmt sie, Neustart behält sie, Übungen starten mit eigenen Zielen',async t=>{
  const k=kuenstlich({tage:40,partien:8}),{s}=await H.start(B,t,null,{hash:'program',extra:{trainingSessionsV1:k.training,matches:k.matches},ls:{'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(k.wuerfe)}});
  await s.warte("document.querySelector('#program-form')");await s.js("document.querySelector('#program-form').requestSubmit()");await s.warte(DB+".trainingPrograms?.length===1",'Plan');
  await s.js("location.hash='level'");await app(s,'Dein Leistungscenter');await s.aktion('ls-tab:training');await app(s,'Deine Trainingsanteile');
  const summe=()=>s.js("(()=>{const p="+DB+".trainingPrograms[0],m={};for(const t of p.sessions.filter(x=>x.phase==='development'))for(const b of t.blocks)if(b.kategorie)m[b.kategorie]=(m[b.kategorie]??0)+b.estimatedMinutes;const g=Object.values(m).reduce((a,b)=>a+b,0);return Math.round(100*m.scoring/g);})()");
  const vorher=await summe();assert.ok(vorher>=50&&vorher<=70,'Scoringanteil '+vorher);
  await setze(s,'#gewicht-form [name=scoring]',30);await setze(s,'#gewicht-form [name=doppel]',30);await s.js("document.querySelector('#gewicht-form').requestSubmit()");await s.warte("document.body.innerText.includes('100')");assert.equal(await s.js(DB+".trainingsgewichte?.ich?.aktuell?.scoring??60"),60,'Summe 75 wird abgelehnt');
  await setze(s,'#gewicht-form [name=scoring]',30);await setze(s,'#gewicht-form [name=doppel]',50);await setze(s,'#gewicht-form [name=checkout]',20);await s.js("document.querySelector('#gewicht-form').requestSubmit()");await s.warte(DB+".trainingsgewichte?.ich?.aktuell.doppel===50",'gespeichert');
  const nachher=await summe();assert.ok(nachher<vorher-10,vorher+' → '+nachher);await pause(300);await bild(s,'anteile-eigene');
  await s.neuLaden();await s.aktion('ls-tab:training');assert.equal(await s.js("document.querySelector('#gewicht-form [name=doppel]').value"),'50');
  await s.aktion('ls-tab:scoring');await setze(s,'[data-ls=ziel]','T19');await s.warte(DB+".scoringziel?.ich==='T19'");
  await s.aktion('ls-uebung:mindest');await s.warte(DB+".active?.session.mode==='ton-hunt'");const ziel=await s.js(DB+".active.session.config.threshold");assert.ok(ziel>=20&&ziel<=100&&ziel%5===0,'Schwelle '+ziel);assert.deepEqual(s.fehler,[]);
 }),
 fall('20 gegen 19: Ziel wechselt sichtbar je Aufnahme',async t=>{
  const {a,s}=await H.start(B,t,null,{hash:'level'});await s.aktion('ls-tab:scoring');await s.aktion('ls-uebung:duell');await s.warte(DB+".active?.session.mode==='scoring-duel'");await app(s,'T20');await pause(300);await bild(s,'duell-t20');
  const {dart}=await import('./stand.mjs');await a.board([dart('T20'),dart('S20'),dart('S5')]);await s.warte(DB+".active.session.events.length===3",'drei Darts');await a.board([]);await app(s,'T19');await pause(300);await bild(s,'duell-t19');assert.deepEqual(s.fehler,[]);
 })]);
});

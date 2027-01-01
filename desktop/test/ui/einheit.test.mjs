// Übung vom Einwerfen bis zur Auswertung in der echten Oberfläche mit simuliertem Board. Alle Spieler und Würfe sind erzeugt.
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import {browser,pause} from './stand.mjs';
import {match,start} from './helfer.mjs';
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const hat=(s,w)=>s.warte("document.querySelector('#app').innerText.includes("+JSON.stringify(w)+")",w),bild=(s,n)=>process.env.BILDER?pause(700).then(()=>s.bild(process.env.BILDER+'/einheit-'+n+'.png',true)):null;
const S20={segment:{name:'S20'},coords:{x:2,y:130}},S1={segment:{name:'S1'},coords:{x:40,y:123}},S5={segment:{name:'S5'},coords:{x:-40,y:123}};
const wurf=async(a,l)=>{for(let i=1;i<=l.length;i++)await a.board(l.slice(0,i));await a.board([]);};
test('Korrektur sofort nach dem Schließen wieder geöffnet: bleibt offen',{timeout:40000},async t=>{
 const {a,s}=await start(B,t,match()),k=x=>`document.querySelector('${x}').click();`,wurf='.sp-wurf [data-action="wk:0"]',nein='[data-action="kor-nein"]';await a.board(['S20']);await s.klick(wurf);await s.warte("document.querySelector('#korrektur').open");
 await s.js(k(nein)+k(wurf));await pause(300);assert.equal(await s.js("document.querySelector('#korrektur').open"),true);await s.aktion('kor-nein');await pause(300);assert.equal(await s.js("document.querySelector('#korrektur').open"),false);assert.deepEqual(s.fehler,[]);
});
const waehle=async(s,n)=>{await s.aktion('train-setup:100-20');await s.aktion('dartzahl:'+n);await s.js("document.querySelector('#training-form').requestSubmit()");};
const archiv=s=>s.js("new Promise(r=>{const o=indexedDB.open('bullseyeclub-wuerfe');o.onsuccess=()=>{const q=o.result.transaction('wuerfe').objectStore('wuerfe').getAll();q.onsuccess=()=>r(q.result);};})");
test('Einheit',{concurrency:2},async t=>{await Promise.all([
 t.test('Einwerfen zählt nicht, Lob nach drei Treffern, Auswertung bleibt am Ende stehen, früher aufhören',{timeout:80000},async t=>{
  const {a,s}=await start(B,t,null,{hash:'training'});await waehle(s,60);await hat(s,'Bist du schon eingeworfen?');await hat(s,'60 Darts auf 20');
  await wurf(a,[S5,S5,S5]);await hat(s,'Zählen deine ersten 3 Darts schon?');await s.aktion('einwerfen-nein');await hat(s,'Diese Darts zählen nicht');
  await wurf(a,[S1,S1,S1]);await s.warte("document.querySelector('.sp-training .big').innerText==='3'",'drei Darts eingeworfen');await s.neuLaden();await hat(s,'Diese Darts zählen nicht');await bild(s,'einwerfen');
  await s.aktion('einwerfen-fertig');await hat(s,'0 von 60 Darts');assert.ok(!(await s.text('#app')).includes('eingeworfen?'));
  await s.aktion('ansicht:analyse');await wurf(a,[S20,S20,S20]);await hat(s,'Gut gemacht! 3 Treffer hintereinander.');await hat(s,'Getroffene Zahlen');await bild(s,'lauf');
  await wurf(a,[S1,S20,S5]);await s.warte("!document.querySelector('.sp-lob')",'Lob endet mit dem Fehlwurf');await wurf(a,[S1,S1,S20]);
  await s.aktion('frueher-beenden');await hat(s,'Training beendet');for(const w of ['Trefferkarte','Heatmap','Streuung und Tendenz','5 von 9','Verbesserung und Verlauf','erste Einheit dieser Art'])await hat(s,w);
  assert.equal(await s.js("document.querySelectorAll('.ea-paar figure:first-child circle.tk-p').length"),9,'jeder Dart auf der Karte');await bild(s,'ende');
  for(const v of ['standard','fokus','tv']){await s.aktion('ansicht:'+v);await hat(s,'Heatmap');}
  await s.aktion('weiterwerfen');await hat(s,'9 von 60 Darts');await s.aktion('frueher-beenden');await s.aktion('finish-training');await s.warte("!JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active");
  const d=await s.db(),e=d.trainingSessionsV1;assert.equal(e.length,1);assert.deepEqual(e[0].config,{limit:9,target:20});assert.equal(e[0].events.length,9);
  await s.warte("document.querySelector('.ea-ganz')",'ganze Auswertung nach dem Speichern');
  const r=await archiv(s);assert.equal(r.filter(x=>x.spiel==='einwerfen').length,3);assert.equal(r.filter(x=>x.zurueck).length,3,'vorher geworfene Darts sind herausgenommen');
  await s.js("location.hash='camera'");await hat(s,'9 von 9 Positionen sichtbar');await s.aktion('tk-ansicht:ziel');await hat(s,'9 von 9 Positionen sichtbar');await hat(s,'5 von 9 Zielversuchen');assert.ok(!(await s.text('#app')).includes('Keine Positionen'));
  // Direkt danach fragt die App nicht noch einmal
  await s.js("location.hash='training'");await waehle(s,30);await hat(s,'0 von 30 Darts');assert.ok(!(await s.text('#app')).includes('eingeworfen?'));assert.deepEqual(s.fehler,[]);
 }),
 t.test('Schon eingeworfen: Übung läuft sofort weiter, Lob steigt mit der Serie, schmales Fenster ohne Überbreite',{timeout:60000},async t=>{
  const {a,s}=await start(B,t,null,{hash:'training',fenster:{breite:390,hoehe:844}});await waehle(s,30);await s.aktion('einwerfen-ja');await s.warte("!document.querySelector('.einwurf-frage')");
  await s.aktion('ansicht:analyse');for(let i=0;i<3;i++)await wurf(a,[S20,S20,S20]);await hat(s,'Überragend! 9 Treffer hintereinander.');await s.aktion('frueher-beenden');await hat(s,'Heatmap');
  assert.ok(await s.js('document.documentElement.scrollWidth<=innerWidth'),'keine Überbreite');await bild(s,'schmal');assert.deepEqual(s.fehler,[]);
 })]);});

// Echte Oberfläche von der simulierten Autodarts-Antwort über HTTP bis zum gezeichneten Stand. Start: npm run test:ui
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import * as S from '../../../app/web/store.mjs';
import * as F from '../../../app/web/full-backup.mjs';
import * as M from '../../../app/modules/src/index.mjs';
import {szenen} from '../../../tools/release/szenen.mjs';
import * as V from '../../../app/web/modes.mjs';
import {app,browser,pause,dart} from './stand.mjs';
import * as H from './helfer.mjs';
import {match,mensch,coachBasis} from './helfer.mjs';
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const start=(...x)=>H.start(B,...x);
const x01=(namen,o={})=>match(o,['ich','v','c','d'].slice(0,namen.length),namen.map(mensch));
const nebeneinander={concurrency:6};
test('Oberfläche',nebeneinander,async t=>{
 const teile=[];const fall=(name,fn)=>{if(process.env.NUR&&!name.includes(process.env.NUR))return;teile.push(t.test(name,{timeout:90000},fn));};
 fall('Wurf kommt an, wird gezeichnet, überlebt Neuladen und liegt im Archiv',async t=>{
  const {a,s,punkte}=await start(t,match());
  await a.board(['T20']);await punkte(441,501);await a.board(['T20','S5','D16']);await punkte(404,501);
  await a.board([],'Takeout');await a.board(['T19']);await punkte(404,444);
  await s.neuLaden();await punkte(404,444);await pause(700);await punkte(404,444);
  const rows=await s.js("new Promise(r=>{const o=indexedDB.open('bullseyeclub-wuerfe');o.onsuccess=()=>{const q=o.result.transaction('wuerfe').objectStore('wuerfe').getAll();q.onsuccess=()=>r(q.result);};})");
  assert.deepEqual(rows.sort((x,y)=>x.t.localeCompare(y.t)||x.dart-y.dart).map(r=>[r.hit,r.spieler,r.art]),[['T20','ich','match'],['S5','ich','match'],['D16','ich','match'],['T19','v','match']]);
  assert.deepEqual(s.fehler,[]);
 });
 fall('Unklarer Ausfall: Klärung sichtbar, Stand unverändert, Neuladen, Doppelklick, richtige Zuordnung',async t=>{
  const {a,s,punkte}=await start(t,match());
  await a.board(['T20']);await punkte(441,501);await a.trenne(2800);a.verbinde();await a.board(['S19','S5']);
  await s.warte("document.querySelector('.klaerung h2')?.innerText.includes('Anna')",'Klärung mit Spieler');await punkte(441,501);
  const text=await s.text('#klaerung');for(const w of ['T20','S19','441','Neue Aufnahme übernehmen','Manuell klären'])assert.ok(text.includes(w),w+' fehlt in: '+text);
  assert.ok((await s.text('#topinfo')).includes('Aufnahme prüfen'));
  await s.js("location.hash='stats'");await s.warte("document.querySelector('#klaerung').innerText.includes('Jetzt klären')");
  await s.neuLaden();await s.js("location.hash='active'");await s.warte("!!document.querySelector('[data-action=\"kl:neue-aufnahme\"]')");
  await s.js("(()=>{const b=document.querySelector('[data-action=\"kl:neue-aufnahme\"]');b.click();b.click();})()");
  await punkte(441,477);await s.warte("!document.querySelector('.klaerung')");assert.deepEqual(s.fehler,[]);
 });
 fall('Gleiche Aufnahme von Anna und Ben, Verbindung beim Ziehen weg: gefragt, beide 404, sechs Darts',async t=>{
  const {a,s,punkte}=await start(t,match()),l=['T20','S5','D16'];await a.board(l);await punkte(404,501);await a.trenne(2800);a.verbinde();await a.board(l.map((h,i)=>dart(h,i,9,-3)));
  await s.warte("document.querySelector('#klaerung').innerText.includes('Wertet T20, S5, D16 für Ben.')",'Frage mit Folge');const k=await s.text('#klaerung');for(const w of ['Anna','Leg 1','Aufnahme 1','am Wurf ist jetzt Ben','neu gemeldet','Ben: 501 → 404','Danach: Anna, Dart 1','Danach: Ben, Dart 1'])assert.ok(k.includes(w),w+' fehlt in: '+k);
  await punkte(404,501);if(process.env.BILDER)await s.bild(process.env.BILDER+'/klaerung-gleich.png');await s.aktion('kl:uebernehmen');await punkte(404,404);await s.neuLaden();await punkte(404,404);
  assert.equal(await s.js("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions.length"),6);await a.board([]);await a.board(['S19']);await punkte(385,404);assert.deepEqual(s.fehler,[]);
 });
 fall('Autodarts mitten in der Aufnahme neu gestartet: Aufnahme geht weiter, S15 und S14 zählen einmal',async t=>{
  const {a,s,punkte}=await start(t,match());await a.board(['S20']);await punkte(481,501);await a.trenne(700);a.setze([]);a.verbinde();await s.warte("document.querySelector('#kl-titel')");await a.board(['S15']);await a.board(['S15','S14']);
  await s.warte("document.querySelector('.kl-seitdem')?.innerText.includes('S14')",'gemeldete Darts');const x=await s.text('#klaerung');assert.ok(x.includes('Danach zählen S15, S14 für Anna'),x);await punkte(481,501);
  await s.js("(()=>{for(const [i,h] of [[0,'S15'],[1,'S14']]){const e=document.querySelector('#kl-feld-'+i);e.value=h;e.dispatchEvent(new Event('change',{bubbles:true}));}})()");await s.warte("document.querySelector('#klaerung').innerText.includes('zählen dann zweimal')",'Warnung');if(process.env.BILDER)await s.bild(process.env.BILDER+'/klaerung-neustart.png');
  await s.klick('[data-action="kl:bereits"]');await punkte(452,501);assert.equal((await s.db()).active.actions.length,3);assert.deepEqual(s.fehler,[]);
 });
 fall('Zu früh gezogen: fehlenden Dart nachtragen, Auswahl ändert die Vorschau',async t=>{
  const {a,s,punkte}=await start(t,match());
  await a.board(['T20','S5']);await punkte(436,501);await a.board([]);await s.warte("!!document.querySelector('#kl-feld-0')");
  await s.js("(()=>{const e=document.querySelector('#kl-feld-0');e.focus();e.value='D16';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await s.warte("document.querySelector('#klaerung').innerText.includes('436 → 404')",'Vorschau');assert.equal(await s.js("document.activeElement.id"),'kl-feld-0','Fokus bleibt');
  await s.aktion('kl:uebernehmen');await punkte(404,501);
 });
 fall('Andere Seite offen: Würfe und Computerzug laufen weiter, Formular bleibt unberührt',async t=>{
  const {a,s}=await start(t,match({},['ich','bot:3'],[mensch('Anna'),{name:'CPU',bot:3}]));
  await s.js("location.hash='players'");await pause(200);await s.js("(()=>{const e=document.createElement('input');e.id='probe';e.value='halb getippt';document.querySelector('#app').append(e);e.focus();})()");
  await a.board(['T20','S5','S1']);
  await s.warte("(()=>{const x=JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions;return x.filter(a=>a.type==='dart').length===3&&x.some(a=>a.type==='bot');})()",'Computer hat geworfen');
  await a.board([]);await a.board(['T20']);await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions.filter(a=>a.type==='dart').length===4");
  assert.equal(await s.js("document.querySelector('#probe')?.value"),'halb getippt');assert.equal(await s.js("document.activeElement.id"),'probe');
 });
 fall('Trainingsauftrag: Trefferbild wird Aufgabe, Übung mit Autodarts, ehrliches Ergebnis, Neustart, zweites Profil',async t=>{
  const {a,s}=await start(t,null,{hash:'training',...coachBasis(['ich','v'])}),b=async n=>process.env.BILDER?(await pause(700),await s.bild(process.env.BILDER+'/coach-'+n+'.png',n!=='laeuft')):null;
  await s.warte("document.querySelector('.auftrag')",'Auftrag aus vorhandenen Daten');const k=await s.text('.auftrag');for(const w of ['D16','12 von 60 Versuchen getroffen (20 %)','10 mm links vom Ziel','Wirf 30 Darts auf D16'])assert.ok(k.includes(w),w+' fehlt in: '+k);await b('auftrag');
  const id=(await s.db()).trainingsauftraege.ich[0].id;await s.neuLaden();await s.warte("document.querySelector('.auftrag')");assert.deepEqual((await s.db()).trainingsauftraege.ich.map(x=>x.id),[id],'Neustart legt keinen zweiten an');
  await s.klick('[data-action="auftrag-start:'+id+'"]');await s.warte("document.querySelector('.auftrag-laeuft')");
  for(let v=0;v<10;v++){const l=[0,1,2].map(i=>dart(v%3===0&&i===0?'D16':'S16',0,0,0)).map((d,i)=>({...d,coords:{x:-139+(i-1)*7+v%4,y:-98+(i-1)*5}}));for(let i=1;i<=3;i++)await a.board(l.slice(0,i));if(v===4){await s.warte("document.querySelector('.sp-training').innerText.includes('2 von 15')",'15 Darts gezählt');const x=await s.text('.sp-training');assert.ok(/2 von 15/.test(x)&&/13 %/.test(x)&&/15\s*Darts/.test(x),x);await b('laeuft');}await a.board([]);}
  await s.warte("document.querySelector('[data-action=\"finish-training\"]')",'30 Darts gezählt');await s.aktion('finish-training');await s.warte("document.querySelector('.auftrag-nachher')");
  const e=await s.text('.auftrag-nachher');for(const w of ['Diese Einheit: Gruppenmitte','aus 30 Positionen','einzelne Einheit','Zwischenstand','noch 2 weitere Trainingseinheiten'])assert.ok(e.includes(w),w+' fehlt in: '+e);assert.ok(!/Verbesserung bei/.test(e));await b('ergebnis');
  const d=await s.db();assert.equal(d.trainingsauftraege.ich[0].id,id);assert.equal(d.trainingsauftraege.v,undefined);
  await s.js("location.hash='players'");await s.klick('[data-action="profile-switch:v"]');await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).profile.id==='v'");await s.js("location.hash='training'");await s.warte("document.querySelector('.auftrag')?.innerText.includes('Halte die Darts enger zusammen')",'eigener Auftrag für Ben');await b('zweites-profil');
  const c=await s.db();assert.equal(c.trainingsauftraege.ich[0].id,id);assert.equal(c.trainingsauftraege.v[0].art,'streuung');
  const voll=await F.inspectSnapshot(JSON.stringify(await F.makeSnapshot(c)));assert.deepEqual(F.restoreSnapshot(S.fresh(),voll).trainingsauftraege,c.trainingsauftraege);
  assert.deepEqual(s.fehler,[]);
 });
 fall('Praxistest: 50 Darts geführt, Neustart, Ausfall, Datei und Ergebnis',async t=>{
  const a=await app({interval:50,testversion:true});t.after(()=>a.zu());const k=await B.kontext(),s=await k.seite();
  await s.ruf('Page.navigate',{url:a.url+'style.css'});await s.warte("location.pathname.endsWith('style.css')&&document.readyState==='complete'");await s.js("localStorage.setItem('bullseyeclub.welcomed','1')");
  await a.board([]);await s.lade(a.url+'#home');await s.warte("document.querySelector('#app').innerText.includes('Praxistest mit Autodarts')");await s.klick('#app [data-nav="praxistest"]');
  await a.board([],'stopped');await s.warte("document.querySelector('#app').innerText.includes('Drücke in Autodarts auf Start')&&document.querySelector('[data-action=\"praxis:start\"]').disabled",'angehaltenes Board');
  await a.board(['S20','S5']);await s.warte("document.querySelector('#app').innerText.includes('S20, S5')",'Darts am Board sichtbar');if(process.env.BILDER)await s.bild(process.env.BILDER+'/1-start.png',true);
  await s.aktion('praxis:start');await s.warte("document.querySelector('#praxis').innerText.includes('Zieh jetzt die Darts')");
  const zahl="Number(/(\\d+) von 50/.exec(document.querySelector('#praxis').innerText)?.[1]??50)",ziel=k=>s.warte("JSON.parse(localStorage.getItem('bullseyeclub.praxistest')).ziele."+k+"?.ok===true",'Schritt '+k);
  const frage=()=>s.warte("!!document.querySelector('[data-action=\"praxis:ja\"]')||location.hash==='#praxistest'",'Frage');
  const dran=()=>s.warte("import('./wurf-eingang.mjs').then(m=>{const x=JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active;return !x||!m.lage(x).bot;})",'Mensch ist dran');
  const zug=async l=>{await dran();await a.board(l);await frage();if(await s.js('location.hash')==='#praxistest')return;const v=await s.js(zahl);await s.aktion('praxis:ja');await s.warte(zahl+">"+v+"||location.hash==='#praxistest'",'gezählt');await a.board([],'Takeout');};
  await a.board([],'Takeout');await ziel('steckend');assert.equal(await s.js("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions.length"),0);
  await zug(['S20','S20','S20']);await ziel('gleich');await zug(['MISS','S1','S5']);await ziel('daneben');
  if(process.env.BILDER){await dran();await a.board(['T20','T19']);await frage();await s.bild(process.env.BILDER+'/2-frage.png');}
  await zug(['T20','T19']);await ziel('ueberworfen');
  const rest=()=>s.js("import('./wurf-eingang.mjs').then(m=>m.lage(JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active).rest)");
  for(let i=0;i<8&&!await s.js("!!JSON.parse(localStorage.getItem('bullseyeclub.praxistest')).ziele.gewonnen");i++){await dran();const r=await rest();await zug(r<=20?['S'+r]:r<=40?['S20','S'+(r-20)]:r===41?['S20','S20','S1']:['T20','S1','S1']);}
  await ziel('gewonnen');await dran();
  await a.board(['S2']);for(const f of ['S17','S2']){await s.warte("document.querySelector('.sp-wurf [data-action^=\"wk:\"]')?.innerText==='"+(f==='S2'?'S17':'S2')+"'",'Dart sichtbar');await s.klick('.sp-wurf [data-action^="wk:"]');await s.warte("document.querySelector('#korrektur').open");await s.klick('.kor-nah [data-action="kf:'+f+'"]');await s.aktion('kor-ja');await s.warte("!document.querySelector('#korrektur').open");}await ziel('korrektur');
  // „Nein“: was wirklich steckte, wird festgehalten
  await a.board(['S2','S1','S5']);await frage();await s.aktion('praxis:nein');await s.warte("!!document.querySelector('#pt-feld-2')",'Auswahl nach Nein');await s.js("(()=>{const e=document.querySelector('#pt-feld-2');e.value='S12';e.dispatchEvent(new Event('change',{bubbles:true}));})()");if(process.env.BILDER)await s.bild(process.env.BILDER+'/3-nein.png');
  await s.aktion('praxis:so');await s.warte("!document.querySelector('.pt-frage')");await a.board([],'Takeout');
  const M=(name,x,y)=>({segment:{name},coords:{x,y}});await dran();await a.board([M('M20',3,190),M('M5',-60,178),M('Outside',60,178)]);await frage();for(const w of ['M20','M5','M1','Nur die M-Zahl ist falsch'])assert.ok((await s.text('.pt-frage')).includes(w),w);await s.warte("[...document.querySelectorAll('.sp-wurf .f,.sp-letzte .f')].map(e=>e.innerText).join(' ').includes('M20 M5 M1')",'M-Zahlen im Spiel');if(process.env.BILDER)await s.bild(process.env.BILDER+'/6-aussen.png');await s.aktion('praxis:ja');await a.board([],'Takeout');await ziel('aussen');
  await s.warte("document.querySelector('#praxis').innerText.includes('mitten in der Aufnahme neu')");await dran();
  const n="JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions.length",n0=await s.js(n);await a.board(['S1','S2']);await s.warte(n+'==='+(n0+2));await s.js("location.hash='home'");await a.neustart();await s.neuLaden();
  await ziel('neustart');assert.equal(await s.js('location.hash'),'#active','springt zurück ins Spiel');assert.equal(await s.js(n),n0+2);await zug(['S1','S2','S3']);
  await dran();if(process.env.BILDER)await s.bild(process.env.BILDER+'/5-dran.png');await a.board(['S4']);await a.trenne(300);await s.warte("document.querySelector('#praxis').innerText.includes('Starte es jetzt wieder')");a.verbinde();await a.board(['S4'],'stopped');await s.warte("document.querySelector('.pt-dran').innerText.includes('auf Start')",'Hinweis nach Neustart');await a.board(['S4']);await s.warte("document.querySelector('#praxis').innerText.includes('wieder da')");await zug(['S4','S1','S2']);await ziel('ausfall');
  for(let i=0;i<25&&await s.js("location.hash")==='#active';i++)await zug(['S1','S2','S3']);
  await s.warte("document.querySelector('#app').innerText.includes('Ergebnis:')",'Ergebnis');if(process.env.BILDER)await pause(1500);if(process.env.BILDER)await s.bild(process.env.BILDER+'/4-ergebnis.png',true);
  const ordner=path.join(a.dataDir,'praxistest'),l=fs.readdirSync(ordner);assert.equal(l.length,1);const d=JSON.parse(fs.readFileSync(path.join(ordner,l[0]),'utf8'));
  assert.equal(d.urteil,'bestanden',JSON.stringify([d.zahlen,d.schritte,d.sicherung]));assert.ok(d.zahlen.bestaetigt>=50);assert.equal(d.zahlen.feldAutodarts,1);assert.equal(d.zahlen.feldNurBullseye,0);assert.ok(d.sicherung.ok);
  assert.ok((await s.text('#app')).includes(l[0]));assert.equal(await s.js("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active"),null);assert.deepEqual(s.fehler,[]);
 });
 const offen="document.querySelector('#korrektur').open",tippe=async(s,text)=>{for(const c of text){await s.ruf('Input.dispatchKeyEvent',{type:'keyDown',text:c,key:c});await s.ruf('Input.dispatchKeyEvent',{type:'keyUp',key:c});}},taste=async(s,key,code,vk)=>{await s.ruf('Input.dispatchKeyEvent',{type:'rawKeyDown',key,code,windowsVirtualKeyCode:vk});if(key==='Enter')await s.ruf('Input.dispatchKeyEvent',{type:'char',text:'\r',key});await s.ruf('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:vk});};
 fall('Korrektur am angezeigten Dart: Vorschau, Abbrechen, Bestätigen in allen vier Ansichten',async t=>{
  const {a,s,punkte}=await start(t,match());await a.board(['S20']);await punkte(481,501);
  for(const v of ['standard','fokus','tv','analyse']){
   await s.aktion('ansicht:'+v);await s.klick('.sp-wurf [data-action="wk:0"]');await s.warte(offen);await s.klick('.kor-nah [data-action="kf:T20"]');
   await s.warte("document.querySelector('.kor-vorschau').innerText.replace(/\\s+/g,' ').includes('481 → 441')",'Vorschau '+v);const x=await s.text('#korrektur');for(const w of ['Anna','Aufnahme 1','Dart 1','S20','T20','Am Wurf bleibt Anna, Dart 2'])assert.ok(x.includes(w),w+' fehlt: '+x);
   if(process.env.BILDER&&v==='standard')await s.bild(process.env.BILDER+'/korrektur-dialog.png');await punkte(481,501);await s.aktion('kor-nein');await s.warte('!'+offen);await punkte(481,501);
  }
  await s.aktion('ansicht:standard');await s.klick('.sp-wurf [data-action="wk:0"]');await s.klick('.kor-nah [data-action="kf:T20"]');await s.js("(()=>{const b=document.querySelector('[data-action=\"kor-ja\"]');b.click();b.click();})()");await s.warte('!'+offen);await punkte(441,501);
  const d=await s.db();assert.equal(d.active.actions.length,1);assert.equal(d.active.positions[0].unpassend,true,'Stelle im Single passt nicht zum Triple');await a.board(['S20','S5','D16']);await punkte(404,501);await s.neuLaden();await punkte(404,501);
  if(process.env.BILDER){await s.klick('.sp-letzte [data-action="wk:1"]');await s.warte(offen);await s.bild(process.env.BILDER+'/korrektur-letzte.png');await s.aktion('kor-nein');}
  assert.deepEqual(s.fehler,[]);
 });
 fall('Korrektur nur mit der Tastatur, neue Würfe zählen weiter, Autodarts ändert denselben Dart',async t=>{
  const {a,s,punkte}=await start(t,match());await a.board(['S20']);await punkte(481,501);
  await s.js("document.querySelector('.sp-wurf [data-action=\"wk:0\"]').focus()");await taste(s,'Enter','Enter',13);await s.warte(offen);await s.js("document.querySelector('#kor-text').focus()");await tippe(s,'t20');await s.warte("document.querySelector('.kor-vorschau').innerText.includes('441')");
  await a.board(['S20','S5']);await s.warte("document.querySelector('#korrektur').innerText.includes('Inzwischen kam ein weiterer Wurf dazu')",'weiterer Wurf');await s.warte("document.querySelector('.kor-vorschau').innerText.replace(/\\s+/g,' ').includes('476 → 436')");
  assert.equal(await s.js("document.activeElement.id"),'kor-text','Eingabe bleibt im Feld');await taste(s,'Enter','Enter',13);await s.warte('!'+offen);await punkte(436,501);
  await s.js("document.querySelector('.sp-wurf [data-action=\"wk:1\"]').focus()");await taste(s,'Enter','Enter',13);await s.warte(offen);await a.board(['S20','S1']);await s.warte("document.querySelector('#korrektur').innerText.includes('in Autodarts geändert: S5 → S1')",'gleichzeitige Änderung');
  await taste(s,'Escape','Escape',27);await s.warte('!'+offen);await punkte(440,501);assert.equal((await s.db()).active.actions.length,2);assert.deepEqual(s.fehler,[]);
 });
 fall('Korrektur mit Folgen: Überworfen, Finish und gestrichene Würfe stehen vorher da',async t=>{
  let x=match({mode:101});for(const h of ['T20','S1','MISS','MISS','MISS','MISS','S20','MISS','MISS','S19'])x=S.matchAction(x,{type:'dart',hit:h});const {s,punkte}=await start(t,x);await punkte(20,82);
  await s.klick('.sp-letzte [data-action="wk:6"]');await s.warte(offen);await s.klick('.kor-nah [data-action="kf:D20"]');await s.warte("document.querySelector('.kor-vorschau').innerText.includes('Damit gewinnt Anna das Spiel')");const k=await s.text('#korrektur');assert.ok(k.includes('Ben S19')&&k.includes('Korrigieren und streichen'),k);
  if(process.env.BILDER)await s.bild(process.env.BILDER+'/korrektur-folgen.png');await s.klick('.kor-nah [data-action="kf:T20"]');await s.warte("document.querySelector('.kor-vorschau').innerText.includes('Anna überwirft damit')");await s.aktion('kor-ja');await punkte(40,82);
 });
 fall('Pause: Würfe zählen nicht, danach geht es weiter',async t=>{
  const {a,s,punkte}=await start(t,match());await a.board(['T20']);await punkte(441,501);
  await s.aktion('pause');await s.warte("document.querySelector('#klaerung').innerText.includes('pausiert')");await a.board(['T20','T20']);await pause(1300);
  await s.aktion('weiter');await punkte(441,501);await a.board(['T20','T20','S5']);await punkte(436,501);
 });
 fall('Training: Treffer zählen, Korrektur in Autodarts wirkt, Zurück bleibt zurück',async t=>{
  const {a,s}=await start(t,{kind:'training',session:M.createSession('segment',{id:'t1',playerId:'ich',startedAt:'2026-12-27T10:00:00Z',options:{target:'D20',limit:30}})});
  const ev="JSON.stringify(JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.session.events.map(e=>e.hit))";
  await a.board(['S20']);await s.warte(ev+"==='[\"S20\"]'");await a.board(['D20']);await s.warte(ev+"==='[\"D20\"]'",'Korrektur');
  await a.board(['D20','S5']);await s.warte(ev+"==='[\"D20\",\"S5\"]'");await s.aktion('undo');await s.warte(ev+"==='[\"D20\"]'");await pause(700);assert.equal(await s.js(ev),'["D20"]');
 });
 fall('Handeingabe im Ausfall, dann meldet Autodarts denselben Dart: zählt einmal',async t=>{
  const {a,s,punkte}=await start(t,match());await a.board([]);await a.trenne(500);await s.warte("document.querySelector('#topinfo').innerText.includes('wiederhergestellt')");
  assert.match(await s.text('.ad-badge'),/unterbrochen/);await s.aktion('mult:T');await s.aktion('hit:T20');await punkte(441,501);
  a.setze(['T20']);a.verbinde();await a.board(['T20']);await pause(900);
  const k=await s.text('#klaerung');if(k)assert.match(k,/Aufnahme prüfen/);await punkte(441,501);
 });
 fall('Zweites Fenster schreibt nicht mit, übernimmt nach dem Schließen',async t=>{
  const {a,s,k,punkte}=await start(t,match());const zwei=await k.seite(a.url+'#active');await a.board(['T20']);await punkte(441,501);
  assert.equal(await s.js("document.querySelector('#app').innerText.includes('Speicher kann nicht')"),false);
  await s.zu();await zwei.neuLaden();await a.board(['T20','S5']);await zwei.warte("document.querySelector('.scoreboard .big')?.innerText==='436'",'zweites Fenster übernimmt');
 });
 fall('Altbestand: 20.000 alte IDs und alte Wurfliste werden übernommen, nichts gesperrt',async t=>{
  const alt=Array.from({length:300},(_,i)=>({id:'ad-'+i+'-x',t:new Date(1.76e12+i*1000).toISOString(),seq:i,hit:'S20',pos:{x:1,y:130},spieler:'ich'}));
  const {a,s,punkte}=await start(t,match(),{extra:{liveCameraConsumed:Array.from({length:20000},(_,i)=>JSON.stringify(['autodarts','a'+(i>>9)+':'+(i%512+1)]))},ls:{'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(alt)}});
  await a.board(['T20']);await punkte(441,501);
  const n=await s.js("new Promise(r=>{const o=indexedDB.open('bullseyeclub-wuerfe');o.onsuccess=()=>{const q=o.result.transaction('wuerfe').objectStore('wuerfe').count();q.onsuccess=()=>r(q.result);};})");assert.equal(n,301);
  assert.equal(await s.js("JSON.parse(localStorage.getItem('bullseyeclub.autodartsWuerfe.v1')).length"),300,'alter Speicher unverändert');
  // Weg zurück: Stand vor 2.0 liegt bytegleich bereit, auch nach neuen Würfen und Neuladen, und lässt sich speichern
  const vor=()=>s.js("new Promise(r=>{const o=indexedDB.open('bullseyeclub-vorstand');o.onsuccess=()=>{const q=o.result.transaction('stand').objectStore('stand').get('vor-2.0');q.onsuccess=()=>r(q.result);};})");
  const v=await vor();assert.equal(JSON.parse(v.roh).liveCameraConsumed.length,20000);assert.ok(!('wurfEingang' in JSON.parse(v.roh)));assert.equal(JSON.parse(v.wuerfe).length,300);
  await s.neuLaden();assert.deepEqual(await vor(),v);
  // Direkt auf dem Trefferbild gestartet: Früher stand dort bis zum nächsten Klick „Noch keine Würfe gespeichert“
  await s.js("location.hash='camera'");await s.neuLaden();await s.warte("!!document.querySelector('[data-tk=tage]')");await s.js("(()=>{const e=document.querySelector('[data-tk=tage]');e.value='0';e.dispatchEvent(new Event('change',{bubbles:true}));})()");await s.warte("document.querySelector('main').innerText.includes('301')",'Archiv im Trefferbild nach Neustart');
  await s.js("location.hash='settings'");await s.js("window.__datei='';HTMLAnchorElement.prototype.click=function(){window.__datei=this.download;}");await s.warte("!!document.querySelector('[data-action=vorstand-export]')",'Knopf für den alten Stand');await s.js("document.querySelector('[data-action=vorstand-export]').click()");await s.warte("window.__datei==='bullseyeclub-stand-vor-2.0.json'",'Datei angeboten');
 });
 fall('Alle Spielarten zeigen den Wurf aus Autodarts',async t=>{
  const {a,s}=await start(t,null,{hash:'home'});
  for(const game of ['cricket-standard','shootout170','atc-standard','killer','halveit']){
   await a.board([]);const m=V.newMode({id:'m-'+game,game,players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5});
   await s.js(`(()=>{const d=JSON.parse(localStorage.getItem('darts-tracker-next-v1'));d.active=${JSON.stringify(m)};localStorage.setItem('darts-tracker-next-v1',JSON.stringify(d));location.hash='active';})()`);await s.neuLaden();await pause(400);
   await a.board(['S5']);await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions.length===1",game);
  }
  assert.deepEqual(s.fehler,[]);
 });
 fall('Laufzeit vom Abruf bis zur Anzeige: Messung an 60 simulierten Würfen',async t=>{
  const {a,s}=await start(t,{kind:'training',session:M.createSession('segment',{id:'t2',playerId:'ich',startedAt:'2026-12-27T10:00:00Z',options:{target:'T20',limit:90}})});
  const gelesen=async n=>{for(let i=0;i<200;i++){if((await a.holt('/api/autodarts-feed/status')).seq===n)return;await pause(25);}throw Error('Quelle hat nicht '+n+' Würfe gelesen');};
  for(let i=0;i<20;i++){for(let d=1;d<=3;d++){a.setze(Array.from({length:d},()=>'T20'));await pause(170+(i*37+d*53)%140);}
   // Der dritte Dart steckt am echten Board bis zur Entnahme. Vorher wurde er hier teils nach 170 ms gezogen: Unter Last las die Quelle ihn dann nie.
   await gelesen(3*(i+1));
   // Ebenso die leere Scheibe: Eine Entnahme dauert am Board Sekunden. Nach festen 200 ms hatte die Quelle sie unter Last teils nicht gelesen.
   await a.board([]);}
  await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.session.events.length===60",'60 Würfe',12000);await pause(200);
  const b=await s.js("window.__bullseyeMessung()");t.diagnostic(JSON.stringify(b.abschnitte.map(x=>[x.key,x.n,x.fehlend,x.median,x.p95,x.max])));
  const g=b.abschnitte.at(-1);assert.equal(g.n,60);assert.ok(g.p95<1000,'p95 '+g.p95);
 });
 fall('Menü: alle Ziele per Tastatur, Zustand je Profil, Fortsetzen, Schnellzugriff, nichts verdeckt',async t=>{
  const {s}=await start(t,null,{hash:'home'});
  const sichtbar=p=>s.js(`!!document.querySelector('#nav [data-nav="${p}"]')?.offsetParent`);
  assert.equal(await sichtbar('live'),false);
  await s.js("document.querySelector('[data-action=\"menue:system\"]').focus()");
  for(const type of ['keyDown','keyUp'])await s.ruf('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':undefined});
  await s.warte("document.querySelector('[data-action=\"menue:system\"]').getAttribute('aria-expanded')==='true'");assert.equal(await sichtbar('live'),true);
  assert.equal(await s.js("document.activeElement.dataset.action"),'menue:system','Fokus bleibt auf der Überschrift');
  await s.neuLaden();assert.equal(await sichtbar('live'),true,'Auswahl gespeichert');
  for(const p of ['home','play','sparring','cups','wm','club','training','program','checkout','recovery','exam','know','level','stats','camera','career','development','equipment','players','settings','live','connections','kamera','testlauf','help','handbuch','more','lab','lablong','kameratest']){
   await s.js("location.hash="+JSON.stringify(p));await s.warte("document.body.dataset.page==="+JSON.stringify(p),p);await pause(30);
   assert.ok((await s.text('#app h1')).length>1,p+' ohne Überschrift');assert.ok(!(await s.text('#app')).includes('Ansicht nicht verfügbar'),p);
   if(!['more','lab','lablong','kameratest'].includes(p))assert.equal(await sichtbar(p),true,p+' im Menü sichtbar');
  }
  await s.js("location.hash='home'");await s.klick('.schnell-wahl summary');await s.klick('[data-schnell="wm"]');await s.warte("!!document.querySelector('.schnell [data-nav=\"wm\"]')");
  await s.aktion('heute-start');await s.warte("document.body.dataset.page==='active'");await s.js("location.hash='stats'");await s.klick('#nav [data-nav="active"]');await s.warte("document.body.dataset.page==='active'");
  await s.groesse(700,800);await s.js("location.hash='home'");await s.klick('.nav-toggle');await s.warte("document.body.classList.contains('menue-offen')");await pause(150);
  await s.klick('#nav [data-nav="stats"]');await s.warte("document.body.dataset.page==='stats'&&!document.body.classList.contains('menue-offen')");
  await s.klick('.nav-toggle');for(const type of ['keyDown','keyUp'])await s.ruf('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await s.warte("!document.body.classList.contains('menue-offen')");
  assert.deepEqual(s.fehler,[]);
 });
 fall('Training: Autodarts-Würfe auf D16, Abschluss, Kennzahlen mit Streuung, Plan passt sich an, Neuladen',async t=>{
  // Vier erfundene Einheiten auf D16 mit 10 %, Ziel 30 %: belegter Schwerpunkt. Danach eine echte Planaufgabe über Autodarts.
  const jetzt=Date.now(),opt={playerId:'ich',asOf:new Date(jetzt).toISOString()},training=[9,7,5,3].map((d,n)=>{const start=new Date(jetzt-d*864e5).toISOString();return M.completeSession({...M.createSession('segment',{id:'e'+n,playerId:'ich',startedAt:start,options:{target:'D16',limit:30}}),events:Array.from({length:30},(_,i)=>({hit:i%10?'S16':'D16'}))},new Date(jetzt-d*864e5+3e5).toISOString());});
  const wt=(new Date(M.calendarDay(opt.asOf)+'T00:00:00Z').getUTCDay()||7),plan=M.createProgram({training},{...opt,programId:'pl',weeks:4,days:[1,2,3,4,5,6,7],minutes:15,dynamisch:true,ziele:{'feld|D16':30}});
  // Eingangstest überspringen: der Test beginnt an einem Entwicklungstag
  plan.sessions=plan.sessions.map(x=>x.phase==='baseline'?{...x,phase:'development',blocks:plan.sessions.find(y=>y.phase==='development').blocks.map((b,j)=>({...b,id:x.day+':'+j}))}:x);assert.ok(wt);
  const {a,s}=await start(t,null,{hash:'training',extra:{trainingSessionsV1:training,trainingPrograms:[plan],uebungsziele:{ich:{'feld|D16':30}}}});
  await s.warte("document.querySelector('#app').innerText.includes('Schwerpunkt D16')",'Schwerpunkt');assert.ok((await s.text('#app')).includes('12 von 120'));
  await s.klick('.warum summary');assert.ok((await s.text('.warum')).includes('Dein Ziel liegt bei 30 %'));
  await s.klick('[data-action^="plan-start:"]');await s.warte("document.body.dataset.page==='active'");
  const n=plan.sessions[0].blocks[0].options.limit;assert.equal(n%3,0);
  for(let i=0;i<n/3;i++){await a.board(['D16','D16','S16'].map((x,j)=>({segment:{name:x},coords:{x:-140+j*3+i%2,y:-90}})));await a.board([],'Takeout');}
  await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.session.events.length==="+n,'alle Darts gezählt',15000);await pause(700);
  await s.aktion('finish-training');await s.warte("document.querySelector('#app').innerText.includes('Einheit beendet: D16')",'Abschluss');
  const text=await s.text('#app');for(const w of [n*2/3+' von '+n,'Was lief gut?','Was bleibt offen?','Nächste Einheit'])assert.ok(text.includes(w),w);
  const db=await s.db();assert.equal(Object.keys(db.trainingPrograms[0].links).length,1);assert.notEqual(db.trainingPrograms[0].basis,plan.basis);assert.equal(db.trainingSessionsV1.length,5);
  await s.js("location.hash='training'");await s.warte("/\\d+ mm/.test(document.querySelector('.uebung .kz')?.innerText??'')",'Streuung in mm');assert.ok((await s.text('.uebung .kz')).includes(n+' von '+(120+n)+' Positionen'));
  // Anheften, tauschen, neu laden: Auswahl bleibt
  await s.js("location.hash='program'");await s.js("document.querySelectorAll('.plan-tag')[2].open=true");
  await s.js("document.querySelectorAll('.plan-tag')[2].querySelector('[data-action^=\"plan-fest:\"]').click()");await s.warte("document.querySelector('[aria-pressed=\"true\"]')?.dataset.action.startsWith('plan-fest:')",'angeheftet');
  await s.js("(()=>{const e=document.querySelectorAll('.plan-tag')[2].querySelectorAll('[data-tausch]')[1];e.value='m:bobs-27';e.dispatchEvent(new Event('change',{bubbles:true}));})()");await s.warte("document.querySelector('#app').innerText.includes(\"Bob's 27\")",'getauscht');
  const vor=(await s.db()).trainingPrograms;await s.neuLaden();assert.deepEqual((await s.db()).trainingPrograms,vor);
  await s.klick('[data-action="plan-pause:pl"]');await s.warte("document.querySelector('#app').innerText.includes('Pausiert seit')");await s.klick('[data-action="plan-weiter:pl"]');await s.warte("!document.querySelector('#app').innerText.includes('Pausiert seit')");
  assert.deepEqual(s.fehler,[]);
 });
 fall('X01-Ansicht: 42 Rest zeigt S10 → D16, nach S6 D18, Bust, Undo, Finish mit Dart eins, Auswahl je Modus',async t=>{
  const {a,s,punkte}=await start(t,x01(['Anna','Ben'],{mode:101}));
  const weg=()=>s.js("document.querySelector('.sp-weg .route')?.innerText.replace(/\\s+/g,' ')"),wer=()=>s.text('.sp-wer');
  await a.board(['T9']);await punkte(74,101);await a.board(['T9','S16']);await punkte(58,101);await a.board(['T9','S16','S16']);await punkte(42,101);assert.match(await wer(),/Ben am Wurf/);assert.equal(await s.js("document.querySelector('.sp-spieler.active .sp-name').innerText.includes('Ben')"),true);
  await a.board([],'Takeout');await a.board(['T20']);await a.board(['T20','T20']);await punkte(42,101);await s.warte("document.querySelector('.sp-hinweis').innerText.includes('BUST')",'Bust deutlich');assert.match(await wer(),/Anna am Wurf/);assert.match(await s.text('.sp-hinweis'),/Ben: T20 · T20/);
  await a.board([],'Takeout');await a.board(['MISS']);await s.warte("document.querySelector('.sp-wer').innerText.includes('Noch 2 Darts')");assert.equal(await weg(),'S10 → D16');
  await a.board(['MISS','S6']);await punkte(36,101);assert.equal(await weg(),'D18');assert.match(await wer(),/Noch 1 Dart/);
  await a.board(['MISS','S6','MISS']);await s.warte("document.querySelector('.sp-wer').innerText.includes('Ben')");await a.board([],'Takeout');
  await a.board(['MISS','MISS','MISS']);await s.warte("document.querySelector('.sp-wer').innerText.includes('Anna')");await a.board([],'Takeout');
  for(const v of ['fokus','tv','analyse','standard']){await s.klick('[data-action="ansicht:'+v+'"]');await s.warte("document.body.dataset.ansicht==='"+v+"'");assert.equal(await s.js("document.querySelectorAll('.scoreboard').length"),1,'kein doppelter Spielstand');assert.equal(await s.js("getComputedStyle(document.querySelector('aside')).display==='none'"),v==='fokus'||v==='tv');}
  await s.klick('[data-action="ansicht:fokus"]');await s.neuLaden();assert.equal(await s.js("document.body.dataset.ansicht"),'fokus');
  await a.board(['D18']);await s.warte("document.querySelector('#app').innerText.includes('Match beendet')",'Finish mit Dart eins');const n=(await s.db()).active.actions.length;assert.equal(n,3+2+3+3+1);
  await s.aktion('undo');await punkte(36,101);assert.equal(await s.js("document.querySelector('.bericht')"),null);
  await s.js("(()=>{const b=document.createElement('button');b.dataset.action='hit:D18';document.body.append(b);b.click();b.remove();})()");await s.warte("document.querySelector('.bericht')");const b=await s.text('#app');for(const w of ['Restverlauf','Vergleich','Revanche','Spieler wechseln','Entscheidend'])assert.ok(b.includes(w),w);
  await s.klick('[data-action^="vormerken:"]');await s.warte("document.querySelector('#app').innerText.includes('Vorgemerkt')");
  await s.klick('[data-action="revanche"]');await s.warte("document.querySelector('.sp-wer')?.innerText.includes('Ben')",'Revanche: der andere beginnt');
  const db=await s.db();assert.equal(db.matches.length,1);assert.equal(db.active.actions.length,0);assert.ok(db.vorgemerkt.ich);assert.deepEqual(s.fehler,[]);
 });
 fall('Zuschauerfenster: zeigt jeden Wurf, bucht nichts, hat keine Knöpfe',async t=>{
  const {a,s,k,punkte}=await start(t,x01(['Anna','Ben']));
  const z=await k.seite();await z.lade(a.url+'?zuschauer');await z.warte("document.querySelector('.sp-nurlesen')",'Zuschaueransicht');
  await a.board(['T20']);await punkte(441,501);await z.warte("document.querySelector('.scoreboard .big').innerText==='441'",'Wurf erscheint');
  assert.equal(await z.js("document.querySelectorAll('#app button').length"),0);assert.equal(await z.js("getComputedStyle(document.querySelector('aside')).display"),'none');
  await z.js("(()=>{const b=document.createElement('button');b.dataset.action='hit:T20';document.body.append(b);b.click();b.remove();})()");await pause(500);
  const db=await s.db();assert.equal(db.active.actions.length,1,'nur ein Dart, ein Empfänger');await punkte(441,501);assert.deepEqual(z.fehler,[]);
 });
 fall('Alle Spielarten: Ansicht zeigt Ziel und Stand, vier lange Namen passen bei 1366×768 ohne Scrollen',async t=>{
  const lang=['Maximilian Oberhuber-Lindenthal','Anna','Friederike von Hohenstaufen','Ben'],W={'atc-double':'D1',killer:'Killer',countup:'Runde 1 / 8',highscore:'Runde 1 / 20',halveit:'Ohne Treffer wird halbiert',shanghai:'gewinnt sofort',shootout170:'Versuch 1/10','cricket-noscore':'geschlossen','cricket-cutthroat':'Strafpunkte','cricket-tactics':'schließende Dart','cricket-standard':'Offen','atc-standard':'Bull','atc-triple':'T1',gotcha:'Genau 301 gewinnt',golf9:'Loch 1 / 9',golf18:'Loch 1 / 18',baseball:'Inning 1 / 9',bermuda:'Ohne Treffer wird halbiert'};
  const {s}=await start(t,null,{fenster:{breite:1366,hoehe:768}});
  for(const [g,wort] of [...Object.entries(W),['x01','Checkout']]){
   const akt=g==='x01'?x01(lang):V.newMode({id:'m-'+g,game:g,players:lang.map(name=>({name,bot:null})),playerIds:['ich','b','c','d'],seed:3});
   await s.js("(()=>{const d=JSON.parse(localStorage.getItem('darts-tracker-next-v1'));d.active="+JSON.stringify(akt)+";localStorage.setItem('darts-tracker-next-v1',JSON.stringify(d));})()");await s.neuLaden();
   assert.ok((await s.text('.spiel')).includes(wort),g+': '+wort);assert.equal(await s.js("document.querySelectorAll('.sp-spieler.active').length"),1,g);
   assert.equal(await s.js("(()=>{const r=document.querySelector('.sp-wurf').getBoundingClientRect(),z=[...document.querySelectorAll('.scoreboard .big')].every(e=>e.scrollWidth<=e.clientWidth+1);return r.bottom<=innerHeight&&r.top>=0&&z&&document.documentElement.scrollWidth<=innerWidth;})()"),true,g+' passt nicht: '+await s.js("document.querySelector('.sp-wurf').getBoundingClientRect().bottom"));
  }
  assert.deepEqual(s.fehler,[]);
 });
 fall('Analyse: Klick auf D16 zeigt auch Fehlversuche, Filter, Tastatur, leere Auswahl',async t=>{
  const jetzt=Date.now(),training=[3,2].map((d,n)=>M.completeSession({...M.createSession('segment',{id:'a'+n,playerId:'ich',startedAt:new Date(jetzt-d*864e5).toISOString(),options:{target:'D16',limit:10}}),events:Array.from({length:10},(_,i)=>({hit:i<2?'D16':i<7?'S16':'MISS'}))},new Date(jetzt-d*864e5+3e5).toISOString()));
  const {s}=await start(t,null,{hash:'stats',extra:{trainingSessionsV1:training}});
  await s.js("document.querySelector('.ib[data-action=\"an-ziel:D16\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))");await s.warte("document.querySelector('.an-board').innerText.includes('4 von 20')",'D16 mit Fehlversuchen');assert.match(await s.text('.an-board'),/Fehlwurf\s*6/);
  await s.js("(()=>{const e=document.querySelector('.ib[data-action=\"an-ziel:D8\"]');e.focus();e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));})()");await s.warte("document.querySelector('.an-board').innerText.includes('Kein bestätigter Zielversuch auf D8')");
  await s.js("(()=>{const e=document.querySelector('[data-an=quelle]');e.value='match';e.dispatchEvent(new Event('change',{bubbles:true}));})()");await s.warte("document.querySelector('#app').innerText.includes('Keine Würfe in dieser Auswahl')");await s.klick('[data-action="an-weg"]');await s.warte("document.querySelector('.an-board')");assert.deepEqual(s.fehler,[]);
 });
 // Löst den früheren Playwright-Test (app/tools/browser-check.mjs) ab, gleiche Schritte ohne Zusatzpaket. Die Akademie-Seite aus dem alten Test gibt es in der App nicht mehr.
 fall('Rundgang: Profil, Solo-Partie, Training mit Neuladen, Plan, Statistik, Checkout, Karriere, schmales Fenster',async t=>{
  const {s}=await start(t,null,{hash:'settings',extra:{profile:{id:'ich',name:'Spieler'},friends:[]}});
  const geh=async p=>{await s.js("location.hash="+JSON.stringify(p));await s.warte("document.querySelector('nav [aria-current]')?.dataset.nav==="+JSON.stringify(p)+"||location.hash==="+JSON.stringify('#'+p));await pause(60);},hat=w=>s.warte("document.querySelector('#app').innerText.toLowerCase().includes("+JSON.stringify(w.toLowerCase())+")",'Text: '+w);
  const setze=(sel,v)=>s.js("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}));})()"),sende=f=>s.klick(f+' button:not([type=button]):not([data-action])');
  const hand=async()=>{if(await s.js("!!document.querySelector('[data-action=\"mode-manual\"]')"))await s.aktion('mode-manual');await pause(250);};
  await geh('players');await setze('#profile-form input','Thomas');await sende('#profile-form');await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).profile.name==='Thomas'");await setze('#friend-form input','Vanessa');await sende('#friend-form');await hat('Vanessa');
  await geh('play');await setze('#match-form [name=opponent]','solo');await setze('#match-form [name=mode]','101');await sende('#match-form');await hat('101');await hand();
  await s.aktion('mult:T');await s.aktion('hit:T20');await hat('41');await s.aktion('mult:S');await s.aktion('hit:S1');await hat('40');await s.aktion('mult:D');await s.aktion('hit:D20');await hat('Match beendet');await s.aktion('finish-match');await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).matches.length===1",'Partie gespeichert');
  await geh('training');await s.aktion('train-setup:segment');await setze('#training-form [name=target]','D20');await setze('#training-form [name=limit]','2');await sende('#training-form');await hand();await s.aktion('mult:D');await s.aktion('hit:D20');await s.neuLaden();await hand();await s.js("document.querySelector('[data-action=\"mult:S\"]')?.click()");await s.aktion('hit:S20');await hat('Training beendet');await s.aktion('undo');await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.session.events.length===1");await hand();await s.aktion('hit:S20');await hat('Training beendet');await s.aktion('finish-training');await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).trainingSessionsV1.length===1",'Training gespeichert');
  await geh('stats');await hat('Matchanalyse');await hat('Analyse');
  await geh('checkout');await sende('#checkout-form');await hat('T20');
  await geh('career');await sende('#career-form');await hat('Rookie League');await s.aktion('simulate');await hat('Spieltag 1');await s.aktion('fixture');await hat('501');await s.neuLaden();await hat('501');
  const db=await s.db();assert.equal(db.matches.length,1);assert.equal(db.trainingSessionsV1.length,1);assert.equal(db.competitions[0].fixtures.filter(f=>f.result).length,3);assert.ok(db.active.fixture);
  await s.groesse(390,844);await s.neuLaden();for(const p of ['active','career','home']){await geh(p);assert.ok(await s.js("document.documentElement.scrollWidth<=innerWidth"),p+' läuft bei 390 Punkten Breite seitlich über');}
  assert.deepEqual(s.fehler,[]);
 });
 fall('Lange Historie: 220 Partien einlesen, auslagern, neu starten, weiterspielen, alles bleibt da',async t=>{
  const muster=szenen().find(x=>x.bild==='matchende').db;
  const {wurfEingang,...rest}=muster,db={...rest,active:null,matches:Array.from({length:220},(_,i)=>({...structuredClone(muster.matches[i%muster.matches.length]),id:'m'+i}))},text=JSON.stringify(await F.makeSnapshot(db));
  assert.ok(JSON.stringify(db).length>5_300_000,'größer als der Platz in localStorage');
  const {s}=await start(t,null,{hash:'settings',extra:S.fresh()}),datei=path.join(os.tmpdir(),'bec-lang-'+process.pid+'.json');fs.writeFileSync(datei,text);
  try{const {root}=await s.ruf('DOM.getDocument'),{nodeId}=await s.ruf('DOM.querySelector',{nodeId:root.nodeId,selector:'#full-import'});await s.ruf('DOM.setFileInputFiles',{nodeId,files:[datei]});await s.aktion('full-restore');await s.warte("localStorage.getItem('darts-tracker-next-v1').includes('\"lager\"')",'ausgelagert',15000);}finally{fs.rmSync(datei,{force:true});}
  const lies="Promise.all([import('./partien-lager.mjs'),import('./release-safety.mjs')]).then(async([p,r])=>{const l=p.partienLager();await l.lade(localStorage.getItem('darts-tracker-next-v1'));return JSON.stringify(r.openLocalSession(localStorage,l).initial.matches);})";
  assert.ok(await s.js("localStorage.getItem('darts-tracker-next-v1').length")<2_500_000);assert.equal(await s.js(lies),JSON.stringify(db.matches));
  await s.neuLaden();await s.js("location.hash='play'");await s.warte("!!document.querySelector('#match-form')");await s.js("(()=>{for(const [k,v] of [['opponent','solo'],['mode','101']]){const e=document.querySelector('#match-form [name='+k+']');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));}})()");await s.klick('#match-form button:not([type=button]):not([data-action])');
  await pause(300);if(await s.js("!!document.querySelector('[data-action=\"mode-manual\"]')"))await s.aktion('mode-manual');await pause(250);await s.aktion('mult:T');await s.aktion('hit:T20');await s.warte("document.querySelector('#app').innerText.includes('41')");await s.aktion('mult:S');await s.aktion('hit:S1');await s.warte("document.querySelector('#app').innerText.includes('40')");await s.aktion('mult:D');await s.aktion('hit:D20');await s.aktion('finish-match');
  await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active===null",'Partie gespeichert');await s.neuLaden();
  const danach=JSON.parse(await s.js(lies));assert.equal(danach.length,221);assert.deepEqual(danach.slice(0,220),JSON.parse(JSON.stringify(db.matches)));assert.equal(danach[220].record.config.mode,101);
  await s.js("location.hash='stats'");await s.warte("document.querySelector('#app').innerText.includes('Matchanalyse')");assert.deepEqual(s.fehler,[]);
 });
 fall('Fast voller Speicher aus einer älteren Version: Start schafft Platz, der nächste Wurf wird gespeichert',async t=>{
  const muster=szenen().find(x=>x.bild==='matchende').db,matches=[];for(let i=0,n=0;;i++){const m={...structuredClone(muster.matches[i%muster.matches.length]),id:'m'+i};n+=JSON.stringify(m).length+1;if(n>5_215_000)break;matches.push(m);}
  const {a,s,punkte}=await start(t,match(),{extra:{matches}});await s.warte("localStorage.getItem('darts-tracker-next-v1').includes('\"lager\"')",'Platz geschafft');
  await a.board(['T20']);await punkte(441,501);await s.neuLaden();await punkte(441,501);
  assert.equal(await s.js("(async()=>{const [p,r]=await Promise.all([import('./partien-lager.mjs'),import('./release-safety.mjs')]),l=p.partienLager();await l.lade(localStorage.getItem('darts-tracker-next-v1'));return JSON.stringify(r.openLocalSession(localStorage,l).initial.matches);})()"),JSON.stringify(matches));
  assert.deepEqual(s.fehler,[]);
 });
 const tasteDruck=async(s,key,n=1,modifiers=0)=>{const c={Tab:9,Enter:13,' ':32,ArrowDown:40,ArrowUp:38}[key];for(let i=0;i<n;i++){await s.ruf('Input.dispatchKeyEvent',{type:'keyDown',key,code:key===' '?'Space':key,windowsVirtualKeyCode:c,modifiers,...(key==='Enter'?{text:'\r'}:key===' '?{text:' '}:{})});await s.ruf('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:c,modifiers});}};
 /** Mit Tab bis zu einem Element, das die Bedingung erfüllt. Ohne Maus und ohne focus(). */
 const tabZu=async(s,bedingung)=>{for(let i=0;i<120;i++){if(await s.js("(e=>!!("+bedingung+"))(document.activeElement)"))return;await tasteDruck(s,'Tab');}throw Error('Mit Tab nicht erreichbar: '+bedingung);};
 const ganzSichtbar=(s,sel)=>s.js("(()=>{const e=document.querySelector("+JSON.stringify(sel)+"),r=e.getBoundingClientRect();return scrollY===0&&r.top>=0&&r.bottom<=innerHeight&&r.width>0;})()");
 const vielFreunde=['Ben','Bennet','Benjamin','Cem','Dora','Emil','Maximilian Oberhuber-Lindenthal von und zu Hohenstaufen der Dritte'].map((name,i)=>({id:'v'+(i||''),name}));
 fall('Vorbereitung bei 1366×768: 501 gegen Freund ohne Scrollen und nur mit der Tastatur',async t=>{
  const {s}=await start(t,null,{hash:'play',extra:{friends:vielFreunde}}),bild=n=>process.env.BILDER?s.bild(process.env.BILDER+'/vorbereitung-'+n+'.png'):null;
  await s.warte("document.querySelector('#vb-quelle')?.innerText==='Autodarts, verbunden'");await bild('leer');assert.equal(await s.js("document.querySelector('.vb-los').disabled"),true);assert.ok((await s.text('.vb-fehler')).includes('Freund'));
  await tabZu(s,"e.id==='vb-suche'");await s.ruf('Input.insertText',{text:'benn'});await s.warte("document.querySelectorAll('.vb-chip').length===1",'Suche');assert.equal(await s.js("document.activeElement.id"),'vb-suche');
  await tabZu(s,"e.dataset.action==='vb:freund:v1'");await tasteDruck(s,' ');await s.warte("document.querySelector('.vb-start').innerText.includes('Bennet')");assert.equal(await s.js("document.activeElement.dataset.action"),'vb:freund:v1','Fokus bleibt');
  const text=await s.text('.vb');for(const w of ['Stufe','Average','Spielstil','170 Shootout ·'])assert.ok(!text.includes(w),w+' gehört nicht zum Spiel gegen einen Freund');
  for(const sel of ['.vb-los','.vb-start','[data-vb=mode]','[data-vb=start]','[data-vb=end]','[data-vb=legs]','[data-vb=sets]','[data-vb=beginnt]'])assert.ok(await ganzSichtbar(s,sel),sel+' ohne Scrollen sichtbar');
  await tabZu(s,"e.dataset.vb==='mode'");await tasteDruck(s,'ArrowUp');await s.warte("document.querySelector('#vb-titel').innerText==='301'");await tabZu(s,"e.dataset.vb==='beginnt'");await tasteDruck(s,'ArrowDown');await s.warte("document.querySelector('#match-form [name=first]').value==='1'");await bild('freund');
  await tabZu(s,"e.classList.contains('vb-los')");await tasteDruck(s,'Enter');await s.warte("location.hash==='#active'");
  const x=(await s.db()).active;assert.equal(x.options.mode,301);assert.equal(x.options.starter.first,1);assert.deepEqual(x.playerIds,['ich','v1']);assert.deepEqual(s.fehler,[]);
 });
 fall('Vorbereitung: Computer, Sparring, Hinweise, andere Spiele, laufende Einheit bleibt',async t=>{
  const {s}=await start(t,null,{hash:'play',extra:{friends:vielFreunde}}),bild=n=>process.env.BILDER?s.bild(process.env.BILDER+'/vorbereitung-'+n+'.png'):null,hat=(sel,w)=>s.warte("document.querySelector("+JSON.stringify(sel)+")?.innerText.includes("+JSON.stringify(w)+")",w+' in '+sel),setze=(k,v)=>s.js("(()=>{const e=document.querySelector('[data-vb="+k+"]');e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await s.warte("!!document.querySelector('.vb')");await s.aktion('vb:wer:computer');await hat('.vb-gegner','Stufe');await bild('computer');assert.ok(await ganzSichtbar(s,'.vb-los'));
  await s.aktion('vb:art:spar-hard');await hat('.vb-grund','Einstiegsschätzung');await hat('.vb-start','Stärker');await bild('sparring');
  await setze('mode','301');await hat('.vb-fehler','nur bei 501');assert.equal(await s.js("document.querySelector('.vb-los').disabled"),true);await bild('unpassend');
  await s.aktion('vb:art:stufe');await s.warte("!document.querySelector('.vb-los').disabled");await s.aktion('vb:stufe0:7');await hat('.vb-gegner','Stufe 7');await bild('stufe');
  await s.aktion('vb:misch');await s.aktion('vb:freund:v');await hat('.vb-start','Ben');await hat('.vb-start','Stufe 7');await bild('gemischt');
  await s.aktion('vb:familie:atc');await hat('.vb-los','Around the Clock');assert.ok(!(await s.text('.vb')).includes('Darts je Versuch'));await bild('atc');await s.aktion('vb:familie:shootout170');await hat('.vb','Darts je Versuch');await bild('shootout');
  await s.aktion('vb:familie:team');await hat('.vb','Dein Partner');await bild('doppel');await s.aktion('vb:familie:killer');await s.aktion('vb:wer:allein');await hat('.vb-fehler','mindestens zwei');await bild('killer');
  await s.aktion('vb:familie:x01');await hat('#vb-titel','301');await s.klick('.vb-los');await s.warte("location.hash==='#active'");const vorher=(await s.db()).active.id;
  await s.js("location.hash='play'");await hat('.vb-laeuft','Es läuft noch eine Einheit');await bild('laeuft');await s.aktion('vb:familie:highscore');await s.klick('.vb-los');await s.warte("document.body.innerText.includes('Fortsetzen')");assert.equal((await s.db()).active.id,vorher);await pause(200);await bild('konflikt');
  assert.deepEqual(s.fehler,[]);
 });
 fall('Vorbereitung in vier Größen',async t=>{
  if(!process.env.BILDER)return;const {s}=await start(t,null,{hash:'play',extra:{friends:vielFreunde.slice(0,3)},ls:{'bullseyeclub.vorbereitung.ich':JSON.stringify({spiel:'x01',wer:'computer',bots:[{art:'stufe',stufe:5}]})}});
  for(const [b,h] of [[1920,1080],[2560,1440],[3840,2160],[800,900],[390,844]]){await s.groesse(b,h);await pause(200);await s.bild(process.env.BILDER+'/vorbereitung-'+b+'.png');}
 });
 fall('Alle Seiten in fünf Größen: kein Querscrollen, kein abgeschnittener Knopf',async t=>{
  const {s}=await start(t,x01(['Maximilian Oberhuber-Lindenthal','Ben']),{hash:'home'}),seiten=await s.js("import('./navigation.mjs').then(m=>[...new Set(['active',...m.groups.flatMap(g=>g[1])])])");assert.ok(seiten.length>=25);
  // Bildschirm und Skalierung in Windows: 150 % heißt zwei Drittel der Punkte.
  for(const [name,b,h,f] of [['1366×768',1366,768,1],['1366×768 mit 150 %',911,512,1.5],['1920×1080',1920,1080,1],['4K',3840,2160,1],['4K mit 150 %',2560,1440,1.5]]){
   await s.groesse(b,h,f);
   for(const p of seiten){
    const m=await s.js(messen(p,""));
    assert.deepEqual(m,{l:[],leer:false},p+' bei '+name);
   }
  }
  // Gegenprobe: Die Messung muss einen Knopf außerhalb und einen abgeschnittenen Text wirklich finden.
  const falsch=await s.js(messen('home',"document.querySelector('#app').insertAdjacentHTML('beforeend','<button style=position:absolute;left:99vw;width:200px>X</button><button style=width:40px;overflow:hidden;white-space:nowrap>Sehr langer Text im Knopf</button>');"));assert.ok(falsch.l.some(x=>x.startsWith('Knopf außerhalb'))&&falsch.l.some(x=>x.startsWith('Text abgeschnitten')),JSON.stringify(falsch.l));
  assert.deepEqual(s.fehler,[]);
 });
 // Zwischen Drücken und Loslassen trifft ein Wurf ein, die App zeichnet neu. weg: Maus vor dem Loslassen wegziehen.
 const druecken=async(s,a,sel,feld,anzahl,weg=0)=>{const p=await s.js("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};})()"),maus=(type,q=p)=>s.ruf('Input.dispatchMouseEvent',{type,...q,button:'left',clickCount:1});
  await s.js("window.__alt=document.querySelector("+JSON.stringify(sel)+")");await maus('mousePressed');await a.board(feld);await s.warte("!window.__alt.isConnected&&JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions.filter(x=>x.type==='dart').length==="+anzahl,'neu gezeichnet');await maus('mouseReleased',{x:p.x+weg,y:p.y});await pause(300);};
 fall('Wurf trifft während des Klicks ein: Der Klick geht nicht verloren, der Wurf zählt einmal',async t=>{
  const {a,s}=await start(t,match()),offen="document.querySelector('#korrektur').open",darts=async()=>(await s.db()).active.actions.filter(x=>x.type==='dart').length;await a.board(['T20']);await s.warte("!!document.querySelector('[data-action=\"wk:0\"]')");
  await druecken(s,a,'[data-action="wk:0"]',['T20','S5'],2);await s.warte(offen,'Korrektur offen');assert.match(await s.text('#korrektur'),/T20/);await s.aktion('kor-nein');await s.warte('!'+offen);
  assert.equal(await darts(),2);assert.deepEqual(s.fehler,[]);
 });
 fall('Wurf trifft während des Klicks ein: Weggezogen gilt nicht, Rückgängig nimmt keinen neuen Dart weg',async t=>{
  const {a,s,punkte}=await start(t,match());await a.board(['T20']);await punkte(441,501);
  await druecken(s,a,'[data-action="wk:0"]',['T20','S5'],2,150);assert.equal(await s.js("document.querySelector('#korrektur').open"),false);
  await druecken(s,a,'[data-action="undo"]',['T20','S5','S1'],3);await punkte(435,501);assert.equal((await s.db()).active.actions.filter(x=>x.type==='dart').length,3);assert.deepEqual(s.fehler,[]);
 });
 const messen=(p,vorher)=>"(async()=>{location.hash="+JSON.stringify(p)+";for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r));"+vorher+"const l=[];if(document.documentElement.scrollWidth>innerWidth)l.push('Seite '+document.documentElement.scrollWidth+' statt '+innerWidth);for(const e of document.querySelectorAll('#app button,#app a.btn,#topinfo button,header button')){const r=e.getBoundingClientRect();if(!r.width||!e.checkVisibility())continue;const c=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+1&&c.overflowX!=='visible'&&c.display!=='inline')l.push('Text abgeschnitten: '+e.innerText.slice(0,40));let q=e.parentElement,rollt=false;while(q&&q!==document.body){if(['auto','scroll'].includes(getComputedStyle(q).overflowX))rollt=true;q=q.parentElement;}if(!rollt&&(r.right>innerWidth+1||r.left<-1))l.push('Knopf außerhalb: '+e.innerText.slice(0,40));}return {l,leer:document.querySelector('#app').innerText.trim().length<20};})()";
 await Promise.all(teile);
});

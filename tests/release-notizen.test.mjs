import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import zlib from 'node:zlib';
import * as N from '../tools/release/lib/notizen.mjs';import {bumpFiles} from '../tools/bump-version.mjs';import {ablauf} from '../tools/release/lib/werkzeug.mjs';import {unterschied} from '../tools/release/lib/png.mjs';import {lesen} from '../tools/release/lib/pruefen.mjs';import {kurz} from '../tools/release/lib/vorbereiten.mjs';
const ALT='# 1.2.3 – 01.02.2026\n- Alter Punkt.\n',c=(titel,x={})=>({titel,text:'',programm:true,nachNotiz:true,...x});
test('offener Abschnitt: erkannt, Version daraus, verschwindet beim Setzen der Version',()=>{
 for(const kopf of ['Unveröffentlicht','2.0 – in Entwicklung, nicht veröffentlicht']){const md='# '+kopf+'\n- Neuer Punkt.\n\n'+ALT;assert.deepEqual(N.offen(md).punkte,['Neuer Punkt.']);assert.equal(N.ohneOffen(md),ALT);}
 assert.equal(N.offen(ALT),null);assert.equal(N.ohneOffen(ALT),ALT);assert.equal(N.ohneOffen('# Unveröffentlicht\n- x\n'),'');
});
test('Versionsvorschlag: Kopfzeile, neue Funktion, Korrektur, Vorgabe',()=>{
 const p=(changelog,o={})=>N.plane({changelog,aktuell:'1.2.3',commits:[],...o}).version;
 assert.equal(p('# 2.0 – in Entwicklung\n- A.\n'+ALT),'2.0.0');assert.equal(p('# Unveröffentlicht\n- Neue Seite.\n'+ALT),'1.3.0');assert.equal(p('# Unveröffentlicht\n- Fehler behoben.\n'+ALT),'1.2.4');assert.equal(p('# Unveröffentlicht\n- A.\n'+ALT,{version:'1.9.0'}),'1.9.0');
 assert.throws(()=>p('# Unveröffentlicht\n- A.\n'+ALT,{version:'1.2.3'}),/nicht neuer/);assert.throws(()=>p('# Unveröffentlicht\n- A.\n'+ALT,{version:'1.3'}),/x\.y\.z/);
 assert.ok(N.vergleiche('1.18.10','1.18.9')>0);
});
test('ohne Notizen entstehen Vorschläge aus Commits, ohne Änderungen wird abgebrochen',()=>{
 const r=N.plane({changelog:ALT,aktuell:'1.2.3',commits:[c('trefferbild schneller'),c('1.2.3: Release'),c('nur Tests',{programm:false}),c('intern',{text:'Notiz: keine'}),c('x',{text:'Notiz: Neue Karte auf der Startseite.\n\nCo-Authored-By: y'})]});
 assert.deepEqual(r.punkte,['Neue Karte auf der Startseite.','Trefferbild schneller.']);assert.equal(r.version,'1.3.0');assert.ok(r.hinweise.some(h=>/Commit-Titeln/.test(h.text)));
 assert.throws(()=>N.plane({changelog:ALT,aktuell:'1.2.3',commits:[]}),/nichts zu veröffentlichen/);
});
test('Programmänderung nach der letzten Notiz wird gemeldet, frühere nicht',()=>{
 const h=N.plane({changelog:'# Unveröffentlicht\n- A.\n'+ALT,aktuell:'1.2.3',commits:[c('früher',{nachNotiz:false}),c('später')]}).hinweise.map(x=>x.text).join();assert.match(h,/Später/);assert.doesNotMatch(h,/Früher/);
});
test('technische Texte und doppelte Punkte fallen auf',()=>{
 const t=N.pruefe(['In app.mjs geändert.','Stand 7ced560 übernommen.','Doppelt.','Doppelt.']).map(x=>x.text).join('\n');assert.match(t,/app\.mjs/);assert.match(t,/7ced560/);assert.match(t,/doppelt/);assert.deepEqual(N.pruefe(['100+ Challenge zählt 1000000 Würfe.']),[]);
 assert.ok(kurz(['Neue Seite: lang','Zweiter Punkt. Rest']).startsWith('Neue Seite, Zweiter Punkt'));
});
test('Version steht danach überall, der offene Abschnitt wird zum fertigen',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'bec-bump-')),w=(f,t)=>{fs.mkdirSync(path.dirname(path.join(d,f)),{recursive:true});fs.writeFileSync(path.join(d,f),t);},r=f=>fs.readFileSync(path.join(d,f),'utf8');
 try{
  w('app/web/release-safety.mjs',"export const APP_VERSION='1.2.3';");w('app/web/index.html','v1.2.3');w('desktop/package.json','{"version": "1.2.3"}');w('desktop/INSTALLATION.md','1.2.3');w('desktop/package-lock.json','{"version":"1.2.3","packages":{"":{"version":"1.2.3"}}}');w('android/app/build.gradle','versionCode 10203\nversionName "1.2.3"');w('CHANGELOG.md','# Unveröffentlicht\n- Punkt.\n\n'+ALT);w('SHA256SUMS.txt','0'.repeat(64)+'  CHANGELOG.md\n');
  bumpFiles(d,'1.3.0','03.02.2026','- Punkt.');assert.equal(r('CHANGELOG.md'),'# 1.3.0 – 03.02.2026\n- Punkt.\n\n'+ALT);
  for(const f of ['app/web/release-safety.mjs','app/web/index.html','desktop/package.json','desktop/INSTALLATION.md','desktop/package-lock.json','android/app/build.gradle']){assert.ok(r(f).includes('1.3.0'),f);assert.ok(!r(f).includes('1.2.3'),f);}
  assert.match(r('android/app/build.gradle'),/versionCode 10300/);assert.ok(!r('app/web/changelog-data.mjs').includes('Unveröffentlicht'));
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
test('Ablauf: Reihenfolge, Übernahme nach Abbruch, Fehler stoppt neue Schritte',async()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'bec-ablauf-')),standDatei=path.join(d,'s.json');let spur=[],kaputt=true;
 const l=(key='k')=>[{name:'a',titel:'A',schluessel:()=>key,tun:async()=>{spur.push('a');return 1;}},{name:'b',titel:'B',nach:['a'],schluessel:()=>key,tun:async w=>{spur.push('b'+w.a);if(kaputt)throw Error('b kaputt');return 2;}},{name:'c',titel:'C',nach:['b'],tun:async w=>{spur.push('c'+w.b);}}];
 try{
  await assert.rejects(ablauf(l(),{standDatei}),e=>/b kaputt/.test(e.message)&&e.schritt==='B');assert.deepEqual(spur,['a','b1']);
  kaputt=false;spur=[];await ablauf(l(),{standDatei});assert.deepEqual(spur,['b1','c2'],'fertiger Schritt wird übernommen, gescheiterter wiederholt');
  spur=[];await ablauf(l('neu'),{standDatei});assert.deepEqual(spur,['a','b1','c2'],'andere Eingabe: alles neu');
  await assert.rejects(ablauf([{name:'x',titel:'X',nach:['fehlt'],tun(){}}],{standDatei}),/Vorgänger/);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
test('Testergebnis lesen, auch ohne Ergebnis',()=>{
 assert.deepEqual(lesen('✖ kaputt (3.1ms)\nℹ pass 4\nℹ fail 1\nℹ cancelled 0\nℹ skipped 1\nℹ todo 0\n✖ failing tests:\n'),{bestanden:4,fehler:1,uebersprungen:1,abgebrochen:0,namen:['kaputt']});assert.equal(lesen('Absturz').bestanden,null);
});
test('Bildvergleich zählt sichtbare Unterschiede',()=>{
 const crc=b=>{let n,c=~0;for(const x of b){c^=x;for(n=0;n<8;n++)c=c>>>1^(c&1?0xedb88320:0);}return ~c>>>0;},st=(t,d)=>{const l=Buffer.alloc(4),e=Buffer.alloc(4),x=Buffer.concat([Buffer.from(t),d]);l.writeUInt32BE(d.length);e.writeUInt32BE(crc(x));return Buffer.concat([l,x,e]);};
 const png=(w,h,f)=>{const k=Buffer.alloc(13);k.writeUInt32BE(w);k.writeUInt32BE(h,4);k[8]=8;k[9]=2;const r=Buffer.concat(Array.from({length:h},(_,y)=>Buffer.from([0,...Array.from({length:w},(_,x)=>f(x,y)).flat()])));return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),st('IHDR',k),st('IDAT',zlib.deflateSync(r)),st('IEND',Buffer.alloc(0))]);};
 const a=png(10,10,()=>[9,9,9]);assert.equal(unterschied(a,png(10,10,()=>[20,9,9])),0,'kaum sichtbar');assert.equal(unterschied(a,png(10,10,x=>x?[9,9,9]:[200,9,9])),.1);assert.equal(unterschied(a,png(5,10,()=>[9,9,9])),1);
});
test('Mindestzahlen der Tests sinken durch eine ältere Messung nicht',async()=>{
 const {hoechsterStand}=await import('../tools/release/lib/pruefen.mjs'),z=(gesamt,uebersprungen=0)=>({gesamt,uebersprungen});
 assert.deepEqual(hoechsterStand({App:z(650,1),Neu:z(3)},{App:z(643,1),Engine:z(584)}),{App:z(650,1),Neu:z(3),Engine:z(584)});assert.deepEqual(hoechsterStand({App:z(5,2)},{App:z(6,1)}),{App:z(6,1)});
});

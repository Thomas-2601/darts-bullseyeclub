// Testversion anlegen und ersetzen: Testdaten bleiben, Fremdes wird nie überschrieben. Mit kleinen Platzhaltern statt des echten Programms.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {once} from 'node:events';
import {HINWEIS,TEST_EXE,istTestversion,setzeEin,verkleideAlsTest} from '../tools/release/lib/testfassung.mjs';
const mit=fn=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'bec-tv-'));try{return fn(d);}finally{fs.rmSync(d,{recursive:true,force:true});}};
const programm=(d,n,inhalt)=>{const o=path.join(d,n);fs.mkdirSync(path.join(o,'resources','app'),{recursive:true});fs.writeFileSync(path.join(o,'BullseyeClub.exe'),inhalt);fs.writeFileSync(path.join(o,'resources','app','package.json'),JSON.stringify({name:'bullseyeclub-desktop',productName:'BullseyeClub',version:'2.0.0',main:'src/main.mjs'}));return o;};
test('Umbenennen ändert nur Namen und legt die Anleitung dazu',()=>mit(d=>{
 const o=verkleideAlsTest(programm(d,'neu','P1'),{version:'2.0.0',stand:'abc1234'}),p=JSON.parse(fs.readFileSync(path.join(o,'resources','app','package.json'),'utf8'));
 assert.equal(p.productName,'BullseyeClub Testversion');assert.equal(p.version,'2.0.0');assert.equal(p.main,'src/main.mjs');assert.equal(fs.readFileSync(path.join(o,TEST_EXE),'utf8'),'P1');assert.ok(!fs.existsSync(path.join(o,'BullseyeClub.exe')));
 assert.match(fs.readFileSync(path.join(o,HINWEIS),'utf8'),/Doppelklick[\s\S]*Testdaten[\s\S]*Keine Updates[\s\S]*Praxistest[\s\S]*Testdaten\\daten\\praxistest/);assert.ok(istTestversion(o));
}));
test('Neue Fassung ersetzt die alte, Testdaten und eigene Dateien bleiben',()=>mit(d=>{
 const ziel=path.join(d,'ziel'),neu=i=>verkleideAlsTest(programm(d,'n'+i,'P'+i),{version:'2.0.0',stand:'s'+i});assert.equal(setzeEin(neu(1),ziel).ersetzt,false);
 fs.mkdirSync(path.join(ziel,'Testdaten'));fs.writeFileSync(path.join(ziel,'Testdaten','x.json'),'meins');fs.writeFileSync(path.join(ziel,'notiz.txt'),'n');
 assert.equal(setzeEin(neu(2),ziel).ersetzt,true);assert.equal(fs.readFileSync(path.join(ziel,TEST_EXE),'utf8'),'P2');assert.equal(fs.readFileSync(path.join(ziel,'Testdaten','x.json'),'utf8'),'meins');assert.ok(fs.existsSync(path.join(ziel,'notiz.txt')));assert.ok(!fs.existsSync(ziel+'.alt'));
}));
test('Fremder Ordner und die normale App werden nicht überschrieben',()=>mit(d=>{
 const neu=verkleideAlsTest(programm(d,'neu','P'),{version:'2.0.0',stand:'s'}),normal=programm(d,'normal','echt');
 assert.throws(()=>setzeEin(neu,normal),/liegt etwas anderes/);assert.equal(fs.readFileSync(path.join(normal,'BullseyeClub.exe'),'utf8'),'echt');assert.ok(istTestversion(neu));
 assert.throws(()=>setzeEin(normal,path.join(d,'z')),/keine Testversion/);
}));
// Ein offenes Explorer-Fenster sperrt den Ordner. Nachgestellt mit einem Programm, das darin arbeitet.
const halte=async(exe,cwd)=>{const k=spawn(exe,['-e',"console.log('da');setTimeout(()=>{},60000)"],{cwd,stdio:['ignore','pipe','ignore'],windowsHide:true}),zu=once(k,'exit');await once(k.stdout,'data');return async()=>{k.kill();await zu;};};
const mitWarten=async fn=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'bec-tv-'));try{await fn(d);}finally{fs.rmSync(d,{recursive:true,force:true,maxRetries:10,retryDelay:200});}};
test('Ein im Explorer geöffneter Ordner verhindert den Austausch nicht',()=>mitWarten(async d=>{
 const ziel=path.join(d,'ziel'),neu=i=>verkleideAlsTest(programm(d,'n'+i,'P'+i),{version:'2.0.0',stand:'s'+i});setzeEin(neu(1),ziel);fs.mkdirSync(path.join(ziel,'Testdaten'));fs.writeFileSync(path.join(ziel,'Testdaten','x.json'),'meins');
 const los=await halte(process.execPath,ziel);try{assert.equal(setzeEin(neu(2),ziel).ersetzt,true);}finally{await los();}
 assert.equal(fs.readFileSync(path.join(ziel,TEST_EXE),'utf8'),'P2');assert.match(fs.readFileSync(path.join(ziel,HINWEIS),'utf8'),/Stand s2/);assert.equal(fs.readFileSync(path.join(ziel,'Testdaten','x.json'),'utf8'),'meins');assert.ok(!fs.existsSync(ziel+'.alt'));
}));
test('Läuft die Testversion oder klemmt eine Datei, bleibt die alte vollständig',{skip:process.platform!=='win32'},()=>mitWarten(async d=>{
 const ziel=path.join(d,'ziel'),neu=i=>verkleideAlsTest(programm(d,'n'+i,'P'+i),{version:'2.0.0',stand:'s'+i});setzeEin(neu(1),ziel);
 let los=await halte(process.execPath,path.join(ziel,'resources'));try{assert.throws(()=>setzeEin(neu(2),ziel),/ließ sich nicht ersetzen, die alte ist unverändert/);}finally{await los();}
 assert.equal(fs.readFileSync(path.join(ziel,TEST_EXE),'utf8'),'P1');assert.match(fs.readFileSync(path.join(ziel,HINWEIS),'utf8'),/Stand s1/);assert.ok(istTestversion(ziel));assert.ok(!fs.existsSync(ziel+'.alt'));
 fs.copyFileSync(process.execPath,path.join(ziel,TEST_EXE));los=await halte(path.join(ziel,TEST_EXE),d);try{assert.throws(()=>setzeEin(neu(3),ziel),/noch geöffnet/);}finally{await los();}
 assert.match(fs.readFileSync(path.join(ziel,HINWEIS),'utf8'),/Stand s1/);assert.ok(!fs.existsSync(ziel+'.alt'));
}));

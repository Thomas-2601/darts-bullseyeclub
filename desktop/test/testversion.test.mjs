// Die Testversion darf nie Daten, Ports, Updates oder Sicherungen der installierten App berühren.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {testStand,NORMAL,ENTWICKLUNG,TEST,TEST_NAME} from '../src/testversion.mjs';import {probeStand} from '../src/probe.mjs';import {startAll} from '../src/launcher.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..'),exe=path.join('D:','x','T',TEST_NAME+'.exe'),st=name=>testStand({verpackt:true,name,exe,root});
test('Nur der eigene Paketname ergibt die Testversion, mit Daten neben dem Programm',()=>{
 for(const n of ['BullseyeClub','bullseyeclub-desktop','BullseyeClub Probe','','bullseyeclub testversion'])assert.equal(st(n),null,n);
 assert.equal(st(TEST_NAME).ordner,path.join('D:','x','T','Testdaten'));assert.equal(probeStand({verpackt:true,name:TEST_NAME,exe}),null);
});
test('Alle Ports sind verschieden: normal, Entwicklung, Testversion, Autodarts',()=>{
 const l=[...Object.values(NORMAL),...Object.values(ENTWICKLUNG),...Object.values(TEST),28086,28091,28095,3180];assert.equal(new Set(l).size,l.length);assert.deepEqual(NORMAL,{app:8086,camera:8091,sync:8095});
});
test('Testversion: Updates gesperrt, gekennzeichnet, Sicherungen der normalen App bleiben auch im selben Ordner',async()=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'bec-test-')),s=await startAll({root,dataDir,appPort:0,cameraPort:0,syncPort:0,autodartsBase:'http://127.0.0.1:9',testversion:true,fetcher:async()=>{throw Error('darf nicht laden');}});
 const ruf=async(p,b)=>{const r=await fetch(s.appUrl.replace('/web/',p),b===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return [r.status,await r.json()];};
 try{
  assert.equal((await ruf('/api/update/progress'))[1].testversion,true);
  const [code,a]=await ruf('/api/update/install',{url:'https://github.com/Thomas-2601/darts-bullseyeclub/releases/download/v9.9.9/BullseyeClub-Setup-9.9.9.exe'});assert.equal(code,403);assert.match(a.error,/keine Updates/);assert.equal((await ruf('/api/update/progress'))[1].phase,'idle');
  const dir=path.join(dataDir,'gemeinsam'),echt='bullseyeclub-backup-20200101-120000.json';fs.mkdirSync(dir);fs.writeFileSync(path.join(dir,echt),'{}');
  await ruf('/api/backup/config',{enabled:true,dir,keep:1,maxAgeDays:1});const [,b]=await ruf('/api/backup/save',{snapshot:{x:1}});await ruf('/api/backup/clean',{});
  assert.match(b.name,/^bullseyeclub-testversion-backup-/);assert.ok(fs.existsSync(path.join(dir,echt)));assert.deepEqual(b.files.map(f=>f.name),[b.name]);
 }finally{await s.close();fs.rmSync(dataDir,{recursive:true,force:true});}
});
test('Normale App: keine Kennzeichnung',async()=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'bec-test-')),s=await startAll({root,dataDir,appPort:0,cameraPort:0,syncPort:0,autodartsBase:'http://127.0.0.1:9'});
 try{assert.deepEqual(await (await fetch(s.appUrl.replace('/web/','/api/update/progress'))).json(),{phase:'idle',received:0,total:0});}finally{await s.close();fs.rmSync(dataDir,{recursive:true,force:true});}
});

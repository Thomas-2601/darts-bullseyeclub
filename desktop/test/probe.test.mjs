// Die Probefassung darf nur mit ihrem eigenen Paketnamen entstehen und nie Ports, Daten oder Autodarts der echten App benutzen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {probeStand} from '../src/probe.mjs';
const exe=path.join('D:','x','programm','BullseyeClub Probe.exe'),st=(o={},c='{}')=>probeStand({verpackt:true,name:'BullseyeClub Probe',exe,lies:()=>c,...o});
test('normale App und Entwicklungsstart sind nie Probefassung',()=>{
 for(const name of ['BullseyeClub','bullseyeclub-desktop','','BullseyeClub Probe 2'])assert.equal(st({name}),null);
 assert.equal(st({verpackt:false}),null);
 const p=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));assert.equal(p.productName,'BullseyeClub');
 assert.match(fs.readFileSync(new URL('../electron-builder.yml',import.meta.url),'utf8'),/^productName: BullseyeClub$/m);
});
test('eigener Datenordner, eigene Ports, kein echtes Autodarts, kein Internet',async()=>{
 const p=st();assert.equal(p.ordner,path.join('D:','x','probeprofil'));
 for(const port of [p.appPort,p.cameraPort,p.syncPort])assert.ok(![8086,8091,8095,3180,18086,18091].includes(port));
 assert.ok(!p.autodartsBase.includes('3180'));await assert.rejects(p.fetcher('https://github.com/x'),/kein Internet/);
});
test('Prüfserver nur auf diesem Rechner',()=>{
 for(const server of ['https://github.com','http://10.0.0.2:8000','http://127.0.0.1:8000/x','http://127.0.0.1.evil.de:8000'])assert.equal(st({},JSON.stringify({server})).server,null,server);
 const p=st({},JSON.stringify({server:'http://127.0.0.1:28200',debugPort:28222}));
 assert.equal(p.adresse('https://api.github.com/repos/a'),'http://127.0.0.1:28200/api.github.com/repos/a');assert.equal(p.debugPort,28222);
});

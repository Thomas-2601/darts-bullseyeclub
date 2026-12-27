// Ein Start aus dem Quellcode darf nie die Daten oder Ports der installierten App benutzen.
// Geprüft wird der Quelltext, weil Electron hier nicht läuft. Der echte Start ist in docs/V2-STATUS.md festgehalten.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {testStand} from '../src/testversion.mjs';
const lies=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
test('Entwicklungsstart: eigener Datenordner vor der Einzelinstanz-Sperre, eigene Ports, nicht im Git',()=>{
 const s=lies('../src/main.mjs'),ordner=s.indexOf("app.setPath('userData',TEST.ordner)"),sperre=s.indexOf('app.requestSingleInstanceLock()');
 assert.match(s,/const TEST=testStand\(\{verpackt:app\.isPackaged,name:app\.getName\(\),exe:app\.getPath\('exe'\),root\}\);\nif\(TEST\)\{app\.setPath/);assert.ok(ordner>0&&ordner<sperre,'Ordner muss vor der Sperre gesetzt sein');
 assert.match(s,/PORTS=TEST\?\.ports\?\?NORMAL/);assert.match(s,/appPort:PORTS\.app,cameraPort:PORTS\.camera,syncPort:PORTS\.sync,testversion:!!TEST/);
 const t=testStand({verpackt:false,name:'bullseyeclub-desktop',exe:'x',root:'r'});assert.equal(t.ordner,path.join('r','desktop','testprofil'));assert.deepEqual(t.ports,{app:18086,camera:18091,sync:18095});
 assert.ok(lies('../../.gitignore').split(/\r?\n/).includes('desktop/testprofil/'));
});
// Mit Bremse brauchten zehn Zeitgeber zu 50 ms in einem verdeckten Fenster 9.258 ms, ohne 623 ms (Electron 45, 27.12.2026).
test('Verdecktes Fenster wird nicht gebremst, sonst kommen Würfe zu spät an',()=>{
 const s=lies('../src/main.mjs');assert.equal(s.split('new BrowserWindow(').length-1,s.split('backgroundThrottling:false').length-1);
});

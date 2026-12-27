// Ein Start aus dem Quellcode darf nie die Daten oder Ports der installierten App benutzen.
// Geprüft wird der Quelltext, weil Electron hier nicht läuft. Der echte Start ist in docs/V2-STATUS.md festgehalten.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const lies=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
test('Entwicklungsstart: eigener Datenordner vor der Einzelinstanz-Sperre, eigene Ports, nicht im Git',()=>{
 const s=lies('../src/main.mjs'),ordner=s.indexOf("if(ENTWICKLUNG)app.setPath('userData',path.join(root,'desktop','testprofil'))"),sperre=s.indexOf('app.requestSingleInstanceLock()');
 assert.match(s,/const ENTWICKLUNG=!app\.isPackaged;/);assert.ok(ordner>0&&ordner<sperre,'Ordner muss vor der Sperre gesetzt sein');
 assert.match(s,/APP_PORT=ENTWICKLUNG\?18086:8086,CAMERA_PORT=ENTWICKLUNG\?18091:8091/);
 assert.ok(lies('../../.gitignore').split(/\r?\n/).includes('desktop/testprofil/'));
});

import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';
import {aufraeumen,paketListe} from '../tools/release/lib/aufraeumen.mjs';
test('Aufräumen: nur was GitHub genauso hat und eigene alte Testordner',async t=>{
 const w=fs.mkdtempSync(path.join(os.tmpdir(),'bec-test-'));t.after(()=>fs.rmSync(w,{recursive:true,force:true}));
 const p=path.join(w,'projekt'),temp=path.join(w,'temp'),leg=(f,x='inhalt')=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,x);return f;},S=v=>'BullseyeClub-Setup-'+v+'.exe',sha=x=>createHash('sha256').update(x).digest('hex');
 const github=paketListe([S('1.0.0'),S('1.1.0'),S('2.0.0'),S('2.1.0'),'BullseyeClub-1.0.0.apk'].map(n=>n+'\tsha256:'+sha('inhalt')).join('\n')+'\n'+S('1.3.0')+'\t-\n');
 const apk=leg(path.join(p,'android/dist/BullseyeClub-1.0.0.apk')),gleich=leg(path.join(p,'desktop/dist',S('1.0.0'))),veroeffentlicht=leg(path.join(p,'release/2.0.0/dateien',S('2.0.0'))),alt=leg(path.join(p,'release/1.1.0-dateien',S('1.1.0')));leg(path.join(p,'release/2.0.0/veroeffentlicht.json'),'{"url":"x"}');
 const behalten=[leg(path.join(p,'desktop/dist',S('1.2.0'))),leg(path.join(p,'desktop/dist',S('1.1.0')),'anders'),leg(path.join(p,'desktop/dist',S('1.3.0'))),leg(path.join(p,'release/2.1.0/dateien',S('2.1.0'))),leg(path.join(p,'release/2.0.0/vorschau.html')),leg(path.join(p,'desktop/dist/notiz.txt'))];
 const ordner=(n,alter)=>{const o=path.join(temp,n);leg(path.join(o,'x'));const d=new Date(Date.now()-alter*36e5);fs.utimesSync(o,d,d);return o;};
 const reste=[ordner('bec-chrome-Ab12Cd',5),ordner('bec-Zz99yy',5),ordner('darts-live-real-Ab12Cd',5)],fremd=[ordner('bec-chrome-Ab12Ce',0),ordner('becher-Ab12Cd',5),ordner('BullseyeClub-Update',5),ordner('darts-fotos',5),ordner('bec-sicherung',5)];
 const geladen=[S('1.0.0'),S('2.0.0')].map(n=>leg(path.join(temp,'BullseyeClub-Update',n))),frueher=new Date(Date.now()-5*36e5);fs.utimesSync(geladen[0],frueher,frueher);reste.push(geladen[0]);fremd.push(geladen[1]);
 const r=await aufraeumen(p,{github,temp});
 for(const f of [apk,gleich,veroeffentlicht,alt,...reste])assert.ok(!fs.existsSync(f),'weg: '+f);for(const f of [...behalten,...fremd])assert.ok(fs.existsSync(f),'bleibt: '+f);
 assert.equal(r.weg.length,8);assert.equal(r.bytes,48);assert.equal(r.bleibt.length,3);
});

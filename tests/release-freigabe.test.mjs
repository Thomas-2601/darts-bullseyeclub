// Schutzregeln der Veröffentlichung gegen ein nachgebautes GitHub: eigener Ordner, eigenes Git, kein Netz.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {REPO,echtesZiel,veroeffentlichen} from '../tools/release/lib/veroeffentlichen.mjs';import {freigabecode,notiztext,planung} from '../tools/release/lib/vorbereiten.mjs';import {sha} from '../tools/release/lib/werkzeug.mjs';
const GH=fileURLToPath(new URL('../tools/release/probe/gh-probe.mjs',import.meta.url));
const g=(d,...a)=>execFileSync('git',['-C',d,...a],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim(),w=(f,t)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,t);};
function aufbau(t,{sperre=false}={}){
 const o=fs.mkdtempSync(path.join(os.tmpdir(),'bec-frei-')),fern=path.join(o,'fern.git'),p=path.join(o,'projekt'),D=path.join(o,'github');t.after(()=>fs.rmSync(o,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
 execFileSync('git',['init','-q','--bare','-b','main',fern]);execFileSync('git',['init','-q','-b','main',p]);g(p,'config','user.name','Test');g(p,'config','user.email','test@example.invalid');g(p,'config','core.autocrlf','false');g(p,'remote','add','origin',fern);
 w(path.join(p,'.gitignore'),'/release/\n');w(path.join(p,'a.txt'),'alt');w(path.join(p,'CHANGELOG.md'),'# 1.0.0 – 01.01.2026\n- Start.\n');w(path.join(p,'app/web/release-safety.mjs'),"export const APP_VERSION='1.0.0';");w(path.join(p,'tools/release/sperren.json'),JSON.stringify(sperre?[{version:'1.1.0',text:'Praxistest fehlt',erledigt:null}]:[]));
 g(p,'add','-A');g(p,'commit','-q','-m','1.0.0');g(p,'tag','v1.0.0');g(p,'push','-q','origin','main','--tags');g(p,'checkout','-q','-b','arbeit');
 g(p,'checkout','-q','-b','release/1.1.0');w(path.join(p,'a.txt'),'neu');g(p,'commit','-qam','1.1.0');const commit=g(p,'rev-parse','HEAD');g(p,'checkout','-q','arbeit');
 const r=path.join(p,'release','1.1.0'),dateien=['BullseyeClub-PWA-1.1.0.zip','BullseyeClub-Setup-1.1.0.exe'].map(name=>{const b='Inhalt '+name;w(path.join(r,'dateien',name),b);return {name,groesse:b.length,sha256:sha(b)};});
 const m={version:'1.1.0',commit,zweig:'release/1.1.0',punkte:['Neu.'],dateien,tests:[]};m.code=freigabecode(m);w(path.join(r,'manifest.json'),JSON.stringify(m));w(path.join(r,'notizen.md'),notiztext(m));
 const ziel=(x={},fehler='')=>({gh:[process.execPath,GH],repo:REPO,remote:'origin',echt:false,takt:10,ciFrist:2000,env:{GH_PROBE:D,GH_PROBE_FERN:fern,GH_PROBE_FEHLER:fehler},hole:async()=>({ok:true,groesse:dateien[1].groesse}),...x});
 return {p,r,m,fern,ziel,los:(x,f,code=m.code)=>veroeffentlichen(p,code,{ziel:ziel(x,f)}),stand:()=>JSON.parse(fs.readFileSync(path.join(D,'releases.json'),'utf8')),aufrufe:()=>fs.existsSync(path.join(D,'aufrufe.txt'))?fs.readFileSync(path.join(D,'aufrufe.txt'),'utf8'):''};
}
const nichtsPassiert=a=>{assert.doesNotMatch(a.aufrufe(),/release (create|upload|edit)/);assert.equal(g(a.fern,'rev-parse','main'),g(a.p,'rev-parse','v1.0.0'));};
test('Freigabe',{concurrency:6},async t=>{
 const l=[],fall=(n,f)=>l.push(t.test(n,f));
 fall('guter Weg: Entwurf, main, Tests, sichtbar, Tag, Projekt nachgezogen; zweiter Aufruf ändert nichts',async t=>{
  const a=aufbau(t),e=await a.los();assert.equal(e.commit,a.m.commit);const r=a.stand()[0];assert.equal(r.isDraft,false);assert.equal(r.assets.length,2);assert.match(r.body,/^- Neu\./);assert.equal(g(a.fern,'rev-parse','v1.1.0'),a.m.commit);assert.equal(g(a.fern,'rev-parse','main'),a.m.commit);
  assert.equal(g(a.p,'rev-parse','main'),a.m.commit);assert.equal(g(a.p,'rev-parse','arbeit'),a.m.commit);
  const s=a.aufrufe();assert.ok(s.indexOf('--draft --title')<s.indexOf('run list')&&s.indexOf('run list')<s.indexOf('--draft=false'));
  g(a.p,'branch','-D','release/1.1.0');const n=s.length;await a.los();assert.doesNotMatch(a.aufrufe().slice(n),/create|upload|edit/);
 });
 fall('falscher oder fehlender Code',async t=>{const a=aufbau(t);for(const c of ['1.1.0-0000-0000','','1.1.0'])await assert.rejects(a.los({},'',c),/keine vorbereitete Version/);nichtsPassiert(a);});
 fall('Datei nach der Freigabe verändert',async t=>{const a=aufbau(t);fs.appendFileSync(path.join(a.r,'dateien','BullseyeClub-Setup-1.1.0.exe'),'x');await assert.rejects(a.los(),/nach der Freigabe verändert/);nichtsPassiert(a);});
 fall('Manifest oder Zweig nach der Freigabe verändert',async t=>{
  const a=aufbau(t),f=path.join(a.r,'manifest.json');fs.writeFileSync(f,JSON.stringify({...a.m,punkte:['Anders.']}));await assert.rejects(a.los(),/Manifest/);fs.writeFileSync(f,JSON.stringify(a.m));
  g(a.p,'branch','-f','release/1.1.0','v1.0.0');await assert.rejects(a.los(),/Zweig release\/1\.1\.0 wurde/);nichtsPassiert(a);});
 fall('offene Sperre hält die echte Veröffentlichung auf, erledigt mit Nachweis gibt sie frei',async t=>{
  const a=aufbau(t,{sperre:true}),x={echt:undefined};await assert.rejects(a.los(x),/gesperrt: Praxistest fehlt/);nichtsPassiert(a);
  w(path.join(a.p,'tools/release/sperren.json'),JSON.stringify([{version:'1.1.0',text:'Praxistest fehlt',erledigt:'02.01.2026, 120 Würfe'}]));assert.equal((await a.los(x)).version,'1.1.0');});
 fall('auf GitHub kam etwas dazu',async t=>{const a=aufbau(t),z=path.join(a.p,'..','zweiter');execFileSync('git',['clone','-q',a.fern,z],{stdio:'ignore'});g(z,'config','user.name','T');g(z,'config','user.email','t@example.invalid');w(path.join(z,'b.txt'),'b');g(z,'add','-A');g(z,'commit','-qm','b');g(z,'push','-q');await assert.rejects(a.los(),/Änderungen dazu/);assert.doesNotMatch(a.aufrufe(),/create/);});
 fall('Hochladen reißt ab: derselbe Aufruf holt fehlende Dateien nach',async t=>{const a=aufbau(t);await a.los({},'upload');assert.equal(a.stand()[0].assets.length,2);assert.equal((a.aufrufe().match(/release upload/g)).length,2);});
 fall('Prüfsumme bei GitHub weicht ab: bleibt Entwurf, main unverändert',async t=>{const a=aufbau(t);await assert.rejects(a.los({},'digest'),/unvollständig/);assert.equal(a.stand()[0].isDraft,true);assert.equal(g(a.fern,'rev-parse','main'),g(a.p,'rev-parse','v1.0.0'));});
 fall('Tests auf GitHub rot: bleibt Entwurf ohne Tag, danach fortsetzbar',async t=>{const a=aufbau(t);await assert.rejects(a.los({},'ci'),/nicht bestanden/);assert.equal(a.stand()[0].isDraft,true);assert.throws(()=>g(a.fern,'rev-parse','--verify','v1.1.0'));await a.los();assert.equal(a.stand()[0].isDraft,false);assert.equal((a.aufrufe().match(/release create/g)).length,1);});
 fall('Version gibt es schon mit anderem Inhalt',async t=>{const a=aufbau(t);g(a.fern,'tag','v1.1.0','main');await assert.rejects(a.los(),/schon mit anderem Inhalt/);assert.doesNotMatch(a.aufrufe(),/create/);});
 fall('echtes Ziel nur aus dem echten Projekt',async t=>{const a=aufbau(t);await assert.rejects(a.los({echt:true}),/anderes GitHub-Projekt/);nichtsPassiert(a);assert.equal(echtesZiel().repo,'Thomas-2601/darts-bullseyeclub');});
 fall('Planung: offene Änderungen und fehlender Stand werden gemeldet',async t=>{
  const a=aufbau(t);w(path.join(a.p,'app/web/x.mjs'),'1');await assert.rejects(planung(a.p),/nicht eingecheckte Änderungen/);g(a.p,'add','-A');g(a.p,'commit','-qm','Neue Karte');const r=await planung(a.p);assert.equal(r.version,'1.1.0');assert.deepEqual(r.punkte,['Neue Karte.']);
  g(a.p,'tag','v1.1.0');await assert.rejects(planung(a.p),/gibt es schon/);});
 await Promise.all(l);
});

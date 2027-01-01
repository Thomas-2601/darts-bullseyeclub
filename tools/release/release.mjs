// Versionen vorbereiten, ansehen, freigeben und proben. Anleitung: docs/RELEASE.md
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawn} from 'node:child_process';
import {gitOk,git,liesJson,mb,zeit} from './lib/werkzeug.mjs';import {planung,releaseOrdner,sperren,vorbereiten} from './lib/vorbereiten.mjs';
const projekt=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..'),[befehl='vorbereiten',...rest]=process.argv.slice(2),flags=rest.filter(x=>x.startsWith('--')),[wert]=rest.filter(x=>!x.startsWith('--'));
const melde=x=>{const z={läuft:'  …','fertig':'  ✓','übernommen':'  =','fehler':'  ✗'}[x.status];console.log(z+' '+x.titel+(x.status==='fertig'?' ('+zeit(x.sekunden)+')':x.status==='übernommen'?' (unverändert übernommen)':''));};
const sperre=()=>{const f=path.join(projekt,'release','laeuft.pid');fs.mkdirSync(path.dirname(f),{recursive:true});const alt=Number(fs.existsSync(f)&&fs.readFileSync(f,'utf8'));if(alt){let lebt=false;try{process.kill(alt,0);lebt=true;}catch{}if(lebt)throw Error('Es läuft schon ein Release-Befehl (Prozess '+alt+').');}fs.writeFileSync(f,String(process.pid));process.on('exit',()=>{try{fs.unlinkSync(f);}catch{}});};
const raeume=async ziel=>{const {aufGithub,aufraeumen}=await import('./lib/aufraeumen.mjs'),r=await aufraeumen(projekt,{github:await aufGithub(ziel)});console.log('Aufgeräumt: '+r.weg.length+' alte Dateien und Testordner, '+mb(r.bytes)+' frei.');for(const x of r.bleibt)console.log('  bleibt: '+x.datei+'  '+mb(x.groesse));};
const befehle={
 async vorbereiten(){
  sperre();const {m,vorschau}=await vorbereiten(projekt,{version:wert,neu:flags.includes('--neu'),melde}),su=k=>m.tests.reduce((a,t)=>a+t[k],0);
  console.log(`\nBullseyeClub ${m.version} ist vorbereitet (${m.grund}). Dauer ${zeit(m.sekunden)}. Nichts wurde veröffentlicht.`);
  console.log(`Tests: ${su('bestanden')} bestanden, 0 Fehler, ${su('uebersprungen')} übersprungen`);for(const d of m.dateien)console.log('  '+d.name+'  '+mb(d.groesse));
  for(const h of m.hinweise)console.log('Hinweis: '+h);for(const s of m.sperren)console.log('GESPERRT: '+s.text);
  console.log('Vorschau: '+vorschau+'\nFreigabe: npm run release:freigeben -- '+m.code);
  if(flags.includes('--zeigen')&&process.platform==='win32')spawn('explorer.exe',[vorschau],{detached:true,stdio:'ignore'}).unref();
 },
 // Bereitet vor (Fertiges wird übernommen) und legt aus genau diesem Installer eine Testversion an. Ohne Angabe neben dem Projektordner.
 async testversion(){
  sperre();const {m,ordner}=await vorbereiten(projekt,{melde}),{baueTestversion}=await import('./lib/testfassung.mjs'),ziel=path.resolve(wert??path.join(projekt,'..','BullseyeClub Testversion'));
  const r=await baueTestversion({setup:path.join(ordner,'dateien','BullseyeClub-Setup-'+m.version+'.exe'),quelle:path.join(ordner,'quelle'),version:m.version,stand:m.basis.slice(0,7),zwischen:path.join(ordner,'testversion'),ziel,melde:t=>console.log('  … '+t)});
  console.log('\nTestversion '+m.version+' ist fertig'+(r.ersetzt?', vorhandene Testdaten sind erhalten':'')+' ('+r.seiten+' Seiten geöffnet, keine Fehler).\nDoppelklick: '+r.exe);
 },
 async status(){
  const d=path.join(projekt,'release');for(const v of fs.existsSync(d)?fs.readdirSync(d):[]){const m=liesJson(path.join(d,v,'manifest.json')),f=liesJson(path.join(d,v,'veroeffentlicht.json'));if(f)console.log(v+': veröffentlicht, '+f.url);else if(m)console.log(v+': vorbereitet am '+m.datum+', Freigabecode '+m.code+(await git(projekt,'rev-parse','HEAD')!==m.basis?' (der Zweig ist inzwischen weiter)':''));else if(fs.existsSync(path.join(d,v,'stand.json')))console.log(v+': Vorbereitung unvollständig');}
  const p=await planung(projekt,wert);console.log(`Nächste Version: ${p.version} (${p.grund}), ${p.commits.length} Commits seit ${p.vorher}`);for(const x of p.punkte)console.log('  - '+x);for(const h of p.hinweise)console.log('Hinweis: '+h.text);for(const s of sperren(projekt,p.version))console.log('GESPERRT: '+s.text);
 },
 async freigeben(){
  if(!wert)throw Error('Freigabecode angeben, zum Beispiel: npm run release:freigeben -- 2.0.0-ABCD-1234');sperre();
  const {echtesZiel,veroeffentlichen}=await import('./lib/veroeffentlichen.mjs'),e=await veroeffentlichen(projekt,wert,{ziel:echtesZiel(),melde});
  console.log(`\nBullseyeClub ${e.version} ist veröffentlicht (${zeit(e.sekunden)}): ${e.url}`);for(const h of e.hinweise)console.log('Hinweis: '+h);
  await raeume(echtesZiel()).catch(x=>console.log('Hinweis: Aufräumen hat nicht geklappt: '+x.message)); // die Veröffentlichung steht schon
 },
 async aufraeumen(){sperre();await raeume((await import('./lib/veroeffentlichen.mjs')).echtesZiel());},
 async probe(){sperre();const {probelauf}=await import('./probe/probelauf.mjs');await probelauf(projekt,{melde,version:wert,behalten:flags.includes('--behalten')});},
 async verwerfen(){
  if(!/^\d+\.\d+\.\d+$/.test(wert??''))throw Error('Version angeben, zum Beispiel: npm run release:verwerfen -- 2.0.1');sperre();const o=releaseOrdner(projekt,wert);if(!fs.existsSync(o))throw Error('Version '+wert+' ist nicht vorbereitet.');
  await gitOk(projekt,'worktree','remove','--force',path.join(o,'quelle'));fs.rmSync(o,{recursive:true,force:true,maxRetries:5,retryDelay:200});await git(projekt,'worktree','prune');await gitOk(projekt,'branch','-D','release/'+wert);console.log('Vorbereitung von '+wert+' verworfen. An GitHub wurde nichts geändert.');
 }
};
try{if(!befehle[befehl])throw Error('Unbekannter Befehl: '+befehl+'. Möglich: '+Object.keys(befehle).join(', '));await befehle[befehl]();process.exit(0);}
catch(e){console.error('\nAbgebrochen'+(e.schritt?' bei „'+e.schritt+'“':'')+': '+e.message);if(process.env.RELEASE_DEBUG)console.error(e.stack);process.exit(1);}

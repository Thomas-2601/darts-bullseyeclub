// Vollständiger Probelauf: Vorbereitung, simulierte Veröffentlichung und echtes Update einer Probefassung von der letzten auf die neue Version.
// Alles liegt in release/probe. GitHub wird nicht angesprochen, die installierte App und ihre Daten werden nicht berührt.
import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
import {git,lauf,schreibJson,warte,zeit} from '../lib/werkzeug.mjs';import {vorbereiten} from '../lib/vorbereiten.mjs';import {REPO,veroeffentlichen} from '../lib/veroeffentlichen.mjs';
import {installer} from '../lib/bauen.mjs';import {ANSCHLUSS,laeuft,nimmAnschluss,profil,starte,verbinde} from '../lib/probefassung.mjs';import {server} from './server.mjs';import {PROBE_NAME} from '../../../desktop/src/probe.mjs';
const HIER=path.dirname(fileURLToPath(import.meta.url)),weg=d=>fs.rmSync(d,{recursive:true,force:true,maxRetries:10,retryDelay:300});
const PROBE_BAU=['-c.appId=de.bullseyeclub.probe','-c.productName='+PROBE_NAME,'-c.extraMetadata.name=bullseyeclub-probe','-c.extraMetadata.productName='+PROBE_NAME,'-c.nsis.shortcutName='+PROBE_NAME,'-c.nsis.createDesktopShortcut=false','-c.nsis.createStartMenuShortcut=false'];
// Fingerabdruck der installierten App: Einträge in der Programmliste, Programmdateien und laufende Prozesse.
export async function installierteApp(){
 const ps="$e=Get-ItemProperty 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' -EA SilentlyContinue|?{$_.DisplayName -like 'BullseyeClub*'}|%{$_.DisplayName+'|'+$_.UninstallString};$p=Get-Process BullseyeClub -EA SilentlyContinue|?{$_.Path -notlike '*\\release\\*'}|sort Id|%{'Prozess '+$_.Id+' '+$_.Path};$f=(@($p|%{($_ -split ' ',3)[2]})+'C:\\Program Files\\BullseyeClub\\BullseyeClub.exe')|sort -u|?{Test-Path $_}|%{Split-Path $_}|sort -u|%{Get-ChildItem $_ -Recurse -File|%{$_.FullName+'|'+$_.Length+'|'+$_.LastWriteTimeUtc.Ticks}};@($e)+@($p)+@($f) -join \"`n\"";
 return (await lauf('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps])).out.trim();
}
async function setup(exe,args){const k=spawn(exe,args,{windowsVerbatimArguments:true,stdio:'ignore'});const c=await Promise.race([new Promise((ja,nein)=>{k.once('exit',ja);k.once('error',nein);}),warte(120000).then(()=>'Zeit abgelaufen')]);if(c!==0)throw Error(path.basename(exe)+' endete mit '+c);}

// Die Kennung der Autodarts-Quelle (epoch) entsteht bei jedem Programmstart neu. Alles andere am Wurf-Eingang muss gleich bleiben.
export function gleichBisAufQuelle(k,x,y){
 const ohne=g=>{const {epoch,...rest}=g;return rest;};if(k==='wurfEingang'&&x&&y&&typeof y.epoch==='string'){x=ohne(x);y=ohne(y);}
 return JSON.stringify(x)===JSON.stringify(y);
}
const WURFZAHL="new Promise((r,x)=>{const o=indexedDB.open('bullseyeclub-wuerfe');o.onerror=x;o.onsuccess=()=>{const q=o.result.transaction('wuerfe').objectStore('wuerfe').count();q.onsuccess=()=>{r(q.result);o.result.close();};};})";
const SPEICHER_LEEREN="(async()=>{localStorage.clear();for(const d of await indexedDB.databases())await new Promise((r,x)=>{const q=indexedDB.deleteDatabase(d.name);q.onsuccess=r;q.onerror=x;q.onblocked=()=>x(Error('Speicher belegt: '+d.name));});localStorage.setItem('bullseyeclub.welcomed','1');})()";

export async function updateProbe({ordner,alt,neu,srv,daten}){
 const programm=path.join(ordner,'installiert',PROBE_NAME),exe=path.join(programm,PROBE_NAME+'.exe'),unins=path.join(programm,'Uninstall '+PROBE_NAME+'.exe'),erg=[];weg(path.join(ordner,'installiert'));let s;
 try{
  await setup(alt.datei,['/S','/currentuser','/D='+programm]);if(!fs.existsSync(exe))throw Error('Alte Probefassung wurde nicht installiert');profil(programm,{server:srv.url});
  s=await starte(exe);const v0=await s.js("import('./release-safety.mjs').then(m=>m.APP_VERSION)");if(v0!==alt.version)throw Error('Alte Probefassung zeigt '+v0);
  const start=await s.js('location.href');await s.ruf('Page.enable');await s.ruf('Page.navigate',{url:new URL('style.css',start).href});await s.bis("location.pathname.endsWith('style.css')&&document.readyState==='complete'",'Daten einspielen');
  await s.js(SPEICHER_LEEREN); // sonst gilt der Altbestand an Würfen in Version 2 nach dem ersten, leeren Start schon als übernommen
  await s.js(`for(const [k,v] of Object.entries(${JSON.stringify(daten)}))localStorage.setItem(k,v)`);await s.ruf('Page.navigate',{url:start});
  await s.bis("!!document.querySelector('#app')?.innerHTML&&document.querySelector('[data-action=\"upd-open\"]')?.innerText.includes('"+neu.version+"')",'Update-Hinweis in der alten Version');erg.push('Version '+alt.version+' bietet das Update auf '+neu.version+' von selbst an');
  const vorher=await s.js('Object.fromEntries(Object.entries(localStorage))');
  await s.js("document.querySelector('[data-action=\"upd-open\"]').click()");await s.bis("!!document.querySelector('[data-action=\"upd-now\"]')",'Knopf „Jetzt aktualisieren“');profil(programm,{server:srv.url,debugPort:ANSCHLUSS.neu});await s.js("document.querySelector('[data-action=\"upd-now\"]').click()");
  const t=Date.now();while(await laeuft()){const f=await s.js("document.querySelector('.upd-banner .bad')?.innerText??''").catch(()=>'');if(f)throw Error('App meldet: '+f);if(Date.now()-t>90000)throw Error('Alte Fassung schließt sich nicht');await warte(150);}
  erg.push('Laden, Signaturprüfung und Schließen nach einem Klick');
  nimmAnschluss(ANSCHLUSS.neu);s=await verbinde(programm,60000);await s.bis("import('./release-safety.mjs').then(m=>m.APP_VERSION==='"+neu.version+"')",'neue Version läuft',20000);erg.push('Installer lief still, Version '+neu.version+' startete von selbst');
  await warte(1500);const nachher=await s.js('Object.fromEntries(Object.entries(localStorage))'),K='darts-tracker-next-v1',a=JSON.parse(vorher[K]),b=JSON.parse(nachher[K]),fehlt=[];
  for(const k of Object.keys(a))if(!['liveCameraConsumed'].includes(k)&&!gleichBisAufQuelle(k,a[k],b[k]))fehlt.push(k);if(fehlt.length)throw Error('Nach dem Update verändert: '+fehlt.join(', '));
  erg.push(`Daten unverändert: ${b.matches.length} Partien, ${b.trainingSessionsV1.length} Trainingseinheiten, laufendes Spiel ${b.active?'vorhanden':'fehlt'}`);
  const w=await s.bis(WURFZAHL,'Wurfarchiv').catch(()=>0),soll=JSON.parse(daten['bullseyeclub.autodartsWuerfe.v1']).length;if(w!==soll)throw Error('Wurfarchiv hat '+w+' statt '+soll+' Würfe');erg.push(w+' gespeicherte Würfe übernommen');
  await s.bis("document.querySelector('.upd-chip')?.innerText.includes('aktuell')",'Meldung „aktuell“');if(s.fehler.length)throw Error('Fehler in der Oberfläche: '+s.fehler[0]);
  // Ab 2.0 gibt es für den Rückweg keinen „Stand vor Version 2.0“, dann zählt die gewöhnliche Vollsicherung über den Knopf in den Einstellungen.
  const ab2=!!a.wurfEingang,sicherung=ab2?'Vollsicherung':'Vollsicherung „Stand vor Version 2.0“';let vorstand;
  if(ab2){
   await s.js("(()=>{window.__voll=null;const o=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{b.text().then(t=>window.__voll=t);return o(b);};location.hash='settings';})()");
   await s.bis("(()=>{const k=document.querySelector('[data-action=\"full-export\"]');if(!k)return false;k.click();return true;})()",'Knopf „Vollständiges Backup“');vorstand=await s.bis('window.__voll','Vollsicherung der neuen Version');
  }else vorstand=await s.js("Promise.all([import('./vorstand.mjs'),import('./full-backup.mjs')]).then(async([v,f])=>JSON.stringify(await f.makeSnapshot((await v.vorstandVoll(await (await v.idbStand()).lese())).d)))");
  await s.beende();s=null;
  // Rückweg: alte Version darüber installieren, danach die abgelegte Vollsicherung über die Oberfläche der alten Version einlesen.
  await setup(alt.datei,['/S','/currentuser','/D='+programm]);nimmAnschluss(ANSCHLUSS.alt);profil(programm,{server:srv.url});s=await starte(exe);
  const v1=await s.js("import('./release-safety.mjs').then(m=>m.APP_VERSION)");if(v1!==alt.version)throw Error('Nach dem Rückweg läuft '+v1);
  const offen=await s.js("import('./store.mjs').then(m=>{const d=m.load(localStorage);return [d.matches.length,d.trainingSessionsV1.length,!!d.active];})");if(offen.join()!==[a.matches.length,a.trainingSessionsV1.length,!!a.active].join())throw Error('Version '+alt.version+' liest nach dem Rückweg nur '+offen.join(', '));
  if(s.fehler.length)throw Error('Fehler in der alten Oberfläche: '+s.fehler[0]);erg.push('Rückweg: Version '+alt.version+' darüber installiert, öffnet alle '+offen[0]+' Partien und '+offen[1]+' Trainingseinheiten');
  const datei=path.join(ordner,ab2?'vollsicherung.json':'stand-vor-2.0.json');fs.writeFileSync(datei,vorstand);
  const da=await s.js('location.href');await s.ruf('Page.enable');await s.ruf('Page.navigate',{url:new URL('style.css',da).href});await s.bis("location.pathname.endsWith('style.css')&&document.readyState==='complete'",'Speicher leeren');await s.js(SPEICHER_LEEREN);
  await s.ruf('Page.navigate',{url:da.split('#')[0]+'#settings'});await s.bis("!!document.querySelector('#full-import')",'Einstellungen der alten Version');await s.js('window.confirm=()=>true');
  const {root}=await s.ruf('DOM.getDocument'),{nodeId}=await s.ruf('DOM.querySelector',{nodeId:root.nodeId,selector:'#full-import'});await s.ruf('DOM.setFileInputFiles',{nodeId,files:[datei]});
  await s.bis("(()=>{const b=document.querySelector('[data-action=\"full-restore\"]');if(!b||b.disabled)return false;b.click();return true;})()",'Alte Version nimmt die Vollsicherung an');
  const zurueck=JSON.parse(await s.bis("localStorage.getItem('"+K+"')",'Wiederhergestellter Stand')),anders=Object.keys(a).filter(k=>!gleichBisAufQuelle(k,a[k],zurueck[k]));if(anders.length)throw Error('Rückweg verändert: '+anders.join(', '));
  const wz=ab2?await s.bis(WURFZAHL,'Wurfarchiv der alten Version').catch(()=>0):await s.js("JSON.parse(localStorage.getItem('bullseyeclub.autodartsWuerfe.v1')??'[]').length");if(wz!==soll)throw Error('Rückweg: '+wz+' statt '+soll+' Würfe');
  if(s.fehler.length)throw Error('Fehler in der alten Oberfläche: '+s.fehler[0]);erg.push(sicherung+' dort eingelesen: Daten und '+wz+' Würfe identisch');await s.beende();s=null;
 }finally{
  if(s)await s.beende().catch(()=>{});nimmAnschluss(ANSCHLUSS.alt);
  if(fs.existsSync(unins)){await setup(unins,['/S','/currentuser']).catch(()=>{});for(let i=0;i<100&&fs.existsSync(exe);i++)await warte(200);if(fs.existsSync(exe))erg.push('ACHTUNG: Die Probefassung wurde nicht vollständig entfernt: '+programm);else erg.push('Probefassung wieder entfernt');}
 }
 return erg;
}
export async function probelauf(projekt,{melde,version,behalten}){
 const t0=performance.now(),o=path.join(projekt,'release','probe'),fern=path.join(o,'fern.git'),arbeit=path.join(o,'arbeit'),ghDir=path.join(o,'github'),schritte=[];
 const schritt=async(titel,tun)=>{const t=performance.now();console.log('\n'+titel);try{const r=await tun();schritte.push({titel,sekunden:(performance.now()-t)/1000,ergebnis:r?.zeilen??[]});for(const z of r?.zeilen??[])console.log('  ✓ '+z);return r;}catch(e){throw Object.assign(e,{schritt:titel});}};
 const soll=async(tun,muster)=>{try{await tun();}catch(e){if(muster.test(e.message))return;throw e;}throw Error('Hätte abgelehnt werden müssen: '+muster);};
 if(await laeuft())throw Error('Es läuft noch eine Probefassung.');if(await git(projekt,'status','--porcelain'))throw Error('Der Probelauf prüft den eingecheckten Stand. Bitte zuerst alles einchecken.');
 const vorApp=await installierteApp();weg(o);let srv;
 try{
  await schritt('1. Abgeschottete Kopie anlegen',async()=>{
   await git(projekt,'clone','-q','--bare','--no-local',projekt,fern);const main=await git(projekt,'rev-parse','origin/main');
   for(const b of (await git(fern,'for-each-ref','--format=%(refname)','refs/heads')).split('\n'))if(b!=='refs/heads/main')await git(fern,'update-ref','-d',b);await git(fern,'update-ref','refs/heads/main',main);await git(fern,'symbolic-ref','HEAD','refs/heads/main');
   await lauf('git',['clone','-q',fern,arbeit]);await git(arbeit,'fetch','-q',projekt,'HEAD');await git(arbeit,'checkout','-q','-B','probe','FETCH_HEAD');
   for(const k of ['user.name','user.email'])await git(arbeit,'config',k,await git(projekt,'config',k));return {zeilen:['GitHub-Ersatz und Projektkopie auf Stand '+(await git(arbeit,'rev-parse','--short','HEAD'))]};
  });
  const {m}=await schritt('2. Version vorbereiten wie im Ernstfall',async()=>{const r=await vorbereiten(arbeit,{version,werkzeuge:projekt,melde});return {...r,zeilen:[`Version ${r.m.version}, ${r.m.tests.reduce((a,t)=>a+t.bestanden,0)} Tests bestanden, ${zeit(r.m.sekunden)}`]};});
  srv=await server(ghDir);const env={GH_PROBE:ghDir,GH_PROBE_FERN:fern},ziel={gh:[process.execPath,path.join(HIER,'gh-probe.mjs')],repo:REPO,remote:'origin',echt:false,takt:100,ciFrist:5000,env,hole:srv.hole};
  await schritt('3. Veröffentlichung simulieren',async()=>{
   await soll(()=>veroeffentlichen(arbeit,m.version+'-0000-0000',{ziel}),/keine vorbereitete Version/);
   await soll(()=>veroeffentlichen(arbeit,m.code,{ziel:{...ziel,env:{...env,GH_PROBE_FEHLER:'ci'}}}),/nicht bestanden/);if((await srv.hole('https://api.github.com/repos/'+REPO+'/releases/latest')).ok)throw Error('Entwurf ist sichtbar');
   const e=await veroeffentlichen(arbeit,m.code,{ziel,melde});return {zeilen:['Falscher Freigabecode abgelehnt','Rote GitHub-Tests: Version blieb unsichtbarer Entwurf, zweiter Aufruf setzte fort','Version '+e.version+' im GitHub-Ersatz sichtbar, Prüfsummen und Tag stimmen']};
  });
  const quelle=path.join(o,'quelle-neu'),alt=path.join(o,'quelle-alt'),[ia,ineu]=(await schritt('4. Probefassungen von '+m.vorher+' und '+m.version+' bauen',async()=>{
   await git(arbeit,'worktree','add','-q','--detach',quelle,m.commit);await git(arbeit,'worktree','add','-q','--detach',alt,'v'+m.vorher);
   // Die alte Version bekommt nur den Programmrahmen mit der Abschottung. Oberfläche und Update-Weg sind unverändert die ausgelieferten.
   weg(path.join(alt,'desktop','src'));fs.cpSync(path.join(quelle,'desktop','src'),path.join(alt,'desktop','src'),{recursive:true});
   const bau=(q,n)=>installer({quelle:q,projekt,log:path.join(o,'bau-'+n+'.txt'),aus:path.join(o,'bau-'+n),zusatz:PROBE_BAU,env:{ELECTRON_BUILDER_COMPRESSION_LEVEL:'1'}});
   const l=await Promise.all([bau(alt,'alt'),bau(quelle,'neu')]);return {l,zeilen:['Zwei signierte Installer mit eigener Kennung „'+PROBE_NAME+'“']};})).l;
  srv.ersatz['BullseyeClub-Setup-'+m.version+'.exe']=ineu;
  await schritt('5. Update von '+m.vorher+' auf '+m.version+' und zurück',async()=>{
   const {szenen}=await import(pathToFileURL(path.join(HIER,'..','szenen.mjs')).href),l=szenen(),db=l.find(x=>x.bild==='matchende').db,w={...l.find(x=>x.bild==='camera').ls},K='bullseyeclub.autodartsWuerfe.v1';
   // 1.18 behält nur die neuesten 5000 Würfe. Mehr kann ein echter Bestand vor dem Update nicht haben.
   w[K]=JSON.stringify(JSON.parse(w[K]).slice(-5000));
   return {zeilen:await updateProbe({ordner:o,alt:{datei:ia,version:m.vorher},neu:{version:m.version},srv,daten:{'darts-tracker-next-v1':JSON.stringify({...db,active:l.find(x=>x.bild==='klaerung').db.active}),'bullseyeclub.welcomed':'1',...w}})};});
  await schritt('6. Installierte App unberührt',async()=>{const n=await installierteApp();if(n!==vorApp)throw Error('Die installierte App hat sich während des Probelaufs verändert');return {zeilen:['Einträge, Programmdateien und laufende Prozesse sind gleich geblieben']};});
  const b={version:m.version,vorher:m.vorher,am:new Date().toISOString(),sekunden:(performance.now()-t0)/1000,schritte,tests:m.tests,zeiten:m.zeiten,aufrufe:fs.readFileSync(path.join(ghDir,'aufrufe.txt'),'utf8').trim().split('\n')};schreibJson(path.join(projekt,'release','probelauf.json'),b);
  fs.copyFileSync(path.join(arbeit,'release',m.version,'vorschau.html'),path.join(projekt,'release','probelauf-vorschau.html'));
  console.log('\nProbelauf bestanden in '+zeit(b.sekunden)+'. Bericht: '+path.join(projekt,'release','probelauf.json'));if(!behalten){await srv.zu();srv=null;weg(o);}return b;
 }finally{await srv?.zu();}
}

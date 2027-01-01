// Bereitet eine Version vollständig vor, in einem eigenen Arbeitsbaum. Der Projektordner und GitHub bleiben unverändert.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {ablauf,git,gitOk,lauf,lies,liesJson,schreib,schreibJson,sha,shaDatei} from './werkzeug.mjs';
import {plane} from './notizen.mjs';import {GRUPPEN,gruppe,hoechsterStand} from './pruefen.mjs';import {unterschied} from './png.mjs';import {handbuchDatei,handbuchPruefen} from './handbuch.mjs';
import * as Bau from './bauen.mjs';import {rundgang} from './probefassung.mjs';import {vorschau} from './vorschau.mjs';
const HIER=path.dirname(fileURLToPath(import.meta.url));
const PROGRAMM=/^(app\/(web|engine|engine-compat|modules|legacy|tools)|camera\/(src|web|tools)|desktop\/(src|build|build-res)|pwa)\/(?!.*tests?\/)|^desktop\/electron-builder\.yml$/;
export const releaseOrdner=(projekt,version)=>path.join(projekt,'release',version);
export const aktuelleVersion=wurzel=>/APP_VERSION='([^']+)'/.exec(lies(path.join(wurzel,'app','web','release-safety.mjs')))?.[1];
export const sperren=(projekt,version)=>(liesJson(path.join(projekt,'tools','release','sperren.json'),[])).filter(s=>!s.erledigt&&(!s.version||s.version===version));
export const freigabecode=m=>{const h=sha(JSON.stringify([m.version,m.commit,m.punkte,m.dateien.map(d=>[d.name,d.groesse,d.sha256])])).toUpperCase();return m.version+'-'+h.slice(0,4)+'-'+h.slice(4,8);};
export const notiztext=m=>m.punkte.map(p=>'- '+p).join('\n')+'\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)\n';

export async function commitsSeit(projekt,basis){
 const roh=await git(projekt,'-c','core.quotepath=off','log','--reverse','--no-merges','--name-only','--format=%x1e%H%x1f%s%x1f%b%x1f',basis+'..HEAD'),l=roh.split('\x1e').slice(1).map(b=>{const [id,titel,text,dateien]=b.split('\x1f');const d=dateien.trim().split('\n').filter(Boolean);return {id,titel,text,programm:d.some(f=>PROGRAMM.test(f)),notiz:d.includes('CHANGELOG.md')};});
 const letzte=l.findLastIndex(c=>c.notiz);return l.map((c,i)=>({...c,nachNotiz:i>letzte}));
}
// Was würde veröffentlicht? Nur lesen, dauert unter einer Sekunde.
export async function planung(projekt,version){
 const offen=await git(projekt,'status','--porcelain');if(offen)throw Error('Im Projektordner liegen nicht eingecheckte Änderungen. Sie wären in der neuen Version nicht enthalten:\n'+offen.split('\n').slice(0,10).join('\n'));
 const vorher=aktuelleVersion(projekt),basis='v'+vorher,kopf=await git(projekt,'rev-parse','HEAD');
 const da=()=>gitOk(projekt,'rev-parse','--verify','--quiet',basis+'^{commit}');
 if(!await da()){await gitOk(projekt,'fetch','-q','origin','tag',basis);if(!await da())throw Error('Der Stand der Version '+vorher+' (Tag '+basis+') fehlt, auch auf GitHub.');}
 if(!await gitOk(projekt,'merge-base','--is-ancestor',basis,'HEAD'))throw Error('Dieser Zweig enthält Version '+vorher+' nicht vollständig.');
 if(await gitOk(projekt,'rev-parse','--verify','--quiet','refs/remotes/origin/main')&&!await gitOk(projekt,'merge-base','--is-ancestor','origin/main','HEAD'))throw Error('Auf GitHub (main) gibt es Änderungen, die hier fehlen. Bitte zuerst zusammenführen.');
 const commits=await commitsSeit(projekt,basis),p=plane({changelog:lies(path.join(projekt,'CHANGELOG.md')),aktuell:vorher,commits,version});
 if(await gitOk(projekt,'rev-parse','--verify','--quiet','refs/tags/v'+p.version))throw Error('Version '+p.version+' gibt es schon.');
 return {...p,vorher,kopf,zweig:await git(projekt,'rev-parse','--abbrev-ref','HEAD'),commits};
}
async function arbeitsbaumWeg(projekt,quelle){await gitOk(projekt,'worktree','remove','--force',quelle);fs.rmSync(quelle,{recursive:true,force:true,maxRetries:5,retryDelay:200});await git(projekt,'worktree','prune');}

export async function vorbereiten(projekt,{version,neu=false,melde=()=>{},werkzeuge=projekt,datum=new Date().toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})}={}){
 const t0=performance.now(),p=await planung(projekt,version),ziel=releaseOrdner(projekt,p.version),quelle=path.join(ziel,'quelle'),dateien=path.join(ziel,'dateien'),protokoll=path.join(ziel,'protokoll'),standDatei=path.join(ziel,'stand.json');
 Bau.bauWerkzeuge(werkzeuge);Bau.siebenZip();
 if(neu)fs.rmSync(standDatei,{force:true});fs.rmSync(path.join(ziel,'freigabe.json'),{force:true});
 const eingang=sha(JSON.stringify([p.kopf,p.version,p.punkte,datum])),zweig='release/'+p.version,commitOk=async w=>await gitOk(quelle,'rev-parse','HEAD')&&await git(quelle,'rev-parse','HEAD')===w.commit&&!await git(quelle,'status','--porcelain');
 const stand={name:'stand',titel:'Version, Notizen, Handbuchbilder und Prüfsummen',schluessel:()=>eingang,gueltig:async w=>await commitOk(w)&&w.bilder.every(b=>fs.existsSync(b.neu)),tun:async()=>{
  await arbeitsbaumWeg(projekt,quelle);fs.rmSync(dateien,{recursive:true,force:true});fs.mkdirSync(ziel,{recursive:true});await git(projekt,'worktree','add','--detach',quelle,p.kopf);
  const {bumpFiles}=await import(pathToFileURL(path.join(HIER,'..','..','bump-version.mjs')).href);
  bumpFiles(quelle,p.version,datum,p.punkte.map(x=>'- '+x).join('\n'));
  const pn=liesJson(path.join(projekt,'release','pruefstand-neu.json'));if(pn){const f=path.join(quelle,'tools','release','pruefstand.json');schreibJson(f,hoechsterStand(liesJson(f,{}),pn));}
  const auf=path.join(ziel,'bilder'),alt=path.join(quelle,'app','web','handbuch');fs.rmSync(auf,{recursive:true,force:true});
  const t=performance.now();await lauf(process.execPath,['tools/release/bilder.mjs',path.join(auf,'neu')],{cwd:quelle,log:path.join(protokoll,'bilder.txt'),frist:120000});const bildzeit=(performance.now()-t)/1000;
  const bilder=fs.readdirSync(path.join(auf,'neu')).sort().map(n=>{const f=path.join(auf,'neu',n),a=path.join(alt,n),da=fs.existsSync(a),d=da?unterschied(fs.readFileSync(a),fs.readFileSync(f)):1,status=!da?'neu':d>.0002?'geändert ('+(d*100).toFixed(1).replace('.',',')+' % der Bildpunkte)':'gleich';let kopie=null;
   if(status!=='gleich'){if(da){kopie=path.join(auf,'alt',n);fs.mkdirSync(path.dirname(kopie),{recursive:true});fs.copyFileSync(a,kopie);}fs.copyFileSync(f,a);}return {name:n.replace('.png',''),status,neu:f,alt:kopie};});
  const h=await handbuchPruefen(quelle);if(h.fehler.length)throw Error('Handbuch: '+h.fehler.join('; '));
  const summen=await Bau.pruefsummen(quelle);
  await git(quelle,'add','-A');await git(quelle,'commit','-q','-m',p.version+': '+kurz(p.punkte),'-m',p.punkte.map(x=>'- '+x).join('\n'),'-m','Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>');
  // „add -A“ kann neue Dateien aufnehmen (neues Handbuchbild), deshalb Liste und Stand noch einmal vergleichen.
  if(await Bau.pruefsummen(quelle)!==summen||await git(quelle,'status','--porcelain')){await git(quelle,'add','-A');await git(quelle,'commit','-q','--amend','--no-edit');}
  const commit=await git(quelle,'rev-parse','HEAD');await git(projekt,'branch','-f',zweig,commit);
  return {commit,bilder,hinweise:h.hinweise,summen,bildzeit};
 }};
 const nach=['stand'],k=w=>w.stand.commit,mindestens=liesJson(path.join(projekt,'tools','release','pruefstand.json'),{}),da=(...f)=>f.every(x=>fs.existsSync(x));
 const tests=GRUPPEN.map(g=>({name:'test:'+g.name,titel:'Tests '+g.name,nach:g.erstNach?[...nach,...g.erstNach.map(n=>'test:'+n)]:nach,schluessel:k,tun:()=>gruppe(g,{wurzel:quelle,protokoll,mindestens:mindestens[g.name]})}));
 const setup=path.join(dateien,'BullseyeClub-Setup-'+p.version+'.exe'),pwa=path.join(dateien,'BullseyeClub-PWA-'+p.version+'.zip'),hb=path.join(dateien,'BullseyeClub-Handbuch-'+p.version+'.html'),bau=path.join(ziel,'bau'),auspacken=path.join(ziel,'ausgepackt','programm');
 const fest=async f=>({sha:await shaDatei(f)}),gleich=f=>async w=>da(f)&&(await shaDatei(f))===w.sha;
 const {werte,stand:st}=await ablauf([stand,...tests,
  {name:'installer',titel:'Windows-Installer bauen und signieren',nach,schluessel:k,gueltig:gleich(setup),tun:async()=>{fs.rmSync(bau,{recursive:true,force:true});const f=await Bau.installer({quelle,projekt:werkzeuge,log:path.join(protokoll,'installer.txt'),aus:bau});fs.mkdirSync(dateien,{recursive:true});for(const e of ['','.blockmap'])fs.renameSync(f+e,setup+e);fs.rmSync(bau,{recursive:true,force:true,maxRetries:5,retryDelay:200});return fest(setup);}},
  {name:'inhalt',titel:'Installer auspacken und mit dem Quellstand vergleichen',nach:['installer'],schluessel:async w=>w.installer.sha,tun:async()=>{const r=await Bau.installerPruefen({datei:setup,quelle,version:p.version,ziel:auspacken});return {dateien:r.dateien};}},
  {name:'start',titel:'Programm aus dem Installer starten und alle Seiten öffnen',nach:['inhalt'],schluessel:async w=>w.installer.sha,tun:async()=>{const r=await rundgang(auspacken,p.version);fs.rmSync(path.join(ziel,'ausgepackt'),{recursive:true,force:true,maxRetries:10,retryDelay:300});return r;}},
  {name:'webapp',titel:'Web-App packen',nach,schluessel:k,gueltig:gleich(pwa),tun:async()=>{fs.mkdirSync(dateien,{recursive:true});await Bau.webApp({quelle,version:p.version,ziel:pwa});return fest(pwa);}},
  {name:'handbuch',titel:'Handbuch als Datei schreiben',nach,schluessel:k,gueltig:gleich(hb),tun:async()=>{const h=await handbuchPruefen(quelle);handbuchDatei(quelle,h.teile,p.version,hb);return fest(hb);}}
 ],{standDatei,melde});
 if(!await commitOk(werte.stand))throw Error('Der Arbeitsbaum hat sich während der Prüfung verändert: '+(await git(quelle,'status','--porcelain')).slice(0,300));
 const liste=[];for(const n of fs.readdirSync(dateien).sort()){const f=path.join(dateien,n);liste.push({name:n,groesse:fs.statSync(f).size,sha256:await shaDatei(f)});}
 const w=werte,m={version:p.version,vorher:p.vorher,grund:p.grund,datum,commit:w.stand.commit,basis:p.kopf,ausgangszweig:p.zweig,zweig,punkte:p.punkte,dateien:liste,commits:p.commits.map(c=>({id:c.id,titel:c.titel})),
  hinweise:[...p.hinweise,...w.stand.hinweise.map(text=>({text}))].map(h=>h.text),sperren:sperren(projekt,p.version),tests:GRUPPEN.map(g=>w['test:'+g.name]),
  pruefungen:[`Installer: Signatur gültig, ${w.inhalt.dateien} Programmdateien Byte für Byte gleich mit dem Quellstand`,`Programm aus dem Installer gestartet, ${w.start.seiten} Seiten ohne Fehler geöffnet, sauber beendet`,`Handbuch: ${w.stand.bilder.length} Bilder neu aufgenommen, Verweise vollständig`,`Prüfsummen über ${w.stand.summen} Dateien erneuert`],
  zeiten:Object.entries(st).filter(([n])=>n in w).map(([n,x])=>({name:n,titel:[stand,...tests].find(s=>s.name===n)?.titel??{installer:'Installer bauen',inhalt:'Installer prüfen',start:'Programm starten',webapp:'Web-App',handbuch:'Handbuchdatei'}[n],von:x.von,sekunden:x.sekunden,uebernommen:!!x.uebernommen})),sekunden:(performance.now()-t0)/1000,erstellt:new Date().toISOString()};
 m.code=freigabecode(m);schreib(path.join(ziel,'notizen.md'),notiztext(m));schreibJson(path.join(ziel,'manifest.json'),m);
 vorschau(path.join(ziel,'vorschau.html'),m,{bilder:w.stand.bilder});return {m,ordner:ziel,vorschau:path.join(ziel,'vorschau.html')};
}
export function kurz(punkte){const t=punkte.map(p=>p.split(/[.:;(]/)[0].trim()).filter(Boolean);let s='';for(const x of t){if((s+x).length>80)break;s+=(s?', ':'')+x;}return s||t[0].slice(0,80);}

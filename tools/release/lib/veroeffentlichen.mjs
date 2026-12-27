// Veröffentlicht genau die freigegebenen Dateien. Reihenfolge: prüfen, unsichtbarer Entwurf, Stand nach main, GitHub-Tests, sichtbar schalten, nachprüfen.
// Bricht ein Schritt ab, setzt derselbe Befehl dort fort. Bis „sichtbar schalten“ bekommt kein Nutzer ein Update angeboten.
import fs from 'node:fs';import path from 'node:path';import {git,gitOk,lauf,liesJson,schreibJson,shaDatei,warte} from './werkzeug.mjs';
import {freigabecode,releaseOrdner,sperren} from './vorbereiten.mjs';import {vergleiche} from './notizen.mjs';import {ALLOWED_URL} from '../../../app/tools/update-install.mjs';
export const REPO='Thomas-2601/darts-bullseyeclub';
export function echtesZiel(){const f=['C:/Program Files/GitHub CLI/gh.exe',...(process.env.PATH??'').split(path.delimiter).map(d=>path.join(d,process.platform==='win32'?'gh.exe':'gh'))].find(x=>fs.existsSync(x));if(!f)throw Error('GitHub-Programm „gh“ nicht gefunden.');return {gh:[f],repo:REPO,remote:'origin',echt:true,takt:10000,ciFrist:20*60000,hole:u=>fetch(u,{method:'HEAD',redirect:'follow',signal:AbortSignal.timeout(30000)}).then(r=>({ok:r.ok,groesse:Number(r.headers.get('content-length'))}))};}
export const findeFreigabe=(projekt,code)=>{const d=path.join(projekt,'release');for(const v of fs.existsSync(d)?fs.readdirSync(d):[]){const m=liesJson(path.join(d,v,'manifest.json'));if(m&&m.code===code)return m;}return null;};

export async function veroeffentlichen(projekt,code,{ziel,melde=()=>{}}){
 const t0=performance.now(),zeiten=[],schritt=async(titel,tun)=>{const t=performance.now();melde({titel,status:'läuft'});try{const r=await tun();zeiten.push({titel,sekunden:(performance.now()-t)/1000});melde({titel,status:'fertig',sekunden:zeiten.at(-1).sekunden});return r;}catch(e){melde({titel,status:'fehler'});throw Object.assign(e,{schritt:titel});}};
 const m=findeFreigabe(projekt,String(code??'').trim().toUpperCase());if(!m)throw Error('Zu diesem Freigabecode gibt es keine vorbereitete Version. Den gültigen Code zeigt die Vorschau.');
 const ordner=releaseOrdner(projekt,m.version),tag='v'+m.version,dateien=m.dateien.map(d=>path.join(ordner,'dateien',d.name));
 const gh=async(args,o={})=>lauf(ziel.gh[0],[...ziel.gh.slice(1),...args],{cwd:projekt,...o,env:{GH_PROMPT_DISABLED:'1',...(ziel.env??{})}}),json=async args=>JSON.parse((await gh(args)).out);
 const release=async()=>{const r=await gh(['release','view',tag,'--repo',ziel.repo,'--json','isDraft,tagName,targetCommitish,assets,url'],{erlaubt:'alle'});if(r.code===0)return JSON.parse(r.out);if(/not found/i.test(r.text))return null;throw Error('GitHub antwortet nicht: '+r.text.trim().slice(0,300));};
 const fern=async ref=>(await git(projekt,'ls-remote',ziel.remote,ref)).split(/\s/)[0]||null;
 const passt=r=>{const f=[];for(const d of m.dateien){const a=r.assets.find(x=>x.name===d.name);if(!a)f.push(d.name+' fehlt');else if(a.size!==d.groesse||(a.digest&&a.digest!=='sha256:'+d.sha256)||(a.state&&a.state!=='uploaded'))f.push(d.name+' weicht ab');}return f;};

 let r=await schritt('Freigabe und Dateien prüfen',async()=>{
  if(freigabecode(m)!==m.code)throw Error('Das Manifest wurde nach der Vorbereitung verändert.');
  const s=sperren(projekt,m.version);if(s.length&&ziel.echt!==false)throw Error('Version '+m.version+' ist noch gesperrt: '+s.map(x=>x.text).join(' · ')+'\nErledigt? Dann in tools/release/sperren.json bei „erledigt“ Datum und Nachweis eintragen.');
  for(const [i,d] of m.dateien.entries())if(!fs.existsSync(dateien[i])||await shaDatei(dateien[i])!==d.sha256)throw Error('Datei wurde nach der Freigabe verändert oder fehlt: '+d.name+'. Bitte neu vorbereiten.');
  if(await gitOk(projekt,'rev-parse','--verify','--quiet',m.zweig)?await git(projekt,'rev-parse',m.zweig)!==m.commit:!await gitOk(projekt,'cat-file','-e',m.commit+'^{commit}'))throw Error('Der Zweig '+m.zweig+' wurde nach der Freigabe verändert. Bitte neu vorbereiten.');
  if(ziel.echt){const u=await git(projekt,'remote','get-url',ziel.remote);if(!u.replace(/\.git$/,'').endsWith(ziel.repo))throw Error('Der Projektordner zeigt auf ein anderes GitHub-Projekt.');}
  await git(projekt,'fetch','-q',ziel.remote,'+refs/heads/main:refs/remotes/'+ziel.remote+'/main');
  if(!await gitOk(projekt,'merge-base','--is-ancestor',ziel.remote+'/main',m.commit))throw Error('Auf GitHub kamen inzwischen Änderungen dazu. Bitte zusammenführen und neu vorbereiten.');
  const x=await release(),t=await fern('refs/tags/'+tag);if(x&&!x.isDraft&&t===m.commit)return {...x,fertig:true};
  if(x&&!x.isDraft||t)throw Error('Version '+m.version+' gibt es auf GitHub schon mit anderem Inhalt.');
  const l=await gh(['api','repos/'+ziel.repo+'/releases/latest','--jq','.tag_name'],{erlaubt:'alle'}),neueste=l.out.trim().replace(/^v/,'');
  if(l.code===0&&/^\d/.test(neueste)&&vergleiche(m.version,neueste)<=0)throw Error('Auf GitHub ist mit '+neueste+' schon eine gleich neue oder neuere Version.');
  return x;
 });
 if(!r?.fertig){
  await schritt('Dateien als unsichtbaren Entwurf hochladen',async()=>{
   if(!r)await gh(['release','create',tag,'--repo',ziel.repo,'--draft','--title','BullseyeClub '+m.version,'--notes-file',path.join(ordner,'notizen.md')]);
   for(let v=1;;v++){const f=passt(await release()).map(x=>x.replace(/ (fehlt|weicht ab)$/,''));if(!f.length)break;if(v>3)throw Error('Hochladen unvollständig: '+f.join(', '));
    await gh(['release','upload',tag,...dateien.filter(d=>f.includes(path.basename(d))),'--clobber','--repo',ziel.repo],{erlaubt:v<3?'alle':[0]});}
  });
  await schritt('Stand nach main übertragen',async()=>{if(await fern('refs/heads/main')!==m.commit)await git(projekt,'push','-q',ziel.remote,m.commit+':refs/heads/main');if(await fern('refs/heads/main')!==m.commit)throw Error('main steht nicht auf dem freigegebenen Stand.');});
  await schritt('Tests auf GitHub abwarten',async()=>{const ende=Date.now()+ziel.ciFrist;for(;;){const l=await json(['run','list','--repo',ziel.repo,'--workflow','ci.yml','--commit',m.commit,'--json','status,conclusion,url']),x=l[0];
   if(x?.status==='completed'){if(x.conclusion==='success')return;throw Error('Die Tests auf GitHub sind nicht bestanden ('+x.conclusion+'): '+x.url+'\nDie Version bleibt ein unsichtbarer Entwurf.');}
   if(Date.now()>ende)throw Error('Die Tests auf GitHub sind nicht rechtzeitig fertig geworden. Derselbe Befehl setzt später hier fort.');await warte(ziel.takt);}});
  await schritt('Version sichtbar schalten',()=>gh(['release','edit',tag,'--repo',ziel.repo,'--draft=false','--latest','--target',m.commit]));
 }
 const fertig=await schritt('Veröffentlichte Version nachprüfen',async()=>{
  const x=await release();if(!x||x.isDraft)throw Error('Die Version ist noch nicht sichtbar.');const f=passt(x);if(f.length)throw Error('Dateien stimmen nicht: '+f.join(', '));
  if(await fern('refs/tags/'+tag)!==m.commit)throw Error('Der Tag '+tag+' zeigt nicht auf den freigegebenen Stand.');
  const l=(await gh(['api','repos/'+ziel.repo+'/releases/latest','--jq','.tag_name'])).out.trim();if(l!==tag)throw Error('GitHub meldet '+l+' als neueste Version.');
  const s=x.assets.find(a=>a.name==='BullseyeClub-Setup-'+m.version+'.exe');if(!s||!ALLOWED_URL.test(s.url))throw Error('Die installierte App würde diese Update-Adresse ablehnen: '+s?.url);
  const h=await ziel.hole(s.url);if(!h.ok||h.groesse!==s.size)throw Error('Der Installer lässt sich nicht herunterladen.');return x;
 });
 const nachher=await schritt('Projektordner nachziehen',async()=>{
  const o=[];await gitOk(projekt,'fetch','-q',ziel.remote,'+refs/heads/main:refs/remotes/'+ziel.remote+'/main','tag',tag);const zweig=await git(projekt,'rev-parse','--abbrev-ref','HEAD');
  if(zweig!=='main'&&!await gitOk(projekt,'fetch','-q','.',m.commit+':refs/heads/main'))o.push('Der lokale Zweig main wurde nicht nachgezogen.');
  if(await git(projekt,'status','--porcelain')||!await gitOk(projekt,'merge','-q','--ff-only',m.commit))o.push('Der Zweig '+zweig+' enthält die neue Versionsnummer noch nicht. Bitte „git merge '+m.zweig+'“ ausführen.');
  if(await gitOk(projekt,'worktree','remove','--force',path.join(ordner,'quelle')))await gitOk(projekt,'branch','-D',m.zweig);
  schreibJson(path.join(projekt,'release','pruefstand-neu.json'),Object.fromEntries(m.tests.map(t=>[t.name,{gesamt:t.bestanden+t.uebersprungen,uebersprungen:t.uebersprungen}])));return o;
 });
 const e={version:m.version,commit:m.commit,url:fertig.url,zeiten,hinweise:nachher,sekunden:(performance.now()-t0)/1000,am:new Date().toISOString()};schreibJson(path.join(ordner,'veroeffentlicht.json'),e);return e;
}

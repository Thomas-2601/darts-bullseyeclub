// Baut Installer und Web-App aus dem Arbeitsbaum der neuen Version und prüft genau die fertigen Dateien.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {git,lauf,lies,liesJson,shaDatei} from './werkzeug.mjs';
export const SCHLUESSEL=path.join(os.homedir(),'.bullseyeclub-signing');
export function siebenZip(){
 const c=path.join(process.env.LOCALAPPDATA??'','electron-builder','Cache');
 for(const d of fs.existsSync(c)?fs.readdirSync(c).filter(n=>n.startsWith('7zip@')).sort().reverse():[])for(const e of fs.readdirSync(path.join(c,d))){const f=path.join(c,d,e,'bin','7za.exe');if(fs.existsSync(f))return f;}
 throw Error('7za.exe fehlt im Zwischenspeicher von electron-builder. Einmal „npm --prefix desktop run dist“ ausführen.');
}
// Die Werkzeuge liegen im Projektordner, gebaut wird im Arbeitsbaum.
export function bauWerkzeuge(projekt){
 const nm=path.join(projekt,'desktop','node_modules'),v=n=>liesJson(path.join(nm,n,'package.json'))?.version,sperre=liesJson(path.join(projekt,'desktop','package-lock.json'));
 for(const n of ['electron','electron-builder']){const soll=sperre?.packages?.['node_modules/'+n]?.version;if(!v(n))throw Error(n+' ist nicht installiert: in desktop „npm ci“ ausführen.');if(soll!==v(n))throw Error(n+' '+v(n)+' ist installiert, festgelegt ist '+soll+'. In desktop „npm ci“ ausführen.');}
 return {electron:v('electron'),builder:v('electron-builder'),cli:path.join(nm,'electron-builder','cli.js'),dist:path.join(nm,'electron','dist')};
}
export async function installer({quelle,projekt,log,zusatz=[],aus,env={}}){
 const w=bauWerkzeuge(projekt),pfx=path.join(SCHLUESSEL,'BullseyeClub.pfx'),pw=path.join(SCHLUESSEL,'pfx-passwort.txt');
 if(!fs.existsSync(pfx)||!fs.existsSync(pw))throw Error('Signaturschlüssel fehlt in '+SCHLUESSEL+'. Ohne ihn lehnt die App das Update ab.');
 const geheim=lies(pw).trim(),desktop=path.join(quelle,'desktop');
 await lauf(process.execPath,['build/make-payload.mjs'],{cwd:desktop});
 try{await lauf(process.execPath,[w.cli,'--win','nsis','--publish','never','--projectDir',desktop,'-c.electronVersion='+w.electron,'-c.electronDist='+w.dist,...(aus?['-c.directories.output='+aus]:[]),...zusatz],{cwd:desktop,log,env:{...env,CSC_LINK:pfx,CSC_KEY_PASSWORD:geheim}});}
 finally{if(fs.existsSync(log)&&lies(log).includes(geheim)){fs.writeFileSync(log,lies(log).split(geheim).join('***'));}}
 const v=liesJson(path.join(desktop,'package.json')).version,datei=path.join(aus??path.join(desktop,'dist'),'BullseyeClub-Setup-'+v+'.exe');
 if(!fs.existsSync(datei))throw Error('Installer wurde nicht erzeugt: '+datei);return datei;
}
const alle=(d,b=d)=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?alle(path.join(d,e.name),b):[path.relative(b,path.join(d,e.name)).split(path.sep).join('/')]);
// Packt den fertigen Installer aus und vergleicht jede Programmdatei mit dem Quellstand.
export async function installerPruefen({datei,quelle,version,ziel}){
 const {verifySignature}=await import('../../../app/tools/update-install.mjs'),s=await verifySignature(datei);if(!s.ok)throw Error(s.reason);
 // 7za findet das Programmpaket im Installer von selbst und packt es direkt aus.
 fs.rmSync(ziel,{recursive:true,force:true});await lauf(siebenZip(),['x','-y','-o'+ziel,datei]);
 if(!fs.existsSync(path.join(ziel,'BullseyeClub.exe')))throw Error('Programmpaket im Installer nicht gefunden');
 const paare=[['resources/payload','desktop/payload'],['resources/app/src','desktop/src']];let n=0;
 for(const [innen,soll] of paare){const a=alle(path.join(ziel,innen)).sort(),b=alle(path.join(quelle,soll)).sort();if(a.join()!==b.join())throw Error('Installer enthält andere Dateien als '+soll+': '+[...a.filter(x=>!b.includes(x)),...b.filter(x=>!a.includes(x))].slice(0,5).join(', '));
  for(const f of a){if(!fs.readFileSync(path.join(ziel,innen,f)).equals(fs.readFileSync(path.join(quelle,soll,f))))throw Error('Datei im Installer weicht ab: '+f);n++;}}
 const p=liesJson(path.join(ziel,'resources','app','package.json'));if(p.version!==version)throw Error('Installer trägt Version '+p.version+' statt '+version);
 return {dateien:n,signatur:'gültig',ordner:ziel};
}
export async function webApp({quelle,version,ziel}){
 await lauf(process.execPath,['pwa/build.mjs'],{cwd:quelle});const dist=path.join(quelle,'pwa','dist'),p=liesJson(path.join(dist,'web','precache.json'));
 if(!p?.version.startsWith(version+'-'))throw Error('Web-App trägt Version '+p?.version);
 const fehlt=p.files.filter(f=>!fs.existsSync(path.join(dist,'web',f)));if(fehlt.length)throw Error('Offline-Liste nennt fehlende Dateien: '+fehlt.slice(0,3).join(', '));
 fs.rmSync(ziel,{force:true});await lauf(siebenZip(),['a','-tzip','-mx=9',ziel,'.'],{cwd:dist});return {datei:ziel,dateien:alle(dist).length};
}
// Prüfsummen über alle Dateien, die Git kennt (außer der Liste selbst).
export async function pruefsummen(wurzel){
 const l=(await git(wurzel,'-c','core.quotepath=off','ls-files')).split('\n').filter(f=>f&&f!=='SHA256SUMS.txt'&&fs.existsSync(path.join(wurzel,f))).sort(),z=[];
 for(const f of l)z.push(await shaDatei(path.join(wurzel,f))+'  '+f);
 fs.writeFileSync(path.join(wurzel,'SHA256SUMS.txt'),z.join('\n')+'\n');return l.length;
}
export {alle as alleDateien};

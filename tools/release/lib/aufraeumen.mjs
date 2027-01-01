// Räumt eigene Reste weg: alte Installer, die auf GitHub Byte für Byte gleich liegen, und liegen gebliebene Testordner im Temp-Verzeichnis.
// Alles andere bleibt: Sicherungen, Testversion, Protokolle, Vorschauen, unveröffentlichte Vorbereitungen und jede Datei, die GitHub nicht genauso hat.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {lauf,liesJson,shaDatei} from './werkzeug.mjs';
// Nur Namen, die die Tests dieses Projekts selbst vergeben (mkdtemp), am Ende sechs zufällige Zeichen.
const TESTORDNER=/^(bec(-(tv|test|ui|pt|full|frei|chrome|bump|ablauf|inbox))?|darts-(r1|r2|live|live-ui|live-real|camera|intake|inbox|http|conflict))-[A-Za-z0-9]{6}$/,STUNDE=36e5;
export const paketListe=text=>new Map(text.split('\n').filter(Boolean).map(z=>z.trim().split('\t')).filter(([,d])=>/^sha256:[0-9a-f]{64}$/.test(d??'')).map(([n,d])=>[n,d.slice(7)]));
export async function aufGithub({gh,repo}){return paketListe((await lauf(gh[0],[...gh.slice(1),'api','--paginate','repos/'+repo+'/releases?per_page=100','--jq','.[]|select(.draft==false)|.assets[]|[.name,(.digest//"-")]|@tsv'])).out);}
const groesse=f=>{let n=0;const s=fs.lstatSync(f);if(!s.isDirectory())return s.size;for(const x of fs.readdirSync(f))n+=groesse(path.join(f,x));return n;};
/** Installer, die hier liegen dürften: Bauordner und veröffentlichte Versionen. Eine nur vorbereitete Version gehört nie dazu. */
function pakete(projekt,temp,jetzt){
 const r=path.join(projekt,'release'),da=d=>fs.existsSync(d)?fs.readdirSync(d):[],ordner=[path.join(projekt,'desktop','dist'),path.join(projekt,'android','dist'),...da(r).flatMap(n=>/^\d+\.\d+\.\d+-dateien$/.test(n)?[path.join(r,n)]:liesJson(path.join(r,n,'veroeffentlicht.json'))?[path.join(r,n,'dateien')]:[])];
 // Dort legt die installierte App ihr geladenes Update ab. Eine Stunde später ist es längst installiert.
 const update=path.join(temp,'BullseyeClub-Update'),geladen=da(update).filter(n=>/^BullseyeClub-Setup-[\d.]+\.exe$/.test(n)).map(n=>path.join(update,n)).filter(f=>jetzt-fs.statSync(f).mtimeMs>STUNDE);
 return geladen.concat(ordner.flatMap(o=>da(o).filter(n=>/^BullseyeClub-.*\d+\.\d+\.\d+.*\.(exe|blockmap|zip|html|apk)$/.test(n)).map(n=>path.join(o,n))));
}
export async function aufraeumen(projekt,{github,temp=os.tmpdir(),jetzt=Date.now()}){
 const weg=[],bleibt=[];
 for(const f of pakete(projekt,temp,jetzt)){const soll=github.get(path.basename(f)),n=groesse(f);if(soll&&await shaDatei(f)===soll){fs.rmSync(f);weg.push({datei:f,groesse:n});}else bleibt.push({datei:f,groesse:n});}
 for(const n of fs.readdirSync(temp)){
  if(!TESTORDNER.test(n))continue;const o=path.join(temp,n);
  try{const s=fs.lstatSync(o);if(!s.isDirectory()||jetzt-s.mtimeMs<STUNDE)continue;const g=groesse(o);fs.rmSync(o,{recursive:true,force:true});weg.push({datei:o,groesse:g});}catch{bleibt.push({datei:o,groesse:0});} // noch in Benutzung
 }
 return {weg,bleibt,bytes:weg.reduce((a,x)=>a+x.groesse,0)};
}

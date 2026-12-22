// Baut die PWA-Seite: ein Ordner (pwa/dist), den du auf jeden Webserver mit https legen kannst
// (GitHub Pages, Netlify, eigener Server). Enthält App, Engine, Module, Offline-Liste und Startseite.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'..'),out=path.join(here,'dist');
const version=JSON.parse(fs.readFileSync(path.join(root,'desktop','package.json'),'utf8')).version;
fs.rmSync(out,{recursive:true,force:true});
const skip=n=>!/^(tests?|docs|out|node_modules)$/.test(n)&&!/\.(md|bat|sh|txt)$/i.test(n)&&!/^(CHANGE|MANIFEST|SHA256)/.test(n);
const files=[];
const copy=rel=>{const from=path.join(root,'app',rel),to=path.join(out,rel);if(!fs.existsSync(from))return;
  if(fs.statSync(from).isDirectory()){for(const n of fs.readdirSync(from))if(skip(n))copy(path.join(rel,n));}
  else{fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);files.push(rel.split(path.sep).join('/'));}};
for(const d of ['web','engine/src','engine-compat/src','modules/src','legacy'])copy(d);
// Offline-Liste liegt in web/, Pfade relativ zu web/
const pre=files.filter(f=>!/\/sw\.js$|handbuch/.test(f)).map(f=>'../'+f.replace(/^web\//,'web/')).map(f=>f.replace(/^\.\.\/web\//,''));
fs.writeFileSync(path.join(out,'web','precache.json'),JSON.stringify({version:version+'-'+crypto.createHash('sha1').update(pre.join('|')).digest('hex').slice(0,8),files:['./',...pre.map(f=>f.startsWith('engine')||f.startsWith('modules')||f.startsWith('legacy')?'../'+f:f)]}));
fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BullseyeClub</title><meta http-equiv="refresh" content="0; url=web/"><p><a href="web/">BullseyeClub öffnen</a></p>');
fs.writeFileSync(path.join(out,'.nojekyll'),'');
fs.writeFileSync(path.join(out,'LIESMICH.txt'),`BullseyeClub als Web-App (PWA), Version ${version}

1. Diesen ganzen Ordner auf einen Webserver mit https legen (zum Beispiel GitHub Pages oder Netlify).
2. Die Adresse am Handy öffnen: iPhone in Safari, Android in Chrome.
3. iPhone: Teilen -> Zum Home-Bildschirm. Android: Menü -> App installieren.
4. Beim ersten Öffnen lädt die App alles herunter und läuft danach auch ohne Netz.

Deine Daten bleiben auf dem Gerät. Der Server liefert nur die Programmdateien, er speichert nichts.
Abgleich mit dem PC: Einstellungen -> Vollständige Sicherung (Datei). Der direkte Handy-Abgleich per WLAN geht nur
in der Android-App, nicht in der https-Web-App (der Browser blockiert den Zugriff auf den PC).
`);
let n=0;const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true}))e.isDirectory()?walk(path.join(d,e.name)):n++;};walk(out);
console.log('PWA: '+n+' Dateien in '+out+' (Version '+version+')');

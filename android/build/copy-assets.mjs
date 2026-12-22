// Kopiert die App (Web, Engine, Module) als Assets in das Android-Projekt.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'..','..'),out=path.resolve(here,'..','app','src','main','assets','app');
fs.rmSync(out,{recursive:true,force:true});
const skip=n=>!/^(tests?|docs|out|node_modules)$/.test(n)&&!/\.(md|bat|sh|txt)$/i.test(n)&&!/^(CHANGE|MANIFEST|SHA256)/.test(n);
const copy=rel=>{const from=path.join(root,'app',rel),to=path.join(out,rel);if(!fs.existsSync(from))return;
  if(fs.statSync(from).isDirectory()){for(const n of fs.readdirSync(from))if(skip(n))copy(path.join(rel,n));}else{fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);}};
for(const d of ['web','engine/src','engine-compat/src','modules/src','legacy'])copy(d);
let n=0;const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true}))e.isDirectory()?walk(path.join(d,e.name)):n++;};walk(out);
console.log('Assets: '+n+' Dateien');

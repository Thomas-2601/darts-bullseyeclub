// Kopiert genau die Dateien, die das Programm braucht, nach desktop/payload (ohne Tests, Berichte, Changelogs).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'..','..'),out=path.resolve(here,'..','payload');
fs.rmSync(out,{recursive:true,force:true});
const copy=(rel,filter=()=>true)=>{
  const from=path.join(root,rel),to=path.join(out,rel);
  const st=fs.statSync(from);
  if(st.isDirectory()){for(const n of fs.readdirSync(from))if(filter(n,rel))copy(path.join(rel,n),filter);}
  else{fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);}
};
const notDocs=n=>!/^(tests?|docs|out|node_modules)$/.test(n)&&!/\.(md|bat|sh|txt)$/i.test(n)&&!/^(CHANGE|MANIFEST|SHA256)/.test(n);
for(const d of ['app/web','app/engine/src','app/engine-compat/src','app/modules/src','app/legacy'])if(fs.existsSync(path.join(root,d)))copy(d,notDocs);
copy('app/tools/serve.mjs');copy('app/tools/camera-inbox.mjs');copy('app/tools/autodarts-source.mjs');copy('app/tools/desktop-services.mjs');copy('app/tools/sync-server.mjs');copy('app/tools/update-install.mjs');
copy('app/package.json');
for(const d of ['camera/src','camera/web','camera/tools'])copy(d,n=>notDocs(n));
copy('camera/package.json');
for(const f of ['live-http.mjs','live-ticket.mjs','transfer-session.mjs'])copy('tools/'+f);
fs.writeFileSync(path.join(out,'package.json'),JSON.stringify({type:'module'}));
let n=0;const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true}))e.isDirectory()?walk(path.join(d,e.name)):n++;};walk(out);
console.log('Payload: '+n+' Dateien in '+out);

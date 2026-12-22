// Handversuch ohne Board: simuliert Autodarts auf Port 13180. Wurf auslösen: http://127.0.0.1:13181/throw?n=T20 , leeren: /clear
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startAll} from '../src/launcher.mjs';
let throws=[];
http.createServer((q,s)=>{s.setHeader('Content-Type','application/json');s.end(JSON.stringify({connected:true,status:'running',throws}));}).listen(13180,'127.0.0.1');
const map=n=>({segment:{name:n,number:Number(n.slice(1))||25,bed:{S:'Single',D:'Double',T:'Triple'}[n[0]],multiplier:'SDT'.indexOf(n[0])+1}});
http.createServer((q,s)=>{const u=new URL(q.url,'http://x');if(u.pathname==='/clear')throws=[];else if(u.pathname==='/throw')throws.push(map(u.searchParams.get('n')));s.end(JSON.stringify(throws.length));}).listen(13181,'127.0.0.1');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..');
const s=await startAll({root,dataDir:fs.mkdtempSync(path.join(os.tmpdir(),'bec-')),appPort:18086,cameraPort:18091,autodartsBase:'http://127.0.0.1:13180',autodartsInterval:300});
console.log('bereit',s.appUrl);

// Lokaler Ersatz für GitHub und Autodarts, nur auf 127.0.0.1. Liefert, was das simulierte Release enthält.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {liesJson} from '../lib/werkzeug.mjs';
export async function server(ordner,{ersatz={}}={}){
 const abrufe=[];const s=http.createServer((q,a)=>{
  const p=decodeURIComponent(new URL(q.url,'http://x').pathname);a.setHeader('Access-Control-Allow-Origin','*');a.setHeader('Access-Control-Allow-Headers','*');
  if(q.method==='OPTIONS'){a.writeHead(204);a.end();return;}if(p.startsWith('/autodarts/')){a.setHeader('Content-Type','application/json');a.end(JSON.stringify({connected:true,running:true,status:'Throw',throws:[]}));return;}
  abrufe.push(q.method+' '+p);const l=(liesJson(path.join(ordner,'releases.json'),[])).filter(r=>!r.isDraft),n=l.at(-1);
  if(/^\/api\.github\.com\/repos\/[^/]+\/[^/]+\/releases\/latest$/.test(p)&&n){a.setHeader('Content-Type','application/json');a.end(JSON.stringify({tag_name:n.tagName,html_url:n.url,body:n.body,assets:n.assets.map(x=>({name:x.name,size:x.size,browser_download_url:x.url}))}));return;}
  const m=/^\/github\.com\/[^/]+\/[^/]+\/releases\/download\/(v[\d.]+)\/([\w.-]+)$/.exec(p),r=m&&l.find(x=>x.tagName===m[1])?.assets.find(x=>x.name===m[2]),f=r&&(ersatz[m[2]]??path.join(ordner,m[1],m[2]));
  if(!f||!fs.existsSync(f)){a.writeHead(404);a.end();return;}a.setHeader('Content-Length',fs.statSync(f).size);if(q.method==='HEAD')a.end();else fs.createReadStream(f).pipe(a);
 });
 await new Promise((ja,nein)=>{s.once('error',nein);s.listen(0,'127.0.0.1',ja);});const url='http://127.0.0.1:'+s.address().port;
 return {url,abrufe,ersatz,hole:async u=>{const r=await fetch(url+'/'+u.replace('https://',''),{method:'HEAD'});return {ok:r.ok,groesse:Number(r.headers.get('content-length'))};},zu:()=>{s.closeAllConnections();return new Promise(r=>s.close(r));}};
}

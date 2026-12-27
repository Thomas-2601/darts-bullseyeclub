// Handy-Abgleich: kleiner, optionaler Server im PC-Programm. Standardmäßig AUS.
// Läuft er, antwortet er nur mit gültigem Kopplungscode und tauscht ausschließlich eine Gesamtsicherung aus.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

const MAX=160*1024*1024,ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const readJson=async(f,d)=>{try{return JSON.parse(await fs.readFile(f,'utf8'));}catch{return d;}};
export const newToken=()=>{const b=crypto.randomBytes(10);const s=[...b].map(x=>ALPHA[x%ALPHA.length]).join('');return s.slice(0,5)+'-'+s.slice(5);};
const same=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y);};
export function lanAddresses(){
  const out=[];for(const list of Object.values(os.networkInterfaces()))for(const i of list??[])if(i.family==='IPv4'&&!i.internal)out.push(i.address);
  return out;
}
const PAGE=port=>`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BullseyeClub Handy-Abgleich</title>
<style>body{font:16px system-ui;background:#101714;color:#e8f0ea;margin:0;padding:20px;max-width:560px;margin:auto}h1{font-size:22px}input,button{font:inherit;padding:12px;border-radius:10px;border:1px solid #2c3a32;background:#1a241f;color:inherit;width:100%;box-sizing:border-box;margin:6px 0}button{background:#a3e45a;color:#10200a;font-weight:700;border:0}.m{color:#9db1a4;font-size:14px}</style></head><body>
<h1>BullseyeClub · Handy-Abgleich</h1><p class="m">Diese Seite läuft auf deinem PC. Gib den Kopplungscode aus den Einstellungen des PC-Programms ein.</p>
<input id="t" placeholder="Kopplungscode (XXXXX-XXXXX)" autocomplete="off" autocapitalize="characters">
<button id="d">Daten vom PC als Datei laden</button><input id="f" type="file" accept=".json,application/json"><button id="u">Datei zum PC senden</button><p id="s" class="m"></p>
<script>
const $=i=>document.getElementById(i),h=()=>({Authorization:'Bearer '+$('t').value.trim().toUpperCase()}),s=t=>$('s').textContent=t;
$('d').onclick=async()=>{try{const r=await fetch('/sync/api/snapshot',{headers:h()});if(!r.ok)throw Error(r.status===401?'Code falsch':r.status===404?'Der PC hat noch keine Daten bereitgestellt':'Fehler '+r.status);const b=await r.blob(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='bullseyeclub-vom-pc.json';a.click();s('Geladen. Datei in der App unter Einstellungen → Vollständige Sicherung prüfen.');}catch(e){s(e.message);}};
$('u').onclick=async()=>{try{const f=$('f').files[0];if(!f)throw Error('Bitte erst eine Datei wählen');const r=await fetch('/sync/api/snapshot',{method:'PUT',headers:{...h(),'Content-Type':'application/json'},body:await f.text()});if(!r.ok)throw Error(r.status===401?'Code falsch':'Fehler '+r.status);s('Gesendet. Im PC-Programm unter Einstellungen → Handy-Abgleich übernehmen.');}catch(e){s(e.message);}};
</script></body></html>`;

export function createSync({dataDir,port=8095,host='0.0.0.0',now=()=>new Date()}){
  const cfgFile=path.join(dataDir,'sync-config.json'),curFile=path.join(dataDir,'sync','current.json'),inFile=path.join(dataDir,'sync','inbox.json');
  let server=null,fails=[];
  const load=async()=>({enabled:false,token:newToken(),...await readJson(cfgFile,{})});
  const save=async c=>{await fs.mkdir(dataDir,{recursive:true});await fs.writeFile(cfgFile,JSON.stringify(c));};
  const okSnapshot=s=>s&&typeof s==='object'&&typeof s.schema==='string'&&typeof s.payload==='string'&&typeof s.sha256==='string';
  async function onRequest(req,res){
    const u=new URL(req.url,'http://x'),cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, PUT, OPTIONS','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    const json=(c,d)=>{res.writeHead(c,{...cors,'Content-Type':'application/json'});res.end(JSON.stringify(d));};
    if(req.method==='OPTIONS'){res.writeHead(204,cors);return res.end();}
    if(u.pathname==='/sync/'||u.pathname==='/sync'){res.writeHead(200,{...cors,'Content-Type':'text/html; charset=utf-8'});return res.end(PAGE(port));}
    if(u.pathname==='/sync/api/ping')return json(200,{ok:true,app:'BullseyeClub'});
    if(u.pathname!=='/sync/api/snapshot')return json(404,{error:'Nicht gefunden'});
    const t=now().getTime();fails=fails.filter(x=>t-x<60000);
    if(fails.length>=8)return json(429,{error:'Zu viele falsche Codes. Eine Minute warten.'});
    const cfg=await load(),auth=String(req.headers.authorization??'').replace(/^Bearer\s+/i,'').trim().toUpperCase();
    if(!cfg.enabled||!same(auth,cfg.token)){fails.push(t);return json(401,{error:'Kopplungscode falsch'});}
    if(req.method==='GET'){const cur=await readJson(curFile,null);if(!cur)return json(404,{error:'Der PC hat noch keine Daten bereitgestellt'});return json(200,cur.snapshot);}
    if(req.method==='PUT'){
      const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>MAX)return json(413,{error:'Zu groß'});chunks.push(c);}
      let snap;try{snap=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return json(400,{error:'Keine gültige Sicherung'});}
      if(!okSnapshot(snap))return json(400,{error:'Keine vollständige BullseyeClub-Sicherung'});
      await fs.mkdir(path.dirname(inFile),{recursive:true});await fs.writeFile(inFile,JSON.stringify({receivedAt:now().toISOString(),snapshot:snap}));
      return json(200,{ok:true});
    }
    return json(405,{error:'Nicht erlaubt'});
  }
  const api={
    async config(){const c=await load();return {enabled:c.enabled,token:c.token,port,running:!!server?.listening,addresses:lanAddresses(),inbox:await api.inboxInfo(),published:(await readJson(curFile,null))?.publishedAt??null};},
    async start(){if(server?.listening)return;server=http.createServer((q,s)=>onRequest(q,s).catch(()=>{try{s.writeHead(500);s.end();}catch{}}));await new Promise((ok,bad)=>{server.once('error',bad);server.listen(port,host,ok);});},
    async stop(){if(!server)return;const s=server;server=null;await new Promise(r=>{s.close(r);s.closeAllConnections?.();});},
    async setEnabled(on){const c=await load();c.enabled=!!on;await save(c);if(on)await api.start();else await api.stop();return api.config();},
    async renewToken(){const c=await load();c.token=newToken();await save(c);return api.config();},
    async publish(snapshot){if(!okSnapshot(snapshot))throw new Error('Keine vollständige Sicherung');await fs.mkdir(path.dirname(curFile),{recursive:true});await fs.writeFile(curFile,JSON.stringify({publishedAt:now().toISOString(),snapshot}));},
    async inbox(){return readJson(inFile,null);},
    async inboxInfo(){const i=await readJson(inFile,null);return i?{receivedAt:i.receivedAt}:null;},
    async clearInbox(){await fs.rm(inFile,{force:true});},
    async init(){const c=await load();await save(c);if(c.enabled){try{await api.start();}catch{}}},
    get address(){return server?.address?.();}
  };
  return api;
}

// Same-origin-Teil für das PC-Programm (Port 8086, nur lokal).
export function syncLocalHandler(sync){
  return async(req,res,pathname,host)=>{
    if(!pathname.startsWith('/api/sync/'))return false;
    const reply=(c,d)=>{res.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(d));return true;};
    const site=req.headers['sec-fetch-site'];
    if(site&&!['same-origin','none'].includes(site))return reply(403,{error:'Nur gleicher lokaler Ursprung'});
    if(req.headers.origin&&req.headers.origin!=='http://'+host)return reply(403,{error:'Nur gleicher lokaler Ursprung'});
    try{
      if(pathname==='/api/sync/config'&&req.method==='GET')return reply(200,await sync.config());
      if(req.method!=='POST')return reply(405,{error:'Nur POST'});
      if(!String(req.headers['content-type']??'').startsWith('application/json'))return reply(415,{error:'JSON erwartet'});
      const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>MAX)return reply(413,{error:'Zu groß'});chunks.push(c);}
      const body=n?JSON.parse(Buffer.concat(chunks).toString('utf8')):{};
      if(pathname==='/api/sync/enable')return reply(200,await sync.setEnabled(body.enabled===true));
      if(pathname==='/api/sync/token')return reply(200,await sync.renewToken());
      if(pathname==='/api/sync/publish'){await sync.publish(body.snapshot);return reply(200,await sync.config());}
      if(pathname==='/api/sync/inbox')return reply(200,{inbox:await sync.inbox()});
      if(pathname==='/api/sync/inbox/clear'){await sync.clearInbox();return reply(200,await sync.config());}
      return reply(404,{error:'Unbekannt'});
    }catch(e){return reply(400,{error:String(e.message??e)});}
  };
}

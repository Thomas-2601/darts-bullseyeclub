// Dienste für das Desktop-Programm: WM-Ergebnisse abrufen und automatische Sicherung auf Platte.
// Nur lokal erreichbar (gleicher Ursprung). Es werden keine persönlichen Daten ins Netz gesendet.
import fs from 'node:fs/promises';
import path from 'node:path';
import {installUpdate} from './update-install.mjs';

export const WM_URL='https://99darts.com/world-championship-results/';

function balanced(text,start){
  let depth=0,inStr=false,esc=false;
  for(let i=start;i<text.length;i++){const c=text[i];
    if(inStr){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inStr=false;continue;}
    if(c==='"')inStr=true;else if(c==='{')depth++;else if(c==='}'){depth--;if(depth===0)return text.slice(start,i+1);}}
  return null;
}
const roundOf=id=>/^r(\d)-/.test(id)?'R'+RegExp.$1:/^q/.test(id)?'QF':/^s/.test(id)?'SF':/^f/.test(id)?'F':null;
// Liest die Spielobjekte aus der eingebetteten JSON-Struktur der Seite.
export function parseWm(html){
  const results=[],upcoming=[],seen=new Set();
  const re=/\{"id":"([a-z0-9-]+)","slot"/g;let m;
  while((m=re.exec(html))){
    const raw=balanced(html,m.index);if(!raw)continue;
    let o;try{o=JSON.parse(raw);}catch{continue;}
    const round=roundOf(o.id);if(!round||seen.has(o.id)||!Array.isArray(o.players)||o.players.length!==2)continue;seen.add(o.id);
    const [a,b]=o.players;
    if(o.status==='done'&&o.winner){
      const w=a.name===o.winner?a:b,l=w===a?b:a;
      if(!Number.isFinite(w.sets)||!Number.isFinite(l.sets))continue;
      results.push({round,winner:w.name,loser:l.name,winnerSets:w.sets,loserSets:l.sets,winnerAvg:Number(w.average)||0,loserAvg:Number(l.average)||0,date:o.date??null});
    }else if(a?.name&&b?.name)upcoming.push({round,a:a.name,b:b.name,day:o.date?o.date.slice(8,10)+'.'+o.date.slice(5,7)+'.':''});
  }
  results.sort((x,y)=>String(x.date).localeCompare(String(y.date)));
  return {results,upcoming};
}

const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace('T','-').slice(0,15);
async function readJson(file,fallback){try{return JSON.parse(await fs.readFile(file,'utf8'));}catch{return fallback;}}
async function body(req,limit){
  const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>limit)throw new Error('zu groß');chunks.push(c);}
  return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');
}

export function servicesHandler({dataDir,pickFolder=null,fetcher=globalThis.fetch,now=()=>new Date(),installer=installUpdate,onQuit=null,testversion=false}){
  // Testversion: eigener Dateiname, damit das Aufräumen nie Sicherungen der installierten App löscht, auch nicht im selben Ordner.
  const vorn='bullseyeclub-'+(testversion?'testversion-':'')+'backup-',FILE=new RegExp('^'+vorn+'\\d{8}-\\d{6}\\.json$');
  const cfgFile=path.join(dataDir,'backup-config.json'),wmFile=path.join(dataDir,'wm-cache.json');
  const defaults={enabled:false,dir:path.join(dataDir,'backups'),keep:14,maxAgeDays:0,everyHours:24};
  const getCfg=async()=>({...defaults,...await readJson(cfgFile,{})});
  const list=async dir=>{try{const names=(await fs.readdir(dir)).filter(n=>FILE.test(n)).sort().reverse();return await Promise.all(names.map(async n=>({name:n,size:(await fs.stat(path.join(dir,n))).size})));}catch{return [];}};
  async function clean(cfg){
    const files=await list(cfg.dir);let removed=0;
    for(const [i,f] of files.entries()){
      const full=path.join(cfg.dir,f.name);let kill=i>=cfg.keep;
      if(!kill&&cfg.maxAgeDays>0){const st=await fs.stat(full);kill=now().getTime()-st.mtimeMs>cfg.maxAgeDays*86400000;}
      if(kill&&i>0){await fs.unlink(full);removed++;} // die neueste Sicherung bleibt immer
    }
    return removed;
  }
  let upProgress={phase:'idle',received:0,total:0};
  return async(req,res,pathname,host)=>{
    const isWm=pathname==='/api/wm-data',isBk=pathname.startsWith('/api/backup/'),isUp=pathname==='/api/update/install'||pathname==='/api/update/progress',isPt=pathname==='/api/praxistest/save';
    if(!isWm&&!isBk&&!isUp&&!isPt)return false;
    const reply=(c,d)=>{res.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(d));return true;};
    const site=req.headers['sec-fetch-site'];
    if(site&&!['same-origin','none'].includes(site))return reply(403,{error:'Nur gleicher lokaler Ursprung'});
    if(req.headers.origin&&req.headers.origin!=='http://'+host)return reply(403,{error:'Nur gleicher lokaler Ursprung'});
    try{
      if(isUp){
        if(pathname==='/api/update/progress')return reply(200,testversion?{...upProgress,testversion:true}:upProgress);
        if(req.method!=='POST')return reply(405,{error:'Nur POST'});
        if(testversion)return reply(403,{error:'Die Testversion installiert keine Updates.'}); // sonst liefe der Installer in die normale App
        const b=await body(req,4096);
        upProgress={phase:'start',received:0,total:0};
        try{await installer({url:b.url,fetcher,onProgress:p=>{upProgress=p;}});}catch(e){return reply(400,{error:String(e.message||e)});}
        reply(200,{ok:true});
        if(onQuit)setTimeout(onQuit,1500);
        return true;
      }
      if(isWm){
        if(req.method!=='GET')return reply(405,{error:'Nur lesen'});
        const cache=await readJson(wmFile,null);
        if(new URL(req.url,'http://x').searchParams.get('refresh')!=='1')return reply(200,{data:cache});
        try{
          const r=await fetcher(WM_URL,{signal:AbortSignal.timeout(15000),headers:{'User-Agent':'Mozilla/5.0 BullseyeClub'}});
          if(!r.ok)throw new Error('HTTP '+r.status);
          const parsed=parseWm(await r.text());
          if(!parsed.results.length)throw new Error('Keine Ergebnisse erkannt (Seitenaufbau geändert?)');
          const data={...parsed,fetchedAt:now().toISOString(),source:'99darts.com'};
          await fs.mkdir(dataDir,{recursive:true});await fs.writeFile(wmFile,JSON.stringify(data));
          return reply(200,{data,updated:true});
        }catch(e){return reply(200,{data:cache,updated:false,error:String(e.message||e)});}
      }
      if(pathname==='/api/backup/config'&&req.method==='GET'){const cfg=await getCfg();return reply(200,{config:cfg,files:await list(cfg.dir)});}
      if(req.method!=='POST')return reply(405,{error:'Nur POST'});
      if(!String(req.headers['content-type']??'').startsWith('application/json'))return reply(415,{error:'JSON erwartet'});
      if(isPt){
        if(!testversion)return reply(403,{error:'Nur in der Testversion.'});
        const b=await body(req,8*1024*1024);if(!/^\d{8}-\d{6}$/.test(b.id??'')||!b.inhalt||typeof b.inhalt!=='object')return reply(400,{error:'Ergebnis fehlt'});
        const dir=path.join(dataDir,'praxistest'),datei=path.join(dir,'praxistest-'+b.id+'.json');
        await fs.mkdir(dir,{recursive:true});await fs.writeFile(datei+'.neu',JSON.stringify(b.inhalt,null,1));await fs.rename(datei+'.neu',datei); // nie eine halbe Datei
        return reply(200,{datei});
      }
      if(pathname==='/api/backup/pick'){
        if(!pickFolder)return reply(200,{dir:null});
        const dir=await pickFolder();return reply(200,{dir:dir||null});
      }
      if(pathname==='/api/backup/config'){
        const b=await body(req,100000),cur=await getCfg();
        const next={enabled:b.enabled===true,dir:typeof b.dir==='string'&&b.dir.trim()&&path.isAbsolute(b.dir)?path.normalize(b.dir):cur.dir,
          keep:Math.min(365,Math.max(1,Math.round(Number(b.keep))||cur.keep)),maxAgeDays:Math.min(3650,Math.max(0,Math.round(Number(b.maxAgeDays))||0)),everyHours:Math.min(168,Math.max(1,Math.round(Number(b.everyHours))||cur.everyHours))};
        await fs.mkdir(dataDir,{recursive:true});await fs.writeFile(cfgFile,JSON.stringify(next));
        return reply(200,{config:next,files:await list(next.dir)});
      }
      if(pathname==='/api/backup/save'){
        const b=await body(req,160*1024*1024),cfg=await getCfg();
        if(!b.snapshot||typeof b.snapshot!=='object')return reply(400,{error:'Sicherung fehlt'});
        await fs.mkdir(cfg.dir,{recursive:true});
        const name=vorn+stamp(now())+'.json';
        await fs.writeFile(path.join(cfg.dir,name),JSON.stringify(b.snapshot));
        const removed=await clean(cfg);
        return reply(200,{name,dir:cfg.dir,removed,files:await list(cfg.dir)});
      }
      if(pathname==='/api/backup/clean'){const cfg=await getCfg(),removed=await clean(cfg);return reply(200,{removed,files:await list(cfg.dir)});}
      return reply(404,{error:'Unbekannt'});
    }catch(e){return reply(500,{error:String(e.message||e)});}
  };
}

// Autodarts-Datenquelle: liest die Würfe aus dem lokalen Board Manager (Autodarts Desktop, Port 3180).
// Nur Lesezugriff auf http://127.0.0.1:3180/api/state. Kein Login, kein Token, keine Cloud.
import {randomUUID} from 'node:crypto';

const HIT=/^[SDT](?:[1-9]|1\d|20)$/;
const MISS_WORDS=new Set(['MISS','OUT','OUTSIDE','M','NONE','0','S0','D0','T0']);
const BED={single:'S',singleinner:'S',singleouter:'S',inner:'S',outer:'S',double:'D',triple:'T'};

function token(v){
  if(typeof v==='number'&&Number.isInteger(v))v=String(v);
  if(typeof v!=='string')return null;
  const s=v.trim().toUpperCase().replace(/[\s_-]/g,'');
  if(HIT.test(s))return s;
  if(s==='SB'||s==='25'||s==='S25'||s==='SINGLEBULL'||s==='OUTERBULL')return 'SB';
  if(s==='DB'||s==='BULL'||s==='D25'||s==='DBULL'||s==='DOUBLEBULL'||s==='BULLSEYE'||s==='INNERBULL'||s==='BULLSEYE50')return 'DB';
  if(MISS_WORDS.has(s))return 'MISS';
  if(/^(?:[1-9]|1\d|20)$/.test(s))return 'S'+s;
  return null;
}

// Wandelt einen Wurf aus Autodarts in unser Feldformat (S20, T19, D16, SB, DB, MISS). Unbekannt: null.
export function normalizeThrow(t){
  if(t===null||t===undefined)return null;
  if(typeof t==='string'||typeof t==='number')return token(t);
  if(typeof t!=='object')return null;
  const seg=t.segment&&typeof t.segment==='object'?t.segment:t;
  for(const v of [seg.name,t.field,t.hit,t.value,t.name,seg.field,seg.label]){const h=token(v);if(h)return h;}
  const num=Number(seg.number??seg.num??t.number);
  const bed=String(seg.bed??t.bed??seg.type??'').toLowerCase().replace(/[\s_-]/g,'');
  let mult=Number(seg.multiplier??seg.mult??t.multiplier);
  if(!Number.isInteger(mult)&&BED[bed]){mult={S:1,D:2,T:3}[BED[bed]];}
  if(bed==='outside'||bed==='out'||bed==='miss')return 'MISS';
  if(num===0)return 'MISS';
  if(num===25){return mult===2||bed==='bullseye'||bed==='doublebull'?'DB':'SB';}
  if(Number.isInteger(num)&&num>=1&&num<=20&&[1,2,3].includes(mult))return 'SDT'[mult-1]+num;
  return null;
}

// Position des Darts, falls Autodarts sie mitliefert. Ergebnis in Millimetern, Mitte = Bull, x nach rechts, y nach oben (Annahme).
// Kleine Werte (alle unter 2) gelten als normiert auf den Boardradius (170 mm).
export function extractPos(t){
  if(!t||typeof t!=='object')return null;
  const c=[t.coords,t.coordinates,t.position,t.pos,t.point,t.location].find(v=>v&&typeof v==='object')??t;
  const x=Number(c.x),y=Number(c.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const norm=Math.max(Math.abs(x),Math.abs(y))<=2;
  const k=norm?170:1;
  return {x:Math.round(x*k*10)/10,y:Math.round(y*k*10)/10,unit:norm?'norm':'mm'};
}

export function createAutodartsSource({fetcher=globalThis.fetch,base='http://127.0.0.1:3180',interval=700,timeoutMs=1500,keep=300}={}){
  const epoch=randomUUID().slice(0,8);
  let seq=0,prev=null,timer=null,events=[],unknown=0,lastUnknown='',reachable=false,state='',error='',busy=false,polls=0;
  const sig=t=>JSON.stringify(t);
  async function pollOnce(){
    if(busy)return;busy=true;
    try{
      const r=await fetcher(base+'/api/state',{signal:AbortSignal.timeout(timeoutMs),cache:'no-store'});
      if(!r.ok)throw Error('HTTP '+r.status);
      const d=await r.json();
      reachable=true;error='';polls++;
      state=String(d.status??d.event??'');
      const list=Array.isArray(d.throws)?d.throws:[];
      const sigs=list.map(sig);
      if(prev===null){prev=sigs;return;} // erster Stand = Ausgangslage, nichts buchen
      const same=sigs.length>=prev.length&&prev.every((s,i)=>s===sigs[i]);
      const fresh=same?list.slice(prev.length):list;
      prev=sigs;
      for(const t of fresh){
        const hit=normalizeThrow(t);
        if(hit){seq++;const pos=extractPos(t);events.push({seq,id:epoch+':'+seq,hit,...(pos?{pos}:{}),at:new Date().toISOString()});if(events.length>keep)events.shift();}
        else{unknown++;lastUnknown=sig(t).slice(0,300);}
      }
    }catch(e){reachable=false;error=e.name==='TimeoutError'?'Keine Antwort':String(e.message??e).slice(0,120);prev=null;}
    finally{busy=false;}
  }
  return {
    pollOnce,
    start(){if(timer)return;pollOnce();timer=setInterval(pollOnce,interval);timer.unref?.();},
    stop(){clearInterval(timer);timer=null;},
    status(){return {reachable,state,error,seq,unknown,lastUnknown,epoch,polls};},
    since(after){return events.filter(e=>e.seq>after);}
  };
}

// HTTP-Teil: nur lesend, nur vom selben lokalen Ursprung.
export function autodartsHandler(source){
  return async(req,res,pathname,host)=>{
    if(!pathname.startsWith('/api/autodarts-feed/'))return false;
    const reply=(c,d)=>{res.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(d));return true;};
    if(req.method!=='GET')return reply(405,{error:'Nur lesen'});
    const site=req.headers['sec-fetch-site'];
    if(site&&!['same-origin','none'].includes(site))return reply(403,{error:'Nur gleicher lokaler Ursprung'});
    if(req.headers.origin&&req.headers.origin!=='http://'+host)return reply(403,{error:'Nur gleicher lokaler Ursprung'});
    if(pathname==='/api/autodarts-feed/status')return reply(200,source.status());
    if(pathname==='/api/autodarts-feed/events'){
      const after=Number(new URL(req.url,'http://x').searchParams.get('after')??0);
      return reply(200,{status:source.status(),events:source.since(Number.isFinite(after)?after:0)});
    }
    return reply(404,{error:'Unbekannt'});
  };
}

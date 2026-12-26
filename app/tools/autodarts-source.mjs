// Autodarts-Datenquelle: liest die Würfe aus dem lokalen Board Manager (Autodarts Desktop, Port 3180).
// Nur Lesezugriff auf http://127.0.0.1:3180/api/state. Kein Login, kein Token, keine Cloud.
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join} from 'node:path';

// Wo Autodarts Desktop auf diesem PC liegen kann (Standard-Installation des Board Managers).
export function autodartsExeCandidates(env=process.env){
 const la=env.LOCALAPPDATA||'',pf=env.ProgramFiles||'C:\\Program Files';
 return [join(la,'autodarts-desktop','current','autodarts-desktop.exe'),join(la,'autodarts-desktop','autodarts-desktop.exe'),join(pf,'Autodarts Desktop','autodarts-desktop.exe')];
}
// Startet Autodarts Desktop, falls es nicht läuft. Nur eine feste, bekannte Programmdatei; kein Argument von außen.
export function startAutodartsApp(source,{env=process.env,exists=existsSync,launch=spawn}={}){
 if(source.status().reachable)return {ok:true,already:true};
 const exe=autodartsExeCandidates(env).find(p=>exists(p));
 if(!exe)return {ok:true,installed:false,download:'https://autodarts.io'};
 try{const child=launch(exe,[],{detached:true,stdio:'ignore',windowsHide:false});child.unref();}catch(e){return {ok:false,error:'Autodarts konnte nicht gestartet werden: '+e.message};}
 return {ok:true,installed:true,started:true};
}

const HIT=/^[SDT](?:[1-9]|1\d|20)$/;
const MISS_WORDS=new Set(['MISS','OUT','OUTSIDE','M','NONE','0','S0','D0','T0']);
const BED={single:'S',singleinner:'S',singleouter:'S',inner:'S',outer:'S',sgl:'S',double:'D',dbl:'D',triple:'T',tripple:'T',trp:'T'};

const textOnly=v=>typeof v==='string'&&/[A-Za-z]/.test(v)?v:null;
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
  for(const v of [seg.name,t.segmentName,seg.segmentName,t.field,t.hit,t.value,t.name,seg.field,seg.label,typeof t.segment==='string'?t.segment:null,textOnly(t.sector),textOnly(seg.sector),t.label,t.target]){const h=token(v);if(h)return h;}
  const num=Number(seg.number??seg.num??seg.segmentNumber??seg.sector??t.number??t.segmentNumber??t.num??t.sector);
  const bed=String(seg.bed??t.bed??seg.ring??t.ring??seg.zone??t.zone??seg.area??t.area??seg.type??t.type??'').toLowerCase().replace(/[\s_-]/g,'');
  let mult=Number(seg.multiplier??seg.mult??t.multiplier??t.mult);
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
  let c=[t.coords,t.coordinates,t.position,t.pos,t.point,t.location,t.segment?.coords,t.segment?.coordinates].find(v=>v&&typeof v==='object')??t;
  if(Array.isArray(c))c={x:c[0],y:c[1]};
  if(c===t&&Number.isFinite(Number(t.coordsX))&&Number.isFinite(Number(t.coordsY)))c={x:t.coordsX,y:t.coordsY}; // Autodarts Desktop: coordsX/coordsY, normiert auf den Boardradius, y nach oben
  const x=Number(c.x),y=Number(c.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const norm=Math.max(Math.abs(x),Math.abs(y))<=2;
  const k=norm?170:1;
  return {x:Math.round(x*k*10)/10,y:Math.round(y*k*10)/10,unit:norm?'norm':'mm'};
}

// Sucht die Wurfliste im Zustand: bekannte Namen, auch eine Ebene tiefer (data/state/…); unbekannt: null.
const LIST_KEYS=['throws','darts','currentThrows','thrownDarts','dartThrows'];
const NEST_KEYS=['data','state','payload','turn','currentTurn','game','match','board','current'];
export function findThrows(d){
  if(Array.isArray(d))return {list:d,path:'$'};
  if(!d||typeof d!=='object')return {list:null,path:null};
  const look=(o,p)=>{for(const k of LIST_KEYS){if(Array.isArray(o[k]))return {list:o[k],path:p+'.'+k};}return null;};
  let r=look(d,'$');if(r)return r;
  for(const k of NEST_KEYS){const o=d[k];if(o&&typeof o==='object'&&!Array.isArray(o)){r=look(o,'$.'+k);if(r)return r;
    for(const k2 of NEST_KEYS){const o2=o[k2];if(o2&&typeof o2==='object'&&!Array.isArray(o2)){r=look(o2,'$.'+k+'.'+k2);if(r)return r;}}}}
  return {list:null,path:null};
}

// ---- Diagnose: hält fest, wie die Daten wirklich aussehen (nur Struktur, keine Namen/IDs/Schlüssel) ----
const SENSITIVE=/token|secret|passw|auth|mail|cookie|credential|session|apikey|api_key|user|account|address|image|frame|key$|id$/i;
const SCALAR_OK=/^(x|y|z|number|num|multiplier|mult|bed|field|type|score|points|segment|status|event|connected|running|numthrows|radius|angle|unit)$/i;
export function outline(v,prefix='$',out=new Map(),depth=0){
  if(out.size>400||depth>7)return out;
  const t=v===null?'null':Array.isArray(v)?'array':typeof v;
  const key=prefix+' : '+t;out.set(key,(out.get(key)||0)+1);
  if(t==='array'){for(const it of v.slice(0,5))outline(it,prefix+'[]',out,depth+1);}
  else if(t==='object'){let n=0;for(const [k,it] of Object.entries(v)){if(n++>=40)break;
    if(SENSITIVE.test(k)){out.set(prefix+'.(entfernt) : '+typeof it,1);continue;}
    outline(it,prefix+'.'+String(k).slice(0,40),out,depth+1);}}
  return out;
}
// Wurfobjekt mit Werten, aber ohne alles, was nach Name/ID/Schlüssel aussieht.
export function redactThrow(v,depth=0){
  if(depth>5)return '…';
  if(Array.isArray(v))return v.slice(0,6).map(x=>redactThrow(x,depth+1));
  if(v&&typeof v==='object'){const o={};let n=0;for(const [k,it] of Object.entries(v)){if(n++>=30)break;
    if(SENSITIVE.test(k)){o[k]='(entfernt)';continue;}
    o[k]=redactThrow(it,depth+1);}return o;}
  if(typeof v==='string')return v.length<=14?v:'(Text '+v.length+' Zeichen)';
  return v;
}

export function createAutodartsSource({fetcher=globalThis.fetch,base='http://127.0.0.1:3180',interval=700,timeoutMs=1500,keep=300}={}){
  const epoch=randomUUID().slice(0,8);
  let pollBegan=null,throwsPath=null,seq=0,prev=null,timer=null,events=[],unknown=0,lastUnknown='',reachable=false,state='',error='',busy=false,polls=0;
  const diag={paths:new Map(),samples:[],sampleKeys:new Set(),withThrows:0,topKeys:new Set(),lastScalars:{},firstAt:null};
  // Vergleich nach erkanntem Feld, nicht nach dem ganzen Objekt: Zeit, Konfidenz oder nachgerechnete Koordinaten dürfen keinen Wurf doppelt buchen.
  const sig=t=>normalizeThrow(t)??JSON.stringify(t);
  // Ein Signal vom Kanal während eines laufenden Abrufs wird nicht verworfen, sondern danach einmal nachgeholt.
  let again=false;
  // Lücke: Nach einem Abruffehler bleibt der letzte bestätigte Stand erhalten. Passt der nächste Stand daran an, wird nachgeholt; sonst wird nichts geraten, sondern als Klärung vorgemerkt.
  let gap=false;const klaerungen=[];
  async function pollOnce(){ pollBegan=new Date().toISOString();
    if(busy){again=true;return;}busy=true;
    try{
      const r=await fetcher(base+'/api/state',{signal:AbortSignal.timeout(timeoutMs),cache:'no-store'});
      if(!r.ok)throw Error('HTTP '+r.status);
      const d=await r.json();
      reachable=true;error='';polls++;
      try{
        outline(d,'$',diag.paths);diag.firstAt??=new Date().toISOString();
        if(d&&typeof d==='object')for(const k of Object.keys(d).slice(0,40))diag.topKeys.add(SENSITIVE.test(k)?'(entfernt)':k);
        const sc={};for(const [k,v] of Object.entries(d??{})){if(!SENSITIVE.test(k)&&SCALAR_OK.test(k)&&(typeof v!=='object'))sc[k]=typeof v==='string'?v.slice(0,40):v;}diag.lastScalars=sc;
      }catch{}
      state=String(d.status??d.event??'');
      const found=findThrows(d);if(found.path)throwsPath=found.path;const list=found.list??[];
      if(list.length){diag.withThrows++;for(const t of list.slice(0,3)){const r=redactThrow(t),k=JSON.stringify(r);if(!diag.sampleKeys.has(k)&&diag.samples.length<8){diag.sampleKeys.add(k);diag.samples.push(r);}}}
      const sigs=list.map(sig);
      if(prev===null){prev=sigs;gap=false;return;} // erster Stand = Ausgangslage, nichts buchen
      const pre=Math.min(prev.length,sigs.length),prefixSame=prev.slice(0,pre).every((s,i)=>s===sigs[i]);
      if(gap&&!prefixSame){klaerungen.push({at:new Date().toISOString(),vorher:prev.length,jetzt:sigs.length});if(klaerungen.length>50)klaerungen.shift();prev=sigs;gap=false;return;}
      gap=false;
      // länger: nur das Neue. Gleich lang: Autodarts hat korrigiert, nichts buchen. Kürzer: Entnahme oder gelöscht (Anfang gleich), sonst neue Aufnahme.
      const fresh=sigs.length>prev.length?list.slice(prev.length):sigs.length===prev.length?[]:prefixSame?[]:list;
      prev=sigs;
      for(const t of fresh){
        const hit=normalizeThrow(t);
        if(hit){seq++;const pos=extractPos(t);const adZeit=typeof t==='object'?(t.createdAt??t.timestamp??t.updatedAt??t.time??null):null;events.push({seq,id:epoch+':'+seq,hit,...(pos?{pos}:{}),at:new Date().toISOString(),pollStart:pollBegan,pushVor:wsLast,adZeit:adZeit==null?null:String(adZeit)});if(events.length>keep)events.shift();}
        else{unknown++;lastUnknown=sig(t).slice(0,300);}
      }
    }catch(e){reachable=false;error=e.name==='TimeoutError'?'Keine Antwort':String(e.message??e).slice(0,120);if(prev!==null)gap=true;}
    finally{busy=false;if(again){again=false;setImmediate(pollOnce);}}
  }
  // Push-Kanal von Autodarts (lokal, ws://127.0.0.1:3180/api/events): jede Meldung holt den Stand sofort.
  // Ohne WebSocket oder bei Abbruch läuft das Intervall weiter wie bisher.
  let ws=null,wsRetry=null,wsMsgs=0,wsLast=null,wsOpen=false;
  function openWs(){
    const W=globalThis.WebSocket;if(!W||ws)return;
    try{ws=new W(base.replace(/^http/,'ws')+'/api/events');}catch{ws=null;return;}
    ws.onopen=()=>{wsOpen=true;};
    ws.onmessage=()=>{wsMsgs++;wsLast=new Date().toISOString();pollOnce();};
    ws.onerror=()=>{try{ws?.close();}catch{}};
    ws.onclose=()=>{wsOpen=false;ws=null;if(timer){wsRetry=setTimeout(openWs,2000);wsRetry.unref?.();}};
  }
  function closeWs(){clearTimeout(wsRetry);wsRetry=null;const c=ws;ws=null;wsOpen=false;try{c?.close();}catch{}}
  return {
    pollOnce,
    start(){if(timer)return;pollOnce();timer=setInterval(pollOnce,interval);timer.unref?.();openWs();},
    stop(){clearInterval(timer);timer=null;closeWs();},
    status(){return {reachable,state,error,seq,unknown,lastUnknown,epoch,polls,throwsPath,push:wsOpen,pushMsgs:wsMsgs,pushLast:wsLast,klaerung:klaerungen.length};},
    diagnose(){return {schema:'bullseyeclub.autodarts-diagnose.v1',createdAt:new Date().toISOString(),base,reachable,error,polls,pollsWithThrows:diag.withThrows,firstSeen:diag.firstAt,hasThrowsKey:!!throwsPath,throwsPath,topLevelKeys:[...diag.topKeys].sort(),lastScalarValues:diag.lastScalars,recognizedThrows:seq,unrecognizedThrows:unknown,lastUnrecognized:lastUnknown?redactThrow((()=>{try{return JSON.parse(lastUnknown);}catch{return '(abgeschnitten)';}})()):null,throwSamples:diag.samples,structure:[...diag.paths].sort(([a],[b])=>a.localeCompare(b)).map(([k,n])=>k+' ×'+n),hinweis:'Enthält nur Struktur und Wurfdaten. Namen, IDs, Schlüssel und Tokens werden entfernt.'};},
    since(after){return events.filter(e=>e.seq>after);}
  };
}

// HTTP-Teil: nur lesend, nur vom selben lokalen Ursprung.
export function autodartsHandler(source){
  return async(req,res,pathname,host)=>{
    if(!pathname.startsWith('/api/autodarts-feed/'))return false;
    const reply=(c,d)=>{res.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(d));return true;};
    const site=req.headers['sec-fetch-site'];
    if(site&&!['same-origin','none'].includes(site))return reply(403,{error:'Nur gleicher lokaler Ursprung'});
    if(req.headers.origin&&req.headers.origin!=='http://'+host)return reply(403,{error:'Nur gleicher lokaler Ursprung'});
    if(pathname==='/api/autodarts-feed/start'){
      if(req.method!=='POST')return reply(405,{error:'Nur POST'});
      const r=startAutodartsApp(source);return reply(r.ok===false?500:200,r);
    }
    if(req.method!=='GET')return reply(405,{error:'Nur lesen'});
    if(pathname==='/api/autodarts-feed/status')return reply(200,source.status());
    if(pathname==='/api/autodarts-feed/diagnose')return reply(200,source.diagnose());
    if(pathname==='/api/autodarts-feed/events'){
      const after=Number(new URL(req.url,'http://x').searchParams.get('after')??0);
      return reply(200,{status:source.status(),events:source.since(Number.isFinite(after)?after:0)});
    }
    return reply(404,{error:'Unbekannt'});
  };
}

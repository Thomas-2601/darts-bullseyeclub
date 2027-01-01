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
// Außenfelder: M20, MISS20, OUT20, OUTSIDE20. Der Wurf zählt null Punkte, der Sektor bleibt erhalten.
const AUSSEN=/^(?:M|MISS|OUT|OUTSIDE)([1-9]|1\d|20)$/;
const BED={single:'S',singleinner:'S',singleouter:'S',inner:'S',outer:'S',sgl:'S',double:'D',dbl:'D',triple:'T',tripple:'T',trp:'T'};

const textOnly=v=>typeof v==='string'&&/[A-Za-z]/.test(v)?v:null;
function token(v){
  if(typeof v==='number'&&Number.isInteger(v))v=String(v);
  if(typeof v!=='string')return null;
  const s=v.trim().toUpperCase().replace(/[\s_-]/g,'');
  if(HIT.test(s))return s;
  if(s==='SB'||s==='25'||s==='S25'||s==='SINGLEBULL'||s==='OUTERBULL')return 'SB';
  if(s==='DB'||s==='BULL'||s==='D25'||s==='DBULL'||s==='DOUBLEBULL'||s==='BULLSEYE'||s==='INNERBULL'||s==='BULLSEYE50')return 'DB';
  if(MISS_WORDS.has(s)||AUSSEN.test(s))return 'MISS';
  if(/^(?:[1-9]|1\d|20)$/.test(s))return 'S'+s;
  return null;
}

const bereich=(t,seg)=>String(seg.bed??t.bed??seg.ring??t.ring??seg.zone??t.zone??seg.area??t.area??seg.type??t.type??'').toLowerCase().replace(/[\s_-]/g,'');
const istAussen=(t,seg)=>['outside','out','miss'].includes(bereich(t,seg));
// Außensektor, wenn Autodarts ihn ausdrücklich nennt (Name M20 oder Bereich Outside mit Zahl). Sonst null, nichts wird geraten.
export function aussenSektor(t){
  if(normalizeThrow(t)!=='MISS')return null;
  const o=t&&typeof t==='object',seg=o?(t.segment&&typeof t.segment==='object'?t.segment:t):null;
  const namen=o?[seg.name,t.segmentName,seg.segmentName,t.field,t.hit,t.value,t.name,seg.field,seg.label,typeof t.segment==='string'?t.segment:null,textOnly(t.sector),t.label]:[t];
  for(const v of namen){if(typeof v!=='string')continue;const m=AUSSEN.exec(v.trim().toUpperCase().replace(/[\s_-]/g,''));if(m)return Number(m[1]);}
  if(!o)return null;
  const n=Number(seg.number??seg.num??seg.segmentNumber??seg.sector??t.number??t.segmentNumber??t.num??t.sector),mult=seg.multiplier??seg.mult??t.multiplier??t.mult;
  return Number.isInteger(n)&&n>=1&&n<=20&&(istAussen(t,seg)||mult!=null&&Number(mult)===0)?n:null;
}

// Wandelt einen Wurf aus Autodarts in unser Feldformat (S20, T19, D16, SB, DB, MISS). Unbekannt: null.
export function normalizeThrow(t){
  if(t===null||t===undefined)return null;
  if(typeof t==='string'||typeof t==='number')return token(t);
  if(typeof t!=='object')return null;
  const seg=t.segment&&typeof t.segment==='object'?t.segment:t;
  if(istAussen(t,seg))return 'MISS'; // Der Bereich geht vor dem Namen: S20 im Bereich Outside ist kein Treffer.
  for(const v of [seg.name,t.segmentName,seg.segmentName,t.field,t.hit,t.value,t.name,seg.field,seg.label,typeof t.segment==='string'?t.segment:null,textOnly(t.sector),textOnly(seg.sector),t.label,t.target]){const h=token(v);if(h)return h;}
  const num=Number(seg.number??seg.num??seg.segmentNumber??seg.sector??t.number??t.segmentNumber??t.num??t.sector);
  const bed=bereich(t,seg);
  let mult=Number(seg.multiplier??seg.mult??t.multiplier??t.mult);
  if(!Number.isInteger(mult)&&BED[bed]){mult={S:1,D:2,T:3}[BED[bed]];}
  if(num===0||Number.isInteger(num)&&num>=1&&num<=20&&mult===0)return 'MISS';
  if(num===25){return mult===2||bed==='bullseye'||bed==='doublebull'?'DB':'SB';}
  if(Number.isInteger(num)&&num>=1&&num<=20&&[1,2,3].includes(mult))return 'SDT'[mult-1]+num;
  return null;
}

// Position des Darts, falls Autodarts sie mitliefert. Ergebnis in Millimetern, Mitte = Bull, x nach rechts, y nach oben (Annahme).
// Kleine Werte (alle bis 2) gelten als normiert auf den Boardradius (170 mm). coordsX/coordsY sind es immer. Ein Fehlwurf liegt nie
// wenige Millimeter neben dem Bull: Auch Werte über 2 sind dann normiert (weit neben dem Board), sonst stünde er in der Mitte.
export function extractPos(t){
  if(!t||typeof t!=='object'||t.failed===true)return null; // Autodarts 2.1 meldet Darts, die es nicht zuordnen konnte, an der Stelle 0/0. Das ist keine Messung.
  let c=[t.coords,t.coordinates,t.position,t.pos,t.point,t.location,t.segment?.coords,t.segment?.coordinates].find(v=>v&&typeof v==='object')??t;
  if(Array.isArray(c))c={x:c[0],y:c[1]};
  if(c===t&&Number.isFinite(Number(t.coordsX))&&Number.isFinite(Number(t.coordsY)))c={x:t.coordsX,y:t.coordsY,fest:t.coordsX!=null&&Math.max(Math.abs(t.coordsX),Math.abs(t.coordsY))<=8}; // Autodarts Desktop: coordsX/coordsY, normiert auf den Boardradius, y nach oben
  if(c.x==null||c.y==null||c.x===''||c.y==='')return null;
  const x=Number(c.x),y=Number(c.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const gross=Math.max(Math.abs(x),Math.abs(y)),norm=gross<=2||c.fest===true||gross<=8&&normalizeThrow(t)==='MISS';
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

// Schwellen für die Frage „ist das noch dieselbe Aufnahme?“ nach einem Ausfall. Es geht um das, was am Board körperlich möglich ist,
// nicht um die Identität eines Wurfs: In 2,5 s kann niemand Darts ziehen und neu werfen, in 8 s keine ganze Aufnahme samt Entnahme spielen.
export const KURZE_LUECKE_MS=2500,LANGE_LUECKE_MS=8000,GLEICHER_DART_MM=3;
const nah=(a,b)=>!!a&&!!b&&a.unit===b.unit&&Math.hypot(a.x-b.x,a.y-b.y)<=GLEICHER_DART_MM;
const kennung=t=>{const v=t&&typeof t==='object'?(t.id??t.throwId??t._id):null;return typeof v==='string'&&v||Number.isInteger(v)?String(v):null;};
// Derselbe steckende Dart? true/false nur mit Beleg (Kennung oder Position), sonst null.
function selberDart(a,b){
  if(a.kid&&b.kid)return a.kid===b.kid;
  if(a.pos&&b.pos)return nah(a.pos,b.pos);
  return null;
}
// Wartezeit bis zum nächsten Verbindungsversuch: wächst bis 30 s, mit Zufallsanteil, damit nichts im Gleichtakt läuft.
export const wartezeit=(versuch,zufall=Math.random)=>Math.round(Math.min(30000,1000*2**Math.min(versuch,5))*(0.75+0.5*zufall()));

export function createAutodartsSource({fetcher=globalThis.fetch,base='http://127.0.0.1:3180',interval=700,timeoutMs=1500,keep=1000,uhr=Date.now}={}){
  const epoch=randomUUID().slice(0,8);
  let throwsPath=null,seq=0,nr=0,vor=null,timer=null,journal=[],unknown=0,lastUnknown='',reachable=false,state='',error='',busy=false,polls=0,lauf=0;
  let aufnahme=0,basis=null,erfolgAt=null,luecke=false,fehlerInFolge=0,ausfaelle=0,klaerungen=0;
  const diag={paths:new Map(),samples:[],sampleKeys:new Set(),aussen:[],aussenKeys:new Set(),withThrows:0,topKeys:new Set(),lastScalars:{},firstAt:null};
  // Vergleich nach erkanntem Feld, nicht nach dem ganzen Objekt: Zeit, Konfidenz oder nachgerechnete Koordinaten dürfen keinen Wurf doppelt buchen.
  const sig=t=>normalizeThrow(t)??JSON.stringify(t);
  const kurz=x=>({hit:x.hit,...(x.sektor?{sektor:x.sektor}:{}),...(x.pos?{pos:x.pos}:{}),...(x.id?{id:x.id}:{})});
  const zeit=()=>new Date(uhr()).toISOString();
  // Rohstände für den Praxistest: was Autodarts gemeldet hat, vor jeder Deutung. Nur Änderungen.
  let roh=[],rohNr=0,rohAlt='';
  function merkeRoh(hits,z){const k=JSON.stringify([hits,z]);if(k===rohAlt)return;rohAlt=k;roh.push({nr:++rohNr,at:zeit(),hits,...(z?{status:z}:{})});if(roh.length>keep)roh.shift();}
  function melde(e){journal.push({nr:++nr,at:zeit(),aufnahme,...e});if(journal.length>keep)journal.shift();}
  // Ein Signal vom Kanal während eines laufenden Abrufs wird nicht verworfen, sondern danach einmal nachgeholt.
  let again=null;
  function wurf(x,dart,ctx){
    if(!x.hit){unknown++;lastUnknown=x.sig.slice(0,300);melde({typ:'unlesbar',dart});return;}
    seq++;x.id=epoch+':'+seq;
    const t=x.roh,adZeit=t&&typeof t==='object'?(t.createdAt??t.timestamp??t.updatedAt??t.time??null):null;
    melde({typ:'wurf',seq,id:x.id,hit:x.hit,...(x.sektor?{sektor:x.sektor}:{}),...(x.pos?{pos:x.pos}:{}),...(t?.bouncer===true?{abpraller:true}:{}),dart,...(ctx.nachgeholt?{nachgeholt:true}:{}),pollStart:ctx.beginn,pushVor:ctx.push,adZeit:adZeit==null?null:String(adZeit)});
  }
  // Reicht der neue Stand nach einem Ausfall belegt an den alten heran?
  function belegt(jetzt,dauer){
    const n=Math.min(vor.length,jetzt.length),kurzWeg=dauer<=KURZE_LUECKE_MS;
    if(!vor.length)return !jetzt.length||dauer<=LANGE_LUECKE_MS;
    if(!jetzt.length)return vor.length>=3||kurzWeg;
    const gleich=vor.slice(0,n).every((x,i)=>x.sig===jetzt[i].sig);
    if(!gleich)return vor.length>=3&&jetzt.length<3&&dauer<=LANGE_LUECKE_MS&&vor.slice(0,n).every((x,i)=>selberDart(x,jetzt[i])!==true);
    const beweis=vor.slice(0,n).map((x,i)=>selberDart(x,jetzt[i]));
    if(beweis.includes(false))return vor.length>=3&&jetzt.length<3&&dauer<=LANGE_LUECKE_MS;
    // Weniger Darts als vorher: gelöscht oder schon gezogen und neu geworfen. Die Position allein entscheidet das nicht, nur die Kennung.
    if(!kurzWeg&&jetzt.length<vor.length)return jetzt.every((x,i)=>!!x.kid&&x.kid===vor[i].kid);
    return kurzWeg||beweis.every(x=>x===true);
  }
  function neueAufnahme(jetzt,ctx){
    if(vor.length)melde({typ:'entnahme',darts:vor.length});
    aufnahme++;jetzt.forEach((x,i)=>wurf(x,i+1,ctx));vor=jetzt;
  }
  function klaere(grund,jetzt,extra={}){
    klaerungen++;
    const alt=vor.map(kurz),altNr=aufnahme;
    if(jetzt.length)aufnahme++;
    jetzt.forEach((x,i)=>{x.id=epoch+':k'+klaerungen+':'+i;}); // eigene Kennung: Spätere Korrekturen in Autodarts finden so auch geklärte Darts
    melde({typ:'klaerung',id:epoch+':k'+klaerungen,grund,vorher:alt,vorherAufnahme:altNr,jetzt:jetzt.map(kurz),...extra});
    vor=jetzt;
  }
  // Vergleicht den letzten bestätigten Stand mit dem neuen und schreibt nur Belegtes ins Journal.
  function abgleich(jetzt,ctx){
    if(vor===null){jetzt.forEach((x,i)=>{x.id=epoch+':b:'+i;});vor=jetzt;aufnahme=jetzt.length?1:0;basis={liste:jetzt.map(kurz),at:zeit()};luecke=false;return;} // erster Stand = Ausgangslage, nichts buchen
    if(luecke){
      const dauer=uhr()-erfolgAt;luecke=false;ausfaelle++;ctx.nachgeholt=true;
      if(!belegt(jetzt,dauer)){klaere('ausfall',jetzt,{dauerMs:dauer});return;}
      if(dauer>LANGE_LUECKE_MS)melde({typ:'ausfall',dauerMs:dauer});
    }
    const n=Math.min(vor.length,jetzt.length),anders=[];
    for(let i=0;i<n;i++)if(vor[i].sig!==jetzt[i].sig)anders.push(i);
    for(let i=0;i<n;i++)if(!anders.includes(i)){jetzt[i].id=vor[i].id;
      // Anderer Außensektor beim selben Dart: gleiche Wertung, nur die Auswertung ändert sich.
      if(jetzt[i].sektor&&jetzt[i].sektor!==vor[i].sektor&&vor[i].id&&jetzt.length>=vor.length&&!anders.length&&selberDart(vor[i],jetzt[i])!==false)melde({typ:'sektor',ref:vor[i].id,sektor:jetzt[i].sektor,dart:i+1});}
    if(!jetzt.length){if(vor.length)melde({typ:'entnahme',darts:vor.length});vor=jetzt;return;}
    if(!vor.length){aufnahme++;jetzt.forEach((x,i)=>wurf(x,i+1,ctx));vor=jetzt;return;}
    if(!anders.length){
      if(jetzt.length>=vor.length){for(let i=vor.length;i<jetzt.length;i++)wurf(jetzt[i],i+1,ctx);vor=jetzt;return;}
      // Kürzere Liste mit gleichem Anfang: Dart in Autodarts gelöscht – oder schon die nächste Aufnahme, wenn der Dart nachweislich woanders steckt.
      if(jetzt.some((x,i)=>selberDart(vor[i],x)===false)){neueAufnahme(jetzt.map(x=>({...x,id:undefined})),ctx);return;}
      for(let i=vor.length-1;i>=jetzt.length;i--)melde({typ:'entfernt',ref:vor[i].id??null,hit:vor[i].hit,dart:i+1});
      vor=jetzt;return;
    }
    if(jetzt.length<vor.length){neueAufnahme(jetzt,ctx);return;}
    if(anders.length>1&&anders.length===vor.length){klaere('mehrfach-geaendert',jetzt);return;}
    for(const i of anders){
      if(!jetzt[i].hit){unknown++;lastUnknown=jetzt[i].sig.slice(0,300);jetzt[i]={...vor[i]};continue;}
      jetzt[i].id=vor[i].id;
      melde({typ:'korrektur',ref:vor[i].id??null,von:vor[i].hit,hit:jetzt[i].hit,...(jetzt[i].sektor?{sektor:jetzt[i].sektor}:{}),...(jetzt[i].pos?{pos:jetzt[i].pos}:{}),dart:i+1});
    }
    for(let i=vor.length;i<jetzt.length;i++)wurf(jetzt[i],i+1,ctx);
    vor=jetzt;
  }
  async function pollOnce(push=null){
    if(busy){again=push??again??false;return;}busy=true;const mein=lauf,beginn=zeit();
    try{
      const r=await fetcher(base+'/api/state',{signal:AbortSignal.timeout(timeoutMs),cache:'no-store'});
      if(!r.ok)throw Error('HTTP '+r.status);
      const d=await r.json();
      if(mein!==lauf)return; // Antwort eines gestoppten Laufs
      reachable=true;error='';polls++;fehlerInFolge=0;
      try{
        outline(d,'$',diag.paths);diag.firstAt??=new Date().toISOString();
        if(d&&typeof d==='object')for(const k of Object.keys(d).slice(0,40))diag.topKeys.add(SENSITIVE.test(k)?'(entfernt)':k);
        const sc={};for(const [k,v] of Object.entries(d??{})){if(!SENSITIVE.test(k)&&SCALAR_OK.test(k)&&(typeof v!=='object'))sc[k]=typeof v==='string'?v.slice(0,40):v;}diag.lastScalars=sc;
      }catch{}
      state=String(d.status??d.event??'');if(/^stopped$/i.test(state))state='stopped';
      const found=findThrows(d);if(found.path)throwsPath=found.path;const list=found.list??[];
      if(list.length){diag.withThrows++;for(const t of list.slice(0,3)){const r=redactThrow(t),k=JSON.stringify(r);if(!diag.sampleKeys.has(k)&&diag.samples.length<8){diag.sampleKeys.add(k);diag.samples.push(r);}}}
      for(const t of list)if(normalizeThrow(t)==='MISS'){const r=redactThrow(t),k=JSON.stringify(r);if(!diag.aussenKeys.has(k)&&diag.aussen.length<40){diag.aussenKeys.add(k);diag.aussen.push({roh:r,sektor:aussenSektor(t),pos:extractPos(t)});}} // eigene Liste, damit Außenwürfe nicht hinter den ersten Treffern verschwinden
      merkeRoh(list.map(t=>normalizeThrow(t)??'?'),state.slice(0,30));
      abgleich(list.map(t=>({sig:sig(t),hit:normalizeThrow(t),sektor:aussenSektor(t),pos:extractPos(t),kid:kennung(t),roh:t})),{beginn,push:push||null});
      erfolgAt=uhr();
    }catch(e){if(mein===lauf){reachable=false;fehlerInFolge++;error=e.name==='TimeoutError'?'Keine Antwort':String(e.message??e).slice(0,120);if(vor!==null){luecke=true;merkeRoh(null,'');}}}
    finally{busy=false;if(again!==null){const p=again;again=null;setImmediate(()=>pollOnce(p||null));}}
  }
  // Push-Kanal von Autodarts (lokal, ws://127.0.0.1:3180/api/events): jede Meldung holt den Stand sofort.
  // Ohne WebSocket oder bei Abbruch läuft das Intervall weiter wie bisher. Es gibt immer höchstens einen Verbindungsversuch.
  let ws=null,wsRetry=null,wsMsgs=0,wsLast=null,wsOpen=false,wsVersuch=0,wsAbbrueche=0;
  function openWs(){
    const W=globalThis.WebSocket;if(!W||ws||!timer)return;
    let c;try{c=ws=new W(base.replace(/^http/,'ws')+'/api/events');}catch{ws=null;return;}
    c.onopen=()=>{if(ws===c){wsOpen=true;wsVersuch=0;}};
    c.onmessage=()=>{if(ws!==c)return;wsMsgs++;wsLast=new Date().toISOString();pollOnce(wsLast);};
    c.onerror=()=>{try{c.close();}catch{}};
    c.onclose=()=>{if(ws!==c)return;if(wsOpen)wsAbbrueche++;wsOpen=false;ws=null;clearTimeout(wsRetry);if(timer){wsRetry=setTimeout(openWs,wartezeit(wsVersuch++));wsRetry.unref?.();}};
  }
  function closeWs(){clearTimeout(wsRetry);wsRetry=null;const c=ws;ws=null;wsOpen=false;try{c?.close();}catch{}}
  const wuerfe=()=>journal.filter(e=>e.typ==='wurf');
  return {
    pollOnce,
    start(){if(timer)return;lauf++;timer=setInterval(()=>pollOnce(),interval);timer.unref?.();pollOnce();openWs();},
    stop(){clearInterval(timer);timer=null;lauf++;closeWs();},
    rohstaende(after){return roh.filter(e=>e.nr>after);},
    status(){return {board:roh.at(-1)?.hits??null,reachable,state,error,seq,nr,aelteste:journal[0]?.nr??nr+1,basis,unknown,lastUnknown,epoch,polls,throwsPath,push:wsOpen,pushMsgs:wsMsgs,pushLast:wsLast,pushAbbrueche:wsAbbrueche,ausfaelle,fehlerInFolge,letzterErfolg:erfolgAt==null?null:new Date(erfolgAt).toISOString(),klaerung:klaerungen};},
    diagnose(){return {schema:'bullseyeclub.autodarts-diagnose.v1',createdAt:new Date().toISOString(),base,reachable,error,polls,ausfaelle,pushAbbrueche:wsAbbrueche,klaerungen,pollsWithThrows:diag.withThrows,firstSeen:diag.firstAt,hasThrowsKey:!!throwsPath,throwsPath,topLevelKeys:[...diag.topKeys].sort(),lastScalarValues:diag.lastScalars,recognizedThrows:seq,unrecognizedThrows:unknown,lastUnrecognized:lastUnknown?redactThrow((()=>{try{return JSON.parse(lastUnknown);}catch{return '(abgeschnitten)';}})()):null,throwSamples:diag.samples,aussenwuerfe:diag.aussen,structure:[...diag.paths].sort(([a],[b])=>a.localeCompare(b)).map(([k,n])=>k+' ×'+n),hinweis:'Enthält nur Struktur und Wurfdaten. Namen, IDs, Schlüssel und Tokens werden entfernt.'};},
    // Nur Würfe, fortlaufend nach seq (Anzeige und ältere Aufrufer).
    since(after){return wuerfe().filter(e=>e.seq>after);},
    // Alles in Reihenfolge, fortlaufend nach nr: wurf, korrektur, entfernt, entnahme, klaerung, ausfall, unlesbar.
    journal(after){return journal.filter(e=>e.nr>after);},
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
    if(pathname==='/api/autodarts-feed/roh'){
      const after=Number(new URL(req.url,'http://x').searchParams.get('after')??0);return reply(200,{epoch:source.status().epoch,roh:source.rohstaende(Number.isFinite(after)?after:0)});
    }
    if(pathname==='/api/autodarts-feed/journal'){
      const q=new URL(req.url,'http://x').searchParams,after=Number(q.get('after')??0),status=source.status();
      const gleich=!q.has('epoch')||q.get('epoch')===status.epoch; // andere Quellgeneration: Nummern sind nicht vergleichbar
      return reply(200,{status,events:source.journal(gleich&&Number.isFinite(after)?after:0)});
    }
    return reply(404,{error:'Unbekannt'});
  };
}

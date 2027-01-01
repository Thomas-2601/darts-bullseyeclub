// Spieleabend: Bestenliste der übrigen Spiele, Warteliste, früheres Leg als Gegner und gemeinsame Filter.
// Reine Daten, ohne Zugriff auf Speicher oder Seite.
import * as M from '../modules/src/index.mjs';
import * as V from './modes.mjs';

// ---- Gemeinsame Filter für Statistik, Trefferbild und Leistungscenter ----
const QUELLEN=['alle','match','training'];
/** Übernimmt eine ausdrückliche Wahl in alle drei Seiten. Werte, die es nur auf einer Seite gibt, bleiben dort. */
export function teileFilter({an,tk,ls},was,wert){
 if(was==='tage'){const n=+wert;if(!Number.isInteger(n)||n<0)return {an,tk,ls};return {an:{...an,tage:n},tk:{...tk,tage:n},ls:{...ls,zeit:n?String(n):'alles'}};}
 if(was==='zeit')return wert==='alles'||+wert>0?teileFilter({an,tk,ls},'tage',wert==='alles'?0:wert):{an,tk,ls:{...ls,zeit:wert}};
 if(was==='spieler')return {an:{...an,spieler:wert},tk:{...tk,spieler:wert},ls};
 if(was==='quelle')return QUELLEN.includes(wert)?{an:{...an,quelle:wert},tk:{...tk,quelle:wert},ls}:{an,tk:{...tk,quelle:wert},ls};
 return {an,tk,ls};
}

// ---- Bestenliste ----
const PUNKTE=['countup','highscore','halveit','shanghai','baseball','bermuda'],GOLF=['golf9','golf18'];
const dartCache=new WeakMap();
// Cricket und Gotcha speichern die Darts je Person nicht, sie entstehen aus dem Spielverlauf.
function dartsVon(r,i){if(!dartCache.has(r)){let l=null;try{const s=V.replayMode(r);l=s.players.map((_,j)=>s.log.filter(d=>d.player===j).length);}catch{}dartCache.set(r,l);}return dartCache.get(r)?.[i]??null;}
/** Bestwert einer Person in einem Spiel: {wert, text, kleiner}. Ohne vergleichbaren Wert null. */
export function bestwert(r,i){
 const p=r.players[i],g=r.game;
 if(PUNKTE.includes(g))return {wert:p.score,text:p.score+(g==='baseball'?' Runs':' Punkte'),kleiner:false};
 if(GOLF.includes(g))return {wert:p.score,text:p.score+' Schläge',kleiner:true};
 if(g==='shootout170'){const n=p.results.filter(x=>x.ok).length;return {wert:n,text:n+' von 10',kleiner:false};}
 if(g==='killer'||r.winner!==i)return null;
 const n=p.darts??dartsVon(r,i);return n?{wert:n,text:n+' Darts',kleiner:true}:null;
}
/** Je Spiel die Personen mit Siegen und Bestwert. Der Computer steht nie in der Liste, Siege gegen ihn zählen. Solospiele zählen nur für den Bestwert. */
export function bestenliste({modeMatches=[],teamMatches=[]},leute,{ab=null}={}){
 const namen=new Map(leute.map(p=>[p.id,p.name])),spiele=new Map(),neu=t=>!ab||M.calendarDay(t)>=ab;
 const zeile=(key,titel,id,name)=>{const s=spiele.get(key)??spiele.set(key,{key,titel,partien:0,leute:new Map()}).get(key);return s.leute.get(id)??s.leute.set(id,{id,name:namen.get(id)??name,duelle:0,siege:0,solo:0,best:null}).get(id);};
 for(const r of modeMatches){
  if(!V.GAMES[r.game]||!neu(r.date))continue;const titel=V.GAMES[r.game][0],mehrere=r.players.length>1;let gezaehlt=false;
  r.players.forEach((p,i)=>{if(p.bot!=null)return;const z=zeile(r.game,titel,r.playerIds[i],p.name),b=bestwert(r,i);gezaehlt=true;
   if(mehrere){z.duelle++;if(r.winners?r.winners.includes(i):r.winner===i)z.siege++;}else z.solo++;
   if(b&&(!z.best||(b.kleiner?b.wert<z.best.wert:b.wert>z.best.wert)))z.best={...b,datum:r.date};});
  if(gezaehlt)spiele.get(r.game).partien++;
 }
 for(const r of teamMatches){if(!neu(r.date))continue;let n=0;r.teams.forEach((t,ti)=>t.players.forEach(name=>{const z=zeile('team','Doppel',r.playerIds[n++],name);z.duelle++;if(r.winner===ti)z.siege++;}));spiele.get('team').partien++;}
 const quote=z=>z.duelle?z.siege/z.duelle:-1,besser=(a,b)=>!a||!b?(a?-1:b?1:0):a.kleiner?a.wert-b.wert:b.wert-a.wert;
 return [...spiele.values()].map(s=>({...s,leute:[...s.leute.values()].sort((a,b)=>b.siege-a.siege||quote(b)-quote(a)||besser(a.best,b.best)||a.name.localeCompare(b.name,'de'))})).sort((a,b)=>b.partien-a.partien||a.titel.localeCompare(b.titel,'de'));
}

// ---- Warteliste ----
export const WARTE_MAX=20,WARTE_STUNDEN=18;
/** Nach 18 Stunden ohne Änderung ist der Abend vorbei und die Liste leer. */
export function warteStand(w,leute,jetzt){
 const ids=new Set(w?.seit>jetzt-WARTE_STUNDEN*36e5?leute.map(p=>p.id):[]);
 return {regel:w?.regel==='alle'?'alle':'gewinner',leute:[...new Set(Array.isArray(w?.leute)?w.leute:[])].filter(id=>ids.has(id)).slice(0,WARTE_MAX)};
}
/** Wer spielt als Nächstes, wer wartet? Neue stehen vorn und beginnen. Ohne eindeutigen Sieger wechseln alle. null: niemand wartet. */
export function naechsteRunde(w,ids,sieger){
 const warten=w.leute.filter(id=>!ids.includes(id));if(!warten.length)return null;
 const bleibt=w.regel==='gewinner'&&sieger!=null?[ids[sieger]]:[],schlange=[...warten,...ids.filter(id=>!bleibt.includes(id)&&id!==ids[sieger]),...(sieger!=null&&!bleibt.length?[ids[sieger]]:[])],n=ids.length-bleibt.length;
 return {spieler:[...schlange.slice(0,n),...bleibt],leute:schlange.slice(n)};
}

// ---- Früheres Leg als Gegner ----
export const GEIST_WAHL=[['bestes','Bestes'],['typisch','Typisches'],['letztes','Letztes']];
const legCache=new WeakMap();
/** Eigene, mit einem Checkout gewonnene Legs gleicher Regeln. reste: Rest nach jeder eigenen Aufnahme, beginnend mit dem Startwert. */
export function eigeneLegs(matches,playerId,{mode,start,end}){
 const key=[playerId,mode,start,end].join('|'),c=legCache.get(matches)??legCache.set(matches,new Map()).get(matches);if(c.has(key))return c.get(key);
 const out=[];for(const r of matches){
  const k=r.record.config,i=r.playerIds.indexOf(playerId);if(i<0||k.mode!==mode||k.start!==start||k.end!==end)continue;
  for(const l of M.zerlege(r.record)){if(l.sieger!==i)continue;const vs=l.aufnahmen.filter(v=>v.spieler===i);if(!vs.at(-1)?.checkout)continue;out.push({playerId,matchId:r.id,datum:r.date,set:l.set,leg:l.leg,darts:vs.reduce((n,v)=>n+v.darts.length,0),reste:[mode,...vs.map(v=>v.nachher)]});}
 }
 out.sort((a,b)=>Date.parse(a.datum)-Date.parse(b.datum)||a.set-b.set||a.leg-b.leg);c.set(key,out);return out;
}
/** bestes: wenigste Darts, bei Gleichstand das neuere. typisch: Mitte aller Legs, erst ab drei. */
export function waehleGeist(legs,wahl){
 if(!legs.length)return null;if(wahl==='letztes')return legs.at(-1);
 const l=legs.slice().sort((a,b)=>a.darts-b.darts||Date.parse(b.datum)-Date.parse(a.datum));
 return wahl==='bestes'?l[0]:wahl==='typisch'&&l.length>=3?l[Math.floor((l.length-1)/2)]:null;
}
/** Vergleich nach gleich vielen Aufnahmen. aufnahmen: eigene Aufnahmen dieses Legs aus zerlege(), offen: Darts der angefangenen Aufnahme. */
export function geistStand(geist,{aufnahmen,fertig=false,offen=0}){
 const darts=aufnahmen.reduce((n,v)=>n+v.darts.length,0),voll=offen?aufnahmen.slice(0,-1):aufnahmen,n=voll.length,ich=n?voll.at(-1).nachher:geist.reste[0],letzte=geist.reste.length-1;
 if(fertig)return {fertig:true,darts,damals:geist.darts,abstand:geist.darts-darts};
 const rest=geist.reste[Math.min(n,letzte)];return {fertig:false,aufnahmen:n,rest,ich,vorsprung:rest-ich,vorbei:n>=letzte,naechste:n<letzte?rest-geist.reste[n+1]:null};
}

// ---- Spielende ----
/** Höchste Aufnahme und höchstes Finish der Partie mit Namen, aus matchBericht(). */
export function momente(b){
 let hoch=null,finish=null;b.legs.forEach((l,i)=>{for(const v of l.aufnahmen){const x={name:b.spieler[v.spieler].name,leg:i+1};if(v.punkte>(hoch?.punkte??0))hoch={...x,punkte:v.punkte};if(v.checkout&&v.vorher>(finish?.punkte??0))finish={...x,punkte:v.vorher};}});
 return {hoch,finish};
}

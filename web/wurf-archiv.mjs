// Wurfarchiv: alle erkannten Würfe mit Zeit, Position, Spieler und Übungsziel. Liegt in IndexedDB, getrennt vom Spielstand,
// damit eine lange Historie den Spielstand nicht aus dem begrenzten localStorage verdrängt. Lesen geht sofort aus dem Speicher.
import {archivAnwenden} from './wurf-eingang.mjs';
export const ALT_KEY='bullseyeclub.autodartsWuerfe.v1',NOT_MAX=5000,SICHERUNG_MAX=60000;
const DB='bullseyeclub-wuerfe',STORE='wuerfe',META='meta';
const warte=r=>new Promise((ja,nein)=>{r.onsuccess=()=>ja(r.result);r.onerror=()=>nein(r.error);});
const fertig=tx=>new Promise((ja,nein)=>{tx.oncomplete=()=>ja();tx.onerror=()=>nein(tx.error);tx.onabort=()=>nein(tx.error??Error('Abgebrochen'));});
export async function idbAblage(idb=globalThis.indexedDB){
 const auf=idb.open(DB,1);
 auf.onupgradeneeded=()=>{auf.result.createObjectStore(STORE,{keyPath:'id'});auf.result.createObjectStore(META);};
 const db=await warte(auf);
 return {art:'indexeddb',
  async lade(){const tx=db.transaction([STORE,META]);const [rows,migriert]=await Promise.all([warte(tx.objectStore(STORE).getAll()),warte(tx.objectStore(META).get('altbestand'))]);return {rows,migriert:!!migriert};},
  async schreibe(rows,{migriert=false,leeren=false}={}){const tx=db.transaction([STORE,META],'readwrite'),s=tx.objectStore(STORE);if(leeren)s.clear();for(const r of rows)s.put(r);if(migriert)tx.objectStore(META).put(true,'altbestand');await fertig(tx);}};
}
// Ersatz ohne IndexedDB: bisheriger Speicherort, weiterhin auf die neuesten 5.000 Würfe begrenzt.
export function notAblage(storage){
 let alle=[];
 return {art:'localstorage',
  async lade(){alle=altLesen(storage);return {rows:alle,migriert:true};},
  async schreibe(rows,{leeren=false}={}){const m=new Map((leeren?[]:alle).map(r=>[r.id,r]));for(const r of rows)m.set(r.id,r);alle=[...m.values()].slice(-NOT_MAX);storage.setItem(ALT_KEY,JSON.stringify(alle));}};
}
function altLesen(storage){try{const a=JSON.parse(storage.getItem(ALT_KEY)||'[]');return Array.isArray(a)?a.filter(r=>r&&typeof r.id==='string'):[];}catch{return [];}}
// Mehrere Darts einer Abfrage tragen dieselbe Zeit. Ohne die Nummer stünde nach dem Neustart Dart 10 vor Dart 9.
export const nachZeit=(a,b)=>String(a.t).localeCompare(String(b.t))||String(a.id).localeCompare(String(b.id),undefined,{numeric:true});
export function oeffneArchiv({storage,ablage}={}){
 let rows=[],lager=null,fehler='',kette=Promise.resolve();
 const bereit=(async()=>{
  try{lager=ablage??(globalThis.indexedDB?await idbAblage():notAblage(storage));}
  catch(e){fehler=String(e?.message??e);lager=notAblage(storage);}
  const g=await lager.lade();rows=g.rows;
  if(!g.migriert){
   // Altbestand einmal übernehmen. Der alte Speicherplatz bleibt unverändert, damit eine ältere Version ihn weiter lesen kann.
   const da=new Set(rows.map(r=>r.id)),neu=altLesen(storage).filter(r=>!da.has(r.id)).map(r=>({...r,art:r.art??'alt'}));
   await lager.schreibe(neu,{migriert:true});rows=[...rows,...neu];
  }
  rows.sort(nachZeit);
 })();
 bereit.catch(()=>{});
 const nacheinander=fn=>{const p=kette.then(fn);kette=p.catch(()=>{});return p;};
 return {
  bereit,
  rows:()=>rows,
  gueltig:()=>rows.filter(r=>!r.zurueck),
  status:()=>({ort:lager?.art??null,anzahl:rows.length,bytes:JSON.stringify(rows).length,fehler}),
  // Erst dauerhaft schreiben, dann die Ansicht aktualisieren. Mehrfach ausgeführt ergibt dasselbe.
  anwenden:auftraege=>nacheinander(async()=>{await bereit;const alt=new Map(rows.map(r=>[r.id,r])),neu=archivAnwenden(rows,auftraege),geaendert=neu.filter(r=>alt.get(r.id)!==r);if(geaendert.length)await lager.schreibe(geaendert);rows=neu;}),
  ersetzen:neu=>nacheinander(async()=>{await bereit;await lager.schreibe(neu,{leeren:true,migriert:true});rows=[...neu].sort(nachZeit);}),
  // Neueste Würfe für die Vollsicherung. gekuerzt nennt, wie viele ältere nicht hineinpassen.
  sicherung(){const n=rows.length;return {rows:n>SICHERUNG_MAX?rows.slice(-SICHERUNG_MAX):rows,gekuerzt:Math.max(0,n-SICHERUNG_MAX)};}
 };
}

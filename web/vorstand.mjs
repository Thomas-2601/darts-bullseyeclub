// Stand vor Version 2.0: Beim ersten Start mit einem älteren Datenbestand wird dieser einmal unverändert beiseitegelegt,
// bevor die neue Version zum ersten Mal schreibt. Daraus lässt sich eine Vollsicherung für den Weg zurück erzeugen.
import {ALT_KEY} from './wurf-archiv.mjs';
import {partienLager} from './partien-lager.mjs';
const DB='bullseyeclub-vorstand',STORE='stand',NAME='vor-2.0';
const warte=r=>new Promise((ja,nein)=>{r.onsuccess=()=>ja(r.result);r.onerror=()=>nein(r.error);});
export async function idbStand(idb=globalThis.indexedDB){
 const auf=idb.open(DB,1);auf.onupgradeneeded=()=>auf.result.createObjectStore(STORE);const db=await warte(auf);
 return {lese:()=>warte(db.transaction(STORE).objectStore(STORE).get(NAME)),
  lege:v=>new Promise((ja,nein)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(v,NAME);tx.oncomplete=()=>ja();tx.onerror=()=>nein(tx.error);tx.onabort=()=>nein(tx.error??Error('Abgebrochen'));})};
}
/** Alter Bestand: lesbar, mit echten Daten und noch ohne Wurfeingang der Version 2.0. */
export function istVorstand(roh){if(!roh)return false;try{const d=JSON.parse(roh);return d.version===1&&!d.wurfEingang&&[d.matches,d.trainingSessionsV1,d.friends,d.competitions].some(l=>l?.length>0)||!!(d.version===1&&!d.wurfEingang&&d.active);}catch{return false;}}
/** Synchron beim Start lesen, dann in Ruhe ablegen. Ein vorhandener Stand wird nie ersetzt. */
export const leseRoh=(storage,key)=>({roh:storage.getItem(key),wuerfe:storage.getItem(ALT_KEY)});
export async function merkeVorstand({roh,wuerfe},{ablage,jetzt=()=>new Date().toISOString()}={}){
 const lager=ablage??await idbStand(),da=await lager.lese();if(da||!istVorstand(roh))return da??null;
 const neu={at:jetzt(),roh,wuerfe:wuerfe??null};await lager.lege(neu);return neu;
}
/** Inhalt für eine gewöhnliche Vollsicherung, die auch die frühere Version einlesen kann. */
export function vorstandDaten(v){const d=JSON.parse(v.roh);let w=[];try{w=JSON.parse(v.wuerfe??'[]');}catch{}return Array.isArray(w)&&w.length?{...d,autodartsWuerfe:w}:d;}

/** Wie vorstandDaten, dazu die Partien, die Version 1.18.12 schon ausgelagert hatte. Abgelegte Einträge werden nie überschrieben, deshalb reicht es, sie erst hier zu holen. */
export async function vorstandVoll(v,lager=partienLager()){await lager.lade(v.roh);const d=lager.fuellen(vorstandDaten(v));return {d,fehlend:lager.status().fehlend};}

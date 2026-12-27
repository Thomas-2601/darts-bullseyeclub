import {KEY,load} from './store.mjs';
import {GRENZE} from './partien-lager.mjs';
export const RELEASE='1.0.0-rc.14'; // Datenformat-Kennung, nicht ändern
export const APP_VERSION='1.18.12';
export const STALE_MESSAGE='Daten wurden in einem anderen Tab geändert. Bitte neu laden.';
export class StaleStorageError extends Error {
 constructor(){super(STALE_MESSAGE);this.name='StaleStorageError';}
}
// Compare immediately before writing, even if the storage event has not arrived.
// This is an optimistic guard, not a cross-tab transaction or a distributed lock.
// lager (optional): hält ältere Partien außerhalb von localStorage, siehe partien-lager.mjs.
export function openLocalSession(storage,lager=null){
 let raw=storage.getItem(KEY);
 const gelesen=load({getItem:()=>raw}),initial=lager?lager.fuellen(gelesen):gelesen;
 return {initial,groesse:()=>raw?.length??0,commit(next){
  let serialized=JSON.stringify(lager?lager.verdichte(next):next);
  if(lager&&serialized.length>GRENZE&&lager.erkenne(next))serialized=JSON.stringify(lager.verdichte(next));
  if(storage.getItem(KEY)!==raw)throw new StaleStorageError();
  try{storage.setItem(KEY,serialized);}
  catch(e){
   // 0.27.1 AP01: Voller Speicher. Der bisherige Stand bleibt unverändert erhalten.
   if(e&&(e.name==='QuotaExceededError'||e.code===22||e.code===1014))throw new Error('Speicher voll: Die Änderung wurde nicht gespeichert. Bitte eine Datensicherung exportieren und Speicher freigeben.');
   throw e;
  }
  raw=serialized;
  return next;
 }};
}
export function rawRecovery(storage){
 const raw=storage.getItem(KEY);
 if(raw===null)throw Error('Keine gespeicherten Rohdaten vorhanden.');
 return raw;
}

import {KEY,load} from './store.mjs';
export const RELEASE='1.0.0-rc.14'; // Datenformat-Kennung, nicht ändern
export const APP_VERSION='1.17.13';
export const STALE_MESSAGE='Daten wurden in einem anderen Tab geändert. Bitte neu laden.';
export class StaleStorageError extends Error {
 constructor(){super(STALE_MESSAGE);this.name='StaleStorageError';}
}
// Compare immediately before writing, even if the storage event has not arrived.
// This is an optimistic guard, not a cross-tab transaction or a distributed lock.
export function openLocalSession(storage){
 let raw=storage.getItem(KEY);
 const initial=load({getItem:()=>raw});
 return {initial,commit(next){
  const serialized=JSON.stringify(next);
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

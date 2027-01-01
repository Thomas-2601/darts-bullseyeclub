// Übungen mit fester Aufgabe und einer Gesamtpunktzahl: Ergebnis, Teile und Vergleich mit den eigenen früheren Ergebnissen.
// Reine Rechnung. Verglichen wird nur mit beendeten Einheiten derselben Übung mit gleichen Einstellungen.
import {evaluate} from './training.mjs';
/** Höchste mögliche Punktzahl, null ohne feste Grenze. */
export const PUNKTE_UEBUNGEN=Object.freeze({'jdc-challenge':3380,'catch-40':120,'bobs-27':1437,'halve-it':null,shanghai:null});
const stand=s=>evaluate({...s,endedAt:undefined});
export function punkteUebung(s,frueher=[],{letzte=11}={}){
 if(!Object.hasOwn(PUNKTE_UEBUNGEN,s.mode))return null;
 const r=stand(s),art=JSON.stringify(s.config),ende=s.endedAt?Date.parse(s.endedAt):Infinity;
 const gleich=frueher.filter(x=>x.id!==s.id&&x.playerId===s.playerId&&x.mode===s.mode&&x.endedAt&&Date.parse(x.endedAt)<ende&&JSON.stringify(x.config)===art).map(x=>({id:x.id,t:x.endedAt,r:stand(x)})).filter(x=>x.r.done).map(({id,t,r})=>({id,t,score:r.score})).sort((a,b)=>Date.parse(a.t)-Date.parse(b.t));
 const bestes=gleich.reduce((a,x)=>a&&a.score>=x.score?a:x,null),h=r.history;
 return {score:r.score,darts:r.darts,max:PUNKTE_UEBUNGEN[s.mode],fertig:r.done,anzahl:gleich.length,reihe:gleich.slice(-letzte),bestes,letztes:gleich.at(-1)??null,neu:!!bestes&&r.score>bestes.score,
  ...(s.mode==='jdc-challenge'?{teile:r.teile,shanghais:r.shanghais,doppel:Object.entries(r.targets).filter(([k])=>k.startsWith('D')).reduce((n,[,t])=>n+t.hits,0)}:{}),
  ...(s.mode==='catch-40'?{je:[3,2,1,0].map(p=>h.filter(x=>x.punkte===p).length),offen:h.filter(x=>!x.success).map(x=>x.target)}:{})};
}

// Auswertung eines Spiels für eine Person: getroffene Felder, Trefferkarte und Vergleich mit früheren Spielen gleicher Art.
// Reine Rechnung. Ohne erfasstes Ziel gibt es keine Trefferquote, nur was wirklich getroffen wurde.
import {zerlege,kennzahlenAus} from './analyse.mjs';
import {kartenKennzahlen} from './trefferkarte.mjs';
import {felderZaehlen,AUSWERTUNG_REGELN} from './einheit-auswertung.mjs';
export const PARTIE_REGELN=Object.freeze({minAufnahmen:10,klar:AUSWERTUNG_REGELN.klar,frueherTage:AUSWERTUNG_REGELN.frueherTage,verlaufSpiele:AUSWERTUNG_REGELN.verlaufEinheiten});
const cache=new WeakMap();
// Aufnahmen einer Person mit Punkten. Überworfene zählen mit 0 Punkten, wie beim Average.
function seite(record,i){
 let m=cache.get(record);if(!m)cache.set(record,m=new Map());if(m.has(i))return m.get(i);
 const legs=zerlege(record),k=kennzahlenAus(legs,i,record.config.end),l=legs.flatMap(x=>x.aufnahmen.filter(v=>v.spieler===i)),x={k,punkte:l.map(v=>v.punkte),hits:l.flatMap(v=>v.darts.map(d=>d.feld))};m.set(i,x);return x;
}
/** Vergleichbar sind nur X01-Spiele mit gleicher Punktzahl und gleichen Regeln für den ersten und den letzten Dart. */
export const spielArt=c=>[c.mode,c.start??'straight',c.end??'double'].join('|');
const summe=l=>l.reduce((a,b)=>a+b,0);
function klarerUnterschied(a,b,R){
 const w=l=>{const m=summe(l)/l.length;return {n:l.length,m,v:l.length>1?summe(l.map(x=>(x-m)**2))/(l.length-1):0};},x=w(a),y=w(b),se=Math.sqrt(x.v/x.n+y.v/y.n);
 return se>0&&Math.abs(x.m-y.m)/se>=R.klar;
}
/** p: {id,date,playerIds,record}. i: Nummer der Person. wuerfe: ihre Einträge aus wurfliste(). frueher: gespeicherte Spiele in beliebiger Reihenfolge. */
export function partieAuswertung(p,i,wuerfe=[],frueher=[],{R=PARTIE_REGELN}={}){
 const {k,punkte,hits}=seite(p.record,i),wer=p.playerIds[i],ende=Date.parse(p.date),art=spielArt(p.record.config);
 const gleich=frueher.filter(x=>x.id!==p.id&&Date.parse(x.date)<ende&&spielArt(x.record.config)===art).map(x=>({x,j:x.playerIds.indexOf(wer)})).filter(({x,j})=>j>=0&&x.record.players[j].bot==null).map(({x,j})=>({id:x.id,t:x.date,...seite(x.record,j)})).filter(x=>x.k.darts).sort((a,b)=>Date.parse(a.t)-Date.parse(b.t));
 const nah=gleich.filter(x=>Date.parse(x.t)>=ende-R.frueherTage*864e5),darts=summe(nah.map(x=>x.k.darts)),alt=nah.flatMap(x=>x.punkte),zusammen=f=>({chancen:summe(nah.map(x=>f(x.k).chancen)),erfolge:summe(nah.map(x=>f(x.k).erfolge))});
 const genug=punkte.length>=R.minAufnahmen&&alt.length>=R.minAufnahmen,schnitt=darts?3*summe(alt)/darts:null,differenz=schnitt==null||k.average==null?null:k.average-schnitt;
 return {n:hits.length,ziel:null,versuche:0,treffer:0,felder:felderZaehlen(hits),karte:kartenKennzahlen(wuerfe),average:k.average,checkout:k.checkout,
  vergleich:differenz==null?null:{spiele:nah.length,darts,schnitt,differenz,status:!genug?'offen':!klarerUnterschied(punkte,alt,R)?'gleich':differenz>0?'besser':'schlechter',checkout:zusammen(x=>x.checkout),letztes:gleich.at(-1).k.average,bestes:Math.max(...gleich.map(x=>x.k.average))},
  reihe:gleich.slice(-R.verlaufSpiele).map(x=>({id:x.id,t:x.t,n:x.k.darts,wert:x.k.average}))};
}

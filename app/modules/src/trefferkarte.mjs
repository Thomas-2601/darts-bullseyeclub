// Trefferkarte: Filter, räumliche Kennzahlen, Dichte und Bildausschnitt. Grundlage sind Einträge aus wurfliste() in analyse.mjs.
// Positionen in Millimetern, Mitte = Bull, y nach oben. Ohne gemessene Stelle entsteht nie ein räumlicher Wert.
import {targetCenterMm} from './miss-analysis.mjs';
import {abstandZumFeld} from './lab-field-distance.mjs';
import {setupAm,wilson} from './training-evidence.mjs';
export const KARTE_REGELN=Object.freeze({nahMm:10,ausreisserFaktor:3,ausreisserMinMm:30,minPositionen:30,minVersuche:30,zelleMm:10,maxPunkte:1500,rahmenMm:205,rahmenMaxMm:260});
export const KARTE_FILTER=Object.freeze({umfang:'alle',ziel:null,dart:0,feld:null,art:'alle',setup:null,kal:'alle',einheit:null});
export const UMFANG=Object.freeze([['alle','Alle Darts'],['aufnahme','Letzte Aufnahme'],['einheit','Letzte Einheit'],['10','Letzte 10 Darts'],['30','Letzte 30 Darts'],['50','Letzte 50 Darts'],['100','Letzte 100 Darts']]);
const median=a=>{const s=Float64Array.from(a).sort(),n=s.length;return n?n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2:null;};
const anteil=(k,n)=>n?100*k/n:null,istOrt=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const zeit=w=>w.um??w.t;
/** Nach Wurfzeit. Darts ohne eigene Zeit bleiben an ihrer Stelle in der Einheit. */
export function chronologisch(l){
 const e=new Map();l.forEach((w,i)=>{const k=w.partie;(e.get(k)??e.set(k,{t:w.t,i,l:[]}).get(k)).l.push(w);});
 return [...e.values()].sort((a,b)=>String(a.t).localeCompare(String(b.t))||a.i-b.i).flatMap(x=>x.l);
}
export const feldName=w=>w.feld==='MISS'&&w.sektor?'M'+w.sektor:w.feld;
/** Alle Filter gelten gemeinsam. Der Umfang wirkt zuletzt: „Letzte 30 Darts“ sind die letzten 30, die zu den übrigen Filtern passen.
 *  Letzte Aufnahme und letzte Einheit werden vorher bestimmt, sie beschreiben eine Situation. */
export function filtereWuerfe(liste,filter={},{wechsel=[]}={}){
 const f={...KARTE_FILTER,...filter};let l=chronologisch(liste);
 if(f.einheit)l=l.filter(w=>w.partie===f.einheit);
 if(f.umfang==='einheit'||f.umfang==='aufnahme'){const z=l.at(-1);l=z?l.filter(w=>w.partie===z.partie&&(f.umfang==='einheit'||w.leg===z.leg&&w.aufnahme===z.aufnahme)):[];}
 const kal=f.kal==='gleich'?[...l].reverse().find(w=>w.kal)?.kal??null:null;
 l=l.filter(w=>(!f.ziel||w.ziel===f.ziel)&&(!f.dart||w.dart===+f.dart)&&(!f.feld||w.feld===f.feld||feldName(w)===f.feld)&&
  (f.art==='alle'||f.art==='aussen'&&w.feld==='MISS'||f.art==='treffer'&&w.treffer===true||f.art==='fehl'&&w.treffer===false)&&
  (!f.setup||setupAm(wechsel,zeit(w))===f.setup)&&(f.kal!=='gleich'||kal!=null&&w.kal===kal));
 const n=+f.umfang;return Number.isInteger(n)&&n>0?l.slice(-n):l;
}
/** Lage eines Darts zum eigenen Ziel. Singlefelder haben zwei Bereiche und deshalb keinen Mittelpunkt, nur einen Abstand zum Feld. */
export function lageZumZiel(w,ziel=w.ziel){
 if(!ziel||!istOrt(w.pos))return null;
 const m=/^S\d/.test(ziel)?null:targetCenterMm(ziel),treffer=w.feld===ziel;
 return {treffer,kante:treffer?null:abstandZumFeld(w.pos,ziel),...(m?{dx:w.pos.x-m.x,dy:w.pos.y-m.y,mitte:Math.hypot(w.pos.x-m.x,w.pos.y-m.y)}:{})};
}
export const KANTEN=Object.freeze([['bis 2 mm',2],['bis 5 mm',5],['bis 10 mm',10],['bis 20 mm',20],['über 20 mm',Infinity]]);
function gruppe(p,R){
 if(!p.length)return null;
 const x=median(p.map(q=>q.x)),y=median(p.map(q=>q.y)),d=p.map(q=>Math.hypot(q.x-x,q.y-y)),radius=median(d),grenze=Math.max(R.ausreisserMinMm,R.ausreisserFaktor*radius),n=p.length>=5?d.filter(v=>v>grenze).length:0;
 return {n:p.length,x,y,radius,ausreisser:{n,anteil:anteil(n,p.length),grenze}};
}
/** Räumliche und zählende Kennzahlen einer Auswahl.
 *  gruppe: um die gemeinsame Mitte der Stellen auf der Scheibe (nur sinnvoll bei einem Ziel). versatz: dieselbe Rechnung relativ zum jeweiligen Zielmittelpunkt. */
export function kartenKennzahlen(l,{regeln={}}={}){
 const R={...KARTE_REGELN,...regeln},ver=l.filter(w=>w.ziel!=null),treffer=ver.filter(w=>w.treffer).length,orte=l.filter(w=>istOrt(w.pos)),lagen=ver.map(w=>lageZumZiel(w)).filter(Boolean),mitMitte=lagen.filter(x=>x.mitte!=null),kanten=lagen.filter(x=>x.kante!=null).map(x=>x.kante);
 const aussen=l.filter(w=>w.feld==='MISS'),sektoren=new Map();for(const w of aussen)if(w.sektor)sektoren.set(w.sektor,(sektoren.get(w.sektor)??0)+1);
 const mitSektor=[...sektoren.values()].reduce((a,b)=>a+b,0),versatz=gruppe(mitMitte.map(x=>({x:x.dx,y:x.dy})),R),ziele=new Set(ver.map(w=>w.ziel));
 return {n:l.length,versuche:ver.length,ohneZiel:l.length-ver.length,treffer,quote:anteil(treffer,ver.length),intervall:wilson(treffer,ver.length),positionen:orte.length,ohnePosition:l.length-orte.length,ziele:ziele.size,
  gruppe:gruppe(orte.map(w=>w.pos),R),versatz:versatz&&{...versatz,abstand:Math.hypot(versatz.x,versatz.y)},abstandZiel:median(mitMitte.map(x=>x.mitte)),
  kante:{n:kanten.length,median:median(kanten),nah:kanten.filter(x=>x<=R.nahMm).length,nahAnteil:anteil(kanten.filter(x=>x<=R.nahMm).length,kanten.length),ohnePosition:ver.length-treffer-kanten.length,klassen:KANTEN.map(([name,bis],i)=>({name,n:kanten.filter(x=>x<=bis&&x>(i?KANTEN[i-1][1]:-1)).length}))},
  aussen:{n:aussen.length,anteil:anteil(aussen.length,l.length),mitSektor,ohneSektor:aussen.length-mitSektor,sektoren:[...sektoren].map(([sektor,n])=>({sektor,n,anteil:anteil(n,mitSektor)})).sort((a,b)=>b.n-a.n||a.sektor-b.sektor)},
  genug:orte.length>=R.minPositionen,genugVersuche:ver.length>=R.minVersuche,regeln:R};
}
export const jeDart=(l,o)=>[1,2,3].map(d=>({dart:d,...kartenKennzahlen(l.filter(w=>w.dart===d),o)}));
/** Je Einheit ein Punkt, älteste zuerst. */
export function kartenVerlauf(l,o){const m=new Map();for(const w of chronologisch(l))(m.get(w.partie)??m.set(w.partie,[]).get(w.partie)).push(w);return [...m].map(([id,x])=>({id,t:x[0].t,quelle:x[0].quelle,modus:x[0].modus,...kartenKennzahlen(x,o)}));}
/** Dichte in Feldern von 10 mm, leicht geglättet. Alle Stellen gehen ein, auch wenn die Punktansicht nur einen Teil zeichnet. */
export function dichte(l,{zelle=KARTE_REGELN.zelleMm}={}){
 const z=new Map(),k=(x,y)=>x+'|'+y;let n=0;for(const w of l)if(istOrt(w.pos)){n++;const x=Math.floor(w.pos.x/zelle),y=Math.floor(w.pos.y/zelle);z.set(k(x,y),(z.get(k(x,y))??0)+1);}
 const g=new Map(),kern=[[0,0,.4],[1,0,.1],[-1,0,.1],[0,1,.1],[0,-1,.1],[1,1,.05],[1,-1,.05],[-1,1,.05],[-1,-1,.05]];
 for(const [key,c] of z){const [x,y]=key.split('|').map(Number);for(const [dx,dy,w] of kern)g.set(k(x+dx,y+dy),(g.get(k(x+dx,y+dy))??0)+c*w);}
 const max=Math.max(0,...g.values());return {n,zelle,zellen:[...g].map(([key,w])=>{const [x,y]=key.split('|').map(Number);return {x:(x+.5)*zelle,y:(y+.5)*zelle,n:z.get(key)??0,wert:w/max};})};
}
/** Bildausschnitt als Quadrat. scheibe: ganze Scheibe, wächst für Außenwürfe bis 260 mm. alles: jeder Punkt. feld: Ausschnitt um das Ziel.
 *  fern: Punkte außerhalb des Ausschnitts, mit der Stelle am Rand, an der ein Hinweis steht. */
/** zoom: 'ziel' zeigt das Zielfeld und alle nahen Würfe so groß wie möglich, 'feld' einen festen Ausschnitt um das Ziel. */
export function ausschnitt(orte,{zoom='scheibe',ziel=null,rand=8}={}){
 const R=KARTE_REGELN,weit=Math.max(0,...orte.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))));let cx=0,cy=0,halb;
 const m=zoom==='feld'||zoom==='ziel'?targetCenterMm(ziel):null;
 if(m){cx=m.x;cy=m.y;halb=/^S\d/.test(ziel)?75:/B$/.test(ziel)?45:50;if(zoom==='ziel')halb=Math.max(halb,...orte.filter(p=>Math.max(Math.abs(p.x),Math.abs(p.y))<=R.rahmenMaxMm).map(p=>Math.max(Math.abs(p.x-cx),Math.abs(p.y-cy))+rand));if(halb>=R.rahmenMm*.9)return ausschnitt(orte,{rand});}
 else{const nah=orte.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))+rand).filter(v=>v<=R.rahmenMaxMm);halb=zoom==='alles'?Math.max(R.rahmenMm,weit+rand):Math.max(R.rahmenMm,...nah);}
 const fern=[];orte.forEach((p,i)=>{const dx=p.x-cx,dy=p.y-cy,g=Math.max(Math.abs(dx),Math.abs(dy));if(g>halb){const f=(halb-6)/g;fern.push({i,x:cx+dx*f,y:cy+dy*f});}});
 return {cx,cy,halb,fern};
}

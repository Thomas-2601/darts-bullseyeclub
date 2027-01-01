// 501 in Phasen: Wo gehen Darts verloren? Gezählt wird, was wirklich geworfen wurde. Eine nicht erreichte Phase bekommt keinen Wert.
import {canFinish} from './darts.mjs';
import {calendarDay,shiftDay} from './player-history.mjs';
import {EVIDENZ_REGELN,trend} from './training-evidence.mjs';
import {scoringKennzahlen,dartPunkte} from './scoring.mjs';
export const PHASEN_REGELN=Object.freeze({minLegs:12,minFinishes:6,sicher:.8,vorbereitungZiel:3,minFehlchancen:15,fehlAnteil:.4,ziehungen:500});
export const PHASEN=Object.freeze([['scoring','Scoring bis zum Finishbereich'],['vorbereitung','Vorbereitung bis zur ersten Doppelchance'],['doppel','Doppel bis zum Finish']]);
const mittel=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:null;
/** Ein Leg aus Sicht der spielenden Person. l: Leg aus wurfliste(). */
export function legPhasen(l){
 const v=l.aufnahmen.filter(a=>a.spieler===l.ich),regel=l.regel,o={partie:l.partie,date:l.date,gewonnen:l.sieger===l.ich,beendetDurch:l.sieger==null?'abbruch':l.sieger===l.ich?'ich':'gegner',darts:0,finishbereich:null,chance:null,versuch:null,einstieg:null,chancen:0,fehlchancen:{},ungenutzteAufnahmen:0,busts:0,reste:[],scoring:[]};
 for(const a of v){
  let hatte=false;if(!canFinish(a.vorher,3,regel))o.scoring.push({partie:l.partie,punkte:a.punkte,darts:a.darts.length});else o.reste.push(a.vorher);
  a.darts.forEach((d,i)=>{
   if(o.finishbereich==null&&canFinish(d.rest,3,regel)){o.finishbereich=o.darts;o.einstieg=d.rest;}
   if(canFinish(d.rest,1,regel)){o.chance??=o.darts;hatte=true;o.chancen++;const f=d.rest===50?'DB':'D'+d.rest/2;if(!(a.checkout&&i===a.darts.length-1))o.fehlchancen[f]=(o.fehlchancen[f]??0)+1;}
   if(d.ziel&&/^D/.test(d.ziel)&&dartPunkte(d.ziel)===d.rest)o.versuch??=o.darts;
   o.darts++;
  });
  if(a.bust)o.busts++;if(hatte&&!a.checkout)o.ungenutzteAufnahmen++;
 }
 o.phasen={scoring:o.finishbereich,vorbereitung:o.chance==null?null:o.chance-o.finishbereich,doppel:o.gewonnen&&o.chance!=null?o.darts-o.chance:null};
 return o;
}
/** Nur 501 mit Double-Out: Andere Startwerte und Endregeln sind nicht vergleichbar. */
export const phasenLegs=legs=>legs.filter(l=>l.mode===501&&l.regel==='double'&&l.aufnahmen.some(a=>a.spieler===l.ich)).map(legPhasen);
const werte=(l,f)=>{const x=l.map(f).filter(v=>v!=null),s=[...x].sort((a,b)=>a-b);return {n:x.length,mittel:mittel(x),median:x.length?s[Math.floor((x.length-1)/2)]:null};};
// Darts ab der ersten Chance je Finish. Verlorene Legs zählen mit ihren Darts mit, sonst sähe die Phase zu gut aus.
const jeFinish=l=>{const c=l.filter(x=>x.chance!=null),f=c.filter(x=>x.gewonnen).length;return f?c.reduce((n,x)=>n+x.darts-x.chance,0)/f:null;};
export function phasenKennzahlen(l){
 const reste=new Map(),fehl={};for(const x of l){for(const r of x.reste)reste.set(r,(reste.get(r)??0)+1);for(const [f,n] of Object.entries(x.fehlchancen))fehl[f]=(fehl[f]??0)+n;}
 const g=l.filter(x=>x.gewonnen);
 return {legs:l.length,gewonnen:g.length,verloren:l.filter(x=>x.beendetDurch==='gegner').length,partien:new Set(l.map(x=>x.partie)).size,
  bisFinishbereich:werte(l,x=>x.finishbereich),bisChance:werte(l,x=>x.chance),bisVersuch:werte(l,x=>x.versuch),abChance:werte(l,x=>x.phasen.doppel),vorbereitung:werte(l,x=>x.phasen.vorbereitung),jeGewonnenesLeg:werte(g,x=>x.darts),jeFinish:jeFinish(l),
  ohneFinishbereich:l.filter(x=>x.finishbereich==null).length,ohneChance:l.filter(x=>x.chance==null).length,chancen:l.reduce((n,x)=>n+x.chancen,0),finishes:g.length,ungenutzteAufnahmen:l.reduce((n,x)=>n+x.ungenutzteAufnahmen,0),busts:l.reduce((n,x)=>n+x.busts,0),
  reste:[...reste].map(([rest,n])=>({rest,n})).sort((a,b)=>b.n-a.n||a.rest-b.rest).slice(0,8),fehlchancen:Object.entries(fehl).map(([feld,n])=>({feld,n})).sort((a,b)=>b.n-a.n),scoring:scoringKennzahlen(l.flatMap(x=>x.scoring)),einstieg:mittel(l.filter(x=>x.einstieg!=null).map(x=>x.einstieg))};
}
/** Abstand jeder Phase zum persönlichen Zielwert in Darts je Leg. ziele: {average, checkout} (Checkout = Quote je Dart in %). */
function verlust(l,ziele){
 const s=mittel(l.filter(x=>x.finishbereich!=null).map(x=>x.finishbereich)),e=mittel(l.filter(x=>x.einstieg!=null).map(x=>x.einstieg)),v=mittel(l.filter(x=>x.phasen.vorbereitung!=null).map(x=>x.phasen.vorbereitung)),d=jeFinish(l),R=PHASEN_REGELN;
 const soll={scoring:e==null?null:3*(501-e)/ziele.average,vorbereitung:R.vorbereitungZiel,doppel:100/ziele.checkout},ist={scoring:s,vorbereitung:v,doppel:d};
 return PHASEN.map(([id,name])=>({id,name,ist:ist[id],soll:soll[id],verloren:ist[id]==null||soll[id]==null?null:ist[id]-soll[id]}));
}
function zufall(s){return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
/** Persönliche Empfehlung. Ohne genug Legs oder ohne klaren Abstand lautet sie „weiter messen“. */
export function phasenEmpfehlung(l,{ziele={average:50,checkout:25}}={}){
 const R=PHASEN_REGELN,k=phasenKennzahlen(l),phasen=verlust(l,ziele),basis={phasen,ziele,legs:l.length,regeln:R};
 if(l.length<R.minLegs||k.finishes<R.minFinishes)return {...basis,art:'messung',titel:'Zusätzliche Messung erforderlich',text:'Dafür braucht es mindestens '+R.minLegs+' Legs 501 mit Double-Out und '+R.minFinishes+' eigene Finishes. Bisher sind es '+l.length+' und '+k.finishes+'.'};
 const oben=[...phasen].filter(p=>p.verloren!=null).sort((a,b)=>b.verloren-a.verloren)[0],z=n=>(Math.round(n*10)/10).toLocaleString('de-DE');
 if(!oben||oben.verloren<=.5)return {...basis,art:'ziel',titel:'Zielwerte erreicht',text:'In keiner Phase verlierst du mehr als einen halben Dart gegenüber deinen Zielwerten. Setz dir ein höheres Ziel.'};
 const rnd=zufall(EVIDENZ_REGELN.startwert);let gleich=0;for(let i=0;i<R.ziehungen;i++){const x=verlust(Array.from({length:l.length},()=>l[Math.floor(rnd()*l.length)]),ziele).filter(p=>p.verloren!=null).sort((a,b)=>b.verloren-a.verloren)[0];if(x?.id===oben.id)gleich++;}
 const sicher=gleich/R.ziehungen;if(sicher<R.sicher)return {...basis,sicher,art:'messung',titel:'Zusätzliche Messung erforderlich',text:'Am meisten Darts gehen gerade bei „'+oben.name+'“ verloren, aber der Abstand zu den anderen Phasen ist noch nicht sicher. Weitere Legs klären das.'};
 const kopf=oben.name+': '+z(oben.ist)+' Darts je Leg, dein Zielwert entspricht '+z(oben.soll)+'. ',basis2={...basis,sicher,phase:oben.id};
 if(oben.id==='vorbereitung')return {...basis2,art:'vorbereitung',kategorie:'checkout',titel:'Schwerpunkt Finishvorbereitung',text:kopf+'Hier hilft es, früher ein passendes Doppel zu stellen.'};
 if(oben.id==='doppel'){const f=k.fehlchancen[0],summe=k.fehlchancen.reduce((n,x)=>n+x.n,0);return f&&f.n>=R.minFehlchancen&&f.n/summe>=R.fehlAnteil?{...basis2,art:'feld',feld:f.feld,kategorie:'doppel',titel:'Schwerpunkt '+(f.feld==='DB'?'Bull':f.feld),text:kopf+f.n+' von '+summe+' nicht genutzten Chancen lagen auf '+(f.feld==='DB'?'Bull':f.feld)+'. Ob du immer dorthin gezielt hast, ist nicht bekannt.'}:{...basis2,art:'doppel',kategorie:'doppel',titel:'Schwerpunkt Doppel',text:kopf+'Das ist im Moment dein größter Abstand.'};}
 // Reicht es, die schwachen Aufnahmen auf dein normales Niveau zu heben?
 const p=l.flatMap(x=>x.scoring).filter(a=>a.darts===3).map(a=>a.punkte),m=k.scoring.median,ohne=mittel(p.map(x=>x<30?m:x)),gewinn=ohne-mittel(p),noetig=ziele.average-mittel(p);
 return p.length>=30&&noetig>0&&gewinn>=noetig/2?{...basis2,art:'konstanz',kategorie:'scoring',titel:'Schwerpunkt Konstanz',text:kopf+Math.round(k.scoring.schwach.anteil)+' % deiner Scoring-Aufnahmen bleiben unter 30 Punkten. Schon ohne diese Ausreißer nach unten wärst du deinem Ziel deutlich näher.'}:{...basis2,art:'scoring',kategorie:'scoring',titel:'Schwerpunkt Scoring',text:kopf+'Mehr Punkte je Aufnahme bringen dich am schnellsten in den Finishbereich.'};
}
/** Schätzung: gleiche Punkte bis zum Finishbereich bei höherem Scoring-Average. Kein Versprechen. */
export function szenario(l,plus=5){
 const k=phasenKennzahlen(l),a=k.scoring.average,d=k.bisFinishbereich.mittel;if(l.length<PHASEN_REGELN.minLegs||!a||!d)return null;
 return {plus,average:a,neu:a+plus,darts:d,geschaetzt:d*a/(a+plus),gespart:d-d*a/(a+plus)};
}
/** Aktueller Zeitraum gegen den gleich langen davor. Einheit der Zufallsprüfung ist die Partie. */
export function phasenTrend(l,{asOf,tage=30,timeZone='Europe/Berlin'}){
 const heute=calendarDay(asOf,timeZone),ab=shiftDay(heute,1-tage),vor=shiftDay(ab,-tage),tag=x=>calendarDay(x.date,timeZone),jetzt=l.filter(x=>tag(x)>=ab&&tag(x)<=heute),davor=l.filter(x=>tag(x)>=vor&&tag(x)<ab);
 const gruppen=(x,f)=>{const m=new Map();for(const y of x){const v=f(y);if(v==null)continue;const e=m.get(y.partie)??{nenner:0,zaehler:0};e.nenner++;e.zaehler+=v;m.set(y.partie,e);}return [...m.values()];},wert=e=>{const n=e.reduce((s,x)=>s+x.nenner,0);return n?e.reduce((s,x)=>s+x.zaehler,0)/n:null;};
 const t=(name,f,schwelle=1)=>({name,jetzt:wert(gruppen(jetzt,f)),vorher:wert(gruppen(davor,f)),...trend(gruppen(jetzt,f),gruppen(davor,f),wert,{schwelle,besser:-1},EVIDENZ_REGELN)});
 return {ab,jetzt:jetzt.length,vorher:davor.length,zeilen:[t('Darts bis zum Finishbereich',x=>x.finishbereich),t('Darts bis zur ersten Doppelchance',x=>x.chance),t('Darts ab der ersten Chance bis zum Finish',x=>x.phasen.doppel),t('Darts je gewonnenem Leg',x=>x.gewonnen?x.darts:null),t('Überworfene Aufnahmen je Leg',x=>x.busts,.3)]};
}

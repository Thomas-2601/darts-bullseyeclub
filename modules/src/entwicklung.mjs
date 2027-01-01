// Langfristige Entwicklung: feste Fragen, gleich lange Zeiträume, ganze Einheiten als Grundlage. Nur Beobachtung, nie Ursache.
import {calendarDay,shiftDay} from './player-history.mjs';
import {EVIDENZ_REGELN,trend} from './training-evidence.mjs';
import {aufnahmenAus,scoringPhase,freieAufnahme} from './scoring.mjs';
import {lageZumZiel} from './trefferkarte.mjs';
import {phasenLegs} from './spielphasen.mjs';
const median=l=>{const s=Float64Array.from(l).sort(),n=s.length;return n?n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2:null;};
const summe=(l,f)=>l.reduce((n,x)=>n+f(x),0),quote=l=>{const n=summe(l,x=>x.nenner);return n?summe(l,x=>x.zaehler)/n:null;},alle=l=>l.flatMap(x=>x.werte);
/** Gruppiert Messwerte nach Einheit. f liefert {zaehler,nenner} oder {wert} je Eintrag, null lässt ihn aus. */
function einheiten(l,f){const m=new Map();for(const x of l){const v=f(x);if(!v)continue;const e=m.get(x.partie)??{id:x.partie,t:x.t??x.date,zaehler:0,nenner:0,werte:[]};if('wert' in v)e.werte.push(v.wert);else{e.zaehler+=v.zaehler;e.nenner+=v.nenner;}m.set(x.partie,e);}return [...m.values()];}
const KURZ={'scoring':'Scoring','konstanz':'Konstanz der Aufnahmen','zahl':'Treffer auf der gewünschten Zahl','streuung':'Streuung','abweichung':'Abstand zum Zielmittelpunkt','triple':'Triplequote','knapp':'Abstand der Fehlwürfe zum Doppel','doppel':'Doppelquote','finishbereich':'Darts bis zum Finishbereich','checkout':'Darts zum Auschecken'};
export const TREND_WORT=Object.freeze({verbessert:'Ja, belegt',verschlechtert:'Nein, belegt schlechter',unklar:'Keine klare Änderung',beschreibend:'Noch zu wenige Einheiten',offen:'Noch keine Daten'});
/** d: {wuerfe, legs} aus wurfliste() über den ganzen Bestand. tage: Länge des Zeitraums, verglichen mit dem gleich langen davor. */
export function entwicklungsFragen(d,{asOf,tage=30,timeZone='Europe/Berlin'}={}){
 const R=EVIDENZ_REGELN,heute=calendarDay(asOf,timeZone),ab=shiftDay(heute,1-tage),vor=shiftDay(ab,-tage),teil=l=>[l.filter(x=>{const t=calendarDay(x.t??x.date,timeZone);return t>=ab&&t<=heute;}),l.filter(x=>{const t=calendarDay(x.t??x.date,timeZone);return t>=vor&&t<ab;})];
 const auf=aufnahmenAus(d.wuerfe),ph=phasenLegs(d.legs),zahlVon=w=>w.feld!=='MISS'&&/^[SDT]\d/.test(w.feld)?+w.feld.slice(1):null;
 const zeile=(id,frage,l,f,wert,o)=>{const [a,b]=teil(l),j=einheiten(a,f),v=einheiten(b,f),t=trend(j,v,wert,{schwelle:o.schwelle,relativ:o.relativ??false,besser:o.besser??1},R);return {id,frage,kurz:KURZ[id]??frage,einheit:o.einheit,jetzt:wert(j),vorher:wert(v),einheiten:j.length,einheitenVorher:v.length,n:summe(j,x=>x.nenner||x.werte.length),nVorher:summe(v,x=>x.nenner||x.werte.length),status:t.status,intervall:t.intervall??null,besser:o.besser??1,fehlen:t.fehlendeEinheiten??null,ids:j.map(x=>x.id)};};
 const p100=l=>{const q=quote(l);return q==null?null:100*q;},med=l=>median(alle(l)),sd=l=>{const w=alle(l);if(w.length<6)return null;const m=summe(w,x=>x)/w.length;return Math.sqrt(summe(w,x=>(x-m)**2)/(w.length-1));};
 const match=auf.filter(scoringPhase),frei=auf.filter(freieAufnahme),mGenug=teil(match).every(x=>new Set(x.map(a=>a.partie)).size>=R.minEinheitenTrend),sc=mGenug||match.length>=frei.length?match:frei,woher=sc===match?'im Match':'in freien Übungen';
 const ziel=d.wuerfe.filter(w=>w.zahl),triple=d.wuerfe.filter(w=>/^T\d/.test(w.ziel??'')),dop=d.wuerfe.filter(w=>/^D/.test(w.ziel??'')),mitLage=w=>w.pos&&w.ziel?lageZumZiel(w):null;
 // Streuung um die Gruppenmitte: für das Ziel mit den meisten Positionen in beiden Zeiträumen
 const zaehl=new Map();for(const l of teil(d.wuerfe)){const m=new Map();for(const w of l)if(w.pos&&w.ziel&&/^[DT]/.test(w.ziel))m.set(w.ziel,(m.get(w.ziel)??0)+1);for(const [z,n] of m)(zaehl.get(z)??zaehl.set(z,[]).get(z)).push(n);}
 const haupt=[...zaehl].filter(([,n])=>n.length===2).sort((a,b)=>Math.min(...b[1])-Math.min(...a[1]))[0]?.[0]??null,radius=l=>{const w=alle(l);if(w.length<5)return null;const x=median(w.map(p=>p.x)),y=median(w.map(p=>p.y));return median(w.map(p=>Math.hypot(p.x-x,p.y-y)));};
 const z=[
  zeile('scoring','Verbessert sich dein Scoring? ('+woher+')',sc,a=>({zaehler:3*a.punkte,nenner:a.darts}),quote,{schwelle:3,einheit:'Punkte'}),
  zeile('konstanz','Werden deine Aufnahmen konstanter? ('+woher+')',sc,a=>a.darts===3?{wert:a.punkte}:null,sd,{schwelle:.1,relativ:true,besser:-1,einheit:'Punkte Schwankung'}),
  zeile('zahl','Triffst du häufiger die gewünschte Zahl?',ziel,w=>({zaehler:Number(zahlVon(w)===w.zahl),nenner:1}),p100,{schwelle:R.schwelleQuote,einheit:'%'}),
  zeile('streuung','Wird deine Streuung geringer?'+(haupt?' ('+haupt+')':''),haupt?d.wuerfe.filter(w=>w.ziel===haupt&&w.pos):[],w=>({wert:w.pos}),radius,{schwelle:R.schwelleRadius,relativ:true,besser:-1,einheit:'mm'}),
  zeile('abweichung','Landen deine Darts näher am Zielmittelpunkt?',d.wuerfe,w=>{const l=mitLage(w);return l?.mitte!=null?{wert:l.mitte}:null;},med,{schwelle:R.schwelleRadius,relativ:true,besser:-1,einheit:'mm'}),
  zeile('triple','Triffst du häufiger das Triple, auf das du zielst?',triple,w=>({zaehler:Number(w.treffer),nenner:1}),p100,{schwelle:3,einheit:'%'}),
  zeile('knapp','Verfehlst du Doppel knapper?',dop.filter(w=>!w.treffer),w=>{const l=mitLage(w);return l?.kante!=null?{wert:l.kante}:null;},med,{schwelle:R.schwelleRadius,relativ:true,besser:-1,einheit:'mm'}),
  zeile('doppel','Verbessert sich deine Doppelquote?',dop,w=>({zaehler:Number(w.treffer),nenner:1}),p100,{schwelle:R.schwelleQuote,einheit:'%'}),
  zeile('finishbereich','Erreichst du den Finishbereich früher?',ph,l=>l.finishbereich!=null?{zaehler:l.finishbereich,nenner:1}:null,quote,{schwelle:1,besser:-1,einheit:'Darts'}),
  zeile('checkout','Brauchst du weniger Darts zum Auschecken?',ph,l=>l.phasen.doppel!=null?{zaehler:l.phasen.doppel,nenner:1}:null,quote,{schwelle:1,besser:-1,einheit:'Darts'})
 ];
 // Übertrag: dieselbe Größe im Training und im Match, jede mit eigener Prüfung
 const paar=(name,l,f,wert,o)=>{const t=zeile('t',name,l.filter(x=>x.quelle==='training'),f,wert,o),m=zeile('m',name,l.filter(x=>x.quelle==='match'),f,wert,o);return {name,einheit:o.einheit,training:t,match:m,text:t.status==='verbessert'&&m.status==='verbessert'?'Im Training und im Match verbessert.':t.status==='verbessert'&&m.status==='unklar'?'Im Training verbessert, im Match noch nicht sichtbar.':t.status==='verbessert'&&m.status==='verschlechtert'?'Im Training verbessert, im Match schlechter.':['offen','beschreibend'].includes(t.status)||['offen','beschreibend'].includes(m.status)?'Noch zu wenige Einheiten für einen Vergleich.':'Kein klarer Unterschied zwischen den Zeiträumen.'};};
 const uebertrag=[paar('Punkte je Aufnahme',auf.filter(a=>scoringPhase(a)||freieAufnahme(a)),a=>({zaehler:3*a.punkte,nenner:a.darts}),quote,{schwelle:3,einheit:'Punkte'}),paar('Doppelquote mit bekanntem Ziel',dop,w=>({zaehler:Number(w.treffer),nenner:1}),p100,{schwelle:R.schwelleQuote,einheit:'%'})];
 return {ab,vor,heute,tage,fragen:z,uebertrag};
}
/** Wie belastbar sind die Daten eines Zeitraums? */
export function datenqualitaet(l){const n=l.length,a=f=>l.filter(f).length,q=k=>n?Math.round(100*k/n):null,pos=a(w=>w.pos),ziel=a(w=>w.ziel||w.zahl),aus=l.filter(w=>w.feld==='MISS'),sek=aus.filter(w=>w.sektor).length;return {darts:n,einheiten:new Set(l.map(w=>w.partie)).size,position:{n:pos,anteil:q(pos)},ziel:{n:ziel,anteil:q(ziel)},aussen:{n:aus.length,sektor:sek},korrigiert:a(w=>w.korrigiert),stufe:!n?'keine':n<90?'wenig':pos/n>=.8?'gut':pos?'teilweise':'ohne Positionen'};}

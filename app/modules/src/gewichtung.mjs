// Persönliche Gewichtung des Trainings: Anteile für Scoring, Doppel und Checkout, ihre vorsichtige Anpassung und die Verteilung auf Trainingstage.
// Angepasst wird nur auf belegte Veränderungen, höchstens alle 14 Tage um 5 Prozentpunkte. Von Hand gesetzte Anteile bleiben, wenn die spielende Person das will.
import {calendarDay} from './player-history.mjs';
export const GEWICHT_REGELN=Object.freeze({schritt:5,pauseTage:14,min:10,max:75,abstandStart:20});
export const START_GEWICHTE=Object.freeze({scoring:60,doppel:25,checkout:15});
export const GEWICHT_NAMEN=Object.freeze({scoring:'Scoring',doppel:'Doppel',checkout:'Checkout und Vorbereitung'});
const K=['scoring','doppel','checkout'];
export function pruefeGewichte(g){const x=Object.fromEntries(K.map(k=>[k,Number(g?.[k])]));if(K.some(k=>!Number.isInteger(x[k])||x[k]<0||x[k]>100)||K.reduce((s,k)=>s+x[k],0)!==100)throw Error('Die drei Anteile müssen zusammen 100 ergeben.');return x;}
export const neueGewichtung=({at,start=START_GEWICHTE,grund='Deine persönliche Startvorgabe.'})=>{const g=pruefeGewichte(start);return {v:1,start:g,aktuell:g,fest:false,verlauf:[{at,gewichte:g,grund,art:'start'}]};};
export function setzeGewichte(alt,gewichte,{at,fest=false}={}){const g=pruefeGewichte(gewichte),b=alt??neueGewichtung({at,start:g});return {...b,start:g,aktuell:g,fest:!!fest,verlauf:[...b.verlauf,{at,gewichte:g,grund:fest?'Von dir festgelegt, ohne automatische Anpassung.':'Von dir festgelegt.',art:'hand'}].slice(-60)};}
/** Belegter Stand eines Bereichs aus allen Übungen mit Trendaussage. */
export function bereichStand(k,kategorie){
 const l=k.uebungen.filter(u=>u.kategorie===kategorie&&!u.wechselnd),mit=l.filter(u=>['verbessert','verschlechtert','unklar'].includes(u.trend.status)),hat=s=>mit.some(u=>u.trend.status===s),status=!mit.length?'offen':hat('verbessert')&&hat('verschlechtert')?'gemischt':hat('verbessert')?'verbessert':hat('verschlechtert')?'verschlechtert':'stagniert';
 return {kategorie,status,belege:mit.map(u=>({key:u.key,titel:u.titel,status:u.trend.status,vorher:u.vorher.wert,jetzt:u.aktuell.wert,einheit:u.einheit,n:u.aktuell.nenner,einheiten:u.aktuell.einheiten}))};
}
/** Neue Einheit oder neues Match: Rechtfertigen die Belege andere Anteile? phasen: phasenEmpfehlung() oder null. Gibt {gewichtung, geaendert, stand, text} zurück. */
export function passeGewichteAn(gew,k,{asOf,phasen=null,timeZone='Europe/Berlin'}){
 const R=GEWICHT_REGELN,stand=Object.fromEntries(K.map(x=>[x,bereichStand(k,x)])),s=x=>stand[x].status,nichts=text=>({gewichtung:gew,geaendert:false,stand,text});
 if(gew.fest)return nichts('Du hast die Anteile festgelegt. Sie bleiben, bis du sie änderst.');
 const letzte=gew.verlauf.at(-1),tage=Math.round((Date.parse(calendarDay(asOf,timeZone))-Date.parse(calendarDay(letzte.at,timeZone)))/864e5);
 const steht=x=>['stagniert','verschlechtert'].includes(s(x)),hindernis=['doppel','feld'].includes(phasen?.art)?'doppel':phasen?.art==='vorbereitung'?'checkout':['scoring','konstanz'].includes(phasen?.art)?'scoring':null;
 const W=s=>({verbessert:'verbessert',stagniert:'ohne klare Änderung',verschlechtert:'verschlechtert',gemischt:'gemischt',offen:'noch offen'})[s];
 let von=null,zu=null;
 if(s('scoring')==='verbessert'&&(steht('doppel')||hindernis==='doppel')&&s('doppel')!=='verbessert'){von='scoring';zu='doppel';}
 else if(s('doppel')==='verbessert'&&(steht('scoring')||hindernis==='scoring')&&s('scoring')!=='verbessert'){von='doppel';zu='scoring';}
 else if(hindernis==='checkout'&&s('checkout')!=='verbessert'){von=['scoring','doppel'].find(x=>s(x)==='verbessert')??null;zu=von?'checkout':null;}
 else if(s('checkout')==='verbessert'){zu=['doppel','scoring'].find(x=>steht(x)&&hindernis===x)??null;von=zu?'checkout':null;}
 if(!zu)return nichts('Die Belege rechtfertigen im Moment keine andere Verteilung.');
 if(letzte.art!=='start'&&tage<R.pauseTage)return nichts('Es gibt Hinweise auf eine Verschiebung zu '+GEWICHT_NAMEN[zu]+'. Angepasst wird höchstens alle '+R.pauseTage+' Tage, die letzte Änderung ist '+tage+(tage===1?' Tag':' Tage')+' her.');
 const g={...gew.aktuell,[von]:gew.aktuell[von]-R.schritt,[zu]:gew.aktuell[zu]+R.schritt};
 if(g[von]<R.min||g[zu]>R.max||Math.abs(g[von]-gew.start[von])>R.abstandStart||Math.abs(g[zu]-gew.start[zu])>R.abstandStart)return nichts('Die Grenze für automatische Anpassungen ist erreicht. Willst du weiter verschieben, lege die Anteile selbst fest.');
 const grund=GEWICHT_NAMEN[von]+' '+W(s(von))+', '+GEWICHT_NAMEN[zu]+' '+W(s(zu))+(hindernis===zu?' und im Match der größte Verlust an Darts':'')+': '+R.schritt+' Prozentpunkte mehr für '+GEWICHT_NAMEN[zu]+'.';
 return {gewichtung:{...gew,aktuell:g,verlauf:[...gew.verlauf,{at:asOf,gewichte:g,grund,art:'auto',belege:[...stand[von].belege,...stand[zu].belege],...(hindernis?{match:phasen.titel}:{})}].slice(-60)},geaendert:true,stand,text:grund};
}
/** Bereiche der Blöcke für den Trainingstag mit dieser Nummer. Der Bereich mit dem größten Rückstand auf seinen Anteil ist als Nächstes dran. */
export function verteileTag(gewichte,teile,index,kontrolle=null){
 const min=Object.fromEntries(K.map(x=>[x,0]));let summe=0,tag=null;
 for(let i=0;i<=index;i++){tag={};for(const [zweck,m] of teile){if(zweck==='einwerfen')continue;const x=zweck==='kontrolle'&&kontrolle?kontrolle:[...K].sort((a,b)=>(gewichte[b]*(summe+m)/100-min[b])-(gewichte[a]*(summe+m)/100-min[a])||gewichte[b]-gewichte[a])[0];tag[zweck]=x;min[x]+=m;summe+=m;}}
 return {tag,minuten:min,summe};
}
/** Tatsächlich geplante Minuten je Bereich, ohne Einwerfen. */
export function geplanteAnteile(sessions){const m=Object.fromEntries(K.map(x=>[x,0]));let s=0;for(const x of sessions)for(const b of x.blocks)if(b.kategorie&&b.zweck!=='einwerfen'){m[b.kategorie]+=b.estimatedMinutes;s+=b.estimatedMinutes;}return s?{minuten:s,...Object.fromEntries(K.map(x=>[x,Math.round(100*m[x]/s)]))}:null;}

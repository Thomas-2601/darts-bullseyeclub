// Scoring: Kennzahlen je Aufnahme, Trefferquoten bei bekanntem Ziel und der Vergleich der Scoringziele.
// Frei gespielte Aufnahmen (High Score) sagen nichts über das Ziel und zählen deshalb nie als Training auf T20.
import {canFinish} from './darts.mjs';
import {calendarDay,shiftDay} from './player-history.mjs';
import {bootstrap,setupAm,EVIDENZ_REGELN} from './training-evidence.mjs';
export const SCORING_REGELN=Object.freeze({
 stufen:[45,60,80,100,140],schwach:30,   // schwach: unter 30 Punkten
 besteAnteil:.1,besteMin:3,              // Durchschnitt der besten 10 %, mindestens drei Aufnahmen
 minAufnahmen:30,                        // darunter „noch wenig Daten“
 vergleichTage:56,minEinheiten:5,minDarts:90,minDartsEinheit:9,schwelle:3 // Punkte je Aufnahme
});
export const FREIE_UEBUNGEN=Object.freeze(['high-score','count-up','score-race','ton-hunt','180-hunt','scoring-consistency','scoring-ladder']);
export const SCORINGZIELE=Object.freeze(['T20','T19','T18','20','19']);
export const scoringZielText=z=>/^\d+$/.test(z)?z+'er-Sektor':z;
export const dartPunkte=f=>f==='MISS'?0:f==='DB'?50:f==='SB'?25:('SDT'.indexOf(f[0])+1)*+f.slice(1);
const mittel=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:null;
/** Aufnahmen aus der Wurfliste (ungefiltert übergeben, sonst fehlen Darts). */
export function aufnahmenAus(liste){
 const m=new Map();
 for(const w of liste){const k=w.partie+'|'+(w.leg??'')+'|'+w.aufnahme;let a=m.get(k);if(!a)m.set(k,a={partie:w.partie,quelle:w.quelle,modus:w.modus,t:w.t,vorher:w.rest,regel:w.regel,bust:false,feld:[],zielText:w.zielText??null,nr:w.nr,leg:w.leg});a.feld.push(w.feld);a.bust||=w.bust;if(w.quelle==='match')a.punkte=w.punkte;if((w.zielText??null)!==a.zielText)a.zielText=null;}
 for(const a of m.values()){a.darts=a.feld.length;a.punkte??=a.feld.reduce((s,f)=>s+dartPunkte(f),0);}
 return [...m.values()];
}
/** Aufnahme im Match ohne mögliches Drei-Dart-Finish. Nur dort geht es allein um Punkte. */
export const scoringPhase=a=>a.quelle==='match'&&a.vorher!=null&&!canFinish(a.vorher,3,a.regel);
export const freieAufnahme=a=>a.quelle==='training'&&FREIE_UEBUNGEN.includes(a.modus);
/** Kennzahlen einer Menge von Aufnahmen. Anteile nur aus vollständigen Aufnahmen mit drei Darts. */
export function scoringKennzahlen(aufnahmen){
 const R=SCORING_REGELN,darts=aufnahmen.reduce((n,a)=>n+a.darts,0),punkte=aufnahmen.reduce((n,a)=>n+a.punkte,0),voll=aufnahmen.filter(a=>a.darts===3),p=voll.map(a=>a.punkte),s=[...p].sort((a,b)=>b-a),m=mittel(p),n=p.length,anteil=k=>n?100*k/n:null;
 const einheiten=new Map();for(const a of voll)(einheiten.get(a.partie)??einheiten.set(a.partie,[]).get(a.partie)).push(a);
 const lang=[...einheiten.values()].filter(l=>l.length>=9),anfang=[],ende=[];for(const l of lang){const d=Math.floor(l.length/3);anfang.push(...l.slice(0,d).map(a=>a.punkte));ende.push(...l.slice(-d).map(a=>a.punkte));}
 const beste=s.slice(0,Math.max(R.besteMin,Math.ceil(n*R.besteAnteil)));
 return {darts,punkte,average:darts?3*punkte/darts:null,pro100:darts?100*punkte/darts:null,aufnahmen:n,einheiten:new Set(aufnahmen.map(a=>a.partie)).size,
  ab:R.stufen.map(g=>{const k=p.filter(x=>x>=g).length;return {ab:g,n:k,anteil:anteil(k)};}),n180:p.filter(x=>x===180).length,schwach:{n:p.filter(x=>x<R.schwach).length,anteil:anteil(p.filter(x=>x<R.schwach).length)},
  hoechste:s[0]??null,beste:n>=R.besteMin?mittel(beste):null,besteN:n>=R.besteMin?beste.length:0,median:n?s[Math.floor((n-1)/2)]:null,schwankung:n>1?Math.sqrt(p.reduce((a,x)=>a+(x-m)**2,0)/(n-1)):null,
  verlauf:lang.length?{einheiten:lang.length,anfang:mittel(anfang),ende:mittel(ende),aenderung:mittel(ende)-mittel(anfang)}:null,genug:n>=R.minAufnahmen};
}
/** First 9 und First 12 aus Legs einer Wurfliste. */
export function ersteDarts(legs){
 const o={f9:{p:0,d:0},f12:{p:0,d:0},legs:0};
 for(const l of legs){const v=l.aufnahmen.filter(a=>a.spieler===l.ich);if(!v.length)continue;o.legs++;for(const [k,n] of [['f9',3],['f12',4]])for(const a of v.slice(0,n)){o[k].p+=a.punkte;o[k].d+=a.darts.length;}}
 return {legs:o.legs,first9:o.f9.d?3*o.f9.p/o.f9.d:null,first12:o.f12.d?3*o.f12.p/o.f12.d:null};
}
const NACHBARN={20:[5,1],19:[3,7],18:[1,4]};
/** Quoten auf eine Zahl. Nur Darts, deren Ziel vor dem Wurf feststand (Triple, Single oder ganzer Sektor dieser Zahl). */
export function zahlQuoten(liste,zahl){
 const l=liste.filter(w=>w.zahl===zahl),n=l.length,z=f=>{const k=l.filter(w=>f(w.feld)).length;return {n:k,anteil:n?100*k/n:null};},[a,b]=NACHBARN[zahl]??[];
 return {zahl,n,triple:z(f=>f==='T'+zahl),sektor:z(f=>f!=='MISS'&&/^[SDT]/.test(f)&&f!=='SB'&&+f.slice(1)===zahl),nachbarSingles:a?z(f=>f==='S'+a||f==='S'+b):null,nachbarn:a?[a,b]:[],aussen:z(f=>f==='MISS'),punkte:n?3*l.reduce((s,w)=>s+dartPunkte(w.feld),0)/n:null,einheiten:new Set(l.map(w=>w.partie)).size};
}
/** Mit welchem Ziel entstehen die meisten Punkte? Verglichen werden ganze Übungseinheiten mit festem Ziel und gleichem Dart-Setup.
 *  Eine Empfehlung gibt es nur, wenn die Zufallsprüfung über alle Vergleiche hinweg hält. */
export function scoringVergleich(liste,{asOf,setups=[],bevorzugt=null,timeZone='Europe/Berlin'}={}){
 const R=SCORING_REGELN,ab=shiftDay(calendarDay(asOf,timeZone),1-R.vergleichTage),l=liste.filter(w=>w.quelle==='training'&&SCORINGZIELE.includes(w.zielText)&&calendarDay(w.t,timeZone)>=ab),setup=l.length?setupAm(setups,l.at(-1).t):null;
 const ziele=SCORINGZIELE.map(z=>{
  const m=new Map();let anders=0;for(const w of l)if(w.zielText===z){if(setupAm(setups,w.t)!==setup){anders++;continue;}const e=m.get(w.partie)??{id:w.partie,t:w.t,nenner:0,zaehler:0};e.nenner++;e.zaehler+=3*dartPunkte(w.feld);m.set(w.partie,e);}
  const e=[...m.values()].filter(e=>e.nenner>=R.minDartsEinheit),darts=e.reduce((n,x)=>n+x.nenner,0),p=e.reduce((n,x)=>n+x.zaehler,0);
  return {ziel:z,name:scoringZielText(z),darts,einheiten:e.length,durchschnitt:darts?p/darts:null,genug:e.length>=R.minEinheiten&&darts>=R.minDarts,fehlt:{einheiten:Math.max(0,R.minEinheiten-e.length),darts:Math.max(0,R.minDarts-darts)},anderesSetup:anders,_e:e};
 });
 const start=ziele.find(z=>z.ziel===bevorzugt&&z.darts)??[...ziele].sort((a,b)=>b.darts-a.darts)[0],fertig=ziele.filter(z=>z.genug),basis={ziele:ziele.map(({_e,...z})=>z),bevorzugt:start.darts?start.ziel:null,ab,setup,regeln:R};
 const wert=e=>{const n=e.reduce((s,x)=>s+x.nenner,0);return n?e.reduce((s,x)=>s+x.zaehler,0)/n:null;},naechster=[...ziele].filter(z=>!z.genug).sort((a,b)=>b.darts-a.darts||SCORINGZIELE.indexOf(a.ziel)-SCORINGZIELE.indexOf(b.ziel))[0]??null;
 if(!start.genug||fertig.length<2){const fehlt=start.darts&&!start.genug?start:naechster;return {...basis,status:'messen',test:fehlt?.ziel??'T20',paare:[],text:(fertig.length||start.darts?'Für eine Empfehlung fehlen noch vergleichbare Einheiten: ':'Noch keine Einheiten mit festem Scoringziel. ')+(fehlt?fehlt.name+' braucht noch '+[fehlt.fehlt.einheiten?fehlt.fehlt.einheiten+(fehlt.fehlt.einheiten===1?' Einheit':' Einheiten'):'',fehlt.fehlt.darts?fehlt.fehlt.darts+' Darts':''].filter(Boolean).join(' und ')+'.':'')};}
 const andere=fertig.filter(z=>z!==start),paare=andere.map(z=>{const d=z.durchschnitt-start.durchschnitt,iv=bootstrap(z._e,start._e,wert,{...EVIDENZ_REGELN,alpha:.05/andere.length});return {ziel:z.ziel,gegen:start.ziel,differenz:d,intervall:iv,klar:!!iv&&(iv.von>0||iv.bis<0)&&Math.abs(d)>=R.schwelle};}).sort((a,b)=>b.differenz-a.differenz);
 const besser=paare.find(p=>p.klar&&p.differenz>0),z1=n=>(Math.round(n*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1}),satz=p=>scoringZielText(p.ziel)+' bringt dir '+z1(fertig.find(z=>z.ziel===p.ziel).durchschnitt)+' Punkte je Aufnahme, '+start.name+' '+z1(start.durchschnitt)+'.';
 if(besser)return {...basis,status:'empfehlung',empfehlung:besser.ziel,paare,text:satz(besser)+' Der Unterschied ist über '+fertig.find(z=>z.ziel===besser.ziel).einheiten+' und '+start.einheiten+' Einheiten bestätigt. '+scoringZielText(besser.ziel)+' ist im Moment dein besseres Scoringziel.'};
 if(paare.every(p=>p.klar&&p.differenz<0))return {...basis,status:'bestaetigt',empfehlung:start.ziel,paare,text:start.name+' bleibt dein bestes gemessenes Scoringziel mit '+z1(start.durchschnitt)+' Punkten je Aufnahme.'};
 return {...basis,status:'unklar',test:paare[0].ziel,paare,text:satz(paare[0])+' Der Unterschied kann noch Zufall sein. Ein weiterer Vergleich unter gleichen Bedingungen hilft.'};
}
/** Mindestpunktziel aus den eigenen Aufnahmen: etwas über dem, was meistens gelingt. */
export function mindestziel(k,{schwach=false}={}){if(!k?.genug)return schwach?30:60;const v=schwach?Math.max(26,k.median*.75):k.median*1.15;return Math.min(180,Math.max(20,Math.round(v/5)*5));}

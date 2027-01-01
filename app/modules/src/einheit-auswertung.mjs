// Auswertung einer einzelnen Trainingseinheit: Felder, Serien, Verlauf innerhalb der Einheit und Vergleich mit früheren Einheiten.
// Reine Rechnung. Ein Unterschied gilt nur dann als klar, wenn er über die normale Schwankung hinausgeht.
import {field} from './darts.mjs';
import {evaluate} from './training.mjs';
import {rohZiele} from './analyse.mjs';
import {uebungsMass} from './training-evidence.mjs';
import {kartenKennzahlen} from './trefferkarte.mjs';
export const AUSWERTUNG_REGELN=Object.freeze({minAbschnitt:10,klar:1.96,frueherTage:28,minVergleich:30,verlaufEinheiten:12});
/** Trifft der Wurf das Ziel, das die Übung vor dem Wurf vorgab? null: Die Übung hat für diesen Dart kein Zielfeld. */
export function zielTreffer(hit,ziel){
 if(ziel==null)return null;const d=field(hit);
 if(ziel==='ANY_DOUBLE')return d.multiplier===2;if(ziel==='ANY_TRIPLE')return d.multiplier===3;if(ziel==='SB_OR_DB')return d.segment===25;
 return typeof ziel==='number'?d.segment===ziel:d.field===ziel;
}
/** Zahl der Zieltreffer direkt hintereinander, vom letzten Dart rückwärts. Ohne Zielfeld immer 0. */
export function trefferSerie(s){
 const fest=s.mode==='segment'||/^100-/.test(s.mode)?s.config.target:null;let n=0;
 for(let i=s.events.length-1;i>=0;i--){
  let z=fest;if(z==null){const r=evaluate({...s,endedAt:undefined,events:s.events.slice(0,i)});z=r.rest!=null?null:r.target??null;}
  if(zielTreffer(s.events[i].hit,z)!==true)break;n++;
 }
 return n;
}
export const lobText=n=>n<3?null:(n>=9?'Überragend!':n>=6?'Stark!':'Gut gemacht!')+' '+n+' Treffer hintereinander.';
// Zwei Quoten: z-Wert mit gemeinsamer Quote. Bei wenigen Darts bleibt fast jeder Unterschied im Bereich des Zufalls.
export function quotenUnterschied(k1,n1,k2,n2){
 if(!n1||!n2)return null;const p=(k1+k2)/(n1+n2),se=Math.sqrt(p*(1-p)*(1/n1+1/n2)),d=k1/n1-k2/n2;
 return {punkte:100*d,z:se?d/se:0,klar:se>0&&Math.abs(d/se)>=AUSWERTUNG_REGELN.klar};
}
/** Wie oft welche Zahl getroffen wurde, häufigste zuerst. Fehlwürfe stehen als eigene Zeile. */
export function felderZaehlen(hits){
 const m=new Map();for(const h of hits){const d=field(h),z=d.field==='MISS'?0:d.segment,e=m.get(z)??{zahl:z,n:0,S:0,D:0,T:0};e.n++;if(z)e['SDT'[d.multiplier-1]]++;m.set(z,e);}
 return [...m.values()].sort((a,b)=>b.n-a.n||a.zahl-b.zahl);
}
/** wuerfe: Einträge dieser Einheit aus wurfliste(). frueher: abgeschlossene Einheiten derselben Person [{session,wuerfe}], beliebige Reihenfolge.
 *  Verglichen wird nur mit gleichartigen Einheiten (gleicher Schlüssel aus uebungsMass). */
export function einheitAuswertung(s,wuerfe=[],frueher=[],{bis=s.endedAt??null,R=AUSWERTUNG_REGELN}={}){
 const r=evaluate({...s,endedAt:undefined}),mass=uebungsMass(s,r),ziele=rohZiele(s),treffer=s.events.map((e,i)=>zielTreffer(e.hit,ziele[i])),ver=treffer.filter(x=>x!==null),k=kartenKennzahlen(wuerfe);
 let laengste=0,lauf=0;for(const t of treffer){lauf=t===true?lauf+1:0;laengste=Math.max(laengste,lauf);}
 const alleGleich=ziele.length>0&&ziele.every(z=>z!=null&&z===ziele[0]),punkte=s.events.map(e=>field(e.hit).points);
 // Drei Abschnitte aus ganzen Aufnahmen. Einheiten mit Quote werden an der Quote gemessen, die übrigen an den Punkten je Aufnahme.
 const n=s.events.length,quote=ver.length===n&&n>0,schnitte=[];
 if(n>=3*R.minAbschnitt&&(quote||mass.einheit!=='%')){const g=[0,1,2,3].map(i=>i===3?n:3*Math.round(n*i/9));for(let i=0;i<3;i++){const a=g[i],b=g[i+1],t=treffer.slice(a,b).filter(Boolean).length,p=punkte.slice(a,b).reduce((x,y)=>x+y,0);schnitte.push({von:a+1,bis:b,n:b-a,treffer:t,wert:quote?100*t/(b-a):3*p/(b-a),radius:alleGleich?kartenKennzahlen(wuerfe.filter(w=>w.nr>a&&w.nr<=b)).gruppe?.radius??null:null});}}
 const a=schnitte[0],b=schnitte[2],verlauf=a?{einheit:quote?'%':'Punkte',schnitte,differenz:b.wert-a.wert,klar:quote?quotenUnterschied(b.treffer,b.n,a.treffer,a.n).klar:null}:null;
 // Vergleich mit früheren Einheiten derselben Aufgabe
 const ende=bis?Date.parse(bis):Infinity,gleich=frueher.filter(x=>x.session.id!==s.id&&x.session.playerId===s.playerId&&x.session.endedAt&&Date.parse(x.session.endedAt)<ende).map(x=>({...x,mass:uebungsMass(x.session,x.session.result??evaluate({...x.session,endedAt:undefined}))})).filter(x=>x.mass.key===mass.key&&x.mass.nenner).sort((x,y)=>Date.parse(x.session.endedAt)-Date.parse(y.session.endedAt));
 const f=mass.einheit==='%'?100:1,wert=m=>m.nenner?f*m.zaehler/m.nenner:null,jetzt=wert(mass),radius=x=>x.gruppe&&x.gruppe.n>=R.minAbschnitt&&alleGleich?x.gruppe.radius:null;
 const zuletzt=gleich.filter(x=>ende===Infinity||Date.parse(x.session.endedAt)>=ende-R.frueherTage*864e5),z=zuletzt.reduce((n,x)=>n+x.mass.zaehler,0),nn=zuletzt.reduce((n,x)=>n+x.mass.nenner,0);
 const reihe=gleich.slice(-R.verlaufEinheiten).map(x=>({id:x.session.id,t:x.session.endedAt,n:x.session.events.length,wert:wert(x.mass),radius:radius(kartenKennzahlen(x.wuerfe??[]))}));
 const u=mass.einheit==='%'?quotenUnterschied(mass.zaehler,mass.nenner,z,nn):null,schnitt=nn?f*z/nn:null,genug=mass.einheit==='%'&&mass.nenner>=R.minVergleich&&nn>=R.minVergleich;
 const vergleich=schnitt==null||jetzt==null?null:{einheiten:zuletzt.length,nenner:nn,schnitt,differenz:jetzt-schnitt,genug,status:!genug?'offen':!u.klar?'gleich':u.punkte>0?'besser':'schlechter',letzte:reihe.at(-1)??null,beste:Math.max(...gleich.map(x=>wert(x.mass)))};
 return {n,mass,wert:jetzt,ziel:alleGleich?String(ziele[0]):null,versuche:ver.length,treffer:ver.filter(Boolean).length,laengste,punkteSchnitt:n?3*punkte.reduce((x,y)=>x+y,0)/n:null,felder:felderZaehlen(s.events.map(e=>e.hit)),karte:k,radius:radius(k),verlauf,vergleich,reihe};
}

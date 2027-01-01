// Stellt die Daten der Leistungsansicht zusammen. Jeder Teil wird erst berechnet, wenn ihn ein Bereich braucht.
import * as M from '../modules/src/index.mjs';
const tage=new Map(),tagVon=t=>{let d=tage.get(t);if(!d){if(tage.size>20000)tage.clear();tage.set(t,d=M.calendarDay(t));}return d;};
const faul=(o,f)=>{for(const [k,g] of Object.entries(f))Object.defineProperty(o,k,{configurable:true,enumerable:true,get(){const v=g();Object.defineProperty(o,k,{value:v,enumerable:true});return v;}});return o;};
const dm=d=>d.slice(8,10)+'.'+d.slice(5,7)+'.';
/** Grenzen eines Zeitraums und des gleich langen davor. */
export function zeitraum(zeit,{heute,programmStart=null}){
 const n=zeit==='programm'&&programmStart?Math.max(1,Math.round((Date.parse(heute)-Date.parse(programmStart))/864e5)+1):+zeit||0;if(!n)return {tage:0,ab:null,vorAb:null};
 const ab=M.shiftDay(heute,1-n);return {tage:n,ab,vorAb:M.shiftDay(ab,-n)};
}
export function streuungAuf(l,ziel=null){
 const m=new Map();for(const w of l)if(w.pos&&/^[DT]/.test(w.ziel??''))(m.get(w.ziel)??m.set(w.ziel,[]).get(w.ziel)).push(w.pos);
 const z=ziel&&(m.get(ziel)?.length??0)>=5?ziel:[...m].sort((a,b)=>b[1].length-a[1].length)[0]?.[0],p=z?m.get(z):[];return p.length>=5?{ziel:z,n:p.length,...M.streuung(p,z)}:null;
}
function stand(l,legs,ziel){
 const auf=M.aufnahmenAus(l);
 return faul({auf},{scoring:()=>M.scoringKennzahlen(auf.filter(M.scoringPhase)),frei:()=>M.scoringKennzahlen(auf.filter(M.freieAufnahme)),erste:()=>M.ersteDarts(legs),match:()=>M.kennzahlenAus(legs,x=>x.ich),
  doppel:()=>{const d=l.filter(w=>/^D/.test(w.ziel??'')),t=d.filter(w=>w.treffer).length;return {n:d.length,treffer:t,quote:d.length?100*t/d.length:null};},
  ziel:()=>{const d=l.filter(w=>w.zielText===ziel),t=/^\d/.test(ziel)?d.filter(w=>/^[SDT]\d/.test(w.feld)&&w.feld.slice(1)===ziel).length:d.filter(w=>w.feld===ziel).length;return {n:d.length,treffer:t,quote:d.length?100*t/d.length:null};},
  streuung:()=>streuungAuf(l,ziel),quoten:()=>Object.fromEntries([20,19,18].map(n=>[n,M.zahlQuoten(l,n)])),phasen:()=>M.phasenKennzahlen(M.phasenLegs(legs))});
}
/** alles: Ergebnis von wurfliste() über den ganzen Bestand. k: Kennzahlen je Übung. */
export function leistungDaten({alles,letzte=null,zeit='30',doppel='D20',ziel='T20',asOf,programm=null,programme=[],training=[],playerId,k,setups=[],setupNamen=new Map(),ziele,gewichtung=null,schwerpunkt=null,naechste=null}){
 const heute=M.calendarDay(asOf),z=zeitraum(zeit,{heute,programmStart:programm?.start}),im=(a,b)=>x=>{const d=tagVon(x.t??x.date);return (!a||d>=a)&&(!b||d<b);},einheit=zeit==='einheit';
 const l=einheit?letzte?.wuerfe??[]:z.ab?alles.wuerfe.filter(im(z.ab)):alles.wuerfe,legs=einheit?letzte?.legs??[]:z.ab?alles.legs.filter(im(z.ab)):alles.legs,vl=z.ab?alles.wuerfe.filter(im(z.vorAb,z.ab)):[],vLegs=z.ab?alles.legs.filter(im(z.vorAb,z.ab)):[];
 const jetzt=stand(l,legs,ziel),vorher=z.ab?stand(vl,vLegs,ziel):null,trendTage=z.tage>=28?z.tage:30,ph=()=>M.phasenLegs(legs),opt={playerId,asOf};
 const einTitel=()=>{const w=l[0];return w?(w.quelle==='match'?'Match '+w.modus:M.MODES[w.modus])+', '+dm(w.t)+' · '+l.length+' Darts':'Noch keine Einheit.';};
 return faul({jetzt,vorher,auf:jetzt.auf,ziel,programm:!!programm,dartsVorher:vl.length,trendTage,schwerpunkt,naechste,gewichtung,zeitText:einheit?einTitel():z.ab?dm(z.ab)+' bis '+dm(heute)+' · '+l.length+' Darts, davor '+vl.length:'Gesamter Bestand · '+l.length+' Darts'},{
  qualitaet:()=>M.datenqualitaet(l),entwicklung:()=>M.entwicklungsFragen(alles,{asOf,tage:trendTage}),vergleich:()=>M.scoringVergleich(alles.wuerfe,{asOf,setups,bevorzugt:ziel}),
  partien:()=>{const m=new Map();for(const x of ph())(m.get(x.partie)??m.set(x.partie,[]).get(x.partie)).push(x);return [...m].map(([id,g])=>{const k=M.phasenKennzahlen(g);return {id,t:g[0].date,legs:g.length,darts:g.reduce((n,x)=>n+x.darts,0),bis:k.bisFinishbereich.mittel,chancen:k.chancen,finishes:k.finishes};}).sort((a,b)=>a.t.localeCompare(b.t));},
  doppel:()=>M.doppelDetail(l,doppel),uebersicht:()=>M.doppelUebersicht(l),doppelTrend:()=>{const u=k.uebungen.find(u=>u.key==='feld|'+doppel);return u?{text:u.trend.text,vorher:u.vorher.wert,jetzt:u.aktuell.wert}:null;},
  checkoutUebungen:()=>k.uebungen.filter(u=>u.kategorie==='checkout'&&u.aktuell.nenner),phasen:()=>M.phasenEmpfehlung(ph(),{ziele}),szenario:()=>M.szenario(ph()),phasenTrend:()=>alles.legs.length?M.phasenTrend(M.phasenLegs(alles.legs),{asOf,tage:trendTage}):null,
  genau:()=>{const m=new Map();for(const w of l)if(w.ziel&&w.pos)m.set(w.ziel,(m.get(w.ziel)??0)+1);return [...m].filter(([,n])=>n>=5).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([f])=>({ziel:f,k:M.kartenKennzahlen(l.filter(w=>w.ziel===f))})).filter(x=>x.k.versatz);},
  gegen:()=>M.DOPPEL_FELDER.map(f=>M.uebungGegenMatch(l,f)).filter(x=>x.uebung.n||x.match.n).sort((a,b)=>b.uebung.n+b.match.n-a.uebung.n-a.match.n).slice(0,10),
  wirkung:()=>{const namen=new Map(k.uebungen.map(u=>[u.key,u.titel]));return M.uebungsWirkung(programme,training.map(s=>({...s,result:s.result??M.evaluate(s)})),{playerId}).map(w=>({...w,titel:namen.get(w.schluessel)??w.schluessel.replace('feld|','')}));},
  gewichtStand:()=>gewichtung?M.passeGewichteAn(gewichtung,k,{asOf,phasen:M.phasenEmpfehlung(M.phasenLegs(alles.legs.filter(im(M.shiftDay(heute,-55)))),{ziele})}):null,
  planAnteile:()=>programm?.dynamisch?M.geplanteAnteile(programm.sessions.filter(s=>s.phase==='development'&&s.day>=heute&&s.blocks.every(b=>!programm.links[b.id]))):null,
  setups:()=>{if(!setups.length)return [];const m=new Map();for(const w of l){const s=M.setupAm(setups,w.t);(m.get(s)??m.set(s,[]).get(s)).push(w);}return [...m].map(([s,x])=>{const st=stand(x,[],ziel);return {id:s,name:setupNamen.get(s)??'Setup',darts:x.length,scoring:st.scoring,frei:st.frei,doppel:st.doppel,streuung:st.streuung};}).sort((a,b)=>b.darts-a.darts);}
 });
}
/** Übungen, die aus der Leistungsansicht starten. */
export function uebungStart(id,k){
 if(id==='frei')return ['high-score',{rounds:10}];if(id==='duell')return ['scoring-duel',{rounds:20,wechsel:'aufnahme'}];if(id==='wechsel')return ['scoring-duel',{rounds:10,wechsel:'dart'}];if(id==='checkout')return ['checkout-random',{min:2,max:80,darts:3,attempts:10}];
 if(id==='mindest')return ['ton-hunt',{threshold:M.mindestziel(k),rounds:10}];if(id==='schwach')return ['ton-hunt',{threshold:M.mindestziel(k,{schwach:true}),rounds:10}];if(id==='konstanz')return ['scoring-consistency',{rounds:10,targetScore:M.mindestziel(k),tolerance:15}];
 const z=/^ziel-(.+)$/.exec(id)?.[1];if(!z)throw Error('Übung nicht gefunden');return ['segment',{target:/^\d+$/.test(z)?+z:z,limit:30}];
}

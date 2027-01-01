// Etappe 4: Matchbericht und Wurfanalyse. Reine Auswertung gespeicherter Partien, Übungen und Archivwürfe.
// Average = 3 × gewertete Punkte / geworfene Darts, Bust-Darts zählen als geworfen, ihre Punkte nicht.
import {canFinish,outAllowed} from './darts.mjs';
import {calendarDay,shiftDay} from './player-history.mjs';
import {evaluate} from './training.mjs';
import {aussenwurf} from './aussenwurf.mjs';
const r1=(a,b)=>b?a/b:null,summe=(l,f)=>l.reduce((n,x)=>n+f(x),0);
export const KLASSEN=[['0–59',0,59],['60–99',60,99],['100–139',100,139],['140–179',140,179],['180',180,180]];
export const feldVon=h=>{const l=typeof h==='string'?h:h?.label;return !l||l==='Fehl'?'MISS':l==='25'?'SB':l==='50'||l==='Bull'?'DB':l;};
const braucht=f=>f?.type==='bestOf'?(f.n+1)/2:f?.n??1;
/** Gespeicherte Partie in Legs und Aufnahmen zerlegen. */
export function zerlege(record){
 const c=record.config,legs=[];
 for(const d of record.log){
  let l=legs.at(-1);if(!l||l.set!==d.set||l.leg!==d.leg)legs.push(l={set:d.set,leg:d.leg,aufnahmen:[],sieger:null});
  let v=l.aufnahmen.at(-1);if(!v||v.visit!==d.visit)l.aufnahmen.push(v={visit:d.visit,spieler:d.player,darts:[],vorher:d.remainingBefore,nachher:d.remainingBefore,punkte:0,bust:false,checkout:false});
  v.darts.push({feld:feldVon(d.hit),rest:d.remainingBefore,ziel:d.aim?feldVon(d.aim):null,seq:d.seq});v.punkte+=d.creditedPoints??d.points??0;v.nachher=d.remainingAfter;v.bust||=!!d.bust;v.checkout||=!!d.checkout;
  if(d.checkout)l.sieger=d.player;
 }
 for(const l of legs)for(const v of l.aufnahmen){if(v.bust){v.nachher=v.vorher;v.punkte=0;}}
 // Legstände vor jedem Leg, damit nur echte Matchdarts zählen
 const nLegs=braucht(c.legs),nSets=braucht(c.sets),L=record.players.map(()=>0),G=record.players.map(()=>0);let satz=null;
 for(const l of legs){if(satz!==l.set){satz=l.set;L.fill(0);}l.matchball=record.players.map((_,i)=>G[i]+1===nSets&&L[i]+1===nLegs);
  if(l.sieger===null)l.sieger=(record.legResults??[]).find(r=>r.set===l.set&&r.leg===l.leg)?.winner??null;
  if(l.sieger!=null&&++L[l.sieger]===nLegs)G[l.sieger]++;}
 return legs;
}
/** Kennzahlen eines Spielers über Aufnahmen aus zerlege(). legs: [{aufnahmen,sieger,matchball,regel}] */
export function kennzahlenAus(legs,spieler,regel='double'){
 const o={legs:0,gewonnen:0,punkte:0,darts:0,aufnahmen:0,hoechste:0,busts:0,klassen:KLASSEN.map(()=>0),ab60:0,ab100:0,ab140:0,n180:0,first9:{p:0,d:0,kurz:0},first12:{p:0,d:0,kurz:0},checkout:{chancen:0,erfolge:0},finishDarts:{chancen:0,erfolge:0},matchdarts:{chancen:0,erfolge:0},hoechstesFinish:0,misses:0,dartsJeLeg:[]};
 for(const l of legs){
  const w=typeof spieler==='function'?spieler(l):spieler,vs=l.aufnahmen.filter(v=>v.spieler===w);if(!vs.length)continue;o.legs++;const n=summe(vs,v=>v.darts.length);if(l.sieger===w){o.gewonnen++;o.dartsJeLeg.push(n);}
  for(const [key,k] of [['first9',3],['first12',4]]){const t=vs.slice(0,k),d=summe(t,v=>v.darts.length);o[key].p+=summe(t,v=>v.punkte);o[key].d+=d;if(d<k*3)o[key].kurz++;}
  for(const v of vs){
   o.aufnahmen++;o.punkte+=v.punkte;o.darts+=v.darts.length;o.hoechste=Math.max(o.hoechste,v.punkte);if(v.bust)o.busts++;
   o.klassen[KLASSEN.findIndex(k=>v.punkte>=k[1]&&v.punkte<=k[2])]++;if(v.punkte>=60)o.ab60++;if(v.punkte>=100)o.ab100++;if(v.punkte>=140)o.ab140++;if(v.punkte===180)o.n180++;
   const rg=l.regel??regel;if(canFinish(v.vorher,3,rg)){o.checkout.chancen++;if(v.checkout)o.checkout.erfolge++;}if(v.checkout)o.hoechstesFinish=Math.max(o.hoechstesFinish,v.vorher);
   v.darts.forEach((d,i)=>{if(d.feld==='MISS')o.misses++;if(canFinish(d.rest,1,rg)){const ja=v.checkout&&i===v.darts.length-1;o.finishDarts.chancen++;if(ja)o.finishDarts.erfolge++;if(l.matchball?.[w]){o.matchdarts.chancen++;if(ja)o.matchdarts.erfolge++;}}});
  }
 }
 return {...o,average:r1(3*o.punkte,o.darts),first9Avg:r1(3*o.first9.p,o.first9.d),first12Avg:r1(3*o.first12.p,o.first12.d),checkoutQuote:r1(100*o.checkout.erfolge,o.checkout.chancen),finishQuote:r1(100*o.finishDarts.erfolge,o.finishDarts.chancen)};
}
/** Matchbericht: Legs, Restkurven, Kennzahlen je Spieler und die Aufnahme, ab der der Sieger im letzten Leg vorn blieb. */
export function matchBericht(record){
 const legs=zerlege(record),start=record.config.mode,k=record.players.map((_,i)=>kennzahlenAus(legs,i,record.config.end));
 for(const l of legs){const rest=record.players.map(()=>start);l.kurven=record.players.map(()=>[start]);for(const v of l.aufnahmen){rest[v.spieler]=v.nachher;l.kurven[v.spieler].push(v.nachher);v.stand=rest.slice();}}
 let entscheidend=null;const letztes=legs.at(-1),w=letztes?.sieger;
 if(w!=null&&record.players.length>1){
  const vorn=v=>v.stand.every((r,i)=>i===w||r>v.stand[w]);let i=letztes.aufnahmen.length;while(i>0&&vorn(letztes.aufnahmen[i-1]))i--;
  // Erste eigene Aufnahme des Siegers im letzten durchgehenden Vorsprung
  const v=letztes.aufnahmen.slice(i).find(v=>v.spieler===w);if(v)entscheidend={leg:legs.length,aufnahme:v,nr:letztes.aufnahmen.filter(x=>x.spieler===w).indexOf(v)+1,finish:v.checkout};
 }
 return {spieler:record.players.map((p,i)=>({name:p.name,bot:p.bot!=null,...k[i]})),legs,entscheidend,sieger:record.winner??null,start};
}
const zielCache=new WeakMap(),rohCache=new WeakMap();
/** Ziel je Dart, wie es die Übung vorgibt: Feld ('T20'), ganze Zahl (20) oder null. Endet vor dem Wurf fest, nie aus dem Treffer geraten. */
export function rohZiele(s){
 if(rohCache.has(s))return rohCache.get(s);const fest=s.mode==='segment'||/^100-/.test(s.mode)?s.config.target:null;
 const l=fest!=null?s.events.map(()=>fest):s.events.map((_,i)=>{const r=evaluate({...s,endedAt:undefined,events:s.events.slice(0,i)});return r.rest!=null?null:r.target??null;});
 rohCache.set(s,l);return l;
}
const zielZahl=z=>typeof z==='number'&&z>=1&&z<=20?z:/^[ST]([1-9]|1\d|20)$/.test(z??'')?+z.slice(1):null;
/** Vor dem Wurf festgelegtes Zielfeld je Dart einer Übung. Zahlen ohne Ring bleiben null. */
export function uebungsZiele(s){
 if(zielCache.has(s))return zielCache.get(s);
 const l=rohZiele(s).map(t=>typeof t==='string'&&/^([SDT]([1-9]|1\d|20)|SB|DB)$/.test(t)?t:null);
 zielCache.set(s,l);return l;
}
/** Flache Wurfliste mit einheitlichen Filtern. partien: [{id,date,playerIds,record}], wuerfe: Archivzeilen (für Positionen). */
export function wurfliste({partien=[],training=[],wuerfe=[]},{playerId,asOf,timeZone='Europe/Berlin',tage=null,quelle='alle',modus='alle'}){
 const heute=calendarDay(asOf,timeZone),ab=tage?shiftDay(heute,-(tage-1)):null,passt=t=>{const d=calendarDay(t,timeZone);return d<=heute&&(!ab||d>=ab);},pos=new Map(),out=[],legs=[];
 // Nach Ende der Aufnahme gemeldete Darts gehören zu keinem gewerteten Dart. Früher brachten sie die ganze Zuordnung durcheinander.
 for(const w of wuerfe){if(w.zurueck||w.sitzung==null||w.spieler!==playerId||w.art==='nach-zugende')continue;const k=w.sitzung;(pos.get(k)??pos.set(k,[]).get(k)).push(w);}
 // Zuordnung Archivposition → Dart nur, wenn die Feldfolge der Sitzung übereinstimmt
 // Neuere Zeilen kennen ihre Nummer in der Einheit (nr) oder stehen mit n in den Positionen der Partie. Das Feld muss trotzdem passen.
 const zuordnen=(id,felder,nummern=null,positions=[])=>{
  const l=pos.get(id)??[],erg=felder.map(()=>null);if(!l.length)return erg;
  const ausPartie=new Map(positions.map(p=>[p.ref,p.n])),platz=nummern?new Map(nummern.map((n,i)=>[n,i])):null,ohne=[];
  for(const w of l){const n=ausPartie.get(w.id)??w.nr,i=n==null?null:platz?platz.get(n):n-1;if(i==null){ohne.push(w);continue;}if(i<felder.length&&!erg[i]&&felder[i]===feldVon(w.hit))erg[i]=w;}
  const alt=ohne.filter(w=>w.pos);if(alt.length){const frei=erg.slice();let j=0;for(let i=0;i<felder.length&&j<alt.length;i++)if(!frei[i]&&feldVon(alt[j].hit)===felder[i])frei[i]=alt[j++];if(j===alt.length)return frei;}
  return erg;
 };
 const messung=w=>{const a=w?aussenwurf(w):null;return {pos:w?.pos??null,...(w?{id:w.id,um:w.t}:{}),...(w?.kal?{kal:w.kal}:{}),...(w?.urspruenglich!==undefined?{korrigiert:true}:{}),...(a?{sektor:a.sektor,sektorQuelle:a.quelle}:{})};};
 if(quelle!=='training')for(const p of partien){
  const i=p.playerIds.indexOf(playerId);if(i<0||p.record.players[i].bot!=null||!passt(p.date)||modus!=='alle'&&String(p.record.config.mode)!==String(modus))continue;
  const z=zerlege(p.record),eigene=z.flatMap((l,li)=>l.aufnahmen.filter(v=>v.spieler===i).map(v=>({l,li,v}))),felder=eigene.flatMap(({v})=>v.darts.map(d=>d.feld));let nr=0,n=0;const nummern=[];for(const l of z)for(const v of l.aufnahmen)for(const _ of v.darts){nr++;if(v.spieler===i)nummern.push(nr);}
  const ps=zuordnen(p.id,felder,nummern,p.positions);
  for(const l of z)legs.push({...l,ich:i,regel:p.record.config.end,partie:p.id,date:p.date,mode:p.record.config.mode});
  for(const {li,v} of eigene)v.darts.forEach((d,k)=>out.push({t:p.date,quelle:'match',modus:p.record.config.mode,partie:p.id,leg:li+1,aufnahme:v.visit,dart:k+1,nr:n+1,feld:d.feld,ziel:d.ziel,...(zielZahl(d.ziel)?{zahl:zielZahl(d.ziel),zielText:d.ziel}:{}),rest:d.rest,regel:p.record.config.end,treffer:d.ziel?d.ziel===d.feld:null,checkout:v.checkout&&k===v.darts.length-1,bust:v.bust,punkte:v.punkte,...messung(ps[n++])}));
 }
 if(quelle!=='match'&&modus==='alle')for(const s of training){
  if(s.playerId!==playerId||!s.endedAt||!passt(s.endedAt))continue;const z=uebungsZiele(s),roh=rohZiele(s),felder=s.events.map(e=>feldVon(e.hit)),ps=zuordnen(s.id,felder);
  felder.forEach((f,i)=>out.push({t:s.endedAt,quelle:'training',modus:s.mode,partie:s.id,leg:null,aufnahme:Math.floor(i/3)+1,dart:i%3+1,nr:i+1,feld:f,ziel:z[i],...(zielZahl(roh[i])?{zahl:zielZahl(roh[i]),zielText:String(roh[i])}:roh[i]===25?{zielText:'25'}:{}),rest:null,treffer:z[i]?z[i]===f:null,checkout:false,bust:false,...messung(ps[i])}));
 }
 return {wuerfe:out,legs,ab,heute};
}
/** Würfe ohne ausgewertete Einheit: andere Spiele wie Cricket, freie Würfe, ältere Bestände. Darts vom Einwerfen gehören nicht dazu. Sie gehören ins Trefferbild, aber in keine Quote einer Übung oder Partie. */
export function loseWuerfe({partien=[],training=[],wuerfe=[]},{playerId,asOf,timeZone='Europe/Berlin',tage=null}){
 const heute=calendarDay(asOf,timeZone),ab=tage?shiftDay(heute,-(tage-1)):null,bekannt=new Set([...partien,...training].map(x=>x.id)),nr=new Map();
 return wuerfe.filter(w=>{if(w.zurueck||w.spieler!==playerId||w.art==='nach-zugende'||w.spiel==='einwerfen'||bekannt.has(w.sitzung))return false;const d=calendarDay(w.t,timeZone);return d<=heute&&(!ab||d>=ab);}).map(w=>{const partie=w.sitzung??'frei-'+calendarDay(w.t,timeZone),n=(nr.get(partie)??0)+1,ziel=/^(?:[SDT]\d+|DB|SB)$/.test(w.ziel??'')?w.ziel:null,feld=feldVon(w.hit),a=aussenwurf(w);nr.set(partie,n);
  return {t:w.t,quelle:'frei',modus:null,partie,leg:null,aufnahme:null,dart:null,nr:n,feld,ziel,rest:null,treffer:ziel?ziel===feld:null,checkout:false,bust:false,pos:w.pos??null,id:w.id,um:w.t,...(w.kal?{kal:w.kal}:{}),...(w.urspruenglich!==undefined?{korrigiert:true}:{}),...(a?{sektor:a.sektor,sektorQuelle:a.quelle}:{})};});
}
const punkteVon=f=>f==='DB'?50:f==='SB'?25:'SDT'.indexOf(f[0])*+f.slice(1)+ +f.slice(1);
/** Finishchance auf ein Doppel: Im Match hätte genau dieses Feld das Leg beendet. Ob es das Ziel war, sagt das nicht.
 *  Nur mit Doppel- oder Master-Out. Mit Straight-Out ist das Doppel meist nur einer von mehreren Wegen. */
export const finishChance=(d,feld)=>d.quelle==='match'&&/^D(?:B|\d+)$/.test(feld)&&(d.regel==='double'||d.regel==='master')&&d.rest===punkteVon(feld)&&outAllowed(feld,d.regel);
/** Grundlage eines Darts für ein Feld: 'versuch' (Ziel vorher bekannt), 'chance' (Finish möglich, Ziel unbekannt), 'treffer' (nur im Feld gelandet) oder null. */
export const grundlage=(d,feld)=>d.ziel===feld?'versuch':d.ziel!=null?d.feld===feld?'treffer':null:finishChance(d,feld)?'chance':d.feld===feld?'treffer':null;
/** Doppelmatrix D1 bis D20 und Bull: Treffer im Feld, bestätigte Zielversuche und Finishchancen im Match getrennt. */
export function doppelMatrix(liste){
 return [...Array.from({length:20},(_,i)=>'D'+(i+1)),'DB'].map(f=>{
  const v=liste.filter(d=>d.ziel===f),c=liste.filter(d=>finishChance(d,f)),t=v.filter(d=>d.feld===f).length,e=c.filter(d=>d.checkout&&d.feld===f).length;
  return {feld:f,getroffen:liste.filter(d=>d.feld===f).length,versuche:v.length,treffer:t,quote:r1(100*t,v.length),chancen:c.length,erfolge:e,chancenQuote:r1(100*e,c.length),ohneZiel:c.filter(d=>d.ziel==null).length};
 });
}
/** Würfe auf ein Ziel einschließlich Fehlwürfe. feld null: alle Würfe. dart 1–3 oder 0 für alle. */
export function zielWuerfe(liste,feld=null,dart=0){
 const l=liste.filter(d=>(!feld||d.ziel===feld)&&(!dart||d.dart===dart)),verteilung={};for(const d of l)verteilung[d.feld]=(verteilung[d.feld]??0)+1;
 return {wuerfe:l,n:l.length,treffer:feld?l.filter(d=>d.feld===feld).length:null,ohneZiel:feld?liste.filter(d=>d.feld===feld&&d.ziel==null&&(!dart||d.dart===dart)).length:0,mitPosition:l.filter(d=>d.pos),verteilung,chancen:feld?liste.filter(d=>(!dart||d.dart===dart)&&grundlage(d,feld)==='chance'):[]};
}
/** Dasselbe Ziel in Übungen und im Match. Verglichen werden nur bestätigte Zielversuche: Das Ziel war vor dem Wurf bekannt.
 *  Finishchancen ohne bekanntes Ziel stehen getrennt daneben und ändern keine Quote. */
export function uebungGegenMatch(liste,feld,dart=0){
 const doppel=/^D(?:B|\d+)$/.test(feld),wert=feld==='DB'?50:2*+feld.slice(1),l=liste.filter(d=>!dart||d.dart===dart);
 const zaehl=x=>({n:x.length,treffer:x.filter(d=>d.feld===feld).length,quote:r1(100*x.filter(d=>d.feld===feld).length,x.length),genug:x.length>=30});
 const uebung=zaehl(l.filter(d=>d.quelle==='training'&&d.ziel===feld)),match=zaehl(l.filter(d=>d.quelle==='match'&&d.ziel===feld)),c=l.filter(d=>d.quelle==='match'&&grundlage(d,feld)==='chance');
 return {feld,rest:doppel?wert:null,uebung,match,chancen:{n:c.length,treffer:c.filter(d=>d.feld===feld).length},abstand:uebung.genug&&match.genug?Math.round(10*(match.quote-uebung.quote))/10:null};
}
/** Getrennte lokale Elo-Liste: nur beendete Duelle Mensch gegen Mensch, chronologisch neu gerechnet. */
export function eloListe(partien,{start=1500,k=24}={}){
 const l=new Map(),holen=(id,name)=>{const x=l.get(id)??{id,name,wert:start,spiele:0,siege:0};x.name=name;l.set(id,x);return x;},gesehen=new Set();
 for(const p of partien.slice().sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||(a.id<b.id?-1:1))){
  const s=p.record.players;if(gesehen.has(p.id)||s.length!==2||s.some(x=>x.bot!=null)||!p.record.finished&&p.record.winner==null||p.record.winner==null)continue;gesehen.add(p.id);
  const a=holen(p.playerIds[0],s[0].name),b=holen(p.playerIds[1],s[1].name),e=1/(1+10**((b.wert-a.wert)/400)),w=p.record.winner===0?1:0,d=k*(w-e);a.wert+=d;b.wert-=d;a.spiele++;b.spiele++;w?a.siege++:b.siege++;
 }
 return [...l.values()].sort((a,b)=>b.wert-a.wert||a.name.localeCompare(b.name));
}
/** Gleichartige Situationen gegenübergestellt. Nur Beschreibung, keine Deutung. legs aus wurfliste(). */
export function situationen(legs){
 const nr=new Map(),mit=legs.map(l=>{const n=(nr.get(l.partie)??0)+1;nr.set(l.partie,n);return {...l,nr:n};}),wert=(l,f)=>{const v=l.flatMap(x=>{let rest=null;const o=[];for(const a of x.aufnahmen){if(a.spieler!==x.ich)rest=a.nachher;else if(f(a,rest,x))o.push(a);}return o;}),d=summe(v,a=>a.darts.length);return {average:r1(3*summe(v,a=>a.punkte),d),darts:d,aufnahmen:v.length};};
 const entscheidung=mit.filter(l=>l.matchball&&l.matchball.length>1&&l.matchball.every(Boolean)),mehr=mit.filter(l=>nr.get(l.partie)>1),duell=mit.filter(l=>new Set(l.aufnahmen.map(a=>a.spieler)).size===2);
 return [
  ['Erstes Leg','Spätere Legs',wert(mehr.filter(l=>l.nr===1),()=>true),wert(mehr.filter(l=>l.nr>1),()=>true)],
  ['Entscheidungsleg','Andere Legs',wert(entscheidung,()=>true),wert(mehr.filter(l=>!entscheidung.includes(l)),()=>true)],
  ['Gegner kann finishen','Gegner kann nicht finishen',wert(duell,(a,rest,l)=>rest!=null&&canFinish(rest,3,l.regel)),wert(duell,(a,rest,l)=>rest!=null&&!canFinish(rest,3,l.regel))]
 ].map(([a,b,x,y])=>({a,b,links:x,rechts:y,genug:x.darts>=30&&y.darts>=30}));
}
/** Letzter Spieltag mit mindestens einer Partie zwischen Menschen: Duelle, Legs, Höhepunkte. Gäste bleiben unter ihrem Namen. */
export function abendBericht(partien,{asOf,timeZone='Europe/Berlin'}){
 const l=partien.filter(p=>p.record.players.filter(x=>x.bot==null).length>1&&p.record.winner!=null&&Date.parse(p.date)<=Date.parse(asOf));if(!l.length)return null;
 // Ein Abend endet um 5 Uhr früh, nicht um Mitternacht
 const tagVon=p=>calendarDay(new Date(Date.parse(p.date)-5*36e5).toISOString(),timeZone),tag=l.map(tagVon).sort().at(-1),heute=l.filter(p=>tagVon(p)===tag),sp=new Map(),duelle=new Map(),hoch=[];
 for(const p of heute){const b=matchBericht(p.record);
  b.spieler.forEach((s,i)=>{if(s.bot)return;const k=p.playerIds[i],x=sp.get(k)??{id:k,name:s.name,partien:0,siege:0,legs:0,punkte:0,darts:0};x.partien++;x.siege+=b.sieger===i?1:0;x.legs+=s.gewonnen;x.punkte+=s.punkte;x.darts+=s.darts;sp.set(k,x);
   if(s.hoechstesFinish)hoch.push({art:'finish',name:s.name,wert:s.hoechstesFinish});if(s.hoechste)hoch.push({art:'aufnahme',name:s.name,wert:s.hoechste});if(s.dartsJeLeg.length)hoch.push({art:'leg',name:s.name,wert:Math.min(...s.dartsJeLeg)});});
  if(b.spieler.length===2){const ids=[0,1].sort((a,c)=>p.playerIds[a]<p.playerIds[c]?-1:1),k=ids.map(i=>p.playerIds[i]).join('|'),d=duelle.get(k)??{namen:ids.map(i=>b.spieler[i].name),siege:[0,0]};d.siege[ids.indexOf(b.sieger)]++;duelle.set(k,d);}}
 const best=(art,min)=>hoch.filter(h=>h.art===art).sort((a,b)=>min?a.wert-b.wert:b.wert-a.wert)[0]??null;
 return {tag,partien:heute.length,legs:summe(heute,p=>zerlege(p.record).length),spieler:[...sp.values()].map(x=>({...x,average:r1(3*x.punkte,x.darts)})).sort((a,b)=>b.siege-a.siege||b.average-a.average),duelle:[...duelle.values()],finish:best('finish'),aufnahme:best('aufnahme'),kuerzestes:best('leg',true)};
}

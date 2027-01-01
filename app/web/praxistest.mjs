// Praxistest: ein kurzes Spiel am echten Board, das die Autodarts-Anbindung prüft. Nur in der Testversion erreichbar.
// Drei Quellen werden verglichen: was Autodarts gemeldet hat (Rohstände), was BullseyeClub gewertet hat (Spielstand)
// und was wirklich steckte (Antwort nach jeder Aufnahme). Alles hier ist rein: Stand hinein, neuer Stand heraus.
import * as S from './store.mjs';
import {lage} from './wurf-eingang.mjs';
import {aussenwurf} from '../modules/src/index.mjs';

export const SOLL=50,SCHEMA='bullseyeclub.praxistest.v1',KEIN='-';
export const ZIELE=[
 ['steckend','Steckende Darts zählen nicht'],['gleich','Dreimal dasselbe Feld'],['daneben','Ein Dart daneben'],['ueberworfen','Überworfen'],
 ['gewonnen','Eine Runde gewonnen'],['korrektur','In BullseyeClub korrigiert'],['aussen','Drei Außenwürfe mit Sektor'],['neustart','BullseyeClub mitten in der Aufnahme neu gestartet'],['ausfall','Autodarts beendet und neu gestartet']
];
const ANWEISUNG={
 steckend:['Zieh jetzt die Darts vom Board.','Im Spiel muss noch 101 stehen. Danach beginnt Spieler 1.'],
 gleich:['Triff dreimal hintereinander dasselbe Feld.','Nimm ein großes Feld und stell dich ruhig nah ans Board. Alle drei Darts in einer Aufnahme.'],
 daneben:['Wirf einen Dart absichtlich neben die Punktefelder.','Er soll im schwarzen Rand stecken bleiben, damit Autodarts ihn sieht.'],
 ueberworfen:['Überwirf dich einmal.','Spiel weiter, bis wenig Rest da ist, und wirf dann mehr Punkte als übrig sind. Danach die Darts ziehen.'],
 gewonnen:['Gewinne eine Runde.','Bring den Rest genau auf 0. Ein Doppel ist nicht nötig.'],
 korrektur:['Korrigiere einen Dart in BullseyeClub.','1. Wirf einen Dart, der richtig erkannt wird, und lass ihn stecken. 2. Tippe ihn im Spiel an und wähle ein falsches Feld, am besten die Nachbarzahl. 3. Tippe ihn noch einmal an und stell ihn wieder richtig.'],
 aussen:['Wirf Darts knapp neben die Punktefelder.','Zum Beispiel über die 20, die 5 und die 1. Lass sie stecken. BullseyeClub zeigt dann M20, M5 und M1. Prüfe bei der Frage, ob die Zahl stimmt.'],
 neustart:['Starte diese Testversion mitten in der Aufnahme neu.','1. Wirf genau 2 Darts und lass sie stecken. 2. Schließ dieses Fenster. 3. Öffne die Testversion wieder. 4. Wirf den dritten Dart.'],
 ausfall:['Beende Autodarts und starte es wieder.','1. Wirf 1 Dart und lass ihn stecken. 2. Beende Autodarts ganz. 3. Warte, bis hier „Autodarts ist weg“ steht. 4. Starte Autodarts wieder und drücke dort auf Start. 5. Fragt BullseyeClub nach, antworte so, wie es wirklich war. 6. Spiel noch eine ganze Aufnahme.']
};
const SPAETER=['neustart','ausfall'];
export const SPIELER=['praxistest-1','praxistest-2'];

export function neuerTest({id,at,epoch='',version='',board=[]}){return {v:1,id,at,version,epoch,board,wuerfe:{},roh:[],rohNr:0,antworten:{},ziele:{},ereignisse:[],gezaehlt:0,weg:null,ende:null};}
export const spielOptionen=seed=>({mode:101,start:'straight',end:'straight',legs:{type:'firstTo',n:50},sets:{type:'firstTo',n:1},starter:{policy:'alternate',first:0},seed});

const refId=k=>{try{const v=JSON.parse(k);return v?.[0]==='autodarts'?v[1]:null;}catch{return null;}};
/** Alle Aufnahmen der beiden Menschen, so wie BullseyeClub sie gerade wertet. */
export function aufnahmen(active){
 if(active?.kind!=='match')return [];
 const l=lage(active),log=S.replay(active).log,m=new Map();
 l.eintraege.forEach((e,i)=>{
  if(e.bot||!SPIELER.includes(e.spielerId))return;
  const a=m.get(e.zug)??{key:String(e.zug),spieler:SPIELER.indexOf(e.spielerId)+1,darts:[],ueberworfen:false,gewonnen:false};
  a.darts.push({hit:e.hit,id:e.ref?refId(e.ref):null});a.ueberworfen||=e.bust;a.gewonnen||=!!log[i]?.checkout;m.set(e.zug,a);
 });
 const liste=[...m.values()];
 for(const a of liste)a.fertig=a.darts.length===3||a.ueberworfen||a.gewonnen||Number(a.key)<l.zug||l.fertig;
 return liste;
}
const hits=a=>a.darts.map(d=>d.hit);
const gleich=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const antwortVon=(p,a)=>{const r=p.antworten[a.key];return r&&gleich(r.hits,hits(a))?r:null;}; // nach einer späteren Korrektur wird neu gefragt
export const offene=(p,active)=>aufnahmen(active).filter(a=>a.fertig&&!antwortVon(p,a));
export const bestaetigt=(p,active)=>aufnahmen(active).reduce((n,a)=>n+(antwortVon(p,a)?antwortVon(p,a).wahr.length:0),0);
const ziel=(p,k,ok,text)=>p.ziele[k]?p:{...p,ziele:{...p.ziele,[k]:{ok,...(text?{text}:{})}}};
const notiere=(p,e)=>({...p,ereignisse:[...p.ereignisse,e].slice(-600)});
/** Außenwurf mit Sektor und Herkunft, so wie BullseyeClub ihn anzeigt. */
export const sektor=(p,id)=>{const w=p.wuerfe[id];return w?.hit==='MISS'?aussenwurf({hit:'MISS',sektor:w.sektor,pos:w.pos}):null;};
const frueheFertig=p=>ZIELE.every(([k])=>SPAETER.includes(k)||p.ziele[k]);

/** Nach jedem Takt: was kam neu an, was hat das Spiel daraus gemacht? Ohne Neuigkeit kommt derselbe Stand zurück. */
export function beobachte(p,{status=null,events=[],meldungen=[],active=null,fall=false,jetzt=new Date().toISOString()}={}){
 if(!p||p.ende)return p;
 let n=p;const vorher=p.gezaehlt;
 for(const e of events){
  if(e.typ==='wurf')n={...n,wuerfe:{...n.wuerfe,[e.id]:{at:e.at,hit:e.hit,...(e.nachgeholt?{nachgeholt:true}:{}),...(e.hit==='MISS'?{sektor:e.sektor??null,pos:e.pos?{x:e.pos.x,y:e.pos.y}:null,...(e.abpraller?{abpraller:true}:{})}:{})}}};
  else n=notiere(n,{at:e.at??jetzt,typ:e.typ,...(e.von?{von:e.von}:{}),...(e.hit?{hit:e.hit}:{}),...(e.grund?{grund:e.grund}:{}),...(e.dauerMs?{dauerMs:e.dauerMs}:{})});
 }
 for(const m of meldungen)if(m.art!=='gebucht'){n=notiere(n,{at:jetzt,typ:'wertung',art:m.art,...(m.grund?{grund:m.grund}:{}),...(m.hit?{hit:m.hit}:{}),...(m.id?{id:m.id}:{})});}
 const l=aufnahmen(active),darts=l.flatMap(a=>a.darts);
 if(!n.ziele.steckend&&events.some(e=>e.typ==='entnahme'||e.typ==='wurf')){
  const fremd=darts.filter(d=>d.id&&!n.wuerfe[d.id]);n=ziel(n,'steckend',!fremd.length,fremd.length?fremd.length+' alte Darts wurden gezählt':'');
 }
 if(l.some(a=>a.darts.length===3&&a.darts[0].hit!=='MISS'&&a.darts.every(d=>d.id&&d.hit===a.darts[0].hit)))n=ziel(n,'gleich',true);
 if(darts.some(d=>d.id&&d.hit==='MISS'))n=ziel(n,'daneben',true);
 if(darts.filter(d=>d.id&&d.hit==='MISS'&&sektor(n,d.id)?.sektor).length>=3)n=ziel(n,'aussen',true);
 if(l.some(a=>a.ueberworfen))n=ziel(n,'ueberworfen',true);
 if(l.some(a=>a.gewonnen))n=ziel(n,'gewonnen',true);
 if(status?.epoch&&status.basis&&status.epoch!==n.epoch){
  const steckt=status.basis.liste.length;
  n=notiere({...n,epoch:status.epoch,rohNr:0},{at:jetzt,typ:'neustart',darts:steckt});
  if(frueheFertig(n)&&steckt){const ok=darts.length===vorher;n=ziel(n,'neustart',ok,ok?'':'Vor dem Neustart '+vorher+' Darts, danach '+darts.length);}
 }
 if(status&&status.reachable===false&&!n.weg)n=notiere({...n,weg:{at:jetzt,zurueck:null,ziel:!!n.ziele.neustart}},{at:jetzt,typ:'autodarts-weg'});
 if(status?.reachable&&n.weg&&!n.weg.zurueck)n=notiere({...n,weg:{...n.weg,zurueck:jetzt,fertig:l.filter(a=>a.fertig).length}},{at:jetzt,typ:'autodarts-zurueck'});
 if(n.weg?.zurueck&&!n.weg.ziel)n={...n,weg:null}; // Ausfall vor seinem Schritt: nur vermerkt
 else if(n.weg?.zurueck&&!fall&&l.filter(a=>a.fertig).length>n.weg.fertig)n=ziel({...n,weg:null},'ausfall',true);
 if(active&&darts.length!==n.gezaehlt)n={...n,gezaehlt:darts.length};
 return n;
}
export function rohDazu(p,l){if(!l?.length)return p;return {...p,roh:[...p.roh,...l.map(({nr,...r})=>r)].slice(-3000),rohNr:l.at(-1).nr};}
export const dartId=(a,aktion)=>{const k=a?.actions?.[aktion]?.cameraEvent;return k?refId(k):null;};
/** Ein Dart wurde in BullseyeClub von Hand geändert. Der Schritt ist geschafft, wenn derselbe Dart danach wieder so zählt, wie Autodarts ihn gemeldet hat. */
export function korrigiert(p,active,{id,von,zu,jetzt=new Date().toISOString()}){
 if(!p||p.ende||!id)return p;const n=notiere(p,{at:jetzt,typ:'korrektur-bullseye',id,von,zu}),d=aufnahmen(active).flatMap(a=>a.darts).find(d=>d.id===id);
 if(d?.hit!==zu)return ziel(n,'korrektur',false,'Auf '+zu+' gestellt, gezählt wird '+(d?.hit??'nichts'));
 return n.ereignisse.filter(e=>e.typ==='korrektur-bullseye'&&e.id===id).length>=2&&zu===p.wuerfe[id]?.hit?ziel(n,'korrektur',true):n;
}
export const ueberspringe=(p,k)=>ZIELE.some(([z])=>z===k)&&!p.ziele[k]?{...p,ziele:{...p.ziele,[k]:{ok:false,uebersprungen:true}},...(k==='ausfall'?{weg:null}:{})}:p;
/** wahr: Felder, die wirklich steckten. Ohne Angabe stimmt die Wertung. */
export function antworte(p,active,key,{wahr=null,spielerFalsch=false,sektorFalsch=false}={}){
 const a=aufnahmen(active).find(x=>x.key===key&&x.fertig);if(!a)return p;
 const h=hits(a);return {...p,antworten:{...p.antworten,[key]:{hits:h,wahr:wahr?wahr.filter(x=>x!==KEIN):h,...(spielerFalsch?{spielerFalsch:true}:{}),...(sektorFalsch?{sektorFalsch:true}:{})}}};
}
/** Was ist als Nächstes zu tun? */
export function naechster(p,active){
 const k=[...ZIELE.map(z=>z[0]).filter(k=>!SPAETER.includes(k)),...SPAETER].find(k=>!p.ziele[k]);
 if(k)return {id:k,titel:ANWEISUNG[k][0],text:k==='ausfall'&&p.weg&&!p.weg.zurueck?'Autodarts ist weg. Starte es jetzt wieder und drücke dort auf Start.':k==='ausfall'&&p.weg?.zurueck?'Autodarts ist wieder da. Beantworte offene Fragen und spiel noch eine ganze Aufnahme.':ANWEISUNG[k][1]};
 const fehlen=SOLL-bestaetigt(p,active);
 if(offene(p,active).length)return {id:'pruefen',titel:'Beantworte noch die offene Frage.',text:''};
 return fehlen>0?{id:'rest',titel:'Spiel einfach weiter.',text:'Noch '+fehlen+' bestätigte Darts bis zum Ende.'}:{id:'fertig',titel:'Alles erledigt.',text:'Die Datei wird geschrieben.'};
}

// Letzter Stand, den Autodarts während dieser Aufnahme gemeldet hat. Nach einem Ausfall oder Neustart dazwischen nicht vergleichbar.
function rohStand(p,a,bis){
 const at=a.darts.map(d=>d.id&&p.wuerfe[d.id]?.at);if(at.some(x=>!x))return null;
 const von=at[0],stoer=p.ereignisse.some(e=>['neustart','autodarts-weg','autodarts-zurueck','klaerung'].includes(e.typ)&&e.at>=von&&(!bis||e.at<bis));if(stoer)return null;
 const vor=p.roh.filter(r=>r.at<=von).at(-1),l=[...(vor?[vor]:[]),...p.roh.filter(r=>r.at>von&&(!bis||r.at<bis))];
 let letzte=null;for(const r of l){if(r.hits?.length){if(r.hits.length>=(letzte?.length??0))letzte=r.hits;}else if(letzte&&r.at>at.at(-1))break;}
 return letzte?.slice(0,a.darts.length)??null;
}
// Unterschiede ohne Rücksicht auf die Reihenfolge: Nach einem Abpraller weiß niemand mehr sicher, welcher Dart der zweite war.
function unterschiede(h,w){
 const rest=[...w],a=[];for(const x of h){const i=rest.indexOf(x);if(i<0)a.push(x);else rest.splice(i,1);}
 return a.slice(0,rest.length).map((x,i)=>({gewertet:x,wirklich:rest[i]}));
}
// Hat Autodarts dieses Feld während der Aufnahme überhaupt gemeldet? Das gilt auch, wenn ein Ausfall den genauen Vergleich verhindert.
function gemeldet(p,a,bis){
 const at=a.darts.map(d=>d.id&&p.wuerfe[d.id]?.at).filter(Boolean).sort()[0];if(!at)return new Set();
 const vor=p.roh.filter(r=>r.at<=at&&r.hits).at(-1);return new Set([vor,...p.roh.filter(r=>r.at>at&&(!bis||r.at<bis))].flatMap(r=>r?.hits??[]));
}
/** Auswertung. Was der Tester selbst in BullseyeClub geändert hat, ist keine Abweichung. „nurBullseye“ sind Fehler, bei denen Autodarts richtig lag. */
export function ergebnis(p,active,{sicherung=null,archiv=null}={}){
 const l=aufnahmen(active),vonHandGeaendert=new Set(p.ereignisse.filter(e=>e.typ==='korrektur-bullseye').map(e=>e.id)),nachEnde=p.ereignisse.filter(e=>e.typ==='wertung'&&e.art==='nach-zugende'),z={darts:0,bestaetigt:0,fehlend:0,doppelt:0,falscherSpieler:0,feldAutodarts:0,feldNurBullseye:0,feldUnklar:0,vonHand:0,klaerungen:p.ereignisse.filter(e=>e.typ==='klaerung').length,abweichungAutomatisch:0,ungewertet:0,doppeltGebucht:0,nachEnde:0,handUndAutodarts:0,aussen:0,aussenMitSektor:0,aussenOhneSektor:0,aussenWiderspruch:0,sektorFalsch:0,sektorNichtGespeichert:0},aussen=[],liste=[],ids=new Set();
 l.forEach((a,i)=>{
  const h=hits(a),r=antwortVon(p,a),w=r?.wahr??null,naechste=l.slice(i+1).flatMap(x=>x.darts).find(d=>d.id&&p.wuerfe[d.id]),bis=naechste?p.wuerfe[naechste.id].at:null,roh=rohStand(p,a,bis);
  z.darts+=h.length;z.vonHand+=a.darts.filter(d=>!d.id).length;for(const d of a.darts)if(d.id){if(ids.has(d.id))z.doppeltGebucht++;ids.add(d.id);}
  // Von Hand eingetragen und gleich danach noch einmal von Autodarts gemeldet: derselbe Dart steht vermutlich zweimal da.
  const hand=a.darts.slice(a.darts.findLastIndex(d=>d.id)+1).map(d=>d.hit).filter(x=>x!=='MISS'),dann=l.slice(i+1).find(x=>x.darts.length);
  if(hand.length&&dann&&hand.every((x,k)=>dann.darts[k]?.id&&dann.darts[k].hit===x))z.handUndAutodarts+=hand.length;
  const auto=!roh||gleich(roh,h)||gleich(roh,a.darts.map(d=>vonHandGeaendert.has(d.id)?p.wuerfe[d.id]?.hit??d.hit:d.hit));if(!auto)z.abweichungAutomatisch++;
  if(w){
   // Nach Überwerfen oder Finish zählen weitere Darts nicht. Hat der Tester sie trotzdem eingetragen, fehlt nichts.
   const erster=a.darts.map(d=>d.id&&p.wuerfe[d.id]?.at).filter(Boolean).sort()[0],zuviel=a.ueberworfen||a.gewonnen?Math.min(Math.max(0,w.length-h.length),nachEnde.filter(e=>erster&&e.at>=erster&&(!bis||e.at<bis)).length):0;z.nachEnde+=zuviel;
   z.bestaetigt+=w.length-zuviel;z.fehlend+=Math.max(0,w.length-h.length-zuviel);z.doppelt+=Math.max(0,h.length-w.length);if(r.spielerFalsch)z.falscherSpieler++;if(r.sektorFalsch)z.sektorFalsch++;
   const m=gemeldet(p,a,bis);for(const u of unterschiede(h,w))z[m.has(u.gewertet)?'feldAutodarts':m.has(u.wirklich)?'feldNurBullseye':'feldUnklar']++;
  }
  // Außenwürfe: was Autodarts gemeldet hat, was daraus wurde und was im Archiv steht
  for(const d of a.darts){const s=d.id&&d.hit==='MISS'?sektor(p,d.id):null;if(!s)continue;const roh=p.wuerfe[d.id],g=archiv?.find(x=>x.id===d.id)??null;z.aussen++;z[s.quelle==='widerspruch'?'aussenWiderspruch':s.sektor?'aussenMitSektor':'aussenOhneSektor']++;const gespeichert=archiv?!!g&&(g.sektor??null)===(roh.sektor??null)&&(!g.pos||!roh.pos||Math.hypot(g.pos.x-roh.pos.x,g.pos.y-roh.pos.y)<1):null;if(gespeichert===false)z.sektorNichtGespeichert++;aussen.push({id:d.id,vonAutodarts:roh.sektor??null,position:roh.pos,radius:roh.pos?Math.round(Math.hypot(roh.pos.x,roh.pos.y)*10)/10:null,ausPosition:s.ausPosition??null,anzeige:s.sektor?'M'+s.sektor:'MISS',quelle:s.quelle,...(roh.abpraller?{abpraller:true}:{}),gespeichert,bestaetigt:r?!r.sektorFalsch:null});}
  liste.push({spieler:a.spieler,gewertet:h,wirklich:w,autodarts:roh,automatischGleich:roh?auto:null,...(r?.spielerFalsch?{spielerFalsch:true}:{}),ids:a.darts.map(d=>d.id),fertig:a.fertig});
 });
 const erklaert=new Set(p.ereignisse.filter(e=>e.typ==='wertung'&&e.id).map(e=>e.id));z.ungewertet=Object.keys(p.wuerfe).filter(id=>!ids.has(id)&&!erklaert.has(id)).length;
 const schritte=ZIELE.map(([k,name])=>({id:k,name,stand:!p.ziele[k]?'offen':p.ziele[k].uebersprungen?'übersprungen':p.ziele[k].ok?'bestanden':'Fehler',...(p.ziele[k]?.text?{text:p.ziele[k].text}:{})}));
 const fehler=z.fehlend+z.doppelt+z.falscherSpieler+z.feldNurBullseye+z.feldUnklar+z.abweichungAutomatisch+z.ungewertet+z.doppeltGebucht+z.handUndAutodarts+z.sektorFalsch+z.sektorNichtGespeichert+schritte.filter(s=>s.stand==='Fehler').length+(sicherung&&!sicherung.ok?1:0);
 const ganz=z.bestaetigt>=SOLL&&schritte.every(s=>s.stand!=='offen'&&s.stand!=='übersprungen')&&!l.some(a=>a.fertig&&!antwortVon(p,a));
 return {urteil:fehler?'auffällig':ganz?'bestanden':'unvollständig',zahlen:z,schritte,sicherung,aussen,aufnahmen:liste};
}

// Direkte Korrektur eines angezeigten Darts: wer, welche Aufnahme, was sich ändert. Reine Rechnung, die Anzeige liegt in app.mjs.
import * as W from './wurf-eingang.mjs';
import {neuRechnen} from './zugfolge.mjs';
const name=(l,e)=>l.art==='training'?'':l.namen[e.spieler];
const stand=a=>a.actions??a.session.events;
export const klar=h=>h==='MISS'?'Fehlwurf':h==='SB'?'Bull 25':h==='DB'?'Bull 50':h;
export const klarLang=h=>/^[SDT]/.test(h)&&h.length>1&&h!=='SB'&&h!=='DB'?({S:'Single ',D:'Doppel ',T:'Triple '})[h[0]]+h.slice(1):klar(h);
/** Alle Darts von Menschen, neueste zuerst, mit Spieler, Leg, Aufnahme und Dartnummer. */
export function dartListe(a,anzahl=Infinity){
 const l=W.lage(a),nr=new Map(),aus=[];
 for(const e of l.eintraege){const k=e.spieler+'/'+e.leg,z=nr.get(k)??{zug:-1,n:0};if(z.zug!==e.zug){z.zug=e.zug;z.n++;}nr.set(k,z);
  if(!e.bot)aus.push({aktion:e.aktion,spieler:name(l,e),leg:l.art==='match'||l.art==='team'?e.leg:null,aufnahme:l.art==='training'?null:z.n,dart:e.nr,hit:e.hit,zug:e.zug});}
 return aus.reverse().slice(0,anzahl);
}
export const ort=d=>(d.spieler?d.spieler+' · ':'')+(d.leg?'Leg '+d.leg+' · ':'')+(d.aufnahme?'Aufnahme '+d.aufnahme+' · ':'')+'Dart '+d.dart;
/** Merkmal des Darts: Ändert er sich, während der Dialog offen ist, gilt die alte Vorschau nicht mehr. */
export const merkmal=(a,aktion)=>{const x=stand(a)[aktion];return x?JSON.stringify([a.id??a.session.id,x.hit,stand(a).length]):'';};
const zugVon=(l,aktion)=>{const e=l.eintraege.find(x=>x.aktion===aktion);return e?l.eintraege.filter(x=>x.zug===e.zug&&!x.bot):[];};
const liste=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' und '+x.at(-1);
/** {ok, dart, reste, folgen, streicht, active} oder {ok:false, fehler}. active ist erst nach der Bestätigung zu übernehmen. */
export function vorschau(a,aktion,hit){
 const dart=dartListe(a).find(d=>d.aktion===aktion);if(!dart)return {ok:false,fehler:'Diesen Dart gibt es nicht mehr.'};
 let r;try{r=neuRechnen(a,aktion,hit);}catch(e){return {ok:false,dart,fehler:e.message};}
 const v=W.lage(a),n=W.lage(r.active),folgen=[];
 if(v.art==='training'){
  if(r.gestrichen.length)folgen.push('Die Übung ist damit schon früher zu Ende. '+(r.gestrichen.length===1?'Ein späterer Dart zählt':r.gestrichen.length+' spätere Darts zählen')+' nicht mehr.');
  else if(v.fertig!==n.fertig)folgen.push(n.fertig?'Die Übung ist damit zu Ende.':'Die Übung geht damit weiter.');
  return {ok:true,dart,neu:hit,reste:[],folgen,streicht:r.gestrichen.length,active:r.active};
 }
 const vz=zugVon(v,aktion),nz=zugVon(n,aktion),bust=l=>l.some(e=>e.bust),aus=l=>l.some(e=>e.checkout),wer=dart.spieler;
 if(!bust(vz)&&bust(nz))folgen.push(wer+' überwirft damit. Die Aufnahme zählt nicht.');
 if(bust(vz)&&!bust(nz))folgen.push('Die Aufnahme ist damit nicht mehr überworfen.');
 if(!aus(vz)&&aus(nz))folgen.push('Damit gewinnt '+wer+' '+(n.fertig?'das Spiel':'Leg '+dart.leg)+'.');
 if(aus(vz)&&!aus(nz))folgen.push((v.fertig?'Das Spiel':'Das Leg')+' ist damit nicht mehr gewonnen.');
 if(!aus(vz)&&!aus(nz)&&v.fertig!==n.fertig)folgen.push(n.fertig?'Das Spiel ist damit beendet.':'Das Spiel geht damit weiter.');
 const eigene=r.gestrichen.filter(g=>g.gleicheAufnahme&&!g.bot),andere=r.gestrichen.filter(g=>!g.gleicheAufnahme);
 if(eigene.length)folgen.push(liste(eigene.map(g=>klar(g.hit)))+' danach '+(eigene.length===1?'zählt':'zählen')+' nicht mehr, weil die Aufnahme vorher endet.');
 if(andere.length){const je=new Map();for(const g of andere){const k=v.namen[g.spieler];je.set(k,[...(je.get(k)??[]),g.bot?'eine Aufnahme':klar(g.hit)]);}
  folgen.push('Gestrichen, weil '+(n.fertig?'das Spiel':'das Leg')+' dann schon vorbei war: '+[...je].map(([k,x])=>k+' '+x.join(', ')).join(' · ')+'.');}
 if(r.beendet.length)folgen.push(liste(r.beendet.map(i=>v.namen[i]))+' hätte noch werfen dürfen. Weil danach schon jemand dran war, zählt die Aufnahme mit den geworfenen Darts.');
 const spaeter=(l,l2)=>{const f=l2.eintraege.filter(e=>!e.bot);return l.eintraege.filter(e=>!e.bot&&e.aktion>aktion).some(e=>{const g=f.find(x=>x.zug===e.zug&&x.nr===e.nr&&x.spieler===e.spieler);return g&&g.bust!==e.bust;});};
 if(!r.gestrichen.length&&spaeter(v,n))folgen.push('Auch eine spätere Aufnahme wird dadurch anders gewertet.');
 const bot=l=>l.eintraege.filter(e=>e.bot).map(e=>e.hit).join();
 if(!andere.length&&bot(v)!==bot(n))folgen.push('Der Computer hätte bei diesem Stand anders geworfen. Seine Darts werden neu berechnet.');
 if(!n.fertig)folgen.push(v.idx===n.idx&&v.darts===n.darts&&!v.fertig?'Am Wurf bleibt '+n.name+', Dart '+(n.darts+1)+'.':'Am Wurf ist dann '+n.name+', Dart '+(n.darts+1)+'.');
 return {ok:true,dart,neu:hit,reste:v.namen.map((k,i)=>({name:k,alt:v.reste[i],neu:n.reste[i]})).filter((x,i)=>x.alt!==x.neu||x.name===wer),folgen,streicht:andere.length,active:r.active};
}
/** Felder, die beim Korrigieren am häufigsten gemeint sind: gleiche Zahl in den anderen Ringen, Nachbarn, daneben. */
const RING=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export function naheliegend(hit){
 if(hit==='SB')return ['DB','MISS'];if(hit==='DB')return ['SB','MISS'];if(hit==='MISS')return ['S20','T20','D20','SB','DB'];
 const n=+hit.slice(1),i=RING.indexOf(n),k=hit[0];
 return [...'STD'].filter(x=>x!==k).map(x=>x+n).concat([RING[(i+19)%20],RING[(i+1)%20]].map(x=>k+x),'MISS');
}
/** Freie Eingabe wie „t20“, „20“, „bull“, „50“, „0“, „daneben“. */
export function leseFeld(text){
 const t=String(text).trim().toUpperCase().replace(/\s+/g,'');if(!t)return null;
 if(['0','MISS','FEHL','FEHLWURF','DANEBEN','M','-'].includes(t))return 'MISS';
 if(['25','SB','S25','BULL25','BULL'].includes(t))return 'SB';if(['50','DB','D25','BULL50','BULLSEYE'].includes(t))return 'DB';
 const m=/^(SINGLE|DOPPEL|DOUBLE|TRIPLE|[SDT])?(\d{1,2})$/.exec(t);if(!m||+m[2]<1||+m[2]>20)return null;return (m[1]?.[0]??'S')+ +m[2];
}

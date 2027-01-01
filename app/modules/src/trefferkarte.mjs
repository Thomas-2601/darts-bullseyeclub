// Trefferkarte: Filter, räumliche Kennzahlen, Dichte und Bildausschnitt. Grundlage sind Einträge aus wurfliste() in analyse.mjs.
// Positionen in Millimetern, Mitte = Bull, y nach oben. Ohne gemessene Stelle entsteht nie ein räumlicher Wert.
import {targetCenterMm,BOARD_ORDER} from './miss-analysis.mjs';
import {abstandZumFeld} from './lab-field-distance.mjs';
import {setupAm,wilson} from './training-evidence.mjs';
import {sektorAnStelle} from './aussenwurf.mjs';
export const KARTE_REGELN=Object.freeze({nahMm:10,ausreisserFaktor:3,ausreisserMinMm:30,minPositionen:30,minVersuche:30,zelleMm:10,maxPunkte:1500,rahmenMm:205,rahmenMaxMm:260});
export const KARTE_FILTER=Object.freeze({umfang:'alle',ziel:null,dart:0,feld:null,art:'alle',setup:null,kal:'alle',einheit:null});
export const UMFANG=Object.freeze([['alle','Alle Darts'],['aufnahme','Letzte Aufnahme'],['einheit','Letzte Einheit'],['10','Letzte 10 Darts'],['30','Letzte 30 Darts'],['50','Letzte 50 Darts'],['100','Letzte 100 Darts']]);
const median=a=>{const s=Float64Array.from(a).sort(),n=s.length;return n?n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2:null;};
export const istOrt=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const anteil=(k,n)=>n?100*k/n:null;
const zeit=w=>w.um??w.t;
/** Nach Wurfzeit. Darts ohne eigene Zeit bleiben an ihrer Stelle in der Einheit. */
export function chronologisch(l){
 const e=new Map();l.forEach((w,i)=>{const k=w.partie;(e.get(k)??e.set(k,{t:w.t,i,l:[]}).get(k)).l.push(w);});
 return [...e.values()].sort((a,b)=>String(a.t).localeCompare(String(b.t))||a.i-b.i).flatMap(x=>x.l);
}
const ganzeZahl=z=>/^([1-9]|1\d|20|25)$/.test(z??'');
/** Ziel eines Darts: Feld ('T20') oder ganze Zahl ('20', '25' für Bull). null heißt wirklich unbekannt. */
export const zielVon=w=>w.ziel??(ganzeZahl(w.zielText)?w.zielText:null);
const zahlVon=feld=>/^[SD]B$/.test(feld)?25:/^[SDT]\d/.test(feld)?+feld.slice(1):null;
/** Bei einer ganzen Zahl zählt jeder Ring dieser Zahl. null: Ziel unbekannt. */
export const trifft=w=>w.ziel!=null?w.treffer===true:ganzeZahl(w.zielText)?zahlVon(w.feld)===+w.zielText:null;
export const feldName=w=>w.feld==='MISS'&&w.sektor?'M'+w.sektor:w.feld;
/** Alle Filter gelten gemeinsam. Der Umfang wirkt zuletzt: „Letzte 30 Darts“ sind die letzten 30, die zu den übrigen Filtern passen.
 *  Letzte Aufnahme und letzte Einheit werden vorher bestimmt, sie beschreiben eine Situation. */
export function filtereWuerfe(liste,filter={},{wechsel=[]}={}){
 const f={...KARTE_FILTER,...filter};let l=chronologisch(liste);
 if(f.einheit)l=l.filter(w=>w.partie===f.einheit);
 if(f.umfang==='einheit'||f.umfang==='aufnahme'){const z=l.at(-1);l=z?l.filter(w=>w.partie===z.partie&&(f.umfang==='einheit'||w.leg===z.leg&&w.aufnahme===z.aufnahme)):[];}
 const kal=f.kal==='gleich'?[...l].reverse().find(w=>w.kal)?.kal??null:null;
 l=l.filter(w=>(!f.ziel||zielVon(w)===f.ziel)&&(!f.dart||w.dart===+f.dart)&&(!f.feld||w.feld===f.feld||feldName(w)===f.feld)&&
  (f.art==='alle'||f.art==='aussen'&&w.feld==='MISS'||f.art==='treffer'&&trifft(w)===true||f.art==='fehl'&&trifft(w)===false)&&
  (!f.setup||setupAm(wechsel,zeit(w))===f.setup)&&(f.kal!=='gleich'||kal!=null&&w.kal===kal));
 const n=+f.umfang;return Number.isInteger(n)&&n>0?l.slice(-n):l;
}
/** Lage eines Darts zum eigenen Ziel. Singlefelder und ganze Zahlen haben keinen eindeutigen Mittelpunkt, nur einen Abstand zum Feld. */
export function lageZumZiel(w,ziel=zielVon(w)){
 if(!ziel||!istOrt(w.pos))return null;
 if(ganzeZahl(ziel)){const treffer=zahlVon(w.feld)===+ziel;return {treffer,kante:treffer?null:Math.min(...(ziel==='25'?['SB','DB']:['S','D','T'].map(r=>r+ziel)).map(z=>abstandZumFeld(w.pos,z)))};}
 const m=/^S\d/.test(ziel)?null:targetCenterMm(ziel),treffer=w.feld===ziel;
 return {treffer,kante:treffer?null:abstandZumFeld(w.pos,ziel),...(m?{dx:w.pos.x-m.x,dy:w.pos.y-m.y,mitte:Math.hypot(w.pos.x-m.x,w.pos.y-m.y)}:{})};
}
export const KANTEN=Object.freeze([['bis 2 mm',2],['bis 5 mm',5],['bis 10 mm',10],['bis 20 mm',20],['über 20 mm',Infinity]]);
function gruppe(p,R){
 if(!p.length)return null;
 const x=median(p.map(q=>q.x)),y=median(p.map(q=>q.y)),d=p.map(q=>Math.hypot(q.x-x,q.y-y)),radius=median(d),grenze=Math.max(R.ausreisserMinMm,R.ausreisserFaktor*radius),n=p.length>=5?d.filter(v=>v>grenze).length:0;
 return {n:p.length,x,y,radius,ausreisser:{n,anteil:anteil(n,p.length),grenze}};
}
/** Ein Ziel ohne Mittelpunkt (ganze Zahl oder Single): Lage der Gruppe quer zur Zahl und auf welcher Höhe sie liegt.
 *  quer: positiv im Uhrzeigersinn, also zur nächsten Zahl rechts herum. hoehe: Abstand der Gruppenmitte vom Bull entlang der Zahl. */
function querlage(l,ziel){
 const z=/^S?([1-9]|1\d|20)$/.exec(ziel??'');if(!z)return null;const i=BOARD_ORDER.indexOf(+z[1]),a=i*Math.PI/10,p=l.filter(w=>istOrt(w.pos)).map(w=>w.pos);if(!p.length)return null;
 const nachbar=j=>{const zahl=BOARD_ORDER[(i+j+20)%20];return {zahl,n:l.filter(w=>zahlVon(w.feld)===zahl).length};};
 return {zahl:+z[1],n:p.length,quer:median(p.map(q=>q.x*Math.cos(a)-q.y*Math.sin(a))),hoehe:median(p.map(q=>q.x*Math.sin(a)+q.y*Math.cos(a))),uhr:nachbar(1),gegen:nachbar(-1)};
}
/** Räumliche und zählende Kennzahlen einer Auswahl.
 *  gruppe: um die gemeinsame Mitte der Stellen auf der Scheibe (nur sinnvoll bei einem Ziel). versatz: dieselbe Rechnung relativ zum jeweiligen Zielmittelpunkt. */
export function kartenKennzahlen(l,{regeln={}}={}){
 const R={...KARTE_REGELN,...regeln},ver=l.filter(w=>zielVon(w)!=null),treffer=ver.filter(w=>trifft(w)).length,orte=l.filter(w=>istOrt(w.pos)),lagen=ver.map(w=>lageZumZiel(w)).filter(Boolean),mitMitte=lagen.filter(x=>x.mitte!=null),kanten=lagen.filter(x=>x.kante!=null).map(x=>x.kante);
 const aussen=l.filter(w=>w.feld==='MISS'),sektoren=new Map();for(const w of aussen)if(w.sektor)sektoren.set(w.sektor,(sektoren.get(w.sektor)??0)+1);
 const mitSektor=[...sektoren.values()].reduce((a,b)=>a+b,0),versatz=gruppe(mitMitte.map(x=>({x:x.dx,y:x.dy})),R),ziele=new Set(ver.map(w=>zielVon(w)));
 return {n:l.length,versuche:ver.length,ohneZiel:l.length-ver.length,treffer,quote:anteil(treffer,ver.length),intervall:wilson(treffer,ver.length),positionen:orte.length,ohnePosition:l.length-orte.length,ziele:ziele.size,quer:ziele.size===1&&ver.length===l.length?querlage(l,[...ziele][0]):null,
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
/** Heatmap mit weichen Übergängen. Jeder Dart zählt als kleine Wolke, die Wolken werden addiert.
 *  Jede Stufe ist die kleinste Fläche, in der mindestens dieser Anteil der Darts steckt; n ist darin nachgezählt, nicht geschätzt.
 *  Die Breite der Wolke richtet sich nach Streuung und Anzahl: wenige Darts ergeben keine Scheingenauigkeit, viele kein Rauschen.
 *  l: Einträge mit pos. Ergebnis null unter HEAT.min Darts. einzeln: Darts außerhalb der äußersten Stufe. */
export const HEAT=Object.freeze({min:10,stufen:[.95,.88,.8,.7,.6,.5,.4,.3,.2,.1],schrittMm:4,breiteMm:[7,16],umkreisMm:20});
export function heatFlaechen(l){
 const alle=l.filter(w=>istOrt(w.pos));if(alle.length<HEAT.min)return null;
 const weit=KARTE_REGELN.rahmenMaxMm,innen=w=>Math.max(Math.abs(w.pos.x),Math.abs(w.pos.y))<=weit,nah=alle.filter(innen);if(nah.length<HEAT.min)return null;
 const mx=median(nah.map(w=>w.pos.x)),my=median(nah.map(w=>w.pos.y)),sigma=median(nah.map(w=>Math.hypot(w.pos.x-mx,w.pos.y-my)))/1.177,h=Math.min(HEAT.breiteMm[1],Math.max(HEAT.breiteMm[0],.8*sigma*nah.length**(-1/6)));
 const q=HEAT.schrittMm,rk=Math.ceil(3*h/q),halb=Math.ceil(weit/q)+rk+2,N=2*halb+1,kern=Array.from({length:2*rk+1},(_,i)=>Math.exp(-(((i-rk)*q/h)**2)/2));let g=new Float64Array(N*N);
 const ecke=(p,fn)=>{const u=p.x/q+halb,v=p.y/q+halb,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;fn(j*N+i,(1-a)*(1-b));fn(j*N+i+1,a*(1-b));fn((j+1)*N+i,(1-a)*b);fn((j+1)*N+i+1,a*b);};
 for(const w of nah)ecke(w.pos,(k,a)=>{g[k]+=a;});
 for(const d of [1,N]){const z=new Float64Array(N*N);for(let k=0;k<g.length;k++)if(g[k])for(let i=-rk;i<=rk;i++)z[k+i*d]+=g[k]*kern[i+rk];g=z;}
 const wert=p=>{let s=0;ecke(p,(k,a)=>{s+=g[k]*a;});return s;},werte=new Map(nah.map(w=>[w,wert(w.pos)])),sort=[...werte.values()].sort((a,b)=>b-a),n=alle.length;
 const stufen=[];for(const anteil of HEAT.stufen){const i=Math.ceil(anteil*n)-1;if(i>=sort.length)continue;const ab=sort[i]*(1-1e-9),darts=nah.filter(w=>werte.get(w)>=ab);stufen.push({anteil,n:darts.length,darts,ringe:linien(g,N,ab).map(r=>r.map(([x,y])=>[(x-halb)*q,(y-halb)*q]))});}
 let k=0;for(let i=1;i<g.length;i++)if(g[i]>g[k])k=i;const spitze={x:(k%N-halb)*q,y:(Math.floor(k/N)-halb)*q},r=Math.hypot(spitze.x,spitze.y);
 const ring=r<=6.35?'DB':r<=15.9?'SB':r<99?'innen':r<=107?'T':r<162?'aussen':r<=170?'D':'daneben',drin=new Set(stufen[0]?.darts);
 return {n,breite:h,stufen,einzeln:alle.filter(w=>!drin.has(w)),spitze:{...spitze,zahl:sektorAnStelle(spitze).zahl,ring,n:nah.filter(w=>Math.hypot(w.pos.x-spitze.x,w.pos.y-spitze.y)<=HEAT.umkreisMm).length}};
}
/** Geschlossene Höhenlinien eines Gitters, dessen Rand unter dem Wert liegt. Punkte in Gitterschritten. */
export function linien(g,N,ab){
 const weiter=new Map(),ort=new Map(),pt=(i,j,quer)=>{const a=j*N+i,b=quer?a+1:a+N,k=2*a+(quer?0:1);if(!ort.has(k)){const t=(ab-g[a])/(g[b]-g[a]);ort.set(k,quer?[i+t,j]:[i,j+t]);}return k;};
 // Die Fläche liegt immer links der Linie, deshalb passen Ende und Anfang benachbarter Stücke zusammen.
 for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){
  const k=j*N+i,a=g[k]>=ab,b=g[k+1]>=ab,c=g[k+N+1]>=ab,d=g[k+N]>=ab,m=a+2*b+4*c+8*d;if(!m||m===15)continue;
  const U=()=>pt(i,j,true),R=()=>pt(i+1,j,false),O=()=>pt(i,j+1,true),L=()=>pt(i,j,false),von=(p,z)=>weiter.set(p,z),mitte=(g[k]+g[k+1]+g[k+N]+g[k+N+1])/4>=ab;
  if(m===1)von(U(),L());else if(m===2)von(R(),U());else if(m===3)von(R(),L());else if(m===4)von(O(),R());else if(m===6)von(O(),U());else if(m===7)von(O(),L());else if(m===8)von(L(),O());else if(m===9)von(U(),O());else if(m===11)von(R(),O());else if(m===12)von(L(),R());else if(m===13)von(U(),R());else if(m===14)von(L(),U());
  else if(m===5){if(mitte){von(U(),R());von(O(),L());}else{von(U(),L());von(O(),R());}}else if(mitte){von(L(),U());von(R(),O());}else{von(R(),U());von(L(),O());}
 }
 const ringe=[];while(weiter.size){const start=weiter.keys().next().value,r=[];let k=start;while(weiter.has(k)){r.push(ort.get(k));const z=weiter.get(k);weiter.delete(k);k=z;}if(r.length>2)ringe.push(r);}
 return ringe;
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

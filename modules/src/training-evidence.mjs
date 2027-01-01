// Belege für den persönlichen Coach: je Übung Trefferquote, Streuung und Trend, dazu begründete Empfehlungen.
// Reine Rechenlogik ohne Uhr, Speicher oder Oberfläche. Gezählt werden nur abgeschlossene eigene Übungen mit
// festem Auftrag. Matchwürfe ohne bestätigtes Ziel, Würfe anderer Personen, Computerwürfe und freie Würfe
// kommen hier nie an.
import {calendarDay,shiftDay,completedTraining} from './player-history.mjs';
import {targetCenterMm} from './miss-analysis.mjs';
import {MODES} from './training.mjs';

export const EVIDENZ_REGELN=Object.freeze({
 fensterTage:28,            // aktuelles Fenster gegen gleich langes Vorfenster
 minVersuche:30,minEinheiten:3,      // darunter „Zu wenig Daten“
 minPositionen:30,minPositionEinheiten:3,
 minEinheitenTrend:5,       // je Fenster, für eine Richtungsaussage
 schwelleQuote:5,           // Prozentpunkte
 schwellePunkte:5,          // Punkte je Aufnahme (3 Darts)
 schwelleRadius:.1,         // 10 % Änderung des Radius
 ziehungen:1000,startwert:20261228,  // Bootstrap nach Einheiten, fester Startwert
 mindestBestaetigung:9      // Versuche der bestätigenden Einheit
});
const FEST=new Set(['100-20','100-19','100-18','segment','bull-practice','d16-marathon','d20-marathon']);
const RUNDEN=new Set(['ton-hunt','180-hunt','scoring-consistency','scoring-ladder']);
const CHECKOUT=new Set(['checkout-121','checkout-random','matchdart','finish-170','finish-40','finish-32','checkout-sudden','checkout-streak','pressure-9','catch-40']);
const PUNKTE=new Set(['high-score','count-up','score-race']);
const feldText=t=>typeof t==='number'?(t===25?'Bull (25 und 50)':'Zahl '+t):t==='DB'?'Bull 50':t==='SB'?'Bull 25':t;
const kategorieVon=t=>typeof t==='number'?'scoring':t.startsWith('D')?'doppel':t.startsWith('T')?'scoring':'praezision';
/** Zähler, Nenner und Einheit je Übungs-ID. Mehr ist bei allen Übungen besser. */
export const MASS_BESCHREIBUNG=Object.freeze(Object.fromEntries(Object.keys(MODES).map(m=>[m,
 FEST.has(m)?{zaehler:'Treffer auf das feste Zielfeld',nenner:'geworfene Darts',ausschluss:'abgebrochene Übungen, Einwerfen'}:
 m==='ton-hunt'?{zaehler:'Aufnahmen ab der Schwelle (100 zählt, 99 nicht)',nenner:'abgeschlossene Aufnahmen',ausschluss:'abgebrochene Übungen'}:
 RUNDEN.has(m)?{zaehler:'erfolgreiche Aufnahmen nach Übungsregel',nenner:'abgeschlossene Aufnahmen',ausschluss:'abgebrochene Übungen'}:
 CHECKOUT.has(m)?{zaehler:'erfolgreiche Durchgänge (Rest ausgemacht)',nenner:'Durchgänge im Dartbudget, nicht einzelne Doppelversuche',ausschluss:'abgebrochene Übungen'}:
 PUNKTE.has(m)||m==='scoring-duel'?{zaehler:'erzielte Punkte × 3',nenner:'geworfene Darts',ausschluss:'abgebrochene Übungen'}:
 {zaehler:'Treffer auf das jeweils geforderte Feld',nenner:'geworfene Darts',ausschluss:'abgebrochene Übungen'}])));

/** Messwert einer abgeschlossenen Einheit. key fasst nur gleichartige Aufgaben zusammen. */
export function uebungsMass(session,result){
 const m=session.mode,c=session.config,r=result;
 if(FEST.has(m)){
  const ziel=c.target??(m==='d16-marathon'?'D16':'D20'),t=r.targets[String(ziel)]??{hits:0,attempts:0};
  return {key:'feld|'+ziel,titel:feldText(ziel),kategorie:kategorieVon(ziel),ziel:String(ziel),einheit:'%',zaehler:t.hits,nenner:t.attempts,start:{mode:'segment',options:{target:ziel,limit:30}}};
 }
 if(m==='ton-hunt'||m==='180-hunt'){const s=m==='180-hunt'?180:c.threshold;return {key:'aufnahme|'+s,titel:s+(s===180?'er':'+ je Aufnahme'),kategorie:'scoring',ziel:null,einheit:'%',zaehler:r.score,nenner:r.round,start:{mode:'ton-hunt',options:{threshold:s,rounds:10}}};}
 if(RUNDEN.has(m)){const {rounds,...k}=c;return {key:m+'|'+Object.values(k).join('|'),titel:MODES[m],kategorie:'scoring',ziel:null,einheit:'%',zaehler:r.score,nenner:r.round,start:{mode:m,options:{...k,rounds:10}}};}
 if(CHECKOUT.has(m)){
  const fest=c.min===c.max,eigen=['checkout-121','checkout-sudden','checkout-streak','catch-40'].includes(m)&&!fest,{attempts,streakGoal,...k}=c;
  return {key:eigen?m+'|'+c.min+'-'+c.max+'|'+c.darts:'rest|'+c.min+'-'+c.max+'|'+c.darts,titel:eigen?MODES[m]:'Rest '+(fest?c.min:c.min+' bis '+c.max)+' mit '+c.darts+(c.darts===1?' Dart':' Darts'),kategorie:'checkout',ziel:null,einheit:'%',zaehler:r.successes,nenner:r.attempts,
   start:eigen?{mode:m,options:m==='catch-40'?{}:{...c}}:{mode:'checkout-random',options:{min:k.min,max:k.max,darts:k.darts,attempts:10}}};
 }
 if(PUNKTE.has(m))return {key:m==='score-race'?'punkte|score-race':'punkte|aufnahme',titel:m==='score-race'?MODES[m]:'Punkte je Aufnahme',kategorie:'scoring',ziel:null,einheit:'Punkte',zaehler:3*r.score,nenner:r.darts,start:{mode:m==='score-race'?m:'high-score',options:m==='score-race'?{...c}:{rounds:10}}};
 if(m==='scoring-duel')return {key:'wechsel|'+c.wechsel+'|'+c.ring+'|'+c.a+'-'+c.b,titel:c.a+' gegen '+c.b+(c.wechsel==='dart'?', Wechsel je Dart':''),kategorie:'scoring',ziel:null,einheit:'Punkte',zaehler:3*r.score,nenner:r.darts,wechselnd:true,start:{mode:m,options:{...c}}};
 const {limit,rounds,...k}=c,s=Object.values(r.targets);
 return {key:m+'|'+Object.values(k).join('|'),titel:MODES[m],kategorie:'praezision',ziel:null,einheit:'%',zaehler:s.reduce((a,t)=>a+t.hits,0),nenner:s.reduce((a,t)=>a+t.attempts,0),wechselnd:true,start:{mode:m,options:{...c}}};
}

/** Wilson-Intervall (95 %) für eine Trefferquote, in Prozent. */
export function wilson(k,n,z=1.959964){
 if(!n)return null;
 const p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,h=z/d*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));
 return {von:100*Math.max(0,m-h),bis:100*Math.min(1,m+h)};
}
const median=a=>{const s=Float64Array.from(a).sort(),n=s.length;return n?n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2:null;};
function zufall(s){s>>>=0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
/** Streuung um das eigene Gruppenzentrum (Median x, Median y); der Abstand des Zentrums zum Zielpunkt steht getrennt daneben. */
export function streuung(punkte,ziel){
 if(!punkte.length)return null;
 const zx=median(punkte.map(p=>p.x)),zy=median(punkte.map(p=>p.y)),mitte=/^(D|T)\d+$|^DB$/.test(ziel??'')?targetCenterMm(ziel):null;
 const v=mitte?{x:zx-mitte.x,y:zy-mitte.y}:null;
 return {radius:median(punkte.map(p=>Math.hypot(p.x-zx,p.y-zy))),zentrum:{x:zx,y:zy},versatz:v?{...v,abstand:Math.hypot(v.x,v.y),richtung:[Math.abs(v.y)>=3?(v.y>0?'oben':'unten'):'',Math.abs(v.x)>=3?(v.x>0?'rechts':'links'):''].filter(Boolean).join(' und ')||'mittig'}:null};
}
/** Einheiten je Kalendertag zusammengefasst. */
export const tageAus=l=>{const m=new Map();for(const e of l){const t=m.get(e.day)??{day:e.day,ids:[],punkte:[],zaehler:0,nenner:0};t.ids.push(e.id);for(const p of e.punkte)t.punkte.push({x:p.x,y:p.y});t.zaehler+=e.zaehler;t.nenner+=e.nenner;m.set(e.day,t);}return [...m.values()].sort((a,b)=>a.day.localeCompare(b.day));};
// Der Vergleich der Streuung ist die teuerste Rechnung und wird beim Speichern mehrfach mit denselben Würfen gebraucht.
const gemerkt=new Map();
function merke(key,f){if(gemerkt.has(key))return gemerkt.get(key);const v=f();if(gemerkt.size>=300)gemerkt.delete(gemerkt.keys().next().value);gemerkt.set(key,v);return v;}
const abdruck=l=>l.map(e=>{let x=0,y=0,q=0;for(const p of e.punkte){x+=p.x;y+=p.y;q+=p.x*p.x+3*p.y*p.y;}return e.id+':'+e.punkte.length+':'+x+':'+y+':'+q;}).join('|');
// Differenz aktuell minus vorher: ganze Einheiten mit Zurücklegen ziehen, damit Würfe derselben Einheit zusammenbleiben.
export function bootstrap(a,b,wert,R){
 const rnd=zufall(R.startwert),zieh=l=>Array.from({length:l.length},()=>l[Math.floor(rnd()*l.length)]),d=[];
 for(let i=0;i<R.ziehungen;i++){const x=wert(zieh(a)),y=wert(zieh(b));if(x!=null&&y!=null)d.push(x-y);}
 if(d.length<R.ziehungen*.9)return null;
 const q=(R.alpha??.05)/2;
 d.sort((x,y)=>x-y);return {von:d[Math.floor(q*(d.length-1))],bis:d[Math.ceil((1-q)*(d.length-1))]};
}
/** Dart-Setup zum Zeitpunkt t. wechsel: [{at,id}] aufsteigend. Vor der ersten Angabe gilt das erste Setup, weil kein Wechsel bekannt ist. */
export function setupAm(wechsel,t){const l=[...(wechsel??[])].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));return (l.filter(w=>Date.parse(w.at)<=Date.parse(t)).at(-1)??l[0])?.id??null;}
const quote=l=>{const n=l.reduce((s,e)=>s+e.nenner,0);return n?l.reduce((s,e)=>s+e.zaehler,0)/n:null;};
export function trend(jetzt,vorher,wert,{schwelle,relativ=false,besser=1},R){
 const a=wert(jetzt),b=wert(vorher);
 if(a==null||b==null)return {status:'offen',differenz:null,text:'Noch kein Vergleichszeitraum'};
 const differenz=a-b,genug=jetzt.length>=R.minEinheitenTrend&&vorher.length>=R.minEinheitenTrend;
 if(!genug)return {status:'beschreibend',differenz,fehlendeEinheiten:Math.max(0,R.minEinheitenTrend-jetzt.length)+Math.max(0,R.minEinheitenTrend-vorher.length),text:'Nur beschreibend, zu wenige Einheiten für eine Aussage'};
 const intervall=bootstrap(jetzt,vorher,wert,R),gross=relativ?b!==0&&Math.abs(differenz/b)>=schwelle:Math.abs(differenz)>=schwelle;
 const klar=intervall&&(intervall.von>0||intervall.bis<0)&&gross;
 const status=!klar?'unklar':differenz*besser>0?'verbessert':'verschlechtert';
 return {status,differenz,intervall,text:{unklar:'Keine klare Änderung',verbessert:'Verbessert',verschlechtert:'Verschlechtert'}[status]};
}
/** Alle Kennzahlen je Übung.
 * wuerfe: Zeilen des Wurfarchivs. ziele: {key: Zielwert}. ohne: IDs von Einheiten zum Einwerfen. */
export function uebungsKennzahlen({training=[],wuerfe=[]},{playerId,asOf,timeZone='Europe/Berlin',tage=EVIDENZ_REGELN.fensterTage,ziele={},ohne=[],regeln={},setups=[]}={}){
 const R={...EVIDENZ_REGELN,...regeln};if(![28,56,84].includes(tage))throw new RangeError('Zeitraum');
 const heute=calendarDay(asOf,timeZone),ab=shiftDay(heute,1-tage),vorAb=shiftDay(ab,-tage),raus=new Set(ohne),pos=new Map();
 for(const w of wuerfe){if(w.zurueck||w.spieler!==playerId||w.art!=='training'||!w.sitzung||!w.ziel)continue;const l=pos.get(w.sitzung)??[];l.push(w);pos.set(w.sitzung,l);}
 const gruppen=new Map();
 for(const {session,result,day} of completedTraining(training,{playerId,asOf,timeZone})){
  if(raus.has(session.id))continue;const m=uebungsMass(session,result);if(!m.nenner)continue;
  const g=gruppen.get(m.key)??{...m,einheiten:[]};
  g.einheiten.push({id:session.id,day,zeit:session.endedAt,mode:session.mode,zaehler:m.zaehler,nenner:m.nenner,darts:result.darts,setup:setupAm(setups,session.endedAt),punkte:m.ziel?(pos.get(session.id)??[]).filter(w=>w.ziel===m.ziel&&Number.isFinite(w.pos?.x)&&Number.isFinite(w.pos?.y)).map(w=>({x:w.pos.x,y:w.pos.y,hit:w.hit,kal:w.kal??null})):[]});
  gruppen.set(m.key,g);
 }
 const nutzung={};
 const out=[...gruppen.values()].map(({einheiten,zaehler:_z,nenner:_n,...g})=>{
  const jetzt=einheiten.filter(e=>e.day>=ab),vorher=einheiten.filter(e=>e.day>=vorAb&&e.day<ab),f=g.einheit==='%'?100:1;
  const wert=l=>{const q=quote(l);return q==null?null:f*q;},fenster=l=>{const zaehler=l.reduce((s,e)=>s+e.zaehler,0),nenner=l.reduce((s,e)=>s+e.nenner,0);return {zaehler,nenner,einheiten:l.length,tage:new Set(l.map(e=>e.day)).size,wert:wert(l),intervall:g.einheit==='%'?wilson(zaehler,nenner):null};};
  const aktuell=fenster(jetzt),davor=fenster(vorher),fehlt={versuche:Math.max(0,R.minVersuche-aktuell.nenner),einheiten:Math.max(0,R.minEinheiten-aktuell.einheiten)};
  nutzung[g.kategorie]=(nutzung[g.kategorie]??0)+aktuell.nenner;
  // Streuung: nur gleiche Kalibrierung vergleichen; maßgeblich ist die zuletzt verwendete
  const setup=[...jetzt].reverse().find(e=>e.punkte.length)?.setup??null,gleich=l=>l.filter(e=>(e.setup??null)===setup),alleAlle=jetzt.flatMap(e=>e.punkte),alle=gleich(jetzt).flatMap(e=>e.punkte),kal=alle.at(-1)?.kal??null,mitPos=l=>gleich(l).map(e=>({...e,punkte:e.punkte.filter(p=>p.kal===kal)})).filter(e=>e.punkte.length),jp=mitPos(jetzt),vp=mitPos(vorher),punkte=jp.flatMap(e=>e.punkte);
  const radius=l=>streuung(l.flatMap(e=>e.punkte),g.ziel)?.radius??null;
  const raum=!g.ziel?{status:'nicht-anwendbar',text:'Nicht anwendbar'}:!punkte.length?{status:'fehlt',text:'Position fehlt',n:0,von:aktuell.nenner}:
   {status:punkte.length>=R.minPositionen&&jp.length>=R.minPositionEinheiten?'ok':'wenig',n:punkte.length,von:aktuell.nenner,einheiten:jp.length,andereKalibrierung:alle.length-punkte.length,...(setup?{setup,anderesSetup:alleAlle.length-alle.length}:{}),kal,tage:tageAus(jp),...streuung(punkte,g.ziel),trend:merke([g.ziel,JSON.stringify(R),abdruck(jp),abdruck(vp)].join('#'),()=>trend(jp,vp,radius,{schwelle:R.schwelleRadius,relativ:true,besser:-1},R))};
  const genug=!fehlt.versuche&&!fehlt.einheiten;
  return {...g,aktuell,vorher:davor,genug,fehlt,trend:trend(jetzt,vorher,wert,{schwelle:g.einheit==='%'?R.schwelleQuote:R.schwellePunkte},R),raum,letzte:einheiten.at(-1).zeit,gesamtEinheiten:einheiten.length,ziel_:ziele[g.key]??null,
   _jetzt:jetzt,verlauf:einheiten.slice(-12).map(e=>({id:e.id,day:e.day,wert:f*e.zaehler/e.nenner,zaehler:e.zaehler,nenner:e.nenner}))};
 });
 for(const u of out){
  // Maßstab: vereinbartes Ziel, sonst die eigene belastbare Vorperiode bei belegtem Rückgang
  const l=u._jetzt;delete u._jetzt;const zielwert=u.ziel_;delete u.ziel_;u.zielwert=zielwert;
  const ref=zielwert!=null?{art:'ziel',wert:zielwert}:u.trend.status==='verschlechtert'&&u.vorher.nenner>=R.minVersuche&&u.vorher.einheiten>=R.minEinheiten?{art:'eigene Vorperiode',wert:u.vorher.wert}:null;
  u.massstab=ref;u.luecke=null;u.prioritaet=0;u.bestaetigt=false;
  if(!ref||!u.genug||!(ref.wert>0))continue;
  u.luecke=Math.max(0,ref.wert-u.aktuell.wert);
  const anteil=nutzung[u.kategorie]?u.aktuell.nenner/nutzung[u.kategorie]:null,relativ=u.luecke/ref.wert,nutz=anteil==null?1:.5+.5*anteil,menge=Math.min(1,u.aktuell.nenner/100);
  u.prioritaet=relativ*nutz*menge;u.rechnung={relativ,anteil,nutz,menge,prioritaet:u.prioritaet};
  // Bestätigung: Lücke war ohne die letzte Einheit schon belegt und die letzte, unabhängige Einheit zeigt sie auch
  const vor=l.slice(0,-1),letzte=l.at(-1),n=vor.reduce((s,e)=>s+e.nenner,0),q=x=>(u.einheit==='%'?100:1)*x;
  u.bestaetigt=u.luecke>0&&vor.length>=R.minEinheiten&&n>=R.minVersuche&&q(quote(vor))<ref.wert&&letzte.nenner>=Math.min(R.mindestBestaetigung,u.einheit==='%'&&u.kategorie==='checkout'?5:R.mindestBestaetigung)&&q(letzte.zaehler/letzte.nenner)<ref.wert;
 }
 return {heute,ab,vorAb,tage,timeZone,regeln:R,uebungen:out.sort((a,b)=>b.letzte.localeCompare(a.letzte)||a.key.localeCompare(b.key))};
}
const zahl=(n,d=1)=>n==null?'–':(Math.round(n*10**d)/10**d).toLocaleString('de-DE');
export const wertText=(u,w)=>w==null?'–':zahl(w)+(u.einheit==='%'?' %':' Punkte');
/** Was als Nächstes trainiert werden sollte. Ohne belegte Schwäche kommt eine Messaufgabe. */
export function empfehlungen(k,{nachtestTag=null}={}){
 const alle=k.uebungen,schwach=alle.filter(u=>u.luecke>0).sort((a,b)=>Number(b.bestaetigt)-Number(a.bestaetigt)||b.prioritaet-a.prioritaet||a.key.localeCompare(b.key));
 const nachtest=nachtestTag??shiftDay(k.heute,3),l=[];
 for(const u of schwach.slice(0,3)){
  const m=u.massstab,umfang=u.einheit==='%'?u.aktuell.zaehler+' von '+u.aktuell.nenner+(u.kategorie==='checkout'?' Durchgängen':u.key.startsWith('aufnahme')?' Aufnahmen':' Versuchen'):wertText(u,u.aktuell.wert)+' aus '+u.aktuell.nenner+' Darts';
  l.push({art:u.bestaetigt?'schwerpunkt':'bestaetigen',key:u.key,titel:u.titel,uebung:u.start,kategorie:u.kategorie,nachtest,prioritaet:u.prioritaet,rechnung:u.rechnung,
   text:u.titel+': '+umfang+' ('+wertText(u,u.aktuell.wert)+') in '+u.aktuell.einheiten+' Einheiten seit '+k.ab+'. '+(m.art==='ziel'?'Dein Ziel liegt bei ':'Davor waren es ')+wertText(u,m.wert)+'. '+(u.bestaetigt?'Das ist in einer weiteren Einheit bestätigt.':'Eine weitere unabhängige Einheit soll das erst bestätigen.')});
 }
 return l;
}
const ERSTTEST=[{key:'punkte|aufnahme',titel:'Punkte je Aufnahme',uebung:{mode:'high-score',options:{rounds:10}},kategorie:'scoring'},{key:'feld|D20',titel:'D20',uebung:{mode:'segment',options:{target:'D20',limit:30}},kategorie:'doppel'},{key:'feld|D16',titel:'D16',uebung:{mode:'segment',options:{target:'D16',limit:30}},kategorie:'doppel'}];
/** Fehlende Messungen: Standortbestimmung aus Scoring, D20 und D16, danach angefangene Übungen mit zu wenig Daten. */
export function messaufgaben(k){
 const m=new Map(k.uebungen.map(u=>[u.key,u])),out=[];
 for(const t of ERSTTEST){const u=m.get(t.key);if(u?.genug)continue;const f=u?.fehlt??{versuche:k.regeln.minVersuche,einheiten:k.regeln.minEinheiten};
  out.push({art:'messung',...t,fehlt:f,text:t.titel+': noch '+fehltText(f)+' bis zu einer verlässlichen Auswertung.'});}
 return out.sort((a,b)=>b.fehlt.einheiten-a.fehlt.einheiten);
}
export const fehltText=f=>[f.versuche?f.versuche+(f.versuche===1?' Versuch':' Versuche'):'',f.einheiten?f.einheiten+(f.einheiten===1?' Einheit':' Einheiten'):''].filter(Boolean).join(' und ')||'nichts';
/** Persönliches Tempo aus den letzten zehn Einheiten, einschließlich Ziehen der Darts und Pausen. */
export function tempo(training,{playerId,asOf,timeZone='Europe/Berlin'}){
 const w=completedTraining(training,{playerId,asOf,timeZone}).slice(-10).map(x=>({d:x.result.darts,min:(Date.parse(x.session.endedAt)-Date.parse(x.session.startedAt))/6e4})).filter(x=>x.d>=9&&x.min>=.5&&x.min<=120).map(x=>x.d/x.min);
 return w.length>=3?{dartsProMinute:Math.min(12,Math.max(2,median(w))),geschaetzt:false,einheiten:w.length}:{dartsProMinute:6,geschaetzt:true,einheiten:w.length};
}

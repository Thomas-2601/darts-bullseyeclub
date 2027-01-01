// Trainingsplan, der sich nach jeder abgeschlossenen Einheit anpasst. Reine Funktionen: Plan rein, Plan raus.
// Unangetastet bleiben erledigte und laufende Aufgaben, angeheftete oder getauschte Aufgaben, Eingangs- und Abschlusstest.
import {verteileTag} from './gewichtung.mjs';
import {DOPPEL_FOKUS} from './doppel-analyse.mjs';
import {calendarDay,shiftDay,configKey} from './player-history.mjs';
import {createSession} from './training.mjs';
import {trainingLadders} from './progression-ladder.mjs';
import {uebungsKennzahlen,empfehlungen,messaufgaben,tempo,EVIDENZ_REGELN} from './training-evidence.mjs';
export const AUFTEILUNG=Object.freeze({
 15:[['haupt',8],['transfer',4],['kontrolle',3]],
 20:[['einwerfen',3],['haupt',8],['transfer',6],['kontrolle',3]],
 30:[['einwerfen',4],['haupt',10],['erhalt',6],['transfer',7],['kontrolle',3]],
 45:[['einwerfen',5],['haupt',15],['erhalt',10],['transfer',11],['kontrolle',4]],
 60:[['einwerfen',6],['haupt',20],['erhalt',13],['transfer',16],['kontrolle',5]]
});
export const ZWECK_TEXT=Object.freeze({einwerfen:'Locker einwerfen, zählt nicht für die Auswertung',haupt:'Schwerpunkt',erhalt:'Stärke erhalten',transfer:'Übertrag ins Match',kontrolle:'Kurze Kontrolle, immer gleich aufgebaut'});
const KATEGORIE={scoring:'scoring',doubles:'doppel',checkout:'checkout',precision:'praezision'};
const GRUNDUEBUNG={scoring:{key:'punkte|aufnahme',titel:'Punkte je Aufnahme',uebung:{mode:'high-score',options:{rounds:10}}},doppel:{key:'feld|D20',titel:'D20',uebung:{mode:'segment',options:{target:'D20',limit:30}}},checkout:{key:'rest|40-40|3',titel:'Rest 40 mit 3 Darts',uebung:{mode:'checkout-random',options:{min:40,max:40,darts:3,attempts:10}}},praezision:{key:'feld|20',titel:'Zahl 20',uebung:{mode:'segment',options:{target:20,limit:30}}}};
const HYSTERESE=1.25,VARIATION_TAGE=14,KONTROLL_DARTS=12;
const pruef=(u,o)=>createSession(u.mode,{id:'validation',playerId:o.playerId,startedAt:o.asOf,options:u.options}).config;
/** Umfang einer Übung an die Zeit anpassen. Schwierigkeit und Regeln bleiben gleich. */
export function mitUmfang({mode,options},darts){
 const d=Math.max(9,Math.round(darts/3)*3),o={...options};
 if('limit' in o||mode==='segment'||/marathon|bull-practice|-switch|bed-cycle/.test(mode))o.limit=d;
 else if('attempts' in o||/^checkout|^finish|matchdart|pressure/.test(mode))o.attempts=Math.max(3,Math.min(100,Math.round(d/(o.darts??3))));
 else if('rounds' in o||/score|hunt|consistency|ladder|count-up/.test(mode))o.rounds=Math.max(3,Math.min(100,d/3));
 return {mode,options:o};
}
const zahlVon=key=>+(/^feld\|[SDT]?(\d+)$/.exec(key)?.[1]??0);
/** Andere Aufgabe mit demselben Ziel, wenn sich nach zwei Wochen nichts klar geändert hat. */
export function variante(key,uebung){
 const m=/^feld\|([DT])(\d+)$/.exec(key);
 if(m?.[1]==='D')return {mode:'checkout-random',options:{min:2*m[2],max:2*m[2],darts:3,attempts:10}};
 if(m?.[1]==='T')return {mode:'bed-cycle',options:{segment:+m[2],limit:30}};
 return uebung.mode==='high-score'?{mode:'ton-hunt',options:{threshold:60,rounds:10}}:null;
}
/** Beobachtete Kontrollergebnisse vor und nach einer Übungsart. Keine Aussage über Ursachen. */
export function uebungsWirkung(programme,training,{playerId}){
 const S=new Map(training.filter(s=>s.playerId===playerId).map(s=>[s.id,s])),reihen=new Map(),out=new Map();
 for(const p of programme.filter(p=>p.playerId===playerId))for(const s of p.sessions)for(const b of s.blocks){const x=S.get(p.links[b.id]);if(x&&b.schluessel&&['haupt','kontrolle'].includes(b.zweck)){const l=reihen.get(b.schluessel)??[];l.push({b,x});reihen.set(b.schluessel,l);}}
 for(const [key,l] of reihen){
  l.sort((a,b)=>Date.parse(a.x.endedAt)-Date.parse(b.x.endedAt));let vor=null,dazwischen=[];
  for(const {b,x} of l){
   if(b.zweck==='haupt'){dazwischen.push({art:b.variante?'variante':'grund',darts:x.events.length});continue;}
   const wert=x.result?.targets?.[b.options.target]?100*x.result.targets[b.options.target].hits/x.result.targets[b.options.target].attempts:x.result?.attempts?100*x.result.successes/x.result.attempts:x.result?.darts?3*x.result.score/x.result.darts:null;
   if(wert==null)continue;const arten=new Set(dazwischen.map(d=>d.art));
   if(vor!=null&&arten.size===1){const k=key+'|'+[...arten][0],e=out.get(k)??{schluessel:key,art:[...arten][0],aenderungen:[],darts:[]};e.aenderungen.push(wert-vor);e.darts.push(dazwischen.reduce((n,d)=>n+d.darts,0));out.set(k,e);}
   vor=wert;dazwischen=[];
  }
 }
 return [...out.values()].map(e=>({...e,n:e.aenderungen.length,mittel:e.aenderungen.reduce((a,b)=>a+b,0)/e.aenderungen.length}));
}
export const einwerfenIds=programme=>programme.flatMap(p=>p.sessions.flatMap(s=>s.blocks.filter(b=>b.zweck==='einwerfen'&&p.links[b.id]).map(b=>p.links[b.id])));
/** Was der Plan gerade in den Mittelpunkt stellt. auftrag: laufender persönlicher Auftrag; er bleibt bis zur Kontrolle vorn, solange der Schwerpunkt belegt ist. */
export function bestimme(k,{goal='auto',wunschdoppel=null,bisher=null,index=0,auftrag=null}={}){
 const kat=KATEGORIE[goal]??null,passt=x=>!kat||x.kategorie===kat,emp=empfehlungen(k).filter(passt),fest=emp.filter(e=>e.art==='schwerpunkt');
 const laufend=auftrag&&emp.find(e=>e.key===auftrag.key);if(laufend)return {...laufend,art:'schwerpunkt',stabil:true,text:laufend.text+' Dein persönlicher Auftrag dazu läuft bis zur Kontrolle.'};
 if(fest.length){
  const alt=fest.find(e=>e.key===bisher?.key),neu=fest[0];
  return alt&&neu.key!==alt.key&&neu.prioritaet<HYSTERESE*alt.prioritaet?{...alt,stabil:true}:neu;
 }
 const offen=emp.find(e=>e.art==='bestaetigen');if(offen)return offen;
 const mess=messaufgaben(k).filter(passt);if(mess.length)return mess[index%mess.length];
 if(kat==='doppel'||!kat&&wunschdoppel){const t=wunschdoppel??'D20';return {art:'wunsch',key:'feld|'+t,titel:t,kategorie:'doppel',uebung:{mode:'segment',options:{target:t,limit:30}},text:(wunschdoppel?'Dein Wunschdoppel ':'Dein gewählter Schwerpunkt: ')+t+'. Keine belegte Schwäche.'};}
 const g=kat??['scoring','doppel','checkout'][index%3];return {art:'ausgewogen',kategorie:g,...GRUNDUEBUNG[g],text:'Keine belegte Schwäche. '+GRUNDUEBUNG[g].titel+' hält das Niveau und misst weiter.'};
}
const ZIEL_GOAL={scoring:'scoring',doppel:'doubles',checkout:'checkout'};
/** Trainingstag nach persönlicher Gewichtung: Jeder Block bekommt den Bereich mit dem größten Rückstand auf seinen Anteil.
 *  Innerhalb eines Bereichs gelten dieselben Regeln wie sonst (belegte Schwäche, Messung, Grundübung). Die Kontrolle bleibt immer gleich. */
function planTagGewichtet(k,o){
 const {minuten,dartsProMinute=6,index=0,wunschdoppel=null,bisher=null,nutzeVariante=false,leiter=null,playerId,asOf,nachtest=null,auftrag=null,gewichte}=o,teile=AUFTEILUNG[minuten];
 const fokus=(kat,i=index)=>{let f=bestimme(k,{goal:ZIEL_GOAL[kat],wunschdoppel,bisher:bisher?.kategorie===kat?bisher:null,index:i,auftrag});
  if(kat==='doppel'&&!wunschdoppel&&f.art==='wunsch'){const t=DOPPEL_FOKUS[i%DOPPEL_FOKUS.length];f={...f,key:'feld|'+t,titel:t,uebung:{mode:'segment',options:{target:t,limit:30}},text:t+' ist eines deiner Schwerpunktdoppel. Keine belegte Schwäche.'};}return f;};
 const haupt=[...['scoring','doppel','checkout']].sort((a,b)=>gewichte[b]-gewichte[a])[0],f=auftrag?bestimme(k,{auftrag,wunschdoppel,bisher}):fokus(haupt,0),stufe=id=>leiter?.tracks.find(x=>x.id===id)?.stage,scoring=stufe('scoring')??{mode:'ton-hunt',options:{threshold:30,rounds:10},label:'30+ Punkte je Aufnahme'},rest=stufe('checkout')??{mode:'checkout-random',options:{min:40,max:40,darts:3,attempts:10},label:'Rest 40'},{tag}=verteileTag(gewichte,teile,index,f.kategorie);
 const schwer=kat=>{const x=auftrag&&f.kategorie===kat&&f.stabil?f:fokus(kat),v=nutzeVariante&&x.key===f.key?variante(x.key,x.uebung):null;return {uebung:v??x.uebung,schluessel:x.key,grund:x.text+(v?' Zwei Wochen ohne klare Änderung, deshalb dieselbe Sache mit einer anderen Aufgabe.':''),...(v?{variante:true}:{})};};
 const neben={
  scoring:[()=>({uebung:{mode:'scoring-duel',options:{rounds:20,wechsel:'aufnahme',ring:'triple',a:20,b:19}},grund:'20 und 19 im Wechsel: zeigt am selben Tag, wo du mehr Punkte machst.'}),()=>({uebung:scoring,grund:'Trainingsleiter Scoring: '+scoring.label+'.'}),()=>({uebung:{mode:'segment',options:{target:'T20',limit:30}},schluessel:'feld|T20',grund:'Gezielt auf die T20. Jeder Fehlversuch zeigt, wohin deine Darts gehen.'})],
  doppel:[()=>{const x=fokus('doppel',index+1);return {uebung:x.uebung,schluessel:x.key,grund:x.text};},()=>{const t=zahlVon(fokus('doppel').key)||20;return {uebung:{mode:'checkout-random',options:{min:2*t,max:Math.min(100,Math.max(2*t+8,4*t)),darts:3,attempts:10}},grund:'Reste, bei denen D'+t+' im Match vorkommt, mit festem Dartbudget.'};}],
  checkout:[()=>({uebung:rest,grund:'Trainingsleiter Checkout: '+rest.label+'.'}),()=>({uebung:{mode:'checkout-121',options:{attempts:5}},grund:'Hohe Reste vorbereiten und ausmachen, neun Darts je Versuch.'})]};
 const blocks=teile.map(([zweck,min],j)=>{
  const kat=zweck==='kontrolle'?f.kategorie:tag[zweck],w=zweck==='einwerfen'?{uebung:{mode:'segment',options:{target:20,limit:30}},grund:'Locker auf die 20. Zählt nicht für deine Quoten.'}:zweck==='kontrolle'?{uebung:mitUmfang(f.uebung,KONTROLL_DARTS),schluessel:f.key,fix:true,grund:'Gleicher kurzer Test wie beim letzten Mal. Allein belegt er noch keine Verbesserung.'}:zweck==='haupt'?schwer(kat):neben[kat][(index+j)%neben[kat].length]();
  const u=w.fix?w.uebung:mitUmfang(w.uebung,min*dartsProMinute),config=pruef(u,{playerId,asOf});
  return {mode:u.mode,options:u.options,config,goal:zweck,zweck,estimatedMinutes:min,reason:w.grund,...(zweck==='einwerfen'?{}:{kategorie:kat}),...(w.schluessel?{schluessel:w.schluessel}:{}),...(w.variante?{variante:true}:{})};});
 return {schwerpunkt:{key:f.key,titel:f.titel,art:f.art,kategorie:f.kategorie,text:f.text,...(f.rechnung?{rechnung:f.rechnung}:{}),...(nachtest?{nachtest}:{})},blocks};
}
/** Aufgaben für einen Trainingstag. leiterStufen: zuletzt geplante Stufen, höchstens eine Stufe Unterschied je Entscheidung. */
export function planTag(k,{minuten,dartsProMinute=6,index=0,goal='auto',wunschdoppel=null,bisher=null,nutzeVariante=false,leiter=null,playerId,asOf,nachtest=null,auftrag=null,gewichte=null}){
 const teile=AUFTEILUNG[minuten];if(!teile)throw new RangeError('Trainingsdauer');
 if(gewichte&&goal==='auto')return planTagGewichtet(k,{minuten,dartsProMinute,index,wunschdoppel,bisher,nutzeVariante,leiter,playerId,asOf,nachtest,auftrag,gewichte});
 const f=bestimme(k,{goal,wunschdoppel,bisher,index,auftrag}),t=zahlVon(f.key),andere=nutzeVariante?variante(f.key,f.uebung):null;
 const stufe=id=>leiter?.tracks.find(x=>x.id===id)?.stage,scoring=stufe('scoring')??{mode:'ton-hunt',options:{threshold:30,rounds:10},label:'30+ Punkte je Aufnahme'},rest=stufe('checkout')??{mode:'checkout-random',options:{min:40,max:40,darts:3,attempts:10},label:'Rest 40'};
 const stark=k.uebungen.filter(u=>u.genug&&u.kategorie!==f.kategorie&&!u.luecke&&u.einheit==='%'&&!u.wechselnd).sort((a,b)=>Number(b.trend.status==='verbessert')-Number(a.trend.status==='verbessert')||b.aktuell.wert-a.aktuell.wert)[0];
 const wahl={
  einwerfen:()=>({uebung:{mode:'segment',options:{target:20,limit:30}},grund:'Locker auf die 20. Zählt nicht für deine Quoten.'}),
  haupt:()=>({uebung:andere??f.uebung,schluessel:f.key,grund:f.text+(andere?auftrag?.key===f.key?' Mehrere Kontrollen zeigten keinen klaren Fortschritt, deshalb übst du dasselbe Ziel mit einer anderen Aufgabe.':' Nach zwei Wochen ohne klare Änderung übst du dasselbe Ziel mit einer anderen Aufgabe.':''),...(andere?{variante:true}:{})}),
  erhalt:()=>stark?{uebung:stark.start,schluessel:stark.key,grund:'Deine Stärke '+stark.titel+' in Form halten.'}:f.kategorie==='scoring'?{uebung:GRUNDUEBUNG.doppel.uebung,schluessel:'feld|D20',grund:'Ausgleich zum Scoring.'}:{uebung:scoring,grund:'Trainingsleiter Scoring: '+scoring.label+'.'},
  transfer:()=>f.kategorie==='doppel'&&t?{uebung:{mode:'checkout-random',options:{min:2*t,max:Math.min(100,Math.max(2*t+8,4*t)),darts:3,attempts:10}},grund:'Reste, bei denen D'+t+' im Match vorkommt, mit festem Dartbudget.'}:f.kategorie==='checkout'?{uebung:{mode:'pressure-9',options:{attempts:5}},grund:'Höherer Rest unter festem Dartbudget.'}:{uebung:rest,grund:'Trainingsleiter Checkout: '+rest.label+'.'},
  kontrolle:()=>({uebung:mitUmfang(f.uebung,KONTROLL_DARTS),schluessel:f.key,fix:true,grund:'Gleicher kurzer Test wie beim letzten Mal. Allein belegt er noch keine Verbesserung.'})
 };
 const blocks=teile.map(([zweck,min])=>{const w=wahl[zweck](),u=w.fix?w.uebung:mitUmfang(w.uebung,min*dartsProMinute),config=pruef(u,{playerId,asOf});
  return {mode:u.mode,options:u.options,config,goal:zweck,zweck,estimatedMinutes:min,reason:w.grund,...(w.schluessel?{schluessel:w.schluessel}:{}),...(w.variante?{variante:true}:{})};});
 return {schwerpunkt:{key:f.key,titel:f.titel,art:f.art,kategorie:f.kategorie,text:f.text,...(f.rechnung?{rechnung:f.rechnung}:{}),...(nachtest?{nachtest}:{})},blocks};
}
const fnv=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(36);};
/** Fingerabdruck der Datenbasis. Gleiche Ergebnisse ergeben denselben Wert, egal wie oft sie gelesen werden. */
export const datenbasis=(training,{playerId,ziele={},goal='auto',wunschdoppel=null})=>{const l=training.filter(s=>s.playerId===playerId&&s.endedAt).map(s=>[s.id,s.mode,s.endedAt,s.events.map(e=>e.hit).join(',')]).sort((a,b)=>a[0].localeCompare(b[0]));return l.length+'-'+fnv(JSON.stringify([l,Object.entries(ziele).sort(),goal,wunschdoppel]));};
/** Neue Belege einarbeiten. Gibt immer {program, geaendert, grund, tage} zurück. */
export function aktualisierePlan(program,{training=[],wuerfe=[],programme=[program]},{playerId,asOf,activeBlockId=null,ziele={},erzwinge=false,auftrag=null,setups=[],gewichte=null}={}){
 const nichts=(grund,p=program)=>({program:p,geaendert:false,grund,tage:[]});
 if(program.playerId!==playerId)throw Error('Ungültiger Programmbezug');
 if(!program.dynamisch)return nichts('Automatische Anpassung ist aus.');
 if(program.pause)return nichts('Der Plan ist pausiert.');
 const goal=program.wunschGoal??'auto',wunschdoppel=program.wunschdoppel??null,basis=datenbasis(training,{playerId,ziele,goal,wunschdoppel})+(auftrag?'-'+auftrag.id:'')+(gewichte?'-g'+[gewichte.scoring,gewichte.doppel,gewichte.checkout].join('/'):'');
 if(basis===program.basis&&!erzwinge)return nichts('Keine neuen Ergebnisse.');
 const timeZone=program.timeZone,heute=calendarDay(asOf,timeZone),opt={playerId,asOf,timeZone};
 const k=uebungsKennzahlen({training,wuerfe},{...opt,ziele,ohne:einwerfenIds(programme),setups}),t=tempo(training,opt),leiter=trainingLadders(training,opt),alt=program.schwerpunkt??null;
 const offen=s=>s.phase==='development'&&s.day>=heute&&s.blocks.every(b=>!program.links[b.id]&&b.id!==activeBlockId);
 const probe=planTag(k,{minuten:program.minutes,dartsProMinute:t.dartsProMinute,goal,wunschdoppel,bisher:alt,leiter,auftrag,gewichte,...opt}).schwerpunkt;
 const gleich=alt?.key===probe.key&&alt?.art===probe.art,seit=gleich?alt.seit:heute,u=k.uebungen.find(x=>x.key===probe.key),tageSeit=Math.round((Date.parse(heute)-Date.parse(gleich?alt.varianteSeit??alt.seit:heute))/864e5);
 const wirkung=uebungsWirkung(programme,training,{playerId}).filter(w=>w.schluessel===probe.key&&w.n>=3),besser=wirkung.length===2?[...wirkung].sort((a,b)=>b.mittel-a.mittel)[0].art==='variante':null;
 const mitAuftrag=auftrag?.key===probe.key,wechsel=!mitAuftrag&&probe.art==='schwerpunkt'&&gleich&&tageSeit>=VARIATION_TAGE&&u?.trend.status!=='verbessert',nutzeVariante=mitAuftrag?!!auftrag.variante:besser??(wechsel?!alt.variante:gleich&&!!alt.variante);
 const schwerpunkt={key:probe.key,titel:probe.titel,art:probe.art,text:probe.text,...(gewichte&&probe.kategorie?{kategorie:probe.kategorie}:{}),...(probe.rechnung?{rechnung:probe.rechnung}:{}),seit,...(nutzeVariante?{variante:true}:{}),...(wechsel||alt?.varianteSeit&&gleich?{varianteSeit:wechsel?heute:alt.varianteSeit}:{})};
 const revision=(program.revision??0)+1,tage=[],termine=program.sessions.map(s=>s.day);let index=0;
 const sessions=program.sessions.map(s=>{
  const i=s.phase==='development'?index++:0;if(!offen(s))return s;
  const neu=planTag(k,{minuten:program.minutes,dartsProMinute:t.dartsProMinute,index:i,goal,wunschdoppel,bisher:schwerpunkt,nutzeVariante,leiter,auftrag,gewichte,...opt,nachtest:termine.find(d=>d>s.day)??null}).blocks;
  const belegt=new Set(s.blocks.filter(b=>b.fest).map(b=>b.zweck??b.goal));
  const frei=neu.filter(b=>!belegt.has(b.zweck)),raw=neu.map(b=>s.blocks.find(x=>x.fest&&(x.zweck??x.goal)===b.zweck)??frei.find(x=>x===b)).concat(s.blocks.filter(x=>x.fest&&!neu.some(b=>b.zweck===(x.zweck??x.goal))));
  const kurz=l=>JSON.stringify(l.map(b=>[configKey(b.mode,b.config),b.zweck??null]));
  if(kurz(raw)===kurz(s.blocks))return s;
  tage.push(s.day);return {...s,blocks:raw.map((b,j)=>b.id?b:{id:program.id+':rev'+revision+':'+s.day+':'+j,...b})};
 });
 if(!tage.length)return nichts('Die geplanten Aufgaben passen weiter.',{...program,basis,schwerpunkt});
 const grund=!alt?schwerpunkt.text:gleich?(mitAuftrag&&nutzeVariante&&!alt.variante?'Mehrere Kontrollen ohne belegten Fortschritt bei '+schwerpunkt.titel+': andere Aufgabe mit demselben Ziel.':wechsel?'Zwei Wochen ohne klare Änderung bei '+schwerpunkt.titel+': andere Aufgabe mit demselben Ziel.':'Umfang und Stufen an deine letzten Einheiten angepasst.'):'Vorher '+alt.titel+', jetzt '+schwerpunkt.titel+'. '+schwerpunkt.text;
 const eintrag={revision,at:new Date(asOf).toISOString(),goal:program.goal,previousGoal:program.goal,days:tage,grund,vorher:alt?{key:alt.key,titel:alt.titel}:null,schwerpunkt:{key:schwerpunkt.key,titel:schwerpunkt.titel,art:schwerpunkt.art},basis,
  evidence:k.uebungen.filter(x=>x.genug).slice(0,12).map(x=>({goal:x.kategorie,kind:'training',target:x.titel,attempts:x.aktuell.nenner,pct:x.aktuell.wert})),completedBlocks:Object.keys(program.links).length};
 return {program:{...program,revision,sessions,basis,schwerpunkt,replanHistory:[...(program.replanHistory??[]),eintrag].slice(-200)},geaendert:true,grund,tage};
}
// ---- Eingriffe der spielenden Person ----
const finde=(p,id)=>{const s=p.sessions.find(s=>s.blocks.some(b=>b.id===id));if(!s)throw Error('Übung nicht im Plan');if(p.links[id])throw Error('Erledigte Übungen bleiben unverändert');return {s,b:s.blocks.find(b=>b.id===id)};};
const mitBlock=(p,id,neu)=>({...p,sessions:p.sessions.map(s=>({...s,blocks:s.blocks.map(b=>b.id===id?neu:b)}))});
export function hefteAn(p,id,fest=true){const {b}=finde(p,id),{fest:_,...rest}=b;return mitBlock(p,id,fest?{...rest,fest:true}:rest);}
export function tausche(p,id,uebung,{asOf,dartsProMinute=6}={}){
 const {s,b}=finde(p,id);if(s.phase!=='development')throw Error('Eingangs- und Abschlusstest bleiben gleich, damit der Vergleich stimmt');
 const u=mitUmfang(uebung,b.estimatedMinutes*dartsProMinute),config=pruef(u,{playerId:p.playerId,asOf}),n=(p.tausche??0)+1,{schluessel,variante:_v,...rest}=b;
 return {...mitBlock(p,id,{...rest,id:p.id+':tausch'+n+':'+s.day,mode:u.mode,options:u.options,config,reason:'Von dir gewählt.',fest:true,getauscht:true}),tausche:n};
}
export function verschiebe(p,tag,nach,{asOf}={}){
 const s=p.sessions.find(s=>s.day===tag),heute=calendarDay(asOf,p.timeZone);if(!s)throw Error('Termin nicht gefunden');
 if(s.blocks.some(b=>p.links[b.id]))throw Error('Ein begonnener Termin lässt sich nicht verschieben');
 if(shiftDay(nach,0)<heute)throw Error('Der neue Termin liegt in der Vergangenheit');if(p.sessions.some(x=>x.day===nach))throw Error('An diesem Tag ist schon eine Einheit geplant');
 const sessions=p.sessions.map(x=>x===s?{...x,day:nach,verschobenVon:x.verschobenVon??tag}:x).sort((a,b)=>a.day.localeCompare(b.day)),folge={baseline:0,development:1,retest:2};
 if(sessions.some((x,i)=>i&&folge[x.phase]<folge[sessions[i-1].phase]))throw Error('Eingangstest bleibt am Anfang, Abschlusstest am Ende');
 return {...p,sessions,until:sessions.at(-1).day>p.until?sessions.at(-1).day:p.until};
}
export const pausierePlan=(p,{asOf})=>p.pause?p:{...p,pause:{seit:calendarDay(asOf,p.timeZone)}};
/** Nach der Pause rutschen offene Termine um ganze Wochen nach hinten. Wochentage bleiben, nichts wird gestapelt. */
export function setzePlanFort(p,{asOf}){
 if(!p.pause)return p;const heute=calendarDay(asOf,p.timeZone),{pause,...rest}=p,tage=Math.round((Date.parse(heute)-Date.parse(pause.seit))/864e5),weit=Math.ceil(tage/7)*7;
 const sessions=p.sessions.map(s=>s.day>=pause.seit&&s.blocks.every(b=>!p.links[b.id])?{...s,day:shiftDay(s.day,weit)}:s).sort((a,b)=>a.day.localeCompare(b.day));
 return {...rest,sessions,until:shiftDay(p.until,weit),pausen:[...(p.pausen??[]),{von:pause.seit,bis:heute}]};
}
/** Nächste Aufgabe: heute, sonst der nächste Termin. Verpasstes stapelt sich nicht; nur ein offener Eingangstest wird nachgeholt. */
export function naechsteAufgabe(fortschritt,heute){
 const offen=s=>s.blocks.find(b=>b.status!=='done'&&!b.orphaned),test=fortschritt.sessions.find(s=>s.phase==='baseline'&&s.day<heute&&offen(s));
 const s=test??fortschritt.sessions.find(s=>s.day>=heute&&offen(s));return s?{...offen(s),tag:s.day,phase:s.phase,heute:s.day<=heute}:null;
}

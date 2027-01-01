// Wurfeingang: ein Weg vom Journal der Autodarts-Quelle bis zum gewerteten Dart.
// Der Eingang liegt im selben Datensatz wie der Spielstand (db.wurfEingang). Lesestand, Buchung, offene Klärung und
// Archivauftrag werden deshalb mit einem einzigen Schreibvorgang gesichert. Schlägt er fehl, gilt der alte Stand und
// dasselbe Ereignis wird erneut gelesen. Alles hier ist rein: Datensatz hinein, neuer Datensatz heraus.
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import * as S from './store.mjs';
import * as V from './modes.mjs';
import * as T from './team-match.mjs';
import {neuRechnen,stellePasst} from './zugfolge.mjs';

export const MAX_WARTEND=2000,MAX_GENERATIONEN=1000,NACHHOL_MS=120000;
export const neuerEingang=()=>({version:1,epoch:'',nr:0,erledigt:{},warte:[],zug:null,fall:null,training:null,pause:false,archiv:[]});
export const eingang=db=>db?.wurfEingang?.version===1?db.wurfEingang:neuerEingang();
const mit=(db,g)=>({...db,wurfEingang:g});
export const schluessel=id=>JSON.stringify(['autodarts',id]);
const feldName=x=>x.num===0?'MISS':x.num===25?(x.mult===2?'DB':'SB'):'SDT'[x.mult-1]+x.num;
const treffer=l=>l.map(x=>x.hit);
const gleich=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const beginntMit=(lang,kurz)=>kurz.every((x,i)=>x===lang[i]);

// ---------- Spielstand lesen: gleiche Sicht auf alle Spielarten ----------
// eintraege: jeder Dart mit Aktion, Aufnahme (zug = Index des ersten Darts der Aufnahme), Nummer, Spieler, Treffer und Verweis.
export function lage(a){
 if(!a)return null;
 if(a.kind==='training'){
  const r=M.evaluate(a.session);
  return {art:'training',id:a.session.id,fertig:r.done,spielerId:a.session.playerId,name:'',bot:false,zug:0,darts:r.darts,rest:null,ziel:trainingsZiel(r),spiel:a.einwerfen?'einwerfen':a.session.mode,
   eintraege:a.session.events.map((e,i)=>({aktion:i,zug:0,nr:i+1,spielerId:a.session.playerId,hit:e.hit,ref:null}))};
 }
 const eintraege=[];let vorher=0;
 const sammle=(x,i,m)=>{for(let j=vorher;j<m.log.length;j++){const d=m.log[j],nr=d.dartNo??d.visitDart;eintraege.push({aktion:i,zug:j-nr+1,nr,spieler:d.player,hit:d.hit?.points!==undefined?feldName(d.hit):feldName(d),bot:x.type==='bot',ref:x.cameraEvent??null,bust:!!d.bust,checkout:!!d.checkout,leg:d.leg??1});}vorher=m.log.length;};
 let m,name,idx,rest,ids=a.playerIds,spielerId;
 if(a.kind==='match'){
  m=S.replay(a,sammle);idx=E.currentIndex(m);name=m.players[idx].name;rest=m.players[idx].remaining;spielerId=ids[idx];
  return zusammen('match',a,m,{idx,name,rest,spielerId,bot:!m.finished&&m.players[idx].bot!=null,spiel:String(m.config.mode),leg:m.legNo,ausbullen:E.bullOffDue(m),namen:m.players.map(p=>p.name),reste:m.players.map(p=>p.remaining),spielerVon:e=>ids[e.spieler]},eintraege);
 }
 if(a.kind==='mode'){
  m=V.replayMode(a,sammle);idx=m.turn;const p=m.players[idx];
  return zusammen('mode',a,m,{idx,name:p.name,rest:p.rem??null,spielerId:ids[idx],bot:!m.finished&&p.bot!=null,spiel:a.game,leg:1,ausbullen:false,namen:m.players.map(x=>x.name),reste:m.players.map(x=>x.rem??x.score??x.lives??x.targetIdx??null),spielerVon:e=>ids[e.spieler]},eintraege);
 }
 if(a.kind==='team'){
  const tm=T.replayTeam(a,sammle),t=T.teamView(a);m=tm.match;idx=E.currentIndex(m);
  const idVon=n=>{const k=a.teams.flatMap(x=>x.players).indexOf(n);return ids[k]??null;};
  return zusammen('team',a,m,{idx,name:t.thrower??m.players[idx].name,rest:m.players[idx].remaining,spielerId:t.thrower?idVon(t.thrower):null,bot:false,spiel:'doppel-'+m.config.mode,leg:m.legNo,ausbullen:false,namen:m.players.map(p=>p.name),reste:m.players.map(p=>p.remaining),spielerVon:()=>null},eintraege);
 }
 throw Error('Unbekannte Einheit');
}
function zusammen(art,a,m,x,eintraege){
 for(const e of eintraege)e.spielerId=x.spielerVon(e);
 const {spielerVon,...rest}=x;
 return {art,id:a.id,fertig:m.finished,zug:m.log.length-m.visitDarts,darts:m.visitDarts,eintraege,...rest};
}
function trainingsZiel(r){const t=r.target;return r.rest!=null||t==null?null:String(t);}
const zugDarts=(l,zug)=>l.eintraege.filter(e=>e.zug===zug);
// Wievielte Aufnahme dieses Spielers im Leg ist der Zug? Nur für die Anzeige.
const aufnahmeNr=(l,zug)=>{const e=l.eintraege.find(x=>x.zug===zug),wer=e?.spieler??l.idx,leg=e?.leg??l.leg;return new Set(l.eintraege.filter(x=>x.spieler===wer&&x.leg===leg&&(e?x.zug<=zug:true)).map(x=>x.zug)).size+(e?0:1);};
const letzterMensch=l=>{const e=[...l.eintraege].reverse().find(x=>!x.bot);return e?zugDarts(l,e.zug):[];};
// Aufnahme, die zum Boardstand gehört: die laufende, sonst die zuletzt beendete menschliche.
const boardZug=l=>l.darts?zugDarts(l,l.zug):letzterMensch(l);

// ---------- Spielstand ändern ----------
function buche(a,hit,ref=null,aim=null){
 const x={type:'dart',hit,...(aim?{aim}:{}),...(ref?{cameraEvent:schluessel(ref)}:{})};
 if(a.kind==='match')return S.matchAction(a,x);
 if(a.kind==='mode')return V.modeAction(a,x);
 if(a.kind==='team')return T.teamAction(a,x);
 return {...a,session:M.recordDart(a.session,hit)};
}
function pruefe(a){if(a.kind==='match')S.replay(a);else if(a.kind==='mode')V.replayMode(a);else if(a.kind==='team')T.replayTeam(a);else M.evaluate(a.session);return a;}
function ersetze(a,aktion,hit,ref){
 M.field(hit);
 if(a.kind==='training')return pruefe({...a,session:{...a.session,events:a.session.events.map((e,i)=>i===aktion?{...e,hit}:e)}});
 return pruefe({...a,actions:a.actions.map((x,i)=>i===aktion?{...x,hit,...(ref?{cameraEvent:schluessel(ref)}:{})}:x)});
}
// In der Rückfrage fallen höchstens Darts derselben Aufnahme weg. Mehr streicht nur die direkte Korrektur, dort steht vorher, was.
function sicher(r){if(r.gestrichen.some(g=>!g.gleicheAufnahme&&g.zug!==undefined))throw Error('Danach wurde schon weitergeworfen. Berichtige den Dart direkt im Spiel, dort siehst du alle Folgen.');return r.active;}
// Ändert die Korrektur nur diesen einen Dart, oder verschiebt sich dadurch die Zugfolge (Bust, Finish, anderer Werfer)?
function zugfolgeGleich(a,b){
 const x=lage(a),y=lage(b);
 return x.fertig===y.fertig&&x.zug===y.zug&&x.darts===y.darts&&x.idx===y.idx&&x.leg===y.leg&&x.eintraege.length===y.eintraege.length&&x.eintraege.every((e,i)=>{const f=y.eintraege[i];return e.zug===f.zug&&e.nr===f.nr&&e.spieler===f.spieler&&(!e.bot||e.hit===f.hit);});
}

// ---------- Alte Wurf-IDs in bestätigte Bereiche überführen ----------
// Früher wuchs liveCameraConsumed um einen Eintrag je Dart und sperrte bei 20.000. Jetzt genügt je Quellgeneration die höchste
// verarbeitete Nummer: Alles bis dorthin gilt als erledigt. Einträge der eigenen Kamera bleiben unverändert.
export function migriere(db){
 const alt=db.liveCameraConsumed;if(!Array.isArray(alt)||!alt.length)return db;
 const rest=[],bis={};
 for(const k of alt){
  let v=null;try{v=JSON.parse(k);}catch{}
  const m=Array.isArray(v)&&v[0]==='autodarts'&&typeof v[1]==='string'?/^([^:]+):(\d+)$/.exec(v[1]):null;
  if(m)bis[m[1]]=Math.max(bis[m[1]]??0,Number(m[2]));else rest.push(k);
 }
 if(rest.length===alt.length)return db;
 const g=eingang(db),erledigt={...bis};
 for(const [k,n] of Object.entries(g.erledigt))erledigt[k]=Math.max(erledigt[k]??0,n);
 return {...mit(db,{...g,erledigt:kappe(erledigt)}),liveCameraConsumed:rest};
}
const kappe=o=>{const k=Object.keys(o);return k.length<=MAX_GENERATIONEN?o:Object.fromEntries(k.slice(-MAX_GENERATIONEN).map(x=>[x,o[x]]));};
const istErledigt=(g,id)=>{const [ep,n]=String(id).split(':');return (g.erledigt[ep]??0)>=Number(n);};
function erledige(g,id){const [ep,n]=String(id).split(':');if(!/^\d+$/.test(n??''))return g; // geklärte Darts tragen keine laufende Nummer
 if((g.erledigt[ep]??0)>=Number(n))return g;const {[ep]:alt,...o}=g.erledigt;return {...g,erledigt:kappe({...o,[ep]:Number(n)})};}

// ---------- Empfangen: lückenlos sichern, noch nichts werten ----------
export function empfange(db,{status,events=[]}={},{jetzt=Date.now(),erster=false}={}){
 const g=eingang(db);
 if(!status?.epoch||!status.basis)return db; // Quelle hatte noch keinen Kontakt zu Autodarts
 if(g.epoch===''){return mit(db,{...g,epoch:status.epoch,nr:status.nr});} // allererster Kontakt: Altbestand nie buchen
 const neueGen=status.epoch!==g.epoch,ab=neueGen?0:g.nr;
 const frisch=events.filter(e=>e.nr>ab).map(e=>({...e,epoch:status.epoch}));
 const zusatz=[];
 if(neueGen)zusatz.push({typ:'neustart',id:status.epoch+':start',epoch:status.epoch,aufnahme:status.basis.liste.length?1:0,basis:status.basis.liste,at:status.basis.at});
 const erste=frisch[0]?.nr??status.nr+1;
 if(erste>ab+1)zusatz.push({typ:'klaerung',id:status.epoch+':p'+erste,epoch:status.epoch,grund:'puffer',fehlen:erste-ab-1,vorher:[],jetzt:[],at:new Date(jetzt).toISOString()});
 const alt=frisch.filter(e=>e.typ==='wurf'&&jetzt-Date.parse(e.at)>NACHHOL_MS);
 if(erster&&!neueGen&&alt.length)zusatz.push({typ:'nachholen',id:status.epoch+':n'+alt[0].nr,epoch:status.epoch,bis:alt.at(-1).nr,at:new Date(jetzt).toISOString()});
 if(!zusatz.length&&!frisch.length)return db;
 const platz=MAX_WARTEND-g.warte.length-zusatz.length;
 if(platz<=0)return db; // Eingang voll: nicht weiterlesen. Der Cursor bleibt stehen, nichts geht unbemerkt verloren.
 const nimm=frisch.slice(0,platz),nr=nimm.length<frisch.length?nimm.at(-1).nr:Math.max(status.nr,nimm.at(-1)?.nr??0);
 return mit(db,{...g,epoch:status.epoch,nr,warte:[...g.warte,...zusatz,...nimm]});
}

// ---------- Archivaufträge ----------
// Das Wurfarchiv liegt getrennt vom Spielstand. Aufträge stehen deshalb erst im Eingang und werden dort nach dem
// Übernehmen gestrichen. Doppelt ausgeführt ergeben sie dasselbe.
const auftrag=(g,...x)=>({...g,archiv:[...g.archiv,...x]});
function zeile(ev,l,art,opt,extra={}){
 const gemessen=ev.pos?(opt.position?opt.position(ev.pos):{x:ev.pos.x,y:ev.pos.y}):null;
 // Ein Fehlwurf mitten im Board oder ein Treffer weit daneben ist kein Messwert (etwa ein Abpraller). Die Stelle bleibt nur als Notiz.
 const pos=gemessen&&!M.stelleUnbrauchbar(ev.hit,gemessen)?gemessen:null;
 return {op:'neu',row:{id:ev.id,t:ev.at,hit:ev.hit,...(ev.hit==='MISS'&&M.gueltigerSektor(ev.sektor)?{sektor:ev.sektor}:{}),pos,...(gemessen&&!pos?{posUnklar:gemessen}:{}),...(ev.abpraller?{abpraller:true}:{}),spieler:l?.spielerId??null,art,...(l?{sitzung:l.id,spiel:l.spiel,...(l.leg?{leg:l.leg}:{})}:{}),aufnahme:ev.aufnahme??null,dart:ev.dart??null,...(l?.rest!=null?{rest:l.rest}:{}),...(l?.ziel?{ziel:l.ziel}:{}),...(opt.kalibrierung?{kal:opt.kalibrierung}:{}),quelle:'autodarts',rev:0,...extra}};
}
const frei=(g,ev,art,opt)=>auftrag(erledige(g,ev.id),zeile(ev,null,art,opt));
export function archivAnwenden(rows,auftraege){
 const m=new Map(rows.map(r=>[r.id,r]));
 for(const x of auftraege){
  if(x.op==='neu'){if(!m.has(x.row.id))m.set(x.row.id,x.row);continue;}
  const r=m.get(x.ref);if(!r)continue;
  // Nach einer Berichtigung gilt nur ein Sektor, der zum neuen Feld gemeldet wurde. Der alte beschreibt einen anderen Wurf.
  if(x.op==='korrektur'&&r.hit!==x.hit){const {sektor:_,...ohne}=r;m.set(x.ref,{...ohne,hit:x.hit,...(x.hit==='MISS'&&M.gueltigerSektor(x.sektor)?{sektor:x.sektor}:{}),pos:x.pos!==undefined?(x.pos&&!M.stelleUnbrauchbar(x.hit,x.pos)?x.pos:null):stellePasst(r.pos,x.hit)?r.pos:null,urspruenglich:r.urspruenglich??r.hit,rev:(r.rev??0)+1});}
  if(x.op==='sektor'&&r.hit==='MISS'&&r.sektor!==x.sektor&&M.gueltigerSektor(x.sektor))m.set(x.ref,{...r,sektor:x.sektor,rev:(r.rev??0)+1});
  if(x.op==='zurueck'&&!r.zurueck)m.set(x.ref,{...r,zurueck:true,rev:(r.rev??0)+1});
 }
 return [...m.values()];
}
export const archivErledigt=(db,n)=>{const g=eingang(db);return n&&g.archiv.length?mit(db,{...g,archiv:g.archiv.slice(n)}):db;};

// ---------- Dieselben Darts oder neue? ----------
// Gleiche Felder beweisen nichts: Zwei Spieler können dieselbe Aufnahme werfen. Als schon gewertet gilt ein Dart am Board nur,
// wenn er an derselben Stelle steckt wie beim Werten, oder wenn er während dieses Ausfalls von Hand eingetragen wurde.
// g.brett: was Autodarts zu den letzten gewerteten Darts gemeldet hat. g.alias: weitere Kennungen derselben Darts nach einer Klärung.
export const GLEICHER_DART_MM=3;
const MAX_BRETT=9;
const nah=(a,b)=>a&&b?a.unit===b.unit&&Math.hypot(a.x-b.x,a.y-b.y)<=GLEICHER_DART_MM:null;
const merkeBrett=(g,ref,d,at=d.at)=>({...g,brett:[...(g.brett??[]).filter(x=>x.ref!==ref),{ref,hit:d.hit,...(d.pos?{pos:d.pos}:{}),...(at?{at}:{})}].slice(-MAX_BRETT)});
// In dieser Zeit kann niemand Darts ziehen und neu werfen (gleiche Schwelle wie in der Quelle)
export const KURZE_LUECKE_MS=2500;
const merkeAlias=(g,id,ref)=>!id||id===ref?g:{...g,alias:Object.fromEntries([...Object.entries(g.alias??{}).filter(([k])=>k!==id),[id,ref]].slice(-MAX_BRETT))};
const echteRef=(g,ref)=>g.alias?.[ref]??ref;
const refTraining=(g,l,e)=>g.training?.sitzung===l.id?g.training.refs[e.aktion]??null:null;
const refDart=(g,l,e)=>l.art==='training'?refTraining(g,l,e):e.ref?refVon(e.ref):null;
const vonHand=(g,l,e)=>!e.bot&&!refDart(g,l,e)&&g.ausfall?.sitzung===l.id&&e.aktion>=g.ausfall.aktionen;
// true: nachweislich derselbe Dart. false: nachweislich ein anderer. null: kein Beleg.
function derselbe(g,l,e,d){
 const ref=refDart(g,l,e);if(ref&&d.id&&echteRef(g,d.id)===ref)return true;
 if(!ref)return vonHand(g,l,e)&&e.hit===d.hit?true:null;
 const b=(g.brett??[]).find(x=>x.ref===ref),ort=nah(b?.pos,d.pos);
 if(ort===true)return b.hit===d.hit||e.hit===d.hit?true:null;
 return ort===false||(b&&b.hit!==d.hit)?false:null;
}
// Ein von Hand nachgetragener Fehlwurf steckt nicht im Board und zählt beim Vergleich nur mit, wenn die Anzahl sonst passt.
const amBoard=(g,l,darts,liste)=>darts.length===liste.length?darts:darts.filter(e=>e.hit!=='MISS'||refDart(g,l,e));
// Sind die Darts am Board genau diese schon gewerteten? Ein Fehlwurf ohne Position braucht einen belegten Nachbarn.
function schonGewertet(g,l,zug,liste,at){
 const darts=amBoard(g,l,zug,liste);if(!darts.length||darts.length!==liste.length)return false;
 const r=darts.map((e,i)=>derselbe(g,l,e,liste[i])),zuletzt=Math.max(...darts.map(e=>Date.parse((g.brett??[]).find(b=>b.ref===refDart(g,l,e))?.at??0)));
 if(!r.includes(false)&&gleich(treffer(darts),treffer(liste))&&Math.abs(Date.parse(at)-zuletzt)<=KURZE_LUECKE_MS)return true;
 return r.includes(true)&&r.every((x,i)=>x===true||(x===null&&liste[i].hit==='MISS'&&darts[i].hit==='MISS'));
}
// Darts, die in einer Übung neu am Board stecken: weder schon gemeldet noch während des Ausfalls von Hand eingetragen.
function neueUebungsdarts(g,l,liste){
 const frei=l.eintraege.slice(-MAX_BRETT),paare=[],neu=[];
 for(const d of liste){const i=frei.findIndex(e=>derselbe(g,l,e,d)===true);if(i<0)neu.push(d);else paare.push([frei.splice(i,1)[0],d]);}
 return {neu,paare};
}

const refVon=k=>{try{const v=JSON.parse(k);return v?.[0]==='autodarts'?v[1]:null;}catch{return null;}};
function verweise(a,g){
 const m=new Map();if(!a)return m;
 if(a.kind==='training'){if(g.training?.sitzung===a.session.id)g.training.refs.forEach((r,i)=>{if(r&&a.session.events[i])m.set(r,a.session.events[i].hit);});return m;}
 for(const x of a.actions)if(x.cameraEvent){const r=refVon(x.cameraEvent);if(r)m.set(r,x.hit);}
 return m;
}
// Nach Undo oder Handkorrektur Archiv und Trefferkarte an die gültige Fassung angleichen. Vor jedem Speichern aufrufen.
export function angleichen(vorher,nachher){
 const a=vorher?.active,b=nachher?.active;
 if(!a||!b||a===b||a.kind!==b.kind||(a.id??a.session?.id)!==(b.id??b.session?.id))return nachher;
 const la=a.kind==='training'?a.session.events:a.actions,lb=b.kind==='training'?b.session.events:b.actions;
 if(lb.length>=la.length&&la.every((x,i)=>x===lb[i]))return nachher; // nur angehängt
 let g=eingang(nachher);const alt=verweise(a,eingang(vorher)),ops=[];
 if(b.kind==='training'&&g.training?.sitzung===b.session.id&&g.training.refs.length>lb.length)g={...g,training:{...g.training,refs:g.training.refs.slice(0,lb.length)}};
 const neu=verweise(b,g);
 for(const [r,h] of alt){if(!neu.has(r))ops.push({op:'zurueck',ref:r});else if(neu.get(r)!==h)ops.push({op:'korrektur',ref:r,hit:neu.get(r)});}
 let d=nachher;
 if(b.kind==='match'&&b.positions?.length){
  const l=lage(b),nr=new Map();l.eintraege.forEach((e,i)=>{const r=e.ref&&refVon(e.ref);if(r)nr.set(r,{n:i+1,hit:e.hit});});
  // Passt die gemessene Stelle nicht mehr zum berichtigten Feld, zeigt sie kein Trefferbild mehr. Sie wäre ein falscher Messwert.
  const gilt=(p,x)=>{if(p.hit===x.hit)return {...p,...x};const {unpassend,...q}=p;return {...q,...x,...(stellePasst(p,x.hit)?{}:{unpassend:true})};};
  const anzahl=l.eintraege.length;
  const positions=b.positions.flatMap(p=>p.ref?(nr.has(p.ref)?[gilt(p,nr.get(p.ref))]:[]):p.n<=anzahl?[p]:[]);
  d={...d,active:{...b,positions}};
 }
 return ops.length||g!==eingang(nachher)?mit(d,auftrag(g,...ops)):d;
}

// ---------- Verarbeiten ----------
// opt: modus 'spiel' | 'test' | 'aus' (Handeingabe gewählt), ausbullen, ergaenzen (fehlende Darts nach Entnahme ohne Frage als
// Fehlwurf), ziel (vor dem Wurf gewähltes Feld), position(pos) → mm, kalibrierung.
export function verarbeite(db,opt={}){
 const meldungen=[],bull=[];let d=einheitBeendet(migriere(db)),halt=''; // eine Klärung ohne zugehöriges Spiel darf nichts blockieren
 while(true){
  const g=eingang(d);if(g.fall){halt='klaerung';break;}
  const ev=g.warte[0];if(!ev)break;
  const r=schritt(d,ev,opt,meldungen,bull);
  if(r.halt){halt=r.halt;break;}
  d=r.db;
 }
 return {db:d,meldungen,bull,halt};
}
const weiter=(db,g)=>({db:mit(db,{...g,warte:g.warte.slice(1)})});
const neuerFall=(db,g,ev,grund,l,extra={})=>({db:mit(db,{...g,warte:g.warte.slice(1),fall:{id:ev.id??ev.epoch+':f'+ev.nr,grund,at:ev.at,sitzung:l.id,epoch:ev.epoch,aufnahme:ev.aufnahme??0,ev,...extra}})});
const gebunden=(g,l)=>g.zug?.sitzung===l.id||l.eintraege.some(e=>e.ref&&refVon(e.ref))||(g.training?.sitzung===l.id);

function schritt(db,ev,opt,meldungen,bull){
 let g=eingang(db);if(ev.ref&&g.alias?.[ev.ref])ev={...ev,ref:echteRef(g,ev.ref)};const a=db.active;
 const ruht=opt.modus==='test'?'test':g.pause?'pause':!a?'frei':opt.modus==='aus'?'handeingabe':'';
 if(ev.typ==='wurf'){
  if(istErledigt(g,ev.id))return weiter(db,g); // erneute Zustellung
  if(ruht){meldungen.push({art:'frei',grund:ruht,hit:ev.hit,id:ev.id});return weiter(db,frei(g,ev,ruht,opt));}
  const l=lage(a);
  if(l.fertig){meldungen.push({art:'frei',grund:'nach-spielende',hit:ev.hit,id:ev.id});return weiter(db,frei(g,ev,'nach-spielende',opt));}
  if(a.kind==='match'&&a.inputMode==='visit')return {halt:'aufnahme-modus'};
  if(l.ausbullen||opt.ausbullen){bull.push(ev);return weiter(db,frei(g,ev,'ausbullen',opt));}
  return wurf(db,g,a,l,ev,opt,meldungen);
 }
 if(ev.typ==='korrektur'||ev.typ==='entfernt'){
  if(!ev.ref)return weiter(db,g);
  const l=a?lage(a):null,i=l?stelle(a,g,l,ev.ref):-1,b=(g.brett??[]).find(x=>x.ref===ev.ref);
  if(b&&ev.typ==='korrektur')g=merkeBrett(g,ev.ref,{hit:ev.hit,pos:ev.pos??b.pos},ev.at);
  const op=ev.typ==='korrektur'?{op:'korrektur',ref:ev.ref,hit:ev.hit,...(ev.sektor?{sektor:ev.sektor}:{}),...(ev.pos?{pos:opt.position?opt.position(ev.pos):ev.pos}:{})}:{op:'zurueck',ref:ev.ref};
  if(i<0)return weiter(db,auftrag(g,op)); // freier Wurf oder schon zurückgenommen: nur das Archiv betrifft es
  if(ev.typ==='entfernt')return neuerFall(db,g,ev,'entfernt',l);
  let neu=null;try{neu=ersetze(a,l.eintraege[i].aktion,ev.hit);}catch{}
  const eindeutig=neu&&(a.kind==='training'?i===l.eintraege.length-1:zugfolgeGleich(a,neu));
  if(!eindeutig)return neuerFall(db,g,ev,'korrektur',l);
  meldungen.push({art:'korrigiert',id:ev.ref,von:ev.von,hit:ev.hit,name:nameVon(l,i)});
  const mitOp=mit(db,auftrag(g,op)),d=neuePosition(angleichen(mitOp,{...mitOp,active:neu}),op);
  return weiter(d,eingang(d));
 }
 if(ev.typ==='sektor')return weiter(db,ev.ref?auftrag(g,{op:'sektor',ref:ev.ref,sektor:ev.sektor}):g);
 if(ev.typ==='ausfall'){if(!ruht)meldungen.push({art:'ausfall',dauerMs:ev.dauerMs});return weiter(db,g);}
 if(ruht)return weiter(db,{...g,zug:null});
 const l=lage(a);
 if(l.fertig||opt.ausbullen||l.ausbullen)return weiter(db,{...g,zug:null});
 if(ev.typ==='entnahme'){
  const z=g.zug;
  if(l.art==='training'||!z||z.sitzung!==l.id||z.epoch!==ev.epoch||z.aufnahme!==ev.aufnahme||z.start!==l.zug||!l.darts)return weiter(db,g);
  if(opt.ergaenzen){const r=fuelle(db,l);meldungen.push({art:'ergaenzt',anzahl:r.anzahl,name:l.name});return weiter({...db,active:r.active},{...g,zug:null});}
  return neuerFall(db,g,ev,'unvollstaendig',l);
 }
 if(ev.typ==='unlesbar')return l.bot?weiter(db,g):neuerFall(db,g,ev,'unlesbar',l);
 if(ev.typ==='nachholen')return neuerFall(db,g,ev,'nachholen',l,{bis:ev.bis});
 if(ev.typ==='neustart'){
  if(!gebunden(g,l)&&!l.eintraege.some(e=>vonHand(g,l,e)))return weiter(db,{...g,zug:null,training:g.training});
  if(l.art==='training')return uebungNachLuecke(db,g,ev,l,ev.basis,opt,true);
  const b=boardZug(l);
  if(schonGewertet(g,l,b,ev.basis,ev.at)){const r=verknuepfe(db,g,l,b,ev.basis,ev,opt);return weiter(r.db,r.g);}
  if(!ev.basis.length){
   if(l.darts&&!l.bot&&zugDarts(l,l.zug).some(e=>e.ref))return neuerFall(db,g,ev,'unvollstaendig',l);
   return weiter(db,{...g,zug:null});
  }
  return neuerFall(db,g,ev,'luecke',l,{vorher:[],jetzt:ev.basis,neustart:true});
 }
 if(ev.typ==='klaerung'){
  if(ev.grund==='puffer')return neuerFall(db,g,ev,'puffer',l,{fehlen:ev.fehlen});
  if(l.art==='training')return uebungNachLuecke(db,g,ev,l,ev.jetzt,opt,false);
  const b=boardZug(l);
  if(schonGewertet(g,l,b,ev.jetzt,ev.at)){const r=verknuepfe(db,g,l,b,ev.jetzt,ev,opt);return weiter(r.db,r.g);} // dieselben Darts oder inzwischen von Hand vollständig erfasst
  return neuerFall(db,g,ev,'luecke',l,{vorher:ev.vorher,jetzt:ev.jetzt});
 }
 return weiter(db,g); // unbekannter Eintrag: überspringen statt blockieren
}
// Nennt Autodarts zur Korrektur eine neue Stelle, gilt sie auch im Trefferbild der Partie.
function neuePosition(d,op){
 const a=d.active;if(!op.pos||a?.kind!=='match')return d;
 const n=lage(a).eintraege.findIndex(e=>e.ref===schluessel(op.ref))+1;return n?{...d,active:mitPosition(a,n,op.ref,op.hit,op.pos)}:d;
}
const nameVon=(l,i)=>l.namen?.[l.eintraege[i]?.spieler]??l.name;
function stelle(a,g,l,ref){
 if(a.kind==='training')return g.training?.sitzung===l.id?g.training.refs.indexOf(ref):-1;
 const k=schluessel(ref);return l.eintraege.findIndex(e=>e.ref===k);
}
// Bekannte Darts mit den neuen Kennungen verbinden: automatisch gewertete bekommen einen zweiten Namen, von Hand eingetragene werden bestätigt.
function verknuepfe(db,g,l,zug,liste,ev,opt){
 const darts=amBoard(g,l,zug,liste);let r={db,g};
 darts.forEach((e,i)=>{const d=liste[i],ref=refDart(g,l,e);
  if(ref)r.g=merkeBrett(merkeAlias(r.g,d.id,ref),ref,d,ev.at);
  else if(d.id&&!e.bot)r=koppeln(r.db,r.g,r.db.active,l,e,{id:d.id,at:ev.at,hit:d.hit,sektor:d.sektor,pos:d.pos,epoch:ev.epoch,aufnahme:ev.aufnahme,dart:e.nr},opt);});
 return {db:r.db,g:l.art==='training'?r.g:{...r.g,zug:{sitzung:l.id,epoch:ev.epoch,aufnahme:ev.aufnahme,start:zug[0].zug}}};
}
function uebungNachLuecke(db,g,ev,l,liste,opt,neustart){
 const {neu,paare}=neueUebungsdarts(g,l,liste);
 if(neu.length)return neuerFall(db,g,ev,'luecke',l,{vorher:ev.vorher??[],jetzt:liste,...(neustart?{neustart:true}:{})});
 const r=paare.length?verknuepfe(db,g,l,paare.map(p=>p[0]),paare.map(p=>p[1]),ev,opt):{db,g};return weiter(r.db,{...r.g,zug:null});
}
// Handeingabe während eines Ausfalls: Steht an derselben Stelle schon ein Dart von Hand? In einer Übung ohne Aufnahmen zählt die
// Reihenfolge: Der erste nachgemeldete Dart gehört zur ersten noch unbestätigten Handeingabe.
// Nur Eingaben seit Beginn des Ausfalls kommen in Frage, sonst träfe es eine ältere, unabhängige Aufnahme.
function handDart(g,l,ev){
 if(!ev.nachgeholt||g.ausfall?.sitzung!==l.id)return null;
 if(l.art==='training')return l.eintraege.find(e=>vonHand(g,l,e))??null;
 const z=g.zug,zug=z?.sitzung===l.id&&z.epoch===ev.epoch&&z.aufnahme===ev.aufnahme?zugDarts(l,z.start):boardZug(l);
 const e=zug.find(x=>x.nr===ev.dart);return e&&vonHand(g,l,e)?e:null;
}
// Wurde die Aufnahme während des Ausfalls von Hand beendet, obwohl dieser Dart noch dazugehört? Liefert die Stelle von „Aufnahme beenden“.
function handEnde(db,g,l,ev){
 const z=g.zug;if(!ev.nachgeholt||l.art==='training'||g.ausfall?.sitzung!==l.id||z?.sitzung!==l.id||z.epoch!==ev.epoch||z.aufnahme!==ev.aufnahme)return -1;
 const zug=zugDarts(l,z.start),i=zug.length?zug.at(-1).aktion+1:-1;
 return zug.length===ev.dart-1&&i>=g.ausfall.aktionen&&db.active.actions[i]?.type==='end'?i:-1;
}
// Merkt sich, ab welcher Eingabe die Verbindung fehlte. Jeder neue Ausfall zählt neu, solange keine nachgemeldeten Würfe des alten warten.
export function merkeAusfall(db){
 const a=db.active,g=eingang(db);if(!a)return db;
 const sitzung=a.id??a.session.id,alt=g.ausfall?.sitzung===sitzung?g.ausfall:null;
 if(alt&&(alt.offen!==false||g.fall||g.warte.some(e=>e?.nachgeholt)))return alt?.offen===false?mit(db,{...g,ausfall:{...alt,offen:true}}):db;
 return mit(db,{...g,ausfall:{sitzung,aktionen:(a.actions??a.session.events).length,offen:true}});
}
// Nach jedem Abruf: Ausfall beginnt oder ist vorbei. Ohne je gesehenes Autodarts gibt es nichts zu merken.
export function verbindung(db,status){
 if(!status)return db;const g=eingang(db);
 if(!status.reachable)return status.basis||g.epoch?merkeAusfall(db):db;
 return g.ausfall&&g.ausfall.offen!==false?mit(db,{...g,ausfall:{...g.ausfall,offen:false}}):db;
}
function koppeln(db,g,a,l,e,ev,opt){
 let active=ersetze(a,e.aktion,e.hit,ev.id);const training=l.art==='training';
 const wer=training?{...l,ziel:lage({...a,session:{...a.session,events:a.session.events.slice(0,e.aktion)}}).ziel}:{...l,spielerId:e.spielerId,leg:e.leg??l.leg,rest:null};
 // Zählt der Eintrag von Hand, passt die gemeldete Position nicht zum Feld. Dann lieber keine Position als eine falsche.
 const gewertet={...ev,hit:e.hit,...(e.hit!==ev.hit?{pos:null,sektor:null}:{})};
 let n=auftrag(merkeBrett(erledige(g,ev.id),ev.id,ev),zeile(gewertet,wer,l.art,opt,{nr:training?e.aktion+1:l.eintraege.findIndex(x=>x.aktion===e.aktion)+1}));
 if(training)n={...n,training:{sitzung:l.id,refs:refsMit(n,l,e.aktion,ev.id)}};
 else{
  n={...n,zug:{sitzung:l.id,epoch:ev.epoch,aufnahme:ev.aufnahme,start:e.zug}};
  const pos=n.archiv.at(-1).row.pos;if(l.art==='match'&&pos)active=mitPosition(active,l.eintraege.findIndex(x=>x.aktion===e.aktion)+1,ev.id,e.hit,pos);
 }
 return {db:{...db,active},g:n};
}
const refsMit=(g,l,i,ref)=>{const refs=g.training?.sitzung===l.id?g.training.refs.slice():[];refs[i]=ref;for(let k=0;k<refs.length;k++)refs[k]??=null;return refs;};
const mitPosition=(a,n,ref,hit,pos)=>({...a,positions:[...(a.positions??[]).filter(p=>p.ref!==ref),{n,ref,hit,x:Math.round(pos.x*10)/10,y:Math.round(pos.y*10)/10,src:'ad'}].sort((x,y)=>x.n-y.n)});
function wurf(db,g,a,l,ev,opt,meldungen){
 const z=g.zug?.sitzung===l.id&&g.zug.epoch===ev.epoch?g.zug:null;
 const hand=handDart(g,l,ev);
 if(hand){
  if(hand.hit===ev.hit){const r=koppeln(db,g,a,l,hand,ev,opt);meldungen.push({art:'gekoppelt',id:ev.id,hit:ev.hit,name:nameVon(l,l.eintraege.indexOf(hand))});return weiter(r.db,r.g);}
  return neuerFall(db,g,ev,'doppelt',l);
 }
 if(l.art==='training')return gebucht(db,g,a,l,ev,opt,meldungen);
 if(handEnde(db,g,l,ev)>=0)return neuerFall(db,g,ev,'spaet',l);
 if(z&&z.aufnahme===ev.aufnahme&&z.start!==l.zug){
  if(l.zug>z.start){ // Zug schon beendet (Bust, Finish, von Hand vervollständigt): gehört nicht dem nächsten Werfer
   meldungen.push({art:'nach-zugende',hit:ev.hit,id:ev.id});
   const wer=l.eintraege.find(e=>e.zug===z.start);
   return weiter(db,auftrag(erledige(g,ev.id),zeile(ev,{...l,spielerId:wer?.spielerId??null,rest:null},'nach-zugende',opt)));
  }
  return neuerFall(db,g,ev,'zug-unklar',l);
 }
 if(l.bot)return neuerFall(db,g,ev,'bot-zug',l);
 if(z&&z.aufnahme!==ev.aufnahme&&z.start===l.zug&&l.darts){
  // Neue Aufnahme am Board, obwohl die alte im Spiel noch offen ist. Den Dart nicht dem Falschen geben.
  const halt=neuerFall(db,g,{...ev,id:ev.id+'-z'},'unvollstaendig',l);
  return {db:mit(halt.db,{...eingang(halt.db),warte:g.warte})};
 }
 return gebucht(db,g,a,l,ev,opt,meldungen);
}
function gebucht(db,g,a,l,ev,opt,meldungen,extra={}){
 let active;
 try{active=buche(a,ev.hit,ev.id,l.art==='match'?opt.ziel??null:null);}
 catch(e){return neuerFall(db,g,ev,'nicht-buchbar',l,{fehler:String(e.message).slice(0,200)});}
 const wer=opt.ziel&&l.art==='match'?{...l,ziel:opt.ziel}:l;
 let n=auftrag(merkeBrett(erledige(g,ev.id),ev.id,ev),zeile(ev,wer,l.art,opt,{nr:l.eintraege.length+1,...extra}));
 if(l.art==='training')n={...n,training:{sitzung:l.id,refs:refsMit(n,l,a.session.events.length,ev.id)}};
 else n={...n,zug:{sitzung:l.id,epoch:ev.epoch,aufnahme:ev.aufnahme,start:l.zug}};
 if(!ev.nachgeholt&&n.ausfall?.offen===false)n={...n,ausfall:null};
 const pos=n.archiv.at(-1).row.pos;
 if(l.art==='match'&&pos)active=mitPosition(active,l.eintraege.length+1,ev.id,ev.hit,pos);
 opt.ziel=null; // die Zielwahl gilt für genau einen Dart
 meldungen.push({art:'gebucht',id:ev.id,hit:ev.hit,name:l.name});
 return weiter({...db,active},n);
}
function fuelle(db,l,hits=[]){
 let a=db.active,anzahl=0;
 for(let i=l.darts;i<3;i++){const x=lage(a);if(x.fertig||x.zug!==l.zug)break;a=buche(a,hits[anzahl]??'MISS');anzahl++;}
 return {active:a,anzahl};
}

// ---------- Klärung ----------
export const GRUND_TEXT={
 luecke:'Die Verbindung zu Autodarts war kurz weg. Der Stand am Board passt nicht eindeutig zur Aufnahme im Spiel.',
 unvollstaendig:'Die Darts wurden gezogen, bevor drei Darts erkannt waren.',
 korrektur:'In Autodarts wurde ein Treffer geändert. Das verschiebt die Reihenfolge im Spiel.',
 entfernt:'In Autodarts wurde ein Dart gelöscht.',
 'bot-zug':'Ein Dart kam an, während der Computer dran war.',
 spaet:'Du hast die Aufnahme während der Unterbrechung von Hand beendet. Autodarts meldet jetzt noch einen Dart dazu.',
 doppelt:'Du hast während der Unterbrechung von Hand eingegeben. Autodarts meldet an derselben Stelle einen anderen Treffer.',
 'zug-unklar':'Nach dem Zurücknehmen ist unklar, zu welcher Aufnahme dieser Dart gehört.',
 'nicht-buchbar':'Dieser Dart konnte nicht gewertet werden.',
 puffer:'Zwischen zwei Abfragen kamen mehr Würfe an, als zwischengespeichert werden können. Ein Teil fehlt.',
 nachholen:'Während BullseyeClub geschlossen war, hat Autodarts weitere Würfe erkannt.',
 unlesbar:'Autodarts hat einen Dart erkannt, aber das Feld ist nicht lesbar.'
};
const klartext=h=>h==='MISS'?'Fehlwurf':h;
const liste=x=>x.map(klartext).join(', ');
// Alle Wege, die im aktuellen Stand möglich sind. Jeder liefert den fertigen neuen Datensatz, daraus entsteht die Vorschau.
function wege(db,f,daten={},opt={}){
 const g=eingang(db),a=db.active,l=lage(a),ev=f.ev,out=[];
 const zu=(d=db,x={})=>mit(d,{...eingang(d),fall:null,...x});
 const zugAuf=start=>({sitzung:l.id,epoch:f.epoch,aufnahme:f.aufnahme,start});
 const weg=(id,label,fn)=>out.push({id,label,fn});
 // Geklärte Darts tragen die Kennung des Falls. So lassen auch sie sich zurücknehmen und im Archiv wiederfinden.
 const bookListe=(d,hits)=>{let x=d;hits.forEach((h,i)=>{
  let y=lage(x.active);while(y.bot&&!y.fertig){x={...x,active:x.active.kind==='mode'?V.modeAction(x.active,{type:'bot'}):S.matchAction(x.active,{type:'bot'})};y=lage(x.active);}
  if(y.fertig)throw Error('Das Spiel ist dann schon beendet.');
  const id=h.id??f.id+':'+i,e={id,at:f.at,hit:h.hit,sektor:h.sektor,pos:h.pos,aufnahme:f.aufnahme,dart:y.art==='training'?(f.jetzt?.indexOf(h)??i)+1:y.darts+1};
  let n=auftrag(merkeBrett(eingang(x),id,h,f.at),zeile(e,y,y.art,opt,{geklaert:true,nr:y.eintraege.length+1})),active=buche(x.active,h.hit,id);const pos=n.archiv.at(-1).row.pos;
  if(y.art==='match'&&pos)active=mitPosition(active,y.eintraege.length+1,id,h.hit,pos);
  if(y.art==='training')n={...n,training:{sitzung:l.id,refs:refsMit(n,l,y.darts,id)}};
  x=mit({...x,active},n);});return x;};
 // Schon gewertete Darts, die weiter am Board stecken: ihre neuen Kennungen merken, damit spätere Korrekturen sie finden.
 const verbinde=(darts,liste)=>{const n=Math.min(darts.length,liste.length);if(!n)return db;const r=verknuepfe(db,g,l,darts.slice(0,n),liste.slice(0,n),{at:f.at,epoch:f.epoch,aufnahme:f.aufnahme},opt);return mit(r.db,r.g);};
 const hier=l.art==='training'?[]:zugDarts(l,l.zug),board=l.art==='training'?[]:boardZug(l);
 if(f.grund==='unvollstaendig'){
  const n=3-l.darts;
  weg('uebernehmen',n===1?'Fehlenden Dart übernehmen':'Fehlende Darts übernehmen',()=>zu({...db,active:fuelle(db,l,daten.hits).active},{zug:null}));
  weg('bereits','Aufnahme geht weiter',()=>zu(db,{zug:null}));
 }
 if(f.grund==='luecke'){
  const J=treffer(f.jetzt),H=treffer(hier);
  if(l.art==='training'){
   const {neu,paare}=neueUebungsdarts(g,l,f.jetzt),alleNeu=f.vorher.length&&neu.length===f.jetzt.length&&beginntMit(J,treffer(f.vorher))?f.jetzt.slice(f.vorher.length):null;
   const basis=()=>{const d=verbinde(paare.map(p=>p[0]),paare.map(p=>p[1]));return d;};
   if(alleNeu?.length)weg('uebernehmen',alleNeu.length===1?'Fehlenden Dart übernehmen':'Fehlende Darts übernehmen',()=>zu(bookListe(db,alleNeu)));
   if(alleNeu===null||!paare.length)weg(alleNeu?.length?'neue-aufnahme':'uebernehmen',neu.length===f.jetzt.length?'Neue Aufnahme übernehmen':neu.length===1?'Fehlenden Dart übernehmen':'Fehlende Darts übernehmen',()=>zu(bookListe(basis(),neu)));
  }else{
   if(!hier.length&&J.length)weg('uebernehmen','Neue Aufnahme übernehmen',()=>{const x=bookListe(db,f.jetzt);return zu(x,{zug:zugAuf(boardZug(lage(x.active))[0].zug)});});
   else if(!l.bot&&J.length>H.length&&beginntMit(J,H))weg('uebernehmen',J.length-H.length===1?'Fehlenden Dart übernehmen':'Fehlende Darts übernehmen',()=>zu(bookListe(verbinde(hier,f.jetzt),f.jetzt.slice(H.length)),{zug:zugAuf(l.zug)}));
   if(hier.length&&J.length>=H.length&&!beginntMit(J,H))weg('korrigieren','Treffer korrigieren',()=>{
    let x=db;for(let i=0;i<H.length;i++)if(H[i]!==J[i])x={...x,active:ersetze(x.active,hier[i].aktion,J[i])};
    const y=lage(x.active),offen=y.zug===l.zug&&!y.fertig;if(!offen&&J.length>H.length)throw Error('Mit diesen Treffern endet die Aufnahme früher.');
    return angleichen(db,zu(bookListe(x,f.jetzt.slice(H.length)),{zug:zugAuf(l.zug)}));});
   if(hier.length&&J.length)weg('neue-aufnahme','Neue Aufnahme übernehmen',()=>{const x=bookListe({...db,active:fuelle(db,l).active},f.jetzt),b=boardZug(lage(x.active));return zu(x,{zug:zugAuf(b[0].zug)});});
   // Nach einem Neustart sieht Autodarts die noch steckenden Darts nicht mehr. Ein leeres Board heißt deshalb nicht, dass die Aufnahme zu Ende ist.
   if(hier.length&&!J.length){weg('bereits','Aufnahme geht weiter',()=>zu(verbinde(board,f.jetzt),{zug:null}));weg('uebernehmen','Aufnahme ist zu Ende',()=>zu({...db,active:fuelle(db,l,daten.hits).active},{zug:null}));}
  }
  if(!out.some(o=>o.id==='bereits'))weg('bereits','Bereits erfasst',()=>l.art==='training'?zu(db):zu(verbinde(board,f.jetzt),{zug:board.length&&J.length?zugAuf(board[0].zug):null}));
 }
 if(f.grund==='korrektur'||f.grund==='entfernt'){
  const i=stelle(a,g,l,ev.ref);
  if(i>=0&&f.grund==='korrektur')weg('korrigieren','Treffer korrigieren',()=>angleichen(db,zu({...db,active:sicher(neuRechnen(a,l.eintraege[i].aktion,ev.hit))},{zug:g.zug})));
  if(i>=0&&f.grund==='entfernt')weg('korrigieren','Treffer zurücknehmen',()=>{
   const d=angleichen(db,zu({...db,active:sicher(neuRechnen(a,l.eintraege[i].aktion,null))}));
   const t=eingang(d);return l.art==='training'&&t.training?mit(d,auftrag({...t,training:{...t.training,refs:g.training.refs.filter((_,j)=>j!==i)}},{op:'zurueck',ref:ev.ref})):d;});
  weg('bereits','So lassen',()=>zu(db));
 }
 if(['bot-zug','zug-unklar','nicht-buchbar'].includes(f.grund)){
  if(!l.bot&&!l.fertig)weg('uebernehmen','Für '+(l.name||'dich')+' werten',()=>{const r=gebucht(mit(db,{...g,fall:null,warte:[null,...g.warte]}),{...g,fall:null,warte:[null,...g.warte]},a,l,ev,{...opt},[]);if(eingang(r.db).fall)throw Error(eingang(r.db).fall.fehler||'Nicht möglich');return r.db;});
  weg('verwerfen','Zählt nicht',()=>mit(db,frei({...g,fall:null},ev,'ungeklaert',opt)));
 }
 if(f.grund==='spaet'){
  const i=handEnde(db,g,l,ev);
  if(i>=0)weg('uebernehmen','Dart nachtragen',()=>{
   const teil={...a,actions:a.actions.slice(0,i)},v=lage(teil),r=gebucht({...db,active:teil},{...g,fall:null,warte:[null,...g.warte]},teil,v,ev,{...opt,ziel:null},[]);
   if(eingang(r.db).fall)throw Error('Nicht möglich');
   const offen=lage(r.db.active);let active=r.db.active;
   if(offen.fertig&&a.actions.length>i+1)throw Error('Danach wurde schon weitergespielt.');
   active=pruefe({...active,actions:[...active.actions,...(offen.zug===v.zug&&!offen.fertig?[a.actions[i]]:[]),...a.actions.slice(i+1)]});return {...r.db,active};});
  weg('verwerfen','Zählt nicht',()=>mit(db,frei({...g,fall:null},ev,'ungeklaert',opt)));
 }
 if(f.grund==='doppelt'){
  const e=handDart(g,l,ev);
  if(e){
   weg('korrigieren','Treffer korrigieren',()=>{const neu=ersetze(a,e.aktion,ev.hit),r=koppeln(db,{...g,fall:null},neu,lage(neu),{...e,hit:ev.hit},ev,opt);return mit(r.db,r.g);});
   weg('bereits','Bereits erfasst',()=>{const r=koppeln(db,{...g,fall:null},a,l,e,ev,opt);return mit(r.db,r.g);});
  }
  if(!l.bot&&!l.fertig)weg('uebernehmen','Fehlenden Dart übernehmen',()=>{const w={...g,fall:null,warte:[null,...g.warte]};const r=gebucht(mit(db,w),w,a,l,ev,{...opt},[]);if(eingang(r.db).fall)throw Error('Nicht möglich');return r.db;});
  if(!e)weg('verwerfen','Zählt nicht',()=>mit(db,frei({...g,fall:null},ev,'ungeklaert',opt)));
 }
 if(f.grund==='unlesbar'){
  weg('uebernehmen','Fehlenden Dart übernehmen',()=>zu({...db,active:buche(a,daten.hits?.[0]??'MISS')},{zug:l.art==='training'?g.zug:zugAuf(l.zug)}));
  weg('bereits','Bereits erfasst',()=>zu(db));
 }
 if(f.grund==='puffer')weg('bereits','Der Spielstand stimmt',()=>zu(db,{zug:null}));
 if(f.grund==='nachholen'){
  weg('uebernehmen','Würfe für dieses Spiel übernehmen',()=>zu(db));
  weg('verwerfen','Würfe zählen nicht',()=>{let x={...g,fall:null};const bleibt=[];for(const e of g.warte){if(e.epoch===f.epoch&&e.nr<=f.bis){if(e.typ==='wurf')x=frei(x,e,'ungeklaert',opt);}else bleibt.push(e);}return mit(db,{...x,warte:bleibt,zug:null});});
 }
 return out;
}
const GRUND_EIN_DART=new Set(['bot-zug','zug-unklar','nicht-buchbar']);
const marke=db=>{const a=db.active,g=eingang(db);return a?(a.id??a.session.id)+'/'+(a.actions??a.session.events).length+'/'+(g.fall?.id??''):'';};
function wirkung(vor,nach){
 const a=lage(vor.active),b=lage(nach.active);
 if(b.art==='training')return b.darts===a.darts?'Es bleiben '+b.darts+' Darts in dieser Übung.':'Danach '+b.darts+' Darts in dieser Übung.';
 const teile=a.namen.flatMap((n,i)=>a.reste[i]!==b.reste[i]?[n+': '+a.reste[i]+' → '+b.reste[i]]:[]);
 if(b.fertig)return [...teile,'Das Spiel ist damit beendet.'].join(' · ');
 teile.push((a.zug===b.zug&&a.darts===b.darts&&!teile.length?'Der Spielstand bleibt gleich. ':'')+'Danach: '+b.name+', Dart '+(b.darts+1));
 return teile.join(' · ');
}
// Was die Entscheidung tut, in einem Satz: welche Darts dazukommen, sich ändern oder wegfallen, und für wen.
function satz(vor,nach){
 const a=lage(vor.active),b=lage(nach.active),A=a.eintraege.filter(e=>!e.bot),B=b.eintraege.filter(e=>!e.bot),wer=e=>b.art==='training'?'':b.namen[e.spieler];
 if(B.length<A.length)return 'Nimmt '+(A.length-B.length===1?'einen Dart':A.length-B.length+' Darts')+' zurück.';
 const i=A.findIndex((e,k)=>e.hit!==B[k].hit||e.spieler!==B[k].spieler),teile=[];
 if(i>=0&&A.length===B.length)return 'Ändert '+klartext(A[i].hit)+' zu '+klartext(B[i].hit)+(wer(B[i])?' für '+wer(B[i]):'')+'.';
 const neu=[];for(const e of B.slice(i<0?A.length:i,i<0?undefined:i+B.length-A.length)){const w=wer(e);if(neu.at(-1)?.w===w)neu.at(-1).h.push(e.hit);else neu.push({w,h:[e.hit]});}
 for(const n of neu)teile.push(liste(n.h)+(n.w?' für '+n.w:''));
 return teile.length?'Wertet '+teile.join(' und ')+(b.art==='training'?B.length-A.length===1?' als neuen Versuch':' als neue Versuche':'')+'.':'';
}
const NICHTS={luecke:'Die Darts am Board sind schon gezählt. Es kommt nichts dazu.',doppelt:'Es ist derselbe Dart. Deine Eingabe bleibt.',unvollstaendig:'Es fehlt kein Dart. Die Aufnahme geht weiter.',korrektur:'Deine Wertung bleibt, die Änderung in Autodarts zählt nicht.',entfernt:'Der Dart bleibt gewertet.',unlesbar:'Der Dart ist schon eingetragen.',spaet:'Deine Eingabe bleibt, dieser Dart wird nicht gewertet.'};
const leeresBoard=f=>f.grund==='unvollstaendig'||f.grund==='luecke'&&!f.jetzt.length;
// Würfe, die Autodarts seit der Frage gemeldet hat: Wem gehören sie nach dieser Entscheidung?
function danach(vor,nach,opt,hits){
 const w=eingang(nach).warte.filter(e=>e?.typ==='wurf');if(!w.length)return {db:nach,text:'',warnung:''};
 const n=verarbeite(nach,opt).db,s=satz(nach,n),neu=lage(n.active).eintraege.slice(lage(nach.active).eintraege.length).map(e=>e.hit),von=(hits??[]).filter(h=>h!=='MISS');
 const doppelt=von.length>0&&gleich(von,neu.slice(0,von.length));
 return {db:n,text:s?s.replace(/^Wertet /,'Danach zählen ').replace(/\.$/,', schon von Autodarts gemeldet.'):'',warnung:doppelt?liste(von)+(von.length===1?' zählt':' zählen')+' dann zweimal: einmal von dir eingetragen und einmal von Autodarts. Stecken nur diese Darts, nimm „Aufnahme geht weiter“.':''};
}
// Was der Dialog zeigt. null = nichts offen. Veraltet ist ein Dialog, dessen marke nicht mehr passt.
export function fallAnsicht(db,daten={},opt={}){
 const g=eingang(db),f=g.fall;if(!f||!db.active)return null;
 const l=lage(db.active);if(l.id!==f.sitzung)return null;
 const zug=l.art==='training'?l.eintraege.slice(-3):f.grund==='korrektur'||f.grund==='entfernt'?(()=>{const i=stelle(db.active,g,l,f.ev.ref);return i<0?[]:zugDarts(l,l.eintraege[i].zug);})():boardZug(l);
 const werIdx=l.art==='training'?null:l.darts&&f.grund!=='korrektur'&&f.grund!=='entfernt'?l.idx:zug.length&&f.grund!=='bot-zug'?zug[0].spieler:l.idx,wer=werIdx==null?'':l.namen[werIdx];
 const board=f.grund==='luecke'?treffer(f.jetzt):f.grund==='unvollstaendig'?[]:f.ev?.hit?(f.grund==='korrektur'?zug.map(e=>e.ref===schluessel(f.ev.ref)?f.ev.hit:e.hit):f.grund==='entfernt'?zug.filter(e=>e.ref!==schluessel(f.ev.ref)).map(e=>e.hit):[f.ev.hit]):null;
 const optionen=wege(db,f,daten,opt).map(w=>{let text='',fehler='',was='',warnung='';try{const n=w.fn(),leer=leeresBoard(f)&&l.art!=='training',d=leer?danach(db,n,opt,w.id==='uebernehmen'?daten.hits:null):{db:n,text:'',warnung:''};text=wirkung(db,d.db);was=[satz(db,n)||(leer&&f.grund==='luecke'&&w.id==='bereits'?l.name+' wirft weiter, es kommt nichts dazu. Autodarts sieht nach seinem Neustart die noch steckenden Darts nicht.':NICHTS[f.grund])||'',d.text].filter(Boolean).join(' ');warnung=d.warnung;}catch(e){fehler=String(e.message);}return {id:w.id,label:w.label,was,text,fehler,...(warnung?{warnung}:{})};});
 const neuAmBoard=board&&(f.grund==='luecke'?f.jetzt.map(d=>!zug.some(e=>derselbe(g,l,e,d)===true)):f.grund==='doppelt'||f.grund==='spaet'||GRUND_EIN_DART.has(f.grund)?board.map(()=>true):null);
 return {id:f.id,marke:marke(db),grund:f.grund,text:GRUND_TEXT[f.grund],detail:f.fehler??(f.fehlen?f.fehlen+' Einträge fehlen.':f.grund==='luecke'&&f.jetzt.length&&gleich(treffer(f.jetzt),treffer(zug))?'Dort stecken dieselben Felder wie in der letzten Aufnahme. Ob es neue Darts sind, weißt nur du.':''),hand:!!f.hand,spieler:wer,rest:l.art==='training'?l.rest:l.reste[werIdx],
  leg:l.art==='match'||l.art==='team'?zug[0]?.leg??l.leg:null,aufnahme:l.art==='training'?null:aufnahmeNr(l,zug[0]?.zug??l.zug),dran:l.fertig||l.art==='training'?'':l.name,uebung:l.art==='training',neuAmBoard,
  imSpiel:zug.map(e=>({hit:e.hit,hand:l.art==='training'?vonHand(g,l,e):!e.ref})),board,fehlende:f.grund==='unvollstaendig'?3-l.darts:f.grund==='unlesbar'?1:f.grund==='luecke'&&!f.jetzt.length&&l.art!=='training'?3-l.darts:0,wartend:g.warte.filter(e=>e?.typ==='wurf').length,seitdem:leeresBoard(f)?g.warte.filter(e=>e?.typ==='wurf').map(e=>e.hit):[],optionen};
}
// Genau eine Entscheidung je Fall. Zweiter Klick oder veralteter Dialog ändern nichts.
export function entscheide(db,{id,marke:m,option,daten={}},opt={}){
 const g=eingang(db),f=g.fall;
 if(!f||f.id!==id)return {db,ok:false,grund:'erledigt'};
 if(option==='hand')return {db:mit(db,{...g,fall:{...f,hand:true}}),ok:true};
 if(option==='fertig'&&f.hand)return {db:mit(db,f.ev?.typ==='wurf'?frei({...g,fall:null,zug:null},f.ev,'von-hand-geklaert',opt):{...g,fall:null,zug:null}),ok:true};
 if(m!==undefined&&m!==marke(db))return {db,ok:false,grund:'veraltet'};
 const w=wege(db,f,daten,opt).find(x=>x.id===option);
 if(!w)return {db,ok:false,grund:'veraltet'};
 try{return {db:w.fn(),ok:true};}catch(e){return {db,ok:false,grund:'nicht-moeglich',fehler:String(e.message)};}
}
// Beim Verwerfen oder Speichern einer Einheit: Fall und Zugbezug gehören zu ihr und enden mit ihr. Wartende Würfe bleiben als freie Würfe erhalten.
export function einheitBeendet(db){
 const g=db?.wurfEingang;if(!g)return db;
 const a=db.active,id=a?(a.id??a.session?.id):null;
 if((g.fall&&g.fall.sitzung!==id)||(g.zug&&g.zug.sitzung!==id)||(g.training&&g.training.sitzung!==id)){
  let n={...g};
  if(n.fall&&n.fall.sitzung!==id){if(n.fall.ev?.typ==='wurf')n=frei(n,n.fall.ev,'ungeklaert',{});n={...n,fall:null};for(const e of n.warte)if(e.typ==='wurf'&&!istErledigt(n,e.id))n=frei(n,e,'ungeklaert',{});n={...n,warte:[]};}
  if(n.zug&&n.zug.sitzung!==id)n={...n,zug:null};
  if(n.training&&n.training.sitzung!==id)n={...n,training:null};
  return mit(db,n);
 }
 return db;
}
// Nach dem Einspielen einer Sicherung: Der Lesestand gehört zur laufenden Quelle, nicht zur Sicherung. Offene Klärung und Archivaufträge kommen aus der Sicherung.
export function nachWiederherstellung(jetzt,neu){
 if(!jetzt?.wurfEingang&&!neu?.wurfEingang)return neu;
 const a=eingang(jetzt),b=eingang(neu),erledigt={...b.erledigt};
 for(const [k,n] of Object.entries(a.erledigt))erledigt[k]=Math.max(erledigt[k]??0,n);
 return mit(neu,{...b,epoch:a.epoch,nr:a.nr,erledigt,zug:null});
}
export function pruefeEingang(g){
 if(g===undefined)return;
 const ok=g&&g.version===1&&typeof g.epoch==='string'&&Number.isInteger(g.nr)&&g.erledigt&&typeof g.erledigt==='object'&&Array.isArray(g.warte)&&g.warte.length<=MAX_WARTEND+10&&Array.isArray(g.archiv)&&g.archiv.length<=20000&&(g.fall===null||(typeof g.fall?.id==='string'&&Object.hasOwn(GRUND_TEXT,g.fall.grund)));
 if(!ok)throw Error('Ungültiger Wurfeingang.');
}
export const pausiere=(db,an)=>mit(db,{...eingang(db),pause:!!an,...(an?{zug:null}:{})});

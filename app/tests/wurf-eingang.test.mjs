// Etappe 1.2: Vom Board bis zum Spielstand. Die echte Quelle (mit steuerbarer Uhr) speist den echten Eingang,
// gespeichert wird über die echte Sitzung (openLocalSession). Nummern A01–A18 wie in der Prüfmatrix.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as V from '../web/modes.mjs';
import * as T from '../web/team-match.mjs';
import * as R from '../web/release-safety.mjs';
import * as F from '../web/full-backup.mjs';
import * as M from '../modules/src/index.mjs';
import * as W from '../web/wurf-eingang.mjs';
import {createAutodartsSource} from '../tools/autodarts-source.mjs';

const NETZ='NETZ',PO={T20:[1,103],S20:[2,130],S5:[-35,125],D16:[-140,-90],T19:[-32,-98],S1:[40,120],S19:[-40,-120],D20:[0,166],S6:[135,3],D18:[137,95]};
const D=(hit,i=0)=>({segment:{name:hit==='MISS'?'Outside':hit},...(PO[hit]?{coords:{x:PO[hit][0]+i*5,y:PO[hit][1]}}:{})});
const spieler=(...n)=>({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:n,seed:7});
const mensch=name=>({name,bot:null});
const match=(o={},ids=['ich','v'],pl=[mensch('Anna'),mensch('Ben')])=>S.newMatch({...spieler(...pl),...o},ids);
// Prüfstand: eine Quelle, ein Speicher, beliebig viele Neustarts von App oder Quelle.
class Stand{
 constructor(active=null,opt={}){this.t=1_700_000_000_000;this.liste=[];this.opt=opt;this.speicher=new Map();this.meldungen=[];this.bull=[];
  this.speicher.set(S.KEY,JSON.stringify({...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'}],active}));this.quelle();this.app();}
 quelle(o={}){this.src=createAutodartsSource({uhr:()=>this.t,interval:1e9,...o,fetcher:async()=>{if(this.liste===NETZ)throw Error('netz');return {ok:true,json:async()=>({status:'Throw',throws:this.liste})};}});}
 app(){this.voll=false;const sp={getItem:k=>this.speicher.get(k)??null,setItem:(k,v)=>{if(this.voll){const e=new Error('voll');e.name='QuotaExceededError';throw e;}this.speicher.set(k,v);}};
  this.sitzung=R.openLocalSession(sp);this.db=this.sitzung.initial;this.erster=true;this.rows=[];}
 speichere(n){n=W.angleichen(this.db,n);this.db=this.sitzung.commit(n);}
 lies(){const g=W.eingang(this.db),st=this.src.status();return {status:st,events:this.src.journal(st.epoch===g.epoch?g.nr:0)};}
 nimm(feed=this.lies()){
  let n=W.empfange(this.db,feed,{jetzt:this.t,erster:this.erster});this.erster=false;
  if(!feed.status.reachable&&feed.status.basis)n=W.merkeAusfall(n);
  const r=W.verarbeite(n,{modus:'spiel',...this.opt});
  if(r.db!==this.db)this.speichere(r.db);
  this.meldungen.push(...r.meldungen);this.bull.push(...r.bull);return r;}
 async board(liste,ms=700){this.t+=ms;this.liste=liste===NETZ?NETZ:liste.map((x,i)=>typeof x==='string'?D(x,i):x);await this.src.pollOnce();return this.nimm();}
 hand(hit){this.speichere({...this.db,active:S.matchAction(this.db.active,{type:'dart',hit})});}
 undo(){this.speichere({...this.db,active:S.undoAction(this.db.active)});}
 ansicht(d){return W.fallAnsicht(this.db,d,this.opt);}
 waehle(option,daten,v=this.ansicht(daten)){const r=W.entscheide(this.db,{id:v.id,marke:v.marke,option,daten},this.opt);if(r.ok)this.speichere(r.db);if(r.ok)this.nimm();return r;}
 archiv(){const g=W.eingang(this.db);this.rows=W.archivAnwenden(this.rows,g.archiv);return this.rows;}
 get m(){return S.replay(this.db.active);}
 get rest(){return this.m.players.map(p=>p.remaining);}
 get treffer(){return this.m.log.map(d=>d.hit.label==='Fehl'?'MISS':d.hit.label);}
}
const start=async(a,o)=>{const s=new Stand(a,o);await s.board([]);return s;};

test('A01 Erststart mit zwei steckenden Darts: null Buchungen, danach zählt nur der neue Dart',async()=>{
 const s=new Stand(match());await s.board(['T20','S5']);await s.board(['T20','S5']);assert.equal(s.m.log.length,0);
 await s.board(['T20','S5','D16']);assert.deepEqual(s.treffer,['D16']);
});
test('A02 Abruffehler mitten in der Aufnahme: 97 Punkte, 404 Rest, ein Spielerwechsel',async()=>{
 const s=await start(match());await s.board(['T20']);await s.board(NETZ);await s.board(['T20','S5']);await s.board(['T20','S5','D16']);
 assert.deepEqual(s.rest,[404,501]);assert.equal(s.m.log.length,3);assert.equal(s.m.visits.length,1);assert.equal(s.m.turn,1);
});
test('A03 dieselbe Nachricht mehrfach und verspätet: ein Dart, ein Archiveintrag',async()=>{
 const s=await start(match());s.liste=[D('T20')];await s.src.pollOnce();const feed=s.lies();
 s.nimm(feed);s.nimm(feed);s.nimm({...feed,status:{...feed.status}});assert.deepEqual(s.rest,[441,501]);assert.equal(s.archiv().length,1);
 // Auch wenn der Lesestand verloren ginge: die bestätigte Nummer schützt.
 s.speichere({...s.db,wurfEingang:{...s.db.wurfEingang,nr:0}});s.nimm(feed);assert.deepEqual(s.rest,[441,501]);assert.equal(s.archiv().length,1);
});
test('A04 drei echte T20: 180 Punkte, 321 Rest',async()=>{
 const s=await start(match());await s.board(['T20']);await s.board(['T20','T20']);await s.board(['T20','T20','T20']);
 assert.equal(s.rest[0],321);assert.equal(s.archiv().length,3);assert.deepEqual(s.rows.map(r=>r.dart),[1,2,3]);
 const b=await start(match());await b.board(['T20','T20','T20']);assert.equal(b.rest[0],321,'auch als Stapel');
});
test('A05 Korrektur S20 zu T20: ein Dart, 441 Rest, Archiv folgt mit Verweis',async()=>{
 const s=await start(match());await s.board(['S20']);await s.board(['T20']);
 assert.deepEqual(s.rest,[441,501]);assert.equal(s.m.log.length,1);const [r]=s.archiv();assert.equal(r.hit,'T20');assert.equal(r.urspruenglich,'S20');assert.equal(r.rev,1);
 assert.deepEqual(s.db.active.positions.map(p=>p.hit),['T20']);assert.equal(W.eingang(s.db).fall,null);
});
test('A05b Korrektur mit Folge für die Zugfolge wird gefragt, Vorschau nennt die Wirkung',async()=>{
 const s=await start(match({mode:101}));for(const h of ['T20','S1'])await s.board(s.liste.map((x,i)=>x).concat([D(h,s.liste.length)]));
 await s.board([D('T20',0),D('S1',1),D('S20',2)]);assert.deepEqual(s.rest,[20,101]);await s.board([]);await s.board(['S5']);
 // Der dritte Dart war D20: Damit wäre das Spiel längst aus.
 const ref=s.src.since(0)[2].id;const g=W.eingang(s.db);
 s.speichere({...s.db,wurfEingang:{...g,warte:[{typ:'korrektur',nr:g.nr+1,epoch:g.epoch,ref,von:'S20',hit:'D20',at:new Date(s.t).toISOString()}]}});s.nimm();
 const v=s.ansicht();assert.equal(v.grund,'korrektur');assert.deepEqual(s.rest,[20,96]);
 const o=v.optionen.find(x=>x.id==='korrigieren');assert.ok(o.fehler,'Folgedarts nach dem Finish sind nicht spielbar: '+JSON.stringify(o));
 const vorher=JSON.stringify(s.db);assert.equal(s.waehle('korrigieren').grund,'nicht-moeglich');assert.equal(JSON.stringify(s.db),vorher,'nicht mögliche Wahl ändert nichts');
});
test('A06 Entnahme, neue Aufnahme beginnt mit gleichem Feld: zählt für den nächsten Spieler',async()=>{
 const s=await start(match());await s.board(['T20','T20','T20']);await s.board([]);await s.board(['T20']);
 assert.deepEqual(s.rest,[321,441]);assert.equal(s.archiv().at(-1).spieler,'v');
});
test('A07 unklarer Wechsel während des Ausfalls: Score unverändert, Klärung überlebt Neuladen, Folgewürfe warten geordnet',async()=>{
 const s=await start(match());await s.board(['T20']);await s.board(NETZ);await s.board(['S19'],20000);
 assert.deepEqual(s.rest,[441,501]);
 await s.board(['S19','S5']);await s.board(['S19','S5','T19']);assert.deepEqual(s.rest,[441,501],'Wertung wartet');
 s.app();await s.board(['S19','S5','T19']);
 const v=s.ansicht();assert.equal(v.spieler,'Anna');assert.equal(v.rest,441);assert.deepEqual(v.imSpiel,[{hit:'T20',hand:false}]);assert.deepEqual(v.board,['S19']);assert.equal(v.wartend,2);assert.ok(v.text);
 const neu=v.optionen.find(o=>o.id==='neue-aufnahme');assert.match(neu.text,/Ben: 501 → 482/);
 assert.equal(s.waehle('neue-aufnahme').ok,true);
 assert.deepEqual(s.rest,[441,501-19-5-57]);assert.deepEqual(s.treffer,['T20','MISS','MISS','S19','S5','T19']);assert.equal(s.m.turn,0);assert.equal(s.ansicht(),null);
});
test('A07b fehlender Dart bei belegtem Anfang kann übernommen werden',async()=>{
 const ohne=h=>({segment:{name:h}});const s=await start(match());await s.board([ohne('T20')]);await s.board(NETZ);await s.board([ohne('T20'),ohne('S5')],30000);
 const v=s.ansicht();assert.deepEqual(v.optionen.map(o=>o.label),['Fehlenden Dart übernehmen','Neue Aufnahme übernehmen','Bereits erfasst']);
 s.waehle('uebernehmen');assert.deepEqual(s.rest,[436,501]);await s.board([ohne('T20'),ohne('S5'),ohne('D16')]);assert.deepEqual(s.rest,[404,501]);assert.equal(s.archiv().length,3);
});
test('A07c Neue Aufnahme dicht neben dem alten Dart nach einem Ausfall: gefragt, kein Wurf geht verloren',async()=>{
 const s=await start(match());await s.board(['T20','S5','S1']);assert.deepEqual(s.rest,[501-66,501]);
 await s.board(NETZ);const dicht={segment:{name:'T20'},coords:{x:2,y:104}};await s.board([dicht],5000);assert.ok(s.ansicht(),'es wird gefragt');assert.deepEqual(s.rest,[435,501],'nichts zurückgenommen');
 assert.equal(s.waehle('uebernehmen').ok,true);assert.deepEqual(s.rest,[435,441]);await s.board([dicht,'S20']);assert.deepEqual(s.rest,[435,421]);
});
test('A08 neue Quellgeneration mit kleiner Nummer: keine Wartezeit, keine Doppelwertung',async()=>{
 const s=await start(match());for(let i=0;i<4;i++){await s.board(['S1','S1','S1']);await s.board([]);}
 await s.board(['T20']);const vorher=s.rest.slice();s.quelle();await s.board(['T20']);assert.deepEqual(s.rest,vorher);assert.equal(s.ansicht(),null,'gleicher Boardstand ist eindeutig');
 await s.board(['T20','S5']);assert.equal(s.rest[0],vorher[0]-5);await s.board(['T20','S5','S1']);assert.equal(s.m.turn,1);
});
test('A08b Neustart mit zusätzlichem Dart am Board: Klärung statt Raten',async()=>{
 const s=await start(match());await s.board(['T20']);s.quelle();await s.board(['T20','S5']);
 assert.deepEqual(s.rest,[441,501]);assert.equal(s.ansicht().grund,'luecke');s.waehle('uebernehmen');assert.deepEqual(s.rest,[436,501]);await s.board(['T20','S5','S1']);assert.deepEqual(s.rest,[435,501]);
});
test('A09 Pufferüberlauf: Lücke sichtbar, Folgedaten gesichert',async()=>{
 const s=new Stand(match());s.quelle({keep:4});await s.board([]);
 for(let i=0;i<4;i++){s.liste=[D('S1')];await s.src.pollOnce();s.liste=[];await s.src.pollOnce();}
 s.nimm();const v=s.ansicht();assert.equal(v.grund,'puffer');assert.match(v.detail,/4 Einträge fehlen/);assert.equal(v.wartend,2);assert.equal(s.m.log.length,0);
 s.waehle('bereits');assert.equal(s.m.log.length,1);assert.equal(s.ansicht().grund,'unvollstaendig');
});
test('A10 Doppelklick und Neuladen: genau eine Entscheidung',async()=>{
 const s=await start(match());await s.board(['T20']);await s.board([]);
 const v=s.ansicht();assert.equal(v.grund,'unvollstaendig');assert.equal(v.fehlende,2);
 assert.equal(s.waehle('uebernehmen',{},v).ok,true);const nach=JSON.stringify(s.db.active);
 assert.deepEqual([s.waehle('uebernehmen',{},v).ok,s.waehle('uebernehmen',{},v).ok],[false,false]);s.app();assert.equal(s.waehle('uebernehmen',{},v).grund,'erledigt');
 assert.equal(JSON.stringify(s.db.active),nach);assert.deepEqual(s.treffer,['T20','MISS','MISS']);
});
test('A10b veralteter Dialog: inzwischen geänderter Spielstand wird nicht überschrieben',async()=>{
 const s=await start(match());await s.board(['T20']);await s.board([]);const v=s.ansicht();s.hand('S5');
 assert.equal(s.waehle('uebernehmen',{},v).grund,'veraltet');assert.deepEqual(s.rest,[436,501]);assert.equal(s.ansicht().fehlende,1);
});
test('A11 Schreiben scheitert: alter Stand bleibt, Wiederholung bucht genau einmal, auch nach Absturz',async()=>{
 const s=await start(match());s.voll=true;s.liste=[D('T20')];await s.src.pollOnce();assert.throws(()=>s.nimm(),/Speicher voll/);
 assert.deepEqual(s.rest,[501,501]);s.voll=false;s.nimm();assert.deepEqual(s.rest,[441,501]);
 s.liste=[D('T20'),D('S5',1)];await s.src.pollOnce();s.voll=true;assert.throws(()=>s.nimm());s.app();s.nimm();s.nimm();assert.deepEqual(s.rest,[436,501]);
 assert.equal(s.archiv().length,2);
});
test('A11b Absturz zwischen Archiv und Streichen des Auftrags: Archiv bleibt eindeutig',async()=>{
 const s=await start(match());await s.board(['S20']);const einmal=W.archivAnwenden([],s.db.wurfEingang.archiv);
 await s.board(['T20']);const auftraege=s.db.wurfEingang.archiv;const zweimal=W.archivAnwenden(W.archivAnwenden(einmal,auftraege),auftraege);
 assert.equal(zweimal.length,1);assert.equal(zweimal[0].hit,'T20');assert.equal(zweimal[0].rev,1);
 assert.equal(W.eingang(W.archivErledigt(s.db,auftraege.length)).archiv.length,0);
});
test('A12 Handeingabe während des Ausfalls, danach derselbe Dart von Autodarts: ein Dart',async()=>{
 const s=await start(match());await s.board(NETZ);s.hand('T20');await s.board(['T20'],900);
 assert.deepEqual(s.rest,[441,501]);assert.equal(s.m.log.length,1);assert.equal(s.meldungen.at(-1).art,'gekoppelt');assert.equal(s.archiv().length,1);
 await s.board(['T20','S5']);assert.deepEqual(s.rest,[436,501]);
});
test('A12b von Hand anders eingegeben: Klärung mit Unterschied, jede Wahl wirkt einmal',async()=>{
 const neu=async()=>{const s=await start(match());await s.board(NETZ);s.hand('S20');await s.board(['T20'],900);return s;};
 let s=await neu(),v=s.ansicht();assert.equal(v.grund,'doppelt');assert.deepEqual([v.imSpiel,v.board],[[{hit:'S20',hand:true}],['T20']]);assert.deepEqual(s.rest,[481,501]);
 s.waehle('korrigieren');assert.deepEqual(s.rest,[441,501]);assert.equal(s.m.log.length,1);
 s=await neu();s.waehle('bereits');assert.deepEqual(s.rest,[481,501]);await s.board(['T20','S5']);assert.deepEqual(s.rest,[476,501]);
 s=await neu();s.waehle('uebernehmen');assert.deepEqual(s.rest,[421,501]);
});
test('A12c ältere Handeingabe ohne Ausfall wird nicht fälschlich gekoppelt',async()=>{
 const s=await start(match({},['ich'],[mensch('Anna')]));for(const h of ['T20','T20','T20'])s.hand(h);await s.board(NETZ);await s.board(['T20'],900);assert.equal(s.m.log.length,4);
});
test('A13 zwei Menschen und ein Bot: Eigentümer eindeutig, Bot-Zug und Pause geben niemandem einen Dart',async()=>{
 const s=await start(match({},['ich','bot:3','v'],[mensch('Anna'),{name:'CPU',bot:3},mensch('Ben')]));
 await s.board(['T20','S5','S1']);await s.board([]);await s.board(['S19']);
 assert.equal(s.ansicht().grund,'bot-zug');assert.equal(s.m.log.length,3);assert.deepEqual(s.ansicht().optionen.map(o=>o.id),['verwerfen'],'während des Bot-Zugs keine Zuordnung');
 s.speichere({...s.db,active:S.matchAction(s.db.active,{type:'bot'})});
 assert.deepEqual(s.ansicht().optionen.map(o=>o.label),['Für Ben werten','Zählt nicht']);s.waehle('uebernehmen');assert.equal(s.m.log.at(-1).player,2);
 s.speichere(W.pausiere(s.db,true));await s.board(['S19','T20']);assert.equal(s.m.log.at(-1).hit.label,'S19');
 const z=s.archiv();assert.deepEqual(z.map(r=>[r.hit,r.spieler,r.art]),[['T20','ich','match'],['S5','ich','match'],['S1','ich','match'],['S19','v','match'],['T20',null,'pause']]);
});
test('A13b ohne laufendes Spiel, im Test und nach Spielende: freie Würfe ohne Besitzer',async()=>{
 const s=await start(null);await s.board(['T20']);assert.deepEqual(s.archiv().map(r=>[r.spieler,r.art]),[[null,'frei']]);
 const t=await start(match());t.opt={modus:'test'};await t.board(['T20']);assert.equal(t.m.log.length,0);assert.equal(t.archiv()[0].art,'test');
});
test('A14 40 Rest, S20 und T20 bei Double Out: Bust, 40 Rest, beide Darts dokumentiert, dritter zählt für niemanden',async()=>{
 const s=await start(match({mode:101}));await s.board(['T20','S1','MISS']);await s.board([]);await s.board(['MISS','MISS','MISS']);await s.board([]);assert.equal(s.rest[0],40);
 await s.board(['S20']);await s.board(['S20','T20']);assert.equal(s.rest[0],40);assert.deepEqual(s.treffer.slice(-2),['S20','T20']);assert.ok(s.m.log.at(-1).bust);assert.equal(s.m.turn,1);
 await s.board(['S20','T20','S5']);assert.equal(s.m.turn,1);assert.equal(s.m.visitDarts,0);assert.equal(s.meldungen.at(-1).art,'nach-zugende');
 await s.board([]);await s.board(['S5']);assert.equal(s.rest[1],96);assert.equal(s.archiv().find(r=>r.art==='nach-zugende').spieler,'ich');
});
test('A15 Finish mit dem ersten Dart: Match einmal beendet, späte Darts gehen nicht ins nächste Match',async()=>{
 const s=await start(match({mode:101}));await s.board(['T20','S1','MISS']);await s.board([]);await s.board(['MISS','MISS','MISS']);await s.board([]);await s.board(['D20']);
 assert.equal(s.m.finished,true);await s.board(['D20','S5']);assert.equal(s.m.log.length,7);
 s.speichere(W.einheitBeendet(S.finishMatch(s.db,new Date(s.t).toISOString())));assert.equal(s.db.matches.length,1);
 s.speichere({...s.db,active:match()});await s.board(['D20','S5','T20']);
 assert.equal(s.m.log.length,1,'Dart nach dem Start des neuen Matches zählt dort, alte nicht');assert.deepEqual(s.treffer,['T20']);
});
test('A16 lange Nutzung: 19.999, 20.000 und 20.001 alte IDs sperren nichts, Wiederholungen bleiben wirkungslos',async()=>{
 for(const n of [19999,20000,20001]){
  const alt=Array.from({length:n},(_,i)=>JSON.stringify(['autodarts','alt'+Math.floor(i/500)+':'+(i%500+1)]));
  const s=await start(match());s.speichere({...s.db,liveCameraConsumed:[...alt,JSON.stringify(['kamera1','e1'])]});
  await s.board(['T20']);assert.deepEqual(s.rest,[441,501],String(n));assert.deepEqual(s.db.liveCameraConsumed,[JSON.stringify(['kamera1','e1'])]);
  const g=W.eingang(s.db);s.speichere({...s.db,wurfEingang:{...g,warte:[{typ:'wurf',nr:1,seq:77,id:'alt3:77',epoch:'alt3',hit:'T20',aufnahme:1,dart:2,at:new Date(s.t).toISOString()}]}});s.nimm();
  assert.deepEqual(s.rest,[441,501],'alte ID');
  assert.equal(JSON.stringify(W.migriere(s.db)),JSON.stringify(s.db),'zweite Migration ändert nichts');
  const snap=await F.inspectSnapshot(JSON.stringify(await F.makeSnapshot(s.db)));assert.deepEqual(snap.data,JSON.parse(JSON.stringify(s.db)));
 }
});
test('A16b Training und Match teilen den Schutz, Training verweist auf Übungsziel',async()=>{
 const tr={kind:'training',session:M.createSession('segment',{id:'t1',playerId:'ich',startedAt:'2026-12-27T10:00:00Z',options:{target:'D20',limit:3}})};
 const s=await start(tr);await s.board(['D20']);await s.board(['D20','S20']);await s.board(['D20','S20','S5']);await s.board(['D20','S20','S5']);
 assert.deepEqual(s.db.active.session.events,[{hit:'D20'},{hit:'S20'},{hit:'S5'}],'Trainingsformat bleibt unverändert');
 assert.deepEqual(s.archiv().map(r=>[r.ziel,r.hit,r.art]),[['D20','D20','training'],['D20','S20','training'],['D20','S5','training']]);
 await s.board([]);await s.board(['T20']);assert.equal(s.archiv().at(-1).art,'nach-spielende');
});
test('Abgelehnter Trainingsdart erscheint nicht in der Zielauswertung',async()=>{
 const tr={kind:'training',session:M.createSession('segment',{id:'t1',playerId:'ich',startedAt:'2026-12-27T10:00:00Z',options:{target:'D20',limit:1}})};
 const s=await start(tr);await s.board(['D20','S20']);assert.equal(s.archiv().filter(r=>r.ziel).length,1);
});
test('Training: Korrektur und Zurücknehmen folgen im Archiv',async()=>{
 const tr={kind:'training',session:M.createSession('segment',{id:'t1',playerId:'ich',startedAt:'2026-12-27T10:00:00Z',options:{target:'D20',limit:30}})};
 const s=await start(tr);await s.board(['S20']);await s.board(['D20']);assert.equal(M.evaluate(s.db.active.session).hits,1);
 await s.board(['D20','S5']);s.speichere({...s.db,active:{...s.db.active,session:M.undoDart(s.db.active.session)}});
 const z=s.archiv();assert.deepEqual(z.map(r=>[r.hit,!!r.zurueck]),[['D20',false],['S5',true]]);
 await s.board(['D20','S5','S1']);assert.deepEqual(s.db.active.session.events.map(e=>e.hit),['D20','S1']);assert.deepEqual(W.eingang(s.db).training.refs.length,2);
});
test('A18 Undo nach dem Spielerwechsel: Zugfolge, Trefferkarte und Archiv stimmen überein, alte ID punktet nie wieder',async()=>{
 const s=await start(match());await s.board(['T20','S5','S1']);const feed={status:s.src.status(),events:s.src.journal(0)};
 s.undo();assert.equal(s.m.turn,0);assert.equal(s.m.visitDarts,2);assert.equal(s.db.active.positions.length,2);assert.deepEqual(s.archiv().map(r=>!!r.zurueck),[false,false,true]);
 s.nimm(feed);assert.equal(s.m.log.length,2,'erneute Zustellung');
 s.hand('T20');assert.equal(s.m.turn,1);await s.board([]);await s.board(['T19']);assert.deepEqual(s.rest,[501-125,501-57]);
});
test('A18b Handkorrektur eines früheren Darts zieht Trefferkarte und Archiv nach',async()=>{
 const s=await start(match());await s.board(['T20','S5','S1']);const a=s.db.active;
 s.speichere({...s.db,active:{...a,actions:a.actions.map((x,i)=>i===1?{...x,hit:'S20'}:x)}});
 assert.equal(s.rest[0],501-81);assert.equal(s.db.active.positions[1].hit,'S20');assert.equal(s.archiv()[1].hit,'S20');assert.equal(s.rows[1].urspruenglich,'S5');
});
test('Abpraller: Entnahme nach zwei Darts fragt nach, auf Wunsch automatisch als Fehlwurf',async()=>{
 let s=await start(match());await s.board(['T20','S5']);await s.board([]);assert.equal(s.ansicht().fehlende,1);assert.match(s.ansicht().optionen[0].text,/Ben, Dart 1/);
 await s.board(['S19']);assert.equal(s.ansicht().wartend,1);s.waehle('uebernehmen');assert.deepEqual(s.rest,[436,482]);
 s=await start(match(),{ergaenzen:true});await s.board(['T20','S5']);await s.board([]);assert.equal(s.ansicht(),null);assert.deepEqual(s.treffer,['T20','S5','MISS']);assert.equal(s.meldungen.at(-1).art,'ergaenzt');
 s=await start(match());await s.board(['T20','S5']);await s.board([]);s.waehle('bereits');await s.board(['S1']);assert.deepEqual(s.treffer,['T20','S5','S1'],'Aufnahme läuft noch');
});
test('In Autodarts gelöschter Dart: erst nach Bestätigung zurückgenommen',async()=>{
 const s=await start(match());await s.board(['T20','S5']);await s.board(['T20']);assert.deepEqual(s.rest,[436,501]);assert.equal(s.ansicht().grund,'entfernt');
 s.waehle('korrigieren');assert.deepEqual(s.rest,[441,501]);assert.equal(s.archiv()[1].zurueck,true);await s.board(['T20','S1']);assert.deepEqual(s.rest,[440,501]);
});
test('Manuell klären: bleibt nach Neuladen offen, Wertung läuft erst nach „Fertig“ weiter',async()=>{
 const s=await start(match());await s.board(['T20']);await s.board([]);const v=s.ansicht();s.waehle('hand');s.app();
 assert.equal(s.ansicht().hand,true);s.hand('S5');s.hand('S1');await s.board(['S19']);assert.equal(s.m.log.length,3);
 const w=s.ansicht();W.entscheide(s.db,{id:w.id,option:'fertig'});s.speichere(W.entscheide(s.db,{id:w.id,option:'fertig'}).db);s.nimm();assert.deepEqual(s.rest,[501-66,482]);
});
test('Unlesbares Feld: Treffer wird nachgetragen, Reihenfolge bleibt',async()=>{
 const s=await start(match());await s.board(['T20']);await s.board([D('T20'),{weird:1}]);const v=s.ansicht({hits:['S5']});assert.equal(v.grund,'unlesbar');
 s.waehle('uebernehmen',{hits:['S5']});await s.board([D('T20'),{weird:1},D('S1',2)]);assert.deepEqual(s.treffer,['T20','S5','S1']);
});
test('Aufnahme-Modus: Würfe warten sichtbar und gehen nicht verloren',async()=>{
 const s=await start({...match(),inputMode:'visit'});const r=await s.board(['T20']);assert.equal(r.halt,'aufnahme-modus');assert.equal(s.m.log.length,0);
 s.speichere({...s.db,active:{...s.db.active,inputMode:'dart'}});s.nimm();assert.deepEqual(s.rest,[441,501]);
});
test('Lange geschlossene App: alte Würfe werden angeboten, nicht eingerechnet',async()=>{
 const s=await start(match());await s.board(['T20']);s.t+=60000;s.liste=[];await s.src.pollOnce();s.t+=2000;s.liste=[D('S19')];await s.src.pollOnce();s.t+=600000;s.app();await s.board(['S19']);
 assert.equal(s.ansicht().grund,'nachholen');assert.equal(s.m.log.length,1);s.waehle('verwerfen');assert.equal(s.m.log.length,1);assert.equal(s.archiv().at(-1).art,'ungeklaert');
});
test('Klärung eines nicht mehr vorhandenen Spiels blockiert das nächste nicht',async()=>{
 const s=await start(match());await s.board(['T20']);await s.board([]);assert.ok(s.ansicht());
 s.db=s.sitzung.commit({...s.db,active:match()});await s.board(['S5']);assert.equal(W.eingang(s.db).fall,null);assert.equal(s.archiv().at(-1).art,'ungeklaert','wartete noch auf das alte Spiel');await s.board(['S5','S1']);assert.deepEqual(s.treffer,['S1']);
});
const alleModi=Object.keys(V.GAMES);
test('Alle Spielarten: automatische Eingabe, Korrektur, Undo und Wiedergabe über den Wurfeingang',async()=>{
 for(const game of alleModi){
  const a=V.newMode({id:'m-'+game,game,players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5});
  const s=await start(a);const zeig=()=>V.replayMode(s.db.active);
  await s.board(['S5']);await s.board(['S5','S1']);await s.board(['S5','S19']);assert.equal(zeig().log.length,2,game);assert.equal(zeig().log[1].num,19,game);
  await s.board(['S5','S19','S1']);assert.equal(zeig().turn,1,game+': Spielerwechsel');await s.board([]);await s.board(['S5']);
  assert.deepEqual(s.archiv().map(r=>[r.hit,r.spieler]),[['S5','ich'],['S19','ich'],['S1','ich'],['S5','v']],game);
  s.speichere({...s.db,active:V.undoMode(s.db.active)});assert.equal(zeig().log.length,3,game);
  s.app();assert.equal(V.replayMode(s.db.active).log.length,3,game+' nach Neuladen');
 }
});
test('Doppel und Turnierspiel nehmen Würfe an, Doppel ordnet dem Werfer zu',async()=>{
 const t=T.newTeam({id:'team1',teams:[{name:'A',players:['Anna','Ben']},{name:'B',players:['Cem','Dana']}],playerIds:['ich','v','c','d'],options:{mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},seed:3}});
 const s=await start(t);await s.board(['T20','S5','S1']);await s.board([]);await s.board(['S19','S19','S19']);await s.board([]);await s.board(['S5']);
 assert.deepEqual([...new Set(s.archiv().map(r=>r.spieler))],['ich','c','v']);
 const f=await start({...match(),fixture:{competitionId:'c',fixtureId:'f'}});await f.board(['T20']);assert.deepEqual(f.rest,[441,501]);
});
test('Zufallsfolgen mit festem Seed: Ausfälle, Entnahmen und Wiederholungen ergeben immer den erwarteten Stand',async()=>{
 let z=12345;const rnd=n=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return Math.floor(z/4294967296*n);};const felder=['T20','S20','S5','S1','T19','S19','MISS'];
 for(let lauf=0;lauf<40;lauf++){
  const s=await start(match({mode:901})),soll=[],folge=[];
  for(let v=0;v<8;v++){let l=[];for(let d=0;d<3;d++){const h=felder[rnd(felder.length)];l=[...l,D(h,d)];soll.push(h);folge.push(h);
    if(rnd(4)===0){folge.push('x');await s.board(NETZ,300);}
    await s.board(l,300);if(rnd(5)===0){s.app();s.nimm();folge.push('neu');}if(rnd(6)===0)s.nimm({status:s.src.status(),events:s.src.journal(0)});}
   await s.board([],1500);}
  assert.deepEqual(s.treffer,soll,'Lauf '+lauf+': '+folge.join(' '));assert.equal(s.ansicht(),null);
 }
});

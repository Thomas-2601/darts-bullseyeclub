// Wurfzuordnung nach Verbindungsabbrüchen. Nummern AD01–AD24 wie im Entwicklungsauftrag vom 27.12.2026.
// Grundsatz: Gleiche Felder beweisen nicht, dass es dieselben Darts sind. Ohne Beleg fragt die App.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as V from '../web/modes.mjs';
import * as M from '../modules/src/index.mjs';
import * as W from '../web/wurf-eingang.mjs';
import {NETZ,D,mensch,match,Stand,start,uebung,trHand,trDarts} from './wurf-stand.mjs';

const feste=['T20','S5','D16'],V1=feste.map((h,i)=>D(h,i));
const woanders=(l,dx=9,dy=-3)=>l.map(d=>({...d,coords:{x:d.coords.x+dx,y:d.coords.y+dy}})),V2=woanders(V1);
const ohne=h=>({segment:{name:h}});
const labels=s=>s.ansicht()?.optionen.map(o=>o.label);
const auto=s=>s.m.log.map(d=>[d.player,d.hit.label==='Fehl'?'MISS':d.hit.label]);
// Spielstand, Archiv, Trefferbild und Statistik müssen dieselben Darts zeigen
function stimmtUeberein(s){
 const a=s.db.active,m=s.m,refs=a.actions.filter(x=>x.type==='dart'&&x.cameraEvent).map(x=>[JSON.parse(x.cameraEvent)[1],x.hit]),rows=new Map(s.archiv().filter(r=>!r.zurueck).map(r=>[r.id,r]));
 for(const [id,hit] of refs){assert.ok(rows.has(id),'im Archiv: '+id);assert.equal(rows.get(id).hit,hit,'Archiv gleich Spiel');}
 for(const p of a.positions??[]){const d=m.log[p.n-1];assert.equal(d.hit.label==='Fehl'?'MISS':d.hit.label,p.hit,'Trefferbild gleich Spiel');}
 for(const p of m.players)assert.equal(m.log.filter(d=>d.player===m.players.indexOf(p)&&!d.bust).reduce((n,d)=>n+d.points,0)+p.remaining,501);
}

test('AD01 Identische Aufnahmen zweier Spieler: Verbindung fällt beim Ziehen aus, beide haben 404, genau sechs Darts',async()=>{
 for(const [name,weg] of [['Ausfall vor dem Ziehen',async s=>{await s.board(V1);await s.board(NETZ);await s.board(V2,30000);}],['Ausfall nach dem Ziehen',async s=>{await s.board(V1);await s.board([]);await s.board(NETZ);await s.board(V2,30000);}],
  ['Neustart dazwischen',async s=>{await s.board(V1);s.quelle();s.app();await s.board(V2,30000);}],['ohne Positionen',async s=>{await s.board(feste.map(ohne));await s.board(NETZ);await s.board(feste.map(ohne),30000);}]]){
  const s=await start(match());await weg(s);
  assert.deepEqual(s.rest,[404,501],name+': noch nichts geändert');
  const v=s.ansicht();assert.ok(v,name+': es wird gefragt');assert.deepEqual(v.optionen.map(o=>o.label),['Neue Aufnahme übernehmen','Bereits erfasst'],name);
  assert.equal(v.optionen[0].was,'Wertet T20, S5, D16 für Ben.');assert.match(v.optionen[0].text,/Ben: 501 → 404 · Danach: Anna, Dart 1/);assert.match(v.optionen[1].text,/Danach: Ben, Dart 1/);
  assert.deepEqual([v.spieler,v.rest,v.leg,v.aufnahme,v.dran],['Anna',404,1,1,'Ben']);
  assert.equal(s.waehle('uebernehmen').ok,true);assert.deepEqual(s.rest,[404,404],name);assert.equal(s.m.log.length,6,name);assert.equal(s.ansicht(),null);
  const vorher=JSON.stringify(s.db.active);s.nimm({status:s.src.status(),events:s.src.journal(0)});s.nimm();await s.board(s.liste);assert.equal(JSON.stringify(s.db.active),vorher,name+': erneute Zustellung ändert nichts');
  s.speichere({...s.db,wurfEingang:{...s.db.wurfEingang,nr:0}});s.nimm();assert.equal(s.m.log.length,6,name+': auch nicht nach verlorenem Lesestand');
  if(name!=='ohne Positionen'){assert.equal(s.archiv().length,6);assert.deepEqual(s.rows.map(r=>r.spieler),['ich','ich','ich','v','v','v']);assert.equal(s.db.active.positions.length,6);}
  stimmtUeberein(s);
 }
});
test('AD01b Sind es nachweislich dieselben Darts, wird nicht gefragt und nichts doppelt gewertet',async()=>{
 const s=await start(match());await s.board(V1);await s.board(NETZ);await s.board(V1,30000);assert.equal(s.ansicht(),null);assert.deepEqual(s.rest,[404,501]);
 s.quelle();s.app();await s.board(V1,30000);assert.equal(s.ansicht(),null,'Neustart mit denselben Darts am Board');assert.equal(s.m.log.length,3);
 await s.board([]);await s.board(V2.slice(0,1));assert.deepEqual(s.rest,[404,441]);
});
test('AD01c „Bereits erfasst“ wertet nichts, der nächste Dart zählt für den Nächsten',async()=>{
 const s=await start(match());await s.board(feste.map(ohne));await s.board(NETZ);await s.board(feste.map(ohne),30000);s.waehle('bereits');assert.deepEqual(s.rest,[404,501]);assert.equal(s.m.log.length,3);
 await s.board([]);await s.board(['S19']);assert.deepEqual(s.rest,[404,482]);
});
test('AD02 Dreimal dasselbe Feld, auch mit Ausfall dazwischen: jeder Dart einmal',async()=>{
 const t=[0,1,2].map(i=>D('T20',i));const s=await start(match());await s.board(t.slice(0,1));await s.board(NETZ);await s.board(t.slice(0,2),900);await s.board(NETZ);await s.board(t,900);
 assert.deepEqual(s.rest,[321,501]);assert.equal(s.m.log.length,3);assert.equal(s.ansicht(),null);stimmtUeberein(s);
});
for(const [nr,n] of [['AD03',1],['AD04',2],['AD05',3]])test(nr+' Verbindungsabbruch nach Dart '+n+': kurz, lang und mit Neustart',async()=>{
 for(const [ms,neu] of [[900,false],[20000,false],[20000,true]]){
  const s=await start(match());for(let i=1;i<=n;i++)await s.board(V1.slice(0,i));
  await s.board(NETZ);if(neu){s.app();s.quelle();}await s.board(V1.slice(0,n),ms);assert.equal(s.ansicht(),null,'gleiche Darts');
  for(let i=n+1;i<=3;i++)await s.board(V1.slice(0,i));
  assert.deepEqual(s.rest,[404,501]);assert.equal(s.m.log.length,3);await s.board([]);await s.board(['S1']);assert.deepEqual(s.rest,[404,500]);stimmtUeberein(s);
 }
});
test('AD06 Ausfall während der Entnahme: Darts weg, danach zählt der Nächste',async()=>{
 const s=await start(match());await s.board(V1);await s.board(NETZ);await s.board([],12000);assert.equal(s.ansicht(),null);await s.board(['S19']);assert.deepEqual(s.rest,[404,482]);
 const h=await start(match());await h.board(V1.slice(0,2));await h.board(NETZ);await h.board([],12000);assert.ok(h.ansicht(),'nach zwei Darts wird gefragt');assert.deepEqual(h.rest,[436,501]);
 h.waehle('uebernehmen',{hits:['D16']});assert.deepEqual(h.rest,[404,501]);assert.equal(h.m.turn,1);
});
test('AD07 Handeingabe während des Ausfalls: ganze Aufnahme von Hand, danach dieselben Darts am Board',async()=>{
 const s=await start(match());await s.board(V1.slice(0,1));await s.board(NETZ);s.hand('S5');s.hand('D16');await s.board(V1,20000);
 assert.equal(s.ansicht(),null);assert.deepEqual(s.rest,[404,501]);assert.equal(s.m.log.length,3);assert.equal(s.meldungen.filter(m=>m.art==='gekoppelt').length,2);
 assert.equal(s.archiv().length,3,'von Hand eingetragene Darts bekommen ihre Position');assert.equal(s.db.active.positions.length,3);stimmtUeberein(s);
 await s.board([]);await s.board(['S19']);assert.deepEqual(s.rest,[404,482]);
});
test('AD07b Handeingabe, dann identische Aufnahme des Gegners mit belegtem anderem ersten Dart: gefragt statt verschluckt',async()=>{
 const s=await start(match());await s.board(V1.slice(0,1));await s.board(NETZ);s.hand('S5');s.hand('D16');await s.board(V2,30000);
 assert.ok(s.ansicht());s.waehle('uebernehmen');assert.deepEqual(s.rest,[404,404]);assert.equal(s.m.log.length,6);stimmtUeberein(s);
});
test('AD08 Nachträglich erkannter Dart, den die Hand schon eingetragen hat: Match und Übung zählen ihn einmal',async()=>{
 const s=await start(match());await s.board(NETZ);s.hand('D16');await s.board(['D16'],900);assert.deepEqual(s.rest,[469,501]);
 const t=await start(uebung());await t.board(NETZ);trHand(t,'D16');await t.board(['D16'],900);assert.deepEqual(trDarts(t),['D16']);assert.equal(t.meldungen.at(-1).art,'gekoppelt');
 const e=[D('D16'),D('D16',3)];await t.board(e);assert.deepEqual(trDarts(t),['D16','D16'],'der zweite Dart zählt');assert.equal(M.evaluate(t.db.active.session).hits,2);
 assert.deepEqual(t.archiv().map(r=>[r.hit,r.ziel,!!r.pos]),[['D16','D16',true],['D16','D16',true]]);
 t.nimm({status:t.src.status(),events:t.src.journal(0)});assert.equal(trDarts(t).length,2);
});
test('AD09 Hand und Autodarts verschieden: der Spieler entscheidet, auch bei „Fehlwurf“ von Hand',async()=>{
 const neu=async()=>{const s=await start(match());await s.board(V1.slice(0,2));await s.board(NETZ);s.hand('MISS');await s.board([...V1.slice(0,2),D('S20',2)],900);return s;};
 let s=await neu();assert.equal(s.ansicht()?.grund,'doppelt');assert.deepEqual(s.rest,[436,501]);s.waehle('korrigieren');assert.deepEqual(s.rest,[416,501]);assert.equal(s.m.log.length,3);assert.equal(s.m.turn,1);stimmtUeberein(s);
 s=await neu();s.waehle('bereits');assert.deepEqual(s.rest,[436,501]);assert.equal(s.m.log.length,3);assert.equal(s.archiv().at(-1).pos,null,'Position passt nicht zum eingetragenen Feld');
 const t=await start(uebung());await t.board(NETZ);trHand(t,'S16');await t.board(['D16'],900);const v=t.ansicht();assert.equal(v.grund,'doppelt');assert.deepEqual(v.imSpiel,[{hit:'S16',hand:true}]);
 assert.deepEqual(v.optionen.map(o=>o.was),['Ändert S16 zu D16.','Es ist derselbe Dart. Deine Eingabe bleibt.','Wertet D16 als neuen Versuch.']);
 t.waehle('korrigieren');assert.deepEqual(trDarts(t),['D16']);assert.equal(W.eingang(t.db).fall,null);
});
test('AD09b Aufnahme im Ausfall von Hand beendet, dann meldet Autodarts den dritten Dart: nachtragen oder nicht',async()=>{
 const neu=async()=>{const s=await start(match());await s.board(V1.slice(0,2));await s.board(NETZ);s.speichere({...s.db,active:S.matchAction(s.db.active,{type:'end'})});s.hand('S19');await s.board(V1,900);return s;};
 let s=await neu();assert.equal(s.ansicht().grund,'spaet');assert.deepEqual(s.rest,[436,482]);s.waehle('uebernehmen');assert.deepEqual(auto(s),[[0,'T20'],[0,'S5'],[0,'D16'],[1,'S19']]);assert.deepEqual(s.rest,[404,482]);stimmtUeberein(s);
 s=await neu();s.waehle('verwerfen');assert.deepEqual(s.rest,[436,482]);assert.equal(s.m.log.length,3);
 const z=await start(match());await z.board(V1.slice(0,1));await z.board(NETZ);z.speichere({...z.db,active:S.matchAction(z.db.active,{type:'end'})});await z.board(V1.slice(0,2),900);z.waehle('uebernehmen');assert.deepEqual(auto(z),[[0,'T20'],[0,'S5']]);assert.equal(z.m.turn,1,'die Aufnahme bleibt beendet');
});
test('AD10 Ausfall mitten in der Übung: dieselben, fehlende und neue Darts',async()=>{
 let t=await start(uebung());await t.board(['S5']);await t.board(NETZ);await t.board(['S5','D16'],20000);assert.equal(t.ansicht(),null,'erster Dart belegt, zweiter nachgetragen');assert.deepEqual(trDarts(t),['S5','D16']);
 t=await start(uebung());await t.board(V1);await t.board(NETZ);await t.board(V1,20000);assert.equal(trDarts(t).length,3);await t.board(NETZ);await t.board(V2,30000);
 assert.ok(t.ansicht(),'gleiche Felder an anderer Stelle: gefragt');assert.equal(trDarts(t).length,3);t.waehle('uebernehmen');assert.deepEqual(trDarts(t),[...feste,...feste]);
 t=await start(uebung());await t.board([ohne('S5')]);await t.board(NETZ);await t.board([ohne('S5'),ohne('D16')],20000);assert.deepEqual(labels(t),['Fehlenden Dart übernehmen','Neue Aufnahme übernehmen','Bereits erfasst']);t.waehle('uebernehmen');assert.deepEqual(trDarts(t),['S5','D16']);
 t=await start(uebung());await t.board(['S5']);await t.board(NETZ);trHand(t,'D16');await t.board(['S5','D16'],20000);assert.equal(t.ansicht(),null);assert.deepEqual(trDarts(t),['S5','D16']);
});
test('AD10b Übung: Neustart von BullseyeClub mit steckenden Darts wertet nichts doppelt und übersieht nichts',async()=>{
 const t=await start(uebung());await t.board(V1.slice(0,2));t.quelle();t.app();await t.board(V1.slice(0,2));assert.equal(t.ansicht(),null);assert.equal(trDarts(t).length,2);
 t.quelle();t.app();await t.board(V1);assert.ok(t.ansicht(),'der dritte Dart kam während des Neustarts');t.waehle('uebernehmen');assert.deepEqual(trDarts(t),feste);
});
test('AD10c Zwei Handeingaben, eine davon übersehen: Reihenfolge bleibt nachvollziehbar',async()=>{
 const t=await start(uebung());await t.board(NETZ);trHand(t,'D16');await t.board(['S5','D16'],900);
 assert.equal(t.ansicht().grund,'doppelt');t.waehle('uebernehmen');assert.equal(t.ansicht(),null);assert.deepEqual(trDarts(t).sort(),['D16','S5'],'zwei Darts, nicht drei');
});
test('AD11 Überworfen während des Ausfalls: Rest bleibt, dritter Dart zählt für niemanden',async()=>{
 const s=await start(match({mode:101}));await s.board([D('T20'),D('S1',1),D('MISS')]);await s.board([]);await s.board([D('MISS'),D('MISS'),D('MISS')]);await s.board([]);
 await s.board([D('S20')]);await s.board(NETZ);await s.board([D('S20'),D('T20',1),D('S5',2)],900);assert.equal(s.rest[0],40);assert.equal(s.m.turn,1);assert.equal(s.m.visitDarts,0);assert.equal(s.meldungen.at(-1).art,'nach-zugende');
 await s.board([]);await s.board(['S5']);assert.equal(s.rest[1],96);
});
test('AD12 Finish während des Ausfalls: Match endet einmal, spätere Darts zählen nicht',async()=>{
 const s=await start(match({mode:101}));await s.board([D('T20'),D('S1',1),D('MISS')]);await s.board([]);await s.board([D('MISS'),D('MISS'),D('MISS')]);await s.board([]);
 await s.board(NETZ);await s.board([D('D20'),D('S5',1)],900);assert.equal(s.m.finished,true);assert.equal(s.m.winner,0);assert.equal(s.m.log.length,7);
 s.speichere(W.einheitBeendet(S.finishMatch(s.db,new Date(s.t).toISOString())));assert.equal(s.db.matches.length,1);
});
test('AD13 Spielerwechsel schon von Hand erfolgt: Nachmeldung geht an die richtige Aufnahme',async()=>{
 const s=await start(match());await s.board(V1.slice(0,2));await s.board(NETZ);s.hand('D16');s.hand('S19');await s.board(V1,900);
 assert.equal(s.ansicht(),null);assert.deepEqual(auto(s),[[0,'T20'],[0,'S5'],[0,'D16'],[1,'S19']]);assert.equal(s.meldungen.at(-1).art,'gekoppelt');stimmtUeberein(s);
});
test('AD14 Computer zwischen zwei gleichen Aufnahmen desselben Spielers: gefragt, richtig gewertet',async()=>{
 const s=await start(match({},['ich','bot:3'],[mensch('Anna'),{name:'CPU',bot:3}]));await s.board(V1);await s.board(NETZ);
 s.speichere({...s.db,active:S.matchAction(s.db.active,{type:'bot'})});await s.board(V2,30000);
 assert.equal(s.ansicht().optionen[0].was,'Wertet T20, S5, D16 für Anna.');s.waehle('uebernehmen');assert.equal(s.rest[0],307);assert.equal(s.m.log.filter(d=>d.player===0).length,6);
 const b=await start(match({},['ich','bot:3'],[mensch('Anna'),{name:'CPU',bot:3}]));await b.board(V1);await b.board(NETZ);await b.board(V2,30000);b.waehle('uebernehmen');assert.equal(b.rest[0],307,'der Computer wirft vorher');assert.deepEqual([...new Set(b.m.log.map(d=>d.visit))].length,3);
});
test('AD15 Neustart während einer offenen Klärung: Frage, neue Würfe und Spielstand bleiben',async()=>{
 const s=await start(match());await s.board(V1);await s.board(NETZ);await s.board(V2,30000);s.app();assert.equal(s.ansicht()?.grund,'luecke');await s.board([]);await s.board(['S19']);s.app();
 assert.equal(s.ansicht().wartend,1);s.waehle('uebernehmen');assert.deepEqual(s.rest,[404-19,404]);assert.equal(s.m.log.length,7);
});
test('AD16 Mehrfache Zustellung: Wurf, Korrektur und Klärung wirken einmal',async()=>{
 const s=await start(match());await s.board(['S20']);await s.board(['T20']);await s.board(NETZ);await s.board([D('T20'),D('S5',1)],20000);
 const alles={status:s.src.status(),events:s.src.journal(0)},vorher=JSON.stringify(s.db.active);for(let i=0;i<3;i++){s.speichere({...s.db,wurfEingang:{...s.db.wurfEingang,nr:0}});s.nimm(alles);}
 assert.equal(s.ansicht(),null);assert.equal(JSON.stringify(s.db.active),vorher);assert.deepEqual(s.rest,[436,501]);assert.equal(s.archiv().length,2);
});
test('AD17 Meldung und Abfrage gleichzeitig: ein Dart',async()=>{
 const s=await start(match());s.liste=[D('T20')];await Promise.all([s.src.pollOnce('push'),s.src.pollOnce(),s.src.pollOnce('push')]);await new Promise(r=>setTimeout(r,20));s.nimm();s.nimm();
 assert.deepEqual(s.rest,[441,501]);assert.equal(s.src.journal(0).filter(e=>e.typ==='wurf').length,1);
});
test('AD18 Darts stecken beim Programmstart: Spiel und Übung werten sie nicht',async()=>{
 const s=new Stand(match());await s.board(V1.slice(0,2));assert.equal(s.m.log.length,0);assert.equal(s.ansicht(),null);
 const t=new Stand(uebung());await t.board(V1.slice(0,2));assert.equal(trDarts(t).length,0);await t.board(V1);assert.deepEqual(trDarts(t),['D16']);
 const n=await start(null);await n.board(V1);n.speichere({...n.db,active:match()});await n.board(V1);n.quelle();n.app();await n.board(V1);assert.equal(n.m.log.length,0,'auch nach Neustart nicht');assert.equal(n.ansicht(),null);
});
test('AD19 Korrektur in Autodarts trifft auch nachgetragene, geklärte und nach Neustart wiedererkannte Darts',async()=>{
 let s=await start(match());await s.board(['T20']);await s.board(NETZ);await s.board([D('T20'),D('S5',1)],900);await s.board([D('T20'),D('S20',1)]);assert.deepEqual(s.rest,[421,501],'nachgetragen');assert.equal(s.archiv().at(-1).urspruenglich,'S5');stimmtUeberein(s);
 s=await start(match());await s.board([ohne('T20')]);await s.board(NETZ);await s.board([ohne('T20'),ohne('S5')],30000);s.waehle('uebernehmen');await s.board([ohne('T20'),ohne('S20')]);assert.deepEqual(s.rest,[421,501],'geklärt');await s.board([ohne('T19'),ohne('S20')]);assert.deepEqual(s.rest,[424,501],'auch der vorher bekannte Dart');
 s=await start(match());await s.board([D('T20')]);s.quelle();s.app();await s.board([D('T20')]);await s.board([{...D('T20'),segment:{name:'S20'}}]);assert.deepEqual(s.rest,[481,501],'nach Neustart');assert.equal(s.m.log.length,1);
});
test('AD19b Von Hand berichtigter Treffer: ein späterer Ausfall fragt nicht nach dem alten Feld',async()=>{
 const s=await start(match());await s.board([D('S20')]);const a=s.db.active;s.speichere({...s.db,active:{...a,actions:a.actions.map(x=>({...x,hit:'T20'}))}});
 await s.board(NETZ);await s.board([D('S20'),D('S5',1)],20000);assert.equal(s.ansicht(),null);assert.deepEqual(s.rest,[436,501]);
 s.quelle();s.app();await s.board([D('S20'),D('S5',1)]);assert.equal(s.ansicht(),null);assert.deepEqual(s.rest,[436,501]);
});
test('AD20 Mehrere Ausfälle hintereinander mit und ohne Handeingabe',async()=>{
 const s=await start(match());await s.board(NETZ);s.hand('T20');await s.board(V1.slice(0,1),900);await s.board(NETZ);await s.board(V1.slice(0,2),900);await s.board(NETZ);s.hand('D16');await s.board(V1,900);
 assert.deepEqual(s.rest,[404,501]);assert.equal(s.m.log.length,3);await s.board([]);await s.board(NETZ);await s.board(['S19'],900);assert.deepEqual(s.rest,[404,482]);stimmtUeberein(s);
 // Übung: Eine Handeingabe aus dem ersten Ausfall darf keinen Dart des zweiten verschlucken
 const t=await start(uebung());await t.board(NETZ);trHand(t,'D16');await t.board([],900);await t.board(NETZ);await t.board(['D16'],900);assert.deepEqual(trDarts(t),['D16','D16']);
});
test('AD21 Überlauf des Zwischenspeichers in der Übung: sichtbar, nichts erfunden',async()=>{
 const t=new Stand(uebung());t.quelle({keep:4});await t.board([]);for(let i=0;i<4;i++){t.liste=[D('D16')];await t.src.pollOnce();t.liste=[];await t.src.pollOnce();}
 t.nimm();assert.equal(t.ansicht().grund,'puffer');assert.equal(trDarts(t).length,0);t.waehle('bereits');assert.equal(trDarts(t).length,2,'nur die belegten Darts');
});
test('AD22 Wechsel zwischen Handeingabe und Autodarts: kein Dart doppelt',async()=>{
 const s=await start(match());await s.board(['T20']);s.opt={modus:'aus'};s.hand('S5');await s.board([D('T20'),D('S5',1)]);assert.deepEqual(s.rest,[436,501]);s.opt={};await s.board([D('T20'),D('S5',1),D('D16',2)]);
 assert.deepEqual(s.rest,[404,501]);assert.equal(s.m.log.length,3);await s.board([]);await s.board(['S19']);assert.deepEqual(s.rest,[404,482]);
});
test('AD23 Absturz im laufenden Match: gespeicherter Stand, dieselben Darts zählen nicht noch einmal',async()=>{
 const s=await start(match());await s.board(V1.slice(0,2));const platte=s.speicher.get(S.KEY);await s.board(V1);s.speicher.set(S.KEY,platte);s.quelle();s.app();
 await s.board(V1);assert.ok(s.ansicht(),'der letzte Dart war noch nicht auf der Platte');assert.deepEqual(s.ansicht().neuAmBoard,[false,false,true]);assert.equal(s.ansicht().optionen[0].was,'Wertet D16 für Anna.');s.waehle('uebernehmen');assert.deepEqual(s.rest,[404,501]);assert.equal(s.m.log.length,3);stimmtUeberein(s);
});
test('AD24 Zuordnung zum Spielerprofil: Archiv und Match nennen dieselbe Person',async()=>{
 const s=await start(match({},['ich','v','c'],['Anna','Ben','Cem'].map(mensch)));await s.board(V1);await s.board(NETZ);await s.board(V2,30000);s.waehle('uebernehmen');await s.board([]);await s.board(['S19']);
 assert.deepEqual(s.archiv().map(r=>r.spieler),['ich','ich','ich','v','v','v','c']);assert.deepEqual(auto(s).map(x=>s.db.active.playerIds[x[0]]),s.rows.map(r=>r.spieler));
});
test('Alle Spielarten: identische Aufnahme nach Ausfall wird gefragt und dem Nächsten zugeordnet',async()=>{
 for(const game of Object.keys(V.GAMES)){
  const s=await start(V.newMode({id:'m-'+game,game,players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5})),z=()=>V.replayMode(s.db.active);
  await s.board(V1);const erste=z().log.length;await s.board(NETZ);await s.board(V2,30000);if(erste<3||z().turn!==1)continue;
  assert.ok(s.ansicht(),game);s.waehle('uebernehmen');assert.deepEqual(z().log.map(d=>d.player),[0,0,0,1,1,1],game);
 }
});
// Ganze Abende mit zufälligen Ausfällen. Der Prüfstand kennt die Wahrheit: Entweder die App wertet richtig, oder sie fragt.
test('Zufällige Abende mit wenigen Feldern: nie still falsch gewertet, jede Frage hat eine richtige Antwort',async()=>{
 let z=20261227;const rnd=n=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return Math.floor(z/4294967296*n);},felder=['T20','S20','S5'];let fragen=0,ausfaelle=0;
 for(let lauf=0;lauf<150;lauf++){
  const s=await start(match({mode:901})),soll=[];let brett=[];
  const ort=(h,i)=>{const d=D(h,i);return {...d,coords:{x:d.coords.x+rnd(41)-20,y:d.coords.y+rnd(9)-4}};};
  const klaere=wo=>{for(let k=0;k<4&&s.ansicht();k++){fragen++;const v=s.ansicht(),passt=v.optionen.filter(o=>!o.fehler&&!['bereits'].includes(o.id)||o.id==='bereits').find(o=>{const r=W.entscheide(s.db,{id:v.id,marke:v.marke,option:o.id,daten:{hits:['MISS','MISS']}},{...s.opt});if(!r.ok)return false;const l=S.replay(r.db.active).log.map(d=>d.hit.label==='Fehl'?'MISS':d.hit.label);return JSON.stringify(l)===JSON.stringify(soll);});
    assert.ok(passt,'Lauf '+lauf+' '+wo+': keine passende Antwort. '+JSON.stringify([soll,s.treffer,v.optionen.map(o=>o.was)]));s.waehle(passt.id);}
   assert.deepEqual(s.treffer,soll,'Lauf '+lauf+' '+wo);};
  for(let v=0;v<6;v++){
   const n=rnd(4);let weg=false; // Ausfall beginnt nach Dart n dieser Aufnahme (3 = kein Ausfall hier)
   for(let d=0;d<3;d++){if(d===n){weg=true;ausfaelle++;await s.board(NETZ,300);}const h=felder[rnd(3)];soll.push(h);brett=[...brett,ort(h,d)];if(weg)s.t+=3000;else await s.board(brett,700);}
   if(weg&&rnd(2)){await s.board(brett,1000+rnd(20000));weg=false;klaere('nach Aufnahme '+v);}
   if(weg){brett=[];await s.board([],9000);
    // Darts gezogen, bevor die Verbindung zurück war: Die Aufnahme lässt sich nur von Hand nachtragen
    if(s.ansicht()){s.waehle('hand');}for(const h of soll.slice(s.treffer.length))s.hand(h);const w=s.ansicht();if(w)s.speichere(W.entscheide(s.db,{id:w.id,option:'fertig'}).db);s.nimm();assert.deepEqual(s.treffer,soll,'von Hand, Lauf '+lauf);
   }else{brett=[];const spaet=rnd(4)===0;if(spaet){ausfaelle++;await s.board(NETZ,300);await s.board([],5000);}else await s.board([],1500);assert.equal(s.ansicht(),null,'Lauf '+lauf+' nach dem Ziehen');}
  }
  assert.deepEqual(s.treffer,soll);stimmtOhne501(s);
 }
 assert.ok(ausfaelle>300&&fragen>10,ausfaelle+' Ausfälle, '+fragen+' Fragen');
});
function stimmtOhne501(s){const rows=new Map(s.archiv().filter(r=>!r.zurueck).map(r=>[r.id,r.hit]));for(const x of s.db.active.actions)if(x.cameraEvent)assert.equal(rows.get(JSON.parse(x.cameraEvent)[1]),x.hit);for(const p of s.db.active.positions??[]){const d=s.m.log[p.n-1];assert.equal(d.hit.label,p.hit);}}

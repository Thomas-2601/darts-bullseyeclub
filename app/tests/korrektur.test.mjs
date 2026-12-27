// Direkte Wurfkorrektur: Vorschau, Folgen, Zugfolge. Jede Aufnahme behält ihren Werfer, nichts fällt unbemerkt weg.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as V from '../web/modes.mjs';
import * as T from '../web/team-match.mjs';
import * as M from '../modules/src/index.mjs';
import * as W from '../web/wurf-eingang.mjs';
import * as K from '../web/korrektur.mjs';
import {neuRechnen,stellePasst} from '../web/zugfolge.mjs';
import {spielModell,spielHtml} from '../web/spiel-ansicht.mjs';
import {D,mensch,match,start,uebung,NETZ} from './wurf-stand.mjs';
const wirf=(a,...l)=>l.reduce((x,h)=>S.matchAction(x,h==='end'||h==='bot'?{type:h}:{type:'dart',hit:h}),a);
const spiel=a=>{const m=S.replay(a);return {rest:m.players.map(p=>p.remaining),wer:m.finished?null:m.players[m.turn].name,dart:m.visitDarts,zug:m.log.map(d=>m.players[d.player].name[0]+(d.hit.label==='Fehl'?'MISS':d.hit.label)).join(' '),m};};
const a101=(...l)=>wirf(match({mode:101}),...l);

test('S20 zu T20: 481 wird 441, ein Dart, Abbrechen lässt alles, wie es war',()=>{
 const a=wirf(match(),'S20'),vor=JSON.stringify(a);assert.deepEqual(spiel(a).rest,[481,501]);const v=K.vorschau(a,0,'T20');
 assert.deepEqual([v.ok,v.dart.spieler,v.dart.leg,v.dart.aufnahme,v.dart.dart,v.dart.hit,v.neu],[true,'Anna',1,1,1,'S20','T20']);assert.deepEqual(v.reste,[{name:'Anna',alt:481,neu:441}]);assert.deepEqual(v.folgen,['Am Wurf bleibt Anna, Dart 2.']);
 assert.equal(JSON.stringify(a),vor,'die Vorschau ändert nichts');assert.deepEqual(spiel(v.active).rest,[441,501]);assert.equal(spiel(v.active).m.log.length,1);
});
test('Alle üblichen Verwechslungen: Single, Doppel, Triple, daneben, Bull',()=>{
 for(const [alt,neu,rest] of [['S20','T20',441],['T20','S20',481],['S16','D16',469],['MISS','T19',444],['T19','MISS',501],['SB','DB',451],['DB','SB',476]]){const v=K.vorschau(wirf(match(),alt),0,neu);assert.deepEqual(spiel(v.active).rest,[rest,501],alt+'→'+neu);}
 assert.ok(K.naheliegend('S20').includes('T20')&&K.naheliegend('S20').includes('S5')&&K.naheliegend('S20').includes('S1'));
 assert.deepEqual(['t20','20','D 16','bull','50','0','daneben','Triple 7','d25','21','x'].map(K.leseFeld),['T20','S20','D16','SB','DB','MISS','MISS','T7','DB',null,null]);
});
test('Zweiter Dart geändert, erster und dritter bleiben, der Gegner behält seinen Wurf',()=>{
 const a=wirf(match(),'T20','S5','D16','S19');const v=K.vorschau(a,1,'S20');assert.equal(spiel(v.active).zug,'AT20 AS20 AD16 BS19');assert.deepEqual(spiel(v.active).rest,[389,482]);assert.deepEqual(v.folgen,['Am Wurf bleibt Ben, Dart 2.']);
 assert.equal(K.ort(K.dartListe(a)[0]),'Ben · Leg 1 · Aufnahme 1 · Dart 1');assert.equal(K.ort(K.dartListe(a)[1]),'Anna · Leg 1 · Aufnahme 1 · Dart 3');
});
test('Nachträgliches Überwerfen: spätere Darts derselben Aufnahme zählen nicht, der Gegner behält seine',()=>{
 let a=a101('T20','S1','MISS','MISS','MISS','MISS','S10','S10','S10','S7');assert.deepEqual(spiel(a).rest,[10,94]); // Anna 40 → 10, Ben 101 → 94
 const v=K.vorschau(a,6,'T20');assert.equal(v.ok,true);assert.deepEqual(spiel(v.active).rest,[40,94]);assert.equal(spiel(v.active).zug,'AT20 AS1 AMISS BMISS BMISS BMISS AT20 BS7');
 assert.ok(v.folgen.some(f=>/Anna überwirft damit/.test(f)));assert.ok(v.folgen.some(f=>/S10 und S10 danach zählen nicht mehr/.test(f)));assert.equal(v.streicht,0);
 // Und zurück: nicht mehr überworfen, aber Ben hat schon geworfen. Die Aufnahme endet mit den geworfenen Darts.
 const w=K.vorschau(v.active,6,'S20');assert.deepEqual(spiel(w.active).rest,[20,94]);assert.equal(spiel(w.active).wer,'Ben');assert.ok(w.folgen.some(f=>/nicht mehr überworfen/.test(f)));assert.ok(w.folgen.some(f=>/hätte noch werfen dürfen/.test(f)));
 // Hat noch niemand geworfen, darf Anna weiterwerfen
 a=a101('T20','S1','MISS','MISS','MISS','MISS','T20');const o=K.vorschau(a,6,'S20');assert.equal(spiel(o.active).wer,'Anna');assert.equal(spiel(o.active).dart,1);assert.deepEqual(o.folgen.at(-1),'Am Wurf ist dann Anna, Dart 2.');
});
test('Nachträgliches Finish: Spiel endet nach den Regeln, danach Geworfenes wird einzeln genannt',()=>{
 const a=a101('T20','S1','MISS','MISS','MISS','MISS','S20'),v=K.vorschau(a,6,'D20');assert.equal(spiel(v.active).m.finished,true);assert.equal(spiel(v.active).m.winner,0);assert.ok(v.folgen.includes('Damit gewinnt Anna das Spiel.'));assert.equal(v.streicht,0);
 const b=wirf(a,'MISS','MISS','S19','S5'),w=K.vorschau(b,6,'D20');assert.equal(w.ok,true);assert.equal(w.streicht,2);assert.ok(w.folgen.some(f=>/Fehlwurf und Fehlwurf danach zählen nicht mehr/.test(f)),JSON.stringify(w.folgen));assert.ok(w.folgen.some(f=>/Gestrichen, weil das Spiel dann schon vorbei war: Ben S19, S5/.test(f)));assert.equal(spiel(w.active).m.log.length,7);
});
test('Ungültig gewordenes Finish: Spiel läuft weiter, im nächsten Leg wird nicht heimlich umgedeutet',()=>{
 const a=a101('T20','S1','MISS','MISS','MISS','MISS','D20');assert.equal(spiel(a).m.finished,true);const v=K.vorschau(a,6,'S20');assert.equal(spiel(v.active).m.finished,false);assert.deepEqual(spiel(v.active).rest,[20,101]);assert.ok(v.folgen.includes('Das Spiel ist damit nicht mehr gewonnen.'));assert.equal(v.folgen.at(-1),'Am Wurf ist dann Anna, Dart 2.');
 const zwei=wirf(match({mode:101,legs:{type:'firstTo',n:2},starter:{policy:'alternate',first:0}}),'T20','S1','MISS','MISS','MISS','MISS','D20'),b=wirf(zwei,'S19'),w=K.vorschau(b,6,'S20');assert.equal(w.ok,false);assert.match(w.fehler,/nächste Leg/);
 const leg=K.vorschau(wirf(match({mode:101,legs:{type:'firstTo',n:2},starter:{policy:'alternate',first:0}}),'T20','S1','MISS','MISS','MISS','MISS','S20'),6,'D20');assert.ok(leg.folgen.includes('Damit gewinnt Anna Leg 1.'));assert.equal(S.replay(leg.active).legNo,2);
});
test('Ältere Aufnahme geändert: spätere Aufnahme überwirft dadurch, Reihenfolge bleibt',()=>{
 const a=a101('S20','S1','S20','S5','S5','S5','S20','S20','MISS','S1');const v=K.vorschau(a,0,'T20'); // Anna danach nur noch 20 Rest: S20 überwirft (Rest 0 ohne Doppel)
 assert.equal(v.ok,true);assert.equal(spiel(v.active).zug,'AT20 AS1 AS20 BS5 BS5 BS5 AS20 BS1');assert.deepEqual(spiel(v.active).rest,[20,85]);assert.ok(spiel(v.active).m.log[6].bust);
 assert.ok(v.folgen.length>1,JSON.stringify(v.folgen));
});
test('Computer hat schon geworfen: seine Aufnahme bleibt, die Korrektur geht an den Menschen',()=>{
 const a=wirf(match({},['ich','bot:3'],[mensch('Anna'),{name:'CPU',bot:3}]),'T20','S5','D16','bot'),v=K.vorschau(a,0,'S20');assert.equal(v.ok,true);assert.equal(spiel(v.active).rest[0],444);assert.equal(spiel(v.active).rest[1],spiel(a).rest[1]);assert.equal(K.dartListe(a).length,3,'Darts des Computers sind nicht wählbar');
 const b=wirf(match({mode:101},['ich','bot:3'],[mensch('Anna'),{name:'CPU',bot:3}]),'T20','S1','MISS','bot');const w=K.vorschau(b,2,'D20');assert.ok(w.folgen.some(f=>/CPU eine Aufnahme/.test(f)));assert.equal(w.streicht,1);
});
test('Autodarts meldet denselben Wurf erneut oder ändert ihn: die Korrektur bleibt eindeutig',async()=>{
 const s=await start(match());await s.board([D('S20')]);const v=K.vorschau(s.db.active,0,'T20');s.speichere({...s.db,active:v.active});assert.deepEqual(s.rest,[441,501]);
 s.nimm({status:s.src.status(),events:s.src.journal(0)});await s.board([D('S20')]);assert.deepEqual(s.rest,[441,501]);await s.board([D('S20'),D('S5',1)]);assert.deepEqual(s.rest,[436,501]);
 assert.equal(s.archiv()[0].hit,'T20');assert.equal(s.rows[0].urspruenglich,'S20');
 const marke=K.merkmal(s.db.active,0);await s.board([D('S19'),D('S5',1)]);assert.notEqual(K.merkmal(s.db.active,0),marke,'der Dialog merkt die Änderung aus Autodarts');assert.deepEqual(s.rest,[477,501]);
 const m2=K.merkmal(s.db.active,0);await s.board([D('S19'),D('S5',1),D('S1',2)]);assert.notEqual(K.merkmal(s.db.active,0),m2,'und weitere Würfe');s.app();assert.deepEqual(s.rest,[476,501],'Neustart');
});
test('Ausfall nach der Korrektur fragt nicht nach dem alten Feld',async()=>{
 const s=await start(match());await s.board([D('S20')]);s.speichere({...s.db,active:K.vorschau(s.db.active,0,'T20').active});await s.board(NETZ);await s.board([D('S20'),D('S5',1)],20000);assert.equal(s.ansicht(),null);assert.deepEqual(s.rest,[436,501]);
});
test('Unpassende Stelle wird kein Messwert, eine knappe bleibt',async()=>{
 assert.equal(stellePasst({x:0,y:130},'S20'),true);assert.equal(stellePasst({x:0,y:130},'T20'),false);assert.equal(stellePasst({x:0,y:109},'T20'),true,'2 mm neben dem Draht');assert.equal(stellePasst({x:0,y:166},'MISS'),true);assert.equal(stellePasst({x:0,y:100},'MISS'),false);assert.equal(stellePasst(null,'S20'),false);assert.equal(stellePasst({x:0,y:0},'DB'),true);
 for(const [y,behalten] of [[130,false],[109,true]]){
  const s=await start(match());await s.board([{segment:{name:'S20'},coords:{x:3,y}}]);s.archiv();s.speichere({...s.db,active:K.vorschau(s.db.active,0,'T20').active});
  const r=s.archiv()[0];assert.equal(r.hit,'T20');assert.equal(!!r.pos,behalten,'Archiv '+y);assert.equal(s.db.active.positions[0].unpassend,behalten?undefined:true);
  s.speichere({...s.db,active:K.vorschau(s.db.active,0,'S20').active});assert.equal(s.db.active.positions[0].unpassend,undefined,'zurück geändert passt die Stelle wieder');
 }
});
test('Training: Dart geändert, Auswertung und Archiv folgen, Übung kann früher enden',async()=>{
 const s=await start(uebung({target:'D16',limit:3}));await s.board([D('S16')]);await s.board([D('S16'),D('D16',1)]);const v=K.vorschau(s.db.active,0,'D16');assert.equal(v.ok,true);assert.equal(K.ort(v.dart),'Dart 1');s.speichere({...s.db,active:v.active});assert.equal(M.evaluate(s.db.active.session).hits,2);assert.equal(s.archiv()[0].hit,'D16');
});
test('Spielarten und Doppel: Korrektur behält Werfer, Folgen stimmen mit dem Nachspielen überein',()=>{
 for(const game of Object.keys(V.GAMES)){
  let a=V.newMode({id:'m-'+game,game,players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5});for(const h of ['S5','S1','S20','S19','S2']){a=V.modeAction(a,{type:'dart',hit:h});}
  const vor=V.replayMode(a).log.map(d=>d.player),v=K.vorschau(a,1,'T17');assert.equal(v.ok,true,game+': '+v.fehler);assert.deepEqual(V.replayMode(v.active).log.map(d=>d.player),vor,game);assert.equal(v.dart.aufnahme,1);
 }
 let t=T.newTeam({id:'t',teams:[{name:'A',players:['Anna','Ben']},{name:'B',players:['Cem','Dana']}],playerIds:['ich','v','c','d'],options:{mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},seed:3}});
 for(const h of ['T20','S5','S1','S19'])t=T.teamAction(t,{type:'dart',hit:h});const v=K.vorschau(t,0,'S20');assert.deepEqual(v.reste,[{name:'A',alt:435,neu:475}]);
});
test('Zufällige Partien: Korrektur entspricht dem Nachspielen von Hand, kein Dart wechselt den Werfer',()=>{
 let z=99;const rnd=n=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return Math.floor(z/4294967296*n);},f=['T20','S20','S5','D16','D8','S1','MISS','D20','S19'];let moeglich=0,abgelehnt=0;
 for(let k=0;k<400;k++){
  let a=match({mode:101,legs:{type:'firstTo',n:2},starter:{policy:'alternate',first:0}});const n=5+rnd(60);for(let i=0;i<n;i++){const m=S.replay(a);if(m.finished)break;a=S.matchAction(a,{type:'dart',hit:f[rnd(f.length)]});}
  const i=rnd(a.actions.length),neu=f[rnd(f.length)],alt=S.replay(a).log;let r;try{r=neuRechnen(a,i,neu);}catch{abgelehnt++;continue;}moeglich++;
  const m=S.replay(r.active),weg=new Set(r.gestrichen.map(g=>g.aktion)),erwartet=alt.map((d,j)=>[d.player,j===i?neu:a.actions[j].hit]).filter((_,j)=>!weg.has(j));
  assert.deepEqual(m.log.map((d,j)=>[d.player,d.hit.label==='Fehl'?'MISS':d.hit.label]),erwartet,'Partie '+k);assert.equal(m.log.length+weg.size,alt.length,'jeder Dart ist gewertet oder genannt');
 }
 assert.ok(moeglich>250&&abgelehnt>5,moeglich+' möglich, '+abgelehnt+' abgelehnt');
});
test('Angezeigte Darts sind Knöpfe mit Spieler und Nummer, im Zuschauerfenster nie',()=>{
 const esc=x=>String(x??''),a=wirf(match(),'T20','S5','D16','S19'),o=spielModell(a,{name:'Anna'}),h=v=>spielHtml(o,{esc,ansicht:v});
 for(const v of ['standard','fokus','tv','analyse']){assert.match(h(v),/data-action="wk:3"[^>]*aria-label="Ben, Dart 1, S19, korrigieren"/);assert.match(h(v),/data-action="wk:1"[^>]*aria-label="Letzte Aufnahme von Anna, Dart 2, S5, korrigieren"/);}
 assert.ok(!spielHtml(o,{esc,ansicht:'tv',schreibgeschuetzt:true}).includes('wk:'));
 const b=wirf(match({},['ich','bot:3'],[mensch('Anna'),{name:'CPU',bot:3}]),'T20','S5','D16','bot');const hb=spielHtml(spielModell(b),{esc});assert.match(hb,/Letzte Aufnahme Anna/);assert.match(hb,/wk:0/);
 const ende=a101('T20','S1','MISS','MISS','MISS','MISS','D20');assert.match(spielHtml(spielModell(ende),{esc}),/wk:6/,'auch das Finish lässt sich berichtigen');
 for(const game of Object.keys(V.GAMES)){let m=V.newMode({id:'x',game,players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5});for(const x of ['S5','S1','S20','S19'])m=V.modeAction(m,{type:'dart',hit:x});const t=spielHtml(spielModell(m),{esc});assert.match(t,/wk:3/,game);assert.match(t,/wk:0/,game);}
 const tr={kind:'training',session:['D16','S16','D16','S5'].reduce((s,x)=>M.recordDart(s,x),uebung().session)};assert.match(spielHtml(spielModell(tr),{esc}),/wk:3/);assert.match(spielHtml(spielModell(tr),{esc}),/wk:0/);
});

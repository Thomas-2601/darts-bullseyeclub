// Gemeinsames Spielmodell hinter Standard, Fokus, TV und Analyse: Checkout-Hilfe, Bust, Undo, alle Spielarten.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as V from '../web/modes.mjs';
import * as M from '../modules/src/index.mjs';
import * as A from '../web/spiel-ansicht.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),mensch=name=>({name,bot:null}),IDS=['ich','b','c','d'];
const x01=(o={},namen=['Anna','Ben'])=>S.newMatch({mode:101,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:namen.map(mensch),seed:1,...o},IDS.slice(0,namen.length));
const wirf=(a,...hits)=>hits.reduce((x,hit)=>S.matchAction(x,{type:'dart',hit}),a);
const modell=a=>A.spielModell(a,{name:'Anna'}),html=(a,o={})=>A.spielHtml(modell(a),{esc,...o});
test('Weg: 42 mit zwei Darts S10 → D16, 36 mit einem Dart D18, Grenzen je Endregel',()=>{
 assert.equal(A.weg(42,2).text,'S10 → D16');assert.equal(A.weg(36,1).text,'D18');assert.equal(A.weg(170,3).art,'finish');assert.notEqual(A.weg(169,3)?.art,'finish');assert.equal(A.weg(180,3,'master').art,'finish');assert.equal(A.weg(1,3,'straight').text,'S1');assert.equal(A.weg(1,3),null);assert.equal(A.weg(40,0),null);assert.equal(A.weg(501,3),null);
});
test('X01: Empfehlung folgt jedem Dart, Bust setzt zurück und nennt den nächsten Werfer, Undo stellt her, Finish mit Dart eins',()=>{
 let a=wirf(x01(),'T9','S16','S16','T20','S1','S1','MISS');let m=modell(a);assert.equal(m.spieler[0].gross,42);assert.equal(m.wurf.weg.text,'S10 → D16');assert.equal(m.wurf.uebrig,2);
 a=wirf(a,'S6');m=modell(a);assert.deepEqual([m.spieler[0].gross,m.wurf.uebrig,m.wurf.weg.text],[36,1,'D18']);
 const vor=a;a=wirf(a,'T20');m=modell(a);assert.equal(m.spieler[0].gross,42,'Bust: Rest vom Beginn der Aufnahme');assert.equal(m.wurf.name,'Ben');assert.equal(m.zuletzt.bust,true);assert.match(html(a),/BUST/);assert.match(html(a),/Ben am Wurf/);
 assert.deepEqual(modell(S.undoAction(a)),modell(vor));
 a=wirf(a,'MISS','MISS','MISS','S10','MISS','MISS','MISS','MISS','MISS');assert.equal(modell(a).wurf.weg.text,'D16');a=wirf(a,'D16');m=modell(a);assert.equal(m.fertig,true);assert.equal(m.wurf,null);assert.equal(m.spieler[0].gross,0);assert.equal(m.spieler[0].sieger,true);
});
test('X01: Entwurf aus der Handeingabe steht in den Feldern, zählt aber noch nicht zum Rest',()=>{
 const a={...x01({mode:501}),pendingVisit:[{hit:'T20'},{hit:'S20'}]},m=modell(a);assert.deepEqual([m.wurf.darts,m.wurf.uebrig,m.spieler[0].gross],[['T20','S20'],1,501]);
});
test('Double-In: Hinweis zum Öffnen, keine Empfehlung vor dem Öffnen',()=>{
 let m=modell(x01({mode:301,start:'double'}));assert.match(m.wurf.hinweis,/Doppel zum Öffnen/);assert.equal(m.wurf.weg,null);m=modell(wirf(x01({mode:301,start:'double'}),'D20'));assert.equal(m.spieler[0].gross,261);assert.equal(m.wurf.hinweis,'');
});
test('Jede registrierte Spielart liefert zu jedem Zeitpunkt ein vollständiges Modell mit genau einem aktiven Werfer',()=>{
 const hits=['S20','D1','T20','S15','D16','MISS','T19','SB','DB','S1','D2','S3'];
 for(const g of Object.keys(V.GAMES)){let a=V.newMode({id:'x',game:g,players:['Anna','<b>Ben</b>','Kim'].map(mensch),playerIds:IDS.slice(0,3),seed:2});
  for(let i=0;i<14;i++){const m=modell(a);assert.equal(m.spieler.length,3,g);if(m.fertig)break;assert.equal(m.spieler.filter(s=>s.aktiv).length,1,g);assert.ok(m.wurf.uebrig>=1&&m.wurf.uebrig<=3,g);assert.ok(m.titel&&m.stand,g);
   for(const s of m.spieler)assert.ok(s.gross!=null&&!/undefined|NaN/.test(String(s.gross)+s.klein),g);
   for(const [v] of A.ANSICHTEN){const h=html(a,{ansicht:v});assert.ok(!/undefined|NaN|\[object/.test(h),g+' '+v);assert.ok(!h.includes('<b>Ben</b>'),'Name wird maskiert');}
   a=V.modeAction(a,{type:'dart',hit:hits[i%hits.length]});}}
});
test('Halve It, Shanghai, ATC und Killer nennen das, was der nächste Dart braucht',()=>{
 const neu=(game,n=1)=>V.newMode({id:'x',game,players:['Anna','Ben'].slice(0,n).map(mensch),playerIds:IDS.slice(0,n),seed:2}),w=(a,...h)=>h.reduce((x,hit)=>V.modeAction(x,{type:'dart',hit}),a);
 let a=w(neu('halveit'),'S15','S15','S15');assert.equal(modell(a).wurf.ziel,16);a=w(a,'S1','S1');const vorher=modell(a).spieler[0].gross;assert.match(modell(a).wurf.hinweis,new RegExp('bleiben '+Math.floor(vorher/2)+' von '+vorher));a=w(a,'S1');assert.equal(modell(a).spieler[0].gross,Math.floor(vorher/2),'Hinweis und Engine stimmen überein');
 a=w(neu('shanghai'),'S1','D1');assert.match(modell(a).wurf.hinweis,/noch T1/);a=w(neu('atc-double'),'S1');assert.equal(modell(a).wurf.ziel,'D1');a=w(a,'D1');assert.equal(modell(a).wurf.ziel,'D2');
 const k=modell(neu('killer',2));assert.match(k.wurf.ziel,/^D\d+$/);assert.match(k.wurf.hinweis,/Erst selbst Killer/);
});
test('Partyspiele nennen Ziel, Wertung und was der nächste Dart bewirkt',()=>{
 const neu=(game,n=2)=>V.newMode({id:'x',game,players:['Anna','Ben','Kim'].slice(0,n).map(mensch),playerIds:IDS.slice(0,n),seed:2}),w=(a,...h)=>h.reduce((x,hit)=>V.modeAction(x,{type:'dart',hit}),a);
 let a=w(neu('gotcha'),'S20','S18','MISS'),m=modell(a);assert.deepEqual(m.spieler.map(s=>s.gross),[38,0]);assert.equal(m.spieler[0].klein,'noch 263 · Platz 1');assert.match(m.wurf.hinweis,/D19 wirft Anna auf 0/);assert.equal(m.wurf.ziel,'noch 301');
 m=modell(w(a,'D19'));assert.equal(m.stand,'Anna zurück auf 0');assert.equal(m.spieler[0].gross,0);assert.equal(m.wurf.summe,38);
 a=w(neu('gotcha'),...Array(5).fill(['T20','MISS','MISS','MISS','MISS','MISS']).flat().slice(0,30));m=modell(a);assert.equal(m.spieler[0].gross,300);assert.equal(m.wurf.ziel,'S1');assert.match(m.wurf.hinweis,/S1 gewinnt/);
 assert.equal(modell(w(a,'S5')).zuletzt.bust,true);assert.equal(modell(w(a,'S1')).spieler[0].sieger,true);
 m=modell(neu('golf9'));assert.equal(m.stand,'Loch 1 / 9 · wenigste Schläge gewinnen');assert.equal(m.wurf.ziel,1);assert.equal(m.wurf.summe,null);a=w(neu('golf9'),'S1');assert.equal(modell(a).wurf.summe,4);a=w(a,'D1');m=modell(a);assert.equal(m.wurf.name,'Ben','Doppel beendet das Loch');a=w(a,'MISS','MISS','MISS');m=modell(a);assert.deepEqual(m.spieler.map(s=>s.klein),['Schläge · Platz 1','Schläge · Platz 2']);assert.equal(m.wurf.ziel,2);
 a=neu('baseball');for(let i=0;i<54;i++)a=w(a,'MISS');m=modell(a);assert.equal(m.stand,'Verlängerung · Inning 10');assert.equal(m.wurf.ziel,10);
 a=w(neu('bermuda',1),'S12','S12','S12','S13','MISS','MISS','MISS','MISS');m=modell(a);assert.match(m.wurf.hinweis,/bleiben 24 von 49/);a=w(a,'MISS');m=modell(a);assert.equal(m.spieler[0].gross,24);assert.equal(m.wurf.ziel,'Jedes Doppel');
});
test('Training: Ziel, Fortschritt und Darts dieser Aufnahme; Ansichtsschlüssel trennt die Spielarten',()=>{
 const s={...M.createSession('segment',{id:'t',playerId:'ich',startedAt:'2026-12-27T10:00:00.000Z',options:{target:'D16',limit:30}}),events:['S16','D16','MISS','D16'].map(hit=>({hit}))},m=modell({kind:'training',session:s});
 assert.equal(m.training.ziel,'D16');assert.equal(m.training.zaehler,'2 von 4');assert.deepEqual([m.wurf.darts,m.wurf.uebrig],[['D16'],2]);
 assert.deepEqual([{kind:'match'},{kind:'mode',game:'killer'},{kind:'training'},{kind:'team'}].map(A.ansichtSchluessel),['x01','killer','training','team']);
 assert.ok(!/data-action/.test(A.spielHtml(m,{esc,umschalter:false,schreibgeschuetzt:true})),'Zuschaueransicht ohne Bedienelemente');
});

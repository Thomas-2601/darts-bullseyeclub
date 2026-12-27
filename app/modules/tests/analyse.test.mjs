// Etappe 4: Matchbericht, Wurfliste, Doppelmatrix und Elo. Erzeugte Testpartien.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
import * as S from '../../web/store.mjs';
import * as E from '../../engine/src/engine/index.js';
const partie=(hits,{mode=101,legs=1,sets=1,end='double',id='m1',date='2026-12-20T18:00:00.000Z',ids=['ich','ben'],namen=['Anna','Ben'],aims={}}={})=>{
 let a=S.newMatch({players:namen.map(name=>({name,bot:null})),mode,start:'straight',end,legs:{type:'firstTo',n:legs},sets:{type:'firstTo',n:sets},starter:{policy:'alternate',first:0},seed:1},ids);
 hits.forEach((h,i)=>a=S.matchAction(a,{type:'dart',hit:h,...(aims[i]?{aim:aims[i]}:{})}));const m=S.replay(a);return {id,date,playerIds:ids,record:E.toRecord(m)};
};
const opt={playerId:'ich',asOf:'2026-12-27T18:00:00.000Z'};
test('Average: 60 Punkte in drei Darts und 40 in einem ergeben 75 je drei Darts',()=>{
 const p=partie(['S20','S20','S20','MISS','MISS','MISS','S1','MISS','MISS','MISS','MISS','MISS','D20'],{mode:101}),b=M.matchBericht(p.record);
 assert.equal(b.spieler[0].punkte,101);assert.equal(b.spieler[0].darts,7);
 const k=M.kennzahlenAus([{aufnahmen:[{spieler:0,darts:Array(3).fill({feld:'S20',rest:100}),punkte:60,vorher:100},{spieler:0,darts:[{feld:'D20',rest:40}],punkte:40,vorher:40,checkout:true}],sieger:0}],0);
 assert.equal(k.average,75);assert.deepEqual([k.first9.d,k.first9.kurz],[4,1],'kurzes Leg wird ausgewiesen');
});
test('Bust zählt Darts ohne Punkte, Restkurve kehrt zum Aufnahmebeginn zurück',()=>{
 const p=partie(['T20','S1','S20','T20','T20','D1','D5','D5','S20','S20','D4','MISS','D10'].filter(Boolean).slice(0,5)),b=M.matchBericht(p.record);
 const v=b.legs[0].aufnahmen[1];assert.equal(v.bust,true);assert.equal(v.darts.length,2);assert.equal(b.spieler[1].average,0);assert.deepEqual(b.legs[0].kurven,[[101,20],[101,101]]);
});
test('Matchdarts nur bei echter Siegchance, Klassen disjunkt, kumulativ getrennt',()=>{
 // Leg 1 Anna: 61, dann D20. Leg 2 Ben beginnt.
 const l=['T20','S1','MISS','S1','S1','S1','D20', 'S1','S1','S1','T20','S1','MISS','S1','S1','S1','MISS','D20'],p=partie(l,{legs:2}),b=M.matchBericht(p.record),a=b.spieler[0];
 assert.equal(b.sieger,0);assert.deepEqual(a.finishDarts,{chancen:5,erfolge:2});assert.deepEqual(a.matchdarts,{chancen:3,erfolge:1},'erst im zweiten Leg');
 assert.equal(a.klassen.reduce((x,y)=>x+y),a.aufnahmen);assert.equal(a.klassen[1],2);assert.equal(a.ab60,2);assert.equal(a.ab100,0);assert.deepEqual(a.dartsJeLeg,[4,5]);
 assert.equal(b.entscheidend.leg,2);assert.equal(b.entscheidend.nr,1);assert.equal(b.entscheidend.aufnahme.punkte,61);
});
test('Doppelmatrix trennt Feldtreffer, bestätigte Versuche und Chancen; D16 zeigt Fehlversuche',()=>{
 const s=M.completeSession({...M.createSession('segment',{id:'t1',playerId:'ich',startedAt:'2026-12-21T17:00:00.000Z',options:{target:'D16',limit:4}}),events:['D16','S16','S8','D8'].map(hit=>({hit}))},'2026-12-21T17:10:00.000Z');
 const p=partie(['T20','S9','MISS','MISS','MISS','MISS','S16','D8'],{}),fremd={...s,id:'t2',playerId:'ben'};
 const w=M.wurfliste({partien:[p],training:[s,fremd]},{...opt}),z=M.doppelMatrix(w.wuerfe),d16=z.find(x=>x.feld==='D16'),d8=z.find(x=>x.feld==='D8');
 assert.deepEqual([d16.getroffen,d16.versuche,d16.treffer,d16.quote,d16.chancen,d16.erfolge],[1,4,1,25,2,0]);// Fehlwurf und S16 bei 32 Rest: zwei Chancen
 assert.deepEqual([d8.getroffen,d8.versuche,d8.chancen,d8.erfolge],[2,0,1,1],'ein Treffer ohne Zielwahl ist kein Versuch');
 const auf=M.zielWuerfe(w.wuerfe,'D16');assert.deepEqual([auf.n,auf.treffer],[4,1]);assert.deepEqual(auf.verteilung,{D16:1,S16:1,S8:1,D8:1});assert.equal(M.zielWuerfe(w.wuerfe,'D16',2).n,1);
 assert.equal(M.wurfliste({partien:[p],training:[s]},{...opt,quelle:'match'}).wuerfe.length,5);assert.equal(M.wurfliste({partien:[p],training:[s]},{...opt,tage:7}).wuerfe.length,4,'Partie liegt 8 Kalendertage zurück');
});
test('Zielwahl im Match wird Versuch, Positionen nur bei passender Feldfolge',()=>{
 const p=partie(['T20','S9','MISS','MISS','MISS','MISS','S16','D8'],{aims:{6:'D16'}}),felder=['T20','S9','MISS','S16','D8'],zeilen=felder.map((hit,i)=>({id:'w'+i,hit,spieler:'ich',sitzung:'m1',pos:{x:i,y:0}}));
 const w=M.wurfliste({partien:[p],wuerfe:zeilen},opt);assert.equal(M.zielWuerfe(w.wuerfe,'D16').n,1);assert.deepEqual(w.wuerfe.map(d=>d.pos?.x),[0,1,2,3,4]);
 const teil=M.wurfliste({partien:[p],wuerfe:zeilen.filter((_,i)=>i!==1)},opt).wuerfe.map(d=>d.pos?.x??null);assert.deepEqual(teil,[0,null,2,3,4]);
 assert.ok(M.wurfliste({partien:[p],wuerfe:zeilen.map(z=>({...z,hit:'S1'}))},opt).wuerfe.every(d=>!d.pos),'widersprüchliche Zeilen erfinden keine Position');
});
test('Wechselnde Übungsziele kommen aus der Übungsregel, Checkout-Wege sind kein Ziel',()=>{
 const s={...M.createSession('double-clock',{id:'dc',playerId:'ich',startedAt:'2026-12-21T17:00:00.000Z'}),events:['D1','S2','D2'].map(hit=>({hit}))};assert.deepEqual(M.uebungsZiele(s),['D1','D2','D2']);
 const c={...M.createSession('checkout-random',{id:'cr',playerId:'ich',startedAt:'2026-12-21T17:00:00.000Z',options:{min:40,max:40,attempts:2}}),events:[{hit:'S20'}]};assert.deepEqual(M.uebungsZiele(c),[null]);
});
test('Elo: 1500, K 24, chronologisch, ohne Computer, Korrektur rechnet neu',()=>{
 const sieg=['T20','S9','D16'.replace('D16','MISS'),'MISS','MISS','MISS','S16','D8'],a=partie(sieg,{id:'a',date:'2026-12-01T10:00:00Z'}),b=partie(sieg,{id:'b',date:'2026-12-02T10:00:00Z',ids:['ben','ich'],namen:['Ben','Anna']});
 const e=M.eloListe([b,a,a]);assert.deepEqual(e.map(x=>[x.id,x.spiele,x.siege]),[['ben',2,1],['ich',2,1]]);assert.ok(Math.abs(e[0].wert+e[1].wert-3000)<1e-9);assert.ok(Math.abs(e[0].wert-(1488+24*(1-1/(1+10**(24/400)))))<1e-9);
 assert.equal(M.eloListe([a])[0].wert,1512);const bot=structuredClone(a);bot.record.players[1].bot=3;assert.deepEqual(M.eloListe([bot]),[]);const offen=structuredClone(a);offen.record.winner=null;assert.deepEqual(M.eloListe([offen]),[]);
});
test('Situationen und Abendbericht: gleiche Partie, klare Zuordnung, Mitternacht trennt den Abend nicht',()=>{
 const l=['T20','S1','MISS','S1','S1','S1','D20','S1','S1','S1','T20','S1','MISS','S1','S1','S1','MISS','D20'],a=partie(l,{legs:2,id:'a',date:'2026-12-26T22:30:00.000Z'}),b=partie(l,{legs:2,id:'b',date:'2026-12-27T00:30:00.000Z',ids:['ich','ben']});
 const s=M.situationen(M.wurfliste({partien:[a]},opt).legs);assert.deepEqual([s[0].links.darts,s[0].rechts.darts],[4,5]);assert.equal(s[0].links.average,75.75);assert.equal(s[1].links.darts,0,'Ben hatte keinen Matchball');assert.equal(s[0].genug,false);
 assert.equal(s[2].links.aufnahmen+s[2].rechts.aufnahmen,3,'erste Aufnahme ohne Gegnerstand zählt nicht mit');
 const e=M.abendBericht([a,b],opt);assert.deepEqual([e.tag,e.partien,e.legs,e.finish.wert,e.aufnahme.wert,e.kuerzestes.wert],['2026-12-26',2,4,40,61,4]);assert.deepEqual(e.duelle,[{namen:['Ben','Anna'],siege:[0,2]}]);assert.equal(e.spieler[0].name,'Anna');assert.equal(M.abendBericht([],opt),null);
});

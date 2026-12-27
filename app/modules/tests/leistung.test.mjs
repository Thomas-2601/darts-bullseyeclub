// Scoring, Doppel, Spielphasen und Gewichtung. Alle Daten sind künstlich und von Hand nachrechenbar.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
import {kuenstlich,zufall,wurfAuf} from '../../tests/kuenstlich.mjs';
import * as S from '../../web/store.mjs';
import * as E from '../../engine/src/engine/index.js';
const asOf='2026-12-27T12:00:00Z',tag=n=>new Date(Date.parse(asOf)-n*864e5).toISOString(),nah=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,a+' statt '+b);
let nr=0;const uebung=(mode,options,hits,n=1,playerId='ich')=>M.completeSession({...M.createSession(mode,{id:'u'+(++nr),playerId,startedAt:tag(n),options}),events:hits.map(hit=>({hit}))},tag(n));
const liste=(training,partien=[],wuerfe=[])=>M.wurfliste({training,partien,wuerfe},{playerId:'ich',asOf});
function partie(id,zuege,{mode=501,n=1,end='double'}={}){const a=S.newMatch({mode,start:'straight',end,legs:{type:'firstTo',n:5},sets:{type:'firstTo',n:1},starter:{policy:'alternate',first:0},players:[{name:'Ich',bot:null},{name:'Ben',bot:null}],seed:1},['ich','ben']),L=S.matchLaeufer({...a,id});for(const z of zuege)for(const h of z)L.tu(typeof h==='string'?{type:'dart',hit:h}:{type:'dart',...h});return {id,playerIds:['ich','ben'],date:tag(n),record:E.toRecord(L.stand())};}
test('Scoring-Kennzahlen von Hand: Average, Stufen, schwache Aufnahmen, Schwankung',()=>{
 const l=liste([uebung('high-score',{rounds:4},['T20','T20','T20','T20','T20','S20','S20','S5','S1','S20','S20','S20'])]),a=M.aufnahmenAus(l.wuerfe);assert.deepEqual(a.map(x=>x.punkte),[180,140,26,60]);assert.ok(a.every(M.freieAufnahme));
 const k=M.scoringKennzahlen(a);nah(k.average,406/4);nah(k.pro100,100*406/12);assert.deepEqual(k.ab.map(x=>x.n),[3,3,2,2,2]);assert.equal(k.n180,1);assert.equal(k.schwach.n,1);assert.equal(k.hoechste,180);nah(k.beste,380/3);assert.equal(k.genug,false);
 const m=406/4;nah(k.schwankung,Math.sqrt([180,140,26,60].reduce((s,x)=>s+(x-m)**2,0)/3));
});
test('High Score ist kein Training auf T20, Zahlenziele zählen nur bei bekanntem Ziel',()=>{
 const l=liste([uebung('high-score',{rounds:1},['T20','T20','T20']),uebung('segment',{target:'T20',limit:4},['T20','S1','S5','MISS']),uebung('100-20',{},Array.from({length:100},(_,i)=>i<30?'S20':i<40?'S5':'S1')),uebung('segment',{target:'D20',limit:2},['S20','D20'])]).wuerfe;
 const q=M.zahlQuoten(l,20);assert.equal(q.n,104);assert.equal(q.triple.n,1);assert.equal(q.sektor.n,31);assert.equal(q.nachbarSingles.n,72);assert.equal(q.aussen.n,1);
 assert.equal(M.zahlQuoten(l,19).n,0);assert.equal(l.filter(w=>w.zielText==='20').length,100);
});
test('Übung 20 gegen 19: Wechsel je Aufnahme und je Dart, Ziele stehen vor dem Wurf fest',()=>{
 const a=uebung('scoring-duel',{rounds:2},['T20','S20','S5','T19','S19','S3']),r=a.result;assert.equal(r.score,60+20+5+57+19+3);assert.equal(r.targets.T20.attempts,3);assert.equal(r.targets.T19.hits,1);assert.equal(r.done,true);
 assert.deepEqual(liste([a]).wuerfe.map(w=>w.ziel),['T20','T20','T20','T19','T19','T19']);
 const b=liste([uebung('scoring-duel',{rounds:1,wechsel:'dart',ring:'sektor'},['S20','S19','S1'])]).wuerfe;assert.deepEqual(b.map(w=>w.zielText),['20','19','20']);assert.deepEqual(b.map(w=>w.ziel),[null,null,null]);
 assert.throws(()=>M.createSession('scoring-duel',{id:'x',playerId:'ich',startedAt:tag(1),options:{a:20,b:20}}));
});
const zielSerie=(z,punkte,einheiten,start)=>Array.from({length:einheiten},(_,e)=>uebung('segment',{target:z,limit:30},Array.from({length:30},(_,i)=>{const t=z[0]==='T'?z:'T'+z,n=z.replace('T','');return (i+e)%30<punkte?t:'S'+n;}),start-e));
test('Scoringvergleich: klare Unterschiede werden empfohlen, unklare nicht, zu wenige verlangen eine Messung',()=>{
 const gut=liste([...zielSerie('T20',4,6,40),...zielSerie('T19',14,6,39)]).wuerfe,v=M.scoringVergleich(gut,{asOf,bevorzugt:'T20'});assert.equal(v.status,'empfehlung');assert.equal(v.empfehlung,'T19');assert.ok(v.paare[0].intervall.von>0);nah(v.ziele[0].durchschnitt,3*(4*60+26*20)/30);
 const wenig=M.scoringVergleich(liste([...zielSerie('T20',4,2,40),...zielSerie('T19',14,2,39)]).wuerfe,{asOf});assert.equal(wenig.status,'messen');assert.match(wenig.text,/noch 3 Einheiten/);assert.equal(wenig.empfehlung,undefined);
 const rnd=zufall(5),z=(t,s)=>Array.from({length:6},(_,e)=>uebung('segment',{target:t,limit:30},Array.from({length:30},()=>wurfAuf(t,rnd,{sigma:25}).hit),s-e)),u=M.scoringVergleich(liste([...z('T20',40),...z('T19',39)]).wuerfe,{asOf});assert.equal(u.status,'unklar');assert.match(u.text,/Zufall/);
 assert.equal(M.scoringVergleich([],{asOf}).status,'messen');
 // Ein anderes Dart-Setup wird nicht vermischt
 const s=M.scoringVergleich(gut,{asOf,setups:[{at:tag(100),id:'a'},{at:tag(36.5),id:'b'}]});assert.ok(s.ziele.some(x=>x.anderesSetup>0));
});
test('D20 im Einzelnen: jede Fehlwurfart in genau einer Klasse, Quote zählt nur Treffer',()=>{
 const s=uebung('segment',{target:'D20',limit:9},['D20','MISS','S20','T20','D5','D1','MISS','MISS','MISS']),sekt={2:20,7:5,8:1},w=s.events.map((e,i)=>({id:'w'+i,t:s.endedAt,hit:e.hit,spieler:'ich',art:'training',sitzung:s.id,ziel:'D20',nr:i+1,pos:null,...(sekt[i+1]?{sektor:sekt[i+1]}:{})}));
 const d=M.doppelDetail(liste([s],[],w).wuerfe,'D20'),k=Object.fromEntries(d.klassen.map(x=>[x.name,x.n]));
 assert.deepEqual(k,{'D20':1,'S20':1,'T20':1,'M20':1,'D5 (links)':1,'D1 (rechts)':1,'M5 (links)':1,'M1 (rechts)':1,'5 innen (links)':0,'1 innen (rechts)':0,'Weiter weg':0,'Ohne Richtung':1});
 assert.equal(d.klassen.reduce((n,x)=>n+x.n,0),d.versuche);nah(d.quote,100/9);assert.deepEqual(d.seiten.map(x=>[x.zahl,x.n]),[[5,2],[1,2]]);
 assert.deepEqual(M.nachbarn(3).map(x=>[x.zahl,x.richtung]),[[17,'rechts'],[19,'links']]);assert.deepEqual(M.nachbarn(6).map(x=>[x.zahl,x.richtung]),[[13,'oben'],[10,'unten']]);
});
test('Zwei Millimeter daneben ist knapper, aber genauso kein Treffer',()=>{
 const c=M.targetCenterMm('D20'),mach=r=>{const s=uebung('segment',{target:'D20',limit:1},['MISS']);return [s,{id:s.id+'w',t:s.endedAt,hit:'MISS',spieler:'ich',art:'training',sitzung:s.id,ziel:'D20',nr:1,pos:{x:c.x,y:r}}];},[a,x]=mach(171.5),[b,y]=mach(215),l=liste([a,b],[],[x,y]).wuerfe,d=M.doppelDetail(l,'D20');
 assert.equal(d.treffer,0);assert.equal(d.quote,0);assert.equal(d.knapp.n,1);assert.equal(d.knapp.von,2);assert.equal(d.aussenRichtig,2);
});
test('Spielphasen eines 501-Legs von Hand, verlorenes Leg ohne erfundene Werte',()=>{
 const B=['MISS','MISS','MISS'],p=partie('p1',[['T20','T20','T20'],B,['T20','T20','S20'],B,['T20','T20','S1'],B,['MISS',{hit:'D20',aim:'D20'},'MISS']].slice(0,6).concat([['MISS',{hit:'S20',aim:'D20'},{hit:'D10',aim:'D10'}]]));
 // 501 → 321 → 181 → nach T20 121 (Finishbereich), T20 61, S1 60 → MISS, S20 auf 40, D10 auf 20
 const x=M.phasenLegs(liste([],[p]).legs)[0];assert.ok(x,'Leg gefunden');assert.equal(x.finishbereich,7);assert.equal(x.einstieg,121);
});
test('Spielphasen: Doppelchance, Finish, Busts und offene Phasen',()=>{
 const B=['MISS','MISS','MISS'],p=partie('p2',[['T20','T20','T20'],B,['T20','T20','T20'],B,['T20','T19','S4'],B,['S10','S10'],...[]]);
 const [x]=M.phasenLegs(liste([],[p]).legs);// 141 → T20 81 → T19 24: Schon der nächste Dart hat mit D12 eine direkte Chance
 assert.equal(x.finishbereich,6);assert.equal(x.chance,8);assert.equal(x.phasen.doppel,null,'Leg nicht beendet');assert.equal(x.gewonnen,false);
 const q=partie('p3',[['T20','T20','T20'],B,['T20','T20','T20'],B,['T20','T19','S4'],B,['MISS','S10','D5']]),[y]=M.phasenLegs(liste([],[q]).legs);
 assert.deepEqual([y.finishbereich,y.chance,y.phasen.vorbereitung,y.phasen.doppel,y.darts,y.gewonnen,y.chancen],[6,8,2,4,12,true,4]);assert.deepEqual(y.fehlchancen,{D12:1,D10:2});
 // 169 ist kleiner als 170, aber nicht mit drei Darts zu löschen
 const r=partie('p4',[['T20','T20','T20'],B,['T20','T20','S20'],B,['S12','MISS','MISS'],B,['MISS']]),[z]=M.phasenLegs(liste([],[r]).legs);assert.equal(z.finishbereich,null);assert.equal(z.chance,null);assert.equal(z.phasen.doppel,null);
 const leer=partie('p5',[['T20','T20','T20']]),k=M.phasenKennzahlen(M.phasenLegs(liste([],[leer]).legs));assert.equal(k.bisFinishbereich.n,0);assert.equal(k.bisFinishbereich.mittel,null);assert.equal(k.jeFinish,null);
});
test('Nur 501 mit Double-Out zählt in den Spielphasen',()=>{
 const l=liste([],[partie('a',[['T20','T20','T20']],{mode:301}),partie('b',[['T20','T20','T20']],{end:'straight'}),partie('c',[['T20','T20','T20']])]).legs;assert.equal(M.phasenLegs(l).length,1);
});
test('Empfehlung zu verlorenen Darts: erst mit genug Legs und klarem Abstand',()=>{
 assert.equal(M.phasenEmpfehlung([]).art,'messung');
 const leg=(i,o={})=>({partie:'p'+i,date:tag(i),gewonnen:true,beendetDurch:'ich',darts:40,finishbereich:20,chance:23,versuch:null,einstieg:120,chancen:17,fehlchancen:{D16:14,D8:2},ungenutzteAufnahmen:5,busts:0,reste:[32],scoring:Array.from({length:6},()=>({partie:'p'+i,punkte:57,darts:3})),phasen:{scoring:20,vorbereitung:3,doppel:17},...o});
 const l=Array.from({length:14},(_,i)=>leg(i)),e=M.phasenEmpfehlung(l,{ziele:{average:55,checkout:25}});assert.equal(e.art,'feld');assert.equal(e.feld,'D16');assert.match(e.text,/nicht bekannt/);
 const s=M.phasenEmpfehlung(l.map(x=>({...x,darts:34,finishbereich:30,chance:32,chancen:2,phasen:{scoring:30,vorbereitung:2,doppel:2},scoring:x.scoring.map(a=>({...a,punkte:38}))})),{ziele:{average:60,checkout:25}});assert.equal(s.art,'scoring');
 const c=M.phasenEmpfehlung(l.map(x=>({...x,darts:34,finishbereich:30,chance:32,phasen:{scoring:30,vorbereitung:2,doppel:2},scoring:x.scoring.map((a,i)=>({...a,punkte:i%2?60:7}))})),{ziele:{average:55,checkout:25}});assert.equal(c.art,'konstanz',JSON.stringify(c));
 const z=M.szenario(l,5);nah(z.geschaetzt,20*57/62);assert.equal(M.szenario(l.slice(0,3)),null);
});
const kz=(sc,dp,ck='offen')=>({uebungen:[['scoring',sc],['doppel',dp],['checkout',ck]].filter(x=>x[1]!=='offen').map(([kategorie,status])=>({key:kategorie,titel:kategorie,kategorie,einheit:'%',trend:{status},vorher:{wert:10},aktuell:{wert:20,nenner:150,einheiten:5}}))});
test('Gewichtung: Start 60/25/15, Verschiebung nur auf Belege, mit Pause, Grenzen und Verlauf',()=>{
 let g=M.neueGewichtung({at:tag(60)});assert.deepEqual(g.aktuell,{scoring:60,doppel:25,checkout:15});
 assert.equal(M.passeGewichteAn(g,kz('offen','offen'),{asOf}).geaendert,false);assert.equal(M.passeGewichteAn(g,kz('verbessert','offen'),{asOf}).geaendert,false,'Doppel ohne Belege');
 const a=M.passeGewichteAn(g,kz('verbessert','unklar'),{asOf:tag(50)});assert.deepEqual(a.gewichtung.aktuell,{scoring:55,doppel:30,checkout:15});assert.match(a.text,/Scoring verbessert, Doppel ohne klare Änderung/);assert.equal(a.gewichtung.verlauf.length,2);assert.equal(g.aktuell.scoring,60,'Eingabe bleibt unverändert');
 assert.equal(M.passeGewichteAn(a.gewichtung,kz('verbessert','unklar'),{asOf:tag(45)}).geaendert,false,'höchstens alle 14 Tage');
 assert.deepEqual(M.passeGewichteAn(a.gewichtung,kz('unklar','verbessert'),{asOf:tag(30)}).gewichtung.aktuell,{scoring:60,doppel:25,checkout:15});
 let x=g;for(let i=0;i<10;i++)x=M.passeGewichteAn(x,kz('verbessert','verschlechtert'),{asOf:new Date(Date.parse(tag(60))+(i+1)*15*864e5).toISOString()}).gewichtung;assert.deepEqual(x.aktuell,{scoring:40,doppel:45,checkout:15});
 const f=M.setzeGewichte(g,{scoring:20,doppel:60,checkout:20},{at:tag(5),fest:true});assert.equal(M.passeGewichteAn(f,kz('verbessert','unklar'),{asOf}).geaendert,false);assert.throws(()=>M.setzeGewichte(g,{scoring:50,doppel:50,checkout:20},{at:asOf}));
});
test('Trainingsplan hält die Anteile ein und lässt Pläne ohne Gewichtung unverändert',()=>{
 const k=M.uebungsKennzahlen({training:[]},{playerId:'ich',asOf}),o={playerId:'ich',asOf};
 for(const minuten of [15,20,30,45,60])for(const g of [{scoring:60,doppel:25,checkout:15},{scoring:30,doppel:50,checkout:20},{scoring:20,doppel:20,checkout:60}]){
  const t=Array.from({length:24},(_,index)=>({blocks:M.planTag(k,{minuten,index,gewichte:g,...o}).blocks})),a=M.geplanteAnteile(t);for(const x of ['scoring','doppel','checkout'])assert.ok(Math.abs(a[x]-g[x])<=5,minuten+' '+x+' '+JSON.stringify([a,g]));
  for(const x of t)assert.equal(x.blocks.reduce((n,b)=>n+b.estimatedMinutes,0),minuten);const kontrolle=new Set(t.map(x=>JSON.stringify(x.blocks.at(-1).config)));assert.equal(kontrolle.size,1,'Kontrolle immer gleich');
 }
 assert.deepEqual(M.planTag(k,{minuten:30,...o}),M.planTag(k,{minuten:30,gewichte:null,...o}));
 const p=Array.from({length:30},(_,index)=>M.planTag(k,{minuten:45,index,gewichte:M.START_GEWICHTE,...o}).blocks).flat().filter(b=>b.mode==='segment'&&/^D/.test(b.options.target)).map(b=>b.options.target);assert.ok(new Set(p).size>=1);
});
test('Neue Anteile ändern nur offene Termine, angeheftete und erledigte Aufgaben bleiben',()=>{
 const alt=M.createProgram({training:[],matches:[]},{programId:'plan',playerId:'ich',asOf,weeks:4,days:[1,3,5],minutes:30,dynamisch:true,gewichte:M.START_GEWICHTE}),dev=alt.sessions.filter(s=>s.phase==='development'),fest=M.hefteAn(alt,dev[1].blocks[1].id),erledigt={...fest,links:{[dev[0].blocks[0].id]:'u-fertig'}};
 const neu=M.aktualisierePlan(erledigt,{training:[]},{playerId:'ich',asOf,gewichte:{scoring:20,doppel:60,checkout:20}});assert.equal(neu.geaendert,true);const n=neu.program.sessions.filter(s=>s.phase==='development');
 assert.deepEqual(n[0],dev[0]);assert.ok(n[1].blocks.some(b=>b.id===dev[1].blocks[1].id&&b.fest));assert.deepEqual(neu.program.sessions.filter(s=>s.phase!=='development'),alt.sessions.filter(s=>s.phase!=='development'));
 assert.ok(M.geplanteAnteile(n.slice(2)).doppel>M.geplanteAnteile(dev.slice(2)).doppel);
 assert.equal(M.aktualisierePlan(neu.program,{training:[]},{playerId:'ich',asOf,gewichte:{scoring:20,doppel:60,checkout:20}}).geaendert,false,'gleiche Daten, gleicher Plan');
});
test('Künstlicher Spieler über 12 Wochen: alle Auswertungen laufen und stimmen überein',()=>{
 const d=kuenstlich({bis:Date.parse(asOf)}),l=liste(d.training,d.matches,d.wuerfe),a=M.aufnahmenAus(l.wuerfe),k=M.kennzahlenAus(l.legs,x=>x.ich),alle=M.scoringKennzahlen(a.filter(x=>x.quelle==='match'));nah(alle.average,k.average);assert.equal(alle.darts,k.darts);
 nah(M.ersteDarts(l.legs).first9,k.first9Avg);const p=M.phasenKennzahlen(M.phasenLegs(l.legs));assert.equal(p.chancen,k.finishDarts.chancen);assert.equal(p.finishes,k.finishDarts.erfolge);assert.equal(p.busts,k.busts);
 for(const f of ['D20','D16','D10','D8']){const x=M.doppelDetail(l.wuerfe,f),y=M.kartenKennzahlen(M.filtereWuerfe(l.wuerfe,{ziel:f})),z=M.doppelMatrix(l.wuerfe).find(q=>q.feld===f);assert.deepEqual([x.versuche,x.treffer],[y.versuche,y.treffer]);assert.deepEqual([x.versuche,x.treffer],[z.versuche,z.treffer]);}
});

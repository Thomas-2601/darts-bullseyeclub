// Leistungsansicht: Zeiträume, Anteile je Profil, Vollsicherung, große Bestände, Übereinstimmung der Auswertungen. Künstliche Daten.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../modules/src/index.mjs';
import * as S from '../web/store.mjs';
import * as F from '../web/full-backup.mjs';
import {leistungDaten,zeitraum,uebungStart} from '../web/leistung-daten.mjs';
import {leistungAnsicht,LEISTUNG_TABS,ZEITRAEUME} from '../web/leistung-ansicht.mjs';
import {kuenstlich} from './kuenstlich.mjs';
const asOf='2026-12-27T12:00:00Z',basis=k=>({playerId:'ich',asOf,training:k.training,ziele:{average:50,checkout:20},gewichtung:M.neueGewichtung({at:'2026-12-01T10:00:00Z'}),k:M.uebungsKennzahlen({training:k.training,wuerfe:k.wuerfe},{playerId:'ich',asOf}),alles:M.wurfliste({partien:k.matches,training:k.training,wuerfe:k.wuerfe},{playerId:'ich',asOf})});
const teile={esc:x=>String(x??''),btn:(a,t)=>'['+a+'|'+t+']',nav:(a,t)=>'['+a+'|'+t+']',card:(t,h)=>t+h,CH:{lineChart:()=>'',barChart:()=>''},BA:{},choices:()=>''};
test('Zeiträume: gleich langer Vergleich davor, ohne Überschneidung und ohne Lücke',()=>{
 assert.deepEqual(zeitraum('7',{heute:'2026-12-27'}),{tage:7,ab:'2026-12-21',vorAb:'2026-12-14'});assert.equal(zeitraum('alles',{heute:'2026-12-27'}).ab,null);assert.deepEqual(zeitraum('programm',{heute:'2026-12-27',programmStart:'2026-12-18'}),{tage:10,ab:'2026-12-18',vorAb:'2026-12-08'});
});
test('Alle Bereiche und Zeiträume: Werte stimmen mit den einzelnen Auswertungen überein, nie NaN',()=>{
 const k=kuenstlich({bis:Date.parse(asOf)}),b=basis(k),LS=leistungAnsicht(teile);
 for(const [zeit] of ZEITRAEUME){const d=leistungDaten({...b,zeit,letzte:{wuerfe:b.alles.wuerfe.slice(-30),legs:[]}});for(const [tab] of LEISTUNG_TABS){const h=LS.seite({tab,zeit,doppel:'D20'},d);assert.ok(!/NaN|undefined|Infinity|\[object/.test(h),zeit+' '+tab);}}
 const d=leistungDaten({...b,zeit:'30'}),l=b.alles.wuerfe.filter(w=>M.calendarDay(w.t)>='2026-11-28'),doppel=l.filter(w=>/^D/.test(w.ziel??''));
 assert.equal(d.jetzt.doppel.n,doppel.length);assert.equal(d.jetzt.doppel.treffer,doppel.filter(w=>w.hit===w.ziel||w.feld===w.ziel).length);assert.equal(d.uebersicht.reduce((n,x)=>n+x.versuche,0),doppel.length,'jeder Doppelversuch steht genau einmal in der Übersicht');
 assert.equal(d.qualitaet.darts,l.length);assert.equal(d.dartsVorher,b.alles.wuerfe.filter(w=>{const t=M.calendarDay(w.t);return t>='2026-10-29'&&t<'2026-11-28';}).length);
});
test('Leerer Bestand liefert Hinweise statt Zahlen',()=>{
 const b=basis({training:[],matches:[],wuerfe:[]}),d=leistungDaten({...b,gewichtung:null}),LS=leistungAnsicht(teile);for(const [tab] of LEISTUNG_TABS)assert.ok(!/NaN|undefined/.test(LS.seite({tab,zeit:'30',doppel:'D20'},d)),tab);
 assert.equal(d.jetzt.scoring.average,null);assert.equal(d.jetzt.doppel.quote,null);assert.equal(d.entwicklung.fragen.length,10);assert.ok(d.entwicklung.fragen.every(f=>f.status==='offen'||f.status==='beschreibend'));assert.equal(d.szenario,null);
});
test('Anteile und Scoringziel überstehen die Vollsicherung je Profil, Unsinn wird abgelehnt',async()=>{
 const g=M.setzeGewichte(M.neueGewichtung({at:asOf}),{scoring:30,doppel:50,checkout:20},{at:asOf,fest:true}),d={...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'}],trainingsgewichte:{ich:g},scoringziel:{ich:'T19'}};
 F.validateSnapshot(d);const s=await F.makeSnapshot(d);assert.deepEqual(JSON.parse(JSON.stringify(s)).payload?JSON.parse(s.payload).trainingsgewichte.ich:g,g);
 for(const x of [{trainingsgewichte:{ich:{...g,aktuell:{scoring:90,doppel:50,checkout:20}}}},{trainingsgewichte:{ich:{...g,verlauf:[]}}},{trainingsgewichte:[]},{scoringziel:{ich:'D20'}}])assert.throws(()=>F.validateSnapshot({...d,...x}));
});
test('Übungen aus der Ansicht: gültige Einstellungen, Schwellen aus eigenen Werten',()=>{
 const b=basis(kuenstlich({bis:Date.parse(asOf)})),k=M.scoringKennzahlen(M.aufnahmenAus(b.alles.wuerfe).filter(M.freieAufnahme));
 for(const id of ['frei','ziel-20','ziel-T20','ziel-19','ziel-T19','ziel-D8','ziel-DB','duell','konstanz','mindest','schwach','wechsel','checkout']){const [m,options]=uebungStart(id,k);assert.ok(M.createSession(m,{id:'x',playerId:'ich',startedAt:asOf,options}),id);}
 assert.ok(uebungStart('schwach',k)[1].threshold<uebungStart('mindest',k)[1].threshold);assert.throws(()=>uebungStart('x',k));
});
test('Belegte Verbesserung und Verschlechterung werden erkannt, Zufall nicht',()=>{
 let n=0;const s=(tag,treffer)=>M.completeSession({...M.createSession('segment',{id:'e'+(++n),playerId:'ich',startedAt:new Date(Date.parse(asOf)-tag*864e5).toISOString(),options:{target:'D20',limit:30}}),events:Array.from({length:30},(_,i)=>({hit:i<treffer?'D20':'S20'}))},new Date(Date.parse(asOf)-tag*864e5).toISOString());
 const f=(a,b)=>M.entwicklungsFragen(M.wurfliste({training:[...a.map((t,i)=>s(35+3*i,t)),...b.map((t,i)=>s(2+3*i,t))]},{playerId:'ich',asOf}),{asOf}).fragen.find(x=>x.id==='doppel').status;
 assert.equal(f([3,4,3,4,3,4],[12,13,12,11,12,13]),'verbessert');assert.equal(f([12,13,12,11,12,13],[3,4,3,4,3,4]),'verschlechtert');assert.equal(f([3,9,4,8,5,7],[8,4,9,5,3,8]),'unklar');assert.equal(f([3,4,3],[12,13,12]),'beschreibend');
});
test('Großer Bestand: ein Jahr Training bleibt zügig',()=>{
 const k=kuenstlich({bis:Date.parse(asOf),tage:365,jeWoche:12,partien:120}),b=basis(k);assert.ok(b.alles.wuerfe.length>15000,b.alles.wuerfe.length+' Würfe');const LS=leistungAnsicht(teile),t=performance.now(),d=leistungDaten({...b,zeit:'alles'});for(const [tab] of LEISTUNG_TABS)LS.seite({tab,zeit:'alles',doppel:'D20'},d);const ms=performance.now()-t;assert.ok(ms<12000,Math.round(ms)+' ms'); // Obergrenze großzügig, damit ein ausgelasteter Rechner nicht als Fehler gilt
 console.log('# '+b.alles.wuerfe.length+' Würfe, alle Bereiche in '+Math.round(ms)+' ms');
});
test('Gemerkte Streuungsvergleiche: eine korrigierte Stelle ändert das Ergebnis, dieselben Würfe nicht',()=>{
 const k=kuenstlich({bis:Date.parse(asOf),tage:90,jeWoche:6,partien:0}),o={playerId:'ich',asOf},rechne=w=>M.uebungsKennzahlen({training:k.training,wuerfe:w},o).uebungen.find(u=>u.ziel&&u.raum.trend?.intervall),vorher=rechne(k.wuerfe);assert.ok(vorher,'eine Übung mit bewertbarer Streuung');
 assert.deepEqual(rechne(k.wuerfe),vorher);
 const ids=new Set(k.training.filter(s=>s.config?.target===vorher.ziel).slice(-5).map(s=>s.id)),weit=k.wuerfe.map(w=>ids.has(w.sitzung)&&w.pos?{...w,pos:{x:w.pos.x*1.5,y:w.pos.y*1.5}}:w),nachher=M.uebungsKennzahlen({training:k.training,wuerfe:weit},o).uebungen.find(u=>u.key===vorher.key);
 assert.notDeepEqual(nachher.raum.trend,vorher.raum.trend);assert.deepEqual(rechne(k.wuerfe),vorher);
});

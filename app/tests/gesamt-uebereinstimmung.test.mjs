// Dieselben Würfe, alle Auswertungen: Trefferkarte, Doppel, Übungskennzahlen, Leistungsansicht und Training müssen zusammenpassen. Künstliche Daten.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../modules/src/index.mjs';
import {leistungDaten} from '../web/leistung-daten.mjs';
import {zufall,wurfAuf} from './kuenstlich.mjs';
const asOf='2026-12-27T12:00:00Z',ago=t=>new Date(Date.parse(asOf)-t*864e5).toISOString();
function einheit(id,n,{ziel='D20',tag=1,ohne=0,seed=1,playerId='ich'}={}){const r=zufall(seed),w=Array.from({length:n},()=>wurfAuf(ziel,r,{sigma:28})),s=M.completeSession({...M.createSession('segment',{id,playerId,startedAt:ago(tag),options:{target:ziel,limit:n}}),events:w.map(x=>({hit:x.hit}))},ago(tag));
 return {s,rows:w.map((x,i)=>({id:id+':'+i,t:s.endedAt,hit:x.hit,spieler:playerId,art:'training',sitzung:id,ziel,nr:i+1,pos:i<ohne?null:x.pos}))};}
function pruefe(training,wuerfe,ziel='D20'){
 const l=M.wurfliste({training,wuerfe},{playerId:'ich',asOf}),auf=l.wuerfe.filter(w=>w.ziel===ziel),karte=M.kartenKennzahlen(auf),d=M.doppelDetail(l.wuerfe,ziel),k=M.uebungsKennzahlen({training,wuerfe},{playerId:'ich',asOf}),u=k.uebungen.find(x=>x.key==='feld|'+ziel).aktuell,ls=leistungDaten({alles:l,zeit:'30',doppel:ziel,asOf,training,playerId:'ich',k,ziele:{average:50,checkout:20}}),ev=training.filter(s=>s.playerId==='ich').flatMap(s=>s.events),n=ev.length,t=ev.filter(e=>e.hit===ziel).length;
 for(const [name,x] of [['Karte',[karte.versuche,karte.treffer]],['Doppel',[d.versuche,d.treffer]],['Klassen',[d.klassen.reduce((a,b)=>a+b.n,0),d.klassen[0].n]],['Übung',[u.nenner,u.zaehler]],['Leistung',[ls.jetzt.doppel.n,ls.jetzt.doppel.treffer]],['Übersicht',[ls.uebersicht.find(o=>o.feld===ziel).versuche,ls.uebersicht.find(o=>o.feld===ziel).treffer]]])assert.deepEqual(x,[n,t],name);
 return {l,karte,d,n,t};
}
test('Einheiten mit 30, 100, 300 und 1000 Darts: kein Dart fehlt, keiner zählt doppelt',()=>{
 for(const n of [30,100,300,1000]){const {s,rows}=einheit('e'+n,n,{ohne:Math.floor(n/10)}),{l,karte}=pruefe([s],rows);assert.equal(l.wuerfe.length,n);assert.equal(new Set(l.wuerfe.map(w=>w.id??w.nr)).size,n);assert.equal(l.wuerfe.filter(w=>w.pos).length,n-Math.floor(n/10));assert.equal(karte.versuche,n);}
});
test('Eine Korrektur wirkt in allen Auswertungen gleich',()=>{
 const {s,rows}=einheit('k1',60),vor=pruefe([s],rows),i=s.events.findIndex(e=>e.hit!=='D20'),events=s.events.map((e,j)=>j===i?{hit:'D20'}:e),neu=M.completeSession({...M.createSession('segment',{id:'k1',playerId:'ich',startedAt:s.startedAt,options:s.config}),events},s.endedAt),nach=pruefe([neu],rows.map((r,j)=>j===i?{...r,hit:'D20',erkannt:r.hit}:r));
 assert.equal(nach.t,vor.t+1);assert.equal(nach.n,vor.n);
});
test('Zwei Spieler am selben Board bleiben getrennt',()=>{
 const a=einheit('a1',30,{seed:2}),b=einheit('b1',30,{seed:3,playerId:'ben'}),{n}=pruefe([a.s,b.s],[...a.rows,...b.rows]);assert.equal(n,30);
});
test('Alte Einheiten ohne Wurfarchiv und ohne neue Felder werden weiter ausgewertet',()=>{
 const {s,rows}=einheit('alt',40),alt=rows.map(({nr,...r})=>r);pruefe([s],[]);const {l}=pruefe([s],alt);assert.equal(l.wuerfe.length,40);
});
test('T20 gegen T19 mit je 100 Darts: Unterschied wird gezeigt, aber nicht empfohlen',()=>{
 // 43,8 und 48,6 Punkte je Aufnahme: 1.460 und 1.620 Punkte aus 100 Darts
 const mach=(id,ziel,hits)=>M.completeSession({...M.createSession('segment',{id,playerId:'ich',startedAt:ago(3),options:{target:ziel,limit:100}}),events:hits.map(hit=>({hit}))},ago(3)),mal=(h,n)=>Array(n).fill(h);
 const a=[...mal('T20',4),...mal('S20',58),...mal('S5',6),...mal('S1',30),...mal('MISS',2)],b=[...mal('T19',6),...mal('S19',61),...mal('S7',14),...mal('S3',7),...mal('MISS',12)],p=l=>l.reduce((n,h)=>n+(h==='MISS'?0:M.field(h).points),0);assert.deepEqual([p(a),p(b)],[1460,1620]);
 const v=M.scoringVergleich(M.wurfliste({training:[mach('x','T20',a),mach('y','T19',b)]},{playerId:'ich',asOf}).wuerfe,{asOf,bevorzugt:'T20'}),z=Object.fromEntries(v.ziele.map(x=>[x.ziel,x.durchschnitt]));assert.ok(Math.abs(z.T20-43.8)<1e-9&&Math.abs(z.T19-48.6)<1e-9);assert.equal(v.status,'messen');assert.equal(v.empfehlung,undefined);assert.ok(v.test);
});

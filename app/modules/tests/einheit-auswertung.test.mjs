import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const einheit=(hits,{id='s',tag=20,mode='segment',options={target:20,limit:hits.length},ende=true}={})=>{const s={...M.createSession(mode,{id,playerId:'p',startedAt:'2026-12-'+tag+'T18:00:00Z',options}),events:hits.map(hit=>({hit}))};return ende?M.completeSession(s,'2026-12-'+tag+'T18:20:00Z'):s;};
const liste=(s,pos)=>M.wurfliste({training:[{...s,endedAt:s.endedAt??'2026-12-27T18:00:00Z'}],wuerfe:s.events.map((e,i)=>({id:s.id+i,t:'2026-12-20T18:00:00Z',hit:e.hit,spieler:'p',sitzung:s.id,nr:i+1,pos:pos[i]}))},{playerId:'p',asOf:'2026-12-28T18:00:00Z'}).wuerfe;
const P={S20:{x:0,y:130},T20:{x:0,y:103},S1:{x:40,y:123},S5:{x:-40,y:123},D1:{x:51,y:158}};
test('Ganze Zahl als Ziel: jeder Ring zählt, Positionen und Abstände sind da',()=>{
 const h=['S20','T20','S1','S5','D1'],k=M.kartenKennzahlen(liste(einheit(h),h.map(x=>P[x])));
 assert.deepEqual([k.versuche,k.treffer,k.ohneZiel,k.positionen,k.kante.n,k.quote],[5,2,0,5,3,40]);assert.equal(k.versatz,null,'eine ganze Zahl hat keinen Mittelpunkt');assert.ok(k.kante.median>0);
 assert.deepEqual([k.quer.zahl,k.quer.uhr,k.quer.gegen],[20,{zahl:1,n:2},{zahl:5,n:1}]);
 assert.equal(M.filtereWuerfe(liste(einheit(h),h.map(x=>P[x])),{ziel:'20',art:'treffer'}).length,2);
});
test('Seitliche Lage gilt auch bei einer Zahl unten auf der Scheibe',()=>{
 const s=einheit(['S3','S3'],{options:{target:3,limit:2}}),k=M.kartenKennzahlen(liste(s,[{x:-10,y:-130},{x:-10,y:-130}]));
 assert.ok(Math.abs(k.quer.quer-10)<1e-9);assert.ok(Math.abs(k.quer.hoehe-130)<1e-9);assert.equal(k.quer.uhr.zahl,19);
});
test('Bull als Ziel 25: Bull 25 und Bull 50 treffen',()=>{const s=einheit(['SB','DB','S1'],{options:{target:25,limit:3}}),k=M.kartenKennzahlen(liste(s,[{x:10,y:0},{x:1,y:0},P.S1]));assert.deepEqual([k.versuche,k.treffer],[3,2]);});
test('Unbekanntes Ziel bleibt unbekannt',()=>{const s=einheit(['S20','S20','S20'],{mode:'count-up',options:{rounds:1}}),k=M.kartenKennzahlen(liste(s,[P.S20,P.S20,P.S20]));assert.deepEqual([k.versuche,k.ohneZiel,k.quer],[0,3,null]);});
test('Serie: ab drei Treffern am Stück ein Lob, ein Fehlwurf setzt zurück, ohne Ziel keine Serie',()=>{
 const n=h=>M.trefferSerie(einheit(h,{ende:false,options:{target:20,limit:30}}));
 assert.deepEqual([n([]),n(['S20','T20']),n(['S1','S20','T20','D20']),n(['S20','S20','S20','S5'])],[0,2,3,0]);
 assert.equal(M.lobText(2),null);assert.match(M.lobText(3),/^Gut gemacht! 3 /);assert.match(M.lobText(6),/^Stark/);
 assert.equal(M.trefferSerie(einheit(['T20','T20','T20'],{ende:false,mode:'high-score',options:{rounds:2}})),0);
 assert.equal(M.trefferSerie(einheit(['D1','D2','D3'],{ende:false,mode:'double-clock',options:{}})),3,'wechselnde Ziele');
});
test('Felder, längste Serie und drei Abschnitte zählen jeden Dart genau einmal',()=>{
 const h=[...Array(20).fill('S1'),...Array(10).fill('MISS'),...Array(30).fill('S20')],a=M.einheitAuswertung(einheit(h));
 assert.deepEqual(a.felder.map(f=>[f.zahl,f.n]),[[20,30],[1,20],[0,10]]);assert.equal(a.laengste,30);assert.equal(a.verlauf.schnitte.reduce((n,x)=>n+x.n,0),60);assert.equal(a.verlauf.schnitte.reduce((n,x)=>n+x.treffer,0),30);assert.equal(a.verlauf.klar,true);assert.ok(a.verlauf.differenz>0);
 assert.equal(M.einheitAuswertung(einheit(h.slice(0,20))).verlauf,null,'zu kurz für Abschnitte');
});
test('Vergleich: nur gleiche Aufgabe, 60 und 100 Darts auf 20 zählen zusammen, Zufall ist keine Verbesserung',()=>{
 const q=(k,n)=>Array.from({length:n},(_,i)=>i<k?'S20':'S1'),x=s=>({session:s,wuerfe:[]});
 const alt=[x(einheit(q(20,100),{id:'a',tag:10,mode:'100-20',options:{}})),x(einheit(q(30,60),{id:'d16',tag:11,options:{target:'D16',limit:60}}))],neu=k=>M.einheitAuswertung(einheit(q(k,60),{id:'n'}),[],alt).vergleich;
 assert.deepEqual([neu(15).einheiten,neu(15).schnitt,neu(15).status],[1,20,'gleich']);assert.equal(neu(35).status,'besser');assert.equal(neu(2).status,'schlechter');
 assert.equal(M.einheitAuswertung(einheit(q(5,9),{id:'n'}),[],alt).vergleich.status,'offen','zu wenige Würfe');assert.equal(M.einheitAuswertung(einheit(q(5,60),{id:'n'}),[],[]).vergleich,null);
 assert.equal(M.einheitAuswertung(einheit(q(5,60),{id:'n',tag:'05'}),[],alt).vergleich,null,'spätere Einheiten zählen nicht als früher');
});
test('Einwerfen taucht nicht unter den freien Würfen auf',()=>{const w={t:'2026-12-20T18:00:00Z',hit:'S20',spieler:'p',sitzung:'x',pos:P.S20};assert.equal(M.loseWuerfe({wuerfe:[{...w,id:'1',spiel:'einwerfen'},{...w,id:'2',spiel:'cricket'}]},{playerId:'p',asOf:'2026-12-28T18:00:00Z'}).length,1);});
test('Jede Übung hat eine kurze Regel',()=>{for(const m of Object.keys(M.MODES))assert.ok(M.ADVANCED_INFO[m]?.rules||M.UEBUNG_REGEL[m],m);assert.equal(M.uebungsName('segment',{target:20,limit:60}),'60 Darts auf 20');});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const T='2026-12-01T12:00:00Z',w=(feld,x,y,o={})=>({t:T,partie:'a',quelle:'training',leg:null,aufnahme:1,dart:1,feld,ziel:'D20',treffer:feld==='D20',pos:x==null?null:{x,y},...o});
test('Abstand zum Zielmittelpunkt und zum Zielfeld sind zwei Werte',()=>{
 const a=M.lageZumZiel(w('MISS',0,172));assert.equal(a.mitte,6);assert.equal(a.kante,2);const t=M.lageZumZiel(w('D20',10,166));assert.equal(t.kante,null,'ein Treffer hat keinen Fehlabstand');assert.equal(t.mitte,10);
 assert.equal(M.lageZumZiel(w('MISS',0,1200)).kante,1030,'auch sehr weit draußen');assert.equal(M.lageZumZiel(w('MISS')),null);
 const s=M.lageZumZiel(w('T20',0,103,{ziel:'S20'}));assert.equal(s.kante,4);assert.equal(s.mitte,undefined,'Singlefeld hat keinen Mittelpunkt');
});
test('Kennzahlen: zwei Millimeter und weit daneben sind beide Fehlversuche',()=>{
 const l=[w('D20',0,166),w('MISS',0,172,{sektor:20}),w('MISS',0,230,{sektor:20}),w('MISS',null,null)],k=M.kartenKennzahlen(l);
 assert.deepEqual([k.n,k.versuche,k.treffer,k.quote,k.positionen,k.ohnePosition],[4,4,1,25,3,1]);
 assert.deepEqual([k.kante.n,k.kante.nah,k.kante.nahAnteil,k.kante.median,k.kante.ohnePosition],[2,1,50,31,1]);assert.deepEqual(k.kante.klassen.map(x=>x.n),[1,0,0,0,1]);
 assert.deepEqual([k.aussen.n,k.aussen.mitSektor,k.aussen.ohneSektor,k.aussen.sektoren[0].sektor,k.genug],[3,2,1,20,false]);
});
test('Gruppenmitte, Versatz, Streuung und Ausreißer mit bekannten Zahlen',()=>{
 const l=Array.from({length:40},(_,i)=>w('S20',10+[2,-2,0,0][i%4],156+[0,0,2,-2][i%4]));l.push(w('MISS',150,-150));const k=M.kartenKennzahlen(l);
 assert.deepEqual([k.versatz.x,k.versatz.y,k.versatz.radius],[10,-10,2]);assert.equal(Math.round(k.versatz.abstand*10),141);assert.deepEqual([k.gruppe.x,k.gruppe.y],[10,156]);assert.equal(k.versatz.ausreisser.n,1);assert.equal(k.versatz.ausreisser.grenze,30);assert.equal(k.genug,true);
});
test('Verschiedene Ziele: Versatz jeweils zum eigenen Ziel',()=>{
 const m=M.targetCenterMm('D5'),k=M.kartenKennzahlen([w('S20',5,166),w('S5',m.x+5,m.y,{ziel:'D5'})]);assert.equal(k.ziele,2);assert.ok(Math.abs(k.versatz.x-5)<1e-9&&Math.abs(k.versatz.y)<1e-9);
});
test('Ohne Positionen entsteht kein räumlicher Wert',()=>{const k=M.kartenKennzahlen([w('MISS'),w('S20')]);assert.deepEqual([k.gruppe,k.versatz,k.abstandZiel,k.kante.median,k.kante.nahAnteil],[null,null,null,null,null]);assert.equal(M.kartenKennzahlen([]).quote,null);assert.equal(M.dichte([]).zellen.length,0);});
const lang=Array.from({length:120},(_,i)=>w(i%4?'MISS':'D20',i%4?0:0,i%4?180:166,{partie:'e'+Math.floor(i/30),t:'2026-12-0'+(1+Math.floor(i/30))+'T12:00:00Z',aufnahme:Math.floor(i%30/3)+1,dart:i%3+1,sektor:i%4?(i%2?20:5):undefined,kal:i<60?'alt':'neu',quelle:i<30?'match':'training'}));
test('Filter wirken gemeinsam, der Umfang zuletzt',()=>{
 const f=o=>M.filtereWuerfe(lang,o);
 assert.equal(f({}).length,120);for(const n of [10,30,50,100])assert.equal(f({umfang:String(n)}).length,n);
 assert.equal(f({umfang:'einheit'}).length,30);assert.equal(f({umfang:'aufnahme'}).length,3);assert.ok(f({umfang:'einheit'}).every(x=>x.partie==='e3'));
 const dritte=f({umfang:'10',dart:3});assert.equal(dritte.length,10);assert.ok(dritte.every(x=>x.dart===3));
 assert.equal(f({art:'aussen'}).length,90);assert.equal(f({art:'treffer'}).length,30);assert.equal(f({art:'fehl'}).length,90);assert.equal(f({feld:'M5'}).length,f({feld:'MISS'}).length-f({feld:'M20'}).length);assert.equal(f({ziel:'D5'}).length,0);assert.equal(f({kal:'gleich'}).length,60);assert.equal(f({einheit:'e1'}).length,30);
 const l=f({umfang:'50',art:'fehl'}),k=M.kartenKennzahlen(l);assert.equal(k.n,50);assert.equal(k.treffer,0);assert.equal(M.jeDart(l).reduce((a,x)=>a+x.n,0),50);assert.equal(M.kartenVerlauf(l).reduce((a,x)=>a+x.n,0),50);
});
test('Setup-Filter nach dem Zeitpunkt des Wurfs',()=>{const wechsel=[{at:'2026-11-01T00:00:00Z',id:'a'},{at:'2026-12-03T00:00:00Z',id:'b'}];assert.equal(M.filtereWuerfe(lang,{setup:'b'},{wechsel}).length,60);assert.equal(M.filtereWuerfe(lang,{setup:'a'},{wechsel}).length,60);});
test('Ausschnitt: normale Außenwürfe sind ganz sichtbar, extreme machen die Ansicht nicht klein',()=>{
 const echt=[{x:11.1,y:214.6},{x:89.4,y:201.9}],r=M.ausschnitt(echt);assert.ok(r.halb>=222);assert.equal(r.fern.length,0);
 const e=M.ausschnitt([...echt,{x:600,y:300}]);assert.ok(e.halb<=260);assert.deepEqual(e.fern.map(f=>f.i),[2]);assert.ok(Math.abs(e.fern[0].x)<=e.halb);assert.ok(Math.abs(e.fern[0].y/e.fern[0].x-.5)<1e-9,'Richtung bleibt');
 const a=M.ausschnitt([...echt,{x:600,y:300}],{zoom:'alles'});assert.equal(a.fern.length,0);assert.ok(a.halb>=600);assert.equal(M.ausschnitt([]).halb,205);
 const z=M.ausschnitt([{x:0,y:160},{x:0,y:-160}],{zoom:'feld',ziel:'D20'});assert.equal(z.cy,166);assert.equal(z.fern.length,1);
});
test('Dichte zählt jede Stelle, auch bei 1000 Darts und außerhalb der Scheibe',()=>{const l=Array.from({length:1000},(_,i)=>w('MISS',i%40-20,180+i%50)),d=M.dichte(l);assert.equal(d.n,1000);assert.equal(d.zellen.reduce((a,z)=>a+z.n,0),1000);assert.equal(Math.max(...d.zellen.map(z=>z.wert)),1);});
const streu=(n,mx,my,sd)=>{let s=11;const r=()=>(s=s*16807%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());return Array.from({length:n},()=>{const x=mx+sd*g(),y=my+sd*g();return w(Math.hypot(x,y)>170?'MISS':'S20',x,y);});};
// Liegt der Punkt innerhalb der Linien? Gerade-ungerade-Regel wie beim Zeichnen
const drin=(ringe,x,y)=>ringe.reduce((n,r)=>n+r.reduce((m,[x1,y1],i)=>{const [x2,y2]=r[(i+1)%r.length];return m+((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1?1:0);},0),0)%2===1;
test('Heatmap: jede Fläche enthält wirklich so viele Darts wie angegeben und liegt in der nächstgrößeren',()=>{
 for(const l of [streu(100,14,88,42),streu(1000,0,0,60),[...streu(40,0,103,9),...streu(40,0,-103,9)]]){
  const h=M.heatFlaechen(l);assert.equal(h.stufen.length,10);assert.equal(h.stufen[0].n+h.einzeln.length,l.length,'kein Dart fehlt');
  for(const [i,s] of h.stufen.entries()){assert.ok(s.n>=s.anteil*l.length-1e-9);const g=l.filter(x=>drin(s.ringe,x.pos.x,x.pos.y)).length;assert.ok(Math.abs(g-s.n)<=Math.max(2,.03*l.length),s.anteil+': '+g+' statt '+s.n);if(i)assert.ok(s.n<=h.stufen[i-1].n);for(const r of s.ringe){const [a,b]=[r[0],r.at(-1)];assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<6,'Linie ist geschlossen');}}
 }
 assert.equal(M.heatFlaechen([...streu(40,0,103,9),...streu(40,0,-103,9)]).stufen.find(s=>s.anteil===.5).ringe.length,2,'zwei Gruppen bleiben zwei Flächen');
});
test('Heatmap: dichteste Stelle, Ausreißer und zu wenige Darts',()=>{
 const h=M.heatFlaechen(streu(200,0,130,8));assert.ok(Math.hypot(h.spitze.x,h.spitze.y-130)<8);assert.deepEqual([h.spitze.zahl,h.spitze.ring],[20,'aussen']);assert.ok(h.spitze.n>150);
 const weit=w('MISS',900,0);assert.ok(M.heatFlaechen([...streu(100,0,130,8),weit]).einzeln.includes(weit));
 assert.equal(M.heatFlaechen(streu(9,0,0,5)),null);assert.equal(M.heatFlaechen([]),null);assert.ok(M.heatFlaechen(Array.from({length:12},()=>w('T20',0,103))).stufen[0].n===12,'alle auf einer Stelle');
});
test('30, 100, 300 und 1000 Darts: Summen stimmen in jeder Sicht überein',()=>{for(const n of [30,100,300,1000]){const l=Array.from({length:n},(_,i)=>lang[i%120]),k=M.kartenKennzahlen(l);assert.equal(k.n,n);assert.equal(k.treffer+k.kante.n+k.kante.ohnePosition,k.versuche);assert.equal(k.kante.klassen.reduce((a,x)=>a+x.n,0),k.kante.n);assert.equal(k.aussen.sektoren.reduce((a,x)=>a+x.n,0),k.aussen.mitSektor);}});
test('Ausschnitt um das Ziel: jeder nahe Wurf sichtbar, so groß wie möglich, bei weiter Streuung die ganze Scheibe',()=>{
 const eng=M.ausschnitt([{x:5,y:170},{x:-40,y:200}],{zoom:'ziel',ziel:'D20'});assert.equal(eng.fern.length,0);assert.ok(eng.halb>=50&&eng.halb<60);assert.equal(eng.cy,166);
 const weit=M.ausschnitt([{x:5,y:170},{x:0,y:-160}],{zoom:'ziel',ziel:'D20'});assert.deepEqual([weit.cx,weit.cy,weit.halb],[0,0,205]);
 assert.equal(M.ausschnitt([{x:5,y:170},{x:900,y:0}],{zoom:'ziel',ziel:'D20'}).fern.length,1,'ein Ausreißer verkleinert das Bild nicht');
});
test('Würfe ohne ausgewertete Einheit bleiben im Trefferbild: Altbestand, Cricket, freie Würfe',()=>{
 const o={playerId:'ich',asOf:'2026-12-27T12:00:00Z'},w=(id,x)=>({id,t:'2026-12-20T10:00:00Z',hit:'S20',pos:{x:1,y:130},spieler:'ich',...x}),rows=[w('a'),w('b',{sitzung:'cricket1',ziel:20,hit:'T20'}),w('c',{sitzung:'t1'}),w('d',{zurueck:true}),w('e',{spieler:'ben'}),w('f',{art:'nach-zugende'}),w('g',{t:'2025-10-09T10:00:00Z',hit:'MISS',pos:{x:0,y:200}})];
 const l=M.loseWuerfe({training:[{id:'t1'}],wuerfe:rows},o);assert.deepEqual(l.map(x=>x.id),['a','b','g']);assert.ok(l.every(x=>x.quelle==='frei'));assert.equal(l[1].ziel,null,'Zahl ist kein Feldziel');assert.equal(l[2].sektor,20);
 assert.deepEqual(M.loseWuerfe({training:[{id:'t1'}],wuerfe:rows},{...o,tage:30}).map(x=>x.id),['a','b']);assert.equal(M.kartenKennzahlen(l).versuche,0,'ohne Ziel keine Quote');
});

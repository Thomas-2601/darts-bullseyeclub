import test from 'node:test';
import assert from 'node:assert/strict';
import {createEngine} from '../src/livedetect.mjs';
import {makeViews,blank,width,height} from '../tools/synthetic.mjs';
const S={stableFrames:3};
function setup(p){const v=makeViews(p);return {v,eng:createEngine({cameras:v.map(x=>({id:x.cameraId,calibration:x.calibration})),settings:S}),afters:v.map(x=>x.after)};}
const blanks=()=>[blank(),blank(),blank()];
const feed=(eng,frames,times)=>{let ev=null;for(let i=0;i<times;i++){const e=eng.push(frames);if(e)ev=e;}return ev;};
const merge=(a,b)=>({width,height,data:a.data.map((x,i)=>Math.max(x,b.data[i]))});
test('Ein neuer Dart auf T20 wird erkannt',()=>{
 const {eng,afters}=setup({x:0,y:-103});
 assert.equal(feed(eng,blanks(),5),null);
 const ev=feed(eng,afters,6);
 assert.equal(ev.type,'dart');assert.equal(ev.field,'T20');assert.ok(Math.hypot(ev.position.x,ev.position.y+103)<1.5);assert.equal(ev.cameras,3);
});
test('Ruhiges Board ohne Änderung ergibt nichts',()=>{
 const {eng}=setup({x:0,y:-103});
 assert.equal(feed(eng,blanks(),30),null);
});
test('Beleuchtungswechsel ergibt kein Ereignis',()=>{
 const {eng}=setup({x:0,y:-103});
 feed(eng,blanks(),5);
 assert.equal(feed(eng,[blank(190),blank(190),blank(190)],8),null);
});
test('Zwei Darts nacheinander: der zweite wird gegen die neue Referenz erkannt',()=>{
 const a=setup({x:0,y:-103}),b=makeViews({x:60,y:-60});
 feed(a.eng,blanks(),5);
 const e1=feed(a.eng,a.afters,6);assert.equal(e1.field,'T20');
 const both=a.afters.map((f,i)=>merge(f,b[i].after));
 const e2=feed(a.eng,both,6);
 assert.equal(e2.type,'dart');assert.ok(Math.hypot(e2.position.x-60,e2.position.y+60)<2,JSON.stringify(e2.position));
});
test('Hand im Bild und Entnehmen ergibt kein Dart-Ereignis',()=>{
 const a=setup({x:0,y:-103});
 feed(a.eng,a.afters,5);              // Dart steckt schon (Referenz)
 const hand=a.afters.map(f=>{const g={width,height,data:f.data.slice()};for(let y=40;y<120;y++)for(let x=60;x<140;x++)g.data[y*width+x]=30;return g;});
 feed(a.eng,hand,2);
 const ev=feed(a.eng,blanks(),6);     // Dart ist weg
 assert.equal(ev.type,'removed');
 assert.equal(feed(a.eng,blanks(),10),null);
});
test('Sieht nur eine Kamera den Dart, gibt es eine Prüfmeldung statt eines Treffers',()=>{
 const a=setup({x:0,y:-80});
 feed(a.eng,blanks(),5);
 const ev=feed(a.eng,[a.afters[0],blank(),blank()],6);
 assert.equal(ev.type,'review');assert.equal(ev.reason,'too-few-cameras');
 assert.equal(ev.perCam[0].reason,'linie');
});
test('Falsche Bildgröße wird abgelehnt',()=>{
 const a=setup({x:0,y:-80});
 assert.throws(()=>a.eng.push([blank(),blank()]),/passt nicht/);
 assert.throws(()=>createEngine({cameras:[{id:'a',calibration:a.v[0].calibration}]}),/Zwei bis vier/);
});

test('Dart ziehen führt zum früheren Zustand zurück: kein Fehlalarm, nächster Dart wird wieder erkannt',()=>{
 const a=setup({x:0,y:-103}),b=makeViews({x:60,y:-60});
 feed(a.eng,blanks(),5);
 assert.equal(feed(a.eng,a.afters,6).type,'dart');
 const both=a.afters.map((f,i)=>merge(f,b[i].after));
 assert.equal(feed(a.eng,both,6).type,'dart');
 const rm=feed(a.eng,blanks(),6);                 // beide Darts schnell gezogen, keine Hand gesehen
 assert.equal(rm.type,'removed');assert.equal(rm.count,2);
 const again=feed(a.eng,a.afters,6);
 assert.equal(again.type,'dart');assert.equal(again.field,'T20');
});

// Echte Kameras: Sensorrauschen und flackernder Hintergrund (Lampenring) außerhalb des Boards dürfen die Erkennung nicht blockieren
test('Bildrauschen und Flackern außerhalb des Boards verhindern die Erkennung nicht',()=>{
 const a=setup({x:0,y:-103});let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
 const noisy=f=>{const g={width,height,data:f.data.slice()};
  for(let i=0;i<g.data.length;i++){g.data[i]=Math.max(0,Math.min(255,g.data[i]+Math.round((rnd()-.5)*10)));}
  for(let y=0;y<12;y++)for(let x=0;x<width;x++)g.data[y*width+x]=rnd()<.5?255:0; // Lampenring am Bildrand
  return g;};
 const run=(frames,n)=>{let ev=null;for(let i=0;i<n;i++){const e=a.eng.push(frames.map(noisy));if(e)ev=e;}return ev;};
 assert.equal(run(blanks(),8),null);
 const ev=run(a.afters,70);
 assert.ok(ev,'kein Ereignis trotz Rauschen');
 assert.ok(ev.type==='dart'||ev.type==='review',ev.type);
 if(ev.type==='dart')assert.equal(ev.field,'T20');
});

// Echter Dart zerfällt im Bild in Teile (Schaft, Flights, Schatten): wird trotzdem als ein Dart erkannt
test('Zerfallener Dart mit Lücken und Schattenrest wird als ein Dart erkannt',()=>{
 const a=setup({x:0,y:-103});
 feed(a.eng,blanks(),5);
 const holes=a.afters.map((f,ci)=>{const g={width,height,data:f.data.slice()},b=blanks()[ci];
  // Lücken in die Dart-Linie schneiden: an jeder 12. Stelle entlang der Änderungspixel einen Streifen zurücksetzen
  let k=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x;if(f.data[i]!==b.data[i]){if(Math.floor(k/40)%3===1)g.data[i]=b.data[i];k++;}}
  for(let y=300;y<304;y++)for(let x=100;x<110;x++)g.data[y*width+x]=Math.max(0,g.data[y*width+x]-60); // kleiner Schattenfleck
  return g;});
 const ev=feed(a.eng,holes,8);
 assert.ok(ev&&ev.type==='dart',JSON.stringify(ev&&{t:ev.type,r:ev.reason,p:ev.perCam}));
 assert.equal(ev.field,'T20');
});

// Drei Darts fliegen innerhalb einer Ruhephase ein: alle drei werden einander zugeordnet und einzeln gemeldet
test('Drei neue Darts im selben Ruhebild werden alle erkannt',()=>{
 const a=setup({x:0,y:-103}),b=makeViews({x:60,y:-60}),c=makeViews({x:-70,y:50});
 feed(a.eng,blanks(),5);
 const all=a.afters.map((f,i)=>merge(merge(f,b[i].after),c[i].after));
 const ev=feed(a.eng,all,8);
 assert.ok(ev,'kein Ereignis');
 assert.equal(ev.type,'darts',JSON.stringify(ev.type+' '+ev.reason+' '+JSON.stringify(ev.perCam)));
 assert.equal(ev.list.length,3);
 for(const p of [{x:0,y:-103},{x:60,y:-60},{x:-70,y:50}])assert.ok(ev.list.some(d=>Math.hypot(d.position.x-p.x,d.position.y-p.y)<2.5),'fehlt '+JSON.stringify(p));
});

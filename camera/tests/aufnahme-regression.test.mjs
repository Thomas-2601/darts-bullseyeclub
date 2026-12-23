// Regressionstest mit einer echten Aufnahme (drei Kameras, ein Dart auf Single Bull).
// Vorher: Flight und Schaft zerfielen, keine Linie wurde bestätigt. Jetzt: Schaft-Erkennung mit Zusammenfügen,
// alle drei Kameras liefern dieselbe Spitze auf dem Board.
// Die Fixture enthält nur den Ausschnitt um den Dart (fx.crop); die Spitzen werden zurück auf das Vollbild verschoben.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {detectShafts} from '../src/detect.mjs';
import {confirmDarts} from '../src/livedetect.mjs';
import {pixelToBoard} from '../src/calibration.mjs';

const fx=JSON.parse(readFileSync(fileURLToPath(new URL('./fixtures/aufnahme-dart-sb.json',import.meta.url)),'utf8'));
const {x:OX,y:OY,w:CW,h:CH}=fx.crop;
// Im Ausschnitt ist der Dart ein größerer Anteil des Bildes: die Grenze für „breite Änderung“ wird nur hier gelockert (das Vollbild im Betrieb bleibt unverändert).
const OPT={maxChangedFraction:.2};
const frame=b64=>({width:CW,height:CH,data:new Uint8Array(inflateSync(Buffer.from(b64,'base64')))});
const toFull=p=>({x:p.x+OX,y:p.y+OY});
const ids=['gv0','gv1','gv2'];
const cams=fx.cams.map((m,i)=>({id:ids[i],calibration:{...m,cameraId:ids[i]}}));
const ref=fx.ref.map(frame),now=fx.now.map(frame);
const boardTipsOf=(det,i)=>det.tips.map(t=>pixelToBoard(cams[i].calibration,toFull(t))).filter(b=>Math.hypot(b.x,b.y)<=195);

test('Aufnahme: jede Kamera liefert eine Schaftlinie mit Spitze auf dem Board',()=>{
 ids.forEach((_,i)=>{
  const d=detectShafts(ref[i],now[i],now[i],OPT);
  assert.equal(d.ok,true,'Kamera '+ids[i]+': '+d.reason);
  // Kamera 3 hat zusätzlich einen kurzen Fremdfaden außerhalb des Boards; der wird später verworfen.
  assert.ok(boardTipsOf(d,i).length>=1,'mindestens eine Spitze auf dem Board');
 });
});

test('Aufnahme: Spitzen stimmen über die Kameras überein und ergeben Single Bull',()=>{
 const dets=ids.map((_,i)=>detectShafts(ref[i],now[i],now[i],OPT));
 const obs=ids.map((_,i)=>({cameraId:ids[i],calibration:cams[i].calibration,detection:{...dets[i],lines:dets[i].lines.map(l=>({...l,a:toFull(l.a),b:toFull(l.b),tips:l.tips.map(toFull)}))}}));
 const found=confirmDarts(obs,cams,{});
 assert.equal(found.list.length,1,'genau ein bestätigter Dart');
 const d=found.list[0];
 assert.equal(d.field,'SB');
 assert.ok(d.support>=2,'mindestens zwei Kameras bestätigen');
 assert.equal(d.nearWire,false,'alle drei Kameras stimmen überein: kein Prüfhinweis mehr');
 for(let i=0;i<ids.length;i++){
  const best=Math.min(...boardTipsOf(dets[i],i).map(b=>Math.hypot(b.x-d.position.x,b.y-d.position.y)));
  assert.ok(best<2,'Kamera '+ids[i]+' weicht ab: '+best.toFixed(2)+' mm');
 }
});

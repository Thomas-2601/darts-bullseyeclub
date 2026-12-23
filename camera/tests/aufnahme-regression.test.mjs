// Regressionstest mit einer echten Aufnahme (drei Kameras, ein Dart auf Single Bull).
// Vorher: Flight und Schaft zerfielen, keine Linie wurde bestätigt. Jetzt: Schaft-Erkennung mit Zusammenfügen,
// alle drei Kameras liefern dieselbe Spitze auf dem Board.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {detectShafts} from '../src/detect.mjs';
import {confirmDarts} from '../src/livedetect.mjs';
import {pixelToBoard} from '../src/calibration.mjs';

const fx=JSON.parse(readFileSync(fileURLToPath(new URL('./fixtures/aufnahme-dart-sb.json',import.meta.url)),'utf8'));
const frame=b64=>({width:fx.width,height:fx.height,data:new Uint8Array(inflateSync(Buffer.from(b64,'base64')))});
const ids=['gv0','gv1','gv2'];
const cams=fx.cams.map((m,i)=>({id:ids[i],calibration:{...m,cameraId:ids[i]}}));
const ref=fx.ref.map(frame),now=fx.now.map(frame);

test('Aufnahme: jede Kamera liefert eine Schaftlinie mit Spitze',()=>{
 ids.forEach((_,i)=>{
  const d=detectShafts(ref[i],now[i],now[i],{});
  assert.equal(d.ok,true,'Kamera '+ids[i]+': '+d.reason);
  // Kamera 3 hat zusätzlich einen kurzen Fremdfaden außerhalb des Boards; der wird später verworfen.
  const nahe=d.tips.filter(t=>{const b=pixelToBoard(cams[i].calibration,t);return Math.hypot(b.x,b.y)<=195;});
  assert.ok(nahe.length>=1,'mindestens eine Spitze auf dem Board');
 });
});

test('Aufnahme: Spitzen stimmen über die Kameras überein und ergeben Single Bull',()=>{
 const obs=ids.map((_,i)=>({cameraId:ids[i],calibration:cams[i].calibration,detection:detectShafts(ref[i],now[i],now[i],{})}));
 const found=confirmDarts(obs,cams,{});
 assert.equal(found.list.length,1,'genau ein bestätigter Dart');
 const d=found.list[0];
 assert.equal(d.field,'SB');
 assert.ok(d.support>=2,'mindestens zwei Kameras bestätigen');
 // Alle drei Kameras sollen auf dieselbe Stelle zeigen (Toleranz 2 mm)
 for(let i=0;i<ids.length;i++){
  const boardTips=obs[i].detection.tips.map(t=>pixelToBoard(cams[i].calibration,t)).filter(b=>Math.hypot(b.x,b.y)<=195);
  const best=Math.min(...boardTips.map(b=>Math.hypot(b.x-d.position.x,b.y-d.position.y)));
  assert.ok(best<2,'Kamera '+ids[i]+' weicht ab: '+best.toFixed(2)+' mm');
 }
});

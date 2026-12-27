// Einen Dart ändern oder streichen, ohne die Zugfolge zu verwischen. Jede Aufnahme behält ihren Werfer.
// Endet eine Aufnahme durch die Änderung früher (Überworfen, Finish), zählen ihre übrigen Darts nicht mehr. Bleibt sie dadurch offen,
// obwohl danach schon jemand geworfen hat, wird sie mit den vorhandenen Darts beendet. Alles, was wegfällt, steht im Ergebnis.
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import * as S from './store.mjs';
import * as V from './modes.mjs';
import * as T from './team-match.mjs';
const laeufer=a=>a.kind==='match'?S.matchLaeufer(a):a.kind==='mode'?V.modeLaeufer({...a,actions:[]}):T.teamLaeufer(a);
const blick=(a,s)=>a.kind==='mode'?{spieler:s.turn,darts:s.visitDarts,leg:1,fertig:s.finished,anzahl:s.log.length}:{spieler:E.currentIndex(s),darts:s.visitDarts,leg:s.legNo,fertig:s.finished,anzahl:s.log.length};
const istWurf=x=>x.type==='dart';
function neuTraining(a,aktion,hit){
 const alt=a.session.events,events=alt.flatMap((e,i)=>i!==aktion?[e]:hit===null?[]:[{...e,hit}]);let s={...a.session,events:events.slice(0,aktion)};const gestrichen=[];
 for(let i=aktion;i<events.length;i++){if(M.evaluate(s).done){gestrichen.push({aktion:hit===null?i+1:i,hit:events[i].hit});continue;}s={...s,events:[...s.events,events[i]]};M.evaluate(s);}
 return {active:{...a,session:s},gestrichen,beendet:[]};
}
/** hit null streicht den Dart. Wirft, wenn die Änderung nicht sicher möglich ist. gestrichen: Darts, die danach nicht mehr zählen. */
export function neuRechnen(a,aktion,hit,{ref=null}={}){
 if(hit!==null)M.field(hit);
 if(a.kind==='training')return neuTraining(a,aktion,hit);
 if(!istWurf(a.actions[aktion]??{}))throw Error('Diesen Dart gibt es nicht mehr.');
 const alt=laeufer(a),neu=laeufer(a),actions=[],gestrichen=[],beendet=[];let zug=-1,schluss=-1;
 a.actions.forEach((x,i)=>{
  const vor=blick(a,alt.stand());alt.tu(x);if(vor.darts===0)zug++;const meinZug=zug;
  const y=i!==aktion?x:hit===null?null:{...x,hit,...(ref?{cameraEvent:ref}:{})};
  if(i<aktion){neu.tu(x);actions.push(x);return;}
  const weg=()=>{if(istWurf(x)&&i!==aktion)gestrichen.push({aktion:i,hit:x.hit,spieler:vor.spieler,zug:meinZug,gleicheAufnahme:meinZug===schluss});else if(x.type==='bot')gestrichen.push({aktion:i,bot:true,spieler:vor.spieler,zug:meinZug});};
  if(y===null){if(x===a.actions.at(-1))return;return;}
  if(meinZug===schluss)return weg();
  let st=blick(a,neu.stand());
  if(vor.darts===0&&st.darts>0&&!st.fertig){ // die Aufnahme davor blieb offen, inzwischen hat aber schon der Nächste geworfen
   beendet.push(st.spieler);
   for(let k=0;k<3&&blick(a,neu.stand()).darts>0;k++){const e=a.kind==='mode'?{type:'dart',hit:'MISS'}:{type:'end'};neu.tu(e);actions.push(e);}
   st=blick(a,neu.stand());
  }
  if(st.fertig||st.leg>vor.leg)return weg();
  if(st.leg<vor.leg)throw Error('Danach begann schon das nächste Leg. Diese Änderung würde es ungültig machen.');
  if(x.type!=='bulloff'&&st.spieler!==vor.spieler)throw Error('Danach stimmt die Reihenfolge der Spieler nicht mehr.');
  try{neu.tu(y);}catch(e){throw Error('Die späteren Würfe passen dann nicht mehr: '+e.message);}
  actions.push(y);
  const danach=blick(a,neu.stand());if(istWurf(y)&&(danach.darts===0||danach.leg!==st.leg||danach.fertig))schluss=meinZug;
 });
 return {active:{...a,actions},gestrichen,beendet};
}
/** Passt eine gemessene Stelle (mm, y nach oben) zum Feld? Knapp neben dem Draht zählt als passend, sonst wäre es ein falscher Messwert. */
export function stellePasst(pos,hit,toleranz=5){
 if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return false;
 const feld=(x,y)=>Math.hypot(x,y)>170?'MISS':M.fieldAtPoint({x,y:-y});
 if(feld(pos.x,pos.y)===hit)return true;
 for(const r of [toleranz/2,toleranz])for(let i=0;i<16;i++){const w=i*Math.PI/8;if(feld(pos.x+r*Math.cos(w),pos.y+r*Math.sin(w))===hit)return true;}
 return false;
}

// Proposed adapter contract for a future game-engine integration, NOT wired into scoring.
// The host must supply a confirmed visit from its authoritative, committed match state.
import {scoreVisit,thresholdValue} from './highlight-video.mjs';
const id=s=>typeof s==='string'&&/^[a-zA-Z0-9._:-]{1,120}$/.test(s);
export function classifyMatchVisit(v,{threshold=100,keepCheckouts=true}={}){
 const min=thresholdValue(threshold);
 if(v?.schema!=='darts-tracker.committed-x01-visit.v1'||v.confirmed!==true||v.scoringOpened!==true||![v.matchId,v.legId,v.playerId,v.visitId].every(id)||!Array.isArray(v.hits)||v.hits.length<1||v.hits.length>3||!['straight','double','master'].includes(v.outRule)||typeof v.bust!=='boolean'||typeof v.legFinished!=='boolean'||!Number.isInteger(v.startRemaining)||v.startRemaining<1||v.startRemaining>901||!Number.isInteger(v.endRemaining)||v.endRemaining<0||v.endRemaining>v.startRemaining)throw Error('Ungültiger bestätigter X01-Aufnahmevertrag');
 const points=scoreVisit(v.hits.map((hit,i)=>({hit,visitId:'v1',dartNo:i+1})),'v1').points;
 const last=v.hits.at(-1),legalFinish=v.outRule==='straight'||last==='DB'||last?.startsWith('D')||v.outRule==='master'&&last?.startsWith('T');
 let rem=v.startRemaining,actualBust=false,actualFinish=false;for(let i=0;i<v.hits.length;i++){
  const hit=v.hits[i],p=scoreVisit([{hit,visitId:'v1',dartNo:1}],'v1').points;rem-=p;
  const allowed=v.outRule==='straight'||hit==='DB'||hit.startsWith('D')||v.outRule==='master'&&hit.startsWith('T');
  if(rem<0||rem===1&&v.outRule!=='straight'||rem===0&&!allowed){actualBust=true;if(i!==v.hits.length-1)throw Error('Darts nach Bust');break;}
  if(rem===0){actualFinish=true;if(i!==v.hits.length-1)throw Error('Darts nach Checkout');break;}
 }
 if(v.bust!==actualBust||v.legFinished!==actualFinish||v.endRemaining!==(actualBust?v.startRemaining:rem))throw Error('Widersprüchliche Restpunkte oder Abschlussstatus');
 const checkout=actualFinish&&legalFinish&&!actualBust,creditedPoints=actualBust?0:points;
 return {schema:'darts-tracker.match-highlight-decision.v1',matchId:v.matchId,legId:v.legId,playerId:v.playerId,visitId:v.visitId,attemptedPoints:points,creditedPoints,checkout,highscore:creditedPoints>=min,eligible:creditedPoints>=min||keepCheckouts===true&&checkout};
}

import {nearestLevel,levelMidpoint} from '../engine/src/engine/adaptive.js';
import {LEVEL_TARGETS} from '../engine/src/engine/bot.js';
export function sparringHistory(matches,playerId,asOf){
 const limit=Date.parse(asOf);if(!Number.isFinite(limit))throw Error('Ungültiger Stichtag');
 const seen=new Set(),rows=[];
 for(const m of [...matches].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||String(a.id).localeCompare(String(b.id)))){
  const r=m.record,t=Date.parse(m.date),i=m.playerIds?.indexOf(playerId)??-1;
  if(i<0||!Number.isFinite(t)||t>limit||seen.has(m.id)||!r?.finished||r.config?.mode!==501||r.config.start!=='straight'||r.config.end!=='double'||!r.players?.[i]||r.players[i].bot!=null||!Array.isArray(r.log))continue;
  const darts=r.log.filter(d=>d.player===i);
  if(!darts.length||darts.some(d=>!Number.isInteger(d.creditedPoints)||d.creditedPoints<0||d.creditedPoints>60))continue;
  seen.add(m.id);rows.push({id:m.id,date:m.date,darts:darts.length,points:darts.reduce((a,d)=>a+d.creditedPoints,0)});
 }
 return rows.slice(-10);
}
export function sparringRecommendation(matches,playerId,asOf,{challenge='challenge',estimate=40}={}){
 if(!['equal','challenge','hard'].includes(challenge)||!Number.isFinite(estimate)||estimate<10||estimate>150)throw Error('Ungültige Sparring-Vorgabe (Average 10–150)');
 const rows=sparringHistory(matches,playerId,asOf),darts=rows.reduce((n,r)=>n+r.darts,0),points=rows.reduce((n,r)=>n+r.points,0);
 const sufficient=rows.length>=3&&darts>=90;
 const measured=darts?3*points/darts:null;
 // Blend the estimate with sparse match data; once 3 matches/90 darts, use actual data only.
 const weight=sufficient?1:Math.min(.85,darts/90,rows.length/3);
 const average=weight*(measured??estimate)+(1-weight)*estimate;
 const bonus={equal:0,challenge:5,hard:10}[challenge],target=average+bonus;
 const level=nearestLevel(target),band=LEVEL_TARGETS[level-1];
 const rounded=x=>Math.round(x*10)/10;
 return {level,range:[...band],modelAverage:levelMidpoint(level),average:rounded(average),measured:measured===null?null:rounded(measured),target:rounded(target),matches:rows.length,darts,sufficient,challenge,estimate,limited:target<band[0]&&level===1||target>band[1]&&level===10};
}

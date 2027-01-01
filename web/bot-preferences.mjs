import {adaptLevel} from '../engine/src/engine/adaptive.js';
import {TYPE_TACTICS} from '../engine/src/engine/bot2.js';
export const BOT_TYPES=Object.freeze(Object.keys(TYPE_TACTICS));
export function botHistory(matches,playerId,asOf){
 const limit=Date.parse(asOf);if(!Number.isFinite(limit))throw Error('Ungültiger Stichtag');
 const seen=new Set(),rows=[];
 for(const item of matches){
  const r=item.record,when=Date.parse(item.date);
  if(!Number.isFinite(when)||when>limit||seen.has(item.id)||!r?.finished||r.config?.mode!==501||r.config.start!=='straight'||r.config.end!=='double'||![2,4].includes(r.config.botVersion)||r.players?.length!==2||item.playerIds?.length!==2)continue;
  const i=item.playerIds.indexOf(playerId),p=r.players[i],bot=r.players[1-i];
  if(i<0||p?.bot!=null||!Number.isInteger(bot?.bot)||!item.playerIds[1-i]?.startsWith('bot:'))continue;
  const darts=r.log.filter(x=>x.player===i),visits=r.visits.filter(x=>x.player===i).length;
  if(!darts.length||!visits||darts.some(x=>!Number.isInteger(x.creditedPoints)||x.creditedPoints<0))continue;
  seen.add(item.id);rows.push({id:item.id,date:item.date,average:3*darts.reduce((a,x)=>a+x.creditedPoints,0)/darts.length,visits,botLevel:bot.bot});
 }
 return rows.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.id.localeCompare(b.id));
}
export function botRecommendation(matches,playerId,asOf,current=3){
 const history=botHistory(matches,playerId,asOf),base=history.at(-1)?.botLevel??current;
 const result=adaptLevel({current:base,history});
 return {...result,...(result.target===base?{level:base,changed:false,reason:'Aktuelle Stufe passt zur Leistung'}:{}),base,lastMatchId:history.at(-1)?.id??null};
}
export function freeMatchBotOptions(players,type='balanced'){
 if(!BOT_TYPES.includes(type))throw Error('Unbekannter Computer-Spielstil');
 if(!players.some(p=>p.bot!=null))return {players};
 return {botVersion:4,players:players.map(p=>p.bot==null?p:{...p,type})};
}

import {outs,doubleRank} from '../engine/src/engine/checkout.js';
import {label} from '../engine/src/engine/board.js';
import {field} from '../modules/src/darts.mjs';
import {tacticalCheckout} from './tactical-checkout.mjs';
// Pure UI preference: never change scoring, replay, or Claude's checkout engine.
export function recoverySuggestion(rest,darts,rule,preferred='auto'){
 if(preferred!=='auto'&&field(preferred).multiplier!==2)throw Error('Bevorzugtes Doppel erforderlich');
 const tactical=tacticalCheckout(rest,darts,rule);
 if(preferred==='auto'||rule!=='double')return {route:tactical.recommended?.route??null,preferred:null,available:null,classic:tactical.classic};
 const candidates=outs(rest,rule,darts).filter(r=>label(r.at(-1))===preferred);
 const cost=r=>r.length*100+r.slice(0,-1).reduce((n,d)=>n+(d.mult===2?10:0),0)+doubleRank(r.at(-1));
 candidates.sort((a,b)=>cost(a)-cost(b)||a.map(label).join(' ').localeCompare(b.map(label).join(' ')));
 return {route:candidates[0]?.map(label)??tactical.recommended?.route??null,preferred,available:candidates.length>0,classic:tactical.classic};
}

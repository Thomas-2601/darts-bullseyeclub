import {visitCombinations,QUICK_TOTALS} from '../engine/src/engine/entry.js';
import * as S from './store.mjs';
import {addDraft} from './visit-input.mjs';
export {QUICK_TOTALS};
const token=d=>d.num===0?'MISS':d.num===25?(d.mult===2?'DB':'SB'):['','S','D','T'][d.mult]+d.num;
// Suggestions are not stored. Validate order against the live rules (early bust / finish).
export function quickSuggestions(active,total){
 if(active.kind!=='match'||active.inputMode!=='visit'||active.pendingVisit?.length||S.replay(active).visitDarts!==0)throw Error('Nur bei leerer Aufnahme verfügbar');
 const options=visitCombinations(total,48),out=[];
 for(const raw of options){
  const hits=raw.map(token);
  try{let a=active;for(const h of hits)a=addDraft(a,h);out.push(hits);}catch{continue;}
  if(out.length>=12)break;
 }
 return out;
}

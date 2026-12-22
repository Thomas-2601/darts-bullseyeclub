import test from 'node:test';
import assert from 'node:assert/strict';
import {beginReview,acceptVisit,finishReview} from '../camera/src/autodarts-review.mjs';
import {normalizeLabSession,labHistory} from '../app/modules/src/performance-lab.mjs';
test('operator-reviewed Autodarts export imports via actual App session API and is idempotent',()=>{
 const at='2026-01-01T00:00:00.000Z',snap={mapping:'data.throws|segment',seq:1,epoch:'stream',at,fields:[]};
 const state=beginReview({snapshot:snap,boardId:'board',equipmentId:'setup',sessionId:'session',target:'T20',at});
 const reviewed=acceptVisit(state,{snapshot:{...snap,seq:2,fields:['T20','S20']},fields:['T20','MISS','S20'],at});
 const v=finishReview(reviewed,at),normalized=normalizeLabSession(v,{playerId:'thomas'});
 assert.equal(normalized.darts.length,3);assert.equal(normalized.source,'autodarts');assert.equal(normalized.playerId,'thomas');
 assert(normalized.darts.every(d=>d.position===null));
 const h=labHistory([],normalized);assert.equal(h.added,true);assert.equal(labHistory(h.history,normalized).added,false);
});

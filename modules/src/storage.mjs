import {evaluate,completeSession} from './training.mjs';
// Pure additive namespace; Codex owns actual persistence/migration.
export const TRAINING_KEY='trainingSessionsV1';
export function appendTraining(db,session,endedAt){
  if(!db||typeof db!=='object'||Array.isArray(db))throw new TypeError('db object required');
  const old=db[TRAINING_KEY]??[];
  if(!Array.isArray(old))throw new TypeError('Invalid training namespace');
  const rec=completeSession(session,endedAt);
  const existing=old.find(r=>r.id===rec.id);
  if(existing){
    if(JSON.stringify(existing)!==JSON.stringify(rec))throw new Error('Conflicting session ID');
    return db;
  }
  return {...db,[TRAINING_KEY]:[...old,rec]};
}
export function inspectTraining(db){
  const records=[],issues=[];
  if(!Array.isArray(db?.[TRAINING_KEY]??[]))throw new TypeError('Invalid training namespace');
  for(const r of db?.[TRAINING_KEY]??[]){
    try{const state=evaluate(r);if(!state.done)throw new Error('Incomplete record');records.push({...r,result:state});}
    catch(e){issues.push({id:r?.id??null,message:e.message});}
  }
  return {records,issues};
}

import {createSession,completeSession} from './training.mjs';
import {recordAnswer} from './academy.mjs';
import {createCheckoutExam,answerCheckoutExam,checkoutExamState} from './clubhouse.mjs';
import {labHistory,normalizeLabSession} from './performance-lab.mjs';
import {createEquipment,addEquipment,archiveEquipment} from './equipment.mjs';
import {createDevelopmentCycle,appendDevelopmentCycle} from './development.mjs';
const names=['trainingSessionsV1','academyAnswersV1','checkoutExams','labHistory','developmentCycles','equipmentSetups'];
const stable=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const same=(a,b)=>stable(a)===stable(b);
const list=(x,k)=>{const a=x[k]??[];if(!Array.isArray(a)||a.length>10000)throw Error('Ungültige Liste: '+k);return a;};
function canonical(k,r){
 if(k==='developmentCycles')return createDevelopmentCycle({cycleId:r.id,playerId:r.playerId,startedAt:r.startedAt,days:r.days,goals:r.goals});
 if(k==='equipmentSetups'){const base=createEquipment(r);return r.archivedAt==null?base:archiveEquipment([base],base.id,{playerId:base.playerId,at:r.archivedAt})[0];}
 if(k==='trainingSessionsV1'){
  if(!Array.isArray(r.events)||r.events.length>1000||r.events.some(e=>!e||Object.keys(e).length!==1||typeof e.hit!=='string'))throw Error('Ungültiger Trainingsverlauf');
  const s=createSession(r.mode,{id:r.id,playerId:r.playerId,startedAt:r.startedAt,seed:r.seed,options:r.config});
  return completeSession({...s,events:r.events.map(e=>({hit:e.hit}))},r.endedAt);
 }
 if(k==='academyAnswersV1')return recordAnswer(r);
 if(k==='checkoutExams'){
  let s=createCheckoutExam({examId:r.id,playerId:r.playerId,seed:r.seed,startedAt:r.startedAt,level:r.level});
  checkoutExamState(r);
  for(const a of r.answers)s=answerCheckoutExam(s,a.route);
  return s;
 }
 return normalizeLabSession({...r,coordinates:'board-mm-x-right-y-down',darts:r.darts.map(d=>({...d,id:d.eventId,capturedAt:d.date}))},{playerId:r.playerId});
}
// No writes, no imported match or profile state. Reject any malformed/conflicting
// selected record before returning a merge result. User confirms identity separately.
export function previewSelectiveBackup(current,backup){
 const source=backup?.next;
 if(current?.version!==1||source?.version!==1||!current.profile?.id||source.profile?.id!==current.profile.id||typeof source.profile.name!=='string')throw Error('Sicherung passt nicht zum lokalen Speicherformat oder Profil');
 const result={...current},summary={};
 for(const k of names){
  let out=[...list(current,k)];const incoming=[...list(source,k)],stats={added:0,duplicates:0,skipped:0};
  if(k==='labHistory')incoming.sort((a,b)=>(a?.revision??0)-(b?.revision??0));
  for(const r of incoming){
   if(!r||typeof r.playerId!=='string')throw Error('Fehlende Spieler-ID in '+k);
   if(r.playerId!==current.profile.id){stats.skipped++;continue;}
   const clean=canonical(k,r);
   if(!same(clean,r))throw Error('Nicht kanonischer oder manipulierter Datensatz: '+k);
   if(k==='checkoutExams'&&!checkoutExamState(clean).done){stats.skipped++;continue;}
   if(k==='labHistory'){const m=labHistory(out,clean);out=m.history;stats[m.added?'added':'duplicates']++;continue;}
   const old=out.find(x=>x.id===clean.id);
   if(old){if(!same(old,clean))throw Error('ID-Konflikt: '+k);stats.duplicates++;}
   else{if(k==='developmentCycles')out=appendDevelopmentCycle(out,clean);else if(k==='equipmentSetups'){const base=createEquipment(clean);out=addEquipment(out,base);if(clean.archivedAt!=null)out=archiveEquipment(out,base.id,{playerId:base.playerId,at:clean.archivedAt});}else out.push(clean);stats.added++;}
  }
  if(out.length>10000)throw Error('Speicherlimit: '+k);
  if(k in current||out.length)result[k]=out;
  summary[k]=stats;
 }
 const skipped=Object.fromEntries(['matches','competitions','friends','trainingPrograms','cameraRecords','captureJournals','teamMatches','modeMatches','seasonMissions','doubleCups','equipmentTrials','matchFollowups'].map(k=>[k,list(source,k).length]));
 return {db:result,summary,skipped,sourceName:source.profile.name,activeSkipped:!!source.active,legacySkipped:backup.legacy!=null};
}

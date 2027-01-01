import {adaptivePlan} from './adaptive-coach.mjs';
import {calendarDay,configKey} from './player-history.mjs';
import {createSession} from './training.mjs';
import {programProgress} from './training-program.mjs';
import {trainingLadders} from './progression-ladder.mjs';
// Pure preview; only future development blocks without any completion or active link
// may be replaced. Past days and fixed diagnostic comparisons are immutable.
export function previewProgramReplan(program,data,{playerId,asOf,activeBlockId=null,goal='auto'}={}){
 if(program.playerId!==playerId||!Number.isFinite(Date.parse(asOf))||Date.parse(asOf)<Date.parse(program.createdAt))throw Error('Ungültiger Programmbezug');
 const today=calendarDay(asOf,program.timeZone);
 const progress=programProgress(program,data.training??[],{asOf}),future=program.sessions.filter(s=>s.phase==='development'&&s.day>today);
 const available=future.filter(s=>s.blocks.every(b=>!program.links[b.id]&&b.id!==activeBlockId));
 if(!available.length)return {program,changedDays:[],reason:'Keine vollständig offenen zukünftigen Trainingstage.'};
 const ladder=goal==='ladder'?trainingLadders(data.training??[],{playerId,asOf,timeZone:program.timeZone}):null;
 const plan=ladder?{goal:'ladder',diagnosis:{evidence:ladder.tracks.map(t=>({goal:t.id,kind:'training-ladder',target:t.stage.options.target??null,attempts:t.totalTests,pct:t.observations.at(-1)?.pct??null,level:t.level}))}}:adaptivePlan(data,{playerId,asOf,timeZone:program.timeZone,minutes:program.minutes,goal});
 // No automatic change from missing evidence, unless explicitly requested.
 if(goal==='auto'&&(!plan.diagnosis.evidence.length))return {program,changedDays:[],reason:'Noch keine ausreichend belegte Schwäche für eine Anpassung.'};
 const revision=(program.revision??0)+1,changedDays=[],ids=new Set(available.map(s=>s.day));
 const sessions=program.sessions.map(s=>{
  if(!ids.has(s.day))return s;
  const blocks=ladder?(()=>{
   // Rotation anchored to the original schedule, not the available subset.
   const i=program.sessions.filter(x=>x.phase==='development'&&x.day<s.day).length;
   const count=Math.min(4,Math.floor(program.minutes/10));
   return Array.from({length:count},(_,j)=>{
    const t=ladder.tracks[(i*count+j)%ladder.tracks.length];
    return {mode:t.stage.mode,options:t.stage.options,goal:t.id,estimatedMinutes:10,reason:t.title+' · Stufe '+t.level+' (Stand der Vorschau; nach Fortschritt erneut anpassen).'};
   });
  })():plan.blocks;
  const raw=blocks.map((b,j)=>{
   const canonical=createSession(b.mode,{id:'validation',playerId,startedAt:asOf,options:b.options});
   return {id:program.id+':rev'+revision+':'+s.day+':'+j,mode:b.mode,options:b.options,config:canonical.config,goal:b.goal,estimatedMinutes:b.estimatedMinutes,reason:b.reason};
  });
  const a=s.blocks.map(b=>configKey(b.mode,b.config)),b=raw.map(b=>configKey(b.mode,b.config));
  if(JSON.stringify(a)===JSON.stringify(b))return s;
  changedDays.push(s.day);return {...s,blocks:raw};
 });
 if(!changedDays.length)return {program,changedDays,reason:'Die vorhandenen Aufgaben passen bereits zum neuen Plan.'};
 const log={revision,at:new Date(asOf).toISOString(),goal:plan.goal,days:changedDays,previousGoal:program.goal,
  evidence:plan.diagnosis.evidence.map(e=>({goal:e.goal,kind:e.kind,target:e.target??null,attempts:e.attempts,pct:e.pct,...(e.level?{level:e.level}:{})})),
  completedBlocks:progress.completed};
 return {program:{...program,goal:plan.goal,revision,sessions,replanHistory:[...(program.replanHistory??[]),log]},changedDays,reason:'Nur vollständig offene zukünftige Entwicklungstage werden angepasst.'};
}

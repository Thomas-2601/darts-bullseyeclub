import {adaptivePlan} from './adaptive-coach.mjs';
import {calendarDay,shiftDay,configKey} from './player-history.mjs';
import {createSession,evaluate} from './training.mjs';
import {aktualisierePlan} from './training-plan-dynamik.mjs';
const id=s=>{if(typeof s!=='string'||!s||s.length>150)throw Error('Programm-ID fehlt');return s;};
const testBlocks=[
 {mode:'high-score',options:{rounds:10},goal:'scoring'},
 {mode:'segment',options:{target:'D20',limit:30},goal:'doubles'},
 {mode:'segment',options:{target:'D16',limit:30},goal:'doubles'}
];
export function createProgram(data,{programId,playerId,asOf,timeZone='Europe/Berlin',weeks=4,days=[1,3,5],minutes=20,goal='auto',dynamisch=false,wunschdoppel=null,ziele={},wuerfe=[],programme=[],gewichte=null}={}){
 id(programId);id(playerId);
 if(![4,8,12].includes(weeks)||![15,20,30,45,60].includes(minutes)||!Array.isArray(days)||days.length<2||new Set(days).size!==days.length||days.some(d=>!Number.isInteger(d)||d<1||d>7))throw Error('Ungültiger Trainingsplan');
 const start=calendarDay(asOf,timeZone),dates=[];
 for(let i=0;i<weeks*7;i++){const day=shiftDay(start,i);if(days.includes(new Date(day+'T00:00:00Z').getUTCDay()||7))dates.push(day);}
 if(wunschdoppel!==null&&!/^D([1-9]|1\d|20)$|^DB$/.test(wunschdoppel))throw Error('Ungültiges Wunschdoppel');
 // 18 Minuten Test passen nicht in 15 Minuten: dort auf zwei Termine verteilt, am Ende genauso.
 const tests=minutes===15?[testBlocks.slice(0,2),testBlocks.slice(2)]:[testBlocks],letzte=dates.length-tests.length;
 if(dates.length<2*tests.length+1)throw Error('Zu wenige Termine für Eingangs- und Abschlusstest');
 const development=adaptivePlan(data,{playerId,asOf,timeZone,minutes,goal});
 const sessions=dates.map((day,i)=>{
  const phase=i<tests.length?'baseline':i>=letzte?'retest':'development',teil=phase==='baseline'?tests[i]:phase==='retest'?tests[i-letzte]:null;
  const raw=phase==='development'?development.blocks:teil.map(b=>({...b,estimatedMinutes:6,reason:'Standardisierter Vergleich: 30 Darts je Aufgabe.'}));
  return {day,week:Math.floor((Date.parse(day)-Date.parse(start))/604800000)+1,phase,blocks:raw.map((b,j)=>{
   const canonical=createSession(b.mode,{id:'validation',playerId,startedAt:asOf,options:b.options});
   return {id:programId+':'+i+':'+j,mode:b.mode,options:b.options,config:canonical.config,goal:b.goal,estimatedMinutes:b.estimatedMinutes,reason:b.reason};
  })};
 });
 const programm={schemaVersion:1,id:programId,playerId,createdAt:new Date(asOf).toISOString(),timeZone,start,until:shiftDay(start,weeks*7-1),weeks,minutes,goal:development.goal,days:[...days],sessions,links:{},notice:'Plan auf Basis der Daten zum Start. Termine sind Vorschläge; spätere Durchführung erlaubt. Keine automatische Anhebung der Schwierigkeit.'};
 if(!dynamisch)return programm;
 const p={...programm,dynamisch:true,goal,wunschGoal:goal,...(wunschdoppel?{wunschdoppel}:{}),notice:'Der Plan passt offene Termine nach jeder abgeschlossenen Einheit an. Eingangs- und Abschlusstest bleiben gleich.'};
 const {revision,replanHistory,...neu}=aktualisierePlan(p,{training:data.training??[],wuerfe,programme:[...programme,p]},{playerId,asOf,ziele,gewichte}).program;
 return neu;
}
export function programBlock(p,blockId){
 const b=p.sessions.flatMap(s=>s.blocks.map(b=>({...b,plannedDay:s.day,phase:s.phase}))).find(b=>b.id===blockId);
 if(!b)throw Error('Übung nicht im Plan');return b;
}
export function linkProgramTraining(program,blockId,session){
 const b=programBlock(program,blockId);
 if(program.links[blockId])throw Error('Übung bereits abgeschlossen');
 if(Object.values(program.links).includes(session.id))throw Error('Training bereits zugeordnet');
 if(session.playerId!==program.playerId||session.mode!==b.mode||configKey(session.mode,session.config)!==configKey(b.mode,b.config))throw Error('Training passt nicht zum Plan');
 if(!session.endedAt||!Number.isFinite(Date.parse(session.endedAt))||!Number.isFinite(Date.parse(session.startedAt))||Date.parse(session.startedAt)<Date.parse(program.createdAt)||Date.parse(session.endedAt)<Date.parse(session.startedAt)||!evaluate(session).done)throw Error('Training nicht abgeschlossen oder zeitlich ungültig');
 return {...program,links:{...program.links,[blockId]:session.id}};
}
export function programProgress(p,records,{asOf}={}){
 const today=calendarDay(asOf,p.timeZone),map=new Map();for(const r of records){if(r.playerId!==p.playerId)continue;if(map.has(r.id))throw Error('Doppelte Training-ID');map.set(r.id,r);}
 const used=new Set();
 const sessions=p.sessions.map(s=>({...s,blocks:s.blocks.map(b=>{
  const sid=p.links[b.id],rec=sid?map.get(sid):null;
  if(!rec)return {...b,status:s.day<today?'overdue':s.day===today?'today':'upcoming',orphaned:!!sid};
  if(used.has(sid))throw Error('Training doppelt verknüpft');used.add(sid);
  if(rec.mode!==b.mode||configKey(rec.mode,rec.config)!==configKey(b.mode,b.config)||!rec.endedAt||!Number.isFinite(Date.parse(rec.endedAt))||!Number.isFinite(Date.parse(rec.startedAt))||Date.parse(rec.startedAt)<Date.parse(p.createdAt)||Date.parse(rec.endedAt)<Date.parse(rec.startedAt))throw Error('Ungültige Programm-Verknüpfung');
  const r=evaluate(rec);if(!r.done)throw Error('Verknüpftes Training unvollständig');
  if(Date.parse(rec.endedAt)>Date.parse(asOf))return {...b,status:'upcoming'};
  return {...b,status:'done',actualDarts:r.darts,endedDay:calendarDay(rec.endedAt,p.timeZone),sessionId:sid,value:b.mode==='high-score'?3*r.score/r.darts:r.targets[b.options.target]?.attempts?100*r.targets[b.options.target].hits/r.targets[b.options.target].attempts:null};
 })}));
 const blocks=sessions.flatMap(s=>s.blocks),done=blocks.filter(b=>b.status==='done'),baseline=sessions.filter(s=>s.phase==='baseline').flatMap(s=>s.blocks),retest=sessions.filter(s=>s.phase==='retest').flatMap(s=>s.blocks);
 const comparisons=baseline.map((b,i)=>({mode:b.mode,target:b.options.target??null,baseline:b.value??null,retest:retest[i].value??null,delta:b.value!=null&&retest[i].value!=null&&retest[i].endedDay>b.endedDay?retest[i].value-b.value:null}));
 return {sessions,total:blocks.length,completed:done.length,overdue:blocks.filter(b=>b.status==='overdue').length,darts:done.reduce((a,b)=>a+b.actualDarts,0),next:blocks.find(b=>b.status!=='done'&&!b.orphaned)??null,comparisons};
}

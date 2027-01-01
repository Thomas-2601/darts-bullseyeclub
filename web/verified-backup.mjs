import {assertProfileRegistry} from './player-profiles.mjs';
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import * as TP from '../modules/src/training-program.mjs';
import * as S from './store.mjs';
import * as C from './double-cup.mjs';
import * as SW from '../engine/src/engine/swiss.js';
import * as T from './team-match.mjs';
import * as V from './modes.mjs';
import * as CM from '../modules/src/career.mjs';

const canonical=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const eq=(a,b)=>canonical(a)===canonical(b);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=200;
const list=(o,k)=>{const a=o[k]??[];if(!Array.isArray(a)||a.length>10000)throw Error('Ungültige Liste: '+k);return a;};
const indexed=(a,k)=>{const out=new Map();for(const x of a){if(!x||!id(x.id)||out.has(x.id))throw Error('Fehlende oder doppelte ID: '+k);out.set(x.id,x);}return out;};
// Intra-file duplicates are corruption, not an idempotent second import.
// Existing records must also be checked before using Map (which silently overwrites).
function uniqueBy(a,keyOf,key){
 const out=new Map();for(const x of a){
  const k=keyOf(x);
  if(!x||!id(k))throw Error('Ungültiger Eintrag ohne ID: '+key);
  if(out.has(k))throw Error('Doppelte ID in '+key);
  out.set(k,x);
 }return out;
}
export function assertUniqueBackupKeys(d){
 for(const key of ['trainingPrograms','seasonMissions','swissTournaments','matchFollowups']){
  uniqueBy(list(d,key),x=>key==='seasonMissions'?x?.seasonId:key==='matchFollowups'?x?.matchId:x?.id,key);
 }
 return d;
}
const stats=()=>({added:0,duplicates:0,skipped:0});
function optionsFor(r){return {...r.config,players:r.players.map(p=>({name:p.name,bot:p.bot})),keepHistory:false};}

// Completed regular X01 records, with a reproducible engine replay.
// Old records did not retain the seed or bot RNG trace; only nonrandom human
// matches can have their complete game logic verified without that evidence.
export function verifyArchivedMatch(item){
 if(!item||!id(item.id)||!Number.isFinite(Date.parse(item.date))||!Array.isArray(item.playerIds)||item.playerIds.some(p=>!id(p))||new Set(item.playerIds).size!==item.playerIds.length)throw Error('Ungültige Match-Metadaten');
 const r=item.record;
 if(!r||r.version!==2||r.finished!==true||!Array.isArray(r.players)||r.players.length!==item.playerIds.length||!Array.isArray(r.log)||!Array.isArray(r.visits)||r.log.length>20000||!r.log.length)throw Error('Kein prüfbares abgeschlossenes X01-Protokoll');
 let m,options;
 if(item.replayProof!=null){
  const p=item.replayProof;
  if(!S.supportsReplayVersion(p.engineVersion))return {supported:false,reason:'Engine-Version nicht verfügbar'};
  if(!p.options||p.options.keepHistory!==false||!Number.isInteger(p.options.seed)||p.options.seed<0||p.options.seed>4294967295||'rngState' in p.options)throw Error('Ungültiger Replay-Start');
  options=p.options;m=S.replay({kind:'match',id:item.id,playerIds:item.playerIds,engineVersion:p.engineVersion,options,actions:p.actions});
 }else{
  if(r.players.some(p=>p.bot!==null)||r.config?.starter?.policy==='random')return {supported:false,reason:'Alter Match-Seed fehlt'};
  options=optionsFor(r);
  if(!r.rng)throw Error('Match-Zufallszustand fehlt');
  m=E.importMatch({...r,version:E.FORMAT_VERSION,initRng:r.rng,history:null,log:r.log.map(d=>({...d,rngBefore:null}))});
 }
 if(!m.finished||!eq(E.toRecord(m),r))throw Error('Match-Protokoll stimmt nicht mit Replay überein');
 const adapted=M.adaptEngineMatch(r,{matchId:item.id,playerIds:item.playerIds,date:item.date});
 return {supported:true,match:m,options,adapted};
}

export function verifyCupArchive(c,records,cache=new Map()){
 C.cupState(c);
 let replay=C.createCup(c);
 for(const link of c.links){
  const item=records.get(link.recordId);
  if(!item)throw Error('Turnierpartie fehlt: '+link.recordId);
  let check=cache.get(item.id);
  if(!check){check=verifyArchivedMatch(item);cache.set(item.id,check);}
  if(!check.supported)throw Error('Turnierpartie nicht reproduzierbar');
  const expected=C.cupFixture(replay,link.matchId);
  if(!eq(item.playerIds,expected.playerIds)||!eq(item.record.config,{mode:expected.options.mode,start:expected.options.start,end:expected.options.end,legs:expected.options.legs,sets:expected.options.sets,starter:expected.options.starter,...(expected.options.botVersion?{botVersion:expected.options.botVersion}:{})})||!eq(item.record.players.map(p=>({name:p.name,bot:p.bot,...(p.bot!=null&&expected.options.botVersion?{type:p.type}:{})})),expected.options.players))throw Error('Turnierpartie passt nicht zum Spielplan');
  // Use normalized fixture options in the cup adapter; the record was independently replayed.
  replay=C.recordCupMatch(replay,link.matchId,{id:item.id,playerIds:item.playerIds,options:expected.options},check.match);
 }
 if(!eq(replay,c))throw Error('Turnierstand stimmt nicht mit den gespeicherten Partien überein');
 return replay;
}
// Ergebnisse werden in Runden-Reihenfolge erneut über die Engine-Regeln angewendet.
// Vergleich der für Spielplan und Verlauf relevanten Felder. Zusätzliche App-Felder (z. B. plannedStartDay) sind Anzeige- bzw. Kalenderdaten und werden nicht geprüft.
function sameSchedule(rebuilt,c,withResults=false){
 const strip=x=>x.fixtures.map(({result,...f})=>f);
 if(!eq(withResults?rebuilt.fixtures:strip(rebuilt),withResults?c.fixtures:strip(c)))return false;
 return Object.keys(rebuilt).filter(k=>k!=='fixtures').every(k=>eq(rebuilt[k],c[k]));
}
// 0.27.0 AP01: Pokale werden aus ihrer Saison neu ausgelost und Runde für Runde über die Karrierenregeln nachgespielt.
export function verifyCompetition(c,seasons=new Map()){
 if(c.type==='cup'&&c.schemaVersion===1){
  const cut=c.id.lastIndexOf(':');
  const season=seasons.get(c.id.slice(0,cut));
  if(!season)throw Error('Pokal ohne zugehörige Saison: '+c.id);
  let rebuilt;
  try{rebuilt=CM.createCup({season,cupId:c.id.slice(cut+1),legsToWin:c.legsToWin});}catch(e){throw Error('Pokal-Parameter ungültig: '+c.id);}
  for(const f of c.fixtures.filter(x=>x.result).sort((a,b)=>(a.round-b.round)||a.id.localeCompare(b.id)))
   rebuilt=CM.commitFixtureResult(rebuilt,f.id,f.result.record,f.result.endedAt);
  if(!sameSchedule(rebuilt,c,true))throw Error('Pokalstand stimmt nicht mit den Karrierenregeln überein: '+c.id);
  return c;
 }
 // 0.27.0 AP01: Der Spielplan einer Karrierenliga wird aus den gespeicherten Saison-Parametern neu erzeugt und muss exakt passen.
 if(c.type==='league'&&c.schemaVersion===1){
  let plan;
  try{
   const human=(c.players||[]).find(p=>p.id===c.playerId);
   plan=CM.createSeason({careerId:c.careerId,playerId:c.playerId,playerName:human?.name,division:c.division,seasonNo:c.seasonNo,seed:c.seed,doubleRound:c.doubleRound,legsToWin:c.legsToWin,ladderVersion:c.ladderVersion??1,mode:c.mode??501,setsToWin:c.setsToWin??1,botVersion:c.botVersion});
  }catch(e){throw Error('Liga-Parameter ungültig: '+c.id);}
  if(!Array.isArray(c.fixtures)||!sameSchedule(plan,c))throw Error('Spielplan stimmt nicht mit den Saison-Parametern überein: '+c.id);
 }
 const done=c.fixtures.map((f,i)=>({f,i})).filter(x=>x.f.result).sort((a,b)=>(a.f.round-b.f.round)||(a.i-b.i));
 let rebuilt={...c,fixtures:c.fixtures.map(({result,...f})=>({...f,result:null}))};
 for(const {f} of done)rebuilt=CM.commitFixtureResult(rebuilt,f.id,f.result.record,f.result.endedAt);
 if(!eq(rebuilt,c))throw Error('Wettbewerb stimmt nicht mit den Engine-Regeln überein: '+c.id);
 return c;
}
export function verifyModeOrTeam(r,key){
 if(!r||!id(r.id)||!Number.isFinite(Date.parse(r.date)))throw Error('Ungültiger Eintrag: '+key);
 const d={active:r};
 const rebuilt=key==='teamMatches'?T.finishTeam(d,r.date).teamMatches[0]:V.finishMode(d,r.date).modeMatches[0];
 if(!eq(rebuilt,r))throw Error('Spielergebnis stimmt nicht mit Replay überein: '+key);
 return rebuilt;
}
// 0.25.0 AP01: Schema-Prüfung vor jeder Übernahme. Fehler sind mit Grund benannt.
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const shortText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
function checkImportedEntry(key,r,profileId,owners){
 if(!plain(r))throw Error('Ungültiger Eintrag: '+key+' (kein Objekt)');
 if(key==='friends'){
  if(!shortText(r.name,80))throw Error('Profil ohne gültigen Namen: '+r.id);
  if(r.id===profileId)throw Error('Profil-ID kollidiert mit dem eigenen Profil: '+r.id);
 }else if(key==='trainingPrograms'){
  if(!id(r.playerId)||!owners.has(r.playerId))throw Error('Trainingsprogramm gehört zu keinem bekannten Profil: '+r.id);
  if(!plain(r.links))throw Error('Trainingsprogramm ohne gültige Verknüpfungen: '+r.id);
  if(r.weeks!==undefined&&(!Number.isInteger(r.weeks)||r.weeks<1||r.weeks>104))throw Error('Trainingsprogramm mit ungültiger Wochenzahl: '+r.id);
 }else if(key==='seasonMissions'){
  if(!id(r.seasonId))throw Error('Saison-Mission ohne gültige Saison-ID');
 }
}
// 0.26.0 AP01: echtes Programmschema und jede Verknüpfung über die Engine-Regel (linkProgramTraining) neu prüfen.
// Verwaiste Verknüpfungen, fremde Trainings und unbekannte Übungen werden abgelehnt, nie still übernommen.
const PROGRAM_WEEKS=[4,8,12],PROGRAM_MINUTES=[15,20,30,45,60];
function verifyProgram(p,sessions){
 if(!plain(p)||p.schemaVersion!==1||!id(p.id)||!id(p.playerId)||!Number.isFinite(Date.parse(p.createdAt)))throw Error('Trainingsprogramm mit ungültigem Schema: '+(p&&p.id));
 if(!PROGRAM_WEEKS.includes(p.weeks)||!PROGRAM_MINUTES.includes(p.minutes))throw Error('Trainingsprogramm mit ungültigem Plan: '+p.id);
 if(!Array.isArray(p.sessions)||p.sessions.some(s=>!plain(s)||!Array.isArray(s.blocks)))throw Error('Trainingsprogramm ohne gültige Einheiten: '+p.id);
 if(!plain(p.links))throw Error('Trainingsprogramm ohne gültige Verknüpfungen: '+p.id);
 const blockIds=new Set(p.sessions.flatMap(s=>s.blocks.map(b=>b.id)));
 for(const [blockId,sessionId] of Object.entries(p.links)){
  if(!blockIds.has(blockId))throw Error('Trainingsprogramm verweist auf eine unbekannte Übung: '+p.id);
  if(!sessions.some(s=>s.id===sessionId))throw Error('Verwaiste Trainings-Verknüpfung im Programm '+p.id+': '+sessionId);
 }
 let rebuilt={...p,links:{}};
 for(const [blockId,sessionId] of Object.entries(p.links)){
  const s=sessions.find(x=>x.id===sessionId);
  try{rebuilt=TP.linkProgramTraining(rebuilt,blockId,s);}catch(e){throw Error('Verknüpfung nicht gültig ('+e.message+') im Programm '+p.id);}
 }
 if(!eq(rebuilt.links,p.links))throw Error('Verknüpfungen stimmen nicht mit den Engine-Regeln überein: '+p.id);
 return p;
}
const core=x=>({id:x.id,playerIds:x.playerIds,date:x.date,record:x.record});
export function previewVerifiedBackup(current,backup){
 const source=backup?.next;
 assertProfileRegistry(current);assertProfileRegistry(source);
 assertUniqueBackupKeys(current);assertUniqueBackupKeys(source);
 const base=M.previewSelectiveBackup(current,backup);
 const currentMatches=indexed(list(current,'matches'),'Matches'),incoming=indexed(list(source,'matches'),'Sicherung Matches');
 const cups=indexed(list(current,'doubleCups'),'Turniere'),sourceCups=indexed(list(source,'doubleCups'),'Sicherung Turniere');
 const report={matches:stats(),doubleCups:stats()},cache=new Map(),records=new Map(currentMatches);
 // Existing immutable records are never overwritten. Matching old/new variants
 // may differ only by a separately verified replay proof.
 for(const item of incoming.values()){
  const old=records.get(item.id);if(old&&!eq(core(old),core(item)))throw Error('ID-Konflikt: Match '+item.id);
  const check=verifyArchivedMatch(item);
  if(old){if(item.replayProof&&old.replayProof&&!eq(item.replayProof,old.replayProof))throw Error('ID-Konflikt: Replay '+item.id);report.matches.duplicates++;continue;}
  if(!check.supported){report.matches.skipped++;continue;}
  records.set(item.id,item);cache.set(item.id,check);report.matches.added++;
 }
 const claimed=new Map();
 for(const c of cups.values())for(const l of c.links??[]){if(claimed.has(l.recordId))throw Error('Match mehrfach mit Turnieren verknüpft');claimed.set(l.recordId,c.id);}
 for(const c of sourceCups.values()){
  const old=cups.get(c.id);
  if(old&&!eq(old,c))throw Error('ID-Konflikt: Turnier '+c.id);
  verifyCupArchive(c,records,cache);
  for(const l of c.links){const owner=claimed.get(l.recordId);if(owner&&owner!==c.id)throw Error('Match mehrfach mit Turnieren verknüpft');claimed.set(l.recordId,c.id);}
  if(old)report.doubleCups.duplicates++;else{cups.set(c.id,c);report.doubleCups.added++;}
 }
 if(records.size>10000||cups.size>50)throw Error('Lokales Speicherlimit überschritten');
 const {matches:_,doubleCups:__,captureJournals:___,equipmentTrials:____,matchFollowups:_____,teamMatches:tm,modeMatches:mm,competitions:cm,friends:fr,trainingPrograms:tp,seasonMissions:sm,...skipped}=base.skipped;
 let next={...base.db,matches:[...records.values()],...(cups.size||'doubleCups' in current?{doubleCups:[...cups.values()]}:{})};
// 0.19.0 P0: Schweizer Turniere zusammenführen. Gleiche ID mit gleichem Inhalt = Duplikat; gleiche ID mit anderem Inhalt = Konflikt.
 // Jeder Eintrag wird über die Engine (replaySwiss) geprüft, damit Ergebnisse und Tabelle konsistent bleiben.
 {
  const swissCur=list(current,'swissTournaments'),swissSrc=list(source,'swissTournaments');
  report.swissTournaments={added:0,duplicates:0,skipped:0};
  if(swissCur.length||swissSrc.length){
   const outSw=indexed(swissCur,'Schweizer Turniere');
   for(const r of swissSrc){
    if(!r||typeof r.id!=='string'||typeof r.name!=='string'||!r.t)throw Error('Ungültiges Schweizer Turnier');
    const canon=SW.importSwiss(r.t);
    if(!eq(canon,r.t))throw Error('Schweizer Turnier nicht kanonisch: '+r.id);
    const clean={...r,t:canon};
    const old=outSw.get(clean.id);
    if(old){if(!eq(old,clean))throw Error('ID-Konflikt: Schweizer Turnier '+clean.id);report.swissTournaments.duplicates++;}
    else{outSw.set(clean.id,clean);report.swissTournaments.added++;}
   }
   if(outSw.size>50)throw Error('Zu viele Schweizer Turniere');
   next={...next,swissTournaments:[...outSw.values()]};
  }
 }
 // R4: verify final replay, not merely metadata. Reject noncanonical summaries.
 for(const key of ['teamMatches','modeMatches']){
  const cur=list(current,key),src=list(source,key);
  report[key]=stats();
  if(!cur.length&&!src.length)continue;
  const out=indexed(cur,key);
  for(const r of indexed(src,key).values()){
   if(!r||!id(r.id)||!Number.isFinite(Date.parse(r.date)))throw Error('Ungültiger Eintrag: '+key);
   const old=out.get(r.id);
   if(old){if(!eq(old,r))throw Error('ID-Konflikt: '+key+' '+r.id);report[key].duplicates++;}
   else{verifyModeOrTeam(r,key);out.set(r.id,r);report[key].added++;}
  }
  if(out.size>2000)throw Error('Zu viele Einträge: '+key);
  next={...next,[key]:[...out.values()]};
 }
 // 0.23.0 AP01: Karriere-Ligen und -Gruppen. Jeder Wettbewerb wird aus den Ergebnissen neu aufgebaut;
 // nur wenn das Ergebnis mit den Engine-Regeln übereinstimmt, wird er übernommen.
 {
  const cur=list(current,'competitions'),src=list(source,'competitions');
  report.competitions=stats();
  if(cur.length||src.length){
   const out=indexed(cur,'competitions');
   const seasons=new Map([...cur,...src].filter(x=>x?.type==='league'&&x.schemaVersion===1&&typeof x.id==='string').map(x=>[x.id,x]));
   for(const c of indexed(src,'competitions').values()){
    if(!c||!id(c.id)||!Array.isArray(c.fixtures))throw Error('Ungültiger Wettbewerb');
    const old=out.get(c.id);
    if(old&&!eq(old,c))throw Error('ID-Konflikt: Wettbewerb '+c.id);
    const checked=verifyCompetition(c,seasons);
    if(old){report.competitions.duplicates++;}
    else{out.set(c.id,checked);report.competitions.added++;}
   }
   if(out.size>200)throw Error('Zu viele Wettbewerbe');
   next={...next,competitions:[...out.values()]};
  }
 }
 // 0.24.0 AP01: Freunde/Spielerprofile, Trainingsprogramme und Saison-Missionen sind eigenständige Datensätze mit ID.
 // Gleiche ID + gleicher Inhalt = Duplikat; gleiche ID + anderer Inhalt = Konflikt. Ungültige Einträge werden mit Grund abgelehnt.
 for(const key of ['friends','trainingPrograms','seasonMissions']){
  const cur=list(current,key),src=list(source,key);
  report[key]=stats();
  if(!cur.length&&!src.length)continue;
  // Saison-Missionen sind je Saison eindeutig (seasonId); alle anderen Listen über id.
  const keyOf=key==='seasonMissions'?m=>m?.seasonId:m=>m?.id;
  const out=uniqueBy(cur,keyOf,key);
  for(const r of src){
   const k=keyOf(r);
   if(!r||!id(k))throw Error('Ungültiger Eintrag ohne ID: '+key);
   checkImportedEntry(key,r,current.profile.id,new Set([current.profile.id,...(next.friends??[]).map(f=>f.id)]));
   if(key==='trainingPrograms')verifyProgram(r,next.trainingSessionsV1??[]);
   // 0.27.1 AP01: Eine Saison-Mission braucht eine vorhandene Liga-Saison.
   if(key==='seasonMissions'&&!(next.competitions??[]).some(c=>c?.type==='league'&&c.id===r.seasonId))throw Error('Saison-Mission ohne Saison: '+r.seasonId);
   const old=out.get(k);
   if(old){if(!eq(old,r))throw Error('ID-Konflikt: '+key+' '+k);report[key].duplicates++;}
   else{out.set(k,r);report[key].added++;}
  }
  if(out.size>2000)throw Error('Zu viele Einträge: '+key);
  next={...next,[key]:[...out.values()]};
 }
 report.captureJournals=stats();
 const seen=new Set(),journals=list(source,'captureJournals');
 if(journals.length>100)throw Error('Zu viele Kamera-Journale');
 for(const j of journals){
  if(!j||typeof j.playerId!=='string')throw Error('Kamera-Journal ohne Spieler-ID');
  if(j.playerId!==current.profile.id){report.captureJournals.skipped++;continue;}
  const key=JSON.stringify([j.source,j.boardId,j.sessionId]);
  if(seen.has(key))throw Error('Doppeltes Kamera-Journal');seen.add(key);
  // Incoming journals must be complete canonical histories from a verified checkpoint stream.
  const clean=M.mergeCaptureJournal(null,j,{playerId:j.playerId});
  if(!eq(clean.journal,j))throw Error('Kamera-Journal nicht kanonisch');
  const r=M.previewBridgeImport(next,j,{playerId:j.playerId});
  next=r.db;report.captureJournals[r.added?'added':'duplicates']++;
 }
 report.equipmentTrials=stats();
 const trialRows=indexed(list(source,'equipmentTrials'),'Materialvergleiche');
 let trials=list(next,'equipmentTrials');
 for(const trial of trialRows.values()){
  if(trial.playerId!==current.profile.id){report.equipmentTrials.skipped++;continue;}
  const r=M.restoreEquipmentTrial(trials,trial,next.equipmentSetups??[],next.labHistory??[]);trials=r.trials;report.equipmentTrials[r.added?'added':'duplicates']++;
 }
 if(trials.length||'equipmentTrials' in next)next={...next,equipmentTrials:trials};
 report.matchFollowups=stats();
 const plans=list(next,'matchFollowups'),incomingPlans=list(source,'matchFollowups'),matches=S.getAdaptedMatches(next);
 if(plans.length>100||incomingPlans.length>100)throw Error('Zu viele Nachtrainingspläne');
 const followupOpts={asOf:S.now(),playerId:current.profile.id,claimed:(next.trainingPrograms??[]).flatMap(p=>Object.values(p.links))};
 M.followupPortfolio(plans,matches,next.trainingSessionsV1,followupOpts);
 const byMatch=new Map(plans.map(p=>[p.matchId,p])),planIds=new Set();
 for(const p of incomingPlans){
  if(!p||!id(p.matchId)||!id(p.playerId)||planIds.has(p.matchId))throw Error('Ungültiger Nachtrainingsplan');
  planIds.add(p.matchId);
  if(p.playerId!==current.profile.id||!matches.some(m=>m.match.matchId===p.matchId)){report.matchFollowups.skipped++;continue;}
  M.followupProgress(p,matches,next.trainingSessionsV1,followupOpts);
  const old=byMatch.get(p.matchId);
  if(old){
   if(!eq({...old,links:[]},{...p,links:[]})||!old.links.slice(0,Math.min(old.links.length,p.links.length)).every((x,i)=>x===p.links[i]))throw Error('ID-Konflikt: Nachtraining');
   if(old.links.length>=p.links.length){report.matchFollowups.duplicates++;continue;}
  }
  byMatch.set(p.matchId,p);report.matchFollowups.added++;
 }
 const matchFollowups=[...byMatch.values()];
 M.followupPortfolio(matchFollowups,matches,next.trainingSessionsV1,followupOpts);
 if(matchFollowups.length||'matchFollowups' in current)next={...next,matchFollowups};
 return {...base,db:next,summary:{...base.summary,...report},skipped:{...skipped,groupCups:list(source,'groupCups').length}};
}

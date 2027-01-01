import * as M from '../modules/src/index.mjs';
import * as S from './store.mjs';
import * as T from './team-match.mjs';
import * as V from './modes.mjs';
export class ActiveConflict extends Error {
 constructor(){super('Eine Einheit ist bereits geöffnet.');this.name='ActiveConflict';}
}
export function requireIdle(db){if(db.active)throw new ActiveConflict();}
export function activeSummary(a){
 if(!a)throw Error('Keine laufende Einheit');
 if(a.kind==='training'){const r=M.evaluate(a.session);if(a.einwerfen)return {title:'Einwerfen',detail:'Danach '+M.uebungsName(a.einwerfen.danach.mode,a.einwerfen.danach.options),finished:false};return {title:M.uebungsName(a.session.mode,a.session.config),detail:r.darts+' Darts · '+r.score+' Score',finished:r.done};}
 if(a.kind==='match'){const m=S.replay(a);return {title:'X01 · '+m.config.mode,detail:'Set '+m.setNo+' · Leg '+m.legNo+' · '+m.players.map(p=>p.name+': '+p.remaining).join(' / '),finished:m.finished};}
 if(a.kind==='team'){const m=T.teamView(a).match;return {title:'Doppel · '+m.config.mode,detail:'Leg '+m.legNo+' · '+m.players.map(p=>p.name+': '+p.remaining).join(' / '),finished:m.finished};}
 if(a.kind==='mode'){const m=V.replayMode(a);return {title:V.GAMES[a.game][0],detail:m.players.map(p=>p.name).join(' / ')+' · '+m.log.length+' Darts',finished:m.finished};}
 throw Error('Unbekannte Einheit');
}
export function finishActive(db,endedAt){
 const a=db.active;if(!a)throw Error('Keine laufende Einheit');
 if(a.kind==='match')return S.finishMatch(db,endedAt);
 if(a.kind==='mode')return V.finishMode(db,endedAt);
 if(a.kind==='team')return T.finishTeam(db,endedAt);
 if(a.kind!=='training')throw Error('Unbekannte Einheit');
 if(a.einwerfen)throw Error('Einwerfen wird nicht gespeichert.');
 let next=M.appendTraining(db,a.session,endedAt);
 if(a.programLink&&a.followupLink)throw Error('Training mehrfach zugeordnet');
 if(a.programLink){
  const {programId,blockId}=a.programLink,p=(db.trainingPrograms??[]).find(p=>p.id===programId);
  if(!p)throw Error('Programm fehlt');
  const session=next.trainingSessionsV1.find(s=>s.id===a.session.id),updated=M.linkProgramTraining(p,blockId,session);
  next={...next,trainingPrograms:next.trainingPrograms.map(p=>p.id===programId?updated:p)};
 }
 if(a.followupLink){
  const plans=db.matchFollowups??[],{matchId,phase}=a.followupLink,plan=plans.find(p=>p.matchId===matchId);
  if(!plan)throw Error('Nachtrainingsplan fehlt');
  const matches=S.getAdaptedMatches(db),options={asOf:endedAt,playerId:db.profile.id},claimed=(db.trainingPrograms??[]).flatMap(p=>Object.values(p.links));
  M.followupPortfolio(plans,matches,db.trainingSessionsV1,{...options,claimed});
  if(M.FOLLOWUP_STEPS[plan.links.length]!==phase)throw Error('Nachtrainingsphase wurde geändert');
  const updated=M.linkFollowup(plan,matches,next.trainingSessionsV1,{...options,sessionId:a.session.id});
  const matchFollowups=plans.map(p=>p.matchId===matchId?updated:p);
  M.followupPortfolio(matchFollowups,matches,next.trainingSessionsV1,{...options,claimed});
  next={...next,matchFollowups};
 }
 return {...next,active:null};
}
// Pure staging: caller must persist only when requested new action succeeds.
export function stageReplacement(db,expected,choice,endedAt){
 if(!expected||db.active!==expected)throw Error('Die laufende Einheit hat sich geändert. Bitte erneut auswählen.');
 if(choice==='save')return finishActive(db,endedAt);
 if(choice==='discard')return {...db,active:null};
 throw Error('Unbekannte Entscheidung');
}

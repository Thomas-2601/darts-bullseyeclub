import * as E from '../engine/src/engine/index.js';
import * as T from '../engine/src/engine/teams-x01.js';
import {field} from '../modules/src/darts.mjs';
export const TEAM_VERSION='0.8.0-team-x01';
export function newTeam({id,teams,playerIds,options}){
 const a={kind:'team',id,teams,playerIds,options,engineVersion:TEAM_VERSION,actions:[]};replayTeam(a);return a;
}
export function replayTeam(a,schritt=null){
 if(a?.kind!=='team'||a.engineVersion!==TEAM_VERSION||!Array.isArray(a.actions)||a.actions.length>20000||!Array.isArray(a.teams)||a.teams.length!==2||a.teams.some(t=>t.bot!=null||!Array.isArray(t.players)||t.players.length!==2)||!Array.isArray(a.playerIds)||a.playerIds.length!==4||new Set(a.playerIds).size!==4||!Number.isInteger(a.options?.seed)||a.options.seed<0||a.options.seed>4294967295)throw Error('Ungültiges lokales Doppelspiel');
 const tm=T.createTeamMatch({...a.options,teams:a.teams});
 a.actions.forEach((x,i)=>{apply(tm,x);schritt?.(x,i,tm.match);});
 return tm;
}
function apply(tm,x){
 if(tm.match.finished)throw Error('Teamspiel beendet');
 if(x.type==='dart'){const d=field(x.hit);T.throwTeamDart(tm,{num:d.segment,mult:d.multiplier});}
 else if(x.type==='end'){if(!tm.match.visitDarts)throw Error('Keine laufende Aufnahme');T.endTeamVisit(tm);}
 else throw Error('Ungültige Teamaktion');
}
/** Alle Darts je Mitspieler als Felder, in der Reihenfolge von playerIds. Erst das Team, dann die Person, die laut Reihenfolge dran war. */
export function teamFelder(a){
 const tm=T.createTeamMatch({...a.options,teams:a.teams}),namen=a.teams.flatMap(t=>t.players),l=namen.map(()=>[]);
 for(const x of a.actions){if(x.type==='dart')l[namen.indexOf(T.currentThrower(tm))].push(field(x.hit).field);apply(tm,x);}
 return l;
}
export function teamLaeufer(a){const tm=T.createTeamMatch({...a.options,teams:a.teams});return {stand:()=>tm.match,tu:x=>apply(tm,x)};}
export function teamAction(a,x){const tm=replayTeam(a);apply(tm,x);return {...a,actions:[...a.actions,x]};}
export function undoTeam(a){const n={...a,actions:a.actions.slice(0,-1)};replayTeam(n);return n;}
export function teamView(a){
 const tm=replayTeam(a),m=tm.match;return {match:m,thrower:m.finished?null:T.currentThrower(tm),rows:T.playerStats(tm),active:E.currentIndex(m)};
}
export function finishTeam(db,date){
 const a=db.active,t=teamView(a),m=t.match;if(!m.finished)throw Error('Teamspiel noch offen');
 const records=db.teamMatches??[];if(records.some(r=>r.id===a.id))throw Error('Teamspiel schon gespeichert');
 return {...db,active:null,teamMatches:[...records,{...a,date,winner:m.winner,individual:t.rows}]};
}

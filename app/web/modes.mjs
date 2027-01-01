import * as E from '../engine/src/engine/index.js';
import * as Old from '../engine-compat/src/engine/index.js';
import * as Shoot from '../engine/src/engine/modes/shootout170.js';
import {field} from '../modules/src/darts.mjs';
// V2: neue Partien nutzen das räumliche Wurfmodell und eine eigene Zielwahl je Spiel. Ältere behalten ihre Kennung.
export const MODE_VERSION='2.0.0-bots4-raum-1';
export const VARIANT_BOTS_VERSION='0.3.0-variant-bots';
export const SHOOTOUT_VERSION='0.8.0-shootout';
export const LEGACY_MODE_VERSION='0.3.0-interim';
export const GAMES=Object.freeze({
 'atc-standard':['Around the Clock','atc','standard'],
 'atc-double':['Around the Clock · Double','atc','double'],
 'atc-triple':['Around the Clock · Triple','atc','triple'],
 'cricket-standard':['Cricket','cricket','standard'],
 'cricket-cutthroat':['Cricket · Cut-Throat','cricket','cutthroat'],
 'cricket-noscore':['Cricket · No Score','cricket','noscore'],
 'cricket-tactics':['Cricket · Tactics','cricket','tactics'],
 killer:['Killer','killer'],
 countup:['Count Up','rounds','countup'],
 highscore:['High Score','rounds','highscore'],
 halveit:['Halve It','rounds','halveit'],
 shanghai:['Shanghai','rounds','shanghai'],
 shootout170:['170 Shootout','shootout'],
 gotcha:['Gotcha','party','gotcha'],
 golf9:['Golf · 9 Löcher','party','golf9'],
 golf18:['Golf · 18 Löcher','party','golf18'],
 baseball:['Baseball','party','baseball'],
 bermuda:['Bermuda','party','bermuda']
});
const apiFor=a=>{const e=a.engineVersion===LEGACY_MODE_VERSION?Old:E;return {atc:[e.createAtc,e.throwAtc,e.playBotAtcVisit],cricket:[e.createCricket,e.throwCricket,e.playBotCricketVisit],killer:[e.createKiller,e.throwKiller,e.playBotKillerVisit],rounds:[e.createRounds,e.throwRounds,e.playBotRoundsVisit],party:[E.createParty,E.throwParty,E.playBotPartyVisit]};};
function create(a){
 const g=GAMES[a.game];if(!Object.hasOwn(GAMES,a.game)||!(a.game==='shootout170'?[MODE_VERSION,SHOOTOUT_VERSION]:GAMES[a.game][1]==='party'?[MODE_VERSION]:[MODE_VERSION,VARIANT_BOTS_VERSION,LEGACY_MODE_VERSION]).includes(a.engineVersion)||a.kind!=='mode')throw Error('Unbekannter Modus oder Engine-Version');
 if(!Array.isArray(a.players)||!Array.isArray(a.playerIds)||a.players.length!==a.playerIds.length||new Set(a.playerIds).size!==a.playerIds.length)throw Error('Ungültige Spielerliste');
 const modell=a.engineVersion===MODE_VERSION&&a.players.some(p=>p?.bot!=null)?{botModell:4}:{};
 if(g[1]==='shootout')return Shoot.createShootout({players:a.players,slots:a.slots,seed:a.seed,...modell});
 return apiFor(a)[g[1]][0]({players:a.players,seed:a.seed,...modell,...(g[1]==='rounds'||g[1]==='party'?{game:g[2]}:g[2]?{variant:g[2]}:{})});
}
function apply(a,s,action){
 if(s.finished)throw Error('Spiel beendet');
 const [,family]=GAMES[a.game],bot=s.players[s.turn].bot!=null;
 let next;
 if(family==='shootout'){
  if(action.type==='bot'&&bot){let state=s;for(let i=0;i<3&&!state.finished;i++){state=Shoot.throwShootout(state,null);if(state.visitDarts===0)break;}return state;}
  if(action.type==='dart'&&!bot){const d=field(action.hit);return Shoot.throwShootout(s,{num:d.segment,mult:d.multiplier});}
  throw Error('Ungültige Aktion für diesen Spieler');
 }
 if(action.type==='bot'&&bot)next=apiFor(a)[family][2](s);
 else if(action.type==='dart'&&!bot){const d=field(action.hit);next=apiFor(a)[family][1](s,{num:d.segment,mult:d.multiplier});}
 else throw Error('Ungültige Aktion für diesen Spieler');
 // Replays supply Undo and retain deterministic action history, not engine snapshots.
 return {...next,history:[]};
}
export function replayMode(a,schritt=null){
 if(!Array.isArray(a.actions)||a.actions.length>20000)throw Error('Ungültiger Spielverlauf');
 let s=create(a);a.actions.forEach((x,i)=>{s=apply(a,s,x);schritt?.(x,i,s);});return s;
}
/** Alle Darts einer Person als Felder (T20, SB, MISS), in Wurfreihenfolge. */
export const modeFelder=(s,i)=>s.log.filter(d=>d.player===i).map(d=>d.num===0?'MISS':d.num===25?(d.mult===2?'DB':'SB'):'SDT'[d.mult-1]+d.num);
export function newMode({id,game,players,playerIds,seed,slots=9}){
 const a={kind:'mode',id,game,players,playerIds,seed,engineVersion:MODE_VERSION,...(game==='shootout170'?{slots}:{}),actions:[]};replayMode(a);return a;
}
/** Spielt Computerzüge ohne erneutes Abspielen von vorn. Gleiche Regeln wie replayMode, für lange Simulationen. */
export function modeLaeufer(a){let s=replayMode(a);return {stand:()=>s,tu:x=>s=apply(a,s,x),bot:()=>s=apply(a,s,{type:'bot'})};}
export function modeAction(a,x){const s=replayMode(a);apply(a,s,x);return {...a,actions:[...a.actions,x]};}
export function undoMode(a){
 const actions=a.actions.slice();while(actions.at(-1)?.type==='bot')actions.pop();actions.pop();const n={...a,actions};replayMode(n);return n;
}
export function finishMode(db,date){
 const a=db.active,s=replayMode(a);if(!s.finished)throw Error('Spiel noch offen');
 const records=db.modeMatches??[];if(records.some(r=>r.id===a.id))throw Error('Spiel schon gespeichert');
 return {...db,active:null,modeMatches:[...records,{...a,date,winner:a.game==='shootout170'?(s.winners.length===1?s.winners[0]:null):s.winner,...(a.game==='shootout170'?{winners:s.winners,standings:Shoot.standings(s).rows}:{}),players:s.players,darts:s.log.length}]};
}

import {assertProfileRegistry} from './player-profiles.mjs';
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import {recordCupMatch} from './double-cup.mjs';
import {rememberCompletedTarget} from './cpu-profile.mjs';
import {STYLES} from '../engine/src/engine/styles.js';
export const KEY='darts-tracker-next-v1';
export const ENGINE_VERSION='0.2.2'; // legacy v1 replay tag
export const BOT2_ENGINE_VERSION='0.10.0';
// A separate host tag prevents new continuous-strength matches from looking like v1 legacy saves.
export const STRENGTH_ENGINE_VERSION='0.14.0-strength-v2';
// 0.15.0: Stärke v3 mit CPU-Stil. Eigene Kennung, damit v2-Matches unverändert bleiben.
export const STRENGTH_ENGINE_VERSION_V3='0.15.0-cpu-pro';
// V2: räumliches Wurfmodell mit feiner Zielstärke zwischen den Stufen (Sparringscenter).
export const BOT4_ZIEL_ENGINE_VERSION='2.0.0-bots4-ziel-1';
// V2: räumliches Wurfmodell für alle neuen Partien mit Computer. Ältere Partien behalten ihre Kennung und ihre Engine.
export const BOT4_ENGINE_VERSION='2.0.0-bots4-raum-1';
export const supportsReplayVersion=v=>[ENGINE_VERSION,BOT2_ENGINE_VERSION,BOT4_ENGINE_VERSION,BOT4_ZIEL_ENGINE_VERSION,STRENGTH_ENGINE_VERSION,STRENGTH_ENGINE_VERSION_V3].includes(v);
function releasedTag(o){
 if(o?.botVersion!=null&&![1,2,4].includes(o.botVersion))throw Error('Diese Computer-Version ist noch nicht für die App freigegeben.');
 if(Array.isArray(o?.players)&&o.players.some(p=>p?.strength!=null))throw Error('Zielstärke je Spieler ist noch nicht freigegeben.');
 if(o?.strength!=null){
  const c=o.strength;
  // Freigegeben: kalibriertes 501-Sparring Straight-In / Double-Out, Mensch gegen CPU.
  if((o.botVersion??1)!==(c.version===4?4:1)||o.mode!==501||o.start!=='straight'||o.end!=='double'||!Array.isArray(o.players)||o.players.length!==2||o.players[0]?.bot!=null||!Number.isInteger(o.players[1]?.bot))throw Error('Zielstärke nur im kalibrierten 501-Sparring freigegeben.');
  if(c.version===4)return BOT4_ZIEL_ENGINE_VERSION;
  if(c.version===2)return STRENGTH_ENGINE_VERSION;
  if(c.version===3){if(!STYLES.includes(c.style))throw Error('Computerstil unbekannt.');return STRENGTH_ENGINE_VERSION_V3;}
  throw Error('Zielstärke-Version nicht freigegeben.');
 }
 return o?.botVersion===4?BOT4_ENGINE_VERSION:o?.botVersion===2?BOT2_ENGINE_VERSION:ENGINE_VERSION;
}
export const fresh=()=>({version:1,profile:{id:'local-player',name:'Spieler'},friends:[],trainingSessionsV1:[],academyAnswersV1:[],matches:[],competitions:[],active:null});
export const id=()=>crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16)).join('-');
export const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
export const now=()=>new Date().toISOString();
export function load(storage){
 const raw=storage.getItem(KEY);if(raw===null)return fresh();
 const d=JSON.parse(raw);
 if(d.version!==1||typeof d.profile?.id!=='string'||typeof d.profile?.name!=='string'||!['friends','trainingSessionsV1','academyAnswersV1','matches','competitions'].every(k=>Array.isArray(d[k])))throw Error('Ungültiger lokaler Speicher. Original bleibt erhalten.');
 return assertProfileRegistry(d);
}
/* 0.27.1 AP01: Doppelte Kennungen im gespeicherten Bestand. Nur melden, nie ändern. */
export function duplicateIds(d){
 let count=0;const examples=[];
 for(const k of ['friends','trainingSessionsV1','academyAnswersV1','matches','competitions']){
  const seen=new Set();
  for(const x of Array.isArray(d?.[k])?d[k]:[]){
   const id=x?.id;if(typeof id!=='string')continue;
   if(seen.has(id)){count++;if(examples.length<3)examples.push(k+': '+id);}
   seen.add(id);
  }
 }
 return {count,examples};
}
export function save(storage,d){storage.setItem(KEY,JSON.stringify(d));return d;}
/** Profile dürfen 80 Zeichen lange Namen haben, die Engine 40. Im Spiel wird gekürzt statt abgebrochen. */
export const spielName=n=>typeof n==='string'&&n.length>40?n.slice(0,39)+'…':n;
export function newMatch(options,playerIds,fixture=null){
 if(Array.isArray(options.players))options={...options,players:options.players.map(p=>({...p,name:spielName(p.name)}))};
 if(new Set(playerIds).size!==playerIds.length)throw Error('Spieler müssen unterschiedlich sein.');
 if(!Number.isInteger(options.seed)||options.seed<0||options.seed>4294967295)throw Error('Gültiger Match-Seed fehlt.');
 const a={kind:'match',engineVersion:releasedTag(options),id:id(),options:{...options,keepHistory:false},playerIds,fixture,actions:[]};
 replay(a);return a;
}
// schritt(aktion, index, stand): optional, nach jeder Aktion (Zuordnung Aktion zu Dart ohne zweite Regelkopie).
export function replay(a,schritt=null){
 const tag=releasedTag(a.options);
 if(!supportsReplayVersion(a.engineVersion)||a.engineVersion!==tag)throw Error('Spielstand benötigt die passende Engine-Version.');
 if(a.kind!=='match'||!Array.isArray(a.actions)||a.actions.length>20000)throw Error('Ungültiger Spielverlauf');
 const m=E.createMatch(a.options);
 a.actions.forEach((x,i)=>{applyAction(m,x);schritt?.(x,i,m);});
 return m;
}
function applyAction(m,x){
 if(m.finished)throw Error('Match ist beendet');
 if(x.type==='bulloff'){E.bullOff(m,x.winner);return;}
 const bot=E.currentPlayer(m).bot!=null;
 if(x.type==='bot'&&bot){E.playBotVisit(m);return;}
 if(bot)throw Error('Computer ist am Zug');
 if(x.type==='end'){E.endVisit(m);return;}
 if(x.type!=='dart')throw Error('Unbekannte Aktion');
 const d=M.field(x.hit),aim=x.aim==null?null:M.field(x.aim);
 E.throwDart(m,E.dart(d.segment,d.multiplier),aim?E.dart(aim.segment,aim.multiplier):null);
}
/** Schritt für Schritt spielen, ohne jedes Mal von vorn zu beginnen. Gleiche Regeln wie replay. */
export function matchLaeufer(a){const m=E.createMatch(a.options);return {stand:()=>m,tu:x=>applyAction(m,x)};}
export function matchAction(a,x){const m=replay(a);applyAction(m,x);return {...a,actions:[...a.actions,x]};}
export function undoAction(a){
 const actions=a.actions.slice();
 while(actions.at(-1)?.type==='bot')actions.pop();
 actions.pop();
 const next={...a,actions};replay(next);return next;
}
export function finishMatch(d,endedAt=now()){
 const a=d.active,m=replay(a);if(!m.finished)throw Error('Match noch offen');
 const record=E.toRecord(m);
 const stored={id:a.id,playerIds:a.playerIds,date:endedAt,record,replayProof:{engineVersion:a.engineVersion,options:a.options,actions:a.actions},...(a.positions?.length?{positions:a.positions}:{})};
 if(a.fixture?.doubleCupId){
  const c=(d.doubleCups??[]).find(c=>c.id===a.fixture.doubleCupId);if(!c)throw Error('Turnier fehlt');
  if(d.matches.some(r=>r.id===a.id))throw Error('Match bereits gespeichert');
  const next=recordCupMatch(c,a.fixture.matchId,a,m);
  M.adaptEngineMatch(record,{matchId:a.id,playerIds:a.playerIds,date:endedAt});
  return {...d,doubleCups:d.doubleCups.map(x=>x.id===c.id?next:x),matches:[...d.matches,stored],active:null};
 }
 if(a.fixture){
  const competitions=d.competitions.map(c=>c.id===a.fixture.competitionId?M.commitFixtureResult(c,a.fixture.fixtureId,record,endedAt):c);
  if(!competitions.some(c=>c.id===a.fixture.competitionId))throw Error('Wettbewerb fehlt');
  return {...d,competitions,active:null};
 }
 if(d.matches.some(r=>r.id===a.id))throw Error('Match bereits gespeichert');
 M.adaptEngineMatch(record,{matchId:a.id,playerIds:a.playerIds,date:endedAt});
 return rememberCompletedTarget({...d,matches:[...d.matches,stored],active:null},a);
}
// Gespeicherte Partien ändern sich nicht mehr: je Eintrag nur einmal aufbereiten. Eine geänderte Partie ist ein neuer Eintrag.
const aufbereitet=new WeakMap();
function aufbereiten(r){let x=aufbereitet.get(r);if(!x){x=M.adaptEngineMatch(r.record,{matchId:r.id,playerIds:r.playerIds,date:r.date});aufbereitet.set(r,x);}return x;}
export function getAdaptedMatches(d){
 const regular=d.matches.map(aufbereiten);
 return [...regular,...M.careerRecords(d.competitions)];
}
// Laufendes Match (noch nicht gespeichert) als vorläufiges Ergebnis für Statistik und Leistungscenter.
export function getLiveAdapted(d,date=new Date().toISOString()){
 const a=d.active;if(!a||a.kind!=='match')return [];
 try{const m=replay(a);return [{...M.adaptEngineMatch(E.toRecord(m),{matchId:a.id,playerIds:a.playerIds,date}),live:true}];}catch(e){return [];}
}
export function getLegs(d){return getAdaptedMatches(d).flatMap(r=>r.legs);}
export function legacyRead(storage){
 try{const raw=storage.getItem('darts-tracker-v1');if(!raw)return null;return parseLegacyArchive(raw);}
 catch(e){return {error:e.message};}
}
// Archive only: never write the original application's storage key or import active engine state.
export function parseLegacyArchive(raw){
 if(typeof raw!=='string'||raw.length>2_000_000)throw Error('Legacy-JSON maximal 2 Millionen Zeichen.');
 const original=JSON.parse(raw);
 if(!original||typeof original!=='object'||Array.isArray(original)||!Array.isArray(original.matches))throw Error('Keine gültige Alt-App-Datei (matches fehlt).');
 const adapted=M.adaptLegacyMatches(original),seen=new Set(),legs=[],issues=[...adapted.issues];
 for(const l of adapted.legs){
  if(seen.has(l.legId)){issues.push({id:l.legId,message:'Doppelte Leg-ID, zweite Kopie ausgeschlossen'});continue;}
  seen.add(l.legId);legs.push(l);
 }
 return {original,legs,issues};
}
export function archiveLegacy(d,raw){
 parseLegacyArchive(raw);
 if(d.legacyArchive&&d.legacyArchive!==raw)throw Error('Ein Archiv existiert bereits. Es wird nicht überschrieben.');
 return {...d,legacyArchive:raw};
}

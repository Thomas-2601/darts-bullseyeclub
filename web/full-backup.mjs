import * as S from './store.mjs';
import * as M from '../modules/src/index.mjs';
import * as B from './verified-backup.mjs';
import * as V from './modes.mjs';
import * as T from './team-match.mjs';
import * as I from './visit-input.mjs';
import * as W from './wurf-eingang.mjs';
import * as SW from '../engine/src/engine/swiss.js';
const schema='darts-tracker.full-local-snapshot.v1';
export const MAX_BYTES=64*1024*1024; // Version 1.18.11 und älter lesen höchstens 16 MB
export const MAX_WUERFE=60000; // Wurfarchiv wächst schneller als alle anderen Listen
const bytes=s=>new TextEncoder().encode(s);
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s))),n=>n.toString(16).padStart(2,'0')).join('');
const lists=['friends','trainingSessionsV1','academyAnswersV1','matches','competitions','modeMatches','teamMatches','doubleCups','swissTournaments','labHistory','cameraRecords','captureJournals','equipmentSetups','equipmentTrials','checkoutExams','developmentCycles','trainingPrograms','matchFollowups','seasonMissions','liveCameraConsumed','autodartsWuerfe'];
const validId=s=>typeof s==='string'&&s.length>0&&s.length<=200;
// Der Lesestand der Autodarts-Quelle entsteht ohne Zutun des Nutzers und zählt nicht als Nutzerdaten.
export const pristine=d=>{const {wurfEingang,...rest}=d;return !wurfEingang?.fall&&JSON.stringify(rest)===JSON.stringify(S.fresh());};
function tree(v,depth=0,limit={n:0}){
 if(++limit.n>12000000||depth>50)throw Error('Sicherung zu komplex.');
 if(v===null||typeof v!=='object')return;
 for(const [k,x] of Object.entries(v)){if(['__proto__','prototype','constructor'].includes(k))throw Error('Unerlaubter Schlüssel.');tree(x,depth+1,limit);}
}
export function validateSnapshot(d){
 tree(d);S.load({getItem:()=>JSON.stringify(d)});B.assertUniqueBackupKeys(d);
 for(const k of lists)if(d[k]!==undefined&&(!Array.isArray(d[k])||d[k].length>(k==='autodartsWuerfe'?MAX_WUERFE:20000)))throw Error('Ungültiger Bereich '+k);
 W.pruefeEingang(d.wurfEingang);M.pruefeAuftraege(d.trainingsauftraege);
 if(d.dartwechsel!==undefined&&(!d.dartwechsel||typeof d.dartwechsel!=='object'||Object.values(d.dartwechsel).some(l=>!Array.isArray(l)||l.length>200||l.some(w=>typeof w?.id!=='string'||!Number.isFinite(Date.parse(w.at))))))throw Error('Ungültige Angaben zu deinen Darts.');
 if(d.scoringziel!==undefined&&(!d.scoringziel||typeof d.scoringziel!=='object'||Object.values(d.scoringziel).some(z=>!M.SCORINGZIELE.includes(z))))throw Error('Ungültiges Scoringziel.');
 if(d.trainingsgewichte!==undefined){if(!d.trainingsgewichte||typeof d.trainingsgewichte!=='object'||Array.isArray(d.trainingsgewichte))throw Error('Ungültige Trainingsanteile.');for(const g of Object.values(d.trainingsgewichte)){M.pruefeGewichte(g?.start);M.pruefeGewichte(g?.aktuell);if(!Array.isArray(g.verlauf)||!g.verlauf.length||g.verlauf.length>60||g.verlauf.some(v=>!Number.isFinite(Date.parse(v?.at))||typeof v.grund!=='string'))throw Error('Ungültige Trainingsanteile.');}}
 // 0.27.1 AP04: einfache K.o.-Turniere brauchen ID und Baum.
 if(d.leagues!==undefined&&(!Array.isArray(d.leagues)||d.leagues.length>200||d.leagues.some(l=>typeof l?.id!=='string'||l.kind!=='league'||!Array.isArray(l.players)||!Array.isArray(l.results))))throw Error('Ungültige Ligen.');
if(d.knockoutCups!==undefined&&(!Array.isArray(d.knockoutCups)||d.knockoutCups.length>200||d.knockoutCups.some(c=>typeof c?.id!=='string'||!Array.isArray(c?.tree?.rounds))))throw Error('Ungültige K.o.-Turniere.');
 // 0.27.1 AP03: gespeicherte Fehlwurf-Übungen.
 if(d.drillResultsV1!==undefined&&(!Array.isArray(d.drillResultsV1)||d.drillResultsV1.length>20000||d.drillResultsV1.some(x=>typeof x?.id!=='string'||typeof x.correct!=='boolean')))throw Error('Ungültige Fehlwurf-Übungen.');
 const people=[d.profile,...d.friends];
 if(people.some(p=>!validId(p?.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>80)||new Set(people.map(p=>p.id)).size!==people.length)throw Error('Ungültige Spielerprofile.');
 if(d.liveCameraConsumed&&(d.liveCameraConsumed.some(x=>typeof x!=='string'||x.length>450)||new Set(d.liveCameraConsumed).size!==d.liveCameraConsumed.length))throw Error('Ungültige Live-Wurfidentitäten.');
 const issues=M.inspectTraining(d).issues;if(issues.length)throw Error('Trainingsdaten nicht lesbar: '+issues[0].message);
 const warnings=[];
 const seen=new Set();
 for(const x of d.matches){if(seen.has(x.id))throw Error('Doppelte Match-ID.');seen.add(x.id);const r=B.verifyArchivedMatch(x);if(!r.supported)warnings.push('Match '+x.id+': '+r.reason);}
 M.careerRecords(d.competitions);
 for(const c of d.competitions){if(c.type==='league'||c.type==='liga')B.verifyCompetition(c);else warnings.push('Wettbewerb '+c.id+': keine vollständige Replay-Prüfung.');}
 const records=new Map(d.matches.map(x=>[x.id,x]));
 for(const c of d.doubleCups??[])B.verifyCupArchive(c,records);
 for(const r of d.swissTournaments??[])SW.importSwiss(r.t);
 let history=[];for(const session of d.labHistory??[]){const result=M.labHistory(history,session);if(!result.added)throw Error('Doppelte Messrevision.');history=result.history;}
 for(const j of d.captureJournals??[])M.mergeCaptureJournal(null,j,{playerId:j.playerId});
 for(const answer of d.academyAnswersV1)M.recordAnswer(answer);
 for(const x of d.modeMatches??[])B.verifyModeOrTeam(x,'modeMatches');
 for(const x of d.teamMatches??[])B.verifyModeOrTeam(x,'teamMatches');
 if(d.active){
  const a=d.active;if(a.kind==='match'){S.replay(a);if(a.pendingVisit?.length)I.previewDraft(a);}
  else if(a.kind==='mode')V.replayMode(a);
  else if(a.kind==='team')T.replayTeam(a);
  else if(a.kind==='training')M.evaluate(a.session);
  else throw Error('Unbekannter aktiver Spielstand.');
 }
 return {profiles:people.length,matches:d.matches.length,training:d.trainingSessionsV1.length,measurements:d.labHistory?.length??0,active:d.active?.kind??null,warnings};
}
export async function makeSnapshot(d){
 const payload=JSON.stringify(d);if(bytes(payload).length>MAX_BYTES)throw Error('Sicherung zu groß.');
 // Exact serialized database string, including all present namespaces and unknown future fields.
 return {schema,createdAt:new Date().toISOString(),encoding:'json-string',sha256:await hash(payload),payload};
}
export async function inspectSnapshot(raw){
 if(typeof raw!=='string'||bytes(raw).length>MAX_BYTES*2)throw Error('Sicherung zu groß oder ungültig.');
 const envelope=JSON.parse(raw);
 if(envelope?.schema!==schema||envelope.encoding!=='json-string'||typeof envelope.payload!=='string'||bytes(envelope.payload).length>MAX_BYTES||!(/^[a-f0-9]{64}$/).test(envelope.sha256??''))throw Error('Keine vollständige R3-Sicherung.');
 if(await hash(envelope.payload)!==envelope.sha256)throw Error('Prüfsumme stimmt nicht überein. Datei ist beschädigt.');
 const data=JSON.parse(envelope.payload),summary=validateSnapshot(data);
 return {data,summary,sha256:envelope.sha256};
}
export function restoreSnapshot(current,verified){
 if(!pristine(current))throw Error('Vollständige Wiederherstellung nur in unbenutztem App-Speicher. Bestehende Daten bleiben unverändert.');
 return W.nachWiederherstellung(current,verified.data);
}

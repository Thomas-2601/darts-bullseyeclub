// Local offline validation, no access tokens, network or camera calls.
// Usage: node tools/bridge-replay.mjs journal.json [prior-canonical-journal.json]
// Prints JSON with canonical journal and raw importable v2 snapshots to stdout.
import {readFileSync} from 'node:fs';
import {mergeCaptureJournal} from '../modules/src/capture-bridge.mjs';
function read(path){const b=readFileSync(path);if(b.length>2*1024*1024)throw Error('Datei zu groß');return JSON.parse(b);}
try{
 const [path,prior]=process.argv.slice(2);
 if(!path)throw Error('Aufruf: node tools/bridge-replay.mjs journal.json [prior-journal.json]');
 const old=prior?read(prior):null,playerId=old?.playerId??'local-player';
 const r=mergeCaptureJournal(old,read(path),{playerId});
 const snapshots=r.snapshots.map(s=>({...s,coordinates:'board-mm-x-right-y-down',darts:s.darts.map(d=>({...d,id:d.eventId,capturedAt:d.date}))}));
 console.log(JSON.stringify({cursor:r.cursor,added:r.added,duplicates:r.duplicates,dirty:r.dirty,journal:r.journal,snapshots},null,2));
}catch(e){console.error('Journal abgelehnt: '+e.message);process.exitCode=1;}

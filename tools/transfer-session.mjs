// Final Camera Lab snapshot -> local App inbox; deterministic revision 1, no invented vendor data.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {normalizeLabSession} from '../app/modules/src/performance-lab.mjs';
import {mergeCaptureJournal} from '../app/modules/src/capture-bridge.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const PLAYER='local-camera-bridge',MAX=2*1024*1024;
export const DEFAULT_TARGET=path.join(root,'test-data','camera','inbox');
export function toJournal(input){
 if(input?.source!=='measurement'||input.revision!==1||input.coordinates!=='board-mm-x-right-y-down')throw Error('Nur abgeschlossene Camera-Lab-Messsitzung v2, Revision 1 (keine Demo oder Autodarts)');
 const s=normalizeLabSession(input,{playerId:PLAYER});
 const events=s.darts.map((d,i)=>({seq:i+1,eventId:'throw-'+(i+1),type:'throw',at:d.date,dart:{id:d.eventId,visitId:d.visitId,dartNo:d.dartNo,capturedAt:d.date,hit:d.hit,target:d.target,position:d.position,targetPosition:d.targetPosition}}));
 events.push({seq:events.length+1,eventId:'checkpoint-1',type:'checkpoint',at:s.endedAt});
 const raw={schema:'darts-tracker.capture-journal.v1',source:'measurement',boardId:s.boardId,calibrationId:s.calibrationId,sessionId:s.sessionId,equipmentId:s.equipmentId,coordinates:'board-mm-x-right-y-down',startedAt:s.startedAt,events};
 const result=mergeCaptureJournal(null,raw,{playerId:PLAYER});
 if(result.snapshots.length!==1||JSON.stringify(result.snapshots[0])!==JSON.stringify(s))throw Error('Journal stimmt nicht mit normalisierter Messsitzung überein');
 return raw;
}
export async function transfer(file,dir=DEFAULT_TARGET){
 const stat=await fs.lstat(file);if(!stat.isFile()||stat.size>MAX)throw Error('Nur reguläre JSON-Dateien bis 2 MiB');
 const buf=await fs.readFile(file);if(buf.length>MAX)throw Error('Datei zu groß');
 return transferData(JSON.parse(buf.toString('utf8').replace(/^\uFEFF/,'')),dir);
}
export async function transferData(input,dir=DEFAULT_TARGET){
 const j=toJournal(input),bytes=JSON.stringify(j,null,2)+'\n';if(Buffer.byteLength(bytes)>MAX)throw Error('Journal zu groß');
 await fs.mkdir(dir,{recursive:true});if(!(await fs.lstat(dir)).isDirectory())throw Error('Ziel kein regulärer Ordner');
 // Stable identity-derived name plus content hash; no replacement of different content.
 const hash=createHash('sha256').update(bytes).digest('hex'),name='lab-'+hash+'.json',target=path.join(dir,name);
 const tmp=path.join(dir,'.'+randomUUID()+'.tmp');
 try{
  await fs.writeFile(tmp,bytes,{flag:'wx'});
  // Hard link is atomic and refuses overwrite. Windows NTFS supports it; other FS may refuse.
  try{await fs.link(tmp,target);}
  catch(e){if(e.code!=='EEXIST')throw e;const st=await fs.lstat(target);if(!st.isFile()||st.size>MAX||await fs.readFile(target,'utf8')!==bytes)throw Error('Zielkonflikt, bestehende Datei bleibt erhalten');return {target,duplicate:true};}
  return {target,duplicate:false};
 }finally{await fs.rm(tmp,{force:true});}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==3)throw Error('Eine abgeschlossene Messsession-JSON per Drag & Drop auf TRANSFER-KAMERA-WINDOWS.bat ziehen.');const r=await transfer(process.argv[2]);console.log((r.duplicate?'Bereits vorhanden: ':'Bereit zum Prüfen: ')+r.target+'\nApp > Performance Lab > Lokale Kamera-Brücke > Aktualisieren > Vorschau > Übernehmen. Kein Match verändert.');}
 catch(e){console.error(e.message);process.exitCode=1;}
}

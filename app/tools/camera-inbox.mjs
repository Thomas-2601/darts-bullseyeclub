// Local, pull-only inbox for the Darts Tracker private interchange. Not a vendor client.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {importLabCsv} from '../modules/src/lab-csv.mjs';
import {csvToJournal} from '../modules/src/camera-intake.mjs';
import {mergeCaptureJournal} from '../modules/src/capture-bridge.mjs';
const MAX=2*1024*1024,MAX_FILES=100,PLAYER='local-camera-bridge';
const hash=x=>createHash('sha256').update(x).digest('hex');
const key=x=>hash(JSON.stringify([x.source,x.boardId,x.sessionId]));
const stable=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function regularRead(file){
 const stat=await fs.lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>MAX)throw Error('Keine reguläre Datei oder größer als 2 MiB');
 const buf=await fs.readFile(file);if(buf.length>MAX)throw Error('Datei größer als 2 MiB');return buf.toString('utf8');
}
async function dir(p){await fs.mkdir(p,{recursive:true});const s=await fs.lstat(p);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Ordner muss ein reguläres Verzeichnis sein');}
function canonicalJournal(j){const r=mergeCaptureJournal(null,j,{playerId:PLAYER});if(!stable(r.journal,j))throw Error('Vorhandenes Journal nicht kanonisch');return r;}
async function replace(file,j){
 const bytes=JSON.stringify(j,null,2);if(Buffer.byteLength(bytes)>MAX)throw Error('Journal größer als 2 MiB');
 const tmp=file+'.'+randomUUID()+'.tmp';
 try{await fs.writeFile(tmp,bytes,{flag:'wx'});await fs.rename(tmp,file);}finally{await fs.rm(tmp,{force:true});}
}
export async function createCameraInbox(root){
 if(!root)throw Error('Kameraordner fehlt');
 root=path.resolve(root);await dir(root);
 const input=path.join(root,'inbox'),output=path.join(root,'journals');await dir(input);await dir(output);
 let laufend=null,danach=null,status={enabled:true,scanning:false,lastScan:null,files:[],journals:[],error:null};
 // Läuft schon ein Einlesen, folgt genau ein weiteres. Sonst bekäme der Aufrufer den Stand von vor seiner Datei.
 const scan=()=>laufend?danach??=laufend.catch(()=>{}).then(()=>{danach=null;return scan();}):laufend=einlesen().finally(()=>{laufend=null;});
 async function einlesen(){
  status={...status,scanning:true};
  let lock;
  const files=[],journals=[];
  try{
   // Prevent concurrent scanner processes. No automatic stale-lock deletion.
   lock=await fs.open(path.join(root,'.scan.lock'),'wx');
   await dir(input);await dir(output);
   const names=(await fs.readdir(input)).filter(n=>/\.(csv|json)$/i.test(n)).sort();
   if(names.length>MAX_FILES)throw Error('Maximal 100 Eingabedateien; ältere Dateien auslagern');
   const jobs=[];
   for(const name of names){
    try{
     const raw=await regularRead(path.join(input,name)),csv=/\.csv$/i.test(name);
     const data=csv?importLabCsv(raw,{playerId:PLAYER}):JSON.parse(raw);
     if(!csv&&(!Array.isArray(data?.events)||!data.events.length||!['measurement','autodarts'].includes(data.source)))throw Error('Kein normalisiertes Journal');
     jobs.push({name,raw,csv,data,id:key(data),order:csv?data.revision:data.events[0].seq});
    }catch(e){files.push({name,state:'error',reason:e.message});}
   }
   // Canonical revision order within each session, independent of file names.
   jobs.sort((a,b)=>a.id.localeCompare(b.id)||a.order-b.order||Number(b.csv)-Number(a.csv)||a.name.localeCompare(b.name));
   for(const j of jobs){
    const file=path.join(output,j.id+'.json');
    try{
     let prior=null;try{prior=JSON.parse(await regularRead(file));}catch(e){if(e.code!=='ENOENT')throw e;}
     let result;
     if(j.csv){
      // Older intact CSV revisions remain harmless, conflicting revisions are errors.
      const prev=prior?canonicalJournal(prior):null,old=prev?.snapshots.find(s=>s.revision===j.data.revision);
      if(old){if(!stable(old,j.data))throw Error('Konflikt: frühere CSV-Revision');result={journal:prior,added:0};}
      else result=csvToJournal(j.raw,prior,{playerId:PLAYER});
     }else{
      if(prior)canonicalJournal(prior);
      result=mergeCaptureJournal(prior,j.data,{playerId:PLAYER});
     }
     if(result.added){
      if(!prior&&(await fs.readdir(output)).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).length>=MAX_FILES)throw Error('Maximal 100 Journale; Speicher pflegen');
      await replace(file,result.journal);
     }
     files.push({name:j.name,state:result.added?'added':'duplicate',id:j.id});
    }catch(e){files.push({name:j.name,state:'error',reason:e.message,id:j.id});}
   }
   const outNames=(await fs.readdir(output)).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort();
   if(outNames.length>MAX_FILES)throw Error('Maximal 100 Journale');
   for(const name of outNames){
    try{
     const raw=await regularRead(path.join(output,name)),j=JSON.parse(raw),r=canonicalJournal(j),id=name.slice(0,-5);
     if(id!==key(j))throw Error('Journalname passt nicht zur Identität');
     journals.push({id,version:hash(raw),source:j.source,boardId:j.boardId,sessionId:j.sessionId,calibrationId:j.calibrationId,equipmentId:j.equipmentId,cursor:r.cursor,revision:r.snapshots.length,darts:r.darts.length,lastAt:r.lastAt,dirty:r.dirty});
    }catch(e){files.push({name,state:'error',reason:e.message});}
   }
   status={enabled:true,scanning:false,lastScan:new Date().toISOString(),files,journals,error:null};
  }catch(e){status={...status,scanning:false,lastScan:new Date().toISOString(),error:e.code==='EEXIST'?'Scanner bereits aktiv oder Sperrdatei vorhanden':e.message};}
  finally{if(lock){await lock.close();await fs.rm(path.join(root,'.scan.lock'),{force:true});}}
  return status;
 }
 async function getJournal(id,version){
  if(!/^[a-f0-9]{64}$/.test(id)||!/^[a-f0-9]{64}$/.test(version)||!status.journals.some(j=>j.id===id))throw Error('Unbekanntes Journal');
  const raw=await regularRead(path.join(output,id+'.json'));
  if(hash(raw)!==version)throw Error('Journal wurde geändert; Liste aktualisieren');
  const j=JSON.parse(raw);canonicalJournal(j);if(key(j)!==id)throw Error('Journalidentität ungültig');return j;
 }
 return {scan,getJournal,status:()=>status,paths:{input,output}};
}

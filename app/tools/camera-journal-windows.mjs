// Local file transport for canonical Darts Tracker journals; not a native Autodarts client.
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {mergeCaptureJournal} from '../modules/src/capture-bridge.mjs';
const MAX=2*1024*1024;
async function readJson(file){const st=await fs.stat(file);if(st.size>MAX)throw Error('Datei größer als 2 MiB');return JSON.parse(await fs.readFile(file,'utf8'));}
export async function collect(input,output){
 if(path.resolve(input)===path.resolve(output))throw Error('Eingabe und Ausgabe müssen verschieden sein');
 const batch=await readJson(input);
 // Single-writer lock. Explicitly refuse concurrent writers instead of silently merging races.
 const lock=output+'.lock';const handle=await fs.open(lock,'wx');
 let tmp;
 try{
  let prior=null;try{prior=await readJson(output)}catch(e){if(e.code!=='ENOENT')throw e;}
  const result=mergeCaptureJournal(prior,batch,{playerId:'local-camera-bridge'});
  const data=JSON.stringify(result.journal,null,2);if(Buffer.byteLength(data)>MAX)throw Error('Journal größer als 2 MiB');
  tmp=output+'.'+randomUUID()+'.tmp';
  await fs.writeFile(tmp,data,{flag:'wx'});
  await fs.rename(tmp,output);
  return {cursor:result.cursor,added:result.added,duplicates:result.duplicates,darts:result.darts.length,revisions:result.snapshots.length};
 }finally{if(tmp)await fs.rm(tmp,{force:true});await handle.close();await fs.rm(lock,{force:true});}
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).protocol==='file:'?(await import('node:url')).fileURLToPath(import.meta.url):'')){
 const [input,output]=process.argv.slice(2);
 if(!input||!output){console.error('Aufruf: node tools/camera-journal-windows.mjs eingang.json journal.json');process.exitCode=1;}
 else try{console.log(JSON.stringify(await collect(input,output),null,2));}catch(e){console.error(e.message);process.exitCode=1;}
}

// Canonical CSV to journal, entirely local. No native Autodarts connection.
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {csvToJournal} from '../modules/src/camera-intake.mjs';
const MAX=2*1024*1024;
async function read(p){const s=await fs.stat(p);if(!s.isFile()||s.size>MAX)throw Error('Datei ungültig oder größer als 2 MiB');return fs.readFile(p,'utf8');}
export async function intake(input,output){
 if(path.resolve(input)===path.resolve(output))throw Error('Eingabe und Ausgabe müssen verschieden sein');
 const raw=await read(input),lock=output+'.lock',handle=await fs.open(lock,'wx');
 let tmp;
 try{
  let prior=null;try{prior=JSON.parse(await read(output));}catch(e){if(e.code!=='ENOENT')throw e;}
  const r=csvToJournal(raw,prior),data=JSON.stringify(r.journal,null,2);
  if(Buffer.byteLength(data)>MAX)throw Error('Journal größer als 2 MiB');
  if(r.added){tmp=output+'.'+randomUUID()+'.tmp';await fs.writeFile(tmp,data,{flag:'wx'});await fs.rename(tmp,output);}
  return {revision:r.revision,darts:r.darts,added:r.added,duplicates:r.duplicates};
 }finally{if(tmp)await fs.rm(tmp,{force:true});await handle.close();await fs.rm(lock,{force:true});}
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(fileURLToPath(import.meta.url))){
 const [input,output]=process.argv.slice(2);
 if(!input||!output){console.error('Aufruf: node tools/camera-intake-windows.mjs sitzung.csv journal.json');process.exitCode=1;}
 else try{console.log(JSON.stringify(await intake(input,output),null,2));}catch(e){console.error(e.message);process.exitCode=1;}
}

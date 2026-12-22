import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {intake} from '../tools/camera-intake-windows.mjs';
import {labCsvTemplate} from '../modules/src/index.mjs';
const ts='2026-12-20T12:00:00Z';
const csv=(r,h)=>labCsvTemplate()+['measurement','session',r,'board','cal','setup',ts,ts,'d1','v1',1,ts,h,'D20','','','',''].join(',')+'\r\n';
test('local CSV intake writes canonical journal, exact duplicates no write, correction appends',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'darts-intake-'));
 try{const input=path.join(dir,'source.csv'),output=path.join(dir,'journal.json');
 await fs.writeFile(input,csv(1,'S20'));assert.equal((await intake(input,output)).added,2);
 const before=await fs.readFile(output,'utf8');assert.equal((await intake(input,output)).added,0);assert.equal(await fs.readFile(output,'utf8'),before);
 await fs.writeFile(input,csv(2,'D20'));assert.equal((await intake(input,output)).revision,2);const after=JSON.parse(await fs.readFile(output,'utf8'));assert.deepEqual(after.events.map(e=>e.type),['throw','checkpoint','correct','checkpoint']);
 await fs.writeFile(input,csv(4,'S20'));await assert.rejects(intake(input,output));assert.deepEqual(JSON.parse(await fs.readFile(output,'utf8')),after);
 await fs.writeFile(output+'.lock','busy');await assert.rejects(intake(input,output),/EEXIST/);assert.deepEqual(JSON.parse(await fs.readFile(output,'utf8')),after);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});

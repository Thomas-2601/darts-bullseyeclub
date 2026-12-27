// Ein Aufruf während eines laufenden Einlesens sieht auch Dateien, die erst danach dazukamen.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createCameraInbox} from '../tools/camera-inbox.mjs';
test('Gleichzeitiges Einlesen liefert den Stand nach der eigenen Datei',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'bec-inbox-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));const inbox=await createCameraInbox(dir);
 for(let i=0;i<20;i++)await fs.writeFile(path.join(dir,'inbox','alt'+i+'.json'),'{}');
 const erster=inbox.scan();await new Promise(r=>setTimeout(r,3));await fs.writeFile(path.join(dir,'inbox','neu.json'),'{}');
 const zwei=await Promise.all([inbox.scan(),inbox.scan()]);await erster;
 for(const s of zwei)assert.ok(s.files.some(f=>f.name==='neu.json'));assert.equal(inbox.status().scanning,false);assert.equal(inbox.status().error,null);
});

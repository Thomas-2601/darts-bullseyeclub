import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';import path from 'node:path';import fs from 'node:fs/promises';
import {installUpdate,ALLOWED_URL} from '../tools/update-install.mjs';
const good='https://github.com/Thomas-2601/darts-bullseyeclub/releases/download/v1.9.0/BullseyeClub-Setup-1.9.0.exe';
const exe=()=>{const b=Buffer.alloc(2*1024*1024,1);b[0]=0x4d;b[1]=0x5a;return b;};
const fet=buf=>async()=>({ok:true,status:200,headers:{get:()=>String(buf.length)},arrayBuffer:async()=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length)});
test('Update: nur eigene Adressen',()=>{
  assert.ok(ALLOWED_URL.test(good));
  for(const u of ['http://github.com/Thomas-2601/darts-bullseyeclub/releases/download/v1.9.0/BullseyeClub-Setup-1.9.0.exe','https://evil.example/BullseyeClub-Setup-1.9.0.exe','https://github.com/Other/x/releases/download/v1.9.0/BullseyeClub-Setup-1.9.0.exe',good+'?x=1','https://github.com/Thomas-2601/darts-bullseyeclub/releases/download/v1.9.0/BullseyeClub-Setup-1.9.0-ci.exe'])assert.ok(!ALLOWED_URL.test(u),u);
});
test('Update: lädt, prüft, startet; ohne gültige Signatur nie',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'upd-'));let started=null;
  const ok=await installUpdate({url:good,fetcher:fet(exe()),tmpDir:dir,verify:async()=>({ok:true}),launch:f=>{started=f;},platform:'win32'});
  assert.equal(started,ok.file);assert.ok((await fs.stat(ok.file)).size>1e6);
  started=null;
  await assert.rejects(installUpdate({url:good,fetcher:fet(exe()),tmpDir:dir,verify:async()=>({ok:false,reason:'Signatur ungültig'}),launch:f=>{started=f;},platform:'win32'}),/Signatur ungültig/);
  assert.equal(started,null);
  await assert.rejects(installUpdate({url:'https://evil.example/a.exe',fetcher:fet(exe()),tmpDir:dir,platform:'win32'}),/nicht erlaubt/);
  await assert.rejects(installUpdate({url:good,fetcher:fet(Buffer.from('<html>')),tmpDir:dir,platform:'win32'}),/Dateigröße/);
  await assert.rejects(installUpdate({url:good,fetcher:fet(exe()),tmpDir:dir,platform:'linux'}),/nur unter Windows/);
  await fs.rm(dir,{recursive:true,force:true});
});

test('Update: meldet Fortschritt beim Laden und beim Prüfen',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'upd-'));const big=exe();const chunks=[big.subarray(0,700000),big.subarray(700000,1500000),big.subarray(1500000)];
  const fetcher=async()=>({ok:true,status:200,headers:{get:()=>String(big.length)},body:{getReader(){let i=0;return {read:async()=>i<chunks.length?{done:false,value:chunks[i++]}:{done:true}};}}});
  const seen=[];
  await installUpdate({url:good,fetcher,tmpDir:dir,verify:async()=>({ok:true}),launch:()=>{},platform:'win32',onProgress:p=>seen.push(p)});
  const dl=seen.filter(p=>p.phase==='download').map(p=>p.received);
  assert.deepEqual(dl.slice(0,3),[700000,1500000,big.length]);assert.equal(seen.at(-1).phase,'verify');assert.equal(seen[0].total,big.length);
  await fs.rm(dir,{recursive:true,force:true});
});

test('Update startet den Installer still und lässt BullseyeClub danach von selbst neu starten',async()=>{
  const {INSTALLER_ARGS}=await import('../tools/update-install.mjs');
  assert.deepEqual([...INSTALLER_ARGS],['/S','--updated','--force-run']);
});

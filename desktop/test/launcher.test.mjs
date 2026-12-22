import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startAll} from '../src/launcher.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..');
const wait=ms=>new Promise(r=>setTimeout(r,ms));

test('Programmstart: App, Kamera-Labor und Autodarts-Quelle laufen zusammen',async()=>{
  let throws=[];
  const fakeAd=http.createServer((q,s)=>{s.setHeader('Content-Type','application/json');s.end(JSON.stringify({connected:true,status:'running',throws}));});
  await new Promise(r=>fakeAd.listen(0,'127.0.0.1',r));
  const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'bec-'));
  const s=await startAll({root,dataDir,appPort:0,cameraPort:0,autodartsBase:'http://127.0.0.1:'+fakeAd.address().port,autodartsInterval:50});
  try{
    const page=await fetch(s.appUrl);assert.equal(page.status,200);
    assert.match(await page.text(),/BullseyeClub/);
    assert.equal((await fetch(s.cameraUrl)).status,200);
    await wait(200);
    let r=await (await fetch(s.appUrl.replace('/web/','/api/autodarts-feed/events?after=0'))).json();
    assert.equal(r.status.reachable,true);assert.equal(r.events.length,0);
    throws=[{segment:{name:'T20',number:20,bed:'Triple',multiplier:3}}];await wait(200);
    throws.push({segment:{name:'D16',number:16,bed:'Double',multiplier:2}});await wait(200);
    r=await (await fetch(s.appUrl.replace('/web/','/api/autodarts-feed/events?after=0'))).json();
    assert.deepEqual(r.events.map(e=>e.hit),['T20','D16']);
    const r2=await (await fetch(s.appUrl.replace('/web/','/api/autodarts-feed/events?after='+r.events[0].seq))).json();
    assert.deepEqual(r2.events.map(e=>e.hit),['D16']);
    const bad=await fetch(s.appUrl.replace('/web/','/api/autodarts-feed/events'),{headers:{'sec-fetch-site':'cross-site'}});
    assert.equal(bad.status,403);
    const post=await fetch(s.appUrl.replace('/web/','/api/autodarts-feed/events'),{method:'POST'});
    assert.equal(post.status,405);
  }finally{await s.close();fakeAd.close();fakeAd.closeAllConnections();}
});

test('Autodarts nicht erreichbar: App startet trotzdem',async()=>{
  const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'bec-'));
  const s=await startAll({root,dataDir,appPort:0,cameraPort:0,autodartsBase:'http://127.0.0.1:9',autodartsInterval:50});
  try{
    await wait(200);
    const r=await (await fetch(s.appUrl.replace('/web/','/api/autodarts-feed/status'))).json();
    assert.equal(r.reachable,false);
  }finally{await s.close();}
});

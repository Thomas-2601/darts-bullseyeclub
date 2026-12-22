import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createSync,newToken} from '../tools/sync-server.mjs';

const snap={schema:'bullseyeclub-full-backup',createdAt:'2026-12-22T10:00:00Z',encoding:'json-string',sha256:'a'.repeat(64),payload:'{"x":1}'};

test('Handy-Abgleich: aus per Voreinstellung, Code nötig, Austausch in beide Richtungen',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sync-'));
  const s=createSync({dataDir:dir,port:0,host:'127.0.0.1'});await s.init();
  try{
    assert.equal((await s.config()).enabled,false);assert.equal((await s.config()).running,false);
    assert.match(newToken(),/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
    let c=await s.setEnabled(true);assert.equal(c.running,true);
    const base='http://127.0.0.1:'+s.address.port;
    assert.equal((await (await fetch(base+'/sync/api/ping')).json()).ok,true);
    assert.equal((await fetch(base+'/sync/')).status,200);
    assert.equal((await fetch(base+'/sync/api/snapshot')).status,401);
    assert.equal((await fetch(base+'/sync/api/snapshot',{headers:{Authorization:'Bearer FALSCH'}})).status,401);
    const H={Authorization:'Bearer '+c.token.toLowerCase()};
    assert.equal((await fetch(base+'/sync/api/snapshot',{headers:H})).status,404);
    await s.publish(snap);
    assert.deepEqual(await (await fetch(base+'/sync/api/snapshot',{headers:H})).json(),snap);
    assert.equal((await fetch(base+'/sync/api/snapshot',{method:'PUT',headers:H,body:'{"a":1}'})).status,400);
    assert.equal((await fetch(base+'/sync/api/snapshot',{method:'PUT',headers:H,body:JSON.stringify({...snap,payload:'{"y":2}'})})).status,200);
    assert.equal(JSON.parse((await s.inbox()).snapshot.payload).y,2);
    await s.clearInbox();assert.equal(await s.inbox(),null);
    const old=c.token;c=await s.renewToken();assert.notEqual(c.token,old);
    assert.equal((await fetch(base+'/sync/api/snapshot',{headers:{Authorization:'Bearer '+old}})).status,401);
    c=await s.setEnabled(false);assert.equal(c.running,false);
  }finally{await s.stop();}
});

test('Zu viele falsche Codes werden gebremst',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sync-'));
  const s=createSync({dataDir:dir,port:0,host:'127.0.0.1'});await s.init();await s.setEnabled(true);
  try{const base='http://127.0.0.1:'+s.address.port;let last=0;
    for(let i=0;i<10;i++)last=(await fetch(base+'/sync/api/snapshot',{headers:{Authorization:'Bearer X'+i}})).status;
    assert.equal(last,429);
  }finally{await s.stop();}
});

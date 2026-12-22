import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {parseWm,servicesHandler} from '../tools/desktop-services.mjs';

const page='<script>{"matches":['+[
  {id:'r1-01',slot:1,date:'2026-12-11',status:'done',players:[{name:'A',sets:3,average:97},{name:'B',sets:1,average:91.5}],winner:'A'},
  {id:'r2-01',slot:1,date:'2026-12-20',status:'done',players:[{name:'C',sets:2,average:90},{name:'A',sets:3,average:93.9}],winner:'A'},
  {id:'r3-01',slot:1,date:'2026-12-27',status:'scheduled',players:[{name:'A'},{name:'D'}]}
].map(o=>JSON.stringify(o)).join(',')+']}</script>';

test('WM-Seite wird gelesen: Ergebnisse und offene Spiele',()=>{
  const r=parseWm(page);
  assert.equal(r.results.length,2);assert.equal(r.results[0].winner,'A');assert.equal(r.results[1].loser,'C');assert.equal(r.results[1].winnerAvg,93.9);
  assert.deepEqual(r.upcoming,[{round:'R3',a:'A',b:'D',day:'27.12.'}]);
});

function call(h,method,url,body){
  return new Promise(resolve=>{
    const req=Object.assign((async function*(){if(body!==undefined)yield Buffer.from(JSON.stringify(body));})(),{method,url,headers:{'content-type':'application/json'}});
    const res={writeHead(c){this.code=c;},end(t){resolve({code:this.code,json:JSON.parse(t)});}};
    h(req,res,new URL(url,'http://x').pathname,'127.0.0.1:1').then(ok=>{if(ok===false)resolve({code:0});});
  });
}

test('Sicherung: speichern, behalten-Anzahl, Aufräumen, nur eigene Dateien',async()=>{
  const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'svc-')),dir=path.join(dataDir,'bk');
  let t=Date.UTC(2026,11,22,10,0,0);
  const h=servicesHandler({dataDir,now:()=>new Date(t)});
  let r=await call(h,'POST','/api/backup/config',{enabled:true,dir,keep:2,maxAgeDays:0,everyHours:6});
  assert.equal(r.json.config.keep,2);
  fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'meine-datei.txt'),'bleibt');
  for(let i=0;i<4;i++){t+=1000;r=await call(h,'POST','/api/backup/save',{snapshot:{n:i}});assert.equal(r.code,200);}
  assert.equal(r.json.files.length,2);
  assert.ok(fs.existsSync(path.join(dir,'meine-datei.txt')));
  r=await call(h,'GET','/api/backup/config');assert.equal(r.json.files.length,2);
  const bad=await call(h,'POST','/api/backup/save',{});assert.equal(bad.code,400);
  assert.equal((await call(h,'POST','/api/backup/config',{dir:'relativ/pfad',keep:3})).json.config.dir,dir);
});

test('WM-Aktualisierung: lädt, speichert, bei Fehler bleibt der Stand',async()=>{
  const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'svc-'));let fail=false;
  const h=servicesHandler({dataDir,fetcher:async()=>fail?{ok:false,status:503}:{ok:true,text:async()=>page}});
  let r=await call(h,'GET','/api/wm-data');assert.equal(r.json.data,null);
  r=await call(h,'GET','/api/wm-data?refresh=1');assert.equal(r.json.updated,true);assert.equal(r.json.data.results.length,2);
  fail=true;r=await call(h,'GET','/api/wm-data?refresh=1');assert.equal(r.json.updated,false);assert.match(r.json.error,/503/);assert.equal(r.json.data.results.length,2);
});

import {servicesHandler as svcH} from '../tools/desktop-services.mjs';
test('Update-Route: nur POST, Fehler werden gemeldet, bei Erfolg wird beendet',async()=>{
  let quit=0,got=null;
  const h=svcH({dataDir:'x',installer:async o=>{got=o.url;if(o.url==='bad')throw new Error('nicht erlaubt');},onQuit:()=>{quit++;}});
  const mk=(method,data)=>({method,url:'/api/update/install',headers:{},[Symbol.asyncIterator]:async function*(){yield Buffer.from(JSON.stringify(data??{}));}});
  const res=()=>{const r={code:0,body:'',writeHead(c){r.code=c;},end(b){r.body=b;}};return r;};
  let r=res();await h(mk('GET'),r,'/api/update/install','127.0.0.1:1');assert.equal(r.code,405);
  r=res();await h(mk('POST',{url:'bad'}),r,'/api/update/install','127.0.0.1:1');assert.equal(r.code,400);assert.match(r.body,/nicht erlaubt/);assert.equal(quit,0);
  r=res();await h(mk('POST',{url:'ok'}),r,'/api/update/install','127.0.0.1:1');assert.equal(r.code,200);assert.equal(got,'ok');
  await new Promise(x=>setTimeout(x,1700));assert.equal(quit,1);
});

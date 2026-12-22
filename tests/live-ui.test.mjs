import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {startBoth} from '../tools/start-test.mjs';import * as S from '../app/web/store.mjs';
test('simulated app UI: arm, real local HTTP confirmation, automatic atomic scoring',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'darts-live-ui-'));const r=await startBoth({appPort:0,cameraPort:0,cameraDir:dir});const originalFetch=globalThis.fetch;
 t.after(async()=>{globalThis.fetch=originalFetch;await r.close();await fs.rm(dir,{recursive:true,force:true});});
 const nodes=new Map(),events={},memory=new Map(),node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',value:''});return nodes.get(k);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{dataset:{}}};globalThis.window={addEventListener(){},scrollTo(){}};
 globalThis.location={hash:'#active',hostname:'127.0.0.1',protocol:'http:'};globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 const d={...S.fresh(),cameraSourcePreference:'own',active:S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[{name:'Thomas',bot:null}],seed:123},['local-player'])};memory.set(S.KEY,JSON.stringify(d));
 globalThis.fetch=(url,options={})=>originalFetch(new URL(url,r.appUrl),{...options,headers:{...options.headers,'Sec-Fetch-Site':'same-origin',...(options.method==='POST'?{Origin:new URL(r.appUrl).origin}:{})}});
 const call=async(base,action,data)=>{
  const response=await originalFetch(new URL('/api/live-camera/'+action,base),data===undefined?{headers:{'Sec-Fetch-Site':'same-origin'}}:{method:'POST',headers:{Origin:new URL(base).origin,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json','X-Darts-Live':'confirmed-dart'},body:JSON.stringify(data)});assert.equal(response.status,200);return (await response.json()).ticket;
 };
 const waitFor=async(fn)=>{for(let i=0;i<60;i++){const v=await fn();if(v)return v;await new Promise(r=>setTimeout(r,25));}throw Error('Timed out');};
 await import('../app/web/app.mjs');assert.match(node('#app').innerHTML,/Nächsten Kameradart freigeben/);
 events.click({target:{closest:()=>({dataset:{action:'live-arm'}})}});
 const a=await waitFor(()=>call(r.cameraUrl,'status'));const c=await call(r.cameraUrl,'claim',{ticketId:a.id,sessionId:'cam'});
 await call(r.cameraUrl,'submit',{ticketId:a.id,claimId:c.claimId,sessionId:'cam',eventId:'cam-d1',hit:'T20',source:'measurement',operatorConfirmed:true});
 const saved=await waitFor(()=>{const db=JSON.parse(memory.get(S.KEY));return db.liveCameraConsumed?.length?db:null});
 assert.equal(S.replay(saved.active).players[0].remaining,441);assert.equal(saved.active.actions.length,1);assert.match(node('#app').innerHTML,/Kameradart übernommen/);
});

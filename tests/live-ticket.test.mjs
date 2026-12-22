import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiveTicket} from '../tools/live-ticket.mjs';
import {startBoth} from '../tools/start-test.mjs';
import os from 'node:os';import fs from 'node:fs/promises';import path from 'node:path';
const context={matchId:'m1',playerId:'p1',playerName:'Thomas',stateHash:'hash',actionCount:0,rest:501,dartNo:1};
test('ticket claim, exact retry, conflict, expiration and cancellation',()=>{
 let now=0;const b=createLiveTicket({now:()=>now,ttl:100});
 const t=b.arm(context);assert.throws(()=>b.arm(context));const c=b.claim({ticketId:t.id,sessionId:'s'});assert.throws(()=>b.claim({ticketId:t.id,sessionId:'s'}));
 const e={ticketId:t.id,claimId:c.claimId,sessionId:'s',eventId:'e1',hit:'T20',source:'measurement',operatorConfirmed:true};
 assert.throws(()=>b.submit({...e,operatorConfirmed:false}));assert.throws(()=>b.submit({...e,hit:'T99'}));
 assert.equal(b.submit(e).state,'ready');assert.deepEqual(b.submit(e),b.status());assert.throws(()=>b.submit({...e,hit:'S20'}));
 now=101;assert.equal(b.status(),null);assert.throws(()=>b.submit(e));const t2=b.arm(context);b.cancel({ticketId:t.id});assert.equal(b.status().id,t2.id);b.cancel({ticketId:t2.id});assert.equal(b.status(),null);
});
test('real two-origin live bridge forbids wrong side / foreign origin, no replay after cancel',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'darts-live-'));const r=await startBoth({appPort:0,cameraPort:0,cameraDir:dir});t.after(async()=>{await r.close();await fs.rm(dir,{force:true,recursive:true});});
 const call=(base,action,data,origin=new URL(base).origin)=>fetch(new URL('/api/live-camera/'+action,base),data===undefined?{headers:{'Sec-Fetch-Site':'same-origin'}}:{method:'POST',headers:{Origin:origin,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json','X-Darts-Live':'confirmed-dart'},body:JSON.stringify(data)});
 assert.equal((await call(r.cameraUrl,'arm',context)).status,403);assert.equal((await call(r.appUrl,'arm',context,'https://wrong.example')).status,403);
 const {ticket:a}=await (await call(r.appUrl,'arm',context)).json();
 assert.equal((await call(r.appUrl,'claim',{ticketId:a.id,sessionId:'s'})).status,403);
 assert.equal((await (await call(r.cameraUrl,'status')).json()).ticket.id,a.id);
 const {ticket:c}=await (await call(r.cameraUrl,'claim',{ticketId:a.id,sessionId:'s'})).json();
 const e={ticketId:a.id,claimId:c.claimId,sessionId:'s',eventId:'e',hit:'MISS',source:'measurement',operatorConfirmed:true};
 assert.equal((await call(r.cameraUrl,'submit',e)).status,200);assert.equal((await (await call(r.appUrl,'status')).json()).ticket.event.hit,'MISS');
 await call(r.appUrl,'cancel',{ticketId:a.id});assert.equal((await call(r.cameraUrl,'submit',e)).status,409);
});
test('confirmed HTTP event reaches real X01 replay and committed state survives reopening',async t=>{
 const S=await import('../app/web/store.mjs'),L=await import('../app/web/live-camera.mjs'),R=await import('../app/web/release-safety.mjs');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'darts-live-real-'));const r=await startBoth({appPort:0,cameraPort:0,cameraDir:dir});t.after(async()=>{await r.close();await fs.rm(dir,{force:true,recursive:true});});
 let raw=null;const storage={getItem:()=>raw,setItem:(_,v)=>{raw=v;}},local=R.openLocalSession(storage);
 const d=local.commit({...S.fresh(),active:S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[{name:'Thomas',bot:null}],seed:123},['local-player'])});
 const send=async(base,action,data)=>{
  const response=await fetch(new URL('/api/live-camera/'+action,base),data===undefined?{headers:{'Sec-Fetch-Site':'same-origin'}}:{method:'POST',headers:{Origin:new URL(base).origin,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json','X-Darts-Live':'confirmed-dart'},body:JSON.stringify(data)});assert.equal(response.status,200);return (await response.json()).ticket;
 };
 const a=await send(r.appUrl,'arm',await L.context(d));const c=await send(r.cameraUrl,'claim',{ticketId:a.id,sessionId:'s2'});await send(r.cameraUrl,'submit',{ticketId:a.id,claimId:c.claimId,sessionId:'s2',eventId:'dart1',hit:'T20',source:'measurement',operatorConfirmed:true});
 const ticket=await send(r.appUrl,'status');const updated=local.commit(await L.applyConfirmed(d,ticket));
 const reloaded=R.openLocalSession(storage).initial;assert.equal(S.replay(reloaded.active).players[0].remaining,441);assert.deepEqual(reloaded.liveCameraConsumed,updated.liveCameraConsumed);await assert.rejects(L.applyConfirmed(reloaded,ticket));
});

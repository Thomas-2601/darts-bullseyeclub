import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAutodartsSource} from '../tools/autodarts-source.mjs';

test('Push-Meldung von Autodarts holt den Stand sofort, ohne auf das Intervall zu warten',async()=>{
 let calls=0;
 const fetcher=async()=>{calls++;return {ok:true,json:async()=>({status:'throw',throws:[]})};};
 let sock=null;
 class FakeWS{constructor(url){this.url=url;sock=this;setImmediate(()=>this.onopen?.());}close(){this.onclose?.();}}
 const saved=globalThis.WebSocket;
 globalThis.WebSocket=FakeWS;
 try{
  const src=createAutodartsSource({fetcher,interval:600000});
  src.start();
  await new Promise(r=>setTimeout(r,20));
  assert.equal(sock.url,'ws://127.0.0.1:3180/api/events');
  assert.equal(src.status().push,true);
  const before=calls;
  sock.onmessage({data:'{}'});
  await new Promise(r=>setTimeout(r,20));
  assert.ok(calls>before,'nach der Push-Meldung wurde der Stand neu geholt');
  assert.equal(src.status().pushMsgs,1);
  src.stop();
 }finally{globalThis.WebSocket=saved;}
});

test('ohne WebSocket läuft die Quelle weiter über das Intervall',async()=>{
 let calls=0;
 const fetcher=async()=>{calls++;return {ok:true,json:async()=>({status:'throw',throws:[]})};};
 const saved=globalThis.WebSocket;
 delete globalThis.WebSocket;
 try{
  const src=createAutodartsSource({fetcher,interval:600000});
  src.start();
  await new Promise(r=>setTimeout(r,20));
  assert.equal(src.status().push,false);
  assert.ok(calls>=1);
  src.stop();
 }finally{if(saved)globalThis.WebSocket=saved;}
});

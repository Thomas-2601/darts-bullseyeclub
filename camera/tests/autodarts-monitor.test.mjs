import test from 'node:test';
import assert from 'node:assert/strict';
import {createMonitor} from '../tools/autodarts-monitor.mjs';
import {createLocalServer} from '../tools/serve.mjs';
class Fake extends EventTarget{
 static instances=[];
 constructor(url){super();this.url=url;Fake.instances.push(this);}
 send(){throw Error('Must never send');}
 close(){this.closed=true;this.dispatchEvent(new Event('close'));}
 msg(data){this.dispatchEvent(new MessageEvent('message',{data}));}
 open(){this.dispatchEvent(new Event('open'));}
}
test('passive monitor uses fixed endpoint, no raw values, bounded active history, expiry',()=>{
 let time='2026-01-01T00:00:00.000Z';const m=createMonitor({Socket:Fake,now:()=>time});m.start();const s=Fake.instances.at(-1);
 assert.equal(s.url,'ws://127.0.0.1:3180/api/events');assert.throws(()=>m.start());s.open();
 s.msg('{"data":{"throws":[{"segment":"T20","token":"super-secret","x":231}]},"email":"secret@example.org"}');
 const v=m.status();assert.equal(v.phase,'connected');assert.deepEqual(v.candidates[0].fields,['T20']);assert(!JSON.stringify(v).includes('super-secret'));assert(!JSON.stringify(v).includes('secret@example.org'));assert.equal(v.rawStored,false);
 time='2026-01-01T00:00:31.000Z';assert.deepEqual(m.status().candidates,[]);
 m.stop();assert(s.closed);s.msg('{"throws":["T20"]}');assert.equal(m.status().messages,1);assert.deepEqual(m.status().candidates,[]);
 m.start();assert.notEqual(m.status().epoch,v.epoch);s.open();assert.equal(m.status().phase,'connecting');m.stop();
});
test('unknown or binary messages never create fields; socket error clears state',()=>{
 const m=createMonitor({Socket:Fake});m.start();const s=Fake.instances.at(-1);s.open();s.msg('{"foo":"T20"}');s.msg(new Blob(['T20']));assert.equal(m.status().ignored,2);assert.equal(m.status().candidates.length,0);
 s.dispatchEvent(new Event('error'));assert.equal(m.status().phase,'stopped');assert.equal(m.status().reason,'connection-error');
});
test('HTTP server serves monitor UI, enforces local same-origin control, ignores user endpoint',async t=>{
 const m=createMonitor({Socket:Fake}),s=createLocalServer({monitor:m});await new Promise(r=>s.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>s.close(r)));
 const o='http://127.0.0.1:'+s.address().port,h={Origin:o,'Sec-Fetch-Site':'same-origin','X-Darts-Autodarts':'explicit-monitor'};
 const ui=await fetch(o+'/autodarts');assert.equal(ui.status,200);assert.match(await ui.text(),/Autodarts verbinden/);assert.match(ui.headers.get('content-security-policy'),/connect-src 'self'/);
 assert.equal((await fetch(o+'/autodarts.mjs')).status,200);assert.equal((await fetch(o+'/src/autodarts-review.mjs')).status,200);
 assert.equal((await fetch(o+'/api/autodarts/start',{method:'POST'})).status,403);
 assert.equal((await fetch(o+'/api/autodarts/start',{method:'POST',headers:{...h,Origin:'http://evil.test'}})).status,403);
 assert.equal((await fetch(o+'/api/autodarts/start',{method:'POST',headers:h,body:'ws://example.org'})).status,403);
 assert.equal((await fetch(o+'/api/autodarts/start?endpoint=ws://example.org',{method:'POST',headers:h})).status,403);
 assert.equal((await fetch(o+'/api/autodarts/start',{method:'POST',headers:h})).status,200);
 const f=Fake.instances.at(-1);f.open();f.msg('{"throws":["DB"]}');assert.equal((await (await fetch(o+'/api/autodarts/status')).json()).candidates[0].fields[0],'DB');
 assert.equal((await fetch(o+'/api/autodarts/stop',{method:'POST',headers:h})).status,200);assert(f.closed);
});
test('invalid replacement field lists invalidate earlier candidates, rather than keep stale throws',()=>{
 const m=createMonitor({Socket:Fake});m.start();const s=Fake.instances.at(-1);s.open();s.msg('{"throws":["T20"]}');assert.equal(m.status().candidates.length,1);s.msg('{"throws":["unknown"]}');assert.equal(m.status().candidates.length,0);m.stop();
});
test('real Node WebSocket handshake against controlled fixture, message reception and no application sends',async()=>{
 const http=await import('node:http'),{createHash}=await import('node:crypto'),sockets=new Set();let path,nonControl=0;
 const server=http.createServer();server.on('upgrade',(req,socket)=>{
  path=req.url;sockets.add(socket);socket.on('error',()=>{});socket.on('close',()=>sockets.delete(socket));socket.on('data',d=>{if((d[0]&15)<8)nonControl++;});
  const accept=createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
  const b=Buffer.from('{"throws":["T20","S20","DB"]}');socket.write(Buffer.concat([Buffer.from([0x81,b.length]),b]));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 class FixtureSocket{constructor(url){assert.equal(url,'ws://127.0.0.1:3180/api/events');return new WebSocket('ws://127.0.0.1:'+server.address().port+'/api/events');}}
 const m=createMonitor({Socket:FixtureSocket});
 try{m.start();for(let i=0;i<100&&!m.status().messages;i++)await new Promise(r=>setTimeout(r,10));assert.equal(m.status().messages,1);assert.equal(path,'/api/events');assert.deepEqual(m.status().candidates[0].fields,['T20','S20','DB']);assert.equal(nonControl,0);}
 finally{m.stop();for(const socket of sockets)socket.destroy();await new Promise(r=>server.close(r));}
});

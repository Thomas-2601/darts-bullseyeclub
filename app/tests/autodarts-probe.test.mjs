import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {eventShape,collectLocalEvents} from '../tools/autodarts-probe.mjs';
test('shape report includes only allowlisted keys and types, never payload values',()=>{
 const r=JSON.stringify(eventShape(JSON.stringify({token:'secret123',user:'thomas',arbitraryPrivateKey:'secret456',data:{darts:[{points:60,position:{x:0.1,y:-.5},field:'T20'}]}})));
 assert.match(r,/darts\[\]\.position\.x number/);
 for(const s of ['secret123','secret456','thomas','arbitraryPrivateKey','T20','token','0.1'])assert.ok(!r.includes(s),s);
});
test('invalid, binary and oversized inputs are not parsed',()=>{
 assert.equal(eventShape('not json').format,'not-json');assert.equal(eventShape(new Blob(['{}'])).format,'unsupported');assert.equal(eventShape(' '.repeat(65537)).format,'unsupported');
});
test('bounded nesting, array traversal and key cardinality',()=>{
 const a=eventShape(JSON.stringify({data:Array.from({length:100},()=>({x:1}))}));
 assert.equal(a.nodes.find(n=>n.key==='$.data[].x number').count,20);
});
test('invalid probe args rejected',async()=>{await assert.rejects(collectLocalEvents({port:0}));await assert.rejects(collectLocalEvents({seconds:121}));});
test('actual localhost websocket handshake and bounded passive capture',async()=>{
 const sockets=new Set(),server=http.createServer();let requested,received=0;
 server.on('upgrade',(req,socket)=>{
  requested=req.url;sockets.add(socket);socket.on('error',()=>{});socket.on('data',d=>{if((d[0]&15)!==8)received++;});socket.on('close',()=>sockets.delete(socket));
  const accept=createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
  for(const payload of ['{"data":{"darts":[{"x":1}]}}','{"type":"privatevalue"}']){const b=Buffer.from(payload);socket.write(Buffer.concat([Buffer.from([0x81,b.length]),b]));}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const result=await collectLocalEvents({port:server.address().port,seconds:3,maxMessages:2});
  assert.equal(requested,'/api/events');assert.equal(result.opened,true);assert.equal(result.reason,'message-limit');assert.equal(result.messages,2);assert.equal(received,0);assert.ok(!JSON.stringify(result).includes('privatevalue'));
 }finally{for(const s of sockets)s.destroy();await new Promise(r=>server.close(r));}
});

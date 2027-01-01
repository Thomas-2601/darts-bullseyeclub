import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {normalizeThrow,extractPos,findThrows,createAutodartsSource} from '../tools/autodarts-source.mjs';

test('Wurfliste wird auch in verschachtelten Zuständen gefunden',()=>{
  const t=[{segment:{name:'T20'}}];
  assert.equal(findThrows({throws:t}).path,'$.throws');
  assert.equal(findThrows({data:{throws:t}}).path,'$.data.throws');
  assert.equal(findThrows({state:{turn:{darts:t}}}).path,'$.state.turn.darts');
  assert.equal(findThrows(t).path,'$');
  assert.equal(findThrows({status:'x'}).list,null);
  assert.equal(findThrows(null).list,null);
});

test('weitere Wurf-Schreibweisen werden erkannt',()=>{
  const cases=[
    [{segment:'T20'},'T20'],[{sector:19,ring:'triple'},'T19'],[{number:5,ring:'Double'},'D5'],
    [{segment:{number:12,ring:'single'}},'S12'],[{sector:'D16'},'D16'],[{number:25,ring:'double'},'DB'],
    [{number:25,mult:1},'SB'],[{number:20,bed:'Dbl'},'D20'],[{label:'S1'},'S1'],[{zone:'outside'},'MISS']
  ];
  for(const [i,o] of cases)assert.equal(normalizeThrow(i),o,JSON.stringify(i));
  assert.deepEqual(extractPos({coords:[0,0.5]}),{x:0,y:85,unit:'norm'});
  assert.deepEqual(extractPos({segment:{name:'S1'},coordinates:{x:10,y:-20}}),{x:10,y:-20,unit:'mm'});
});

function fake(states){let i=0;return async()=>{const d=states[Math.min(i++,states.length-1)];if(d instanceof Error)throw d;return {ok:true,json:async()=>d};};}

test('Format-Varianten: verschachtelt, Entnahme, doppelte Würfe, unbekanntes Format',async()=>{
  const T=n=>({segment:{name:n}});
  const s=createAutodartsSource({fetcher:fake([
    {data:{throws:[]}},{data:{throws:[T('T20')]}},{data:{throws:[T('T20'),T('T20')]}},
    {data:{throws:[]}},{data:{throws:[T('T20')]}},{data:{throws:[T('T20'),{weird:true}]}}
  ])});
  for(let i=0;i<6;i++)await s.pollOnce();
  assert.deepEqual(s.since(0).map(e=>e.hit),['T20','T20','T20']);
  const st=s.status();assert.equal(st.throwsPath,'$.data.throws');assert.equal(st.unknown,1);
});

test('echter HTTP-Server: normale Würfe, Fehler 500, Abbruch und Wiederverbindung',async()=>{
  let mode='ok',throws=[];
  const srv=http.createServer((q,r)=>{
    if(mode==='500'){r.writeHead(500);return r.end('x');}
    if(mode==='drop'){return q.socket.destroy();}
    if(mode==='html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end('<html>');}
    r.writeHead(200,{'Content-Type':'application/json'});r.end(JSON.stringify({status:'Throw detected',throws}));
  });
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  const s=createAutodartsSource({base:'http://127.0.0.1:'+srv.address().port,timeoutMs:800});
  try{
    await s.pollOnce();assert.equal(s.status().reachable,true);
    throws=[{segment:{name:'D16'},coords:{x:0.1,y:0.2}}];await s.pollOnce();
    assert.deepEqual(s.since(0).map(e=>e.hit),['D16']);assert.equal(s.since(0)[0].pos.unit,'norm');
    for(const m of ['500','drop','html']){mode=m;await s.pollOnce();assert.equal(s.status().reachable,false,m);assert.ok(s.status().error,m);}
    mode='ok';throws=[{segment:{name:'D16'}},{segment:{name:'S3'}}];await s.pollOnce();
    assert.equal(s.status().reachable,true);// Etappe 1.1: D16 war vor dem Ausfall bestätigt, S3 ist während des Ausfalls gefallen und wird nachgetragen, nicht als Ausgangslage verworfen.
    assert.deepEqual(s.since(0).map(e=>e.hit),['D16','S3']);
    throws=[{segment:{name:'D16'}},{segment:{name:'S3'}},{segment:{name:'T1'}}];await s.pollOnce();
    assert.deepEqual(s.since(0).map(e=>e.hit),['D16','S3','T1']);
  }finally{srv.close();}
});

test('keine Doppelbuchung bei nachgerechneten Koordinaten oder Korrektur in Autodarts',async()=>{
  const W=(n,x,y,extra={})=>({segment:{name:n},coords:{x,y},...extra});
  const s=createAutodartsSource({fetcher:fake([
    {throws:[]},
    {throws:[W('T20',0.01,0.58,{confidence:0.7})]},
    {throws:[W('T20',0.012,0.581,{confidence:0.95})]},                          // gleiche Darts, Werte leicht anders
    {throws:[W('T20',0.012,0.581),W('S1',0.3,0.3)]},
    {throws:[W('T20',0.012,0.581),W('S5',0.3,0.3)]},                            // in Autodarts korrigiert S1 -> S5
    {throws:[W('T20',0.012,0.581)]},                                            // einen Dart gelöscht
    {throws:[]},{throws:[W('D7',0.1,0.1)]}
  ])});
  for(let i=0;i<8;i++)await s.pollOnce();
  assert.deepEqual(s.since(0).map(e=>e.hit),['T20','S1','D7']);
});
test('Diagnose gibt keine Namen oder IDs aus',async()=>{
  const st={name:'Max Mustermann',boardName:'Keller',status:'running',throws:[{segment:{name:'T20'},coords:{x:1,y:2},throwId:'abc12',playerId:'p1',apiKey:'K'}]};
  const s=createAutodartsSource({fetcher:fake([{...st,throws:[]},st])});
  await s.pollOnce();await s.pollOnce();
  const txt=JSON.stringify(s.diagnose());
  for(const x of ['Max Mustermann','Keller','abc12','"p1"','"K"'])assert.ok(!txt.includes(x),x);
  assert.ok(txt.includes('T20'));
});

test('Autodarts Desktop (echtes Format): segmentName, segmentNumber, coordsX/coordsY',()=>{
 const real=[
  [{bed:'singleInner',multiplier:1,points:7,segmentName:'S7',segmentNumber:7,coordsX:-0.3449130205278868,coordsY:-0.4414580925048046},'S7'],
  [{bed:'singleOuter',multiplier:1,points:20,segmentName:'S20',segmentNumber:20,coordsX:0.04556964804083676,coordsY:0.7668817243540611},'S20'],
  [{bed:'double',multiplier:2,points:40,segmentName:'D20',segmentNumber:20,coordsX:0,coordsY:0.97},'D20'],
  [{bed:'double',multiplier:2,points:10,segmentName:'D5',segmentNumber:5,coordsX:-0.3,coordsY:0.9},'D5'],
  [{bed:'triple',multiplier:3,points:60,segmentName:'T20',segmentNumber:20},'T20'],
  [{bed:'outside',multiplier:0,points:0,segmentName:'Miss',segmentNumber:0},'MISS'],
  [{bed:'singleBull',multiplier:1,points:25,segmentName:'25',segmentNumber:25},'SB'],
  [{bed:'doubleBull',multiplier:2,points:50,segmentName:'Bull',segmentNumber:25},'DB']
 ];
 for(const [t,o] of real)assert.equal(normalizeThrow(t),o,JSON.stringify(t));
 const p=extractPos(real[1][0]);
 assert.equal(p.unit,'norm');assert.ok(Math.abs(p.x-7.7)<.1&&Math.abs(p.y-130.4)<.2,JSON.stringify(p)); // 20 liegt oben: y positiv
});
test('Autodarts 2.1: nicht zugeordneter Dart an der Stelle 0/0 bekommt keine Position',()=>{
 const dart={bed:'singleOuter',multiplier:1,segmentName:'S20',segmentNumber:20,coordsX:0,coordsY:0};
 assert.equal(extractPos({...dart,failed:true}),null);assert.equal(normalizeThrow({...dart,failed:true}),'S20');
 assert.deepEqual(extractPos({bed:'double',multiplier:2,segmentName:'Bull',segmentNumber:25,coordsX:0,coordsY:0,failed:false}),{x:0,y:0,unit:'norm'},'ein echter Treffer genau in der Mitte bleibt');
});
test('Zustand „Stopped“ und „stopped“ bedeuten dasselbe',async()=>{
 for(const status of ['Stopped','stopped']){const s=createAutodartsSource({fetcher:async()=>({ok:true,json:async()=>({status,throws:[]})})});await s.pollOnce();assert.equal(s.status().state,'stopped');}
});

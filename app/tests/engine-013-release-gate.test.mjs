import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
const options={mode:501,seed:42,players:[{name:'Thomas'},{name:'CPU',bot:5}]};
const ids=['local-player','bot:5'];
const strength={version:1,target:55,seed:97};
test('new match and replay reject experimental global strength',()=>{
 const a=S.newMatch(options,ids);
 assert.throws(()=>S.newMatch({...options,strength},ids),/Zielstärke/);
 assert.throws(()=>S.replay({...a,options:{...a.options,strength}}),/Zielstärke/);
});
test('new match and replay reject experimental per-player strength',()=>{
 const a=S.newMatch(options,ids), players=[options.players[0],{...options.players[1],strength}];
 assert.throws(()=>S.newMatch({...options,players},ids),/Zielstärke/);
 assert.throws(()=>S.replay({...a,options:{...a.options,players}}),/Zielstärke/);
});
test('bot v3 does not acquire an incorrect legacy replay tag',()=>{
 const a=S.newMatch(options,ids);
 assert.throws(()=>S.newMatch({...options,botVersion:3},ids),/Computer-Version/);
 assert.throws(()=>S.replay({...a,options:{...a.options,botVersion:3}}),/Computer-Version/);
});
test('released bot versions preserve host replay tags',()=>{
 for(const [botVersion, tag] of [[undefined,'0.2.2'],[1,'0.2.2'],[2,'0.10.0'],[4,S.BOT4_ENGINE_VERSION]]){
  const a=S.newMatch({...options,botVersion},ids);
  assert.equal(a.engineVersion,tag);assert.doesNotThrow(()=>S.replay(a));
 }
});

test('strength v2 uses distinct host tag, supports reload and undo, rejects wrong tags',()=>{
 const o={...options,start:'straight',end:'double',botVersion:1,strength:{version:2,target:45,seed:97}};
 const a=S.newMatch(o,ids);assert.equal(a.engineVersion,S.STRENGTH_ENGINE_VERSION);
 let b=S.matchAction(a,{type:'dart',hit:'T20'});b=S.matchAction(b,{type:'end'});b=S.matchAction(b,{type:'bot'});
 assert.deepEqual(S.replay(b),S.replay(JSON.parse(JSON.stringify(b))));
 assert.deepEqual(S.undoAction(b).actions,a.actions.concat({type:'dart',hit:'T20'}));
 assert.throws(()=>S.replay({...b,engineVersion:S.ENGINE_VERSION}),/Engine-Version/);
 assert.throws(()=>S.replay({...b,options:{...b.options,strength:undefined}}),/Engine-Version/);
 for(const x of [{mode:301},{botVersion:2},{end:'master'},{players:[{name:'a'},{name:'b'}]}])assert.throws(()=>S.newMatch({...o,...x},ids),/Zielstärke/);
});

test('strength v2 completed match is replay-verifiable and rejects tampered records',async()=>{
 const {verifyArchivedMatch}=await import('../web/verified-backup.mjs');
 let a=S.newMatch({...options,start:'straight',end:'double',botVersion:1,strength:{version:2,target:45,seed:97}},ids);
 for(const hit of ['T20','T20','T20','bot','T20','T20','T20','bot','T20','T19','D12']){
  a=S.matchAction(a,hit==='bot'?{type:'bot'}:{type:'dart',hit});
 }
 const db=S.finishMatch({...S.fresh(),active:a},'2026-12-21T12:00:00Z');
 const m=db.matches[0];assert.equal(m.record.finished,true);assert.equal(verifyArchivedMatch(m).supported,true);
 const edited=structuredClone(m);edited.record.config.strength.target=50;
 assert.throws(()=>verifyArchivedMatch(edited),/stimmt nicht/);
});

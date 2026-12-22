import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as E from '../engine/src/engine/index.js';
import * as C from '../web/double-cup.mjs';
import * as B from '../web/verified-backup.mjs';
const date='2026-12-20T11:00:00Z';
const store=a=>S.finishMatch({...S.fresh(),active:a},date);
const match=(opts={})=>S.newMatch({mode:101,seed:42,players:[{name:'Thomas'}],...opts},opts.players?.length===2?['local-player','bot:3']:['local-player']);
function finish(a){for(const hit of ['T20','S1','D20'])a=S.matchAction(a,{type:'dart',hit});return a;}
const backup=(source,current=S.fresh())=>B.previewVerifiedBackup(current,{next:source});
const old=item=>{const {replayProof,...r}=item;return r;};
function cupGame(){
 const c=C.createCup({id:'club',name:'Cup',players:['A','B','C','D'].map(name=>({id:name,name})),seed:42,legs:1,createdAt:date});
 const row=C.cupView(c).rows.find(r=>r.ready),f=C.cupFixture(c,row.id);
 let a=S.newMatch({...f.options,seed:42},f.playerIds,{doubleCupId:c.id,matchId:row.id});
 for(const hit of ['T20','T20','T20','MISS','MISS','MISS','T20','T20','T20','MISS','MISS','MISS','T20','T19','D12'])a=S.matchAction(a,{type:'dart',hit});
 return S.finishMatch({...S.fresh(),doubleCups:[c],active:a},date);
}
test('new match retains reproducible proof; backup merge is additive and idempotent',()=>{const src=store(finish(match())),dest=S.fresh(),before=JSON.stringify(dest);const p=backup(src,dest);assert.equal(p.summary.matches.added,1);assert.equal(JSON.stringify(dest),before);assert.deepEqual(p.db.matches,src.matches);assert.equal(backup(src,p.db).summary.matches.duplicates,1);assert.equal(S.getAdaptedMatches(p.db).length,1);});
test('old nonrandom human matches are fully replayed without proof',()=>{const src=store(finish(match()));src.matches=src.matches.map(old);assert.equal(backup(src).summary.matches.added,1);});
test('old random-starter and old bot records are skipped without fabricated seed',()=>{const r=store(finish(match({starter:{policy:'random',first:0}})));r.matches=r.matches.map(old);assert.equal(backup(r).summary.matches.skipped,1);const b=match({players:[{name:'Thomas'},{name:'Bot',bot:3}]});const src=store(finish(b));src.matches=src.matches.map(old);assert.equal(backup(src).summary.matches.skipped,1);});
test('new bot replay deterministic with actual bot throws',()=>{let a=match({players:[{name:'Thomas'},{name:'Bot',bot:3}]});for(const hit of ['S1','MISS','MISS'])a=S.matchAction(a,{type:'dart',hit});a=S.matchAction(a,{type:'bot'});for(let n=0;n<40&&!S.replay(a).finished;n++){const m=S.replay(a),p=E.currentPlayer(m),r=E.bestRoute(p.remaining,'double',3-m.visitDarts);a=S.matchAction(a,p.bot?{type:'bot'}:{type:'dart',hit:r?E.label(r[0]):'T20'});}const d=store(a);assert.ok(d.matches[0].record.log.some(x=>x.player===1));assert.equal(backup(d).summary.matches.added,1);});
test('altered hit, credits, result or proof is rejected atomically',()=>{const src=store(finish(match()));for(const mutate of [x=>x.record.log[0].hit.points=1,x=>x.record.log[0].creditedPoints=0,x=>x.record.winner=1,x=>x.replayProof.actions[0].hit='S1']){const d=structuredClone(src);mutate(d.matches[0]);assert.throws(()=>backup(d));}assert.equal(backup(src).summary.matches.added,1);});
test('unsupported future version skipped',()=>{const d=store(finish(match()));d.matches[0].replayProof.engineVersion='future';assert.equal(backup(d).summary.matches.skipped,1);});
test('old and new cup restore with associated matches and no duplicate legs',()=>{for(const legacy of [false,true]){const d=cupGame();if(legacy)d.matches=d.matches.map(old);const r=backup(d);assert.equal(r.summary.doubleCups.added,1);assert.equal(r.summary.matches.added,1);assert.equal(S.getLegs(r.db).length,1);assert.equal(backup(d,r.db).summary.doubleCups.duplicates,1);}});
test('rejects missing match or mismatched cup link',()=>{const d=cupGame();const absent={...d,matches:[]};assert.throws(()=>backup(absent),/fehlt/);const mismatch=structuredClone(d);mismatch.matches[0].playerIds.reverse();assert.throws(()=>backup(mismatch),/Spielplan/);});
test('no silently replacing newer or conflicting cup',()=>{const d=cupGame();const target=backup(d).db;const other=structuredClone(d);other.doubleCups[0].name='Changed';assert.throws(()=>backup(other,target),/ID-Konflikt/);});
test('duplicate match or crossing tournament references rejected',()=>{const d=cupGame();assert.throws(()=>backup({...d,matches:[...d.matches,...d.matches]}),/doppelte ID/);const other=structuredClone(d.doubleCups[0]);other.id='other';assert.throws(()=>backup({...d,doubleCups:[...d.doubleCups,other]}),/mehrfach/);});
test('existing unrelated active match is preserved',()=>{const dest={...S.fresh(),active:match()},d=cupGame();assert.deepEqual(backup(d,dest).db.active,dest.active);});
test('camera journal restore retains revisions and deduplicates replayed checkpoints',async()=>{
 const M=await import('../modules/src/index.mjs');const current=S.fresh(),batch={...M.bridgeDemo(),source:'measurement'};
 const src=M.previewBridgeImport(current,batch,{playerId:current.profile.id}).db;
 const p=backup(src,current);assert.equal(p.summary.captureJournals.added,1);assert.equal(p.db.labHistory.length,2);assert.deepEqual(p.db.captureJournals,src.captureJournals);
 const again=backup(src,p.db);assert.equal(again.summary.captureJournals.duplicates,1);assert.equal(again.db.labHistory.length,2);
});
test('camera journal conflict rejects entire merge without writing current',async()=>{
 const M=await import('../modules/src/index.mjs');const current=S.fresh(),batch={...M.bridgeDemo(),source:'measurement'};
 const src=M.previewBridgeImport(current,batch,{playerId:current.profile.id}).db;
 const bad=structuredClone(src);bad.captureJournals[0].events[0].eventId='altered';
 assert.throws(()=>backup(bad,src),/Konflikt/);
 assert.equal(src.captureJournals[0].events[0].eventId,'e1');
});
test('journal backup can extend an existing authentic prefix',async()=>{
 const M=await import('../modules/src/index.mjs');const current=S.fresh(),batch={...M.bridgeDemo(),source:'measurement'};
 const prefix=M.previewBridgeImport(current,{...batch,events:batch.events.slice(0,2)},{playerId:current.profile.id}).db;
 const full=M.previewBridgeImport(prefix,batch,{playerId:current.profile.id}).db;const p=backup(full,prefix);
 assert.equal(p.summary.captureJournals.added,1);assert.equal(p.db.captureJournals[0].events.length,4);assert.equal(p.db.labHistory.length,2);
});

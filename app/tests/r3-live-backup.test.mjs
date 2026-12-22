import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as L from '../web/live-camera.mjs';
import * as F from '../web/full-backup.mjs';
import * as P from '../web/player-profiles.mjs';
import * as E from '../engine/src/engine/index.js';
import * as R from '../web/release-safety.mjs';
const a=()=>S.newMatch({mode:101,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[{name:'Thomas',bot:null},{name:'Vanessa',bot:null}],seed:123},['local-player','v']);
const db=()=>({...P.createPlayer(P.renamePlayer(S.fresh(),'Thomas'),'Vanessa','v'),active:a()});
const ready=async(d,hit='T20',eventId='d1')=>({context:await L.context(d),state:'ready',event:{sessionId:'s1',eventId,hit}});
test('single confirmed camera dart credits exact active player, persists consumed identity',async()=>{
 const d=db(),t=await ready(d),n=await L.applyConfirmed(d,t);assert.equal(S.replay(n.active).players[0].remaining,41);assert.equal(n.liveCameraConsumed.length,1);assert.equal(d.active.actions.length,0);
 await assert.rejects(L.applyConfirmed(n,t),/Spielstand/);
 const u={...n,active:S.undoAction(n.active)};await assert.rejects(L.applyConfirmed(u,await ready(u)),/bereits verwendet/);
 const miss=await L.applyConfirmed(n,await ready(n,'MISS','d2'));assert.equal(S.replay(miss.active).players[0].remaining,41);assert.equal(S.replay(miss.active).visitDarts,2);
});
test('checkout, next player, stale action fingerprint and unsupported draft/fixture',async()=>{
 let d=db();for(const [i,hit] of ['T20','S1','D20'].entries())d=await L.applyConfirmed(d,await ready(d,hit,'e'+i));
 assert.equal(S.replay(d.active).finished,true);await assert.rejects(L.context(d));
 const x=db(),t=await ready(x);const changed={...x,active:S.matchAction(x.active,{type:'dart',hit:'S1'})};
 await assert.rejects(L.applyConfirmed(changed,t));await assert.rejects(L.context({...x,active:{...x.active,inputMode:'visit'}}));
 await assert.rejects(L.context({...x,active:{...x.active,fixture:{x:1}}}));
 const n={...x,active:S.matchAction(S.matchAction(S.matchAction(x.active,{type:'dart',hit:'MISS'}),{type:'dart',hit:'MISS'}),{type:'dart',hit:'MISS'})};
 assert.equal((await L.context(n)).playerId,'v');
});
test('full snapshot round trip retains profiles, exact active game, preferences and consumed IDs',async()=>{
 let d=db();d=await L.applyConfirmed(d,await ready(d));d={...d,playerPreferences:{v:{sparringEstimate:42}},cameraSourcePreference:'own',extraFuture:{data:[1,2,3]}};
 const envelope=await F.makeSnapshot(d),v=await F.inspectSnapshot(JSON.stringify(envelope));assert.deepEqual(v.data,JSON.parse(JSON.stringify(d)));assert.equal(v.summary.profiles,2);assert.equal(v.summary.active,'match');assert.deepEqual(F.restoreSnapshot(S.fresh(),v),v.data);
 assert.throws(()=>F.restoreSnapshot(d,v),/unbenutztem/);
});
test('full backup checksum and duplicate IDs, invalid action, quota failure',async()=>{
 const d=db(),envelope=await F.makeSnapshot(d);await assert.rejects(F.inspectSnapshot(JSON.stringify({...envelope,payload:envelope.payload+' '})),/Prüfsumme/);
 await assert.rejects(F.inspectSnapshot(JSON.stringify(await F.makeSnapshot({...d,friends:[d.profile]}))),/Spielerprofile/);
 await assert.rejects(F.inspectSnapshot(JSON.stringify(await F.makeSnapshot({...d,active:{...d.active,actions:[{type:'dart',hit:'IMPOSSIBLE'}]}}))));
 const local=R.openLocalSession({getItem:()=>null,setItem:()=>{throw Error('quota');}});assert.throws(()=>local.commit(d),/quota/);assert.deepEqual(local.initial,S.fresh());
});
test('full snapshot retains genuinely completed match, training for second profile and validated camera journal',async()=>{
 const M=await import('../modules/src/index.mjs');let d=db();
 for(const hit of ['T20','S1','D20'])d={...d,active:S.matchAction(d.active,{type:'dart',hit})};
 d=S.finishMatch(d,'2026-12-21T11:00:00.000Z');
 let tr=M.createSession('segment',{id:'training-v',playerId:'v',startedAt:'2026-12-21T12:00:00.000Z',options:{target:'D20',limit:2}});
 tr=M.recordDart(M.recordDart(tr,'D20'),'MISS');d=M.appendTraining(d,tr,'2026-12-21T12:10:00.000Z');
 const j={...M.bridgeDemo(),source:'measurement'};d=M.previewBridgeImport(d,j,{playerId:d.profile.id}).db;
 const snapshot=await F.inspectSnapshot(JSON.stringify(await F.makeSnapshot(d)));
 assert.deepEqual(snapshot.data,JSON.parse(JSON.stringify(d)));assert.equal(snapshot.summary.matches,1);assert.equal(snapshot.summary.training,1);assert.equal(snapshot.data.trainingSessionsV1[0].playerId,'v');assert.equal(snapshot.data.captureJournals.length,1);assert.equal(snapshot.data.labHistory.length,2);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../web/player-profiles.mjs';
import {fresh} from '../web/store.mjs';
test('profile switching preserves stable IDs and every shared historical record',()=>{
 let d=P.renamePlayer(fresh(),'Thomas');d=P.createPlayer(d,'Vanessa','v');d={...d,matches:[{id:'m',playerIds:['local-player','v']}],trainingSessionsV1:[{playerId:'local-player'}],labHistory:[{playerId:'v'}],sparringEstimate:52,performanceGoals:{average:55}};
 d=P.setMatchDefaults(d,{mode:301,start:'straight',end:'double',legs:2,sets:1,starter:'alternate'});
 const v=P.switchPlayer(d,'v');assert.equal(v.profile.name,'Vanessa');assert.equal(v.friends[0].id,'local-player');assert.equal(v.sparringEstimate,40);assert.equal(v.performanceGoals,undefined);assert.equal(v.matchDefaults,undefined);
 for(const key of ['matches','trainingSessionsV1','labHistory'])assert.strictEqual(v[key],d[key]);
 const back=P.switchPlayer(v,'local-player');assert.equal(back.sparringEstimate,52);assert.equal(back.matchDefaults.mode,301);assert.equal(back.performanceGoals.average,55);assert.equal(back.friends[0].id,'v');
});
test('profile and preference validation rejects conflicts and active switches',()=>{
 const d=P.createPlayer(fresh(),'Thomas','t');assert.throws(()=>P.renamePlayer(d,'thomas'));assert.throws(()=>P.createPlayer(d,'Thomas','new'));assert.throws(()=>P.switchPlayer({...d,active:{kind:'match'}},'t'));assert.throws(()=>P.switchPlayer(d,'none'));assert.throws(()=>P.setMatchDefaults(d,{mode:111}));assert.throws(()=>P.setSource(d,'unknown'));
});
test('camera session cannot be reassigned to another existing profile',()=>{
 const s={source:'measurement',boardId:'b',sessionId:'s',playerId:'t'};
 const d={...fresh(),labHistory:[s]};assert.throws(()=>P.assertSessionOwner(d,s),/anderen Spielerprofil/);
 P.assertSessionOwner({...d,profile:{id:'t'}},s);
});
test('career selection is restricted to active player',()=>{
 const d={...fresh(),competitions:[{playerId:'local-player'},{playerId:'t'}]};assert.deepEqual(P.ownCompetitions(d),[d.competitions[0]]);
});

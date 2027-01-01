import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES,newMode,replayMode,modeAction,undoMode,finishMode} from '../web/modes.mjs';
function make(game,bot=null){return newMode({id:'m1',game,seed:42,players:[{name:'Thomas',bot:null},...(bot||game==='killer'?[{name:'Bot',bot:bot??3}]:[])],playerIds:['p1',...(bot||game==='killer'?['b1']:[])]});}
for(const game of Object.keys(GAMES))test('new variant replay and undo: '+game,()=>{
 let a=make(game,3);const old=replayMode(a);a=modeAction(a,{type:'dart',hit:'S1'});assert.equal(replayMode(a).log.length,1);assert.deepEqual(replayMode(undoMode(a)),old);
 for(let i=0;i<2;i++)a=modeAction(a,{type:'dart',hit:'MISS'});
 a=modeAction(a,{type:'bot'});assert.ok(replayMode(a).log.length>=4);assert.deepEqual(replayMode(JSON.parse(JSON.stringify(a))),replayMode(a));
 assert.notEqual(replayMode(undoMode(a)).log.length,replayMode(a).log.length);
});
test('Partyspiele gibt es nur mit der heutigen Engine-Kennung, Gotcha erst ab zwei Spielern',async()=>{
 const V=await import('../web/modes.mjs');
 for(const game of ['gotcha','golf9','golf18','baseball','bermuda'])for(const engineVersion of [V.VARIANT_BOTS_VERSION,V.LEGACY_MODE_VERSION,V.SHOOTOUT_VERSION])assert.throws(()=>replayMode({...make(game,3),engineVersion}),/Engine-Version/);
 assert.throws(()=>make('gotcha'),/Spieleranzahl/);assert.equal(replayMode(make('golf9')).players.length,1);
});
test('solo complete ATC and segregated save',()=>{
 let a=make('atc-standard');for(let i=1;i<=20;i++)a=modeAction(a,{type:'dart',hit:'S'+i});a=modeAction(a,{type:'dart',hit:'DB'});
 const d=finishMode({active:a,matches:[]},'2026-12-20T08:00:00Z');assert.equal(d.modeMatches[0].winner,0);assert.equal(d.matches.length,0);assert.equal(d.active,null);
});
test('Killer solo rejected; player id duplicates rejected',()=>{
 assert.throws(()=>newMode({id:'m',game:'killer',seed:1,players:[{name:'T'}],playerIds:['p']}));
 assert.throws(()=>newMode({id:'m',game:'atc-standard',seed:1,players:[{name:'T'},{name:'T'}],playerIds:['p','p']}));
});
test('manual hit during bot turn rejected and invalid hit rejected',()=>{
 let a=make('atc-standard',3);assert.throws(()=>modeAction(a,{type:'dart',hit:'D25'}));for(let i=0;i<3;i++)a=modeAction(a,{type:'dart',hit:'MISS'});assert.throws(()=>modeAction(a,{type:'dart',hit:'S1'}));
});
test('previous engine replays saved bot actions byte-for-byte; new games carry different tag',async()=>{
 const V=await import('../web/modes.mjs'),Old=await import('../engine-compat/src/engine/index.js');
 const prev={kind:'mode',id:'legacy',game:'atc-double',players:[{name:'T',bot:null},{name:'B',bot:5}],playerIds:['p','b'],seed:42,engineVersion:V.LEGACY_MODE_VERSION,actions:[{type:'dart',hit:'D1'},{type:'dart',hit:'MISS'},{type:'dart',hit:'MISS'},{type:'bot'}]};
 let old=Old.createAtc({variant:'double',players:prev.players,seed:42});for(const d of [{num:1,mult:2},{num:0,mult:0},{num:0,mult:0}])old=Old.throwAtc(old,d);old=Old.playBotAtcVisit(old);
 assert.deepEqual(V.replayMode(prev),{...old,history:[]});assert.notEqual(make('atc-double',5).engineVersion,prev.engineVersion);
});
test('new variant bot profiles survive action replay with same seed',()=>{
 let a=newMode({id:'m',game:'atc-triple',players:[{name:'T',bot:null},{name:'B',bot:5,type:'scorer'}],playerIds:['p','b'],seed:42});
 for(let i=0;i<3;i++)a=modeAction(a,{type:'dart',hit:'MISS'});a=modeAction(a,{type:'bot'});assert.equal(replayMode(a).players[1].type,'scorer');assert.deepEqual(replayMode(a),replayMode(JSON.parse(JSON.stringify(a))));
});

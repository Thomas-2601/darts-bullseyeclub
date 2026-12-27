import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine/src/engine/index.js';
import * as S from '../web/store.mjs';
import * as P from '../web/bot-preferences.mjs';
import * as C from '../web/double-cup.mjs';
import * as B from '../web/verified-backup.mjs';
import * as CP from '../web/cup-performance.mjs';
const date='2026-12-20T12:00:00Z';
const players=[{name:'Thomas',bot:null},{name:'Bot',bot:3}];
const options={mode:101,seed:123,players};
const dart=(a,hit,aim=null)=>S.matchAction(a,{type:'dart',hit,aim});
const finish=a=>dart(dart(dart(a,'T20'),'S1'),'D20','D20');
// Seit V2 wählt der freie Start den räumlichen Computergegner (4). Die Prüfungen für 2 laufen unten mit ausdrücklich gesetzter Version weiter, weil alte Partien so gespeichert sind.
const v2=(ps,type)=>({...P.freeMatchBotOptions(ps,type),botVersion:2});
test('new X01 bot options explicit v4 and five personalities; solo unchanged',()=>{
 for(const type of P.BOT_TYPES){
 const a=S.newMatch({...options,...P.freeMatchBotOptions(players,type)},['local-player','bot:3']);
 assert.equal(a.engineVersion,S.BOT4_ENGINE_VERSION);assert.equal(S.newMatch({...options,...v2(players,type)},['local-player','bot:3']).engineVersion,'0.10.0');assert.equal(S.replay(a).players[1].type,type);
 }
 assert.deepEqual(P.freeMatchBotOptions(players.slice(0,1)),{players:players.slice(0,1)});
 assert.throws(()=>P.freeMatchBotOptions(players,'fake'));
});
test('legacy tag v1 unchanged and bot2 cannot be replayed via legacy tag',()=>{
 const a=S.newMatch(options,['local-player','bot:3']);
 const b=S.newMatch({...options,...v2(players)},['local-player','bot:3']);
 assert.equal(a.engineVersion,'0.2.2');assert.equal(S.replay(a).config.botVersion,undefined);
 assert.throws(()=>S.replay({...b,engineVersion:a.engineVersion}));
 assert.throws(()=>S.replay({...a,engineVersion:b.engineVersion}));
});
test('v2 undo, save/reload and seeded replay reproduce real bot visit',()=>{
 for(const wahl of [v2,P.freeMatchBotOptions]){
 let a=S.newMatch({...options,...wahl(players,'doubles')},['local-player','bot:3']);
 for(let i=0;i<3;i++)a=dart(a,'S1');a=S.matchAction(a,{type:'bot'});
 assert.deepEqual(S.replay(a),S.replay(JSON.parse(JSON.stringify(a))));
 assert.deepEqual(S.replay(a),S.replay(S.matchAction(dart(S.undoAction(a),'S1'),{type:'bot'})));
 }
});
test('completed v2 match backup replay and tampered tag rejection',()=>{
 for(const wahl of [v2,P.freeMatchBotOptions]){
 const a=finish(S.newMatch({...options,...wahl(players)},['local-player','bot:3']));
 const stored=S.finishMatch({...S.fresh(),active:a},date).matches[0];
 assert.equal(B.verifyArchivedMatch(stored).supported,true);
 assert.throws(()=>B.verifyArchivedMatch({...stored,replayProof:{...stored.replayProof,engineVersion:'0.2.2'}}));
 const manipulated=structuredClone(stored);manipulated.record.players[1].form+=.1;
 assert.throws(()=>B.verifyArchivedMatch(manipulated));
 }
});
const history=(id,avg,overrides={})=>({id,date,playerIds:['local-player','bot:3'],record:{finished:true,config:{mode:501,start:'straight',end:'double',botVersion:2},players,log:Array.from({length:30},()=>({player:0,creditedPoints:avg/3})),visits:Array.from({length:10},()=>({player:0})),...overrides}});
test('adaptive recommends only one step, uses own actual darts and valid v2 duels',()=>{
 const records=[history('1',90),history('2',90),history('3',90),history('old',90,{config:{mode:501,start:'straight',end:'double'}}),history('2',90),{...history('future',90),date:'2027-01-01'}];
 const h=P.botHistory(records,'local-player',date);assert.equal(h.length,3);assert.equal(h[0].average,90);
 const result=P.botRecommendation(records,'local-player',date);assert.equal(result.base,3);assert.equal(result.level,4);
 assert.equal(P.botRecommendation(records.slice(0,2),'local-player',date).level,3);
});
test('mixed cup preserves legacy shape and bot replay proof throughout backup (v2 and v4)',()=>{for(const botVersion of [2,4]){
 const ps=[{id:'p',name:'Thomas'},{id:'b',name:'Bot',bot:4},{id:'c',name:'C'},{id:'d',name:'D'}];
 const c=C.createCup({id:'cup',name:'Test',players:ps,botVersion,seed:42,randomDraw:false,createdAt:date});
 const row=C.cupView(c).rows.find(r=>r.ready&&[r.a,r.b].includes('Bot'));
 const f=C.cupFixture(c,row.id);assert.equal(f.options.botVersion,botVersion);
 let a=S.newMatch({...f.options,seed:42},f.playerIds,{doubleCupId:c.id,matchId:row.id});
 for(let k=0;k<200&&!S.replay(a).finished;k++){const m=S.replay(a),p=E.currentPlayer(m);a=p.bot!=null?S.matchAction(a,{type:'bot'}):dart(a,E.bestRoute(p.remaining,'double',3-m.visitDarts)?E.label(E.bestRoute(p.remaining,'double',3-m.visitDarts)[0]):'T20');}
 const d=S.finishMatch({...S.fresh(),doubleCups:[c],active:a},date);
 assert.equal(CP.tournamentReport(d.doubleCups[0],d.matches).matchesPlayed,1);
 assert.deepEqual(B.previewVerifiedBackup(S.fresh(),{next:d}).db.doubleCups,d.doubleCups);
 assert.throws(()=>C.createCup({...c,botVersion:undefined}));
}});

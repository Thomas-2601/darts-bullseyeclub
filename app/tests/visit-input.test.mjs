import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as I from '../web/visit-input.mjs';
const make=(mode=501,bot=null)=>({...S.newMatch({mode,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[{name:'T',bot:null},...(bot?[{name:'B',bot}]:[])],seed:123},['p',...(bot?['b']:[])]),inputMode:'visit'});
test('draft remains uncommitted; explicit 3 fields confirmed',()=>{
 let a=make();for(const hit of ['T20','S20','S5'])a=I.addDraft(a,hit);assert.equal(S.replay(a).log.length,0);assert.equal(I.previewDraft(a).terminal,true);const n=I.confirmDraft(a);assert.equal(S.replay(n).players[0].remaining,416);assert.equal(n.actions.length,3);assert.equal(n.pendingVisit.length,0);
});
test('one-dart early confirm records actual dart count and end action',()=>{
 const a=I.confirmDraft(I.addDraft(make(),'S20','T20')),m=S.replay(a);assert.equal(m.log.length,1);assert.equal(m.visits[0].darts,1);assert.equal(m.log[0].aim.label,'T20');assert.equal(a.actions.at(-1).type,'end');
});
test('two-dart bust cancels all credits; cannot append more',()=>{
 let a=I.addDraft(make(101),'T20');a=I.addDraft(a,'T20');assert.throws(()=>I.addDraft(a,'S1'));const m=S.replay(I.confirmDraft(a));assert.equal(m.players[0].remaining,101);assert.equal(m.log.length,2);assert.equal(m.visits[0].points,0);assert.equal(m.log[0].creditedPoints,0);
});
test('exact early checkout stops draft and preserves finish darts',()=>{
 let a=I.addDraft(make(101),'T20');a=I.addDraft(a,'S1');a=I.addDraft(a,'D20');const m=S.replay(I.confirmDraft(a));assert.equal(m.finished,true);assert.equal(m.log.length,3);assert.equal(m.visits[0].reason,'checkout');
});
test('draft replace via undo and reload without action duplication',()=>{
 let a=I.addDraft(make(),'T20');a=I.addDraft(a,'S1');a=I.removeDraft(a);a=I.addDraft(a,'T19');a=JSON.parse(JSON.stringify(a));assert.equal(I.previewDraft(a).state.log.length,2);assert.equal(S.replay(a).log.length,0);assert.equal(S.replay(I.confirmDraft(a)).log.length,2);
});
test('cannot append after bot turn or empty confirm',()=>{
 const a=make(501,3);assert.throws(()=>I.confirmDraft(a));const next=I.confirmDraft(I.addDraft(a,'S20'));assert.throws(()=>I.addDraft(next,'S20'));
});
test('switch after direct dart preserves earlier dart and limits rest of visit',()=>{
 let a=S.matchAction(make(),{type:'dart',hit:'S20',aim:null});a=I.addDraft(a,'S20');a=I.addDraft(a,'S20');assert.throws(()=>I.addDraft(a,'S20'));const m=S.replay(I.confirmDraft(a));assert.equal(m.log.length,3);assert.equal(m.visits[0].points,60);
});

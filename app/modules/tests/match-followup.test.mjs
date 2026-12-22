import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const date=(d,h='12')=>'2026-12-'+String(d).padStart(2,'0')+'T'+h+':00:00Z';
const playerId='p',matchId='m';
const visit=(rest,hits,score,finish=false)=>({restBefore:rest,scoredPoints:score,bust:false,finish,outRule:'double',dartsThrown:hits.length,darts:hits.map(hit=>({hit}))});
const match=(vs=[visit(40,['D20'],40,true)])=>[{match:{matchId,date:date(1),mode:501,finished:true,winnerId:playerId,participants:[{playerId,name:'T',isBot:false}]},legs:[{legId:'l',matchId,setId:'s',date:date(1),mode:501,inRule:'straight',players:[{playerId,name:'T',won:true,isBot:false,visits:vs}]}]}];
const create=(ms=match())=>M.createFollowup(ms,{matchId,playerId,createdAt:date(2)});
function session(p,n,hits,extra={}){
 let s=M.createSession(p.mode,{id:'t'+n,playerId,startedAt:date(n),options:p.options,seed:1,...extra});
 for(const hit of hits)s=M.recordDart(s,hit);
 return M.completeSession(s,date(n,'13'));
}
const score=(p,n,hit='S20',extra={})=>session(p,n,Array(30).fill(hit),extra);
const progress=(p,ms=match(),ss=[],asOf=date(20))=>M.followupProgress(p,ms,ss,{asOf,playerId});
const link=(p,ms,ss,sid,asOf=date(20))=>M.linkFollowup(p,ms,ss,{sessionId:sid,asOf,playerId});
test('four independent sessions measure actual high-score improvement',()=>{
 const ms=match(),ss=[];let p=create(ms);assert.equal(progress(p).next,'baseline');
 for(let i=2;i<=5;i++){ss.push(score(p,i,i===5?'T20':'S20'));p=link(p,ms,ss,'t'+i);}
 const r=progress(p,ms,ss);assert.equal(r.complete,true);assert.equal(r.baseline.value,60);assert.equal(r.retest.value,180);assert.equal(r.delta,120);assert.equal(r.darts,120);assert.equal(r.available,false);
});
test('daily spacing uses Berlin calendar, not UTC; same-day reuse blocked',()=>{
 const p=create(),s=score(p,2),q=link(p,match(),[s],s.id);
 assert.equal(progress(q,match(),[s],date(2,'23')).available,true); // midnight Berlin
 assert.equal(progress(q,match(),[s],date(2,'22')).available,false);
 const t={...score(q,2),id:'another'};
 assert.throws(()=>link(q,match(),[s,t],t.id),/Kalendertag/);
 assert.equal(progress(q,match(),[s],date(2,'22')).delta,null);
});
test('segment outcome is hits not training points',()=>{
 const ms=match([visit(40,['MISS','MISS','MISS'],0),visit(40,['D20'],40,true)]),p=create(ms);
 assert.equal(p.options.target,'D20');
 const s=session(p,2,[...Array(15).fill('D20'),...Array(15).fill('S20')]);
 const r=progress(link(p,ms,[s],s.id),ms,[s]);assert.equal(r.baseline.value,50);assert.equal(r.baseline.total,30);assert.equal(r.baseline.hits,15);
});
test('checkout outcome is successful attempts, not dart count',()=>{
 const ms=match([visit(100,['MISS','MISS','MISS'],0),visit(100,['MISS','MISS','MISS'],0),visit(100,['T20','D20'],100,true)]),p=create(ms);
 assert.equal(p.mode,'checkout-random');
 const s=session(p,2,[...Array(5).fill(['T20','D20']).flat(),...Array(15).fill('MISS')]);
 const r=progress(link(p,ms,[s],s.id),ms,[s]);assert.equal(r.baseline.value,50);assert.equal(r.baseline.total,10);assert.equal(r.baseline.darts,25);
});
test('not finished, foreign, incorrect or future sessions cannot be linked',()=>{
 const p=create(),s=score(p,2);
 assert.throws(()=>link(p,match(),[{...s,events:s.events.slice(0,1)}],s.id),/nicht abgeschlossen/);
 assert.throws(()=>link(p,match(),[{...s,playerId:'friend'}],s.id),/passt nicht/);
 assert.throws(()=>link(p,match(),[{...s,config:{rounds:9}}],s.id),/passt nicht/);
 assert.throws(()=>link(p,match(),[s],s.id,date(2,'12')),/zeitlich/);
 assert.throws(()=>link(p,match(),[s],s.id,'2026-12-01T00:00:00Z'),/zukünftiger/);
});
test('plan cannot alter recommendation, config, owner, source or creation time',()=>{
 const p=create();
 for(const bad of [{...p,config:{rounds:11}},{...p,reason:'x'},{...p,matchId:'missing'},{...p,createdAt:date(0)},{...p,playerId:'friend'}])assert.throws(()=>progress(bad));
});
test('duplicate plans and session claims rejected; unrelated records retain identity',()=>{
 const p=create(),s=score(p,2),q=link(p,match(),[s],s.id);
 assert.throws(()=>M.followupPortfolio([p,p],match(),[],{asOf:date(20),playerId}),/bereits/);
 assert.throws(()=>M.followupPortfolio([q],match(),[s],{asOf:date(20),playerId,claimed:[s.id]}),/mehrfach/);
 assert.throws(()=>progress(q,match(),[s,s]),/Doppelte/);
 assert.throws(()=>progress({...q,links:[s.id,s.id]},match(),[s]),/bereits/);
 assert.throws(()=>progress(q,match(),[]),/passt nicht/);
});
test('plan remains stable when new matches added',()=>{
 const p=create(),ms=[...match(),...match().map(x=>({...x,match:{...x.match,matchId:'new'},legs:x.legs.map(l=>({...l,legId:'new-leg',matchId:'new'}))}))];
 assert.deepEqual(progress(p,ms).plan,p);
});
test('transfer uses matched rules, actual weighted darts, first five later matches and sample limits',()=>{
 const ms=match(),p0=create(ms),ss=[];let p=p0;
 for(let i=2;i<=5;i++){ss.push(score(p,i));p=link(p,ms,ss,'t'+i);}
 const mk=(key,n,hit,mode=501)=>{const a=match(Array.from({length:10},()=>visit(501,[hit,hit,hit],hit==='S20'?60:180)))[0];a.match={...a.match,matchId:key,date:date(n),mode};a.legs[0]={...a.legs[0],legId:key,matchId:key,date:date(n),mode};return a;};
 const list=[...ms,...[1,1,1].map((n,i)=>mk('b'+i,n,'S20')),...[6,7,8,9,10,11].map((n,i)=>mk('a'+i,n,i===5?'S20':'T20')),mk('wrong',6,'S20',301),mk('during',4,'S20'),mk('future',21,'S20')];
 const r=progress(p,list,ss);assert.equal(r.transfer.before.matches,4);assert.equal(r.transfer.after.matches,5);assert.equal(r.transfer.after.average,180);assert.equal(r.transfer.after.darts,150);assert.ok(r.transfer.averageDelta>100);
 assert.equal(progress(p,[...ms,mk('only',6,'S20')],ss).transfer.averageDelta,null);
});

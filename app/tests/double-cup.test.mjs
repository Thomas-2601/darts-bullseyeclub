import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../web/double-cup.mjs';
import * as S from '../web/store.mjs';
const players=['A','B','C','D'].map(name=>({id:name,name}));
const make=(o={})=>C.createCup({id:'cup',name:'Club',players,seed:12,randomDraw:true,legs:1,createdAt:'2026-12-20T10:00:00Z',...o});
function play(db,c,row){
 const f=C.cupFixture(c,row.id);
 let a=S.newMatch({...f.options,seed:12},f.playerIds,{doubleCupId:c.id,matchId:row.id});
 for(const hit of ['T20','T20','T20','MISS','MISS','MISS','T20','T20','T20','MISS','MISS','MISS','T20','T19','D12'])a=S.matchAction(a,{type:'dart',hit});
 return S.finishMatch({...db,active:a},'2026-12-20T11:00:00Z');
}
test('real X01 matches advance bracket atomically and retain regular match statistics',()=>{
 let db={...S.fresh(),doubleCups:[make()]};let c=db.doubleCups[0];
 for(let i=0;i<8&&!C.cupView(c).finished;i++){const row=C.cupView(c).rows.find(r=>r.ready);assert.ok(row);db=play(db,c,row);db=JSON.parse(JSON.stringify(db));c=db.doubleCups[0];}
 assert.ok(C.cupView(c).finished);assert.equal(C.cupView(c).placements.length,4);assert.equal(db.matches.length,c.links.length);
 assert.equal(S.getAdaptedMatches(db).length,db.matches.length);assert.equal(db.active,null);assert.equal(db.competitions.length,0);
});
test('unfinished or wrong fixture cannot be recorded',()=>{
 const c=make(),row=C.cupView(c).rows.find(r=>r.ready),f=C.cupFixture(c,row.id),a=S.newMatch({...f.options,seed:12},f.playerIds,{doubleCupId:c.id,matchId:row.id});
 assert.throws(()=>S.finishMatch({...S.fresh(),doubleCups:[c],active:a}),/offen/);
 assert.throws(()=>C.cupFixture(c,'GF1'),/nicht spielbar/);
});
test('rejects altered draw and mismatched links, duplicate names',()=>{
 const c=make();assert.throws(()=>C.cupState({...c,seed:13}),/konfiguration/i);
 assert.throws(()=>C.cupState({...c,links:[{matchId:'fake',recordId:'fake'}]}),/protokoll/i);
 assert.throws(()=>make({players:[...players.slice(0,3),{id:'D',name:'a'}]}),/eindeutig/);
});
test('old databases without tournament list are unchanged',()=>{const d=S.fresh();assert.equal(d.doubleCups,undefined);assert.equal(S.getAdaptedMatches(d).length,0);});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
// Erzeugte Spiele: jede Aufnahme eine Liste von Feldern, Spieler wechseln sich ab
const P=h=>h==='MISS'?0:'SDT'.indexOf(h[0])*+h.slice(1)+ +h.slice(1);
function spiel(id,tag,zuege,{mode=501,end='double',bot=null,ids=['p','q']}={}){
 const rest=[mode,mode],log=[];zuege.forEach((z,v)=>{const s=v%2;z.forEach((h,i)=>{const vor=rest[s];rest[s]-=P(h);log.push({player:s,hit:{label:h},set:1,leg:1,visit:v+1,visitDart:i+1,remainingBefore:vor,remainingAfter:rest[s],points:P(h),creditedPoints:P(h),bust:false,checkout:false,seq:log.length});});});
 return {id,date:'2026-12-'+tag+'T18:00:00Z',playerIds:ids,record:{config:{mode,start:'straight',end,legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1}},players:[{name:'A',bot:null},{name:'B',bot}],log,legResults:[],winner:null}};
}
const abwechselnd=(ich,er,n)=>Array.from({length:2*n},(_,i)=>i%2?er:ich(i/2));
const schwach=i=>i%2?['S20','S1','S5']:['S20','S5','S1'],stark=i=>i%2?['T20','S20','S5']:['S20','S20','S20'];
test('Nur die eigenen Darts zählen, jeder genau einmal, Average wie im Matchbericht',()=>{
 const p=spiel('n',20,abwechselnd(stark,['S19','S19','S19'],4)),a=M.partieAuswertung(p,0),b=M.matchBericht(p.record);
 assert.equal(a.n,12);assert.equal(a.felder.reduce((n,x)=>n+x.n,0),12);assert.ok(!a.felder.some(f=>f.zahl===19));assert.equal(a.average,b.spieler[0].average);assert.equal(a.vergleich,null);
 assert.deepEqual(M.partieAuswertung(p,1).felder.map(f=>[f.zahl,f.n]),[[19,12]]);
});
test('Vergleich: nur gleiche Spielart, nur frühere Spiele, nur dieselbe Person, nie ein Computer',()=>{
 const n=spiel('n',20,abwechselnd(stark,['S19','S19','S19'],6)),alt=spiel('a',10,abwechselnd(schwach,['S1','S1','S1'],6));
 const falsch=[spiel('m',10,abwechselnd(stark,['S1'],3),{mode:301}),spiel('e',10,abwechselnd(stark,['S1'],3),{end:'straight'}),spiel('s',25,abwechselnd(stark,['S1'],3)),spiel('x',10,abwechselnd(stark,['S1'],3),{ids:['z','q']}),spiel('b',10,abwechselnd(stark,['S1','S1','S1'],3),{bot:3,ids:['z','p']})];
 const v=M.partieAuswertung(n,0,[],[...falsch,alt,n]).vergleich;assert.deepEqual([v.spiele,v.darts,v.schnitt],[1,18,26]);assert.equal(v.status,'offen','sechs Aufnahmen sind zu wenig');
 const gedreht={...alt,id:'g',playerIds:['q','p']};assert.equal(M.partieAuswertung(n,0,[],[gedreht]).vergleich.schnitt,3,'die Person kann früher an zweiter Stelle gestanden haben');
});
test('Klarer Unterschied wird genannt, normale Schwankung nicht',()=>{
 const g=f=>abwechselnd(f,['S1','S1','S1'],12),alt=[spiel('a',10,g(schwach),{mode:1001}),spiel('b',12,g(schwach),{mode:1001})],s=f=>M.partieAuswertung(spiel('n',20,g(f),{mode:1001}),0,[],alt).vergleich;
 assert.equal(s(stark).status,'besser');assert.equal(s(i=>i%2?['S1','S1','S5']:['S1','S1','S1']).status,'schlechter');assert.equal(s(i=>i===3?['S20','S20','S1']:schwach(i)).status,'gleich');
 const r=M.partieAuswertung(spiel('n',20,g(stark),{mode:1001}),0,[],alt).reihe;assert.deepEqual(r.map(x=>x.id),['a','b']);
});

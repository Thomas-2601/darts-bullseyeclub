// Getroffene Zahlen in Cricket, Killer und den übrigen Spielen: jede Spielart liefert genau die geworfenen Felder je Person
import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../web/modes.mjs';
test('Felder je Person stimmen in allen Spielarten',()=>{
 const hits=['S20','T20','D5','MISS','SB','DB','T19'];
 for(const game of Object.keys(V.GAMES)){let a=V.newMode({id:'x',game,players:[{name:'A',bot:null},{name:'B',bot:null}],playerIds:['a','b'],seed:3});const je=[[],[]];
  for(let i=0;i<60;i++){const m=V.replayMode(a);if(m.finished)break;je[m.turn].push(hits[i%7]);a=V.modeAction(a,{type:'dart',hit:hits[i%7]});}
  const m=V.replayMode(a);assert.ok(je[0].length>=20,game);assert.deepEqual([V.modeFelder(m,0),V.modeFelder(m,1)],je,game);}
});

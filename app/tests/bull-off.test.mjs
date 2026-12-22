import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../engine/src/engine/index.js';
import {adaptEngineMatch} from '../modules/src/engine-adapter.mjs';

function playRounds(m,rounds){for(let r=0;r<rounds;r++)for(let p=0;p<m.players.length;p++)for(let d=0;d<3;d++)E.throwDart(m,{num:1,mult:1});}
const mk=o=>E.createMatch({mode:501,legs:{type:'firstTo',n:2},players:[{name:'A'},{name:'B'}],seed:5,bullOffAfter:21,...o});

test('Ausbullen erst nach 21 Darts je Spieler fällig',()=>{
  const m=mk();playRounds(m,6);
  assert.equal(E.bullOffDue(m),false);assert.throws(()=>E.bullOff(m,0));
  playRounds(m,1);assert.equal(E.bullOffDue(m),true);
});
test('Ausbullen entscheidet das Leg, neues Leg beginnt, Undo geht',()=>{
  const m=mk();playRounds(m,7);
  E.bullOff(m,1);
  assert.equal(m.players[1].legsWon,1);assert.equal(m.legNo,2);assert.equal(m.legResults[0].bullOff,true);
  assert.equal(m.players[0].remaining,501);assert.equal(E.bullOffDue(m),false);
  E.undo(m);
  assert.equal(m.legNo,1);assert.equal(m.players[1].legsWon,0);assert.equal(E.bullOffDue(m),true);
});
test('Ohne Limit nie fällig; Config nur bei Limit',()=>{
  const m=E.createMatch({players:[{name:'A'},{name:'B'}],seed:1});playRounds(m,10);
  assert.equal(E.bullOffDue(m),false);assert.equal('bullOffAfter' in m.config,false);
});
test('Speichern/Laden und Statistik mit Ausbull-Leg',()=>{
  const m=mk({legs:{type:'firstTo',n:1}});playRounds(m,7);E.bullOff(m,0);
  assert.equal(m.finished,true);assert.equal(m.winner,0);
  const back=E.importJSON(E.exportJSON(m));
  assert.equal(E.exportJSON(back),E.exportJSON(m));
  const a=adaptEngineMatch(E.toRecord(m),{matchId:'m1',date:'2026-12-22T10:00:00.000Z',playerIds:['a','b']});
  assert.equal(a.legs.length,1);assert.equal(a.legs[0].players[0].won,true);
});

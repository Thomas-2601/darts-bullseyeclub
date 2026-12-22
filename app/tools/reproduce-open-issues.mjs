import {createMatch,exportMatch,importMatch,undo,currentPlayer,createBob,importBob} from '../engine/src/engine/index.js';
const cases=[];
function probe(id,fn){try{const result=fn();cases.push({id,accepted:true,result});}catch(e){cases.push({id,accepted:false,error:e.message});}}
probe('IMPORT-ORDER-OUT-OF-RANGE',()=>{const d=exportMatch(createMatch());d.order=[8,9];return currentPlayer(importMatch(d))??null;});
probe('IMPORT-INVALID-BOT',()=>{const d=exportMatch(createMatch());d.players[0].bot=99;return importMatch(d).players[0].bot;});
probe('IMPORT-INVALID-HISTORY',()=>{const d=exportMatch(createMatch());d.history=[{}];const m=importMatch(d);undo(m);return {keys:Object.keys(m)};});
probe('IMPORT-BOB-INVALID-SCORE',()=>{const d=createBob(['Solo']);d.players[0].score='invalid';return importBob(d).players[0].score;});
console.log(JSON.stringify(cases,null,2));

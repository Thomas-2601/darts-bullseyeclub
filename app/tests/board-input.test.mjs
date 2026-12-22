import test from 'node:test';
import assert from 'node:assert/strict';
import {boardHit,ORDER} from '../web/board-input.mjs';
test('bull and ring boundaries',()=>{assert.equal(boardHit(0,0),'DB');assert.equal(boardHit(0,-10),'SB');assert.equal(boardHit(0,-70),'S20');assert.equal(boardHit(0,-103),'T20');assert.equal(boardHit(0,-166),'D20');assert.equal(boardHit(0,-171),null);assert.equal(boardHit(NaN,0),null);});
test('all twenty wedges in each scoring ring',()=>{for(const [i,n] of ORDER.entries()){const a=i*Math.PI/10;for(const [r,m] of [[70,'S'],[103,'T'],[166,'D']])assert.equal(boardHit(r*Math.sin(a),-r*Math.cos(a)),m+n);}});
test('angle boundary wraps correctly around 20',()=>{const p=(a)=>boardHit(100*Math.sin(a*Math.PI/180),-100*Math.cos(a*Math.PI/180));assert.equal(p(8.9),'T20');assert.equal(p(9.1),'T1');assert.equal(p(-8.9),'T20');assert.equal(p(-9.1),'T5');});

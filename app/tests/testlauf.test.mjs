import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAN,fieldCenter,tokenAt,judge,estimateOffset,applyOffset,flipBetter,summarize} from '../web/testlauf.mjs';
test('Feldmitten liegen im eigenen Feld (y nach oben)',()=>{
 for(const t of [...PLAN,'D6','S20','SB']){const c=fieldCenter(t);assert.ok(c,t);assert.equal(tokenAt(c.x,c.y),t);}
 assert.ok(fieldCenter('T20').y>0&&fieldCenter('T3').y<0&&fieldCenter('T6').x>0&&fieldCenter('T11').x<0);
 assert.equal(fieldCenter('X'),null);
});
test('judge vergleicht Feld und Abstand',()=>{
 const c=fieldCenter('T20');
 const j=judge({hit:'T20',pos:{x:c.x+3,y:c.y+4}},'T20');assert.equal(j.ok,true);assert.ok(Math.abs(j.dist-5)<1e-9);
 assert.equal(judge({hit:'S1',pos:null},'T20').ok,false);assert.equal(judge({hit:'S1',pos:null},'T20').dist,null);
});
test('Versatz wird aus Korrekturen gelernt und angewendet',()=>{
 const mk=(dx,dy,i)=>{const a={x:10+i*7,y:50-i*9};return {reported:{x:a.x+dx,y:a.y+dy},actual:a};};
 const e=estimateOffset([0,1,2,3].map(i=>mk(6,-4,i)));
 assert.equal(e.ok,true);assert.ok(Math.abs(e.x-6)<1e-9&&Math.abs(e.y+4)<1e-9);
 const p=applyOffset({x:16,y:46},e);assert.ok(Math.abs(p.x-10)<1e-9&&Math.abs(p.y-50)<1e-9);
});
test('Zu wenig, zu uneinheitlich, zu groß oder schon passend: kein Lernen',()=>{
 const a={x:0,y:0};
 assert.equal(estimateOffset([{reported:{x:5,y:0},actual:a}]).ok,false);
 const wild=[[20,0],[-20,0],[0,20],[0,-20]].map(([x,y])=>({reported:{x,y},actual:a}));
 const w=estimateOffset(wild);assert.equal(w.ok,false);assert.match(w.reason,/nicht einheitlich/);
 const big=[0,1,2].map(()=>({reported:{x:30,y:0},actual:a}));assert.match(estimateOffset(big).reason,/zu groß/);
 const fine=[0,1,2].map(()=>({reported:{x:.5,y:0},actual:a}));const f=estimateOffset(fine);assert.equal(f.ok,false);assert.equal(f.fine,true);
});
test('Gespiegelte Höhenachse wird erkannt',()=>{
 const c=fieldCenter('T20');
 const flipped=[{target:'T20',darts:[0,1,2].map(i=>({hit:'S3',pos:{x:c.x+i,y:-c.y}}))}];
 assert.equal(flipBetter(flipped),true);
 const normal=[{target:'T20',darts:[0,1,2].map(i=>({hit:'T20',pos:{x:c.x+i,y:c.y}}))}];
 assert.equal(flipBetter(normal),false);
});
test('summarize zählt Treffer und mittleren Abstand',()=>{
 const c=fieldCenter('T20');
 const s=summarize([{target:'T20',darts:[{hit:'T20',pos:{x:c.x+4,y:c.y}},{hit:'S1',pos:{x:c.x+8,y:c.y}},{hit:'T20',pos:null}]}]);
 assert.equal(s.darts,3);assert.equal(s.ok,2);assert.ok(Math.abs(s.meanDist-6)<1e-9);
});

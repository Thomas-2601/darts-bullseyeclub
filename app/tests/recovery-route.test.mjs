import test from 'node:test';
import assert from 'node:assert/strict';
import {recoverySuggestion} from '../web/recovery-route.mjs';
import {field,outAllowed} from '../modules/src/darts.mjs';
test('preferred D16 is used if legal and missing preference falls back',()=>{
 const r=recoverySuggestion(80,2,'double','D16');assert.equal(r.available,true);assert.equal(r.route.at(-1),'D16');
 const a=recoverySuggestion(40,1,'double','D16');assert.equal(a.available,false);assert.deepEqual(a.route,['D20']);
 assert.throws(()=>recoverySuggestion(40,1,'double','T20'));
});
test('automatic and preferred routes remain valid for representative scores',()=>{
 for(const r of [2,32,40,50,62,70,80,82,99,110,121,159,170,180])for(const n of [1,2,3])for(const p of ['auto','D16','D20','DB']){
 const a=recoverySuggestion(r,n,'double',p);if(!a.route)continue;
 assert.ok(a.route.length<=n);assert.equal(a.route.reduce((k,s)=>k+field(s).points,0),r);assert.ok(outAllowed(a.route.at(-1),'double'));
 }
});

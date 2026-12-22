import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const date='2026-12-20T12:00:00Z',opts={programId:'one',playerId:'p',asOf:date};
function make(weeks=4){return M.createProgram({}, {...opts,weeks});}
function session(b,id='s',hit='T20',playerId='p'){
 let s=M.createSession(b.mode,{id,playerId,seed:1,startedAt:date,options:b.options});
 for(let i=0;i<30;i++)s=M.recordDart(s,hit);
 return M.completeSession(s,date);
}
test('4,8,12-week distinct weekday plans and identical tests',()=>{for(const n of [4,8,12]){const p=make(n);assert.equal(p.sessions.length,n*3);assert.equal(p.sessions[0].phase,'baseline');assert.equal(p.sessions.at(-1).phase,'retest');assert.deepEqual(p.sessions[0].blocks.map(b=>b.config),p.sessions.at(-1).blocks.map(b=>b.config));assert.equal(new Set(p.sessions.flatMap(s=>s.blocks.map(b=>b.id))).size,p.sessions.flatMap(s=>s.blocks).length);}});
test('reject unsupported plan length, duplicate weekdays and impossible budget',()=>{assert.throws(()=>M.createProgram({},{...opts,weeks:5}));assert.throws(()=>M.createProgram({},{...opts,days:[1,1]}));assert.throws(()=>M.createProgram({},{...opts,minutes:5}));});
test('completed training links one block without modifying original',()=>{const p=make(),b=p.sessions[0].blocks[0],s=session(b),q=M.linkProgramTraining(p,b.id,s);assert.equal(Object.keys(p.links).length,0);const r=M.programProgress(q,[s],opts);assert.equal(r.completed,1);assert.equal(r.darts,30);assert.equal(r.comparisons[0].baseline,180);assert.equal(r.comparisons[0].delta,null);});
test('reject reused training, wrong player, different configuration',()=>{const p=make(),b=p.sessions[0].blocks[0],s=session(b),q=M.linkProgramTraining(p,b.id,s);assert.throws(()=>M.linkProgramTraining(q,b.id,s));assert.throws(()=>M.linkProgramTraining(q,p.sessions.at(-1).blocks[0].id,s));assert.throws(()=>M.linkProgramTraining(p,b.id,session(b,'q','T20','other')));assert.throws(()=>M.linkProgramTraining(p,p.sessions[0].blocks[1].id,s));});
test('test comparison baseline and retest actual result, no inferred completion',()=>{const p=make(),a=p.sessions[0].blocks[0],b=p.sessions.at(-1).blocks[0],s=session(a),t={...session(b,'t','S20'),startedAt:'2026-12-21T12:00:00Z',endedAt:'2026-12-21T12:00:00Z'};const q=M.linkProgramTraining(M.linkProgramTraining(p,a.id,s),b.id,t),r=M.programProgress(q,[s,t],{...opts,asOf:'2026-12-21T12:00:00Z'});assert.equal(r.comparisons[0].delta,-120);assert.equal(r.comparisons[1].delta,null);});
test('orphaned link not scored and future records excluded',()=>{const p=make(),b=p.sessions[0].blocks[0],s=session(b),q=M.linkProgramTraining(p,b.id,s);assert.equal(M.programProgress(q,[],opts).completed,0);assert.equal(M.programProgress(q,[s],{...opts,asOf:'2026-12-20T11:00:00Z'}).completed,0);});

test('same-day retest not evidence of longer-term change',()=>{const p=make(),a=p.sessions[0].blocks[0],b=p.sessions.at(-1).blocks[0],s=session(a),t=session(b,'t','S20');const q=M.linkProgramTraining(M.linkProgramTraining(p,a.id,s),b.id,t);assert.equal(M.programProgress(q,[s,t],opts).comparisons[0].delta,null);});

import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareCaptureDraft} from '../src/bridge-contract.mjs';
import {recognize} from '../src/fusion.mjs';
import {makeViews} from '../tools/synthetic.mjs';
// Synthetic unit-test fixture shaped like a confirmed local observation; not a real measurement.
const fixture=()=>({eventId:'e1',diagnostic:{schema:'darts-tracker.recognition-diagnostic.v1',source:'measurement',at:'2026-12-21T12:00:00Z',report:recognize(makeViews({x:0,y:-103})),operatorConfirmedField:true,acceptedAsReference:true}});
const run=entries=>prepareCaptureDraft({boardId:'test-board',calibrationId:'test-cal',entries});
test('confirmed observation produces source-neutral draft, no inferred aim',()=>{const f=fixture(),before=JSON.stringify(f),r=run([f]);assert.equal(r.darts[0].hit,'T20');assert.equal(r.darts[0].target,null);assert.equal(r.darts[0].targetPosition,null);assert.equal(r.schema,'darts-tracker.camera.v1');assert.equal(JSON.stringify(f),before);});
test('demo and unconfirmed observation rejected',()=>{for(const patch of [{source:'synthetic-demo'},{operatorConfirmedField:false},{acceptedAsReference:false}]){const e=fixture();Object.assign(e.diagnostic,patch);assert.throws(()=>run([e]));}});
test('conflicts, wrong hit and near-wire decisions rejected',()=>{const e=fixture();e.diagnostic.report.field='S20';assert.throws(()=>run([e]));const f=fixture();f.diagnostic.report=recognize(makeViews({x:0,y:-99}));assert.throws(()=>run([f]));});
test('duplicate stable external event IDs rejected',()=>{assert.throws(()=>run([fixture(),fixture()]),/Doppelte/);});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createScanJournal,addScan,resolveScan,scanSummary} from '../src/scan-journal.mjs';
const at='2026-12-21T08:00:00.000Z',scene={kind:'candidate',report:{field:'T20',status:'proposal',frame:new Uint8Array(100),deviceId:'never-export'}};
const scan=l=>addScan(l,{at,source:'manual',scene});
test('discarded scan has no actual field and no images or device ID',()=>{
 const empty=createScanJournal(),l=scan(empty),r=resolveScan(l,1,{at,disposition:'discarded'});
 assert.equal(empty.entries.length,0);assert.equal(l.entries[0].disposition,'pending');assert.equal(r.entries[0].actual,null);assert.equal(scanSummary(r).discarded,1);assert.doesNotMatch(JSON.stringify(r),/frame|deviceId|never-export/);
});
test('confirmed scan links actual field and event, cannot resolve twice',()=>{
 const l=scan(createScanJournal()),r=resolveScan(l,1,{at,disposition:'accepted',actual:'S20',eventId:'id:d1'});
 assert.equal(r.entries[0].proposed,'T20');assert.equal(r.entries[0].actual,'S20');assert.throws(()=>resolveScan(r,1,{at,disposition:'discarded'}));
 assert.throws(()=>resolveScan(l,1,{at,disposition:'accepted',actual:'fake',eventId:'id'}));
});
test('empty check and motion diagnostic not scored as a dart',()=>{
 const l=addScan(createScanJournal(),{at,source:'empty-check',scene:{kind:'empty-board'}});assert.equal(scanSummary(l).observed,1);assert.throws(()=>resolveScan(l,1,{at,disposition:'accepted',actual:'MISS',eventId:'id'}));
});
test('bounded journal explicitly counts oldest discarded ledger rows',()=>{
 let l=createScanJournal();for(let i=0;i<2003;i++)l=addScan(l,{at,source:'manual',scene:{kind:'motion'}});
 assert.equal(l.entries.length,2000);assert.equal(l.entries[0].id,4);assert.equal(scanSummary(l).dropped,3);
});

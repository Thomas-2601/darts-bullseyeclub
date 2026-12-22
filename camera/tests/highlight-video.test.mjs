import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreVisit,thresholdValue,clipName,recordVisit,saveClipToFolder} from '../src/highlight-video.mjs';
function entries(hits){return hits.map((hit,i)=>({visitId:'v1',dartNo:i+1,hit}));}
test('confirmed 180, 100, bulls, misses and partial visit',()=>{
 for(const [hits,expected] of [[['T20','T20','T20'],180],[['T20','D20','MISS'],100],[['DB','SB','S20'],95],[['T20'],60]])assert.deepEqual(scoreVisit(entries(hits),'v1'),{points:expected,darts:hits.length});
 assert.equal(scoreVisit([...entries(['S1']),{visitId:'v2',dartNo:1,hit:'DB'}],'v1').points,1);
});
test('invalid field and duplicate darts rejected',()=>{assert.throws(()=>scoreVisit(entries(['T25']),'v1'));assert.throws(()=>scoreVisit([{visitId:'v1',dartNo:1,hit:'S1'},{visitId:'v1',dartNo:1,hit:'S1'}],'v1'));});
test('threshold validated including exact 100',()=>{assert.equal(thresholdValue('100'),100);assert.equal(thresholdValue(101),101);for(const n of ['',0,181,1.5,'NaN'])assert.throws(()=>thresholdValue(n));});
const data={score:140,sessionId:'test-session',visitId:'v1',mime:'video/webm;codecs=vp8',unique:'test-123',at:'2026-12-21T12:00:00.000Z'};
test('safe file names with score, date and extension',()=>{assert.match(clipName(data),/140pts-test-ses-v1-test-123\.webm$/);assert.match(clipName({...data,mime:'video/mp4'}),/\.mp4$/);assert.throws(()=>clipName({...data,sessionId:'../secret'}));assert.throws(()=>clipName({...data,mime:'text/html'}));});
function mockFolder({exists=false,fail=false}={}){const calls=[];return {calls,async getFileHandle(n,o){calls.push([n,o]);if(!o){if(exists)return {};throw new DOMException('missing','NotFoundError');}return {async createWritable(){return {async write(b){calls.push(b.size);if(fail)throw Error('disk full');},async close(){calls.push('closed');},async abort(){calls.push('aborted');}};}};}};}
test('folder save writes exact blob and closes before success',async()=>{const f=mockFolder(),name=clipName(data);assert.equal(await saveClipToFolder(f,name,new Blob(['video'])),name);assert.equal(f.calls.at(-1),'closed');assert.equal(f.calls.at(-2),5);});
test('existing file, invalid path and disk failure do not report success',async()=>{const name=clipName(data),b=new Blob(['x']),exists=mockFolder({exists:true});await assert.rejects(saveClipToFolder(exists,name,b),/vorhanden/);assert.equal(exists.calls.length,1);const f=mockFolder({fail:true});await assert.rejects(saveClipToFolder(f,name,b),/disk full/);assert.equal(f.calls.at(-1),'aborted');await assert.rejects(saveClipToFolder(f,'../x.webm',b));});
class Recorder extends EventTarget{
 static latest;static isTypeSupported(m){return m.startsWith('video/webm');}
 constructor(stream,options){super();this.mimeType=options.mimeType;this.state='inactive';Recorder.latest=this;}
 start(){this.state='recording';}
 emit(size){const e=new Event('dataavailable');e.data=new Blob([new Uint8Array(size)],{type:this.mimeType});this.dispatchEvent(e);}
 stop(){this.state='inactive';this.dispatchEvent(new Event('stop'));}
}
const stream={getAudioTracks:()=>[],getVideoTracks:()=>[{readyState:'live'}]};
test('recorder builds blob with confirmed stop and no audio',()=>{let result;const r=recordVisit(stream,{Recorder,onDone:x=>result=x});Recorder.latest.emit(10);Recorder.latest.emit(20);r.finish();assert.equal(result.blob.size,30);assert.equal(result.reason,'complete');r.finish();assert.throws(()=>recordVisit({...stream,getAudioTracks:()=>[{}]},{Recorder}));});
test('byte cap abandons invalid clip without retaining overlarge payload',()=>{let result;recordVisit(stream,{Recorder,limits:{clipMs:1000,clipBytes:20},onDone:x=>result=x});Recorder.latest.emit(15);Recorder.latest.emit(10);assert.equal(result.blob,null);assert.equal(result.reason,'byte-limit');});
test('timed clip is partial and stream end is not a full visit',async()=>{const r=await new Promise(resolve=>{recordVisit(stream,{Recorder,limits:{clipMs:15,clipBytes:20},onDone:resolve});Recorder.latest.emit(10);});assert.equal(r.reason,'duration-limit');assert.equal(r.blob.size,10);let ended;recordVisit(stream,{Recorder,onDone:r=>ended=r});Recorder.latest.emit(10);Recorder.latest.stop();assert.equal(ended.reason,'stream-ended');});

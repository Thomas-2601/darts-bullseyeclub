import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalServer} from '../tools/serve.mjs';
import http from 'node:http';
test('local server serves only allowlisted files, blocks cross-origin and writes',async t=>{
 const s=createLocalServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>s.close(r)));
 const port=s.address().port,origin='http://127.0.0.1:'+port;
 const r=await fetch(origin+'/');assert.equal(r.status,200);assert.match(await r.text(),/CAMERA LAB/);assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);
 assert.equal((await fetch(origin+'/src/fusion.mjs')).status,200);
 for(const name of ['camera-quality','technique-camera','calibration-profile','calibration-assistant','device-test','robust-recognition','scan-journal','board-geometry','evidence-set','shot-analysis','highlight-video','video-highlights','folder-preference','video-library'])assert.equal((await fetch(origin+'/src/'+name+'.mjs')).status,200);
 assert.equal((await fetch(origin+'/library')).status,200);for(const route of ['/benchmark','/benchmark.mjs','/src/recognition-benchmark.mjs'])assert.equal((await fetch(origin+route)).status,200);assert.equal((await fetch(origin+'/library.mjs')).status,200);assert.equal((await fetch(origin+'/package.json')).status,404);
 assert.equal((await fetch(origin+'/../package.json')).status,404);
 assert.equal((await fetch(origin+'/',{method:'POST'})).status,403);
 assert.equal((await fetch(origin+'/',{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
 const status=await new Promise((resolve,reject)=>http.get({host:'127.0.0.1',port,path:'/',headers:{Host:'example.invalid'}},r=>{r.resume();resolve(r.statusCode);}).on('error',reject));assert.equal(status,403);
});

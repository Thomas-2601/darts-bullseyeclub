import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalServer} from '../tools/serve.mjs';
import {parseLaunchArgs,listenLocal,explainListenError} from '../tools/launch.mjs';
test('launch default and explicit alternate port',()=>{assert.deepEqual(parseLaunchArgs([]),{port:8091,open:true});assert.deepEqual(parseLaunchArgs(['--port=8092','--no-browser']),{port:8092,open:false});});
test('launch rejects invalid port and flags',()=>{for(const args of [['--port=80'],['--port=65536'],['--port=foo'],['--port=8091','--port=8092'],['--host=0.0.0.0']])assert.throws(()=>parseLaunchArgs(args));});
test('diagnostic page only on loopback; all resources served',async t=>{const s=createLocalServer();t.after(()=>new Promise(r=>s.close(r)));const url=await listenLocal(s,0);assert.equal(s.address().address,'127.0.0.1');const res=await fetch(url);assert.equal(res.status,200);assert.match(await res.text(),/Geräte|GERÄTECHECK/);for(const route of ['/rig.mjs','/src/rig-diagnostics.mjs'])assert.equal((await fetch(new URL(route,url))).status,200);});
test('occupied port fails without stopping existing service',async t=>{const a=createLocalServer(),b=createLocalServer();t.after(()=>new Promise(r=>a.close(r)));const u=await listenLocal(a,0);await assert.rejects(listenLocal(b,a.address().port),{code:'EADDRINUSE'});assert.match(explainListenError({code:'EADDRINUSE'}),/Kein anderer Prozess/);assert.equal((await fetch(u)).status,200);});

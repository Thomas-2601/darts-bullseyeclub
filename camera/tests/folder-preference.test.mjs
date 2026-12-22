import test from 'node:test';
import assert from 'node:assert/strict';
import {createFolderStore,folderPermission,isDirectoryHandle} from '../src/folder-preference.mjs';
const h={kind:'directory',name:'Darts',getFileHandle(){},async requestPermission(){return 'granted';},async queryPermission(){return 'prompt';}};
test('folder handle validated and explicit grant only when requested',async()=>{assert.equal(isDirectoryHandle(h),true);assert.equal(isDirectoryHandle({name:'Darts'}),false);assert.equal(await folderPermission(h),'prompt');assert.equal(await folderPermission(h,{request:true}),'granted');assert.equal(await folderPermission({...h,requestPermission:async()=> 'denied'},{request:true}),'denied');});
test('unsupported folder API never implies permission',async()=>{assert.equal(await folderPermission(null),'unavailable');assert.equal(await folderPermission({...h,queryPermission:undefined}),'unavailable');await assert.rejects(createFolderStore(null).read(),/nicht unterstützt/);await assert.rejects(createFolderStore(null).write('D:/Darts'),/Browser-Ordnerfreigaben/);});
test('folder store uses transaction completion and does not resolve early',async()=>{
 const data=new Map();let completed=0,opened=0,closed=0;
 const idb={open(){const req={};queueMicrotask(()=>{req.result={objectStoreNames:{contains:()=>true},close(){closed++;},transaction(){const tx={objectStore(){const operation=fn=>{const r={};queueMicrotask(()=>{r.result=fn();completed++;tx.oncomplete();});return r;};return {get:k=>operation(()=>data.get(k)),put:(v,k)=>operation(()=>data.set(k,v)),delete:k=>operation(()=>data.delete(k))};}};return tx;}};opened++;req.onsuccess();});return req;}};
 const store=createFolderStore(idb);assert.equal(await store.read(),null);await store.write(h);assert.equal(await store.read(),h);await store.clear();assert.equal(await store.read(),null);assert.equal(completed,5);assert.equal(opened,closed);
});

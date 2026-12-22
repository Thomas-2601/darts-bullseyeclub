import test from 'node:test';
import assert from 'node:assert/strict';
import {createVideoHighlights} from '../src/video-highlights.mjs';
test('highlight controller auto-saves confirmed 100+, offers manual below-threshold, handles failure and corrections',async()=>{
 class El {constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.checked=false;this.value='';this.disabled=false;this.textContent='';}append(...a){this.children.push(...a);}replaceChildren(...a){this.children=a;}addEventListener(k,f){this.handlers[k]=f;}async click(){if(!this.disabled)return this.handlers.click?.();}removeAttribute(){}}
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new El(id));return nodes.get(id);};
 globalThis.document={getElementById:get,createElement:t=>new El(t)};
 let saved=[],fail=false,confirmCopy=true;
 const folder={name:'Darts',async getFileHandle(n,o){if(!o)throw new DOMException('missing','NotFoundError');return {async createWritable(){return {async write(){if(fail)throw Error('disk full');},async close(){saved.push(n);},async abort(){}};}};}};
 globalThis.window={confirm:()=>confirmCopy,showDirectoryPicker:async()=>folder};
 class Recorder extends EventTarget{static last;static isTypeSupported(){return true;}constructor(s,o){super();Recorder.last=this;this.mimeType=o.mimeType;this.state='inactive';}start(){this.state='recording';}stop(){this.state='inactive';const e=new Event('dataavailable');e.data=new Blob(['fixture'],{type:this.mimeType});this.dispatchEvent(e);this.dispatchEvent(new Event('stop'));}}
 globalThis.MediaRecorder=Recorder;
 get('video-threshold').value='100';get('video-camera').value='0';get('video-auto').checked=true;
 let session={sessionId:'fixture',visitNo:1,dartNo:0,phase:'ready',entries:[]};
 const api=createVideoHighlights({getSession:()=>session,getStreams:()=>[{i:0,stream:{getAudioTracks:()=>[],getVideoTracks:()=>[{readyState:'live'}]}}]});
 await get('video-folder').click();await get('video-toggle').click();assert.match(get('video-status').textContent,/Aufnahme läuft/);
 const hits=(v,ls)=>ls.map((hit,i)=>({visitId:'v'+v,dartNo:i+1,hit}));
 session={...session,dartNo:3,phase:'await-removal',entries:hits(1,['T20','D20','MISS'])};api.end('complete');
 await new Promise(r=>setImmediate(r));assert.equal(saved.length,1);assert.match(saved[0],/100pts/);
 session={...session,visitNo:2,dartNo:0,phase:'ready'};api.begin();
 session={...session,dartNo:3,phase:'await-removal',entries:[...session.entries,...hits(2,['S20','S20','S20'])]};api.end('complete');await new Promise(r=>setImmediate(r));assert.equal(saved.length,1);
 let row=get('video-clips').children[0];assert.match(row.children[0].textContent,/60 Punkte/);assert.match(row.children[0].textContent,/nicht gespeichert/);
 fail=true;await row.children[2].click();assert.match(get('video-status').textContent,/NICHT gespeichert/);assert.equal(api.hasUnsaved(),true);
 fail=false;row=get('video-clips').children[0];await row.children[2].click();assert.equal(saved.length,2);assert.match(saved[1],/60pts/);
 session={...session,entries:session.entries.map((d,i)=>i===0?{...d,hit:'S20'}:d)};api.corrected();
 const old=get('video-clips').children[1];assert.match(old.children[0].textContent,/60 Punkte/);assert.match(old.children[0].textContent,/korrigiert/);assert.equal(saved.length,2);assert.match(old.children[0].textContent,/100pts/);assert.match(old.children[0].textContent,/früheren Score/);assert.equal(old.children[2].textContent,'Weitere Kopie speichern');confirmCopy=false;await old.children[2].click();assert.equal(saved.length,2);confirmCopy=true;await old.children[2].click();assert.equal(saved.length,3);assert.match(saved[2],/60pts/);
 api.disable();
});

test('remembered directory restores only after explicit permission and can be forgotten',async()=>{
 class El {constructor(){this.children=[];this.handlers={};this.checked=false;this.value='';this.disabled=false;this.textContent='';}append(...a){this.children.push(...a);}replaceChildren(...a){this.children=a;}addEventListener(k,f){this.handlers[k]=f;}async click(){if(!this.disabled)return this.handlers.click?.();}}
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new El());return nodes.get(id);};globalThis.document={getElementById:get,createElement:()=>new El()};
 let requests=0,permission='denied';const handle={kind:'directory',name:'Highlights',getFileHandle(){},async requestPermission(){requests++;return permission;}};
 let remembered=handle;const store={read:async()=>remembered,write:async h=>{remembered=h;},clear:async()=>{remembered=null;}};
 globalThis.window={showDirectoryPicker:async()=>handle,confirm:()=>true};
 get('video-threshold').value='100';get('video-camera').value='0';
 createVideoHighlights({getSession:()=>null,getStreams:()=>[],folderStore:store});await new Promise(r=>setImmediate(r));
 assert.equal(requests,0);assert.match(get('video-remember-label').textContent,/Highlights/);assert.match(get('video-folder-label').textContent,/Kein Ordner/);
 await get('video-folder-restore').click();assert.equal(requests,1);assert.match(get('video-status').textContent,/Keine Schreibfreigabe/);
 permission='granted';await get('video-folder-restore').click();assert.equal(requests,2);assert.equal(get('video-folder-label').textContent,'Ordner: Highlights');
 await get('video-folder-clear').click();assert.equal(remembered,null);assert.match(get('video-remember-label').textContent,/Kein Ordner/);
 await get('video-folder').click();await get('video-folder-remember').click();assert.equal(remembered,handle);
});

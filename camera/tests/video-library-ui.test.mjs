import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {clipName} from '../src/highlight-video.mjs';
// Simulated DOM/media control flow. Does not decode real videos.
test('library opens saved-name files, filters, marks, compares and never writes videos',async()=>{
 class El{constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.value='';this.disabled=false;this.hidden=false;this.checked=false;this.currentTime=0;this.duration=10;}append(...a){this.children.push(...a);}replaceChildren(...a){this.children=a;}addEventListener(k,f){this.handlers[k]=f;}async click(){if(!this.disabled)return this.handlers.click?.();}pause(){}load(){}removeAttribute(){this.src='';}async play(){this.played=true;}}
 const map=new Map(),get=k=>{if(!map.has(k))map.set(k,new El(k));return map.get(k);};globalThis.document={getElementById:get,createElement:t=>new El(t)};
 globalThis.window={confirm:()=>true,addEventListener(){}};const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 get('filter').value='all';get('sort').value='newest';get('rate').value='1';get('overlay').checked=true;
 const file=score=>new File(['fixture'],clipName({score,sessionId:'fixture',visitId:'v1',mime:'video/webm',unique:'xyz',at:'2026-12-21T12:00:00.000Z'}));
 const source=(await fs.readFile(new URL('../web/library.mjs',import.meta.url),'utf8')).replace(/from '\/([^']+)'/g,(_m,p)=>"from '"+new URL('../'+p,import.meta.url).href+"'");
 await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 get('files').files=[file(100),file(180)];await get('files').handlers.change();assert.match(get('count').textContent,/2 passende/);
 get('filter').value='180';get('filter').handlers.change();assert.equal(get('clips').children.length,1);const row=get('clips').children[0];await row.children[2].children[2].click();await get('clips').children[0].children[2].children[0].click();assert.match(get('overlay-a').textContent,/180 PTS/);
 get('filter').value='all';get('filter').handlers.change();const other=get('clips').children.find(x=>x.children[0].textContent==='100 Punkte');await other.children[2].children[1].click();assert.match(get('overlay-b').textContent,/100 PTS/);
 get('rate').value='0.5';get('rate').handlers.change();assert.equal(get('player-a').playbackRate,.5);assert.equal(get('player-b').playbackRate,.5);
 get('player-a').currentTime=4;await get('sync').click();assert.equal(get('player-b').currentTime,4);await get('forward-step').click();assert.equal(get('player-b').currentTime,4.1);
 get('filter').value='favorite';get('filter').handlers.change();assert.match(get('count').textContent,/1 passende/);await get('clear-a').click();await get('clear-b').click();assert.equal(get('overlay-a').hidden,true);
});

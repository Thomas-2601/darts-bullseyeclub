// Optional development check; requires Playwright and local Chromium.
// A controlled fixture, not a verification of the actual Autodarts protocol.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import fs from 'node:fs/promises';
import {createMonitor} from './autodarts-monitor.mjs';
import {createLocalServer} from './serve.mjs';
let fake;
class Socket extends EventTarget{
 constructor(url){super();assert.equal(url,'ws://127.0.0.1:3180/api/events');fake=this;queueMicrotask(()=>this.dispatchEvent(new Event('open')));}
 close(){this.dispatchEvent(new Event('close'));}
 message(fields){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({data:{throws:fields.map(segment=>({segment}))}})}));}
}
const server=createLocalServer({monitor:createMonitor({Socket})});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({acceptDownloads:true,viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/autodarts');
 await page.locator('#connect').click();await page.waitForFunction(()=>document.querySelector('#status').textContent==='connected');
 fake.message([]);
 await page.waitForFunction(()=>Array.from(document.querySelector('#mapping').options).some(o=>o.value==='data.throws|segment'));
 assert(await page.locator('#begin').isDisabled());
 await page.locator('#mapping').selectOption('data.throws|segment');await page.locator('#target').selectOption('T20');await page.locator('#begin').click();
 await page.waitForFunction(()=>document.querySelector('#review-status').textContent.includes('Sitzung läuft'));
 fake.message(['T20','S20']);
 await page.locator('#load').click();await page.locator('#dart2').selectOption('MISS');await page.locator('#dart3').selectOption('S20');
 await page.locator('#accept').click();await page.waitForFunction(()=>document.querySelector('#totals').textContent.includes('1 Aufnahmen'));
 assert(await page.locator('#load').isDisabled());
 fake.message(['T20','S20']);await page.waitForTimeout(850);assert(await page.locator('#empty').isDisabled());
 fake.message([]);await page.locator('#empty').click();await page.waitForFunction(()=>document.querySelector('#review-status').textContent.includes('Entnahme bestätigt'));
 fake.message(['DB']);await page.locator('#load').click();await page.locator('#accept').click();await page.waitForFunction(()=>document.querySelector('#totals').textContent.includes('4 bestätigte Darts'));
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);const d=JSON.parse(await fs.readFile(await dl.path(),'utf8'));
 assert.deepEqual(d.darts.map(x=>x.hit),['T20','MISS','S20','DB']);
 assert(d.darts.every(x=>x.position===null));assert.equal(d.source,'autodarts');
 const [dl2]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);assert.deepEqual(JSON.parse(await fs.readFile(await dl2.path(),'utf8')),d);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);
 console.log('PASS Chromium: explicit mapping, empty baseline, corrected 3-dart visit, removal gate, second visit, download and identical redownload, 390px no horizontal overflow, no page errors.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}

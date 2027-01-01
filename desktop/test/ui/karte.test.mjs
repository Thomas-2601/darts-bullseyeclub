// Trefferkarte und Außenwürfe in der echten Oberfläche. Alle Daten sind künstlich.
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import {browser,pause} from './stand.mjs';
import * as H from './helfer.mjs';
import * as M from '../../../app/modules/src/index.mjs';
import {kuenstlich} from '../../../app/tests/kuenstlich.mjs';
const KEY="JSON.parse(localStorage.getItem('darts-tracker-next-v1'))",nur=process.env.NUR;
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const bild=(s,n)=>process.env.BILDER?s.bild(process.env.BILDER+'/'+n+'.png'):null;
export const ls=k=>({'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(k.wuerfe)});
test('Trefferkarte',{concurrency:3},async T=>{
 const fall=(name,fn)=>{if(!nur||name.includes(nur))return T.test(name,{timeout:90000},fn);};
 const setze=(s,sel,v)=>s.js("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");e.value="+JSON.stringify(String(v))+";e.dispatchEvent(new Event('change',{bubbles:true}));})()"),app=(s,w)=>s.warte("document.querySelector('#app').innerText.includes("+JSON.stringify(w)+")",w);
 await Promise.all([
 fall('Alle Ansichten, Filter, Abspielen und vollständiger Bildexport',async t=>{
  const k=kuenstlich({tage:28,partien:4}),letzter=k.wuerfe.at(-1);
  for(const [i,pos] of [[1,{x:11.1,y:214.6}],[2,{x:89.4,y:201.9}],[3,{x:600,y:300}]]){const s=k.training.at(-1),r=k.wuerfe.filter(w=>w.sitzung===s.id)[i];r.hit='MISS';r.pos=pos;s.events[i]={hit:'MISS'};}
  const {s}=await H.start(B,t,null,{hash:'camera',extra:{trainingSessionsV1:k.training,matches:k.matches},ls:ls(k)});void letzter;
  await app(s,'Trefferquote');await s.warte("document.querySelectorAll('.tk-p').length>300",'Punkte');await pause(700);await bild(s,'karte-alle');
  // Echte Außenwürfe bei 215 und 221 mm liegen vollständig im Bild, der extreme Dart steht als Hinweis am Rand
  const box=JSON.parse(await s.js("(()=>{const v=document.querySelector('.tk-svg').viewBox.baseVal,c=[...document.querySelectorAll('.tk-p')].map(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')]);return JSON.stringify({x:v.x,y:v.y,w:v.width,drin:c.every(([x,y])=>x>v.x&&x<v.x+v.width&&y>v.y&&y<v.y+v.height),fern:document.querySelectorAll('.tk-fern').length});})()"));
  assert.ok(box.y<-214.6&&box.w<=521,JSON.stringify(box));assert.equal(box.drin,true);assert.equal(box.fern,1);await app(s,'1 Dart liegt außerhalb dieses Ausschnitts');
  await setze(s,'[data-tk=zoom]','alles');await s.warte("document.querySelectorAll('.tk-fern').length===0&&document.querySelector('.tk-svg').viewBox.baseVal.width>=1200");
  // Export: jeder Punkt der Auswahl
  await s.js("(()=>{const o=URL.createObjectURL;window.__png=null;URL.createObjectURL=b=>{window.__png=b.size;return o.call(URL,b);};HTMLAnchorElement.prototype.click=function(){window.__name=this.download;};})()");
  await s.aktion('tk-bild');await s.warte("window.__png>20000&&window.__name?.startsWith('trefferkarte-')",'Bild');await s.warte("/Bild gespeichert: (\\d+) von \\1 Positionen/.test(document.body.innerText)",'Export vollständig');
  await setze(s,'[data-tk=zoom]','auto');await setze(s,'[data-tk=ziel]','D20');await s.warte("document.querySelectorAll('.tk-ziel').length===1");await pause(500);await bild(s,'karte-d20');
  for(const a of ['heat','ziel','gruppe','fehl','verlauf','vergleich']){await s.aktion('tk-ansicht:'+a);await pause(500);await bild(s,'karte-'+a);assert.ok(await s.js("document.querySelectorAll('.tk .tk-svg,.tk .ch').length")>0,a);if(a==='heat'){assert.equal(await s.js("document.querySelectorAll('.tk-heat path').length"),10);assert.ok((await s.text('.tk')).includes('Am dichtesten stecken deine Darts'));}}
  const zahl=()=>s.js("(()=>{const m=/Darts\\s+([\\d.]+)\\s+/.exec(document.querySelector('.tk-werte')?.innerText??'');return m?+m[1].replace('.',''):null;})()");
  await s.aktion('tk-ansicht:karte');for(const n of [10,30,50,100]){await setze(s,'[data-tk=umfang]',n);await s.warte("/Dart "+n+" von "+n+"/.test(document.querySelector('.tk-play').innerText)");assert.equal(await zahl(),n);}
  await setze(s,'[data-tk=umfang]','30');await setze(s,'[data-tk=dart]','3');await s.warte("document.querySelector('.tk-play').innerText.includes('Dart 30 von 30')");
  await setze(s,'[data-tk=art]','treffer');await s.warte("document.querySelector('.tk-werte').innerText.includes('100 %')");await s.klick('[data-action="tk-weg"]');
  await setze(s,'[data-tk=umfang]','30');await s.aktion('tk-play');await s.warte("/Dart [2-9] von 30/.test(document.querySelector('.tk-play').innerText)",'läuft');await s.aktion('tk-play');await s.klick('[data-action="tk-schritt:alle"]');await s.warte("document.querySelector('.tk-play').innerText.includes('Dart 30 von 30')");
  await s.js("document.querySelectorAll('.tk-p')[3].dispatchEvent(new MouseEvent('click',{bubbles:true}))");await s.warte("document.querySelector('.tk-wahl')");await s.aktion('tk-nummern');await s.warte("document.querySelectorAll('.tk-links .tk-nr').length>20");await pause(400);await bild(s,'karte-nummern');
  assert.deepEqual(s.fehler,[]);
 }),
 fall('Wohin zielen: Karte und Empfehlung aus der eigenen Streuung, vorher die fehlende Zahl',async t=>{
  let n=5;const r=()=>{n=n*16807%2147483647;return n/2147483647;},g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r()),training=[],wuerfe=[];
  for(let e=0;e<4;e++){const at=new Date(Date.now()-(4-e)*864e5),id='w'+e,hits=Array.from({length:60},(_,i)=>{const pos={x:28*g(),y:103+28*g()},hit=Math.hypot(pos.x,pos.y)>170?'MISS':M.fieldAtPoint({x:pos.x,y:-pos.y});wuerfe.push({id:id+':'+i,t:new Date(+at+i*3000).toISOString(),hit,pos,spieler:'ich',art:'training',sitzung:id,spiel:'segment',nr:i+1});return {hit};});
   training.push(M.completeSession({...M.createSession('segment',{id,playerId:'ich',startedAt:at.toISOString(),options:{target:'T20',limit:60}}),events:hits},new Date(+at+3e5).toISOString()));}
  const {s}=await H.start(B,t,null,{hash:'camera',extra:{trainingSessionsV1:training},ls:ls({wuerfe})});await app(s,'Trefferquote');await s.aktion('tk-ansicht:wohin');await app(s,'Gerechnet, nicht geworfen');await app(s,'aus 240 Darts in 4 Einheiten');
  assert.equal(await s.js("document.querySelectorAll('.tk-heat path').length"),10);assert.equal(await s.js("document.querySelectorAll('.tk-best').length"),1);await pause(500);await bild(s,'karte-wohin');
  await setze(s,'[data-tk=umfang]','50');await app(s,'es fehlen also noch 10');await s.aktion('tk-ansicht:karte');await app(s,'50 von 50 Positionen');assert.deepEqual(s.fehler,[]);
 }),
 fall('Training auf D20 mit M20, M5, Position ohne Namen und Fehlwurf ohne Position, dann Neustart',async t=>{
  const {a,s}=await H.start(B,t,null,{hash:'training'});
  await s.js("(()=>{const d="+KEY+";d.active={kind:'training',session:{schemaVersion:1,id:'aus1',playerId:'ich',mode:'segment',seed:1,startedAt:new Date().toISOString(),config:{target:'D20',limit:9},events:[]}};localStorage.setItem('darts-tracker-next-v1',JSON.stringify(d));location.hash='active';})()");await s.neuLaden();
  const seg=(name,num,x,y)=>({segmentName:name,segmentNumber:num,bed:'outside',multiplier:0,bouncer:false,...(x==null?{}:{coordsX:x/170,coordsY:y/170})});
  const eins=[seg('M20',20,2,214),seg('M5',5,-58,178),seg('Outside',0,58,178)];for(let i=1;i<=3;i++){await a.board(eins.slice(0,i));await s.warte(KEY+".active.session.events.length==="+i);}
  await a.board([]);await pause(900);await a.board([seg('Outside',0)]);await s.warte(KEY+".active.session.events.length===4");
  await s.warte("document.querySelector('.tk-voll')?.innerText.includes('4 Darts gewertet, 3 mit Position')",'Vollständigkeit');assert.equal(await s.js("document.querySelectorAll('.tk-p').length"),3);
  assert.equal(await s.js("(()=>{const v=document.querySelector('.tk-svg').viewBox.baseVal;return [...document.querySelectorAll('.tk-p')].every(e=>+e.getAttribute('cy')>v.y);})()"),true,'nichts abgeschnitten');
  await s.neuLaden();await s.warte("document.querySelectorAll('.tk-p').length===3",'nach Neustart alle Punkte');await s.js("document.querySelector('.tk-voll').open=true");await pause(600);await bild(s,'karte-training');
  const voll=await s.text('.tk-voll');for(const w of [/Außenwürfe mit Sektor\s*3/,/Außenwürfe ohne Sektor\s*1/,/Ohne Position\s*1/,/Von Hand ergänzt\s*0/])assert.match(voll,w);
  assert.deepEqual(s.fehler,[]);
 }),
 ]);
});

// Echte Oberfläche von der simulierten Autodarts-Antwort über HTTP bis zum gezeichneten Stand. Start: npm run test:ui
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../../app/web/store.mjs';
import * as M from '../../../app/modules/src/index.mjs';
import * as V from '../../../app/web/modes.mjs';
import {app,browser,pause} from './stand.mjs';
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const mensch=name=>({name,bot:null});
export const match=(o={},ids=['ich','v'],players=[mensch('Anna'),mensch('Ben')])=>S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players,seed:7,...o},ids);
const stand=(active,x={})=>({...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'}],active,...x});
async function start(t,active,{extra={},hash='active',ls={}}={}){
 const a=await app(),k=await B.kontext(),s=await k.seite();
 t.after(async()=>{await s.zu().catch(()=>{});await a.zu();});
 await s.ruf('Page.navigate',{url:a.url+'style.css'});await s.warte("location.pathname.endsWith('style.css')&&document.readyState==='complete'");
 await s.js(`(()=>{localStorage.clear();localStorage.setItem(${JSON.stringify(S.KEY)},${JSON.stringify(JSON.stringify(stand(active,extra)))});localStorage.setItem('bullseyeclub.welcomed','1');for(const [k,v] of Object.entries(${JSON.stringify(ls)}))localStorage.setItem(k,v);})()`);
 await s.lade(a.url+'#'+hash);await s.warte("document.querySelector('#topinfo').innerText.includes('Verbunden')",'Autodarts verbunden');
 return {a,s,k,rest:()=>s.js("[...document.querySelectorAll('.scoreboard .big')].map(e=>+e.innerText)"),punkte:(...r)=>s.warte(`JSON.stringify([...document.querySelectorAll('.scoreboard .big')].map(e=>+e.innerText))===${JSON.stringify(JSON.stringify(r))}`,'Stand '+r)};
}
const nebeneinander={concurrency:6};
test('Oberfläche',nebeneinander,async t=>{
 const teile=[];const fall=(name,fn)=>teile.push(t.test(name,{timeout:45000},fn));
 fall('Wurf kommt an, wird gezeichnet, überlebt Neuladen und liegt im Archiv',async t=>{
  const {a,s,punkte}=await start(t,match());
  await a.board(['T20']);await punkte(441,501);await a.board(['T20','S5','D16']);await punkte(404,501);
  await a.board([],'Takeout');await a.board(['T19']);await punkte(404,444);
  await s.neuLaden();await punkte(404,444);await pause(700);await punkte(404,444);
  const rows=await s.js("new Promise(r=>{const o=indexedDB.open('bullseyeclub-wuerfe');o.onsuccess=()=>{const q=o.result.transaction('wuerfe').objectStore('wuerfe').getAll();q.onsuccess=()=>r(q.result);};})");
  assert.deepEqual(rows.sort((x,y)=>x.t.localeCompare(y.t)||x.dart-y.dart).map(r=>[r.hit,r.spieler,r.art]),[['T20','ich','match'],['S5','ich','match'],['D16','ich','match'],['T19','v','match']]);
  assert.deepEqual(s.fehler,[]);
 });
 fall('Unklarer Ausfall: Klärung sichtbar, Stand unverändert, Neuladen, Doppelklick, richtige Zuordnung',async t=>{
  const {a,s,punkte}=await start(t,match());
  await a.board(['T20']);await punkte(441,501);await a.trenne(2800);a.verbinde();await a.board(['S19','S5']);
  await s.warte("document.querySelector('.klaerung h2')?.innerText.includes('Anna')",'Klärung mit Spieler');await punkte(441,501);
  const text=await s.text('#klaerung');for(const w of ['T20','S19','441','Neue Aufnahme übernehmen','Manuell klären'])assert.ok(text.includes(w),w+' fehlt in: '+text);
  assert.ok((await s.text('#topinfo')).includes('Aufnahme prüfen'));
  await s.js("location.hash='stats'");await s.warte("document.querySelector('#klaerung').innerText.includes('Jetzt klären')");
  await s.neuLaden();await s.js("location.hash='active'");await s.warte("!!document.querySelector('[data-action=\"kl:neue-aufnahme\"]')");
  await s.js("(()=>{const b=document.querySelector('[data-action=\"kl:neue-aufnahme\"]');b.click();b.click();})()");
  await punkte(441,477);await s.warte("!document.querySelector('.klaerung')");assert.deepEqual(s.fehler,[]);
 });
 fall('Zu früh gezogen: fehlenden Dart nachtragen, Auswahl ändert die Vorschau',async t=>{
  const {a,s,punkte}=await start(t,match());
  await a.board(['T20','S5']);await punkte(436,501);await a.board([]);await s.warte("!!document.querySelector('#kl-feld-0')");
  await s.js("(()=>{const e=document.querySelector('#kl-feld-0');e.focus();e.value='D16';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await s.warte("document.querySelector('#klaerung').innerText.includes('436 → 404')",'Vorschau');assert.equal(await s.js("document.activeElement.id"),'kl-feld-0','Fokus bleibt');
  await s.aktion('kl:uebernehmen');await punkte(404,501);
 });
 fall('Andere Seite offen: Würfe und Computerzug laufen weiter, Formular bleibt unberührt',async t=>{
  const {a,s}=await start(t,match({},['ich','bot:3'],[mensch('Anna'),{name:'CPU',bot:3}]));
  await s.js("location.hash='players'");await pause(200);await s.js("(()=>{const e=document.createElement('input');e.id='probe';e.value='halb getippt';document.querySelector('#app').append(e);e.focus();})()");
  await a.board(['T20','S5','S1']);
  await s.warte("(()=>{const x=JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions;return x.filter(a=>a.type==='dart').length===3&&x.some(a=>a.type==='bot');})()",'Computer hat geworfen');
  await a.board([]);await a.board(['T20']);await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions.filter(a=>a.type==='dart').length===4");
  assert.equal(await s.js("document.querySelector('#probe')?.value"),'halb getippt');assert.equal(await s.js("document.activeElement.id"),'probe');
 });
 fall('Pause: Würfe zählen nicht, danach geht es weiter',async t=>{
  const {a,s,punkte}=await start(t,match());await a.board(['T20']);await punkte(441,501);
  await s.aktion('pause');await s.warte("document.querySelector('#klaerung').innerText.includes('pausiert')");await a.board(['T20','T20']);await pause(1300);
  await s.aktion('weiter');await punkte(441,501);await a.board(['T20','T20','S5']);await punkte(436,501);
 });
 fall('Training: Treffer zählen, Korrektur in Autodarts wirkt, Zurück bleibt zurück',async t=>{
  const {a,s}=await start(t,{kind:'training',session:M.createSession('segment',{id:'t1',playerId:'ich',startedAt:'2026-12-27T10:00:00Z',options:{target:'D20',limit:30}})});
  const ev="JSON.stringify(JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.session.events.map(e=>e.hit))";
  await a.board(['S20']);await s.warte(ev+"==='[\"S20\"]'");await a.board(['D20']);await s.warte(ev+"==='[\"D20\"]'",'Korrektur');
  await a.board(['D20','S5']);await s.warte(ev+"==='[\"D20\",\"S5\"]'");await s.aktion('undo');await s.warte(ev+"==='[\"D20\"]'");await pause(700);assert.equal(await s.js(ev),'["D20"]');
 });
 fall('Handeingabe im Ausfall, dann meldet Autodarts denselben Dart: zählt einmal',async t=>{
  const {a,s,punkte}=await start(t,match());await a.board([]);await a.trenne(500);await s.warte("document.querySelector('#topinfo').innerText.includes('wiederhergestellt')");
  assert.match(await s.text('.ad-badge'),/unterbrochen/);await s.aktion('mult:T');await s.aktion('hit:T20');await punkte(441,501);
  a.setze(['T20']);a.verbinde();await a.board(['T20']);await pause(900);
  const k=await s.text('#klaerung');if(k)assert.match(k,/Aufnahme prüfen/);await punkte(441,501);
 });
 fall('Zweites Fenster schreibt nicht mit, übernimmt nach dem Schließen',async t=>{
  const {a,s,k,punkte}=await start(t,match());const zwei=await k.seite(a.url+'#active');await a.board(['T20']);await punkte(441,501);
  assert.equal(await s.js("document.querySelector('#app').innerText.includes('Speicher kann nicht')"),false);
  await s.zu();await zwei.neuLaden();await a.board(['T20','S5']);await zwei.warte("document.querySelector('.scoreboard .big')?.innerText==='436'",'zweites Fenster übernimmt');
 });
 fall('Altbestand: 20.000 alte IDs und alte Wurfliste werden übernommen, nichts gesperrt',async t=>{
  const alt=Array.from({length:300},(_,i)=>({id:'ad-'+i+'-x',t:new Date(1.76e12+i*1000).toISOString(),seq:i,hit:'S20',pos:{x:1,y:130},spieler:'ich'}));
  const {a,s,punkte}=await start(t,match(),{extra:{liveCameraConsumed:Array.from({length:20000},(_,i)=>JSON.stringify(['autodarts','a'+(i>>9)+':'+(i%512+1)]))},ls:{'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(alt)}});
  await a.board(['T20']);await punkte(441,501);
  const n=await s.js("new Promise(r=>{const o=indexedDB.open('bullseyeclub-wuerfe');o.onsuccess=()=>{const q=o.result.transaction('wuerfe').objectStore('wuerfe').count();q.onsuccess=()=>r(q.result);};})");assert.equal(n,301);
  assert.equal(await s.js("JSON.parse(localStorage.getItem('bullseyeclub.autodartsWuerfe.v1')).length"),300,'alter Speicher unverändert');
 });
 fall('Alle Spielarten zeigen den Wurf aus Autodarts',async t=>{
  const {a,s}=await start(t,null,{hash:'home'});
  for(const game of ['cricket-standard','shootout170','atc-standard','killer','halveit']){
   await a.board([]);const m=V.newMode({id:'m-'+game,game,players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','v'],seed:5});
   await s.js(`(()=>{const d=JSON.parse(localStorage.getItem('darts-tracker-next-v1'));d.active=${JSON.stringify(m)};localStorage.setItem('darts-tracker-next-v1',JSON.stringify(d));location.hash='active';})()`);await s.neuLaden();await pause(400);
   await a.board(['S5']);await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.actions.length===1",game);
  }
  assert.deepEqual(s.fehler,[]);
 });
 fall('Laufzeit vom Abruf bis zur Anzeige: Messung an 60 simulierten Würfen',async t=>{
  const {a,s}=await start(t,{kind:'training',session:M.createSession('segment',{id:'t2',playerId:'ich',startedAt:'2026-12-27T10:00:00Z',options:{target:'T20',limit:90}})});
  for(let i=0;i<20;i++){for(let d=1;d<=3;d++){a.setze(Array.from({length:d},()=>'T20'));await pause(170+(i*37+d*53)%140);}a.setze([]);await pause(200);}
  await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.session.events.length===60",'60 Würfe',12000);await pause(200);
  const b=await s.js("window.__bullseyeMessung()");t.diagnostic(JSON.stringify(b.abschnitte.map(x=>[x.key,x.n,x.fehlend,x.median,x.p95,x.max])));
  const g=b.abschnitte.at(-1);assert.equal(g.n,60);assert.ok(g.p95<1000,'p95 '+g.p95);
 });
 fall('Menü: alle Ziele per Tastatur, Zustand je Profil, Fortsetzen, Schnellzugriff, nichts verdeckt',async t=>{
  const {s}=await start(t,null,{hash:'home'});
  const sichtbar=p=>s.js(`!!document.querySelector('#nav [data-nav="${p}"]')?.offsetParent`);
  assert.equal(await sichtbar('live'),false);
  await s.js("document.querySelector('[data-action=\"menue:system\"]').focus()");
  for(const type of ['keyDown','keyUp'])await s.ruf('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':undefined});
  await s.warte("document.querySelector('[data-action=\"menue:system\"]').getAttribute('aria-expanded')==='true'");assert.equal(await sichtbar('live'),true);
  assert.equal(await s.js("document.activeElement.dataset.action"),'menue:system','Fokus bleibt auf der Überschrift');
  await s.neuLaden();assert.equal(await sichtbar('live'),true,'Auswahl gespeichert');
  for(const p of ['home','play','sparring','cups','wm','club','training','program','checkout','recovery','exam','know','level','stats','camera','career','development','equipment','players','settings','live','connections','kamera','testlauf','help','handbuch','more','lab','lablong','kameratest']){
   await s.js("location.hash="+JSON.stringify(p));await s.warte("document.body.dataset.page==="+JSON.stringify(p),p);await pause(30);
   assert.ok((await s.text('#app h1')).length>1,p+' ohne Überschrift');assert.ok(!(await s.text('#app')).includes('Ansicht nicht verfügbar'),p);
   if(!['more','lab','lablong','kameratest'].includes(p))assert.equal(await sichtbar(p),true,p+' im Menü sichtbar');
  }
  await s.js("location.hash='home'");await s.klick('.schnell-wahl summary');await s.klick('[data-schnell="wm"]');await s.warte("!!document.querySelector('.schnell [data-nav=\"wm\"]')");
  await s.aktion('heute-start');await s.warte("document.body.dataset.page==='active'");await s.js("location.hash='stats'");await s.klick('#nav [data-nav="active"]');await s.warte("document.body.dataset.page==='active'");
  await s.groesse(700,800);await s.js("location.hash='home'");await s.klick('.nav-toggle');await s.warte("document.body.classList.contains('menue-offen')");await pause(150);
  await s.klick('#nav [data-nav="stats"]');await s.warte("document.body.dataset.page==='stats'&&!document.body.classList.contains('menue-offen')");
  await s.klick('.nav-toggle');for(const type of ['keyDown','keyUp'])await s.ruf('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await s.warte("!document.body.classList.contains('menue-offen')");
  assert.deepEqual(s.fehler,[]);
 });
 fall('Training: Autodarts-Würfe auf D16, Abschluss, Kennzahlen mit Streuung, Plan passt sich an, Neuladen',async t=>{
  // Vier erfundene Einheiten auf D16 mit 10 %, Ziel 30 %: belegter Schwerpunkt. Danach eine echte Planaufgabe über Autodarts.
  const jetzt=Date.now(),opt={playerId:'ich',asOf:new Date(jetzt).toISOString()},training=[9,7,5,3].map((d,n)=>{const start=new Date(jetzt-d*864e5).toISOString();return M.completeSession({...M.createSession('segment',{id:'e'+n,playerId:'ich',startedAt:start,options:{target:'D16',limit:30}}),events:Array.from({length:30},(_,i)=>({hit:i%10?'S16':'D16'}))},new Date(jetzt-d*864e5+3e5).toISOString());});
  const wt=(new Date(M.calendarDay(opt.asOf)+'T00:00:00Z').getUTCDay()||7),plan=M.createProgram({training},{...opt,programId:'pl',weeks:4,days:[1,2,3,4,5,6,7],minutes:15,dynamisch:true,ziele:{'feld|D16':30}});
  // Eingangstest überspringen: der Test beginnt an einem Entwicklungstag
  plan.sessions=plan.sessions.map(x=>x.phase==='baseline'?{...x,phase:'development',blocks:plan.sessions.find(y=>y.phase==='development').blocks.map((b,j)=>({...b,id:x.day+':'+j}))}:x);assert.ok(wt);
  const {a,s}=await start(t,null,{hash:'training',extra:{trainingSessionsV1:training,trainingPrograms:[plan],uebungsziele:{ich:{'feld|D16':30}}}});
  await s.warte("document.querySelector('#app').innerText.includes('Schwerpunkt D16')",'Schwerpunkt');assert.ok((await s.text('#app')).includes('12 von 120'));
  await s.klick('.warum summary');assert.ok((await s.text('.warum')).includes('Dein Ziel liegt bei 30 %'));
  await s.klick('[data-action^="plan-start:"]');await s.warte("document.body.dataset.page==='active'");
  const n=plan.sessions[0].blocks[0].options.limit;assert.equal(n%3,0);
  for(let i=0;i<n/3;i++){await a.board(['D16','D16','S16'].map((x,j)=>({segment:{name:x},coords:{x:-140+j*3+i%2,y:-90}})));await a.board([],'Takeout');}
  await s.warte("JSON.parse(localStorage.getItem('darts-tracker-next-v1')).active.session.events.length==="+n,'alle Darts gezählt',15000);await pause(700);
  await s.aktion('finish-training');await s.warte("document.querySelector('#app').innerText.includes('Einheit beendet: D16')",'Abschluss');
  const text=await s.text('#app');for(const w of [n*2/3+' von '+n,'Was lief gut?','Was bleibt offen?','Nächste Einheit'])assert.ok(text.includes(w),w);
  const db=await s.db();assert.equal(Object.keys(db.trainingPrograms[0].links).length,1);assert.notEqual(db.trainingPrograms[0].basis,plan.basis);assert.equal(db.trainingSessionsV1.length,5);
  await s.js("location.hash='training'");await s.warte("/\\d+ mm/.test(document.querySelector('.uebung .kz')?.innerText??'')",'Streuung in mm');assert.ok((await s.text('.uebung .kz')).includes(n+' von '+(120+n)+' Positionen'));
  // Anheften, tauschen, neu laden: Auswahl bleibt
  await s.js("location.hash='program'");await s.js("document.querySelectorAll('.plan-tag')[2].open=true");
  await s.js("document.querySelectorAll('.plan-tag')[2].querySelector('[data-action^=\"plan-fest:\"]').click()");await s.warte("document.querySelector('[aria-pressed=\"true\"]')?.dataset.action.startsWith('plan-fest:')",'angeheftet');
  await s.js("(()=>{const e=document.querySelectorAll('.plan-tag')[2].querySelectorAll('[data-tausch]')[1];e.value='m:bobs-27';e.dispatchEvent(new Event('change',{bubbles:true}));})()");await s.warte("document.querySelector('#app').innerText.includes(\"Bob's 27\")",'getauscht');
  const vor=(await s.db()).trainingPrograms;await s.neuLaden();assert.deepEqual((await s.db()).trainingPrograms,vor);
  await s.klick('[data-action="plan-pause:pl"]');await s.warte("document.querySelector('#app').innerText.includes('Pausiert seit')");await s.klick('[data-action="plan-weiter:pl"]');await s.warte("!document.querySelector('#app').innerText.includes('Pausiert seit')");
  assert.deepEqual(s.fehler,[]);
 });
 await Promise.all(teile);
});

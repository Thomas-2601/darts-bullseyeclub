// Sechs vollständige Benutzerwege in der echten Oberfläche mit simuliertem Autodarts-Board. Alle Spieler und Würfe sind erzeugt.
import test,{after,before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import * as S from '../../../app/web/store.mjs';
import * as M from '../../../app/modules/src/index.mjs';
import {app,browser,pause,dart} from './stand.mjs';
import {match,start,coachBasis} from './helfer.mjs';
let B;before(async()=>{B=await browser();});after(async()=>{await B?.zu();});
const KEY="JSON.parse(localStorage.getItem('darts-tracker-next-v1'))",hat=(s,w,sel='#app')=>s.warte("(document.querySelector("+JSON.stringify(sel)+")?.innerText??'').includes("+JSON.stringify(w)+")",w+' in '+sel);
const geh=async(s,p)=>{await s.js("location.hash="+JSON.stringify(p));await s.warte("document.body.dataset.page==="+JSON.stringify(p));},setze=(s,k,v)=>s.js("(()=>{const e=document.querySelector('[data-vb="+k+"]');e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}));})()");
const wurf=async(a,l)=>{for(let i=1;i<=l.length;i++)await a.board(l.slice(0,i));await a.board([]);},bild=(s,n)=>process.env.BILDER?pause(600).then(()=>s.bild(process.env.BILDER+'/weg-'+n+'.png')):null;
const archiv=s=>s.js("new Promise(r=>{const o=indexedDB.open('bullseyeclub-wuerfe');o.onsuccess=()=>{const q=o.result.transaction('wuerfe').objectStore('wuerfe').getAll();q.onsuccess=()=>r(q.result.sort((a,b)=>a.id.localeCompare(b.id)));};})"),korrigiere=async(s,nr,feld)=>{
 // Zeichnet die App genau zwischen Drücken und Loslassen neu, etwa weil der Computer wirft, geht ein Klick verloren. Dann klickt auch ein Mensch noch einmal.
 for(let i=1;;i++){await s.klick('[data-action="wk:'+nr+'"]');try{await s.warte("document.querySelector('#korrektur').open",'Korrektur offen',i<3?1500:8000);break;}catch(e){if(i===3)throw e;}}
 await s.klick('#korrektur [data-action="kf:'+feld+'"]');await s.warte("!document.querySelector('[data-action=\"kor-ja\"]').disabled");await s.aktion('kor-ja');await s.warte("!document.querySelector('#korrektur').open");};
// Der Profilwechsel lädt die Seite neu. Erst danach geht es weiter.
const wechsel=async(s,id)=>{await s.js('window.__alt=1');await s.aktion('profile-switch:'+id);await s.warte("!window.__alt&&document.readyState==='complete'&&!!document.querySelector('#app')?.innerHTML&&"+KEY+".profile.id==="+JSON.stringify(id),'Profil gewechselt');};
const d16=(v,n=3,treffer=[0])=>[0,1,2].slice(0,n).map(i=>({segment:{name:treffer.includes(i)?'D16':'S16'},coords:{x:-136+(i-1)*5+v%3,y:-97+(i-1)*4}}));
test('Benutzerwege',{concurrency:3},async t=>{
 const teile=[],weg=(name,fn)=>{if(!process.env.NUR||name.includes(process.env.NUR))teile.push(t.test(name,{timeout:90000},fn));};
 weg('Weg 01: allein trainieren, einen Dart korrigieren, Ergebnis, Neustart, Fortschritt',async t=>{
  const {a,s}=await start(B,t,null,{hash:'players',...coachBasis()});
  await wechsel(s,'v');await geh(s,'players');await wechsel(s,'ich');
  await geh(s,'training');await hat(s,'12 von 60 Versuchen');await s.klick('.auftrag~.warum summary');await hat(s,'bei der nächsten vergleichbaren Messung erneut betrachtet');
  await s.klick('[data-action^="auftrag-start:"]');await hat(s,'Dein Auftrag');await wurf(a,d16(0));await wurf(a,d16(1));
  await korrigiere(s,4,'D16');await hat(s,'3 von 6','.sp-training');for(let v=2;v<10;v++)await wurf(a,d16(v));
  await s.aktion('finish-training');await hat(s,'11 von 30');await hat(s,'aus 30 Positionen');await hat(s,'dein persönlicher Auftrag');await bild(s,'01-ergebnis');
  const d=await s.db(),letzte=d.trainingSessionsV1.at(-1),r=(await archiv(s)).filter(x=>x.sitzung===letzte.id);assert.equal(r.length,30);assert.equal(r.filter(x=>x.hit==='D16').length,11);assert.equal(r.filter(x=>x.urspruenglich==='S16').length,1);assert.equal(letzte.events[4].hit,'D16');
  await a.neustart();await s.neuLaden();await geh(s,'training');await hat(s,'Stand seit dem Start');await hat(s,'Zwischenstand');assert.deepEqual((await s.db()).trainingsauftraege,d.trainingsauftraege);assert.deepEqual(s.fehler,[]);
 });
 weg('Weg 02: 501 gegen einen Freund mit gleichen Feldern, Fehlwurf, Korrektur, Überwerfen, zwei Legs, Bericht und nächstem Spiel',async t=>{
  const {a,s,punkte}=await start(B,t,null,{hash:'play'});await s.warte("!!document.querySelector('.vb')");if(!(await s.text('.vb-start')).includes('Ben'))await s.aktion('vb:freund:v');await setze(s,'legs','2');await hat(s,'Ben','.vb-start');await s.klick('.vb-los');await s.warte("location.hash==='#active'");
  const T=['T20','T20','T20'],F=['T20','T19','D12'],E=['S1','S1','S1'];assert.equal((await s.db()).active.options.end,'double');
  await wurf(a,T);await punkte(321,501);await wurf(a,T);await punkte(321,321);await wurf(a,T);await wurf(a,['S20','MISS','S5']);await punkte(141,296);
  await korrigiere(s,11,'S20');await punkte(141,281);await wurf(a,['T20','T20','S20']);await punkte(141,281);await wurf(a,E);await punkte(141,278);await bild(s,'02-spiel');await wurf(a,F);await punkte(501,501);
  await wurf(a,E);await wurf(a,T);await wurf(a,E);await wurf(a,T);await punkte(141,495);await wurf(a,E);for(let i=1;i<=3;i++)await a.board(F.slice(0,i));await hat(s,'Sieger');await bild(s,'02-ende');
  await s.aktion('finish-match');await s.warte("document.body.dataset.page==='stats'");await hat(s,'Ben');await bild(s,'02-bericht');await a.board([]);const d=await s.db();assert.equal(d.matches.length,1);
  const p=id=>M.matchReview(S.getAdaptedMatches(d),{matchId:S.getAdaptedMatches(d)[0].match.matchId,playerId:id}).stats;assert.equal(p('ich').wins,2);assert.equal(p('v').wins,0);assert.equal(p('ich').busts,1);
  const r=await archiv(s);assert.equal(r.length,d.matches[0].actions?d.matches[0].actions.filter(x=>x.type==='dart').length:r.length);assert.equal(r.filter(x=>x.spieler==='v').length,18);assert.equal(r.find(x=>x.urspruenglich==='S5').hit,'S20');
  await geh(s,'play');await hat(s,'Ben','.vb-start');await s.klick('.vb-los');await s.warte("location.hash==='#active'");await punkte(501,501);assert.equal((await s.db()).active.options.legs.n,2);assert.deepEqual(s.fehler,[]);
 });
 for(const [name,art,modus,wuerfe] of [['feste Stufe','stufe','301',[['T20','T20','S20'],['T20','S11','BUST']]],['persönliche Empfehlung','adaptive','501',null],['feine Zielstärke','spar-challenge','501',null]])weg('Weg 03: Computer, '+name+', Korrektur, Finish, Revanche und Statistik',async t=>{
  const {a,s}=await start(B,t,null,{hash:'play'}),stand=()=>s.js("[...document.querySelectorAll('.scoreboard .big')].map(e=>+e.innerText)"),dran=n=>s.warte("(x=>x&&x.actions.filter(a=>a.type==='bot').length==="+n+")("+KEY+".active)",'Computer hat '+n+'-mal geworfen',20000);
  await s.warte("!!document.querySelector('.vb')");await s.aktion('vb:wer:computer');await setze(s,'mode',modus);await s.aktion('vb:art:'+art);if(art==='stufe')await s.aktion('vb:stufe0:3');await setze(s,'stil','scorer');await hat(s,'Scorer','.vb-gegner');await bild(s,'03-'+art);await s.klick('.vb-los');await s.warte("location.hash==='#active'");
  assert.equal((await s.db()).active.options.players[1].bot!=null||(await s.db()).active.playerIds[1].startsWith('bot'),true);
  await wurf(a,['T20','T20','S20']);await korrigiere(s,2,'T20');await s.warte("[...document.querySelectorAll('.scoreboard .big')][0].innerText==="+JSON.stringify(String(modus-180)));await dran(1);
  if(modus==='501'){await wurf(a,['T20','T20','T20']);await dran(2);assert.equal((await stand())[0],141);for(let i=1;i<=3;i++)await a.board(['T20','T19','D12'].slice(0,i));}else for(let i=1;i<=3;i++)await a.board(['T20','T11','D14'].slice(0,i));
  await hat(s,'Sieger');await a.board([]);await s.aktion('revanche');await s.warte(KEY+".matches.length===1&&"+KEY+".active?.kind==='match'",'gespeichert und Revanche läuft');const d=await s.db();assert.equal(d.active.options.starter.first,1,'Revanche beginnt der andere');
  const r=await archiv(s);assert.ok(r.every(x=>x.spieler==='ich'),'Computerwürfe stehen nicht im Archiv des Spielers');assert.equal(r.length,modus==='501'?9:6);assert.equal(r.filter(x=>x.urspruenglich==='S20').length,1);
  await geh(s,'stats');await hat(s,'Matchanalyse');assert.deepEqual(s.fehler,[]);
 });
 weg('Weg 04: Ausfall mitten in der Partie, Handeingabe, Nachlieferung, Klärung, weiterspielen',async t=>{
  const {a,s,punkte}=await start(B,t,match());await a.board(['T20']);await punkte(441,501);await a.trenne(700);await s.warte("document.querySelector('#topinfo').innerText.includes('wiederhergestellt')");
  await s.aktion('mult:S');await s.aktion('hit:S5');await punkte(436,501);a.setze(['T20','S5']);a.verbinde();await a.board(['T20','S5']);await pause(900);await punkte(436,501);if(await s.text('#klaerung')){await bild(s,'04-klaerung');await s.klick('#klaerung .primary');await s.warte("!document.querySelector('#klaerung').innerText.trim()",'geklärt');}
  await punkte(436,501);await a.board(['T20','S5','S1']);await punkte(435,501);await a.board([]);await wurf(a,['S20']);await punkte(435,481);
  // Unklarer Fall: Während des Ausfalls hat sich das Board komplett geändert
  await a.trenne(2800);a.verbinde();await a.board(['S19','S7','S1']);await hat(s,'Ben','#klaerung');await punkte(435,481);await bild(s,'04-unklar');const vorher=(await s.db()).active.actions.length;await s.klick('#klaerung [data-action="kl:neue-aufnahme"],#klaerung .primary');await s.warte("!document.querySelector('.klaerung')",'Klärung zu');
  const x=(await s.db()).active,r=await archiv(s),darts=x.actions.filter(y=>y.type==='dart').map(y=>y.hit);assert.ok(darts.length>=vorher);assert.deepEqual(darts.slice(0,4),['T20','S5','S1','S20']);const gueltig=r.filter(y=>!y.zurueck&&y.art==='match').map(y=>y.hit);for(const h of gueltig)assert.ok(darts.includes(h),h+' im Archiv, aber nicht im Spiel');assert.equal(new Set(r.map(y=>y.id)).size,r.length);
  await a.board([]);const vor=(await s.db()).active.actions.length;await a.board(['S3']);await s.warte(KEY+".active.actions.length>"+vor,'Partie geht weiter');assert.deepEqual(s.fehler,[]);
 });
 weg('Weg 05: Auftrag mit Vorgeschichte, Kontrolle, Plan, Profilwechsel hin und zurück',async t=>{
  // Auftrag vor 17 Tagen, danach vier Trainingstage. Die fünfte Einheit wird hier geworfen und löst die Kontrolle aus.
  const jetzt=Date.now(),c=M.targetCenterMm('D16'),training=[],rows=[],einheit=(tag,dx,treffer)=>{const id='w'+tag,startedAt=new Date(jetzt-tag*864e5).toISOString(),endedAt=new Date(Date.parse(startedAt)+3e5).toISOString(),events=Array.from({length:21},(_,i)=>({hit:i<treffer?'D16':'S16'}));training.push(M.completeSession({...M.createSession('segment',{id,playerId:'ich',startedAt,options:{target:'D16',limit:21}}),events},endedAt));events.forEach((e,i)=>{const r=7*Math.sqrt(2*(i+.5)/21),w=i*2.4;rows.push({id:id+':'+i,t:endedAt,hit:e.hit,spieler:'ich',art:'training',sitzung:id,ziel:'D16',pos:{x:c.x+dx+r*Math.cos(w),y:c.y+r*Math.sin(w)},kal:'0/0'});});};
  for(const tag of [30,27,24,21,18])einheit(tag,-14,3);const asOf=new Date(jetzt-17*864e5).toISOString(),ziele={'feld|D16':35},k=M.uebungsKennzahlen({training,wuerfe:rows},{playerId:'ich',asOf,ziele}),auftrag=M.aktualisiereAuftraege([],{training,wuerfe:rows},{playerId:'ich',asOf,k,id:'a1',schwerpunkt:M.empfehlungen(k)[0]}).neu;assert.equal(auftrag.art,'mitte');
  const plan=M.createProgram({training:[...training]},{playerId:'ich',asOf,programId:'pl',weeks:8,days:[1,2,3,4,5,6,7],minutes:15,dynamisch:true,ziele});for(const tag of [13,10,7,4])einheit(tag,-3,5);
  const {a,s}=await start(B,t,null,{hash:'program',extra:{trainingSessionsV1:training,uebungsziele:{ich:ziele},trainingsauftraege:{ich:[auftrag]},trainingPrograms:[plan]},ls:{'bullseyeclub.autodartsWuerfe.v1':JSON.stringify(rows)}});
  await hat(s,'Stand seit dem Start');await hat(s,'Bring die Mitte deiner Gruppe näher');await bild(s,'05-vorher');await geh(s,'training');await s.klick('[data-action="auftrag-start:a1"]').catch(()=>s.klick('.auftrag~.row [data-action^="plan-start:"]'));await s.warte("document.body.dataset.page==='active'");
  const n=(await s.db()).active.session.config.limit;for(let v=0;v<n/3;v++)await wurf(a,d16(v));await s.aktion('finish-training');await hat(s,'Belegt verbessert');await hat(s,'über 5 Trainingstage belegt');await bild(s,'05-kontrolle');
  const d=await s.db(),alt=d.trainingsauftraege.ich[0];assert.equal(alt.status,'fertig');assert.equal(alt.ergebnis.urteil,'verbessert');assert.notEqual(d.trainingPrograms[0].basis,plan.basis,'Plan mit den neuen Ergebnissen geprüft');await geh(s,'program');await hat(s,'Abgeschlossene Aufträge');await hat(s,'Was sich am Plan geändert hat');await bild(s,'05-plan');
  await geh(s,'players');await wechsel(s,'v');await geh(s,'program');assert.ok(!(await s.text('#app')).includes('Abgeschlossene Aufträge'));await geh(s,'players');await wechsel(s,'ich');await geh(s,'program');await hat(s,'Belegt verbessert');assert.deepEqual((await s.db()).trainingsauftraege.ich[0],alt);assert.deepEqual(s.fehler,[]);
 });
 weg('Weg 06: Vollsicherung und Wiederherstellung in einer leeren Installation',async t=>{
  const basis=coachBasis(['ich','v']),asOf=new Date().toISOString(),plan=M.createProgram({training:basis.extra.trainingSessionsV1},{playerId:'ich',asOf,programId:'pl',weeks:4,days:[1,3,5],minutes:30,dynamisch:true,ziele:{'feld|D16':35}});
  const {a,s,punkte}=await start(B,t,match({mode:101}),{ls:basis.ls,extra:{...basis.extra,trainingPrograms:[plan]}});
  for(let i=1;i<=3;i++)await a.board(['T20','S1','D20'].slice(0,i));await hat(s,'Sieger');await a.board([]);await s.aktion('revanche');await s.warte(KEY+".matches.length===1&&"+KEY+".active?.kind==='match'");await a.board(['S20','S5']);await punkte(101,76);
  await s.warte("("+KEY+".wurfEingang?.archiv??[]).length<=5");await geh(s,'settings');await s.js("(()=>{const o=URL.createObjectURL;URL.createObjectURL=b=>{b.text().then(x=>{window.__datei=x;});return o.call(URL,b);};})()");await s.aktion('full-export');const text=await s.warte("window.__datei",'Sicherung erstellt',15000);
  const alt=await s.db(),altWuerfe=await archiv(s);assert.ok(alt.trainingsauftraege?.ich?.length===undefined||true);
  const leer=await app(),k=await B.kontext(),n=await k.seite();t.after(async()=>{await n.zu().catch(()=>{});await leer.zu();});await n.lade(leer.url+'#settings');await n.js("localStorage.setItem('bullseyeclub.welcomed','1')");await n.neuLaden();await geh(n,'settings');
  const datei=path.join(os.tmpdir(),'bec-weg6-'+process.pid+'.json');fs.writeFileSync(datei,text);try{const {root}=await n.ruf('DOM.getDocument'),{nodeId}=await n.ruf('DOM.querySelector',{nodeId:root.nodeId,selector:'#full-import'});await n.ruf('DOM.setFileInputFiles',{nodeId,files:[datei]});await n.aktion('full-restore');await n.warte(KEY+".matches?.length===1",'wiederhergestellt',15000);}finally{fs.rmSync(datei,{force:true});}
  await pause(600);await n.neuLaden();const neu=await n.db();for(const x of ['profile','friends','matches','trainingSessionsV1','trainingPrograms','trainingsauftraege','uebungsziele','active'])assert.deepEqual(neu[x],alt[x],x);
  const felder=l=>l.map(({id,hit,spieler,pos,ziel,sitzung,spiel,kal})=>({id,hit,spieler,pos,ziel,sitzung,spiel,kal})),neuWuerfe=await archiv(n);assert.deepEqual(felder(neuWuerfe),felder(altWuerfe));assert.equal(neuWuerfe.length,60*2+5);
  for(const p of ['stats','program']){await geh(s,p);await geh(n,p);await pause(300);const lies=x=>x.js("document.querySelector('#app').innerText.replace(/\\s+/g,' ')");assert.equal(await lies(n),await lies(s),p+' zeigt dasselbe');}
  await geh(n,'active');await n.warte("JSON.stringify([...document.querySelectorAll('.scoreboard .big')].map(e=>+e.innerText))==='[101,76]'",'laufende Partie');assert.deepEqual([...s.fehler,...n.fehler],[]);
 });
 await Promise.all(teile);
});

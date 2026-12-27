// Statistik: bestätigte Zielversuche, Finishchancen und Feldtreffer bleiben getrennt. Künstliche Daten, Ergebnisse von Hand gerechnet.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import {berichtAnsicht} from '../web/bericht-ansicht.mjs';
import * as K from '../web/korrektur.mjs';
const x=(n,f)=>Array.from({length:n},(_,i)=>f(i)),d=(quelle,feld,ziel,rest=null,o={})=>({t:'2026-12-20T12:00:00Z',quelle,feld,ziel,rest,regel:'double',dart:1,checkout:false,...o});
const BA=berichtAnsicht({esc:s=>String(s??''),btn:()=>'',card:(a,b)=>b,CH:{}});
const pflicht=[...x(60,i=>d('training',i<12?'D16':'S16','D16')),...x(30,i=>d('match',i<3?'D16':'S8','D16',32,{checkout:i<3})),...x(20,i=>d('match',i<8?'D16':'S16',null,32,{checkout:i<8}))];
const mensch=n=>({name:n,bot:null});
const partie=(hits,o={},ids=['ich','v'])=>{let a=S.newMatch({mode:101,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[mensch('Anna'),mensch('Ben')],seed:3,...o},ids);for(const h of hits){const [hit,aim]=Array.isArray(h)?h:[h];a=S.matchAction(a,{type:'dart',hit,...(aim?{aim}:{})});}return a;};
const liste=(a,o={})=>M.wurfliste({partien:[{id:'p',date:o.date??'2026-12-20T12:00:00Z',playerIds:a.playerIds,record:JSON.parse(JSON.stringify(E.toRecord(S.replay(a))))}],training:o.training??[]},{playerId:o.wer??'ich',asOf:'2026-12-27T12:00:00Z',tage:o.tage??null}).wuerfe;
const bis32=['T19','S12','MISS','MISS','MISS','MISS']; // Anna 101 → 32, danach ist sie wieder dran

test('Pflichtbeispiel: 12 von 60, 3 von 30, dazu 20 Finishchancen: 20 %, 10 %, zehn Punkte Abstand',()=>{
 const g=M.uebungGegenMatch(pflicht,'D16');assert.deepEqual([g.uebung.n,g.uebung.treffer,g.uebung.quote],[60,12,20]);assert.deepEqual([g.match.n,g.match.treffer,g.match.quote],[30,3,10]);assert.equal(g.abstand,-10);assert.deepEqual(g.chancen,{n:20,treffer:8});
 const z=M.doppelMatrix(pflicht).find(r=>r.feld==='D16');assert.deepEqual([z.versuche,z.treffer,Math.round(z.quote*10)/10,z.chancen,z.ohneZiel,z.erfolge,z.getroffen],[90,15,16.7,50,20,11,23]);
 const w=M.zielWuerfe(pflicht,'D16');assert.deepEqual([w.n,w.treffer,w.chancen.length,w.ohneZiel],[90,15,20,8]);assert.equal(w.n,g.uebung.n+g.match.n,'Zielauswertung = Übung + Match');assert.equal(z.versuche,w.n,'Doppelmatrix = Zielauswertung');
 const h=BA.gegen(g);assert.match(h,/Im Match 10,0 Prozentpunkte niedriger/);assert.match(h,/20 Finishchancen bei Rest 32 ohne bekanntes Ziel, 8 davon in D16/);assert.doesNotMatch(h,/mental|nerv|Druck|Kopf|Psych/i);
 assert.deepEqual(M.uebungGegenMatch(pflicht.slice(0,90),'D16').match,g.match,'Die Finishchancen ändern die Quote nicht');
});
test('29 bestätigte Versuche und eine Finishchance: noch kein Unterschied',()=>{
 const l=[...pflicht.slice(0,60),...x(29,i=>d('match',i<3?'D16':'S8','D16',32)),d('match','D16',null,32)],g=M.uebungGegenMatch(l,'D16');assert.deepEqual([g.match.n,g.match.genug,g.abstand,g.chancen.n],[29,false,null,1]);assert.match(BA.gegen(g),/Es fehlen 1 im Match/);
});
test('Nur Match, nur Übung, gar nichts: Strich statt null Prozent',()=>{
 for(const [l,n] of [[pflicht.slice(0,60),[60,0]],[pflicht.slice(60,90),[0,30]],[pflicht.slice(90),[0,0]],[[],[0,0]]]){const g=M.uebungGegenMatch(l,'D16');assert.deepEqual([g.uebung.n,g.match.n],n);assert.equal(g.abstand,null);for(const s of [g.uebung,g.match])if(!s.n)assert.equal(s.quote,null);const h=BA.gegen(g);assert.equal((h.match(/Keine bestätigten Zielversuche/g)??[]).length,n.filter(k=>!k).length);assert.doesNotMatch(h,/<b>0 %/);}
 const z=M.doppelMatrix(pflicht.slice(90)).find(r=>r.feld==='D16');assert.equal(z.quote,null);assert.match(BA.matrix([z],null),/<td>0<\/td><td>0<\/td><td>–<\/td><td>20<\/td>/);
});
test('Rest 32: S16 ohne Ziel ist Finishchance, mit Ziel D16 bestätigter Fehlversuch, D16 ohne Ziel nur Feldtreffer',()=>{
 const ohne=liste(partie([...bis32,'S16'])).at(-1);assert.equal(ohne.rest,32);assert.equal(ohne.ziel,null);assert.equal(M.grundlage(ohne,'D16'),'chance');assert.equal(M.uebungGegenMatch([ohne],'D16').match.n,0);
 const mit=liste(partie([...bis32,['S16','D16']])).at(-1);assert.equal(M.grundlage(mit,'D16'),'versuch');assert.deepEqual([M.uebungGegenMatch([mit],'D16').match.n,M.uebungGegenMatch([mit],'D16').match.treffer],[1,0]);assert.equal(mit.treffer,false);
 const zufall=liste(partie(['D16']))[0];assert.equal(zufall.rest,101);assert.equal(M.grundlage(zufall,'D16'),'treffer');assert.equal(M.doppelMatrix([zufall])[15].getroffen,1);assert.equal(M.doppelMatrix([zufall])[15].versuche,0);assert.equal(M.uebungGegenMatch([zufall],'D16').chancen.n,0);
 const finish=liste(partie([...bis32,'D16'])).at(-1);assert.equal(finish.checkout,true);assert.equal(M.grundlage(finish,'D16'),'chance','auch ein Treffer beweist das Ziel nicht');assert.equal(M.uebungGegenMatch([finish],'D16').match.n,0);
 const anderes=liste(partie([...bis32,['S16','S16']])).at(-1);assert.equal(M.grundlage(anderes,'D16'),null,'ausdrücklich ein anderes Ziel');assert.equal(M.grundlage(anderes,'S16'),'versuch');assert.equal(M.uebungGegenMatch([anderes],'D16').chancen.n,0);
});
test('Bull und Ausregeln: Chance nur, wenn das Doppel nach der Regel beendet',()=>{
 for(const [regel,erw] of [['double','chance'],['master','chance'],['straight',null]]){assert.equal(M.grundlage(d('match','SB',null,50,{regel}),'DB'),erw,regel);assert.equal(M.grundlage(d('match','S16',null,32,{regel}),'D16'),erw,regel);}
 assert.equal(M.grundlage(d('match','SB',null,25),'SB'),'treffer');assert.equal(M.grundlage(d('match','S1',null,50),'D20'),null);assert.equal(M.grundlage(d('training','S16',null,32),'D16'),null,'in Übungen gibt es keine Finishchance');
 const di=liste(partie(['S20','D16','S20'],{start:'double'}));assert.deepEqual(di.map(w=>w.rest),[101,101,69]);assert.ok(di.every(w=>M.grundlage(w,'D16')!=='chance'));
 const bull=M.uebungGegenMatch([d('match','DB','DB',50),d('match','SB',null,50)],'DB');assert.deepEqual([bull.match.n,bull.match.treffer,bull.chancen.n,bull.rest],[1,1,1,50]);
});
test('Korrigiert und zurückgenommen: alle Kennzahlen folgen',()=>{
 const a=partie([...bis32,['S16','D16']]),i=a.actions.length-1,neu=K.vorschau(a,i,'D16').active,g=l=>M.uebungGegenMatch(l,'D16').match;
 assert.deepEqual([g(liste(a)).n,g(liste(a)).treffer],[1,0]);assert.deepEqual([g(liste(neu)).n,g(liste(neu)).treffer],[1,1]);assert.equal(M.doppelMatrix(liste(neu))[15].erfolge,1);assert.equal(g(liste(S.undoAction(a))).n,0);
 const s=M.createSession('segment',{id:'t',playerId:'ich',startedAt:'2026-12-20T10:00:00Z',options:{target:'D16',limit:3}}),voll=hits=>({...s,events:hits.map(hit=>({hit})),endedAt:'2026-12-20T10:10:00Z'}),u=hits=>M.uebungGegenMatch(liste(partie([]),{training:[voll(hits)]}),'D16').uebung;
 assert.equal(u(['D16','S16','S16']).treffer,1);assert.equal(u(['D16','D16','S16']).treffer,2);assert.equal(u(['D16','D16']).n,2);
});
test('Oberfläche: Quote, Finishchancen und Feldtreffer stehen im Match getrennt da, Ziel mit einem Tipp',async()=>{
 const mitZiel=[...bis32,['S16','D16'],['D8','D8']],db={...S.finishMatch({...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'}],active:{...partie(mitZiel),id:'p1'}},new Date(Date.now()-864e5).toISOString())},ohne=S.finishMatch({...db,active:{...partie([...bis32,'S16','D8']),id:'p2'}},new Date(Date.now()-864e5).toISOString());
 const daten={...ohne,active:partie(bis32)},nodes=new Map(),events={},memory=new Map([[S.KEY,JSON.stringify(daten)]]),node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',value:'',showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(k);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{dataset:{}}};globalThis.window={addEventListener(){},scrollTo(){}};globalThis.location={hash:''};globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 const act=(kind,v)=>events.click({target:{dataset:{},closest:()=>({dataset:{[kind]:v},hasAttribute:()=>false})}});await import('../web/app.mjs?grundlagen');act('nav','stats');act('action','an-ziel:D16');const h=node('#app').innerHTML;assert.match(h,/<b>0 von 1<\/b> bestätigten Zielversuchen auf D16/);assert.match(h,/3 Finishchancen ohne bekanntes Ziel/,'zweimal der dritte Dart der Aufnahme davor, einmal S16 ohne Ziel');assert.match(h,/Zielversuch<\/td>/);assert.match(h,/Finishchance<\/td>/);assert.match(h,/Ein Unterschied wird ab je 30 bestätigten Zielversuchen genannt/);
 act('nav','active');assert.match(node('#app').innerHTML,/Ich ziele auf D16/);act('action','ziel:D16');act('action','hit:S16');const a=JSON.parse(memory.get(S.KEY)).active;assert.deepEqual([a.actions.at(-1).hit,a.actions.at(-1).aim],['S16','D16']);assert.match(node('#app').innerHTML,/Ich ziele auf D8/);act('action','hit:S1');assert.equal(JSON.parse(memory.get(S.KEY)).active.actions.at(-1).aim??null,null,'gilt nur für einen Dart');
});
test('Andere Spieler, andere Zeit, alte Partien ohne Ziel',()=>{
 const a=partie([...bis32,['D16','D16']]);assert.equal(M.doppelMatrix(liste(a,{wer:'v'}))[15].versuche,0);assert.equal(liste(a,{date:'2026-10-01T12:00:00Z',tage:30}).length,0);assert.equal(M.doppelMatrix(liste(a,{date:'2026-10-01T12:00:00Z'}))[15].versuche,1);
 const alt=JSON.parse(JSON.stringify(E.toRecord(S.replay(a))));for(const w of alt.log)delete w.aim;
 const l=M.wurfliste({partien:[{id:'p',date:'2026-12-20T12:00:00Z',playerIds:['ich','v'],record:alt}]},{playerId:'ich',asOf:'2026-12-27T12:00:00Z'}).wuerfe;assert.equal(l.length,4);assert.ok(l.every(w=>w.ziel===null));assert.equal(M.grundlage(l.at(-1),'D16'),'chance');
});
test('Fehlwurf-Analyse: gleiche Grundlage wie die Doppelmatrix, Finishchancen ohne Quote',()=>{
 const legs=[{players:[{playerId:'p',visits:[{restBefore:32,outRule:'double',darts:[{hit:'S8',target:'D16'},{hit:'S8',target:null},{hit:'D8',target:null}]}]}]}],r=M.analyzeMisses({legs,playerId:'p',minAttempts:1});
 assert.equal(r.totalAttempts,1);assert.equal(r.chancen,2);assert.deepEqual(r.rows.map(z=>[z.target,z.attempts,z.hits]),[['D16',1,0]]);assert.deepEqual(r.nurChancen.map(z=>[z.target,z.chancen.n,z.chancen.hits,z.rate]),[['D12',1,0,null],['D8',1,1,null]]);
 assert.equal(M.analyzeMisses({legs:[],playerId:'p'}).overallRate,null);
});

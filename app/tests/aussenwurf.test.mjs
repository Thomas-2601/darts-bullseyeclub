import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../modules/src/index.mjs';
import * as S from '../web/store.mjs';
import * as W from '../web/wurf-eingang.mjs';
import {normalizeThrow,aussenSektor,extractPos,createAutodartsSource} from '../tools/autodarts-source.mjs';
const R=M.BOARD_ORDER,grad=n=>R.indexOf(n)*18,an=(g,r)=>({x:r*Math.sin(g*Math.PI/180),y:r*Math.cos(g*Math.PI/180)}),bei=(n,r=185)=>an(grad(n),r);
// Quelle mit einstellbarem Board
function board(){let liste=[],t=Date.parse('2026-12-01T12:00:00Z');const q=createAutodartsSource({uhr:()=>t+=400,fetcher:async()=>({ok:true,json:async()=>({connected:true,status:'Throw',throws:liste})})});
 return {q,zeig:async l=>{liste=l;await q.pollOnce();}};}
const roh=(name,bed,num,mult,pos)=>({segmentName:name,bed,segmentNumber:num,multiplier:mult,bouncer:false,...(pos?{coordsX:pos.x/170,coordsY:pos.y/170}:{})});
const partie=mode=>S.newMatch({mode,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[{name:'A',bot:null},{name:'B',bot:null}],seed:7},['local-player','b']);
const uebung=(ziel='D20',limit=30)=>{let d=S.fresh();return {...d,active:{kind:'training',session:M.createSession('segment',{id:'t1',playerId:d.profile.id,seed:1,startedAt:'2026-12-01T12:00:00Z',options:{target:ziel,limit}})}};};
async function wirf(d,b,l,opt={}){await b.zeig(l);d=W.empfange(d,{status:b.q.status(),events:b.q.journal(W.eingang(d).nr)},{jetzt:Date.parse('2026-12-01T12:00:30Z')});return W.verarbeite(d,{position:p=>({x:p.x,y:p.y}),...opt}).db;}
const archiv=d=>W.archivAnwenden([],W.eingang(d).archiv);

test('Alle 20 Außensektoren: Name, Bereich mit Zahl und allgemeiner Fehlwurf mit Position',()=>{
 for(let n=1;n<=20;n++){
  for(const t of ['M'+n,'m'+n,{segment:{name:'M'+n,number:n,bed:'Outside',multiplier:0}},roh('M'+n,'outside',n,0),roh('Miss','Outside',n,0),{number:n,multiplier:0}]){assert.equal(normalizeThrow(t),'MISS',JSON.stringify(t));assert.equal(aussenSektor(t),n,JSON.stringify(t));}
  assert.deepEqual({s:M.aussenwurf({hit:'MISS',pos:bei(n)}).sektor,q:M.aussenwurf({hit:'MISS',pos:bei(n)}).quelle},{s:n,q:'position'});
  assert.deepEqual({s:M.aussenwurf({hit:'MISS',sektor:n,pos:bei(n)}).sektor,q:M.aussenwurf({hit:'MISS',sektor:n,pos:bei(n)}).quelle},{s:n,q:'autodarts'});
  assert.equal(M.aussenwurf({hit:'MISS',sektor:n}).quelle,'autodarts');assert.equal(M.feldMitSektor({hit:'MISS',sektor:n}),'M'+n);
 }
 assert.equal(M.AUSSENFELDER.length,20);
});
test('Ohne Zahl bleibt der Sektor unbekannt, Treffer haben keinen',()=>{
 for(const t of ['MISS','M','Outside',{segment:{name:'Outside',number:0,bed:'Outside',multiplier:0}},roh('Outside','outside',0,0),{segment:{name:'Outside',number:25,bed:'Outside'}}]){assert.equal(normalizeThrow(t),'MISS');assert.equal(aussenSektor(t),null,JSON.stringify(t));}
 for(const t of ['S20','T20','D5','25','BULL',roh('S20','singleOuter',20,1)])assert.equal(aussenSektor(t),null);
 assert.deepEqual(M.aussenwurf({hit:'MISS'}),{sektor:null,quelle:null,gemeldet:null,ausPosition:null});assert.equal(M.aussenwurf({hit:'S20',pos:bei(20)}),null);
 for(const t of ['M0','M21','M200','MX'])assert.equal(normalizeThrow(t),null,t);
});
test('Der Bereich Outside geht vor einem Feldnamen',()=>assert.equal(normalizeThrow({segment:{name:'S20',number:20,bed:'Outside',multiplier:0}}),'MISS'));
test('Grenzfälle zwischen Nachbarn: beide Seiten der Linie richtig, Nähe wird vermerkt',()=>{
 for(let i=0;i<20;i++){const l=R[i],r=R[(i+1)%20],g=i*18+9;
  const a=M.aussenwurf({hit:'MISS',pos:an(g-.3,190)}),b=M.aussenwurf({hit:'MISS',pos:an(g+.3,190)});
  assert.deepEqual([a.sektor,b.sektor,a.knapp,b.knapp],[l,r,true,true]);
  assert.equal(M.aussenwurf({hit:'MISS',pos:an(g-5,190)}).knapp,undefined);
  // Autodarts sieht den Dart knapp auf der anderen Seite: kein Widerspruch, die Meldung gilt
  assert.deepEqual([M.aussenwurf({hit:'MISS',sektor:r,pos:an(g-1,190)}).sektor,M.aussenwurf({hit:'MISS',sektor:r,pos:an(g-1,190)}).quelle],[r,'autodarts']);
 }
});
test('Widerspruch zwischen Meldung und Stelle: kein Sektor, beides bleibt sichtbar',()=>{
 assert.deepEqual(M.aussenwurf({hit:'MISS',sektor:20,pos:bei(3)}),{sektor:null,quelle:'widerspruch',gemeldet:20,ausPosition:3});
 assert.equal(M.aussenwurf({hit:'MISS',pos:{x:0,y:60}}).quelle,'widerspruch');
 assert.equal(M.feldMitSektor({hit:'MISS',sektor:20,pos:bei(3)}),'MISS');
});
test('Weit entfernte Würfe: normierte Werte über 2 landen nicht in der Mitte',()=>{
 for(const r of [172,221,339,341,600]){const p=extractPos(roh('Outside','outside',0,0,bei(11,r)));assert.ok(Math.abs(Math.hypot(p.x,p.y)-r)<.2,r+' '+JSON.stringify(p));}
 const alt=extractPos({segment:{name:'Outside'},coords:{x:0,y:2.4}});assert.equal(alt.y,408);
 assert.deepEqual(extractPos({segment:{name:'S20'},coords:{x:3,y:120}}),{x:3,y:120,unit:'mm'});
 assert.equal(extractPos({segment:{name:'Outside'},coords:{x:null,y:null}}),null);
});
test('M20 und M5 im Training auf D20: je genau ein Zielversuch, kein Treffer, Sektor gespeichert',async()=>{
 const b=board();let d=await wirf(uebung(),b,[]);
 const p=[roh('M20','outside',20,0,bei(20)),roh('M5','outside',5,0,bei(5)),roh('T20','triple',20,3,bei(20,103))];
 for(let i=1;i<=3;i++)d=await wirf(d,b,p.slice(0,i));d=await wirf(d,b,p); // derselbe Stand noch einmal
 assert.deepEqual(d.active.session.events.map(e=>e.hit),['MISS','MISS','T20']);const r=M.evaluate(d.active.session);assert.equal(r.score??0,0);
 const z=archiv(d);assert.deepEqual(z.map(x=>[x.hit,x.sektor,x.nr,x.ziel]),[['MISS',20,1,'D20'],['MISS',5,2,'D20'],['T20',undefined,3,'D20']]);
 const s={...d.active.session,endedAt:'2026-12-01T12:10:00Z'},l=M.wurfliste({training:[s],wuerfe:z},{playerId:d.profile.id,asOf:'2026-12-02T12:00:00Z'}).wuerfe,q=M.zielWuerfe(l,'D20');
 assert.deepEqual([q.n,q.treffer],[3,0]);assert.deepEqual(l.map(x=>x.sektor),[20,5,undefined]);assert.deepEqual(l.map(x=>x.sektorQuelle),['autodarts','autodarts',undefined]);
});
test('T20, T20, M20 im Match: 120 Punkte mit drei Darts',async()=>{
 const d0=S.fresh();let d={...d0,active:partie(501)};const b=board();d=await wirf(d,b,[]);
 const p=[roh('T20','triple',20,3,bei(20,103)),roh('T20','triple',20,3,bei(20,104)),roh('M20','outside',20,0,bei(20,190))];for(let i=1;i<=3;i++)d=await wirf(d,b,p.slice(0,i));
 const m=S.replay(d.active);assert.equal(m.players[0].remaining,381);assert.equal(m.log.length,3);assert.deepEqual(archiv(d).map(x=>[x.nr,x.sektor]),[[1,undefined],[2,undefined],[3,20]]);assert.equal(d.active.positions.length,3);
});
test('Fehlwurf ohne Position zählt, bekommt aber keine Stelle. Handeingabe ebenso.',async()=>{
 const b=board();let d=await wirf(uebung(),b,[]);d=await wirf(d,b,[roh('Outside','outside',0,0)]);d={...d,active:{...d.active,session:M.recordDart(d.active.session,'MISS')}};
 const v=M.vollstaendigkeit({darts:d.active.session.events,zeilen:archiv(d)});assert.equal(archiv(d)[0].pos,null);
 assert.deepEqual([v.geworfen,v.gewertet,v.mitPosition,v.ohnePosition,v.aussenOhneSektor,v.vonHand],[2,2,0,2,2,1]);
});
test('Abpraller mit einer Stelle mitten im Board: keine Position, keine erfundene Richtung',async()=>{
 const b=board();let d=await wirf(uebung(),b,[]);d=await wirf(d,b,[{...roh('Outside','outside',0,0,{x:4,y:30}),bouncer:true}]);const z=archiv(d)[0];
 assert.equal(z.pos,null);assert.ok(z.posUnklar);assert.equal(z.abpraller,true);assert.equal(M.aussenwurf(z).sektor,null);
});
test('100 Darts, 97 mit Position: alle 100 zählen, 97 Stellen bleiben nachvollziehbar',()=>{
 const pid='p',ev=[],z=[];for(let i=0;i<100;i++){const ohne=[10,50,90].includes(i),hit=i%4?'MISS':'D20',n=[20,5,1][i%3];ev.push({hit});z.push({id:'e:'+(i+1),t:'2026-12-01T12:'+String(i%60).padStart(2,'0')+':00Z',hit,pos:ohne?null:hit==='D20'?bei(20,166):bei(n),spieler:pid,sitzung:'s',art:'training',nr:i+1,ziel:'D20'});}
 const s={id:'s',playerId:pid,schemaVersion:1,mode:'segment',seed:1,startedAt:'2026-12-01T12:00:00Z',endedAt:'2026-12-01T13:00:00Z',config:{target:'D20',limit:100},events:ev};
 const l=M.wurfliste({training:[s],wuerfe:z},{playerId:pid,asOf:'2026-12-02T12:00:00Z'}).wuerfe,v=M.vollstaendigkeit({darts:ev,zeilen:z});
 assert.equal(l.length,100);assert.equal(l.filter(w=>w.pos).length,97);assert.deepEqual([v.gewertet,v.mitPosition,v.ohnePosition],[100,97,3]);assert.equal(v.aussenMitSektor+v.aussenOhneSektor,75);
});
test('Korrektur eines Außenwurfs: neues Feld, alter Sektor und unpassende Stelle fallen weg',async()=>{
 const b=board();let d=await wirf(uebung(),b,[]);d=await wirf(d,b,[roh('M20','outside',20,0,bei(20,173))]);
 const nach=(hit)=>{const x={...d,active:{...d.active,session:{...d.active.session,events:[{hit}]}}};return archiv(W.angleichen(d,x))[0];};
 const d20=nach('D20');assert.equal(d20.hit,'D20');assert.equal(d20.sektor,undefined);assert.ok(d20.pos,'3 mm neben dem Draht passt noch');assert.equal(nach('S3').pos,null);
 const v=M.vollstaendigkeit({darts:[{hit:'D20'}],zeilen:[d20]});assert.deepEqual([v.korrigiert,v.aussenMitSektor],[1,0]);
});
test('Autodarts berichtigt den Sektor: gleiche Wertung, neuer Sektor',async()=>{
 const b=board();let d=await wirf(uebung(),b,[]);d=await wirf(d,b,[roh('M20','outside',20,0,an(8.8,190))]);d=await wirf(d,b,[roh('M1','outside',1,0,an(9.2,190))]);
 assert.equal(d.active.session.events.length,1);assert.equal(W.eingang(d).fall,null);assert.equal(archiv(d)[0].sektor,1);
});
test('Autodarts berichtigt M20 zu D20 mit neuer Stelle',async()=>{
 const b=board();let d=await wirf(uebung(),b,[]);d=await wirf(d,b,[roh('M20','outside',20,0,bei(20,174))]);d=await wirf(d,b,[roh('D20','double',20,2,bei(20,168))]);
 const z=archiv(d)[0];assert.equal(d.active.session.events[0].hit,'D20');assert.equal(z.sektor,undefined);assert.equal(z.pos.y,168);
});
test('Darts nach dem Überwerfen bringen die Positionen der Partie nicht durcheinander',async()=>{
 const d0=S.fresh();let d={...d0,active:partie(301)};const b=board();d=await wirf(d,b,[]);
 const auf=async l=>{for(let i=1;i<=l.length;i++)d=await wirf(d,b,l.slice(0,i));d=await wirf(d,b,[]);};
 const T=i=>roh('T20','triple',20,3,{x:i,y:103}),M20=roh('Outside','outside',0,0,bei(20)),S1=i=>roh('S1','singleOuter',1,1,{...bei(1,130),x:bei(1,130).x+i});
 await auf([T(0),T(1),M20]);await auf([S1(0),S1(1),S1(2)]);await auf([T(2),T(3),T(4)]);await auf([S1(3),S1(4),S1(5)]); // Rest 1 nach 181-180: überworfen beim dritten
 await auf([T(5),T(6),T(7)]);await auf([S1(1),S1(2),S1(3)]);
 let m=S.replay(d.active);assert.ok(m.log.some(x=>x.bust));
 while(!S.replay(d.active).finished){const r=S.replay(d.active),p=r.players[r.log.length?E(r):0];void p;d={...d,active:S.matchAction(d.active,{type:'dart',hit:naechster(r)})};}
 const f=S.finishMatch(d,'2026-12-01T13:00:00Z'),l=M.wurfliste({partien:f.matches,wuerfe:archiv(d)},{playerId:d.profile.id,asOf:'2026-12-02T12:00:00Z'}).wuerfe;
 assert.ok(l.filter(w=>w.pos).length>=8,String(l.filter(w=>w.pos).length));assert.equal(l[2].sektor,20);assert.equal(l[2].sektorQuelle,'position');
});
import * as Eng from '../engine/src/engine/index.js';
const E=m=>Eng.currentIndex(m),naechster=m=>{const r=m.players[E(m)].remaining;return r>40+20?'S20':r>40?'S'+(r-40):r%2?'S1':'D'+r/2;};
test('Diagnose hält Außenwürfe getrennt fest, ohne persönliche Angaben',async()=>{
 const b=board();await b.zeig([]);for(let i=0;i<10;i++)await b.zeig([roh('S'+(i+1),'singleOuter',i+1,1,bei(i+1,130))]);await b.zeig([{...roh('M7','outside',7,0,bei(7)),userId:'geheim'}]);
 const a=b.q.diagnose().aussenwuerfe;assert.equal(a.length,1);assert.equal(a[0].sektor,7);assert.equal(JSON.stringify(a).includes('geheim'),false);
});
test('Vollsicherung und Wiederherstellung: Sektor und Position bleiben erhalten',async()=>{
 const z=[{id:'a:1',t:'2026-12-01T12:00:00Z',hit:'MISS',sektor:20,pos:bei(20),spieler:'p',art:'training',sitzung:'s',nr:1,quelle:'autodarts',rev:0}];
 const F=await import('../web/full-backup.mjs'),v=await F.inspectSnapshot(JSON.stringify(await F.makeSnapshot({...S.fresh(),autodartsWuerfe:z})));
 assert.deepEqual(v.data.autodartsWuerfe,z);assert.deepEqual(v.data.autodartsWuerfe.map(M.aussenwurf),z.map(M.aussenwurf));
});
test('Reihenfolge im Archiv: gleiche Zeit, Nummer 9 vor 10',async()=>{
 const {nachZeit}=await import('../web/wurf-archiv.mjs');const t='2026-12-01T12:00:00Z';
 assert.deepEqual([{id:'x:10',t},{id:'x:9',t},{id:'x:2',t}].sort(nachZeit).map(r=>r.id),['x:2','x:9','x:10']);
});

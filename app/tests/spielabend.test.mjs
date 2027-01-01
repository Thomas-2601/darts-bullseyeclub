// Spieleabend: gemeinsame Filter, Bestenliste, Warteliste, früheres Leg und Spielende. Nur erzeugte Testdaten.
import test from 'node:test';import assert from 'node:assert/strict';
import * as SA from '../web/spielabend.mjs';import * as S from '../web/store.mjs';import * as V from '../web/modes.mjs';import * as VB from '../web/vorbereitung.mjs';import * as B from '../web/verified-backup.mjs';
import * as M from '../modules/src/index.mjs';import * as E from '../engine/src/engine/index.js';
const leute=[{id:'ich',name:'Anna'},{id:'b',name:'Ben'},{id:'c',name:'Cora'},{id:'d',name:'Dirk'}],mensch=name=>({name,bot:null});
function leg(wuerfe,{id,date='2026-12-20T18:00:00.000Z',ids=['ich'],o={}}={}){
 let a=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:ids.map(i=>mensch(leute.find(p=>p.id===i).name)),seed:7,...o},ids);if(id)a={...a,id};
 for(const h of wuerfe)a=S.matchAction(a,S.replay(a)&&{type:'dart',hit:h});return {a,db:S.replay(a).finished?S.finishMatch({...S.fresh(),active:a},date):null};
}
const NEUN=['T20','T20','T20','T20','T20','T20','T20','T19','D12'],ZWOELF=['T20','T20','T20','T20','T20','T20','S20','S20','S20','S1','D20','D20'];

test('Filter: eine ausdrückliche Wahl gilt auf allen drei Seiten, Sonderwerte bleiben auf ihrer Seite',()=>{
 const s={an:{tage:30,quelle:'alle',spieler:null,ziel:'D20'},tk:{tage:30,quelle:'alle',spieler:null,zoom:'auto'},ls:{zeit:'30',tab:'doppel'}};
 let r=SA.teileFilter(s,'tage','90');assert.deepEqual([r.an.tage,r.tk.tage,r.ls.zeit],[90,90,'90']);assert.deepEqual([r.an.ziel,r.tk.zoom,r.ls.tab],['D20','auto','doppel']);
 r=SA.teileFilter(s,'tage','0');assert.deepEqual([r.an.tage,r.tk.tage,r.ls.zeit],[0,0,'alles']);
 r=SA.teileFilter(s,'zeit','alles');assert.deepEqual([r.an.tage,r.tk.tage,r.ls.zeit],[0,0,'alles']);r=SA.teileFilter(s,'zeit','365');assert.deepEqual([r.an.tage,r.tk.tage,r.ls.zeit],[365,365,'365']);
 for(const z of ['einheit','programm']){r=SA.teileFilter(s,'zeit',z);assert.deepEqual([r.an.tage,r.tk.tage,r.ls.zeit],[30,30,z]);}
 r=SA.teileFilter(s,'quelle','match');assert.deepEqual([r.an.quelle,r.tk.quelle],['match','match']);r=SA.teileFilter(s,'quelle','frei');assert.deepEqual([r.an.quelle,r.tk.quelle],['alle','frei']);
 r=SA.teileFilter(s,'spieler','b');assert.deepEqual([r.an.spieler,r.tk.spieler],['b','b']);assert.equal(SA.teileFilter(s,'tage','x').an.tage,30);
});

const eintrag=(game,ids,players,x={})=>({kind:'mode',id:'m'+Math.random(),game,playerIds:ids,players,date:'2026-12-20T18:00:00.000Z',winner:0,darts:9,actions:[],...x});
test('Bestenliste: Siege, Bestwert je Richtung, Solo nur für den Bestwert, Computer nie in der Liste',()=>{
 const p=(name,score)=>({name,bot:null,score});
 const db={modeMatches:[
  eintrag('golf9',['ich','b'],[p('Anna',20),p('Ben',30)]),eintrag('golf9',['b','ich'],[p('Ben',18),p('Anna',25)]),eintrag('golf9',['ich','b'],[p('Anna',22),p('Ben',24)]),
  eintrag('bermuda',['ich'],[p('Anna',400)]),eintrag('bermuda',['ich','bot:3:2'],[p('Anna',300),{name:'CPU',bot:3,score:350}],{winner:1}),
  eintrag('killer',['ich','b'],[p('Anna'),p('Ben')]),eintrag('shootout170',['ich','b'],[{...p('Anna'),results:[{ok:true},{ok:false}]},{...p('Ben'),results:[{ok:true},{ok:true}]}],{winner:null,winners:[1]}),
  eintrag('gibtsnicht',['ich'],[p('Anna',1)])],teamMatches:[{kind:'team',id:'t',date:'2026-12-21T18:00:00.000Z',winner:1,playerIds:['ich','b','c','d'],teams:[{players:['Anna','Ben']},{players:['Cora','Dirk']}]}]};
 const l=SA.bestenliste(db,leute),von=k=>l.find(x=>x.key===k);assert.equal(l[0].key,'golf9');assert.equal(l.length,5);
 assert.deepEqual(von('golf9').leute.map(z=>[z.name,z.siege,z.duelle,z.best.text]),[['Anna',2,3,'20 Schläge'],['Ben',1,3,'18 Schläge']]);
 assert.deepEqual(von('bermuda').leute.map(z=>[z.name,z.siege,z.duelle,z.solo,z.best.wert]),[['Anna',0,1,1,400]]);
 assert.equal(von('killer').leute[0].best,null);assert.deepEqual(von('shootout170').leute.map(z=>[z.name,z.siege,z.best.text]),[['Ben',1,'2 von 10'],['Anna',0,'1 von 10']]);
 assert.deepEqual(von('team').leute.map(z=>[z.name,z.siege]),[['Cora',1],['Dirk',1],['Anna',0],['Ben',0]]);
 assert.deepEqual(SA.bestenliste(db,leute,{ab:'2026-12-21'}).map(x=>x.key),['team']);assert.deepEqual(SA.bestenliste({},leute),[]);
});
test('Bestenliste mit echtem Spielverlauf: Gotcha zählt die Darts des Siegers',()=>{
 let a=V.newMode({id:'g',game:'gotcha',players:[mensch('Anna'),mensch('Ben')],playerIds:['ich','b'],seed:1});
 for(const h of ['T20','T20','T20','MISS','MISS','MISS','T20','S20','S1','MISS','MISS','MISS','D20'])a=V.modeAction(a,{type:'dart',hit:h});
 const s=V.replayMode(a);assert.ok(s.finished,JSON.stringify(s.players));const db=V.finishMode({...S.fresh(),active:a},'2026-12-20T18:00:00.000Z'),g=SA.bestenliste(db,leute)[0];
 assert.deepEqual(g.leute.map(z=>[z.name,z.siege,z.best?.text??null]),[['Anna',1,'7 Darts'],['Ben',0,null]]);
});

test('Warteliste: Gewinner bleibt, alle wechseln, unentschieden, mehrere Plätze, niemand doppelt',()=>{
 const w=(leute,regel='gewinner')=>({regel,leute});
 assert.deepEqual(SA.naechsteRunde(w(['c','d']),['ich','b'],0),{spieler:['c','ich'],leute:['d','b']});
 assert.deepEqual(SA.naechsteRunde(w(['c','d'],'alle'),['ich','b'],0),{spieler:['c','d'],leute:['b','ich']});
 assert.deepEqual(SA.naechsteRunde(w(['c'],'alle'),['ich','b'],0),{spieler:['c','b'],leute:['ich']});
 assert.deepEqual(SA.naechsteRunde(w(['c','d']),['ich','b'],null),{spieler:['c','d'],leute:['ich','b']});
 assert.deepEqual(SA.naechsteRunde(w(['d']),['ich','b','c'],1),{spieler:['d','ich','b'],leute:['c']});
 assert.equal(SA.naechsteRunde(w(['b']),['ich','b'],0),null);assert.equal(SA.naechsteRunde(w([]),['ich','b'],0),null);
 // Viele Runden: immer dieselben fünf Leute, jeder genau einmal, alle kommen dran
 for(const regel of ['gewinner','alle']){let ids=['ich','b'],l=['c','d','e'];const dran=new Set(ids);for(let i=0;i<20;i++){const r=SA.naechsteRunde({regel,leute:l},ids,i%2);ids=r.spieler;l=r.leute;ids.forEach(x=>dran.add(x));assert.equal(ids.length,2);assert.deepEqual([...ids,...l].sort(),['b','c','d','e','ich']);}assert.equal(dran.size,5);}
 const jetzt=Date.parse('2027-01-01T20:00:00Z'),h=36e5;assert.deepEqual(SA.warteStand({regel:'alle',leute:['c','weg','c','d'],seit:jetzt-h},leute,jetzt),{regel:'alle',leute:['c','d']});
 assert.deepEqual(SA.warteStand({leute:['c'],seit:jetzt-19*h},leute,jetzt).leute,[]);assert.deepEqual(SA.warteStand(null,leute,jetzt),{regel:'gewinner',leute:[]});assert.deepEqual(SA.warteStand({leute:'x',seit:jetzt},leute,jetzt).leute,[]);
});

test('Früheres Leg: nur eigene gewonnene Legs gleicher Regeln, Auswahl und Vergleich je Aufnahme',()=>{
 const a=leg(NEUN,{id:'neun',date:'2026-12-01T18:00:00.000Z'}).db.matches,b=leg(ZWOELF,{id:'zwoelf'}).db.matches,c=leg(ZWOELF,{id:'spaet',date:'2026-12-28T18:00:00.000Z'}).db.matches,alle=[...b,...c,...a];
 const r={mode:501,start:'straight',end:'double'},l=SA.eigeneLegs(alle,'ich',r);assert.deepEqual(l.map(x=>[x.matchId,x.darts]),[['neun',9],['zwoelf',12],['spaet',12]]);assert.deepEqual(l[0].reste,[501,321,141,0]);
 assert.equal(SA.waehleGeist(l,'bestes').matchId,'neun');assert.equal(SA.waehleGeist(l,'typisch').darts,12);assert.equal(SA.waehleGeist(l,'letztes').matchId,'spaet');assert.equal(SA.waehleGeist(l.slice(0,2),'typisch'),null);assert.equal(SA.waehleGeist([],'bestes'),null);assert.equal(SA.waehleGeist(l,''),null);
 assert.deepEqual(SA.eigeneLegs(alle,'b',r),[]);assert.deepEqual(SA.eigeneLegs(alle,'ich',{...r,end:'master'}),[]);assert.deepEqual(SA.eigeneLegs(alle,'ich',{...r,mode:301}),[]);
 // Verlorenes Leg zählt nicht
 const duell=leg(NEUN.flatMap((h,i)=>i%3===2&&i<8?[h,'S1','S1','S1']:[h]),{ids:['b','ich']}).db.matches;assert.deepEqual(SA.eigeneLegs(duell,'ich',r),[]);assert.equal(SA.eigeneLegs(duell,'b',r)[0].darts,9);
 const g=l[0],auf=w=>{const x=leg(w).a,m=S.replay(x);return {aufnahmen:M.zerlege(E.toRecord(m)).at(-1)?.aufnahmen??[],offen:m.finished?0:m.visitDarts,fertig:m.finished};};
 assert.deepEqual(SA.geistStand(g,auf([])),{fertig:false,aufnahmen:0,rest:501,ich:501,vorsprung:0,vorbei:false,naechste:180});
 assert.equal(SA.geistStand(g,auf(ZWOELF.slice(0,7))).vorsprung,0);let s=SA.geistStand(g,auf([...ZWOELF.slice(0,3),'S20','S20','S20']));assert.deepEqual([s.rest,s.ich,s.vorsprung,s.naechste],[141,261,-120,141]);
 s=SA.geistStand(g,auf(ZWOELF.slice(0,10)));assert.ok(s.vorbei&&s.naechste===null);assert.deepEqual(SA.geistStand(g,auf(ZWOELF)),{fertig:true,darts:12,damals:9,abstand:-3});assert.equal(SA.geistStand(l[1],auf(NEUN)).abstand,3);
});
test('Früheres Leg: gespeichertes Spiel bleibt ein normales Spiel allein, Sicherung mit laufendem Vergleich lesbar',async()=>{
 const erst=leg(NEUN,{id:'neun'}).db,g=SA.eigeneLegs(erst.matches,'ich',{mode:501,start:'straight',end:'double'})[0],neu=leg(ZWOELF,{id:'neu'}).a;
 assert.equal(S.matchAction({...leg([]).a,geist:g},{type:'dart',hit:'T20'}).geist,g,'bleibt beim Werfen');assert.equal(S.undoAction({...neu,geist:g}).geist,g,'bleibt beim Korrigieren');
 const db=S.finishMatch({...erst,active:{...neu,geist:g}},'2026-12-29T18:00:00.000Z');assert.equal('geist' in db.matches.at(-1),false);
});

test('Partien der Warteliste ohne das eigene Profil: Sicherung und Statistik lesen sie',()=>{
 const b=leg(NEUN.flatMap((h,i)=>i%3===2&&i<8?[h,'S1','S1','S1']:[h]),{id:'ohne-mich',ids:['d','c']}).db.matches,voll={...S.fresh(),profile:leute[0],friends:leute.slice(1),matches:b};
 const r=B.previewVerifiedBackup({...S.fresh(),profile:leute[0]},{next:voll}),db=r.db??r.next??r;assert.equal(db.matches.length,1);assert.deepEqual(db.matches[0].playerIds,['d','c']);
 const legs=S.getLegs(db);assert.equal(legs.length,1);assert.equal(M.reviewMatches(S.getAdaptedMatches(db),'ich').length,0);assert.doesNotThrow(()=>M.dashboardModel({legs,matches:S.getAdaptedMatches(db),training:[],trainingSessions:[]},{playerId:'ich',asOf:'2027-01-01T20:00:00.000Z'}));
});
test('Vorbereitung: früheres Leg nur allein mit X01, Warteliste nur mit Freunden',()=>{
 const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),btn=(a,t,c='',x='')=>'<button data-action="'+esc(a)+'" '+x+'>'+esc(t)+'</button>',choices=()=>'';
 const db={...S.fresh(),profile:leute[0],friends:[...leute.slice(1),{id:'x',name:'Ute & "Co"'}]},legs=SA.eigeneLegs(leg(NEUN).db.matches,'ich',{mode:501,start:'straight',end:'double'}),ctx={esc,btn,choices,quelle:'Hand',referenz:()=>[],empfehlung:{level:3,reason:'x'},spar:{recommendations:[],recent:{matches:0,darts:0,days:0},source:'estimate'},estimate:40,legs,warte:{regel:'gewinner',leute:['c','x']}};
 let sv=VB.stand(db,{wer:'allein',spiel:'x01'}),h=VB.ansicht(sv,db,ctx);assert.ok(h.includes('Bestes · 9 Darts')&&h.includes('Letztes · 9 Darts')&&!h.includes('Typisches'));assert.ok(!h.includes('Warteliste'));assert.equal('geist' in VB.werte(sv,db),false);
 sv=VB.aendere(sv,'geist','bestes',db);assert.equal(VB.werte(sv,db).geist,'bestes');h=VB.ansicht(sv,db,ctx);assert.ok(h.includes('name="geist" value="bestes"')&&h.includes('läuft mit'));
 assert.ok(!VB.ansicht(VB.aendere(sv,'familie','party',db),db,ctx).includes('früheres Leg'));assert.ok(VB.ansicht(sv,db,{...ctx,legs:[]}).includes('Sobald du ein Leg'));assert.equal(VB.stand(db,{geist:'quatsch'}).geist,'');
 sv=VB.aendere(VB.aendere(sv,'wer','freunde',db),'freund','b',db);if(!sv.freunde.includes('b'))sv=VB.aendere(sv,'freund','b',db);assert.equal('geist' in VB.werte(sv,db),false);h=VB.ansicht(sv,db,ctx);
 assert.ok(h.includes('Warteliste (2)')&&h.includes('Gewinner bleibt')&&h.includes('Dirk wartet')&&!h.includes('Cora wartet')&&h.includes('Ute &amp; &quot;Co&quot;')&&!h.includes('&amp;amp;'));assert.ok(!VB.ansicht(VB.aendere(sv,'misch','',db),db,ctx).includes('Warteliste'));
});
test('Spielende: höchste Aufnahme und höchstes Finish mit Namen und Leg',()=>{
 const m=S.replay(leg(NEUN.flatMap((h,i)=>i%3===2&&i<8?[h,'S1','S1','S1']:[h]),{ids:['b','ich']}).a);assert.deepEqual(SA.momente(M.matchBericht(E.toRecord(m))),{hoch:{name:'Ben',leg:1,punkte:180},finish:{name:'Ben',leg:1,punkte:141}});
});

// Spielvorbereitung: genau eine aktive Konfiguration, nur passende Einstellungen, Hinweise vor dem Start.
import test from 'node:test';import assert from 'node:assert/strict';
import * as VB from '../web/vorbereitung.mjs';import * as S from '../web/store.mjs';import * as V from '../web/modes.mjs';import * as SC from '../web/sparring-center.mjs';import * as P from '../web/bot-preferences.mjs';import * as Profiles from '../web/player-profiles.mjs';
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),jetzt='2026-12-27T12:00:00.000Z';
const basis=(n=2,x={})=>({...S.fresh(),profile:{id:'ich',name:'Anna'},friends:['Ben','Cem','Dora','Emil','Finn'].slice(0,n).map((name,i)=>({id:'f'+i,name})),...x});
const seite=(sv,db,o={})=>VB.ansicht(sv,db,{esc,btn:(a,t,c='',e='')=>'<button data-action="'+esc(a)+'" class="'+c+'" '+e+'>'+esc(t)+'</button>',choices:(l,v)=>l.map(([k,t])=>'<option value="'+esc(k)+'"'+(String(k)===String(v)?' selected':'')+'>'+esc(t)+'</option>').join(''),estimate:40,referenz:SC.referenceLevels,empfehlung:P.botRecommendation(db.matches,'ich',jetzt),spar:SC.sparringCenter(db.matches,{playerId:'ich',asOf:jetzt,type:sv.stil,estimate:40}),quelle:'Autodarts, verbunden',...o});
const kette=(sv,db,...l)=>l.reduce((a,[k,v])=>VB.aendere(a,k,v,db),sv);
const zaehl=(h,x)=>h.split(x).length-1;
test('Neu: ohne Freunde gegen den Computer, mit genau einem Freund gleich gegen ihn, sonst mit Auswahl',()=>{
 assert.equal(VB.stand(basis(0)).wer,'computer');assert.ok(VB.pruefe(VB.stand(basis(0)),basis(0)).ok);
 assert.deepEqual(VB.stand(basis(1)).freunde,['f0']);assert.ok(VB.pruefe(VB.stand(basis(1)),basis(1)).ok);
 const mehr=VB.stand(basis(3));assert.deepEqual(mehr.freunde,[]);assert.match(VB.pruefe(mehr,basis(3)).text,/mindestens einen Freund/);
 const gespielt=basis(3,{matches:[{id:'m',date:'2026-12-20T10:00:00Z',playerIds:['ich','f2']}]});assert.deepEqual(VB.stand(gespielt).freunde,['f2']);assert.equal(VB.zuletzt(gespielt)[0].id,'f2');
 const leer=VB.aendere(VB.stand(basis(0)),'wer','freunde',basis(0));assert.match(VB.pruefe(leer,basis(0)).text,/Noch kein Freund/);assert.ok(seite(leer,basis(0)).includes('id="vb-neu"'));
});
test('Jede Seite zeigt genau ein Formular und einen Startknopf mit dem Namen des gewählten Spiels',()=>{
 const db=basis(4);let sv=VB.stand(db),gesehen=new Set();
 for(const [familie,,,varianten] of VB.FAMILIEN)for(const [spiel] of varianten)for(const wer of ['allein','freunde','computer']){
  sv=kette(sv,db,['familie',familie],['spiel',spiel],['wer',wer]);const h=seite(sv,db);assert.equal(zaehl(h,'<form'),1);assert.equal(zaehl(h,'type="submit"'),1);
  const name=spiel==='team'?'Doppel':spiel==='x01'?'501':V.GAMES[spiel][0];assert.ok(h.includes('>'+name+' starten</button>'),name);gesehen.add(spiel);
  assert.equal(h.includes('Darts je Versuch'),spiel==='shootout170');assert.equal(h.includes('Startpunkte'),spiel==='x01'||spiel==='team');
 }
 for(const k of Object.keys(V.GAMES))assert.ok(gesehen.has(k),k+' ist nicht mehr erreichbar');
});
test('501 gegen Freund: keine Computerfelder, alle verlangten Angaben und die Zusammenfassung',()=>{
 const db=basis(2),sv=kette(VB.stand(db),db,['freund','f0']),h=seite(sv,db);
 for(const w of ['Stufe','Spielstil','geschätzter Average','simuliert','Einstiegsschätzung'])assert.ok(!h.includes(w),w);
 for(const w of ['Startpunkte','In-Regel','Out-Regel','Gewinnlegs','Gewinnsets','Wer beginnt','Ben','Autodarts, verbunden','1 Leg zum Sieg','Neuer Freund'])assert.ok(h.includes(w),w);
 assert.deepEqual(VB.werte(sv,db),{opponent:'friend:f0',opponent2:'solo',opponent3:'solo',mode:501,start:'straight',end:'double',legs:1,sets:1,starter:'alternate',first:'0',bulloff:0,x01BotType:'balanced'});
});
test('Computer: Stärke, Stil, Grundlage und Einstiegsschätzung sichtbar; Average als simuliert bezeichnet',()=>{
 const db=basis(0);let sv=kette(VB.stand(db),db,['art','spar-equal']),h=seite(sv,db);
 for(const w of ['Einstiegsschätzung','simuliert, im Mittel vieler Legs','geschätzter Average','bleibt im ganzen Match gleich','Feine Zielstärke','Ausgewogen'])assert.ok(h.includes(w),w);
 h=seite(VB.aendere(sv,'art','adaptive',db),db);assert.match(h,/Einstiegsschätzung[\s\S]*Nötig sind 3 Matches/);
 sv=kette(sv,db,['art','stufe'],['stufe0','9'],['stil','doubles']);h=seite(sv,db);assert.ok(h.includes('Stufe 9')&&h.includes('Doppel-Spezialist')&&h.includes('selbst gewählt'));assert.equal(VB.werte(sv,db).opponent,'bot:9');assert.equal(VB.werte(sv,db).x01BotType,'doubles');
 for(const l of [1,2,3,4,5,6,7,8,9,10])assert.ok(h.includes('vb:stufe0:'+l+'"'));for(const s of Object.keys(VB.STILE))assert.ok(P.BOT_TYPES.includes(s));assert.equal(Object.keys(VB.STILE).length,P.BOT_TYPES.length);
});
test('Unpassende Regeln stehen vor dem Start da, mit einem Knopf, der sie behebt',()=>{
 const db=basis(2);let sv=kette(VB.stand(db),db,['wer','computer'],['art','spar-hard'],['mode','301']);
 let p=VB.pruefe(sv,db);assert.equal(p.ok,false);assert.match(p.text,/nur bei 501/);assert.match(seite(sv,db),/type="submit" disabled/);
 for(const [a] of p.hilfe){const [was,wert]=a.split(/:(.*)/s),n=VB.aendere(sv,was,wert,db);assert.ok(VB.pruefe(n,db).ok,a);}
 sv=kette(sv,db,['mode','501'],['bot+']);assert.match(VB.pruefe(sv,db).text,/nur im Duell/);
 sv=kette(sv,db,['wer','allein'],['familie','killer']);p=VB.pruefe(sv,db);assert.match(p.text,/mindestens zwei/);assert.equal(p.hilfe.length,2);
 sv=VB.aendere(sv,'wer','computer',db);assert.ok(VB.pruefe(sv,db).ok,'außerhalb von X01 gilt die feste Stufe');
 const party=kette(sv,db,['wer','allein'],['familie','party']);assert.equal(party.spiel,'gotcha');assert.match(VB.pruefe(party,db).text,/Gotcha braucht mindestens zwei/);for(const k of Object.keys(VB.PARTY_REGELN)){const n=VB.aendere(party,'spiel',k,db);assert.equal(VB.pruefe(n,db).ok,k!=='gotcha',k);assert.ok(seite(n,db).includes(VB.PARTY_REGELN[k]),k);}assert.match(VB.werte(sv,db).opponent,/^bot:/);
});
test('Wechsel zwischen Spielen, Startpunkten und Gegnern behält gültige Eingaben',()=>{
 const db=basis(3);let sv=kette(VB.stand(db),db,['freund','f0'],['freund','f1'],['legs','3'],['mode','301'],['end','master'],['beginnt','2']);
 const weg=kette(sv,db,['wer','computer'],['stufe0','6'],['familie','shanghai'],['familie','team'],['familie','x01'],['wer','freunde']);
 for(const k of ['mode','legs','end','freunde'])assert.deepEqual(weg[k],sv[k],k);assert.equal(VB.aendere(weg,'wer','computer',db).bots[0].stufe,6);
 assert.equal(VB.aendere(sv,'freund','f1',db).beginnt,'0','wer nicht mehr mitspielt, kann nicht beginnen');
});
test('Gemischte Runden, mehrere Computer, höchstens vier Spieler',()=>{
 const db=basis(5);let sv=kette(VB.stand(db),db,['freund','f0'],['misch'],['bot+']);assert.deepEqual(VB.gegner(sv,db).map(g=>!!g.bot),[false,true,true]);assert.ok(VB.pruefe(sv,db).ok);
 assert.throws(()=>VB.aendere(sv,'freund','f1',db),/Höchstens vier/);assert.throws(()=>VB.aendere(sv,'bot+',undefined,db),/Höchstens vier/);
 sv=kette(sv,db,['bot-','1'],['bot-','0']);assert.equal(sv.misch,false);assert.equal(VB.gegner(sv,db).length,1);
 sv=kette(VB.stand(db),db,['wer','computer'],['art','stufe'],['misch'],['freund','f3']);assert.deepEqual(VB.gegner(sv,db).map(g=>g.name).slice(1),['Emil']);assert.ok(VB.pruefe(sv,db).ok);
});
test('Doppel: drei verschiedene Freunde, kein Computer; Tausch statt doppelter Auswahl',()=>{
 assert.match(VB.pruefe(VB.aendere(VB.stand(basis(2)),'familie','team',basis(2)),basis(2)).text,/fehlt noch einer/);
 const db=basis(4);let sv=VB.aendere(VB.stand(db),'familie','team',db);assert.ok(VB.pruefe(sv,db).ok);sv=VB.aendere(sv,'team0','f2',db);assert.equal(new Set(sv.team).size,3);assert.deepEqual(sv.team,['f2','f1','f0']);assert.ok(!seite(sv,db).includes('Gegen den Computer'));
 assert.deepEqual(VB.werte(sv,db),{partner:'f2',opponentA:'f1',opponentB:'f0',mode:501,legs:1});
});
test('Ähnliche und lange Namen: Suche, voller Name im Titel, Partie startet statt abzubrechen',()=>{
 const lang='Maximilian Oberhuber-Lindenthal von und zu Hohenstaufen der Dritte',db=basis(0,{friends:[{id:'a',name:'Ben'},{id:'b',name:'Bennet'},{id:'c',name:lang},...[1,2,3,4,5].map(i=>({id:'x'+i,name:'Gast '+i}))]});
 const sv=kette(VB.stand(db),db,['wer','freunde'],['freund','c']),h=seite(sv,db,{suche:'benn'});assert.ok(h.includes('vb:freund:b"')&&!h.includes('vb:freund:a"')&&h.includes('vb:freund:c"'),'gewählte bleiben sichtbar');assert.ok(h.includes('title="'+lang+'"'));
 const m=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'alternate',first:1},players:[{name:'Anna',bot:null},{name:lang,bot:null}],seed:1},['ich','c']);assert.equal(m.options.players[1].name.length,40);assert.ok(m.options.players[1].name.endsWith('…'));
});
test('Gespeicherte Spielvorgaben gelten; neue Vorgaben ersetzen eigene Regeln, nicht die Mitspieler',()=>{
 let db=Profiles.setMatchDefaults(basis(2),{mode:'301',legs:'3',sets:'1',start:'double',end:'master',starter:'loser'}),sv=VB.stand(db);assert.deepEqual([sv.mode,sv.legs,sv.start,sv.end,sv.danach],[301,3,'double','master','loser']);
 sv=kette(sv,db,['freund','f1'],['mode','701']);assert.equal(VB.stand(db,sv).mode,701);
 db=Profiles.setMatchDefaults(db,{mode:'101',legs:'2',sets:'1',start:'straight',end:'double',starter:'random'});const n=VB.stand(db,sv);assert.deepEqual([n.mode,n.legs,n.beginnt,n.freunde],[101,2,'random',['f1']]);assert.equal(VB.werte(n,db).starter,'random');
});
test('Kaputter oder veralteter gespeicherter Stand führt zu gültigen Vorgaben',()=>{
 const db=basis(2);for(const x of [null,5,'x',[],{spiel:'weg',wer:'?',freunde:['nein'],bots:[{art:'?',stufe:99}],team:['a'],vorgabe:'x'}]){const sv=VB.stand(db,x);assert.equal(sv.spiel,'x01');assert.equal(sv.bots.length,1);seite(sv,db);}
 const weg=kette(VB.stand(db),db,['freund','f1']);assert.deepEqual(VB.stand({...db,friends:[db.friends[0]]},weg).freunde,[]);
});
test('Namen werden maskiert',()=>{const db=basis(0,{friends:[{id:'a',name:'<img src=x>'}]});assert.ok(!seite(VB.stand(db),db).includes('<img'));});

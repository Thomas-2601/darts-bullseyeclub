// Computergegner 4 über die Startwege der App: Karriere, Pokale, alle Spiele, Sicherung, Referenzwerte und mitgelieferte Beispiele.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import * as S from '../web/store.mjs';
import * as V from '../web/modes.mjs';
import * as B from '../web/verified-backup.mjs';
import {referenceLevels} from '../web/sparring-center.mjs';
import {BOT_TYPES} from '../web/bot-preferences.mjs';
import {plan,SOLL} from '../tools/bots4.mjs';
const date='2026-12-27T12:00:00Z',kopie=x=>JSON.parse(JSON.stringify(x));
const saison=o=>M.createSeason({careerId:'k',playerId:'p',playerName:'Test',division:3,seed:5,legsToWin:1,ladderVersion:2,...o});
/** Spielt die Saison zu Ende; die eigene Partie gewinnt die Heimseite mit sauberem 501. */
function saisonSpielen(c){for(let r;(r=M.currentRound(c))!=null;){c=M.simulateRoundBots(c,E,{endedAt:date}).competition;const f=M.nextHumanFixture(c);if(!f)continue;
 const o=M.fixtureOptions(c,f.id),m=E.createMatch(o);while(!m.finished){if(E.currentPlayer(m).bot!=null)E.playBotVisit(m);else{const p=E.currentPlayer(m);for(const h of p.remaining===501||p.remaining===321?[[20,3],[20,3],[20,3]]:[[20,3],[19,3],[12,2]])E.throwDart(m,E.dart(...h));}}
 c=M.commitFixtureResult(c,f.id,E.toRecord(m),date);}return c;}
test('Karriere: neue Saison nutzt Modell 4 mit festen Stilen, alte Saisons bleiben, Pokal erbt, Sicherung prüft beide',()=>{
 for(const botVersion of [undefined,4]){
  const c=saison({botVersion}),o=c.fixtures.map(f=>({...f})).filter(f=>f.round===1).map(f=>M.fixtureOptions(c,f.id));
  assert.equal('botVersion' in c,botVersion===4);
  for(const x of o){assert.equal(x.botVersion,botVersion);for(const p of x.players)assert.equal(p.type!==undefined,botVersion===4&&p.bot!=null);}
  const fertig=saisonSpielen(c);assert.ok(fertig.fixtures.every(f=>f.result));assert.deepEqual(B.verifyCompetition(kopie(fertig)),fertig);
  const pokal=M.createCup({season:fertig,cupId:'cup',legsToWin:1});assert.equal(pokal.botVersion,botVersion);
  assert.equal(M.nextSeason(fertig).botVersion,botVersion);assert.equal(M.nextSeason(fertig,{botVersion:4}).botVersion,4,'eine neue Saison darf umsteigen, die alte bleibt');
 }
 assert.throws(()=>saison({botVersion:3}));
});
test('Jedes Spiel läuft über den Startweg der App zu Ende, ist nach dem Laden gleich und geht durch die Sicherung',()=>{
 for(const game of Object.keys(V.GAMES)){
  let a=V.newMode({id:'x-'+game,game,players:[{name:'A',bot:8,type:'scorer'},{name:'B',bot:7,type:'doubles'}],playerIds:['bot:8','bot:7'],seed:31,slots:9});
  assert.equal(a.engineVersion,V.MODE_VERSION);const l=V.modeLaeufer(a);let n=0;while(!l.stand().finished){l.bot();n++;assert.ok(n<2000,game);}
  a={...a,actions:Array.from({length:n},()=>({type:'bot'}))};const s=V.replayMode(kopie(a));assert.deepEqual(kopie(s),kopie(l.stand()),game);assert.equal(s.botModell,4,game);
  const d=V.finishMode({...S.fresh(),active:a},date);assert.equal(d.modeMatches.length,1);assert.deepEqual(kopie(B.verifyModeOrTeam(kopie(d.modeMatches[0]),'modeMatches')),kopie(d.modeMatches[0]),game);
 }
});
test('Ohne Computer ändert sich an den Spielen nichts, frühere Kennungen bleiben gültig',()=>{
 for(const game of Object.keys(V.GAMES)){const a=V.newMode({id:'m',game,players:[{name:'A'},{name:'B'}],playerIds:['a','b'],seed:1,slots:9});assert.equal(V.replayMode(a).botModell,undefined);}
 const a=V.newMode({id:'m',game:'cricket-standard',players:[{name:'A',bot:5},{name:'B'}],playerIds:['bot:5','b'],seed:1,slots:9});
 assert.notDeepEqual(V.replayMode({...a,actions:[{type:'bot'}]}).log,V.replayMode({...a,engineVersion:V.VARIANT_BOTS_VERSION,actions:[{type:'bot'}]}).log);
});
test('Referenzwerte: Stufen steigen, liegen im Zielbereich, Stile gleich stark',()=>{
 const ref=referenceLevels('balanced');
 for(const type of BOT_TYPES)referenceLevels(type).forEach((r,i,l)=>{const [a,b]=E.LEVEL_TARGETS[i];assert.ok(r.average>=a&&r.average<=b,type+' '+(i+1));assert.ok(!i||r.average>l[i-1].average);assert.ok(Math.abs(ref[i].average/r.average-1)<=SOLL.stilDarts);});
});
test('Mitgelieferte Beispiele lassen sich nachspielen und halten, was sie versprechen',()=>{
 const {beispiele}=JSON.parse(fs.readFileSync(new URL('../../docs/bots4/beispiele.json',import.meta.url),'utf8'));assert.ok(beispiele.length>=5);
 for(const x of beispiele){const m=S.replay({kind:'match',id:'b',playerIds:['bot:1','bot:2'],engineVersion:x.engineVersion,options:x.options,actions:Array.from({length:x.botZuege},()=>({type:'bot'}))});assert.ok(m.finished,x.text);
  const zahl=+x.text.match(/: \D*(\d+)/)[1];if(x.text.startsWith('Kürzestes'))assert.equal(m.log.filter(d=>d.player===m.winner).length,zahl);if(x.text.startsWith('Höchstes'))assert.equal(m.visits.at(-1).points,zahl);if(x.text.startsWith('Längste'))assert.equal(m.log.length,zahl);}
});
test('Simulationsplan: voller Umfang, eindeutige und lückenlose Teilserien',()=>{
 const t=plan(1);assert.equal(new Set(t.map(x=>x.id)).size,t.length);const n=new Map();for(const x of t){assert.equal(x.daten.von,n.get(x.serie)??0);n.set(x.serie,x.daten.bis);}
 for(const seed of [12345,987654])for(let s=1;s<=10;s++)assert.equal(n.get(`x01-solo/balanced/${s}/${seed}`),5000);
 for(const g of Object.keys(V.GAMES))for(let s=1;s<=10;s++)assert.equal(n.get(`modus-gleich/${g}/${s}`),1000);
});

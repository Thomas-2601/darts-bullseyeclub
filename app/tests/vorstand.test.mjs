// Weg zurück: Der Bestand vor Version 2.0 wird genau einmal und unverändert beiseitegelegt und ergibt eine gültige Vollsicherung.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as Full from '../web/full-backup.mjs';
import {leseRoh,merkeVorstand,istVorstand,vorstandDaten,vorstandVoll} from '../web/vorstand.mjs';
import {partienLager} from '../web/partien-lager.mjs';
import {ALT_KEY} from '../web/wurf-archiv.mjs';
const lager=()=>{let v;return {n:0,lese:async()=>v,async lege(x){this.n++;v=structuredClone(x);}};};
const speicher=o=>({getItem:k=>o[k]??null});
const alt={...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'}],active:S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[{name:'Anna',bot:null},{name:'Ben',bot:null}],seed:7},['ich','v'])};
const wurf=[{id:'ad-1',t:'2026-12-20T10:00:00.000Z',seq:1,hit:'T20',pos:{x:1,y:103},spieler:'ich'}];
test('Alter Bestand wird bytegleich abgelegt, zweiter Start ändert nichts, neue Daten verdrängen ihn nicht',async()=>{
 const l=lager(),roh=JSON.stringify(alt),g=leseRoh(speicher({[S.KEY]:roh,[ALT_KEY]:JSON.stringify(wurf)}),S.KEY);
 const a=await merkeVorstand(g,{ablage:l,jetzt:()=>'2026-12-27T10:00:00.000Z'});assert.equal(a.roh,roh);assert.equal(l.n,1);
 for(const spaeter of [roh,JSON.stringify({...alt,profile:{id:'ich',name:'Neu'}}),JSON.stringify({...alt,wurfEingang:{version:1}}),null])assert.deepEqual(await merkeVorstand({roh:spaeter,wuerfe:null},{ablage:l}),a);
 assert.equal(l.n,1);
});
test('Leere App, neuer Bestand und unlesbare Daten legen nichts ab',async()=>{
 for(const roh of [null,'{kaputt',JSON.stringify(S.fresh()),JSON.stringify({...alt,wurfEingang:{version:1}})]){const l=lager();assert.equal(istVorstand(roh),false);assert.equal(await merkeVorstand({roh,wuerfe:null},{ablage:l}),null);assert.equal(l.n,0);}
});
test('Fehler beim Ablegen wird gemeldet und behauptet keinen Erfolg',async()=>{
 await assert.rejects(merkeVorstand({roh:JSON.stringify(alt),wuerfe:null},{ablage:{lese:async()=>undefined,lege:async()=>{throw Error('voll');}}}),/voll/);
});
test('Abgelegter Stand ergibt eine prüfbare Vollsicherung mit laufendem Spiel und alten Würfen',async()=>{
 const l=lager(),v=await merkeVorstand({roh:JSON.stringify(alt),wuerfe:JSON.stringify(wurf)},{ablage:l}),datei=JSON.stringify(await Full.makeSnapshot(vorstandDaten(v))),p=await Full.inspectSnapshot(datei);
 assert.deepEqual(p.data,{...alt,autodartsWuerfe:wurf});assert.equal(p.summary.active,'match');assert.ok(!('wurfEingang' in p.data));
});
test('Rückweg aus Version 1.18.12: ausgelagerte Partien stehen vollständig in der Datei, fehlende werden gezählt',async()=>{
 const m=new Map(),oeffne=async()=>({lies:async r=>new Map(r.map(x=>[x,m.get(x)])),schreibe:async p=>{for(const [r,t] of p)m.set(r,t);}});
 const voll={...alt,trainingSessionsV1:Array.from({length:30},(_,i)=>({id:'t'+i,text:'x'.repeat(1000)}))},a=partienLager({oeffne});await a.auslagern(voll,{grenze:5000,ziel:3000});
 const roh=JSON.stringify(a.verdichte(voll)),v=await merkeVorstand({roh,wuerfe:JSON.stringify(wurf)},{ablage:lager()});assert.ok(JSON.parse(v.roh).trainingSessionsV1.length<30);
 assert.deepEqual(await vorstandVoll(v,partienLager({oeffne})),{d:{...voll,autodartsWuerfe:wurf},fehlend:0});
 m.delete([...m.keys()][0]);assert.equal((await vorstandVoll(v,partienLager({oeffne}))).fehlend,1);
});

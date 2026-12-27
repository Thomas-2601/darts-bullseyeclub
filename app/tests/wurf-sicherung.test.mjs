// Etappe 1: Sicherung und Archiv mit offener Klärung, Fehlerfälle ohne Teilimport, Archiv-Wiederanlauf.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as F from '../web/full-backup.mjs';
import * as CB from '../web/crypto-backup.mjs';
import * as W from '../web/wurf-eingang.mjs';
import * as R from '../web/release-safety.mjs';
import {oeffneArchiv,ALT_KEY} from '../web/wurf-archiv.mjs';
const t='2026-12-27T10:00:00.000Z',ev=(nr,hit,x={})=>({typ:'wurf',nr,seq:nr,id:'q1:'+nr,hit,pos:{x:1,y:2},aufnahme:1,dart:nr,at:t,...x});
const status=(nr,liste=[],epoch='q1')=>({epoch,nr,reachable:true,basis:{liste,at:t}});
function offenerFall(){
 const active=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[{name:'Anna',bot:null},{name:'Ben',bot:null}],seed:7},['ich','v']);
 let db={...S.fresh(),profile:{id:'ich',name:'Anna'},friends:[{id:'v',name:'Ben'}],active};
 db=W.empfange(db,{status:status(0)});db=W.empfange(db,{status:status(3),events:[ev(1,'T20'),ev(2,'S5'),{typ:'entnahme',nr:3,aufnahme:1,darts:2,at:t}]},{jetzt:Date.parse(t)});
 return W.verarbeite(db).db;
}
test('Vollsicherung mit offener Klärung: in leerem Profil identisch wiederhergestellt und lösbar',async()=>{
 const db=offenerFall();assert.equal(W.fallAnsicht(db).grund,'unvollstaendig');
 const wuerfe=W.archivAnwenden([],W.eingang(db).archiv),v=await F.inspectSnapshot(JSON.stringify(await F.makeSnapshot({...db,autodartsWuerfe:wuerfe})));
 const {autodartsWuerfe,...rest}=v.data;assert.deepEqual(autodartsWuerfe,JSON.parse(JSON.stringify(wuerfe)));
 const leer=W.empfange(S.fresh(),{status:status(9,[],'q2')});assert.ok(F.pristine(leer),'Lesestand allein zählt nicht als Nutzerdaten');
 const neu=F.restoreSnapshot(leer,{data:rest});
 assert.deepEqual(neu.active,db.active);assert.deepEqual(neu.friends,db.friends);assert.equal(W.eingang(neu).epoch,'q2');assert.equal(W.eingang(neu).nr,9);assert.equal(W.eingang(neu).erledigt.q1,2);
 const a=W.fallAnsicht(neu);assert.deepEqual([a.spieler,a.rest,a.fehlende],['Anna',436,1]);
 const r=W.entscheide(neu,{id:a.id,marke:a.marke,option:'uebernehmen'});assert.equal(r.ok,true);assert.equal(W.lage(r.db.active).name,'Ben');
});
test('Übungsziele und vorgemerkte Übung überstehen Voll- und verschlüsselte Sicherung unverändert',async()=>{
 const db={...offenerFall(),uebungsziele:{ich:{'segment:D16':{ziel:25,bis:'2027-01-31'}}},vorgemerkt:{ich:{mode:'segment',options:{target:'D16',limit:30},grund:'Matchbericht'}}},text=JSON.stringify(await F.makeSnapshot(db));
 const offen=await CB.decryptBackup(JSON.stringify(await CB.encryptBackup(text,'richtig-lang-1')),'richtig-lang-1');
 for(const roh of [text,typeof offen==='string'?offen:JSON.stringify(offen)]){const neu=F.restoreSnapshot(S.fresh(),await F.inspectSnapshot(roh));assert.deepEqual(neu.uebungsziele,db.uebungsziele);assert.deepEqual(neu.vorgemerkt,db.vorgemerkt);}
});
test('Beschädigt, falsches Passwort, belegtes Ziel, kaputter Eingang: nichts wird übernommen',async()=>{
 const db=offenerFall(),snap=await F.makeSnapshot(db),text=JSON.stringify(snap);
 await assert.rejects(F.inspectSnapshot(text.replace('T20','T19')),/Prüfsumme|beschädigt/i);await assert.rejects(F.inspectSnapshot(text.slice(0,-40)));
 const zu=await CB.encryptBackup(text,'richtig-lang-1');await assert.rejects(CB.decryptBackup(JSON.stringify(zu),'falsch-lang-22'));
 assert.throws(()=>F.restoreSnapshot(db,{data:db}),/unbenutztem/);
 await assert.rejects(async()=>F.inspectSnapshot(JSON.stringify(await F.makeSnapshot({...db,wurfEingang:{version:1,epoch:5}}))),/Wurfeingang/);
});
test('Speicher voll beim Wiederherstellen: alter Stand bleibt unverändert',()=>{
 const m=new Map(),s=R.openLocalSession({getItem:k=>m.get(k)??null,setItem:()=>{const e=Error('x');e.name='QuotaExceededError';throw e;}});
 assert.throws(()=>s.commit(offenerFall()),/Speicher voll/);assert.equal(m.size,0);
});
function ablage(){const m=new Map();let migriert=false;return {m,kaputt:false,art:'test',async lade(){return {rows:[...m.values()],migriert};},async schreibe(rows,o={}){if(this.kaputt)throw Error('Platte voll');if(o.leeren)m.clear();rows.forEach(r=>m.set(r.id,r));if(o.migriert)migriert=true;}};}
const speicher=o=>({getItem:k=>o[k]??null,setItem:(k,v)=>{o[k]=v;}});
test('Archiv: Altbestand einmal übernehmen, doppelt starten, Fehler beim Schreiben bleibt offen',async()=>{
 const alt=[{id:'ad-1-x',t,hit:'S20',pos:null,spieler:'ich'}],o={[ALT_KEY]:JSON.stringify(alt)},l=ablage();
 for(let i=0;i<2;i++){const a=oeffneArchiv({storage:speicher(o),ablage:l});await a.bereit;assert.equal(a.rows().length,1);assert.equal(a.rows()[0].art,'alt');}
 assert.equal(o[ALT_KEY],JSON.stringify(alt),'alte Quelle unangetastet');
 const a=oeffneArchiv({storage:speicher(o),ablage:l});await a.bereit;const auf=W.eingang(offenerFall()).archiv;
 l.kaputt=true;await assert.rejects(a.anwenden(auf),/Platte voll/);assert.equal(a.rows().length,1,'nicht als gespeichert anzeigen');
 l.kaputt=false;await a.anwenden(auf);await a.anwenden(auf);assert.equal(a.rows().length,3);assert.equal(l.m.size,3);
 await a.anwenden([{op:'zurueck',ref:'q1:2'}]);assert.equal(a.gueltig().length,2);assert.equal(a.rows().length,3);
});

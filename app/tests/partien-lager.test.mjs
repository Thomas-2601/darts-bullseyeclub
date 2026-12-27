// Lange Historie: Der Spielstand passt nicht mehr in localStorage. Ältere Partien liegen dann im Partienlager, ohne dass etwas fehlt.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as R from '../web/release-safety.mjs';
import * as F from '../web/full-backup.mjs';
import {partienLager,GRENZE,ZIEL} from '../web/partien-lager.mjs';
const PLATZ=5_242_308; // gemessen in Chrome, Zeichen je Herkunft
function partie(id,seed=1){
 let db={...S.fresh(),friends:[{id:'v',name:'Ben'}],active:S.newMatch({mode:101,start:'straight',end:'straight',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:0},players:[{name:'A',bot:null},{name:'B',bot:null}],seed},['local-player','v'])};
 for(const hit of ['T20','S1','S20','S5','S5','S5','S20'])db={...db,active:S.matchAction(db.active,{type:'dart',hit})};
 return {...S.finishMatch(db,'2026-12-27T10:00:00.000Z').matches[0],id};
}
const vorlage=partie('x');
const viele=(n,ab=0)=>Array.from({length:n},(_,i)=>({...structuredClone(vorlage),id:'p'+(ab+i),notiz:'x'.repeat(30000)})); // so groß wie eine Partie 501
function speicher(){const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem(k,v){if(v.length>PLATZ){const e=Error('voll');e.name='QuotaExceededError';throw e;}m.set(k,v);}};}
function platte(){const m=new Map();const a={m,kaputt:false,vergisst:false,lies:async l=>new Map(l.map(r=>[r,m.get(r)])),schreibe:async p=>{if(a.kaputt)throw Error('Platte voll');if(!a.vergisst)for(const [r,t] of p)m.set(r,t);}};return a;}
async function starte(sp,pl){const l=partienLager({oeffne:async()=>pl});await l.lade(sp.getItem(S.KEY));const s=R.openLocalSession(sp,l);return {l,s,db:s.initial};}
async function spiele(x,sp,n,ab){for(const p of viele(n,ab)){x.db=x.s.commit({...x.db,matches:[...x.db.matches,p]});if(x.s.groesse()>GRENZE&&await x.l.auslagern(x.db))x.s.commit(x.db);}return x;}

test('Ohne Lager ist nach rund 160 Partien Schluss, mit Lager laufen 400 durch und überstehen den Neustart in Reihenfolge',async()=>{
 const eng=speicher(),alt=R.openLocalSession(eng);let db=alt.initial,n=0;assert.throws(()=>{for(const p of viele(400)){db=alt.commit({...db,matches:[...db.matches,p]});n++;}},/Speicher voll/);assert.ok(n>120&&n<200,String(n));
 const sp=speicher(),pl=platte(),x=await spiele(await starte(sp,pl),sp,400,0);
 assert.ok(sp.getItem(S.KEY).length<=GRENZE);assert.ok(pl.m.size>300);
 const y=await starte(sp,pl);assert.deepEqual(y.db,x.db);assert.deepEqual(y.db.matches.map(p=>p.id),Array.from({length:400},(_,i)=>'p'+i));assert.equal(y.db.lager,undefined);assert.equal(y.l.status().fehlend,0);
 assert.equal(S.getAdaptedMatches(y.db).length,400);
});
test('Kleiner Bestand bleibt Zeichen für Zeichen wie bisher',async()=>{
 const sp=speicher(),x=await starte(sp,platte()),db={...S.fresh(),matches:viele(20)};x.s.commit(db);assert.equal(sp.getItem(S.KEY),JSON.stringify(db));assert.equal(await x.l.auslagern(db),0);
});
test('Platte voll, Schreiben ohne Wirkung oder Absturz dazwischen: nichts geht verloren',async()=>{
 for(const f of ['kaputt','vergisst']){
  const sp=speicher(),pl=platte(),x=await starte(sp,pl),db={...S.fresh(),matches:viele(120)};x.s.commit(db);const vorher=sp.getItem(S.KEY);pl[f]=true;
  await assert.rejects(x.l.auslagern(db));x.s.commit(db);assert.equal(sp.getItem(S.KEY),vorher);assert.ok(x.l.status().fehler);
  pl[f]=false;assert.ok(await x.l.auslagern(db)>0);
  // Absturz nach dem Ablegen, vor dem Speichern: der alte Spielstand ist noch vollständig.
  assert.deepEqual((await starte(sp,pl)).db,db);x.s.commit(db);assert.ok(sp.getItem(S.KEY).length<ZIEL+40000);assert.deepEqual((await starte(sp,pl)).db,db);
 }
});
test('Geänderte und gelöschte Partien: die neue Fassung gilt, Gelöschtes kommt nicht zurück',async()=>{
 const sp=speicher(),pl=platte(),x=await starte(sp,pl);let db={...S.fresh(),matches:viele(120)};x.s.commit(db);await x.l.auslagern(db);
 db={...db,matches:db.matches.filter(p=>p.id!=='p3').map(p=>p.id==='p5'?{...p,notiz:'neu'}:p)};x.s.commit(db);
 const y=await starte(sp,pl);assert.deepEqual(y.db,db);assert.equal(y.db.matches[4].notiz,'neu');
});
test('Ablage nicht lesbar oder beschädigt: Meldung, Verweise bleiben, später ist alles wieder da',async()=>{
 const sp=speicher(),pl=platte(),x=await starte(sp,pl),db={...S.fresh(),matches:viele(120)};x.s.commit(db);await x.l.auslagern(db);x.s.commit(db);
 const l=partienLager({oeffne:async()=>{throw Error('gesperrt');}});await l.lade(sp.getItem(S.KEY));const s=R.openLocalSession(sp,l),fehlt=l.status().fehlend;assert.ok(fehlt>50);assert.equal(s.initial.matches.length,120-fehlt);
 s.commit({...s.initial,matches:[...s.initial.matches,...viele(1,900)]});
 const y=await starte(sp,pl);assert.equal(y.db.matches.length,121);assert.equal(y.db.matches.at(-1).id,'p900');assert.equal(y.l.status().fehlend,0);
 const erster=[...pl.m.keys()][0];pl.m.set(erster,pl.m.get(erster).replace('xxx','yyy'));const z=await starte(sp,pl);assert.equal(z.l.status().fehlend,1);assert.equal(z.db.matches.length,120);
});
test('Version 1.18.11 öffnet den Bestand, spielt weiter, und 2.0 findet danach beides',async()=>{
 const sp=speicher(),pl=platte(),x=await starte(sp,pl),db={...S.fresh(),matches:viele(120)};x.s.commit(db);await x.l.auslagern(db);x.s.commit(db);
 const alt=R.openLocalSession(sp),jung=alt.initial.matches.length;assert.ok(jung>=20&&jung<120); // ohne Lager, so liest die alte Version
 alt.commit({...alt.initial,matches:[...alt.initial.matches,...viele(2,500)]});
 const y=await starte(sp,pl);assert.deepEqual(y.db.matches,[...db.matches,...viele(2,500)]);
});
test('Import kopiert alle Einträge: Kopien werden wiedererkannt, der Speicher läuft nicht über',async()=>{
 const sp=speicher(),pl=platte(),x=await spiele(await starte(sp,pl),sp,260,0),kopie=JSON.parse(JSON.stringify(x.db));
 assert.ok(JSON.stringify(kopie).length>PLATZ);x.s.commit(kopie);assert.ok(sp.getItem(S.KEY).length<=GRENZE);assert.deepEqual((await starte(sp,pl)).db,kopie);
});
test('Vollsicherung mit 700 Partien (über 16 MB): vollständig, geprüft und in leerem Speicher wiederhergestellt',async()=>{
 const db={...S.fresh(),friends:[{id:'v',name:'Ben'}],matches:viele(700)},v=await F.inspectSnapshot(JSON.stringify(await F.makeSnapshot(db)));assert.ok(JSON.stringify(db).length>16*1024*1024);
 const sp=speicher(),pl=platte(),x=await starte(sp,pl),neu=F.restoreSnapshot(x.db,v);assert.throws(()=>x.s.commit(neu),/Speicher voll/);
 await x.l.auslagern(neu);x.s.commit(neu);assert.deepEqual((await starte(sp,pl)).db.matches,db.matches);
});

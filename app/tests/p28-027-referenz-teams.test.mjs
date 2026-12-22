// 0.27.1 AP04/AP06: Teamliga in der Oberfläche und Referenzvergleich mit festen Regeln.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as CS from '../engine/src/engine/competition-store.js';
import * as R from '../modules/src/reports.mjs';

test('Abweichung wird nach festen Regeln eingeordnet, zu kleine Stichproben bleiben ohne Urteil', () => {
 const big=v=>({value:v,sample:100});
 assert.equal(R.classifyDeviation('average3',big(50),big(40)).status,'besser');
 assert.equal(R.classifyDeviation('average3',big(40),big(50)).status,'schlechter');
 assert.equal(R.classifyDeviation('average3',big(41),big(40)).status,'im Rahmen');
 assert.equal(R.classifyDeviation('checkoutPct',{value:30,sample:100},{value:20,sample:100}).status,'besser');
 assert.equal(R.classifyDeviation('average3',{value:50,sample:10},big(40)).status,'zu wenig Daten');
 assert.equal(R.classifyDeviation('first9',{value:null,sample:100},big(40)).status,'zu wenig Daten');
 assert.throws(()=>R.classifyDeviation('unbekannt',big(1),big(1)),/Unbekannte/);
});

test('Referenzvergleich ohne Daten: alle Zeilen ohne Urteil', () => {
 const r=R.referenceComparison([],{asOf:'2026-12-22T10:00:00Z',timeZone:'Europe/Berlin',playerId:'local-player'},30);
 assert.equal(r.referenceDays,90);
 assert.equal(r.rows.length,3);
 assert.ok(r.rows.every(x=>x.status==='zu wenig Daten'));
});

test('Teamliga über die Oberfläche anlegen', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000,dataset:{}}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 await import('../web/app.mjs');
 events.click({target:{closest:()=>({dataset:{nav:'cups'}})}});
 events.submit({preventDefault(){},target:{id:'league-form',values:{name:'Teamabend',players:'',teams:'Die Adler: Anna, Ben\nDie Falken: Clara, Dora',legs:'2'},dataset:{}}});
 assert.equal(node('#notice').textContent,'');
 const state=JSON.parse(storage.get(S.KEY));
 const league=state.leagues.at(-1);
 assert.equal(league.teams.length,2);
 assert.deepEqual(league.players,['Die Adler','Die Falken']);
 assert.ok(node('#app').innerHTML.includes('Die Adler'));
 assert.equal(CS.checkTeamList(league.teams).length,2);
});

test('Berichts-Export enthält den Referenzvergleich', async () => {
 const rep=(await import('../modules/src/reports.mjs')).playerReport({legs:[]},{asOf:'2026-12-22T10:00:00Z',timeZone:'Europe/Berlin',playerId:'local-player',days:30});
 assert.equal(rep.reference.referenceDays,90);
 assert.equal(rep.reference.rows.length,3);
});

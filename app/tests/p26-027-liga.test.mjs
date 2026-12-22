// 0.27.1 AP04: Eigenständige Liga, Engine-Regeln und Oberfläche.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as CS from '../engine/src/engine/competition-store.js';

test('Engine: Liga mit Spielplan, Dublettenschutz und Tabelle', () => {
 let l=CS.createLeague({name:'Test',players:['Anna','Ben','Clara'],legsToWin:2});
 l=CS.recordLeagueResult(l,{a:'Anna',b:'Ben',legsA:2,legsB:0});
 assert.throws(()=>CS.recordLeagueResult(l,{a:'Ben',b:'Anna',legsA:0,legsB:2}),/bereits eingetragen/);
 assert.throws(()=>CS.recordLeagueResult(l,{a:'Anna',b:'Dora',legsA:2,legsB:0}),/Spielplan/);
 assert.throws(()=>CS.recordLeagueResult(l,{a:'Anna',b:'Clara',legsA:3,legsB:0}));
 const rows=CS.leagueTable(l);
 assert.equal(rows[0].name,'Anna');
 assert.equal(rows[0].points,2);
 assert.equal(rows.find(r=>r.name==='Ben').points,0);
});

test('Engine: ungültige Liga wird abgelehnt', () => {
 assert.throws(()=>CS.createLeague({name:'x',players:['Nur einer']}));
 assert.throws(()=>CS.createLeague({name:'x',players:['A','B'],legsToWin:0}));
});

test('Oberfläche: Liga anlegen, Ergebnisse eintragen, Tabelle zeigt Sieger', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000,dataset:{}}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 globalThis.confirm=()=>true;
 const sel=(kind,value)=>events.click({target:{closest:()=>({dataset:{[kind]:value}})}});
 const submit=(id,values)=>events.submit({preventDefault(){},target:{id,values,dataset:{}}});
 await import('../web/app.mjs');
 sel('nav','cups');
 submit('league-form',{name:'Ligaabend',players:'Anna\nBen\nClara',legs:'2'});
 assert.equal(node('#notice').textContent,'');
 const html=()=>node('#app').innerHTML;
 assert.ok(html().includes('Ligaabend'));
 // Drei Paarungen eintragen: Anna gewinnt zweimal.
 submit('league-result',{pair:'0',legsA:'2',legsB:'0'});
 submit('league-result',{pair:'0',legsA:'2',legsB:'1'});
 submit('league-result',{pair:'0',legsA:'0',legsB:'2'});
 assert.ok(html().includes('Alle Paarungen sind eingetragen'));
 const state=JSON.parse(storage.get(S.KEY));
 assert.equal(state.leagues.length,1);
 assert.equal(state.leagues[0].results.length,3);
 assert.equal(CS.leagueTable(state.leagues[0])[0].name,'Anna');
});

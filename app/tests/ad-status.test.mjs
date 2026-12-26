// Etappe 1.3: Statuszeile und Stillehinweis nur bei belegbarem Zustand.
import test from 'node:test';
import assert from 'node:assert/strict';
import {adStatusView,stilleHinweis,STILLE_SCHWELLE_MS} from '../web/ad-status.mjs';

test('Statuszeile: jeder Zustand mit belegbarer Angabe', ()=>{
  const k=o=>adStatusView(o).key;
  assert.equal(k({}),'unbekannt');
  assert.equal(k({reachable:false,on:false}),'autodarts-oeffnen');
  assert.equal(k({reachable:false,on:true}),'desktop-nicht-erreichbar');
  assert.equal(k({reachable:true,state:'stopped',on:false}),'auf-start');
  assert.equal(k({reachable:true,state:'stopped',on:true}),'auf-start');
  assert.equal(k({reachable:true,state:'throw',on:true}),'verbunden');
  assert.equal(k({reachable:true,state:'throw',on:false}),'verbinden');
  assert.equal(k({reachable:true,state:'throw',on:true,offen:1}),'aufnahme-pruefen');
  assert.equal(k({reachable:null,installed:false}),'nicht-installiert');
});

test('Grünes Signal nur bei bestätigter Verbindung', ()=>{
  assert.notEqual(adStatusView({reachable:true,state:'stopped',on:true}).tone,'ok');
  assert.equal(adStatusView({reachable:true,state:'throw',on:true}).tone,'ok');
  assert.notEqual(adStatusView({reachable:false,on:true}).tone,'ok');
});

test('Timeout allein behauptet keinen beendeten Prozess', ()=>{
  // Nicht erreichbar heißt nur „nicht erreichbar“, nie „Autodarts beendet“.
  const v=adStatusView({reachable:false,on:false});
  assert.doesNotMatch(v.label,/beendet|geschlossen/i);
});

test('Stillehinweis: nur im wartenden menschlichen Zug, ab 45 Sekunden', ()=>{
  assert.equal(STILLE_SCHWELLE_MS,45000);
  const t0=1_000_000;
  assert.equal(stilleHinweis({aktiv:true,letzterWurfMs:t0,jetztMs:t0+44999}),false);
  assert.equal(stilleHinweis({aktiv:true,letzterWurfMs:t0,jetztMs:t0+45000}),true);
  assert.equal(stilleHinweis({aktiv:false,letzterWurfMs:t0,jetztMs:t0+90000}),false,'Bot, Pause, Entnahme etc.');
  assert.equal(stilleHinweis({aktiv:true,letzterWurfMs:null,jetztMs:t0+90000}),false,'ohne Referenz kein Hinweis');
});

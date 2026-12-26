import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vergleicheWurf,zusammenfassen,SCHWELLE_MM} from '../src/abweichung.mjs';

test('gleiches Feld, nahe beieinander: gleich, nicht markiert',()=>{
 const v=vergleicheWurf({adFeld:'T20',adPos:{x:0,y:-103},kamFeld:'T20',kamPos:{x:2,y:-101}});
 assert.equal(v.status,'gleich');assert.equal(v.markieren,false);assert.equal(v.feldGleich,true);
});

test('anderes Feld: abweichend und markiert, Abstand bleibt sichtbar',()=>{
 const v=vergleicheWurf({adFeld:'T20',adPos:{x:0,y:-103},kamFeld:'S20',kamPos:{x:0,y:-120}});
 assert.equal(v.status,'abweichend');assert.equal(v.markieren,true);assert.equal(v.feldGleich,false);
 assert.match(v.grund,/T20.*S20/);
});

test('gleiches Feld, aber mehr als 10 mm auseinander: abweichend',()=>{
 const v=vergleicheWurf({adFeld:'S5',adPos:{x:0,y:0},kamFeld:'S5',kamPos:{x:12,y:0}});
 assert.equal(v.status,'abweichend');assert.equal(v.markieren,true);assert.equal(v.abstandMm,12);
});

test('Schwelle ist 10 mm und wird über schwelleMm änderbar',()=>{
 assert.equal(SCHWELLE_MM,10);
 const a={adFeld:'S5',adPos:{x:0,y:0},kamFeld:'S5',kamPos:{x:12,y:0}};
 assert.equal(vergleicheWurf({...a,schwelleMm:15}).status,'gleich');
});

test('fehlendes Feld: unvollständig, nichts wird markiert',()=>{
 const v=vergleicheWurf({adFeld:'D16',kamFeld:null});
 assert.equal(v.status,'unvollstaendig');assert.equal(v.markieren,false);assert.equal(v.feldGleich,null);
});

test('fehlender Punkt: Feld zählt trotzdem, Abstand ist null',()=>{
 const v=vergleicheWurf({adFeld:'SB',kamFeld:'SB'});
 assert.equal(v.status,'gleich');assert.equal(v.abstandMm,null);
});

test('Zusammenfassung zählt Feld-Quote nur über vergleichbare Würfe',()=>{
 const z=zusammenfassen([
  vergleicheWurf({adFeld:'T20',kamFeld:'T20'}),
  vergleicheWurf({adFeld:'T20',kamFeld:'S20'}),
  vergleicheWurf({adFeld:'D1',kamFeld:null}),
 ]);
 assert.equal(z.gesamt,3);assert.equal(z.abweichend,1);assert.equal(z.unvollstaendig,1);
 assert.equal(z.feldVerglichen,2);assert.equal(z.feldGleich,1);assert.equal(z.feldQuote,0.5);
});

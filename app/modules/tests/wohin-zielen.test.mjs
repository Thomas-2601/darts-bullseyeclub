import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
// Erzeugte Würfe mit runder Streuung sd um den Mittelpunkt c
function wuerfe(sd,n,{ziel='T20',c={x:0,y:103},saat=5,je=100}={}){let s=saat;const r=()=>{s=s*16807%2147483647;return s/2147483647;},g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());return Array.from({length:n},(_,i)=>({partie:'p'+Math.floor(i/je),ziel,pos:{x:c.x+sd*g(),y:c.y+sd*g()}}));}
test('Enge Streuung: T20. Mittlere: T19. Sehr weite: Bull. Wie in der veröffentlichten Rechnung',()=>{
 const z=(sd,saat=5)=>M.wohinZielen(wuerfe(sd,600,{saat:saat*7919})).empfehlung,viele=sd=>Array.from({length:12},(_,i)=>z(sd,i+5));
 assert.ok(viele(8).every(e=>e.feld==='T20'&&!e.klar));assert.ok(viele(80).every(e=>e.feld==='DB'&&e.klar));
 const m=viele(28);assert.ok(m.every(e=>['T19','T7','T16'].includes(e.feld)),'unten links statt oben');assert.ok(m.filter(e=>e.klar).length>=4);
 assert.ok(viele(17).every(e=>!e.klar),'am Umschlagpunkt gibt es keinen klaren Unterschied');
});
test('Punkte stimmen mit direkt geworfenen Darts überein',()=>{
 for(const [feld,sd] of [['T20',12],['T19',25],['DB',40]]){const c=M.targetCenterMm(feld),l=wuerfe(sd,20000,{c,saat:77}).map(w=>M.field(Math.hypot(w.pos.x,w.pos.y)>170?'MISS':M.fieldAtPoint({x:w.pos.x,y:-w.pos.y})).points),echt=3*l.reduce((a,b)=>a+b,0)/l.length,z=M.wohinZielen(wuerfe(sd,600)).felder.find(x=>x.feld===feld).punkte;assert.ok(Math.abs(z-echt)<3,feld+' '+z+' statt '+echt);}
});
test('Die Lage der Gruppe spielt keine Rolle, nur ihre Streuung. Ganze Zahlen zählen, Doppel nicht',()=>{
 const a=M.eigeneStreuung(wuerfe(15,90)),b=M.eigeneStreuung(wuerfe(15,90,{c:{x:30,y:80}}));a.abstaende.forEach((p,i)=>assert.ok(Math.hypot(p.x-b.abstaende[i].x,p.y-b.abstaende[i].y)<1e-9));
 assert.equal(M.eigeneStreuung(wuerfe(15,90).map(w=>({...w,ziel:null,zielText:'20'}))).n,90);assert.equal(M.eigeneStreuung(wuerfe(15,90,{ziel:'D16'})).n,0);
});
test('Zu wenige, zu kleine oder ziellose Einheiten: keine Aussage, aber die fehlende Zahl',()=>{
 assert.deepEqual(M.wohinZielen(wuerfe(15,59)),{genug:false,n:59,fehlen:1,einheiten:1});assert.equal(M.wohinZielen([]).genug,false);
 assert.equal(M.wohinZielen(wuerfe(15,90,{je:8})).n,0,'Einheiten unter neun Darts');assert.equal(M.wohinZielen(wuerfe(15,90,{ziel:null})).n,0,'ohne bekanntes Ziel wird nichts angenommen');
});

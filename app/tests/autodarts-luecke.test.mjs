// Etappe 1.1: Ein Netzwerkfehler darf keinen Wurf verlieren oder doppelt buchen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createAutodartsSource} from '../tools/autodarts-source.mjs';

const T=(name)=>({segment:{name,number:Number(name.replace(/\D/g,''))||25,multiplier:name[0]==='T'?3:name[0]==='D'?2:1}});
const NETZ=new Error('netz weg');
function feed(stufen){
  let i=0;
  return async()=>{const s=stufen[Math.min(i++,stufen.length-1)];if(s instanceof Error)throw s;return {ok:true,json:async()=>s};};
}
const alle=src=>src.since(0).map(e=>e.hit);

test('Abruf-Lücke: Wurf nach Netzwerkfehler wird genau einmal und in Reihenfolge gebucht',async()=>{
  const src=createAutodartsSource({fetcher:feed([
    {throws:[]},
    {throws:[T('T20')]},
    NETZ,
    {throws:[T('T20'),T('S5')]},
    {throws:[T('T20'),T('S5'),T('D16')]},
  ]),interval:1e9});
  for(let i=0;i<5;i++)await src.pollOnce();
  assert.deepEqual(alle(src),['T20','S5','D16']);
});

test('Abruf-Lücke: Stand ohne Anschluss an den letzten bestätigten wird nicht still gebucht',async()=>{
  const src=createAutodartsSource({fetcher:feed([
    {throws:[]},
    {throws:[T('T20')]},
    NETZ,
    {throws:[T('S5')]},
  ]),interval:1e9});
  for(let i=0;i<4;i++)await src.pollOnce();
  assert.deepEqual(alle(src),['T20']);
  assert.equal(src.status().klaerung,1);
});

test('Start mit steckenden Darts bucht nichts',async()=>{
  const src=createAutodartsSource({fetcher:feed([{throws:[T('T20'),T('S5')]},{throws:[T('T20'),T('S5')]}]),interval:1e9});
  for(let i=0;i<2;i++)await src.pollOnce();
  assert.deepEqual(alle(src),[]);
});

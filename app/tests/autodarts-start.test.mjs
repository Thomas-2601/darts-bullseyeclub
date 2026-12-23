import test from 'node:test';
import assert from 'node:assert/strict';
import {startAutodartsApp} from '../tools/autodarts-source.mjs';
const src=(reachable)=>({status:()=>({reachable})});
test('läuft Autodarts schon, wird nichts gestartet',()=>{
 let called=false;const r=startAutodartsApp(src(true),{exists:()=>true,launch:()=>{called=true;}});
 assert.deepEqual(r,{ok:true,already:true});assert.equal(called,false);
});
test('nicht installiert: Hinweis und Download-Adresse statt Start',()=>{
 const r=startAutodartsApp(src(false),{env:{LOCALAPPDATA:'C:\\X'},exists:()=>false,launch:()=>{throw new Error('darf nicht starten');}});
 assert.equal(r.installed,false);assert.equal(r.download,'https://autodarts.io');
});
test('installiert und nicht läuft: bekannte Programmdatei wird gestartet',()=>{
 let args=null;const r=startAutodartsApp(src(false),{env:{LOCALAPPDATA:'C:\\X'},exists:p=>p.endsWith('current\\autodarts-desktop.exe')||p.endsWith('current/autodarts-desktop.exe'),launch:(exe,a,o)=>{args={exe,a,o};return {unref(){}};}});
 assert.equal(r.started,true);assert.deepEqual(args.a,[]);assert.equal(args.o.stdio,'ignore');
});

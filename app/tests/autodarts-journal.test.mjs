// Etappe 1.2: Journal der Quelle. Uhr und Antworten sind steuerbar, kein echtes Autodarts nötig.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createAutodartsSource,autodartsHandler,wartezeit} from '../tools/autodarts-source.mjs';

const D=(name,x,y)=>({segment:{name},...(x===undefined?{}:{coords:{x,y}})});
const NETZ='NETZ';
// stufen: [ms seit letzter Stufe, Liste | NETZ]
async function lauf(stufen,opt={}){
  let t=1_700_000_000_000,i=0;
  const src=createAutodartsSource({uhr:()=>t,interval:1e9,...opt,fetcher:async()=>{const l=stufen[i-1][1];if(l===NETZ)throw Error('netz');return {ok:true,json:async()=>({status:'Throw',throws:l})};}});
  while(i<stufen.length){t+=stufen[i][0];i++;await src.pollOnce();}
  return src;
}
const kurz=src=>src.journal(0).map(e=>e.typ==='wurf'?e.hit:e.typ==='korrektur'?e.von+'>'+e.hit:e.typ==='klaerung'?'?'+e.grund:e.typ==='entfernt'?'-'+e.hit:e.typ);

test('A01 Erststart mit zwei steckenden Darts: kein Eintrag, Ausgangslage sichtbar',async()=>{
  const s=await lauf([[0,[D('T20'),D('S5')]],[700,[D('T20'),D('S5')]]]);
  assert.deepEqual(kurz(s),[]);assert.deepEqual(s.status().basis.liste.map(x=>x.hit),['T20','S5']);
});
test('A02 kurze Lücke: Fortsetzung mit Dartnummern und Kennzeichen nachgeholt',async()=>{
  const s=await lauf([[0,[]],[700,[D('T20')]],[700,NETZ],[700,[D('T20'),D('S5')]],[700,[D('T20'),D('S5'),D('D16')]]]);
  assert.deepEqual(s.journal(0).map(e=>[e.hit,e.aufnahme,e.dart,!!e.nachgeholt]),[['T20',1,1,false],['S5',1,2,true],['D16',1,3,false]]);
});
test('A02b lange Lücke: gleiches Feld reicht nicht, gleiche Position belegt denselben Dart',async()=>{
  const ohne=await lauf([[0,[]],[700,[D('T20')]],[700,NETZ],[60000,[D('T20'),D('S5')]]]);
  assert.deepEqual(kurz(ohne),['T20','?ausfall'],'ohne Beleg wird gefragt');
  const mit=await lauf([[0,[]],[700,[D('T20',1,103)]],[700,NETZ],[60000,[D('T20',1.4,103.3),D('S5',-30,120)]]]);
  assert.deepEqual(kurz(mit),['T20','ausfall','S5']);
  const anders=await lauf([[0,[]],[700,[D('T20',1,103)]],[700,NETZ],[60000,[D('T20',-9,99),D('S5',-30,120)]]]);
  assert.deepEqual(kurz(anders),['T20','?ausfall'],'T20 an anderer Stelle ist ein anderer Dart');
});
test('A07 Klärung enthält beide Boardstände und die Aufnahme',async()=>{
  const s=await lauf([[0,[]],[700,[D('T20',1,103)]],[700,NETZ],[20000,[D('S19',40,-120)]]]);
  const k=s.journal(0).at(-1);
  assert.equal(k.typ,'klaerung');assert.deepEqual(k.vorher.map(x=>x.hit),['T20']);assert.deepEqual(k.jetzt.map(x=>x.hit),['S19']);
  assert.equal(k.vorherAufnahme,1);assert.equal(k.aufnahme,2);assert.ok(k.dauerMs>=20000);assert.ok(k.id);
});
test('Ausfall während der Entnahme einer unvollständigen Aufnahme wird gefragt, nach vollständiger nicht',async()=>{
  assert.deepEqual(kurz(await lauf([[0,[]],[700,[D('T20')]],[700,NETZ],[9000,[]]])),['T20','?ausfall']);
  const drei=[D('T20'),D('T20'),D('T20')];
  assert.deepEqual(kurz(await lauf([[0,[]],[700,drei],[700,NETZ],[5000,[]],[700,[D('T20')]]])),['T20','T20','T20','entnahme','T20']);
});
test('Neuer Dart dicht neben dem alten während eines Ausfalls wird gefragt und nicht als gelöscht gewertet',async()=>{
  const drei=[D('T20',1,103),D('S5',-30,120),D('S1',30,120)];
  for(const ms of [2600,5000,7900,60000])assert.deepEqual(kurz(await lauf([[0,[]],[700,drei],[700,NETZ],[ms,[D('T20',2,104)]]])),['T20','S5','S1','?ausfall'],ms+' ms');
  // Auch nach zwei Darts (überworfen) ist beides möglich
  assert.deepEqual(kurz(await lauf([[0,[]],[700,drei.slice(0,2)],[700,NETZ],[5000,[D('T20',1,103)]]])),['T20','S5','?ausfall']);
  // Gleiche Kennung belegt denselben Dart, dann wurde wirklich gelöscht
  const k=(d,id)=>({...d,id});
  assert.deepEqual(kurz(await lauf([[0,[]],[700,drei.map((d,i)=>k(d,'k'+i))],[700,NETZ],[5000,[k(drei[0],'k0')]]])),['T20','S5','S1','-S1','-S5']);
  // Kurze Lücke: niemand zieht und wirft in dieser Zeit
  assert.deepEqual(kurz(await lauf([[0,[]],[700,drei],[700,NETZ],[700,[drei[0]]]])),['T20','S5','S1','-S1','-S5']);
});
test('A04 drei gleiche Treffer sind drei Darts, Kennungen eindeutig',async()=>{
  const s=await lauf([[0,[]],[700,[D('T20',1,103)]],[700,[D('T20',1,103),D('T20',2,104)]],[700,[D('T20',1.1,103),D('T20',2,104),D('T20',-1,102)]]]);
  const w=s.since(0);assert.deepEqual(w.map(e=>e.dart),[1,2,3]);assert.equal(new Set(w.map(e=>e.id)).size,3);
});
test('A05 Korrektur S20 zu T20 verweist auf den ursprünglichen Dart und zählt nicht als Wurf',async()=>{
  const s=await lauf([[0,[]],[700,[D('S20')]],[700,[D('T20')]]]),j=s.journal(0);
  assert.deepEqual(kurz(s),['S20','S20>T20']);assert.equal(j[1].ref,j[0].id);assert.equal(s.since(0).length,1);
});
test('Korrektur und neuer Dart im selben Abruf: erst korrigieren, dann den neuen buchen',async()=>{
  assert.deepEqual(kurz(await lauf([[0,[]],[700,[D('S1')]],[700,[D('T20'),D('S5')]]])),['S1','S1>T20','S5']);
});
test('Gelöschter Dart wird gemeldet, danach zählt der neue an gleicher Stelle',async()=>{
  assert.deepEqual(kurz(await lauf([[0,[]],[700,[D('T20'),D('S5')]],[700,[D('T20')]],[700,[D('T20'),D('S1')]]])),['T20','S5','-S5','S1']);
});
test('A06 Entnahme, danach gleiches Feld: neue Aufnahme',async()=>{
  const s=await lauf([[0,[]],[700,[D('T20'),D('T20'),D('T20')]],[700,[]],[700,[D('T20')]]]);
  assert.deepEqual(s.journal(0).filter(e=>e.typ==='wurf').map(e=>[e.aufnahme,e.dart]),[[1,1],[1,2],[1,3],[2,1]]);
});
test('A09 Pufferüberlauf ist an der ältesten Nummer erkennbar',async()=>{
  const st=[[0,[]]];for(let i=0;i<8;i++){st.push([700,[D('S'+(i+1))]],[700,[]]);}
  const s=await lauf(st,{keep:5});
  assert.equal(s.status().nr,16);assert.equal(s.status().aelteste,12);assert.equal(s.journal(3)[0].nr,12);
});
test('Unlesbarer Dart geht nicht still verloren',async()=>{
  const s=await lauf([[0,[]],[700,[{weird:true}]],[700,[{weird:true},D('S5')]]]);
  assert.deepEqual(kurz(s),['unlesbar','S5']);assert.equal(s.journal(0)[1].dart,2);
});
test('A03 Push während eines langsamen Abrufs: ein Wurf, danach genau ein Nachabruf',async()=>{
  let frei,n=0,listen=[[],[D('T20')],[D('T20')]];
  const src=createAutodartsSource({interval:1e9,fetcher:()=>new Promise(r=>{const l=listen[Math.min(n++,2)];const ok=()=>r({ok:true,json:async()=>({throws:l})});if(n===2)frei=ok;else ok();})});
  await src.pollOnce();
  const p=src.pollOnce();src.pollOnce('push1');src.pollOnce('push2');src.pollOnce();frei();await p;
  // Früher feste 20 ms: Unter Last lief der Timer vor dem Nachabruf (setImmediate) ab. Jetzt auf den Nachabruf warten, danach darf kein vierter kommen.
  for(let i=0;i<200&&n<3;i++)await new Promise(r=>setTimeout(r,5));
  await new Promise(r=>setTimeout(r,20));
  assert.equal(n,3);assert.equal(src.since(0).length,1);
});
test('Antwort nach dem Stoppen wird verworfen, Doppelstart erzeugt keinen zweiten Takt',async()=>{
  let n=0,ende;
  const src=createAutodartsSource({interval:1e9,fetcher:()=>{n++;return new Promise(r=>{ende=()=>r({ok:true,json:async()=>({throws:[D('T20')]})});});}});
  const W=globalThis.WebSocket;globalThis.WebSocket=undefined;
  try{src.start();src.start();assert.equal(n,1);src.stop();ende();await new Promise(r=>setTimeout(r,10));assert.equal(src.status().polls,0);assert.equal(src.status().basis,null);}
  finally{globalThis.WebSocket=W;src.stop();}
});
test('Wiederverbindung: Abstand wächst, bleibt begrenzt und streut',()=>{
  const m=[0,1,2,3,9].map(v=>wartezeit(v,()=>0.5));assert.deepEqual(m,[1000,2000,4000,8000,30000]);
  assert.ok(wartezeit(9,()=>0)<wartezeit(9,()=>1));assert.ok(wartezeit(0,()=>0)>=700);
});
test('HTTP: Journal lesbar, Schreiben und fremder Ursprung abgelehnt',async()=>{
  const s=await lauf([[0,[]],[700,[D('S20')]],[700,[D('T20')]]]),h=autodartsHandler(s);
  const ruf=async(url,method='GET',headers={'sec-fetch-site':'same-origin'})=>{let code,body;await h({method,url,headers},{writeHead:c=>{code=c;},end:b=>{body=JSON.parse(b);}},url.split('?')[0],'127.0.0.1');return {code,body};};
  const r=await ruf('/api/autodarts-feed/journal?after=1');assert.equal(r.code,200);assert.deepEqual(r.body.events.map(e=>e.typ),['korrektur']);
  assert.deepEqual((await ruf('/api/autodarts-feed/events?after=0')).body.events.map(e=>e.hit),['S20'],'bisherige Schnittstelle bleibt reine Wurfliste');
  assert.equal((await ruf('/api/autodarts-feed/journal','POST')).code,405);
  assert.equal((await ruf('/api/autodarts-feed/journal','GET',{'sec-fetch-site':'cross-site'})).code,403);
});

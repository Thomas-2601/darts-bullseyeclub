// Praxistest: Schritte, Fragen und Auswertung. Die Würfe laufen durch den echten Wurfeingang und die echte Quelle.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import * as S from '../web/store.mjs';
import * as W from '../web/wurf-eingang.mjs';
import * as PT from '../web/praxistest.mjs';
import {neuRechnen} from '../web/zugfolge.mjs';
import {createAutodartsSource} from '../tools/autodarts-source.mjs';
import {servicesHandler} from '../tools/desktop-services.mjs';
const spieler=['Spieler 1','Spieler 2'].map(name=>({name,bot:null}));
const ORT={M20:{x:3,y:190},M5:{x:-60,y:178},M1:{x:60,y:178}};
function stand(){
 let t=Date.parse('2026-12-27T18:00:00Z'),liste=[],weg=false,quelle;
 const neu=()=>quelle=createAutodartsSource({uhr:()=>t,fetcher:async()=>{if(weg)throw Error('weg');return {ok:true,json:async()=>({connected:true,status:'Throw',throws:liste.map(n=>({segment:{name:n==='MISS'?'Outside':n},...(ORT[n]?{coords:ORT[n]}:{})}))})};}});neu();
 const x={db:S.fresh(),p:null,neu,trenne(){weg=true;},verbinde(){weg=false;},get quelle(){return quelle;},
  async takt(l=liste){liste=l;t+=1000;await quelle.pollOnce();const st=quelle.status(),g=W.eingang(x.db),vor=x.db,feed={status:st,events:quelle.journal(g.epoch===st.epoch?g.nr:0)};
   let n=W.empfange(x.db,feed,{jetzt:t});const v=W.eingang(n).warte.length?W.verarbeite(n,{modus:'spiel'}):{db:n,meldungen:[]};x.db=v.db;
   const neue=n===vor||W.eingang(vor).epoch===''?[]:feed.events.filter(e=>e.nr>(W.eingang(vor).epoch===st.epoch?W.eingang(vor).nr:0));
   if(x.p){x.p=PT.beobachte(x.p,{status:st,events:neue,meldungen:v.meldungen,active:x.db.active,fall:!!W.eingang(x.db).fall,jetzt:new Date(t).toISOString()});if(x.p.epoch===st.epoch)x.p=PT.rohDazu(x.p,quelle.rohstaende(x.p.rohNr));}},
  start(){x.db={...x.db,active:S.newMatch({...PT.spielOptionen(7),players:spieler},PT.SPIELER)};x.p=PT.neuerTest({id:'20261227-180000',at:new Date(t).toISOString(),epoch:W.eingang(x.db).epoch,board:quelle.status().board});x.p=PT.rohDazu(x.p,quelle.rohstaende(0).slice(-1));},
  async wirf(...l){for(let i=1;i<=l.length;i++)await x.takt(l.slice(0,i));},
  ja(){for(const a of PT.offene(x.p,x.db.active))x.p=PT.antworte(x.p,x.db.active,a.key);},
  async zug(...l){await x.wirf(...l);x.ja();await x.takt([]);}};
 return x;
}
// Korrektur wie im Dialog: letzten Dart ändern, neuen Stand übernehmen, Test benachrichtigen
function stelle(x,zu){const a=x.db.active,i=a.actions.findLastIndex(y=>y.type==='dart'),von=a.actions[i].hit,id=PT.dartId(a,i);x.db={...x.db,active:neuRechnen(a,i,zu).active};x.p=PT.korrigiert(x.p,x.db.active,{id,von,zu});}
async function bisNeustart(x){
 await x.takt([]);await x.wirf('S20','S5');x.start();await x.takt([]);
 await x.zug('S20','S20','S20');await x.zug('MISS','S1','S5');await x.zug('S20','S20','S1');await x.zug('S1','S1','S1');
}
test('Ganzer Test: alle Schritte, 50 bestätigte Darts, Ergebnis bestanden',async()=>{
 const x=stand();await bisNeustart(x);assert.deepEqual([x.p.ziele.steckend,x.p.ziele.gleich,x.p.ziele.daneben],[{ok:true},{ok:true},{ok:true}]);
 assert.equal(PT.naechster(x.p,x.db.active).id,'ueberworfen');
 await x.wirf('T20','T20');x.ja();await x.takt([]);assert.ok(x.p.ziele.ueberworfen,'überworfen');
 await x.zug('T20','S20','S20');if(!x.p.ziele.gewonnen)await x.zug('S1','S1','S1');
 for(let i=0;i<12&&!x.p.ziele.gewonnen;i++){const r=W.lage(x.db.active).rest;await x.zug(...(r<=20?['S'+r]:r<=40?['S20','S'+(r-20)]:['S20','S20','S1']));}
 assert.ok(x.p.ziele.gewonnen,'gewonnen');assert.equal(PT.naechster(x.p,x.db.active).id,'korrektur');
 await x.takt(['S2']);await x.takt(['S3']);await x.takt(['S2']);assert.ok(!x.p.ziele.korrektur,'eine Änderung durch Autodarts ist nicht dieser Schritt');stelle(x,'S17');assert.ok(!x.p.ziele.korrektur,'erst wenn er wieder stimmt');stelle(x,'S2');assert.deepEqual(x.p.ziele.korrektur,{ok:true});await x.takt(['S2','S1']);await x.takt(['S2','S1','S1']);x.ja();await x.takt([]);assert.ok(x.p.ziele.korrektur);
 assert.equal(PT.naechster(x.p,x.db.active).id,'aussen');await x.zug('M20','M5','M1');assert.deepEqual(x.p.ziele.aussen,{ok:true});
 assert.equal(PT.naechster(x.p,x.db.active).id,'neustart');
 await x.wirf('S1','S2');x.neu();await x.takt(['S1','S2']);await x.takt(['S1','S2']);assert.deepEqual(x.p.ziele.neustart,{ok:true});await x.takt(['S1','S2','S3']);x.ja();await x.takt([]);
 assert.equal(PT.naechster(x.p,x.db.active).id,'ausfall');
 await x.wirf('S4');x.trenne();await x.takt();assert.match(PT.naechster(x.p,x.db.active).text,/ist weg/);x.verbinde();await x.takt(['S4']);assert.ok(!x.p.ziele.ausfall);
 await x.takt(['S4','S1']);await x.takt(['S4','S1','S2']);x.ja();await x.takt([]);assert.ok(x.p.ziele.ausfall,'ausfall');
 for(let i=0;i<30&&PT.naechster(x.p,x.db.active).id!=='fertig';i++)await x.zug('S1','S2','S3');
 const zeilen=W.archivAnwenden([],W.eingang(x.db).archiv),r=PT.ergebnis(x.p,x.db.active,{sicherung:{ok:true},archiv:zeilen});assert.equal(r.urteil,'bestanden',JSON.stringify([r.zahlen,r.schritte]));
 assert.deepEqual(r.aussen.filter(a=>a.position).map(a=>[a.anzeige,a.vonAutodarts,a.ausPosition,a.quelle,a.gespeichert,a.bestaetigt]),[['M20',20,20,'autodarts',true,true],['M5',5,5,'autodarts',true,true],['M1',1,1,'autodarts',true,true]]);assert.equal(r.zahlen.aussenOhneSektor,1,'Fehlwurf ohne Angabe bleibt ohne Sektor');assert.ok(r.zahlen.bestaetigt>=50);assert.equal(r.zahlen.abweichungAutomatisch,0);
});
test('Fehler werden der richtigen Seite zugeordnet und eine Korrektur stellt die Frage neu',async()=>{
 const x=stand();await bisNeustart(x);const l=PT.aufnahmen(x.db.active);
 x.p=PT.antworte(x.p,x.db.active,l[1].key,{wahr:['MISS','S1','S12']});let r=PT.ergebnis(x.p,x.db.active);
 assert.equal(r.zahlen.feldAutodarts,1);assert.equal(r.zahlen.feldNurBullseye,0);
 // BullseyeClub wertet anders als Autodarts: fällt auch auf, wenn „Ja“ gedrückt wurde
 const i=x.db.active.actions.findIndex(a=>a.hit==='S5');const falsch={...x.db.active,actions:x.db.active.actions.map((a,j)=>j===i?{...a,hit:'S12'}:a)};
 assert.equal(PT.offene(x.p,falsch).length,1);let q=PT.antworte(x.p,falsch,l[1].key);assert.equal(PT.ergebnis(q,falsch).zahlen.abweichungAutomatisch,1);
 q=PT.antworte(x.p,falsch,l[1].key,{wahr:['MISS','S1','S5']});r=PT.ergebnis(q,falsch);assert.equal(r.zahlen.feldNurBullseye,1);assert.equal(r.urteil,'auffällig');
 // verschluckter Dart
 const ohne={...x.db.active,actions:x.db.active.actions.slice(0,-1)};assert.equal(PT.ergebnis(x.p,ohne).zahlen.ungewertet,1);
 q=PT.antworte(x.p,x.db.active,l[0].key,{wahr:['S20','S20',PT.KEIN],spielerFalsch:true});r=PT.ergebnis(q,x.db.active);assert.equal(r.zahlen.doppelt,1);assert.equal(r.zahlen.falscherSpieler,1);
});
test('Korrektur in BullseyeClub: von Hand Geändertes ist keine Abweichung, falsch Gezähltes fällt auf',async()=>{
 const x=stand();await bisNeustart(x);await x.takt(['S4']);stelle(x,'S18');await x.takt(['S4','S1']);await x.takt(['S4','S1','S1']);x.ja();await x.takt([]);
 let r=PT.ergebnis(x.p,x.db.active);assert.deepEqual(PT.aufnahmen(x.db.active).at(-1).darts.map(d=>d.hit),['S18','S1','S1']);assert.equal(r.zahlen.abweichungAutomatisch,0);assert.ok(!x.p.ziele.korrektur);
 const a=x.db.active,i=a.actions.findLastIndex(y=>y.type==='dart'),kaputt=PT.korrigiert(x.p,a,{id:PT.dartId(a,i),von:'S1',zu:'S20'});assert.equal(kaputt.ziele.korrektur.ok,false);assert.equal(PT.ergebnis(kaputt,a).urteil,'auffällig');
});
test('Abpraller in anderer Reihenfolge und Fehlerkennung rund um einen Neustart sind keine Fehler von BullseyeClub',async()=>{
 const x=stand();await bisNeustart(x);let l=PT.aufnahmen(x.db.active);
 x.p=PT.antworte(x.p,x.db.active,l[1].key,{wahr:['S1','S5','MISS']});let z=PT.ergebnis(x.p,x.db.active).zahlen;assert.deepEqual([z.feldAutodarts,z.feldNurBullseye,z.feldUnklar],[0,0,0]);
 await x.wirf('S3','S2');x.neu();await x.takt(['S3','S2']);await x.takt(['S3','S2','S7']);l=PT.aufnahmen(x.db.active);
 x.p=PT.antworte(x.p,x.db.active,l.at(-1).key,{wahr:['S3','S15','S7']});z=PT.ergebnis(x.p,x.db.active).zahlen;assert.deepEqual([z.feldAutodarts,z.feldNurBullseye,z.feldUnklar],[1,0,0]);
});
test('Übersprungene Schritte und zu wenige Darts ergeben nie „bestanden“',async()=>{
 const x=stand();await bisNeustart(x);for(const [k] of PT.ZIELE)x.p=PT.ueberspringe(x.p,k);
 assert.equal(PT.naechster(x.p,x.db.active).id,'rest');assert.equal(PT.ergebnis(x.p,x.db.active,{sicherung:{ok:true}}).urteil,'unvollständig');
});
test('Mitgezählte alte Darts werden als Fehler erkannt',async()=>{
 const x=stand();await x.takt([]);x.start();await x.takt(['S20']);const alt=x.p;x.p={...alt,wuerfe:{},ziele:{}};await x.takt([]);assert.equal(x.p.ziele.steckend.ok,false);
});
test('Ergebnisdatei: nur in der Testversion, nur mit gültigem Namen, nie halb',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bec-pt-'));
 const ruf=async(testversion,body)=>{let code,text;const req={method:'POST',headers:{'content-type':'application/json'},async*[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify(body));}},res={writeHead:c=>{code=c;},end:t=>{text=t;}};await servicesHandler({dataDir:dir,testversion})(req,res,'/api/praxistest/save','127.0.0.1');return [code,JSON.parse(text)];};
 try{
  assert.equal((await ruf(false,{id:'20261227-180000',inhalt:{a:1}}))[0],403);assert.equal((await ruf(true,{id:'../x',inhalt:{a:1}}))[0],400);assert.ok(!fs.existsSync(path.join(dir,'praxistest')));
  const [c,j]=await ruf(true,{id:'20261227-180000',inhalt:{a:1}});assert.equal(c,200);assert.deepEqual(JSON.parse(fs.readFileSync(j.datei,'utf8')),{a:1});assert.deepEqual(fs.readdirSync(path.join(dir,'praxistest')),['praxistest-20261227-180000.json']);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('Falsche M-Zahl und ein verlorener Sektor fallen im Ergebnis auf',async()=>{
 const x=stand();await bisNeustart(x);await x.wirf('M20','M5','M1');const a=PT.offene(x.p,x.db.active)[0];x.p=PT.antworte(x.p,x.db.active,a.key,{sektorFalsch:true});
 let r=PT.ergebnis(x.p,x.db.active);assert.equal(r.zahlen.sektorFalsch,1);assert.equal(r.zahlen.fehlend,0);assert.equal(r.urteil,'auffällig');assert.equal(r.aussen.at(-1).bestaetigt,false);
 const zeilen=W.archivAnwenden([],W.eingang(x.db).archiv).map(({sektor,...z})=>z);r=PT.ergebnis(x.p,x.db.active,{archiv:zeilen});assert.equal(r.zahlen.sektorNichtGespeichert,3);
});

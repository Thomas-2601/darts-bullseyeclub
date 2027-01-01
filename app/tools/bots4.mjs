// Computergegner 4: abstimmen, simulieren, berichten. Reproduzierbar, in Teilserien, jederzeit fortsetzbar.
//   node tools/bots4.mjs kalibrieren                    Streuung je Stil und Stufe auf die Zielbereiche abstimmen (Seed 12345)
//   node tools/bots4.mjs simulieren [--nur=x01,modi]    fehlende Teilserien rechnen, vorhandene bleiben
//   node tools/bots4.mjs bericht                        CSV und Bericht aus den Teilserien schreiben
//   node tools/bots4.mjs referenz                       Vergleichswerte für das Sparringscenter schreiben
//   node tools/bots4.mjs beispiele                      besondere Partien suchen und als nachspielbare Datei ablegen
//   node tools/bots4.mjs zeige [n]                      Beispiel n aus den Aktionen neu spielen und Wurf für Wurf ausgeben
// Optionen: --kerne=10  --ordner=out/bots4 (Teilserien)  --ziel=docs/bots4 (Bericht, ab Projektordner)  --anteil=1 (kleiner als 1 nur zum Ausprobieren, steht dann im Bericht)
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {availableParallelism} from 'node:os';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import * as E from '../engine/src/engine/index.js';
import * as S from '../web/store.mjs';
import * as V from '../web/modes.mjs';
import {STILE_4,leereTabellen} from '../engine/src/engine/bot4.js';
import {KALIBRIERUNG} from '../engine/src/engine/bot4-kalibrierung.js';
const hier=path.dirname(fileURLToPath(import.meta.url)),STILE=Object.keys(STILE_4),STUFEN=[1,2,3,4,5,6,7,8,9,10],SEEDS=[12345,987654],MAX_DARTS=3000;
// ---- Sollwerte, vor der Abstimmung festgelegt ----
export const SOLL={average:E.LEVEL_TARGETS,mitte:E.LEVEL_TARGETS.map(([a,b])=>(a+b)/2),averageToleranz:1.5,stilDarts:0.015,stilSieg:[0.45,0.55],sitz:'99-%-Intervall enthält 50 %',legs:5000,partien:1000};
const mische=(...t)=>{let h=2166136261;for(const v of t){h=Math.imul(h^(v>>>0),16777619)>>>0;h^=h>>>15;}h=Math.imul(h^(h>>>16),2246822507)>>>0;return (h^(h>>>13))>>>0;};
const summe=(l,f)=>l.reduce((n,x)=>n+f(x),0);
const zaehl=(o,k,n=1)=>{o[k]=(o[k]??0)+n;};
const punkteVon=l=>summe(l,d=>d.creditedPoints);

// ---- 501 allein: Kennzahlen je Stufe ----
function solo({stil,stufe,seed,von,bis,streuung}){
 if(streuung){KALIBRIERUNG.streuung[stil][stufe-1]=streuung;leereTabellen();}
 const o={legs:0,abbruch:0,punkte:0,darts:0,f9:0,f9n:0,q:0,q3:0,aufnahmen:0,bust:0,miss:0,doppelversuche:0,doppeltreffer:0,k:{},check:{},hist:{},nachbar:0,ziel20:0,treffer20:0,formen:[]};
 for(let i=von;i<bis;i++){
  const m=E.createMatch({mode:501,botVersion:4,players:[{name:'Computer',bot:stufe,type:stil}],seed:mische(seed,stufe,i),keepHistory:false});
  while(!m.finished&&m.log.length<MAX_DARTS)E.playBotVisit(m);
  if(!m.finished){o.abbruch++;continue;}
  const n=m.log.length;o.legs++;o.darts+=n;o.punkte+=501;o.q+=n*n;zaehl(o.hist,n);if(streuung)continue;
  if(n>=9){o.f9+=punkteVon(m.log.slice(0,9));o.f9n++;}
  for(const v of m.visits){o.aufnahmen++;if(v.bust)o.bust++;for(const g of [60,100,140,180])if(v.points>=g)zaehl(o.k,g);}
  let visit=0;
  for(const d of m.log){if(d.hit.num===0)o.miss++;
   if(d.aim.num===20&&d.aim.mult===3){o.ziel20++;if(d.hit.num===20)o.treffer20++;if([1,5].includes(d.hit.num))o.nachbar++;}
   if(d.aim.mult===2&&d.aim.num*2===d.remainingBefore){o.doppelversuche++;if(d.checkout)o.doppeltreffer++;}
   if(d.visit!==visit){visit=d.visit;const r=d.remainingBefore;if(r<=170&&r!==169&&r!==168&&r!==166&&r!==165&&r!==163&&r!==162&&r!==159){const b=r<=40?'2-40':r<=60?'41-60':r<=100?'61-100':'101-170',c=o.check[b]??=[0,0];c[1]++;if(m.log.some(x=>x.visit===visit&&x.checkout))c[0]++;}}}
 }
 return o;
}
// ---- Feine Zielstärke: trifft der simulierte Average das gewünschte Ziel auch zwischen den Stufen? Startpfad der App wie im Sparringscenter. ----
function zielserie({stil,ziel,seed,von,bis}){
 const o={legs:0,abbruch:0,punkte:0,darts:0,geprueft:0,abweichung:0};
 for(let i=von;i<bis;i++){
  const m=E.createMatch({mode:501,botVersion:4,strength:{version:4,target:ziel},players:[{name:'Computer',bot:Math.max(1,Math.min(10,Math.round(ziel/10)-1)),type:stil}],seed:mische(seed,Math.round(ziel*10),i),keepHistory:false});
  while(!m.finished&&m.log.length<MAX_DARTS)E.playBotVisit(m);
  if(!m.finished){o.abbruch++;continue;}o.legs++;o.darts+=m.log.length;o.punkte+=501;
  if(i%250===0){o.geprueft++;const n=E.toRecord(E.importMatch(JSON.parse(JSON.stringify(E.exportMatch(m)))));if(JSON.stringify(n)!==JSON.stringify(E.toRecord(m)))o.abweichung++;}
 }
 return o;
}
// ---- Duelle über den produktiven Startpfad der App (S.newMatch). Stichproben werden aus den Aktionen neu gespielt und verglichen. ----
function duell({a,b,seed,von,bis,start='straight',ende='double',modus=501}){
 const o={partien:0,abbruch:0,siegA:0,siegStart:0,siegSitz0:0,darts:0,geprueft:0,abweichung:0};
 for(let i=von;i<bis;i++){
  // Vier Anordnungen gleich oft: Sitz und Anwurf wechseln unabhängig voneinander
  const tausch=i%2===1,first=(i>>1)%2,sp=[a,b].map(([bot,type])=>({name:'C'+bot+type,bot,type}));if(tausch)sp.reverse();sp[1].name+=' #2';
  const akt=S.newMatch({mode:modus,start,end:ende,legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first},botVersion:4,players:sp,seed:mische(seed,a[0],b[0],i)},['bot:1','bot:2']);
  const m=E.createMatch(akt.options);let n=0;while(!m.finished&&m.log.length<2*MAX_DARTS){E.playBotVisit(m);n++;}
  if(!m.finished){o.abbruch++;continue;}
  o.partien++;o.darts+=m.log.length;const w=m.winner;if((w===0)!==tausch)o.siegA++;if(w===first)o.siegStart++;if(w===0)o.siegSitz0++;
  if(i%250===0){o.geprueft++;const r=S.replay(JSON.parse(JSON.stringify({...akt,actions:Array.from({length:n},()=>({type:'bot'}))})));if(JSON.stringify(E.toRecord(r))!==JSON.stringify(E.toRecord(m)))o.abweichung++;}
 }
 return o;
}
// ---- Alle anderen Spiele über V.newMode / V.modeAction ----
function modusPartien({spiel,stufe,stil='balanced',gegen=null,seed,von,bis}){
 const o={partien:0,abbruch:0,siegStart:0,siegA:0,remis:0,darts:0,wert:0,wertN:0,hist:{},geprueft:0,abweichung:0,regelfehler:0,nachSitz:[0,0]};
 for(let i=von;i<bis;i++){
  const tausch=gegen!=null&&i%2===1,st=gegen==null?[stufe,stufe]:tausch?[gegen,stufe]:[stufe,gegen];
  let a=V.newMode({id:'sim',game:spiel,players:st.map((bot,k)=>({name:'C'+k,bot,type:stil})),playerIds:['bot:1','bot:2'],seed:mische(seed,stufe,i),slots:9});
  const spielen=V.modeLaeufer(a);let s=spielen.stand(),n=0;while(!s.finished&&s.log.length<2*MAX_DARTS){s=spielen.bot();n++;}
  if(!s.finished){o.abbruch++;continue;}
  o.partien++;o.darts+=s.log.length;zaehl(o.hist,s.log.length);const w=s.winners?(s.winners.length===1?s.winners[0]:null):s.winner;
  if(w==null)o.remis++;else{o.nachSitz[w]++;if(w===0)o.siegStart++;if((w===0)!==tausch)o.siegA++;}
  for(let k=0;k<2;k++){const l=s.log.filter(d=>d.player===k),p=s.players[k];if(!l.length)continue;
   const fam=V.GAMES[spiel][1];
   // Erfolgsmaß je Spiel: ATC Darts je Feld · Cricket Marken je Runde · Killer Doppeltreffer je 100 Darts · Runden Punkte · Shootout Finishes von 10
   if(fam==='atc'){o.wert+=l.length;o.wertN+=p.targetIdx;}else if(fam==='cricket'){o.wert+=3*summe(l,d=>d.num>=15?d.mult:0);o.wertN+=l.length;}
   else if(fam==='killer'){o.wert+=100*summe(l,d=>d.mult===2&&s.players.some(q=>q.number===d.num)?1:0);o.wertN+=l.length;}else if(spiel==='shanghai'){o.wert+=3*summe(l,d=>d.num===d.target?d.mult:0);o.wertN+=l.length;}else if(fam==='shootout'){o.wert+=p.results.filter(r=>r.ok).length;o.wertN++;}else{o.wert+=p.score;o.wertN++;}}
  if(i%100===0){o.geprueft++;const r=V.replayMode(JSON.parse(JSON.stringify({...a,actions:Array.from({length:n},()=>({type:'bot'}))})));if(JSON.stringify(r)!==JSON.stringify(s))o.abweichung++;}
 }
 return o;
}
const ARBEIT={solo,ziel:zielserie,duell,modus:modusPartien};
if(!isMainThread){parentPort.on('message',t=>{const s=performance.now();try{const r=ARBEIT[t.art](t.daten);parentPort.postMessage({id:t.id,r,ms:Math.round(performance.now()-s)});}catch(e){parentPort.postMessage({id:t.id,fehler:e.stack});}});}

async function rechne(teile,kerne,fertig){
 let i=0;const n=Math.min(kerne,teile.length);
 await Promise.all(Array.from({length:n},()=>new Promise((ok,nein)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:1});const naechstes=()=>{if(i>=teile.length){w.terminate().then(()=>ok());return;}w.postMessage(teile[i++]);};w.on('message',m=>{if(m.fehler){w.terminate();nein(Error(m.id+': '+m.fehler));return;}fertig(m);naechstes();});w.on('error',nein);naechstes();})));
}
/** Alle Teilserien des vollen Umfangs mit eindeutiger Kennung. */
export const ZIELE_FEIN=[22.5,25,35,45,55,65,75,85,95,105,107.5];
export function plan(anteil=1){
 const t=[],teil=(art,name,daten,gesamt,paket)=>{const g=Math.max(1,Math.round(gesamt*anteil));for(let von=0;von<g;von+=paket)t.push({id:name+':'+von+'-'+Math.min(g,von+paket),serie:name,art,daten:{...daten,von,bis:Math.min(g,von+paket)}});};
 for(const seed of SEEDS)for(const stil of STILE)for(const stufe of STUFEN)teil('solo',['x01-solo',stil,stufe,seed].join('/'),{stil,stufe,seed},SOLL.legs,1000);
 for(const seed of SEEDS)for(const stil of STILE)for(const ziel of ZIELE_FEIN)teil('ziel',['x01-ziel',stil,ziel,seed].join('/'),{stil,ziel,seed},SOLL.legs,1000);
 for(const seed of SEEDS)for(const stufe of STUFEN)teil('duell',['x01-gleich',stufe,seed].join('/'),{a:[stufe,'balanced'],b:[stufe,'balanced'],seed},SOLL.legs,1000);
 for(const seed of SEEDS)for(const stufe of STUFEN.slice(1))teil('duell',['x01-staerker',stufe,stufe-1,seed].join('/'),{a:[stufe,'balanced'],b:[stufe-1,'balanced'],seed},1000,1000);
 for(const seed of SEEDS)for(const stil of STILE.slice(1))for(const stufe of STUFEN)teil('duell',['x01-stil',stil,stufe,seed].join('/'),{a:[stufe,stil],b:[stufe,'balanced'],seed},2000,1000);
 for(const [start,ende,modus] of [['double','double',301],['straight','master',501],['straight','straight',501],['master','master',301],['straight','double',170],['straight','double',901]])for(const stufe of STUFEN)teil('duell',['x01-regel',modus,start,ende,stufe].join('/'),{a:[stufe,'balanced'],b:[stufe,'balanced'],seed:SEEDS[1],start,ende,modus},SOLL.partien,1000);
 for(const spiel of Object.keys(V.GAMES))for(const stufe of STUFEN){teil('modus',['modus-gleich',spiel,stufe].join('/'),{spiel,stufe,seed:SEEDS[1]},SOLL.partien,250);if(stufe>1)teil('modus',['modus-staerker',spiel,stufe].join('/'),{spiel,stufe,gegen:stufe-1,seed:SEEDS[1]},SOLL.partien,250);}
 return t;
}
// Die Kennung hängt am Quelltext des Computergegners: Nach jeder Änderung daran beginnt eine neue Messreihe.
const QUELLEN=['bot4.js','bot4-kalibrierung.js','bot4-ziel.js','modes/bot-profile.js','modes/cricket.js','modes/killer.js','modes/rounds.js','modes/around-the-clock.js','modes/shootout170.js','modes/party.js'];
export const kennung=()=>KALIBRIERUNG.kennung+'-'+createHash('sha256').update(QUELLEN.map(f=>fs.readFileSync(path.join(hier,'../engine/src/engine',f),'utf8').replace(/\r/g,'')).join('\n')).digest('hex').slice(0,8);
const lade=datei=>fs.existsSync(datei)?fs.readFileSync(datei,'utf8').split('\n').filter(Boolean).flatMap(z=>{try{return [JSON.parse(z)];}catch{return [];}}):[]; // abgeschnittene letzte Zeile zählt nicht

async function kalibrieren(kerne){
 const seed=12345,erg={},laufe=async liste=>{const o=new Map();await rechne(liste.map((d,i)=>({id:i,art:'solo',daten:d})),kerne,m=>o.set(m.id,m.r));return liste.map((d,i)=>({...d,dpl:o.get(i).darts/o.get(i).legs,abbruch:o.get(i).abbruch}));};
 // Mitteln über Legs: Average = 1503 / Darts je Leg. Erst grob einschachteln, dann um die Lösung herum glätten.
 const loese=async(stil,ziel)=>{let von=STUFEN.map(()=>3),bis=STUFEN.map(()=>160);
  for(let k=0;k<9;k++){const mitte=von.map((v,i)=>Math.sqrt(v*bis[i])),r=await laufe(STUFEN.map((stufe,i)=>({stil,stufe,seed,von:0,bis:500,streuung:mitte[i]})));r.forEach((x,i)=>{if(x.dpl>ziel[i]||x.abbruch)bis[i]=mitte[i];else von[i]=mitte[i];});}
  const mitte=von.map((v,i)=>Math.sqrt(v*bis[i])),f=[0.9,0.95,1,1.05,1.1],r=await laufe(STUFEN.flatMap((stufe,i)=>f.map(k=>({stil,stufe,seed,von:0,bis:4000,streuung:mitte[i]*k}))));
  return STUFEN.map((_,i)=>{const l=r.slice(i*5,i*5+5).map((x,j)=>[Math.log(f[j]),Math.log(x.dpl)]),mx=summe(l,p=>p[0])/5,my=summe(l,p=>p[1])/5,b=summe(l,p=>(p[0]-mx)*(p[1]-my))/summe(l,p=>(p[0]-mx)**2);return Math.round(100*mitte[i]*Math.exp(mx+(Math.log(ziel[i])-my)/b))/100;});};
 erg.balanced=await loese('balanced',SOLL.mitte.map(a=>1503/a));console.log('balanced',erg.balanced.join(' '));
 const ref=(await laufe(STUFEN.map((stufe,i)=>({stil:'balanced',stufe,seed,von:0,bis:20000,streuung:erg.balanced[i]})))).map(x=>x.dpl);
 for(const stil of STILE.slice(1)){erg[stil]=await loese(stil,ref);console.log(stil,erg[stil].join(' '));}
 fs.writeFileSync(path.join(hier,'../engine/src/engine/bot4-kalibrierung.js'),'// Seitliche Grundstreuung in mm je Stil und Stufe 1–10. Erzeugt mit: node tools/bots4.mjs kalibrieren\n// Eine neue Abstimmung braucht eine neue Kennung und eine neue botVersion, sonst passen gespeicherte Partien nicht mehr.\nexport const KALIBRIERUNG = '+JSON.stringify({kennung:KALIBRIERUNG.kennung,seed,streuung:erg})+';\n');
}
if(isMainThread&&process.argv[1]===fileURLToPath(import.meta.url)){
 const [befehl,...rest]=process.argv.slice(2),opt=Object.fromEntries(rest.map(x=>x.replace(/^--/,'').split('='))),ziel=path.resolve(hier,'../..',opt.ziel??'docs/bots4'),kerne=+(opt.kerne??Math.max(1,Math.min(12,availableParallelism()-4))),ordner=path.resolve(hier,'..',opt.ordner??'out/bots4'),t0=performance.now();
 if(befehl==='kalibrieren')await kalibrieren(kerne);
 else if(befehl==='simulieren'){
  fs.mkdirSync(ordner,{recursive:true});const datei=path.join(ordner,'teile-'+kennung()+'.jsonl'),da=new Set(lade(datei).map(x=>x.id)),alle=plan(+(opt.anteil??1)).filter(t=>!opt.nur||opt.nur.split(',').some(n=>t.serie.startsWith(n))),offen=alle.filter(t=>!da.has(t.id));
  console.log(alle.length+' Teilserien, '+offen.length+' offen, '+kerne+' Kerne');if(fs.existsSync(datei)&&!fs.readFileSync(datei,'utf8').endsWith('\n')&&fs.statSync(datei).size)fs.appendFileSync(datei,'\n');
  const serie=new Map(offen.map(t=>[t.id,t.serie]));await rechne(offen,kerne,m=>fs.appendFileSync(datei,JSON.stringify({id:m.id,serie:serie.get(m.id),ms:m.ms,r:m.r})+'\n'));
 }else if(befehl==='bericht'){const {schreibeBericht}=await import('./bots4-bericht.mjs');schreibeBericht({ordner:ziel,datei:path.join(ordner,'teile-'+kennung()+'.jsonl'),lade,plan:plan(1),SOLL,kennung:kennung(),STILE,STUFEN,SEEDS});}
 else if(befehl==='referenz'){ // Vergleichswerte für das Sparringscenter aus den vollständigen Solo-Serien
  const {sammle}=await import('./bots4-bericht.mjs'),m=sammle(lade(path.join(ordner,'teile-'+kennung()+'.jsonl'))),rows=STILE.flatMap(type=>STUFEN.flatMap(level=>SEEDS.map(seed=>{const r=m.get(['x01-solo',type,level,seed].join('/'))?.r;if(r?.legs!==SOLL.legs)throw Error('Serie unvollständig: '+type+' '+level);return {type,level,seed,legs:SOLL.legs,completed:r.legs,aborted:r.abbruch,points:r.punkte,darts:r.darts,first9Points:r.f9,first9Legs:r.f9n};})));
  fs.writeFileSync(path.join(hier,'../web/sparring-reference.mjs'),'// Erzeugt mit: node tools/bots4.mjs referenz. Simulierte Solo-501-Legs, Computergegner 4, Kennung '+kennung()+'.\nexport const REFERENCE_ROWS=Object.freeze('+JSON.stringify(rows)+'.map(Object.freeze));\n');
 }
 else if(befehl==='beispiele'){
  // Gesucht wird nur in echten Partien über den Startpfad der App. Nichts daran ist gestellt.
  const best={},merke=(k,wert,text,f)=>{if(!best[k]||wert>best[k].wert)best[k]={wert,text,...f()};};
  for(const [a,b,n] of [[10,10,3000],[10,9,1500],[5,5,2000],[3,3,1500],[1,1,800],[7,6,1500]])for(let i=0;i<n;i++){
   const akt=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:1},sets:{type:'firstTo',n:1},starter:{policy:'fixed',first:i%2},botVersion:4,players:[{name:'Computer A',bot:a,type:STILE[i%5]},{name:'Computer B',bot:b,type:STILE[(i>>2)%5]}],seed:mische(4242,a,b,i)},['bot:1','bot:2']);
   const m=E.createMatch(akt.options);let z=0;while(!m.finished&&m.log.length<MAX_DARTS){E.playBotVisit(m);z++;}if(!m.finished)continue;
   const w=m.log.filter(d=>d.player===m.winner),gegner=m.log.filter(d=>d.player!==m.winner),letzte=m.visits.at(-1),gib=()=>({options:akt.options,engineVersion:akt.engineVersion,botZuege:z}),st=' (Stufe '+a+' gegen '+b+')';
   merke('kuerzestes',-w.length,'Kürzestes Leg: '+w.length+' Darts'+st,gib);merke('laengstes',m.log.length,'Längste Partie: '+m.log.length+' Darts zusammen'+st,gib);merke('checkout',letzte.points,'Höchstes Checkout: '+letzte.points+st,gib);
   const rest=m.players[1-m.winner].remaining;merke('klar',rest,'Klarster Sieg: Gegner bleibt bei '+rest+st,gib);
   let vorne=0;for(const d of m.log){if(d.player!==m.winner)continue;const g=gegner.filter(x=>x.seq<d.seq).at(-1)?.remainingAfter??501;vorne=Math.max(vorne,d.remainingBefore-g);}merke('wende',vorne,'Größte Wende: '+vorne+' Punkte aufgeholt'+st,gib);
   const vergeben=gegner.filter(d=>d.aim.mult===2&&d.aim.num*2===d.remainingBefore&&!d.checkout).length;merke('doppel',vergeben,'Meiste vergebene Matchdarts des Verlierers: '+vergeben+st,gib);
  }
  fs.mkdirSync(ziel,{recursive:true});fs.writeFileSync(path.join(ziel,'beispiele.json'),JSON.stringify({kennung:kennung(),beispiele:Object.values(best).map(({wert,...x})=>x)},null,1)+'\n');for(const x of Object.values(best))console.log(x.text);
 }else if(befehl==='zeige'){
  const {beispiele}=JSON.parse(fs.readFileSync(path.join(ziel,'beispiele.json'),'utf8')),n=+(rest[0]??1),x=beispiele[n-1];if(!x)throw Error('Es gibt die Beispiele 1 bis '+beispiele.length);
  const m=S.replay({kind:'match',id:'beispiel',playerIds:['bot:1','bot:2'],engineVersion:x.engineVersion,options:x.options,actions:Array.from({length:x.botZuege},()=>({type:'bot'}))});console.log(x.text);
  for(const v of [...new Set(m.log.map(d=>d.visit))]){const l=m.log.filter(d=>d.visit===v);console.log(m.players[l[0].player].name+'  '+String(l[0].remainingBefore).padStart(3)+' Rest  '+l.map(d=>(E.label(d.aim)+'→'+E.label(d.hit)).padEnd(10)).join(' ')+(l.some(d=>d.bust)?' überworfen':l.at(-1).checkout?' beendet':''));}
 }
 else{console.log('Aufruf: node tools/bots4.mjs kalibrieren | simulieren | bericht | referenz | beispiele | zeige');process.exitCode=1;}
 console.log('Fertig nach '+((performance.now()-t0)/1000).toFixed(1)+' s');
}

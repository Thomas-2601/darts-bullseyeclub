import * as Full from './full-backup.mjs';
import * as Live from './live-camera.mjs';
import * as Profiles from './player-profiles.mjs';
import {groups,pages,descriptions,menueHtml,menuePlatz,gruppeOffen,schnellwahl} from './navigation.mjs';
import {handbuchTeile} from './handbuch-inhalt.mjs';
import {navIcon} from './icons.mjs';
import {coachAnsicht,aufgabeText} from './coach-ansicht.mjs';
import {spielModell,spielHtml,ansichtSchluessel} from './spiel-ansicht.mjs';
import {berichtAnsicht} from './bericht-ansicht.mjs';
import {trefferkarteAnsicht,TK_START} from './trefferkarte-ansicht.mjs';
import {einheitAnsicht} from './einheit-ansicht.mjs';
import {leistungAnsicht,LEISTUNG_TABS} from './leistung-ansicht.mjs';
import {leistungDaten,uebungStart} from './leistung-daten.mjs';
import {CHANGELOG} from './changelog-data.mjs';
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import * as EO from '../modules/src/exercise-overview.mjs';
import * as OW from '../modules/src/outside-warning.mjs';
import * as S from './store.mjs';
import * as CB from './crypto-backup.mjs';
import * as P from './bot-preferences.mjs';
import {partienLager,GRENZE as LAGER_GRENZE} from './partien-lager.mjs';
import * as C from './double-cup.mjs';
import * as B from './verified-backup.mjs';
import * as CP from './cup-performance.mjs';
import * as V from './modes.mjs';
import * as T from './team-match.mjs';
import * as Shoot from '../engine/src/engine/modes/shootout170.js';
import * as I from './visit-input.mjs';
import * as Q from './quick-entry.mjs';
import * as A from './active-conflict.mjs';
import * as R from './release-safety.mjs';
import * as TL from './testlauf.mjs';
import * as PT from './praxistest.mjs';
import * as SC from './sparring-center.mjs';
import * as TC from './tactical-checkout.mjs';
import * as CV from './checkout-view.mjs';
import {createRepeatGuard,createPressMemory} from './input-guard.mjs';
import * as SV from './swiss-view.mjs';
import * as CPR from './cpu-profile.mjs';
// 0.27.1 AP03: Fehlwurftraining auf Basis der Checkout-Engine.
import * as CD from '../modules/src/checkout-drill.mjs';
// 0.27.1 AP04: Gruppenturnier-Oberfläche auf Basis der Engine.
import * as CS from '../engine/src/engine/competition-store.js';
import * as CPRO from '../engine/src/engine/checkout-pro.js';
const repeatBlocked=createRepeatGuard(),druck=createPressMemory();
import {recoverySuggestion} from './recovery-route.mjs';
import * as LC from './local-camera-client.mjs';
import * as WM from './wm-data.mjs';
import * as CH from './charts.mjs';
import * as FX from './fx.mjs';
import {applyHelp} from './help.mjs';
import './android-shim.mjs';
import * as KN from './know.mjs';
import {drawCapture,drawDensity,drawAimZoom} from './camera-view.mjs';
import {boardHit,drawBoard,SIZE} from './board-input.mjs';
import {adStatusView,stilleHinweis,STILLE_SCHWELLE_MS} from './ad-status.mjs';
import * as W from './wurf-eingang.mjs';
import * as KO from './korrektur.mjs';
import * as VB from './vorbereitung.mjs';
import * as SA from './spielabend.mjs';
import {oeffneArchiv} from './wurf-archiv.mjs';
import {leseRoh,merkeVorstand,vorstandVoll} from './vorstand.mjs';
import {messung} from './ad-messung.mjs';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=1)=>n==null?'–':Number(n).toLocaleString('de-DE',{maximumFractionDigits:d,minimumFractionDigits:d});
const pct=n=>n==null?'–':fmt(n,1)+' %';
const btn=(a,t,cls='',extra='')=>`<button data-action="${esc(a)}" class="${cls}" ${extra}>${esc(t)}</button>`;
const nav=(p,t,cls='')=>`<button data-nav="${p}" class="${cls}">${esc(t)}</button>`;
const card=(t,b,cls='')=>`<section class="card ${cls}">${t?'<h2>'+esc(t)+'</h2>':''}${b}</section>`;
const sec=t=>`<h2 class="settings-h" id="st-${esc(t.toLowerCase().replace(/[^a-z0-9äöüß]+/g,'-'))}">${esc(t)}</h2>`;
// Untermenü der Einstellungen: springt innerhalb der Seite zum Abschnitt (kein Seitenwechsel).
const setJump=()=>'<nav class="set-jump" aria-label="Einstellungen: Abschnitte">'+[['Spielregeln & Anzeige','Anzeige'],['Daten & Updates','Daten'],['Autodarts','Autodarts'],['Kamera & Handy','Kamera & Handy']].map(([t,l])=>'<button type="button" data-action="jump:st-'+esc(t.toLowerCase().replace(/[^a-z0-9äöüß]+/g,'-'))+'">'+esc(l)+'</button>').join('')+'</nav>';
const metric=(t,v,sub='')=>card('',`<small>${esc(t)}</small><div class="metric">${esc(v)}</div>${sub?'<small>'+esc(sub)+'</small>':''}`);
const bar=(a,b)=>`<div class="bar"><span style="width:${Math.max(0,Math.min(100,a/b*100))}%"></span></div>`;
const opts=()=>({playerId:db.profile.id,asOf:S.now()});
const data=()=>{const matches=[...S.getAdaptedMatches(db),...S.getLiveAdapted(db)];return {training:db.trainingSessionsV1,academy:db.academyAnswersV1,legs:matches.flatMap(m=>m.legs),matches,competitions:db.competitions};};
let cupId='',reviewMatchId='',followupMatchId='',swissId='',swissNotice='';
let recoverySettings={source:'training',days:90,preferred:'auto'},recoveryVisit=M.createRecoveryVisit(80),recoveryQuiz=null;
let sparSettings={type:'balanced',estimate:null,legs:3,starter:'alternate',preset:''};
let precisionDays=30, aimZoomMm=40, labLongWeeks=8;
const botName=(l,n,total)=>'Computer '+l.id+' · '+l.name+(total>1?' #'+n:'');
const cupBots=()=>E.LEVELS.map(l=>({id:'cup-bot:'+l.id,name:'Computer '+l.id+' · '+l.name,bot:l.id}));
const tb=(a,t)=>btn(a,t,'quiet','type="button"');
function pickPanel(fid){
 const known=[db.profile,...db.friends];
 return '<div class="picker"><small class="muted">Aus deiner Spielerliste hinzufügen:</small><div class="picker-chips">'+known.map(p=>tb('tp-add:'+fid+'|'+p.name,'+ '+p.name)).join('')+tb('tp-add:'+fid+'|*all','Alle')+'</div><div class="picker-row"><label>Gast<input class="tp-guest" maxlength="40" placeholder="Name eines Gastes"></label>'+tb('tp-guest:'+fid,'Gast hinzufügen')+'</div><div class="picker-row"><label>Computer-Stufe<select class="tp-level">'+E.LEVELS.map(l=>'<option value="'+l.id+'">'+l.id+' · '+esc(l.name)+'</option>').join('')+'</select></label><label>Anzahl<input class="tp-count" type="number" min="1" max="16" value="2"></label>'+tb('tp-bots:'+fid,'Computer hinzufügen')+'</div></div>';
}
function tpAppend(fid,names){
 const ta=document.querySelector('#'+fid+' textarea');if(!ta)return;
 const have=new Set(ta.value.split(/\r?\n/).map(x=>x.trim().toLowerCase()).filter(Boolean));
 const add=names.filter(n=>n&&!have.has(n.toLowerCase()));
 ta.value=(ta.value.trim()?ta.value.replace(/\s+$/,'')+'\n':'')+add.join('\n')+(add.length?'\n':'');
 notice(add.length?add.length+' hinzugefügt.':'Schon in der Liste.');
}
const pref=(k,d)=>{try{const v=localStorage.getItem('bullseyeclub.'+k);return v===null?d:v==='1';}catch(e){return d;}};
const setPref=(k,v)=>{try{localStorage.setItem('bullseyeclub.'+k,v?'1':'0');}catch(e){}};
let autoSingle=pref('autoSingle',false),soundOn=pref('sound',false),audioCtx=null;
let speechOn=pref('speech',false);
const SAY={S:'',D:'Double ',T:'Triple '};
function speak(t,o={}){if(!speechOn||typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined')return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='de-DE';u.rate=o.rate??1.05;u.pitch=o.pitch??1;u.volume=speechVolume();const vn=speechVoiceName();if(vn){const v=speechSynthesis.getVoices().find(x=>x.name===vn);if(v)u.voice=v;}speechSynthesis.speak(u);}catch(e){}}
const speechVoiceName=()=>{try{return localStorage.getItem('bullseyeclub.speechVoice')||'';}catch(e){return '';}};
const speechVolume=()=>{try{const v=Number(localStorage.getItem('bullseyeclub.speechVol'));return Number.isFinite(v)&&localStorage.getItem('bullseyeclub.speechVol')!==null?Math.min(1,Math.max(0,v)):1;}catch(e){return 1;}};
function speechCard(){
 const voices=typeof speechSynthesis!=='undefined'?speechSynthesis.getVoices().filter(v=>/^de/i.test(v.lang)):[];
 const cur=speechVoiceName();
 const opts='<option value="">Standard des Systems</option>'+voices.map(v=>'<option value="'+esc(v.name)+'"'+(v.name===cur?' selected':'')+'>'+esc(v.name)+'</option>').join('');
 return card('Ansage',`<p class="muted">Die Punktzahl wird nach jeder Aufnahme angesagt. Die Stimme hängt von den Sprachen deines Systems ab.</p><div class="form"><label>Stimme<select id="speech-voice">${opts}</select></label><label>Lautstärke<input type="range" id="speech-vol" min="0" max="1" step="0.1" value="${speechVolume()}"></label></div>${voices.length?'':'<p class="muted">Keine deutsche Stimme gefunden. Installiere eine deutsche Stimme in den Windows-Spracheinstellungen.</p>'}${btn('speech-test','Probieren','quiet')}`);
}
// Euphorische Ansage: je höher die Punktzahl, desto begeisterter
function excitedPhrase(pts){if(pts>=180)return{t:'Perfekt! Hundertachtzig! ',rate:1.25,pitch:2};if(pts>=140)return{t:'Unglaublich! ',rate:1.22,pitch:1.95};if(pts>=100)return{t:'Wahnsinn! Was für ein Wurf! ',rate:1.2,pitch:1.85};if(pts>=60)return{t:'Stark gemacht! ',rate:1.16,pitch:1.75};if(pts>=41)return{t:'Super! ',rate:1.12,pitch:1.65};if(pts>=26)return{t:'Gut! ',rate:1.1,pitch:1.55};if(pts===0)return{t:'Oh nein, null! ',rate:1,pitch:1.2};return{t:'',rate:1.05,pitch:1.4};}
const sayHit=h=>h==='MISS'?'Kein Treffer':h==='DB'?'Bullseye':h==='SB'?'Bull':(SAY[h[0]]??'')+h.slice(1);
function ding(hit){if(speechOn)speak(sayHit(hit));if(!soundOn)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const f=hit==='MISS'?180:hit==='DB'||hit==='SB'?880:hit[0]==='T'?780:hit[0]==='D'?660:520;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(.12,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.14);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.15);}catch(e){}}
let db,page='home',mult='S',aim='',question=null,answerFeedback=null,lesson='',careerId='',statPlayer='',wmRound='all',chartTab='avg',spreadTarget='*',spreadRange='all',spreadView='board',startBull='',botTimer=null,coachPlan=null,bootError=null,showBoard=(typeof innerWidth!=='undefined'&&innerWidth>=1000),plan4=null,reportDays=30,reportMode='all',duelOpponent='',cameraGroup='',cameraTarget='',cameraDemo=false,cameraPending=null,cameraImportSeq=0,levelDays=30,quickTotal=null,labPending=null,labDemoMode=false,labIndex=0,labTarget='',labImportSeq=0,programId='',clubDays=30,replanPending=null,replanGoal='auto',labDensityMode=false,backupPending=null,backupImportSeq=0,bridgePending=null,bridgeImportSeq=0;
let fullPending=null,fullSeq=0,fullBusy=false,fullEnc=null;
const fullPw=()=>document.getElementById('full-pw')?.value??'';
let localSession,localScan=null,localScanError='',localScanBusy=false,localScanSeq=0,localScanTimer=null,localScanAuto=false;
// Vor dem ersten Schreiben: Bestand aus der Zeit vor Version 2.0 unverändert beiseitelegen
let vorstand=null,vorstandFehler='';
if(typeof localStorage!=='undefined'&&globalThis.indexedDB&&!/[?&]zuschauer\b/.test(globalThis.location?.search??''))try{merkeVorstand(leseRoh(localStorage,S.KEY)).then(v=>{vorstand=v;},e=>{vorstandFehler=String(e?.message??e);dlog('vorstand',{fehler:vorstandFehler.slice(0,120)});});}catch(e){vorstandFehler=String(e?.message??e);}
// Lange Historie: ältere Partien liegen in IndexedDB. Gewartet wird nur, wenn der Spielstand Verweise darauf enthält.
const lager=typeof localStorage!=='undefined'&&globalThis.indexedDB?partienLager():null;
{let roh=null;try{roh=localStorage.getItem(S.KEY);}catch(e){}if(lager&&roh?.includes('"lager"'))try{await lager.lade(roh);}catch(e){}}
try{localSession=R.openLocalSession(localStorage,lager);db=localSession.initial;}catch(e){bootError=e.message;db=S.fresh();}
/* 0.27.1 AP01: Doppelte Kennungen blockieren den Start nicht; die Daten bleiben unverändert. */
let dataWarning=null;try{const dup=S.duplicateIds(db);if(dup.count)dataWarning='Im gespeicherten Datenbestand gibt es '+dup.count+' doppelte Kennung(en) ('+dup.examples.join('; ')+'). Die Daten wurden nicht verändert. Bitte eine Vollsicherung exportieren, bevor du weiterspielst.';}catch(e){}
if(lager?.status().fehlend)dataWarning=(dataWarning?dataWarning+' ':'')+lager.status().fehlend+' ältere Partien oder Einheiten ließen sich nicht laden. Neue Daten werden weiter gespeichert. Starte das Programm neu. Bleibt die Meldung, spiele deine letzte Vollsicherung in ein leeres Profil ein.';
// Zuschauerfenster (?zuschauer): liest den gespeicherten Stand und schreibt nie.
const ZUSCHAUER=typeof location!=='undefined'&&/[?&]zuschauer\b/.test(location.search??'');
function commit(next){
 if(ZUSCHAUER)throw Error('In der Zuschaueransicht sind keine Eingaben möglich.');
 if(liveLocal)cancelLive();if(bootError)throw Error('Speicher gesperrt: '+bootError);
 const vorher=db;
 try{next=W.angleichen(vorher,next);}catch(e){dlog('archiv-abgleich',{fehler:String(e.message).slice(0,120)});}
 next=plaeneAnpassen(vorher,archivKuerzen(W.einheitBeendet(next)));
 try{db=localSession.commit(next);}catch(e){if(e instanceof R.StaleStorageError){bootError=e.message;clearTimeout(botTimer);render();}throw e;}
 if(vorher.active!==db.active)letzteAktionMs=Date.now();
 archivSpuelen();raumSchaffen();
}
let raumAb=0,raumLaeuft=false;
async function raumSchaffen(){
 if(!lager||ZUSCHAUER||bootError||raumLaeuft||Date.now()<raumAb||(localSession?.groesse()??0)<=LAGER_GRENZE)return;
 raumLaeuft=true;
 try{if(await lager.auslagern(db)&&!bootError)localSession.commit(db);}
 catch(e){raumAb=Date.now()+60000;dlog('partien-lager',{fehler:String(e?.message??e).slice(0,200)});}
 finally{raumLaeuft=false;}
}
raumSchaffen(); // auch beim Start: Ein fast voller Bestand aus einer älteren Version könnte sonst gar nichts mehr speichern
// Großer neuer Bestand (Wiederherstellung, Import, Abgleich): zuerst auslagern, dann in einem Schritt übernehmen.
function mitPlatz(next,fn){if(!lager||lager.groesse(next)<=LAGER_GRENZE)return fn();return lager.auslagern(next).then(fn);}
let letzteAktionMs=Date.now();
// Wurfarchiv: Aufträge stehen im Spielstand, bis sie dauerhaft im Archiv liegen. Erst danach werden sie gestrichen.
const archiv=typeof localStorage!=='undefined'?oeffneArchiv({storage:localStorage}):null;
let archivMarke=null,archivLaeuft=false,archivFehler='';
const archivOffen=()=>{const l=W.eingang(db).archiv;return l.slice(l.lastIndexOf(archivMarke)+1);};
function archivKuerzen(next){const l=next.wurfEingang?.archiv,i=archivMarke&&l?l.lastIndexOf(archivMarke):-1;return i<0?next:W.archivErledigt(next,i+1);}
async function archivSpuelen(){
 if(!archiv||ZUSCHAUER||archivLaeuft)return;const l=archivOffen();if(!l.length)return;
 archivLaeuft=true;
 try{await archiv.anwenden(l);archivMarke=l.at(-1);archivFehler='';}
 catch(e){archivFehler=String(e?.message??e).slice(0,200);dlog('archiv-fehler',{fehler:archivFehler});}
 finally{archivLaeuft=false;}
 if(!archivFehler&&archivOffen().length)archivSpuelen();
}
// Nach dem Laden neu zeichnen: Trefferbild und Auswertung kannten die Würfe beim ersten Zeichnen noch nicht. Begonnene Eingaben bleiben stehen.
archiv?.bereit.then(()=>{archivSpuelen();try{auftragNachziehen();}catch(e){dlog('auftrag',{fehler:String(e.message).slice(0,160)});}const e=document.activeElement,art=e?.tagName==='SELECT'?['tk','ls','an'].find(k=>e.dataset?.[k]):null,sel=art?'[data-'+art+'="'+e.dataset[art]+'"]':null;/* Auswahlfelder der Auswertungen dürfen neu entstehen, sonst bliebe dort der Stand ohne Archiv stehen */if(archiv.rows().length&&(sel||!/^(INPUT|SELECT|TEXTAREA)$/.test(e?.tagName??''))){render();if(sel)document.querySelector(sel)?.focus?.();}}).catch(e=>{archivFehler=String(e?.message??e);});
const wurfeLoad=()=>archiv?.gueltig()??[];
function notice(t=''){ $('#notice').textContent=t;}
function stopLocalCamera(){clearTimeout(localScanTimer);localScanAuto=false;localScanSeq++;localScanBusy=false;bridgeImportSeq++;}
function go(p){ if(p!=='active')cancelLive();if(p!=='lab')stopLocalCamera(); closeConflict();if(!Object.hasOwn(pages,p)&&p!=='active')p='home';page=p;menueSeite(p);location.hash=p;if(p==='active')weiterspielen();if(p==='live')lvDarts=[];render();if((p==='connections'||p==='kamera')&&LC.localCameraAllowed(location))refreshLocalCamera();window.scrollTo(0,0);if(p!=='active')document.getElementById?.('main')?.focus?.({preventScroll:true});}
function active(){A.requireIdle(db);}
const NUMW={180:'Einhundertachtzig',0:'Null'};
function announce(prev,next){
 if(speechOn&&next?.kind==='training'&&prev?.kind==='training'&&!next.einwerfen&&next.session.events.length>prev.session.events.length){const n=M.trefferSerie(next.session);if(n&&n%3===0)speak(M.lobText(n),{rate:1.16,pitch:1.6});return;}
 if(!speechOn||next?.kind!=='match')return;
 try{
  const a=prev?.kind==='match'?S.replay(prev):null,b=S.replay(next),n0=a?a.visits.length:0;
  if(b.visits.length<=n0)return;
  const v=b.visits.at(-1),who=b.players[v.player],parts=[];
  const ex=excitedPhrase(v.bust?0:v.points);
  if(v.bust)parts.push('Überworfen');
  else if(v.points===180)parts.push(NUMW[180]+'!');
  else parts.push(who.name+', '+v.points+(v.points===1?' Punkt':' Punkte'));
  if(b.finished)parts.push('Spiel gewonnen: '+(b.players[b.winner]?.name??who.name));
  else{
   const p=E.currentPlayer(b);
   if(p&&p.bot==null&&p.remaining>0){
    parts.push(p.name+', Rest '+p.remaining);
    if(p.remaining<=170&&(p.opened||b.config.start==='straight')){const r=E.bestRoute(p.remaining,b.config.end,3);const list=Array.isArray(r)?r:r?.route;if(list?.length)parts.push('Weg: '+list.map(sayHit).join(', '));}
   }
  }
  speak(ex.t+parts.join('. '),{rate:ex.rate,pitch:ex.pitch});
 }catch(e){}
}
function updateActive(a){quickTotal=null;const prev=db.active;commit({...db,active:a});announce(prev,a);}
function header(title,desc=''){return `<h1>${esc(title)}</h1>${desc?'<p class="muted">'+esc(desc)+'</p>':''}`;}
function welcomeCard(){
 if(pref('welcomed',false))return '';
 return card('Willkommen bei BullseyeClub','<ol class="steps"><li><b>Name:</b> Dein Profilname steht unter Einstellungen (jetzt: '+esc(db.profile.name)+').</li><li><b>Autodarts (PC-Programm):</b> Starte Autodarts Desktop. Im Spiel zeigt „Autodarts · Würfe übernehmen“, ob Würfe ankommen. Menü Werkzeuge → „Autodarts-Verbindung prüfen“ testet es vorab.</li><li><b>Sicherung und Handy:</b> Unter Einstellungen legst du die automatische Sicherung fest (PC) und gleichst Daten zwischen PC und Handy ab.</li><li><b>Loslegen:</b> „Match starten“ oder ein Training. Mit der Suche oben (Taste /) findest du jede Seite.</li></ol><div class="row">'+nav('settings','Einstellungen öffnen')+btn('welcome-done','Verstanden, ausblenden','primary')+'</div>');
}
function nextStepCard(dataset){
 try{
  const r=M.analyzeMisses({legs:dataset.legs,trainings:db.trainingSessionsV1??[],playerId:db.profile.id}),w=r.rows.filter(x=>x.enough).sort((p,q)=>p.rate-q.rate)[0];
  if(!w)return card('Dein nächster Schritt','<p class="muted">Trainiere ein paar Runden mit festem Ziel (zum Beispiel Doubles). Dann sagt dir die App hier, was du als Nächstes üben solltest.</p><div class="row">'+nav('training','Training öffnen')+'</div>');
  return card('Dein nächster Schritt','<p><b>'+esc(w.target)+'</b> ist dein schwächstes Feld: '+Math.round(w.rate*100)+' % Trefferquote bei '+w.attempts+' Versuchen'+(w.tendency?', meist '+esc(M.MISS_LABEL[w.tendency]):'')+'.</p><div class="row">'+btn('practice-next:'+w.target,'Jetzt '+w.target+' üben','primary')+nav('stats','Alle Statistiken')+'</div>');
 }catch(e){return '';}
}
// ---- Seitenleiste und Startseite ----
const profilWert=(k,d)=>{try{return JSON.parse(localStorage.getItem('bullseyeclub.'+k+'.'+db.profile.id))??d;}catch(e){return d;}};
const setProfilWert=(k,v)=>{try{localStorage.setItem('bullseyeclub.'+k+'.'+db.profile.id,JSON.stringify(v));}catch(e){}};
let menueBild='';
// Seitenwechsel: ein zugeklappter Bereich öffnet sich, wenn sein Ziel sonst unsichtbar wäre; die Leiste auf schmalen Fenstern schließt sich.
function menueSeite(p){
 const o=profilWert('menue',{}),pl=menuePlatz(p);if(pl.versteckt&&o[pl.gruppe]===false){delete o[pl.gruppe];setProfilWert('menue',o);}
 document.body?.classList?.remove('menue-offen');
}
const schmal=()=>typeof matchMedia==='function'&&matchMedia('(max-width:800px)').matches;
const menueSichtbar=()=>schmal()?!!document.body?.classList?.contains('menue-offen'):!pref('navHidden',false);
function menueZeigen(){
 const x=db.active,html=menueHtml({page,offen:profilWert('menue',{}),pages,icon:navIcon,esc,laufend:x?(x.kind==='training'?'Training fortsetzen':'Spiel fortsetzen'):''});
 if(html!==menueBild){menueBild=html;$('#nav').innerHTML=html;}
}
function laufendText(){
 const x=db.active;if(!x)return '';
 try{
  if(x.kind==='training'){const r=M.evaluate(x.session);if(x.einwerfen)return 'Einwerfen · '+r.darts+' Darts geworfen';return sessionTitle(x.session)+(typeof x.session.config?.target==='string'?' · '+x.session.config.target:'')+' · '+r.darts+' Darts geworfen';}
  const l=W.lage(x);
  if(l.namen&&l.reste)return (x.kind==='mode'?V.GAMES[x.game][0]+': ':'')+l.namen.map((n,i)=>n+' '+(l.reste[i]??'')).join(' – ')+(l.name&&!l.fertig?' · '+l.name+' ist dran':'');
  return (x.kind==='mode'?V.GAMES[x.game][0]:'Doppel')+(l.name?' · '+l.name+' ist dran':'');
 }catch(e){return 'Laufende Einheit';}
}
// Nächste empfohlene Einheit: zuerst der Trainingsplan, dann der persönliche Auftrag (einmal am Tag), sonst das Tagestraining
const restHeute=l=>({n:l?.length??0,minuten:Math.round((l??[]).reduce((a,b)=>a+(b||0),0))});
function naechsteEinheit(){
 try{const st=planStand(),b=st&&!st.program.pause?st.naechste:null;if(b?.heute)return {rest:restHeute(st.fortschritt.sessions.find(s=>s.day===b.tag)?.blocks.filter(x=>x.status!=='done'&&!x.orphaned).map(x=>x.estimatedMinutes)),titel:M.MODES[b.mode],ziel:aufgabeText(b),minuten:b.estimatedMinutes,grund:b.reason,start:()=>startTraining(b.mode,b.options,{programId:st.program.id,blockId:b.id})};}catch(e){dlog('plan',{fehler:String(e.message).slice(0,120)});}
 try{const a=aktuellerPlan()?null:offenerAuftrag(),heute=heuteTag();if(a&&auftragLage(a).letzteTag!==heute)return {titel:a.titel,ziel:a.darts+' Darts',minuten:Math.max(1,Math.round(a.darts/6)),grund:'Dein persönlicher Auftrag: '+M.FOKUS[a.art].kennzahl+'.',start:()=>startTraining('segment',{target:a.ziel,limit:a.darts})};}catch(e){dlog('auftrag',{fehler:String(e.message).slice(0,120)});}
 const offen=M.dailyCoach(db.trainingSessionsV1,opts()).blocks.filter(b=>!b.done),b=offen[0];if(!b)return null;
 return {rest:restHeute(offen.map(()=>6)),titel:b.title,ziel:b.options.target??'Rest 40',minuten:6,grund:b.evidence?'Bisher '+Math.round(100*b.evidence.rate)+' % aus '+b.evidence.attempts+' Würfen.':'Teil des Tagestrainings.',start:()=>startTraining(b.mode,b.options)};
}
function letzteSpiele(){
 let l=[];try{l=M.reviewMatches(data().matches,db.profile.id).slice(0,4);}catch(e){}
 const zeile=m=>{
  const siege=id=>m.legs.filter(l=>l.players.some(p=>p.playerId===id&&p.won)).length,gegner=m.match.participants.filter(p=>p.playerId!==db.profile.id);
  return '<button class="listen-zeile" data-action="spiel-bericht:'+esc(m.match.matchId)+'"><span><b>'+esc(gegner.length?'gegen '+gegner.map(p=>p.name).join(', '):'Solo')+'</b><small>'+esc(new Date(m.match.date).toLocaleDateString('de-DE'))+' · '+esc(m.match.mode)+'</small></span><span class="'+(m.match.winnerId===db.profile.id?'ok':'muted')+'">'+(m.match.winnerId===db.profile.id?'Sieg':'Niederlage')+' '+[db.profile.id,...gegner.map(p=>p.playerId)].map(siege).join(':')+'</span></button>';
 };
 return card('Letzte Spiele',l.length?'<div class="liste">'+l.map(zeile).join('')+'</div>'+nav('stats','Alle Matches'):'<p class="muted">Noch kein beendetes Match.</p>');
}
function schnellKarte(){
 const wahl=schnellwahl(profilWert('schnell',null),pages),alle=groups.flatMap(g=>g[1]).filter(p=>p!=='home');
 return card('Schnellzugriff','<div class="schnell">'+wahl.map(p=>'<button class="tile" data-nav="'+p+'"><span class="nav-icon" aria-hidden="true">'+navIcon(p)+'</span><b>'+esc(pages[p])+'</b></button>').join('')+'</div><details class="schnell-wahl"><summary>Auswahl ändern</summary><div class="row">'+alle.map(p=>'<label class="haken"><input type="checkbox" data-schnell="'+p+'"'+(wahl.includes(p)?' checked':'')+'> '+esc(pages[p])+'</label>').join('')+'</div><small class="muted">Bis zu acht Ziele, gespeichert für '+esc(db.profile.name)+'.</small></details>');
}
function home(){
 const praxis=praxisKarte();
 const dataset=data(),d=M.dashboardModel(dataset,opts()),p=d.progress,m=M.motivationModel(dataset,opts()),x=db.active,e=x?null:naechsteEinheit();
 const timeline=M.performanceTimeline(dataset.legs,{...opts(),mode:501,outRule:'double',bucket:'week'}).filter(x=>x.average3!=null).slice(-8),max=Math.max(100,...timeline.map(x=>x.average3));
 const trend=timeline.length?'<div class="trend">'+timeline.map(x=>'<div class="trend-col"><b>'+fmt(x.average3)+'</b><div class="trend-track"><div style="height:'+Math.max(1,100*x.average3/max)+'%"></div></div><small>'+esc(x.day.slice(5))+'</small></div>').join('')+'</div>':'<p class="muted">Spiele ein 501 Double-Out-Leg, um deinen Verlauf zu sehen.</p>';
 const ziele=(l,k)=>l.map(g=>'<div class="row between"><span>'+esc(g[k])+'</span><b>'+g.actual+'/'+g.target+'</b></div>'+bar(g.actual,g.target)).join('');
 return praxis+'<div class="hero start-hero"><h1>Bereit fürs Board, '+esc(db.profile.name)+'?</h1>'+(x?'<p>'+esc(laufendText())+'</p><div class="row">'+nav('active','Laufende Einheit fortsetzen','primary gross')+'</div>':
  '<div class="row">'+nav('play','Match starten','primary gross')+(e?btn('heute-start','Heute trainieren · etwa '+Math.round(e.minuten)+' min','gross'):nav('training','Trainieren','gross'))+'</div>'+(e?'<p class="muted">Nächste Einheit: '+esc(e.titel+(e.ziel?' · '+e.ziel:''))+'. '+esc(e.grund??'')+'</p>'+(e.rest?.n>1?'<p id="rest-heute"><b>Heute noch etwa '+e.rest.minuten+' min</b> <span class="muted">für '+e.rest.n+' Übungen</span></p>':''):'<p class="muted">Dein Tagestraining ist erledigt.</p>'))+'</div>'+
 abschlussKarte()+welcomeCard()+schnellKarte()+
 '<div class="grid dashboard-grid">'+metric('3-Dart-Average',fmt(p.x01?.average3),'Abgeschlossene X01-Legs')+metric('First 9',fmt(p.x01?.first9Average),'Nur auswertbare Legs')+metric('Checkout-Quote',pct(p.x01?.checkoutDartPct),'Bekannte Finishversuche')+metric('Trainingsserie',p.streak.current+(p.streak.current===1?' Tag':' Tage'),p.trainingDarts+' Trainingsdarts')+'</div>'+
 '<div class="grid two section">'+letzteSpiele()+goalsCard()+'</div>'+
 '<details class="mehr-start section" data-merken="start-mehr"'+(pref('start-mehr',false)?' open':'')+'><summary>Tagesplan, Fortschritt und Rückblick</summary>'+
 '<div class="section">'+dailyPanel(true)+nextStepCard(dataset)+weekCard(dataset.legs,db.profile.id)+card('Average-Verlauf · 501 Double-Out',trend)+'</div>'+
 '<div class="grid two section">'+card('Dein Fortschritt','<div class="row between"><b>Level '+p.level+' · '+esc(p.rank)+'</b><small>'+p.xp+' XP · '+p.nextLevelXP+' XP bis zum nächsten Level</small></div>'+bar(p.xp-p.levelStart,p.nextLevelXP-p.levelStart)+'<small>'+m.unlocked+' / '+m.total+' Erfolge · '+(p.x01?.wins??0)+' / '+(p.x01?.legs??0)+' gewonnene Legs</small>')+card('Tagesziele',ziele(d.challenges.daily,'name'))+card('Wochenziele der App',ziele(m.challenges.weekly,'name'))+card('Monatsziele',ziele(m.challenges.monthly,'title'))+'</div>'+
 '<div class="section">'+card('Letzte 30 Tage','<div class="calendar">'+d.calendar.map(x=>'<div class="day '+(x.trainingDarts?'on':'')+'" title="'+x.day+': '+x.trainingDarts+' Darts"></div>').join('')+'</div><small>Grün = Training erfasst</small>')+card('Letzte Trainings',d.recentTraining.length?d.recentTraining.map(x=>'<div class="row between"><span>'+esc(M.MODES[x.mode])+'</span><b>'+x.darts+' Darts · '+x.score+' Score</b></div>').join(''):'<p class="muted">Noch kein abgeschlossenes Training.</p>')+card('Nice to know · '+esc(KN.todayItem().t),'<p><b>'+esc(KN.todayItem().s)+'</b></p><p class="muted">'+esc(KN.todayItem().x)+'</p><div class="row">'+nav('know','Alle Begriffe')+'</div>')+'</div></details>';
}
const choices=(arr,selected)=>arr.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(t)}</option>`).join('');
const select=(name,label,arr,selected)=>`<label>${label}<select name="${name}">${choices(arr,selected)}</select></label>`;
const rules=[['straight','Straight'],['double','Double'],['master','Master']];
const sparTypeLabels={balanced:'Ausgewogen',scorer:'Scorer',doubles:'Doppel-Spezialist',consistent:'Konstant',streaky:'Schwankende Tagesform'};
function sparReport(settings=sparSettings){return SC.sparringCenter(db.matches,{...opts(),type:settings.type,estimate:settings.estimate??db.sparringEstimate??40});}
function profileCardHtml(){
 let ps;
 try{ps=CPR.cpuProfiles(S.getLegs(db),{playerId:db.profile.id,asOf:S.now()});}catch(e){return card('Leistungsprofil','<p>Profil nicht verfügbar: '+esc(e.message)+'</p>');}
 const rows=ps.map(p=>'<div class="row between spacer"><div><b>'+p.days+' Tage</b><br><small>'+esc(p.reason)+'</small></div><b>'+(p.target==null?'–':fmt(p.target))+'</b></div>').join('');
 const base=ps.find(p=>p.days===30)??ps[0],pr=CPR.opponentPresets(base.target);
 const presets=pr?'<small>Gleich stark '+fmt(pr.equal)+' · +5 '+fmt(pr.plus5)+' · +10 '+fmt(pr.plus10)+' · leichter Trainingsgegner '+fmt(pr.training)+'</small>':'<small>Noch kein Zielwert: mehr Partien nötig.</small>';
 return card('Leistungsprofil (7, 30, 90 Tage)',rows+'<div class="spacer">'+presets+'</div>');
}
function currentPreset(){return CPR.profileTarget(db,CPR.cpuProfiles(S.getLegs(db),{playerId:db.profile.id,asOf:S.now()}).find(p=>p.days===30),sparSettings.preset,sparSettings.type,{modell:4});}
function presetCard(){if(!sparSettings.preset)return '';try{const p=currentPreset();return card('Gewählte Profil-Vorgabe','<p>Gewünschter Average '+fmt(p.goal)+' · nächste Partie '+fmt(p.target)+'</p><p>'+esc(p.text)+'</p><small>Pro Profil, Vorgabe und Stil. Anpassung höchstens 5 Punkte nach abgeschlossenen Partien.</small>'+(p.ok?btn('sparring-continuous:preset','Mit Profil-Vorgabe starten','primary full'):''));}catch(e){return card('Gewählte Profil-Vorgabe','<p>'+esc(e.message)+'</p>');}}
const fmtAvg=n=>n.toFixed(1).replace('.',',');
function wmBot(avg){const refs=SC.referenceLevels('balanced');return [...refs].sort((p,q)=>Math.abs(p.average-avg)-Math.abs(q.average-avg))[0];}
const wmFavs=()=>{try{return JSON.parse(localStorage.getItem('bullseyeclub.wmFavs')||'[]');}catch(e){return [];}};
const setWmFavs=v=>{try{localStorage.setItem('bullseyeclub.wmFavs',JSON.stringify(v));}catch(e){}};
let wmLive=null,wmLoading=false,wmTried=false,wmStatus='';
const wmSet=()=>wmLive?.results?.length?{results:wmLive.results,upcoming:wmLive.upcoming??[],live:true,stamp:wmLive.fetchedAt}:{results:WM.WM_RESULTS,upcoming:WM.WM_UPCOMING,live:false,stamp:WM.WM_INFO.asOf};
async function wmLoad(refresh){
 if(wmLoading||typeof fetch!=='function')return;wmLoading=true;
 try{const r=await fetch('/api/wm-data'+(refresh?'?refresh=1':''),{cache:'no-store'});if(r.ok){const j=await r.json();if(j.data)wmLive=j.data;wmStatus=j.error?'Aktualisierung nicht möglich: '+j.error:j.updated?'Ergebnisse aktualisiert.':'';}}catch(e){wmStatus='';}
 wmLoading=false;if(page==='wm')render();
}
const wmKey=r=>r.round+'|'+r.winner+'|'+r.loser;
const wmRecords=()=>{try{return JSON.parse(localStorage.getItem('bullseyeclub.wmRecord')||'{}');}catch(e){return {};}};
function wmRecordResult(x){
 try{const act=JSON.parse(localStorage.getItem('bullseyeclub.wmActive')||'null');if(!act||act.id!==x.id)return;
  const m=S.replay(x);if(!m.finished)return;const rec=wmRecords(),e=rec[act.key]??{w:0,l:0};if(m.winner===0)e.w++;else e.l++;e.at=S.now();rec[act.key]=e;
  localStorage.setItem('bullseyeclub.wmRecord',JSON.stringify(rec));localStorage.removeItem('bullseyeclub.wmActive');}catch(e){}
}
function wm(){
 const favs=wmFavs(),W=wmSet(),I=WM.WM_INFO,rec=wmRecords();
 if(!wmTried){wmTried=true;wmLoad(true);}
 const rows=W.results.map((r,i)=>({...r,i})).filter(r=>(wmRound==='all'||wmRound==='fav'||wmRound==='won'||r.round===wmRound)&&(wmRound!=='fav'||favs.includes(r.winner))&&(wmRound!=='won'||(rec[wmKey(r)]?.w>0))).reverse();
 const rounds=[...new Set(W.results.map(r=>r.round))];
 const played=Object.values(rec).reduce((n,e)=>n+e.w+e.l,0),won=Object.values(rec).reduce((n,e)=>n+e.w,0),beaten=Object.values(rec).filter(e=>e.w>0).length;
 const stamp=String(W.stamp??'').slice(0,10).split('-').reverse().join('.');
 let h=header('WM-Challenge','Spiele gegen den Sieger eines WM-Matches und prüfe, ob du an dem Tag bestanden hättest.');
 h+=card('So funktioniert es','<p>Du wählst ein WM-Match. Dein Gegner ist der <b>Sieger</b> mit seinem WM-Average aus diesem Match. Gespielt wird 501, Double-Out, im WM-Format der Runde (Sätze, jeder Satz first to 3 Legs). Der Computergegner wird nach Average gewählt; das ist eine Annäherung an die Stärke, kein exaktes Abbild des Spielers.</p><div class="row between"><small class="muted">'+esc(I.title)+' · Stand '+esc(stamp)+' · Quelle: '+(W.live?'99darts.com (automatisch geladen)':'in der App gespeichert')+(wmLoading?' · lade …':'')+'</small>'+btn('wm-refresh','Jetzt aktualisieren','quiet')+'</div>'+(wmStatus?'<small class="muted">'+esc(wmStatus)+'</small>':''));
 h+=card('Deine WM-Bilanz','<div class="kpis"><div class="kpi"><small>Gespielt</small><b>'+played+'</b></div><div class="kpi"><small>Gewonnen</small><b>'+won+'</b><small>'+(played?Math.round(100*won/played)+' %':'–')+'</small></div><div class="kpi"><small>Sieger besiegt</small><b>'+beaten+'</b><small>von '+W.results.length+' Matches</small></div></div>');
 h+=card('',`<label>Anzeige<select id="wm-round">${choices([['all','Alle Runden'],['fav','♥ Nur Favoriten'],['won','✓ Schon besiegt'],...rounds.map(r=>[r,I.roundName[r]??r])],wmRound)}</select></label>`);
 h+=card('Ergebnisse – Gegner ist der Sieger','<div class="wm-list">'+rows.map(r=>{const b=wmBot(r.winnerAvg||85),e=rec[wmKey(r)],fav=favs.includes(r.winner);return '<article class="wm-row"><div class="wm-main"><small class="muted">'+esc(I.roundName[r.round]??r.round)+'</small><b>'+esc(r.winner)+'</b><small class="muted">gegen '+esc(r.loser)+'</small></div><div class="wm-score"><b>'+r.winnerSets+':'+r.loserSets+'</b><small class="muted">Ø '+(r.winnerAvg?fmtAvg(r.winnerAvg):'–')+' / '+(r.loserAvg?fmtAvg(r.loserAvg):'–')+'</small></div><div class="wm-meta"><small>Computer: Stufe '+b.level+' (Ø '+fmtAvg(b.average)+')</small><small>Du: '+(e?'<b class="'+(e.w?'win':'')+'">'+e.w+' : '+e.l+'</b>':'<span class="muted">noch nicht gespielt</span>')+'</small></div><div class="wm-act"><button class="heart-btn" data-action="wm-fav:'+esc(r.winner)+'" aria-label="Favorit: '+esc(r.winner)+'" aria-pressed="'+fav+'">'+FX.heartSvg(fav)+'</button>'+btn('wm-start:'+r.i,'Spielen','primary')+'</div></article>';}).join('')+'</div>');
 if(W.upcoming.length)h+=card('Noch offen','<p class="muted">Diese Matches sind noch nicht gespielt. Sobald ein Sieger feststeht, kann er hier herausgefordert werden.</p><ul>'+W.upcoming.map(u=>'<li>'+esc(I.roundName[u.round]??u.round)+': '+esc(u.a)+' – '+esc(u.b)+' <small class="muted">('+esc(u.day)+')</small></li>').join('')+'</ul>');
 return h;
}
function sparring(){
 const r=sparReport(),form=M.formReport(data(),{...opts(),days:30}),source={'30d':'Eigene letzte 30 Tage','90d':'Eigene letzte 90 Tage',estimate:'Einstiegsschätzung (noch zu wenig Messdaten)'}[r.source];
 const title={equal:'Auf Augenhöhe',challenge:'Herausforderung',hard:'Deutlich stärker'};
 const summary=(name,v)=>'<div class="row between spacer"><div><b>'+name+'</b><br><small>'+v.matches+' Matches · '+v.days+' Spieltage · '+v.darts+' Darts</small></div><b>'+fmt(v.average)+'</b></div><small>Typischer Spieltag: '+fmt(v.medianDay)+(v.sufficient?' · ausreichende Stichprobe':' · noch kleine Stichprobe')+'</small>';
 const config=card('Gegner konfigurieren','<form id="sparring-config"><div class="form">'+select('type','Spielstil',Object.entries(sparTypeLabels),r.type)+'<label>Einstiegsschätzung (Average)<input name="estimate" type="number" min="10" max="150" step="1" value="'+r.estimate+'" required></label>'+select('legs','Gewinnlegs',[1,2,3,4,5].map(x=>[x,x]),sparSettings.legs)+select('starter','Anwurf',[['alternate','Wechselnd'],['random','Zufällig'],['fixed','Fest (du beginnst)']],sparSettings.starter)+select('preset','Gegner nach Profil (30 Tage)',[['','Keine Vorgabe (Empfehlung)'],['equal','Gleich stark'],['plus5','+5'],['plus10','+10'],['training','Leichter Trainingsgegner (−15)']],sparSettings.preset)+'</div><button class="full">Empfehlungen aktualisieren</button></form>');
 return header('Sparringscenter PRO','501 · Straight-In / Double-Out · persönlicher Gegner auf Basis deiner Leistung.')+
 (db.active?card('Laufende Einheit',nav('active','Fortsetzen','primary')):'')+
 '<div class="grid two">'+metric('Deine Ausgangsstärke',fmt(r.base),source)+metric('Referenz je Stufe und Stil','10.000 Legs','Simuliert, keine Messung echter Spieler')+'</div>'+profileCardHtml()+
 card('Deine Form',summary('Letzte 30 Tage',r.recent)+summary('Letzte 90 Tage',r.long)+
 '<div class="grid two spacer">'+metric('First 9 · 30 Tage',fmt(form.metrics.first9.current.value),form.metrics.first9.current.sample+' auswertbare Legs')+metric('Checkout · 30 Tage',pct(form.metrics.checkout.current.value),form.metrics.checkout.current.sample+' bekannte Versuche · '+fmt(form.metrics.checkout.current.coverage,0)+' % Abdeckung')+'</div><small>First 9 und Checkout sind Zusatzinformationen, nicht Bestandteil der Stufenauswahl.</small>')+
 config+presetCard()+card('Feine Zielstärke','<p>Der Computer spielt genau auf deinem gewünschten Average, auch zwischen zwei Stufen, im Stil „'+esc(sparTypeLabels[r.type])+'“. 501 Double-Out, Ziele von 20 bis 110. Die Stärke bleibt im Match fest. Simuliert abgestimmt, nicht mit echten Spielern.</p><div class="grid three">'+r.recommendations.map(x=>'<div><b>'+esc(title[x.challenge])+'</b><div class="metric">'+fmt(x.target)+'</div>'+ (x.target>=20&&x.target<=110?btn('sparring-continuous:'+x.challenge,'Mit Zielstärke starten','primary full'):'<small>Ziel außerhalb 20–110</small>')+'</div>').join('')+'</div>')+'<div class="grid three">'+r.recommendations.map(x=>card(title[x.challenge],'<div class="metric accent">'+fmt(x.target)+'</div><small>gewünschter Ziel-Average</small><p><b>Stufe '+x.selected.level+' · '+esc(E.LEVELS.find(l=>l.id===x.selected.level).name)+'</b><br>Simulierter Average '+fmt(x.selected.average)+' (Abstand zum Ziel '+fmt(x.delta)+')'+(x.outside?'<br><small>Ziel außerhalb der simulierten Stufen.</small>':'')+'</p><p class="muted">Deine Duelle gegen diesen Stil und diese Stufe: '+x.history.matches+(x.history.matches?' · '+x.history.wins+' Siege · Ø du '+fmt(x.history.playerAverage)+' / CPU '+fmt(x.history.botAverage):' · noch keine')+'</p>'+btn('sparring-start:'+x.challenge,'Duell starten','primary full'))).join('')+'</div>'+
 card('Wie die Empfehlung entsteht','<p>'+esc(r.note)+'</p><p class="muted">Mindestens 3 abgeschlossene eigene Matches, 90 Darts und 2 Spieltage. Wenn 30 Tage genügen, wird die aktuelle Form genutzt; sonst 90 Tage. Teilaufnahmen zählen mit tatsächlicher Dartanzahl. Keine Schätzung aus Trainingswerten. Manuelle Stufen unter Spielen bleiben verfügbar.</p>'+btn('sparring-report','Sparringbericht sichern')+nav('play','Manuelle Gegnerwahl'));
}

// ---- Spielvorbereitung: Auswahl je Profil, ein Startknopf ----
let vbSuche='',vbNeu='';
const vbQuelle=()=>{const m=eingabeArt();return m==='ad'?adLive.reachable?'Autodarts, verbunden':'Autodarts, gerade getrennt. Handeingabe geht auch.':m==='cam'?'Eigene Kamera':'Handeingabe. Autodarts ist '+(adAus?'ausgeschaltet.':'nicht verbunden.');};
const vbStand=()=>VB.stand(db,profilWert('vorbereitung',null));
// Warteliste für Abende mit mehr Leuten als Plätzen. Liegt nur auf diesem Gerät, je Profil.
const warteliste=()=>SA.warteStand(profilWert('warteliste',null),[db.profile,...db.friends],Date.now());
const setWarteliste=w=>setProfilWert('warteliste',{...w,seit:Date.now()});
function warteRunde(a,m){
 if(!['match','mode'].includes(a.kind)||m.players.length<2||m.players.some(p=>p.bot!=null))return null;
 return SA.naechsteRunde(warteliste(),a.playerIds,m.winners?(m.winners.length===1?m.winners[0]:null):m.winner??null);
}
/** Gleiches Spiel, gleiche Regeln. Ohne Namen die Revanche: Der Anwurf wandert weiter. */
function folgeSpiel(a,ids=null){
 const leute=[db.profile,...db.friends],person=id=>{const p=leute.find(p=>p.id===id);if(!p)throw Error('Spieler fehlt');return {name:p.name,bot:null};};
 if(a.kind==='match'){const erster=(a.options.starter?.first??0)+1,n=S.newMatch({...a.options,...(ids?{players:ids.map(person)}:{}),starter:{...a.options.starter,first:ids?0:erster%a.playerIds.length},seed:S.seed()},ids??a.playerIds);return a.geist&&!ids?{...n,geist:a.geist}:n;}
 const dreh=l=>[...l.slice(1),l[0]];return V.newMode({id:S.id(),game:a.game,players:ids?ids.map(person):dreh(a.players),playerIds:ids??dreh(a.playerIds),seed:S.seed(),...(a.slots?{slots:a.slots}:{})});
}
function vbSetze(sv,fokus){
 const offen=[...document.querySelectorAll?.('.vb details[open]>summary')??[]].map(s=>s.textContent);
 setProfilWert('vorbereitung',sv);notice('');render();
 for(const d of document.querySelectorAll?.('.vb details')??[])if(offen.includes(d.querySelector('summary')?.textContent))d.open=true;
 if(fokus)document.querySelector(fokus)?.focus?.({preventScroll:true});
}
function vbFreundAnlegen(name){
 const id=S.id();commit(Profiles.createPlayer(db,name,id));vbNeu='';vbSuche='';
 let sv=vbStand();if(sv.spiel==='team'||sv.wer==='allein'||sv.freunde.includes(id))return vbSetze(sv,'#vb-neu');
 if(VB.gegner(sv,db).length<VB.MAX_GEGNER)sv=VB.aendere(sv,'freund',id,db);
 vbSetze(sv,'#vb-neu');
}
// Gespeicherte Spiele ohne eigenen Matchbericht: Cricket und die übrigen Spiele sowie Doppel, neueste zuerst
let spielBericht=null;
const andereSpiele=()=>[...(db.modeMatches??[]),...(db.teamMatches??[])].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
const anderesSpielTitel=r=>r.kind==='team'?'Doppel '+r.options.mode+' · '+r.teams[r.winner].name:(V.GAMES[r.game]?.[0]??r.game)+' · '+(r.winner==null?(r.winners?.length?r.winners.map(i=>r.players[i].name).join(' / ')+' (geteilt)':'Unentschieden'):r.players[r.winner].name)+' · '+r.darts+' Darts';
const anderesSpielBild=r=>r.kind==='team'?teamWuerfe(r):modusWuerfe(r,V.replayMode(r));
function play(){
 const sv=vbStand(),letzte=andereSpiele().slice(0,10);
 return header('Spiel vorbereiten')+(db.active?'<section class="vb-laeuft"><p><b>Es läuft noch eine Einheit.</b> Sie bleibt erhalten, solange du sie nicht verwirfst.</p><div class="row">'+nav('active','Fortsetzen','primary')+btn('discard','Einheit verwerfen (halten)','danger hold','data-hold="1"')+'</div></section>':'')+
 VB.ansicht(sv,db,{esc,btn,choices,suche:vbSuche,neu:vbNeu,warte:warteliste(),legs:sv.spiel==='x01'&&sv.wer==='allein'?SA.eigeneLegs(db.matches,db.profile.id,sv):[],estimate:db.sparringEstimate??40,referenz:SC.referenceLevels,empfehlung:P.botRecommendation(db.matches,db.profile.id,S.now()),spar:SC.sparringCenter(db.matches,{...opts(),type:sv.stil,estimate:db.sparringEstimate??40}),quelle:vbQuelle()})+
 '<div class="vb-fuss"><div class="row">'+nav('sparring','Sparringscenter')+nav('cups','Turniere')+'<a class="btn" href="../legacy/index.html">Bisherige App öffnen</a></div>'+(letzte.length?'<details id="andere-spiele"'+(spielBericht?' open':'')+'><summary>Letzte Spiele: Cricket, Doppel und andere</summary>'+nav('club','Bestenliste','quiet')+letzte.map(r=>{const auf=r.id===spielBericht;return '<div class="row between spacer"><span>'+esc(r.date.slice(8,10)+'.'+r.date.slice(5,7)+'. · '+anderesSpielTitel(r))+'</span>'+btn('anderes-spiel:'+r.id,auf?'Schließen':'Auswertung','quiet','aria-expanded="'+auf+'"')+'</div>'+(auf?'<div class="bericht" id="alter-bericht">'+(anderesSpielBild(r)||'<p class="muted">Zu diesem Spiel gibt es keine eigenen Darts.</p>')+'</div>':'');}).join('')+'</details>':'')+'</div>';
}
function keypad(disabled=false){
 const lock=disabled?'disabled':'';
 const mulOf={S:1,D:2,T:3},mu=mulOf[mult];
 const key=(hit,big,sub,label,cls='')=>'<button data-action="hit:'+hit+'" class="'+cls+'" '+lock+' aria-label="'+label+'"><b>'+big+'</b><small>'+sub+'</small></button>';
 const board=showBoard?'<div class="entry-board"><canvas id="dartboard" width="800" height="800" aria-label="Dartboard: alternativ Tasten nutzen"></canvas><small class="muted">Aufs Board tippen: Ring und Feld ergeben Single, Double oder Triple.</small></div>':'';
 const mulBtn=(m,l)=>'<button data-action="mult:'+m+'" class="'+(m===mult?'selected':'')+'" aria-pressed="'+(m===mult)+'" '+lock+'><b>'+l+'</b><small>×'+mulOf[m]+'</small></button>';
 return '<div class="row between entry-head"><small>Trefferfeld wählen</small><span class="entry-toggles">'+btn('auto-single','Single nach Dart: '+(autoSingle?'an':'aus'),'quiet'+(autoSingle?' on':''))+btn('sound','Ton: '+(soundOn?'an':'aus'),'quiet'+(soundOn?' on':''))+btn('speech','Ansage: '+(speechOn?'an':'aus'),'quiet'+(speechOn?' on':''))+btn('board',showBoard?'Board ausblenden':'Dartboard anzeigen','quiet')+'</span></div><div class="entry">'+board+'<div class="entry-keys"><div class="mult">'+mulBtn('S','Single')+mulBtn('D','Double')+mulBtn('T','Triple')+'</div><div class="keypad">'+Array.from({length:20},(_,i)=>20-i).map(n=>key(mult+n,n,mult==='S'?'':mult+' · '+n*mu,mult+n)).join('')+'</div><div class="keypad-extra">'+key('MISS','0','Fehlwurf','Fehlwurf','miss')+key('SB','25','Bull','Single Bull')+key('DB','50','Bullseye','Double Bull')+btn('undo','Korrigieren','quiet')+'</div><small class="muted kbd-hint">Tastatur: S / D / T, Zahl, B = Bull, 0 = Fehl, Enter = Aufnahme beenden, Rücktaste = Korrigieren</small></div></div>';
}
function quick3Row(){const q=(l,h,t)=>'<button data-action="quick3:'+h+'" class="quiet" title="'+t+'"><b>'+l+'</b><small>'+t+'</small></button>';return '<div class="quick3"><small class="muted">Ganze Aufnahme in einem Tipp (nur wenn genau so geworfen):</small><div class="quick3-row">'+q('180','T20,T20,T20','3× T20')+q('140','T20,T20,S20','2× T20 · S20')+q('100','T20,S20,S20','T20 · 2× S20')+q('60','S20,S20,S20','3× S20')+q('26','S20,S5,S1','S20 · S5 · S1')+q('0','MISS,MISS,MISS','3× Fehl')+'</div></div>';}
function quickPanel(a){
 const options=quickTotal==null?[]:Q.quickSuggestions(a,quickTotal);
 return '<div class="quick-combos"><small>Aufnahmesumme wählen, danach tatsächliche Würfe bestätigen:</small><div class="row wrap">'+Q.QUICK_TOTALS.map(n=>btn('quick:'+n,n,quickTotal===n?'selected':'')).join('')+'</div>'+
 (quickTotal==null?'':options.length?'<div class="grid two spacer">'+options.map(h=>btn('combo:'+h.join(','),h.join(' · '))).join('')+'</div><small>Auswahl enthält nur Vorschläge. Weitere Wege oder kürzere Aufnahmen manuell eingeben.</small>':'<p class="muted">Kein passender Vorschlag. Tatsächliche Darts manuell eingeben.</p>')+'</div>';
}
let liveLocal=null,liveTimer=null,liveBusy=false,liveGeneration=0,liveMessage='';
function livePanel(a){
 if(!LC.localCameraAllowed(location)||!Live.eligible(a))return '';
 return card('Eigene Kamera · Live-Test','<p class="muted">Nur bestätigter einzelner Dart. Vor jedem Wurf hier freigeben, im Camera Lab koppeln und Feld bestätigen. Nicht gleichzeitig manuell eingeben.</p>'+ (liveMessage?'<p>'+esc(liveMessage)+'</p>':'')+(liveLocal?'<p>Warte auf '+esc(liveLocal.context.playerName)+' · Dart '+liveLocal.context.dartNo+'</p>'+btn('live-cancel','Kamera-Anfrage abbrechen') :btn('live-arm',liveBusy?'Verbindung …':'Nächsten Kameradart freigeben','primary',liveBusy?'disabled':'')));
}
let adOn=false,adAus=null,adMsg='',adInstall=false;
// Autodarts ist der Standard: Ist es an, bleibt die Zahleneingabe eingeklappt (Notfall).
function manualOr(html){return adOn?'<details class="manual-fallback"'+(adLive.reachable===false?' open':'')+'><summary>Manuell eingeben (nur wenn Autodarts nicht wirft)</summary>'+html+'</details>':html;}
function adPanel(a){
 if(!LC.localCameraAllowed(location)||!a)return '';
 return card('Autodarts · Würfe übernehmen','<p class="muted">Die Darts kommen direkt aus der installierten Autodarts-App (Board Manager, Port 3180) und werden gebucht. Fällt die Verbindung aus, gibst du von Hand weiter ein. Kommt derselbe Dart danach auch von Autodarts, zählt er nur einmal.</p>'+(adMsg?'<p>'+esc(adMsg)+'</p>':'')+adBoardHtml()+btn('error-bundle','Fehlerpaket speichern (für Fehlersuche)','quiet')+(adOn?btn('ad-off','Autodarts ausschalten'):btn('ad-on','Autodarts einschalten','primary')+(adInstall?'':' '+btn('ad-app-start','Autodarts aus der App starten','quiet')))+(adInstall?'<p>Autodarts ist auf diesem PC nicht installiert. <a href="https://autodarts.io" target="_blank" rel="noopener">Autodarts herunterladen (autodarts.io)</a></p>':'')+adLogHtml());
}
// Trefferkarte der letzten Autodarts-Würfe (nur Würfe mit Position)
function adBoardHtml(){
 const hits=adLog.filter(e=>e.pos).slice(0,3).reverse().map(e=>({token:e.hit,pos:e.pos}));
 if(!hits.length)return '<p class="muted">Trefferkarte: sobald Autodarts einen Wurf mit Position meldet.</p>';
 return '<div class="ad-board zoomable" title="Anklicken zum Vergrößern">'+gvBoardSvg(hits,[],{cls:'ad-svg'})+'<small class="muted">Letzte '+hits.length+' Würfe mit Position von Autodarts</small></div>';
}
function adStop(msg){adOn=false;adAus=true;if(msg!==undefined)adMsg=msg;}
async function adAppStart(){
 try{
  const r=await fetch('/api/autodarts-feed/start',{method:'POST',cache:'no-store'});
  const d=await r.json().catch(()=>({}));
  if(!r.ok){adMsg=d.error||'Autodarts konnte nicht gestartet werden.';render();return;}
  if(d.installed===false){adInstall=true;adMsg='Autodarts ist nicht installiert.';render();return;}
  adInstall=false;adMsg=d.already?'Autodarts läuft bereits.':'Autodarts startet … das dauert einen Moment.';render();
  setTimeout(()=>{if(!adOn)adStart();},5000);
 }catch(e){adMsg='Autodarts-Start nur im PC-Programm möglich.';render();}
}
// Einschalten heißt nur: Würfe dürfen zählen. Gelesen wird immer, damit auch freie Würfe im Archiv landen.
function adStart(){
 adAus=false;
 if(adLive.reachable){adOn=true;adMsg='Verbunden. Neue Würfe aus Autodarts werden übernommen.';}
 else adMsg='Autodarts antwortet noch nicht. Öffne Autodarts Desktop. BullseyeClub verbindet sich dann von selbst.';
 render();
}
async function adTraining(d,ev){
 const key=JSON.stringify(['autodarts',ev.id]),used=d.liveCameraConsumed??[];
 if(used.includes(key))throw Error('bereits verwendet');
 M.field(ev.hit);
 return {...d,active:{...d.active,session:M.recordDart(d.active.session,ev.hit)},liveCameraConsumed:[...used,key]};
}
// Würfe mit bekanntem Übungsziel: früherer Speicher plus Wurfarchiv
const POSKEY='bullseyeclub.dartPos';
const dartPos=()=>{let alt=[];try{alt=JSON.parse(localStorage.getItem(POSKEY)||'[]');}catch(e){}return [...(Array.isArray(alt)?alt:[]),...wurfeLoad().filter(r=>r.ziel&&r.pos&&r.spieler===db.profile.id).map(r=>({t:r.ziel,h:r.hit,x:r.pos.x,y:r.pos.y,at:r.t}))];};
function saveDartPos(rec){try{const l=JSON.parse(localStorage.getItem(POSKEY)||'[]');l.push(rec);localStorage.setItem(POSKEY,JSON.stringify(l.slice(-3000)));}catch(e){}} // nur eigene Kamera
const AD_OFF='bullseyeclub.adOffset',CAM_OFF='bullseyeclub.camOffset';
const offOf=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}};
const adOff=()=>offOf(AD_OFF);
const adPosMm=p=>p?TL.applyOffset({x:p.x,y:pref('adInvertY',false)?-p.y:p.y},adOff()):null;
let adUnkSeen=0;
// Meldet im Spiel, wenn Autodarts Daten liefert, die wir nicht lesen können (statt still nichts zu tun).
function adFormatHint(st){
 if(!st||!st.reachable)return false;
 if(st.unknown>adUnkSeen){adUnkSeen=st.unknown;adMsg='Autodarts hat einen Wurf gemeldet, den die App nicht lesen kann ('+st.unknown+'x). Bitte Darts vorerst von Hand eingeben und danach in den Einstellungen „Diagnose speichern“.';return true;}
 if(st.polls>=30&&!st.throwsPath&&!st.seq&&!adMsg.startsWith('Autodarts hat')){adMsg='Verbunden, aber die App findet in den Autodarts-Daten keine Wurfliste. Wirf einen Dart und speichere danach in den Einstellungen die Diagnose.';return true;}
 return false;
}
// Position des Darts mit dem Match speichern (für Trefferkarte in Statistik und Spielansicht)
function withPos(next,ev,pm,src){
 if(!pm||next?.active?.kind!=='match')return next;
 const n=S.replay(next.active).log.length;
 return {...next,active:{...next.active,positions:[...(next.active.positions??[]),{n,hit:ev.hit,x:Math.round(pm.x*10)/10,y:Math.round(pm.y*10)/10,src}]}};
}
// Statistik: Trefferkarte aller Darts aus gespeicherten und laufenden Spielen
function matchBoardCard(){
 const all=[...db.matches.map(r=>({record:r.record,positions:r.positions??[]})),...(db.active?.kind==='match'?[{record:E.toRecord(S.replay(db.active)),positions:db.active.positions??[]}]:[])];
 const counts={};let n=0;for(const r of all)for(const d of r.record.log){const l=d.hit?.label;if(!l)continue;counts[l]=(counts[l]??0)+1;n++;}
 const pos=all.flatMap(r=>r.positions.filter(p=>!p.unpassend).map(p=>({token:p.hit,pos:{x:p.x,y:p.y}})));
 if(!n)return card('Trefferkarte aller Spiele','<p class="muted">Noch keine Darts. Sobald du ein Spiel spielst, erscheinen hier alle Treffer.</p>');
 const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>'<span class="pill">'+esc(k)+' × '+v+'</span>').join(' ');
 return card('Trefferkarte aller Spiele','<div class="ad-board zoomable">'+(pos.length?gvBoardSvg(pos,[],{cls:'ad-svg'}):'')+'<small class="muted">'+(pos.length?pos.length+' Darts mit Position':'Positionen fehlen bei diesen Darts')+' · insgesamt '+n+' Darts</small></div><p>'+top+'</p>');
}
// Trefferkarte vergrößern, als Bild speichern oder kopieren
async function svgPng(svg,zeilen=[]){
 for(const el of [svg,...svg.querySelectorAll('*')]){const c=getComputedStyle(el);el.setAttribute('style','fill:'+c.fill+';stroke:'+c.stroke+';stroke-width:'+c.strokeWidth+';stroke-dasharray:'+c.strokeDasharray+';opacity:'+c.opacity+';font:'+c.font+';text-anchor:'+c.textAnchor);}
 svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('width','1200');svg.setAttribute('height','1200');
 const xml=new XMLSerializer().serializeToString(svg);
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);await img.decode();
 const kopf=zeilen.length?110:0,cv=document.createElement('canvas');cv.width=1200;cv.height=1200+kopf;const x=cv.getContext('2d');x.fillStyle='#101410';x.fillRect(0,0,1200,1200+kopf);zeilen.forEach((z,i)=>{x.fillStyle='#eef3e8';x.font=(i?'24px ':'bold 34px ')+'system-ui';x.fillText(z,30,46+i*40,1140);});x.drawImage(img,0,kopf,1200,1200);
 svg.setAttribute('width','100%');svg.removeAttribute('height');
 return new Promise(res=>cv.toBlob(res,'image/png'));
}
function zoomOpen(src){
 const ov=document.createElement('div');ov.className='zoom-ov';
 ov.innerHTML='<div class="zoom-box" role="dialog" aria-label="Trefferkarte vergrößert"><div class="zoom-tools"><button data-z="save">Als Bild speichern</button><button data-z="copy">Bild kopieren</button><button data-z="close">Schließen</button></div><div class="zoom-svg"></div></div>';
 const svg=src.cloneNode(true);svg.removeAttribute('class');svg.setAttribute('class','zoom-big');
 ov.querySelector('.zoom-svg').appendChild(svg);document.body.appendChild(ov);
 const onKey=e=>{if(e.key==='Escape')close();};const close=()=>{document.removeEventListener('keydown',onKey);ov.remove();};
 document.addEventListener('keydown',onKey);ov.querySelector('[data-z="close"]')?.focus();
 ov.addEventListener('click',async e=>{
  const z=e.target.dataset?.z;
  if(e.target===ov||z==='close'){close();return;}
  if(z==='save'){const b=await svgPng(svg);const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='trefferkarte.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
  if(z==='copy'){try{const b=await svgPng(svg);await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);e.target.textContent='Kopiert ✓';}catch(err){e.target.textContent='Kopieren nicht möglich, bitte speichern';}}
 });
}
document.addEventListener('click',e=>{const z=e.target.closest?.('.zoomable');if(z&&z.querySelector('svg'))zoomOpen(z.querySelector('svg'));});
// Eigene Kamera (Beta). Autodarts läuft über den Wurfeingang.
async function liveHit(ev){
 if(pendingConflict)return;
 const pm=TL.applyOffset(ev.pos,offOf(CAM_OFF)),am=db.active?.kind==='match'?S.replay(db.active):null,ent=adLogPush(ev,pm);
 if(am&&(E.bullOffDue(am)||startBullOpen(db.active,am))){
 bullMessung(am,pm);
 ent.note='Ausbullen';render();return;
 }
 if(pm&&db.active?.kind==='training'&&db.active.session?.config?.target)saveDartPos({t:db.active.session.config.target,h:ev.hit,x:pm.x,y:pm.y,at:ev.at});
 try{if(!(db.active?.kind==='training'||Live.eligible(db.active)))throw Error('Dieses Spiel nimmt gerade keine Kamera-Darts an');const next=db.active?.kind==='training'?await adTraining(db,ev):await Live.applyAutodarts(db,ev);commit(withPos(next,ev,pm,'cam'));adMsg='Kamera: '+ev.hit;ent.note='gebucht';}
 catch(e){adMsg='Kamera-Dart '+ev.hit+' nicht gebucht: '+e.message;ent.note='nicht gebucht: '+e.message;}
 render();
}
function bullMessung(am,pm){
 const humans=am.players.map((p,i)=>p.bot==null?i:-1).filter(i=>i>=0),who=humans.find(i=>!bullPad.pos[i]);
 if(!pm){adMsg='Ausbullen: keine Position erhalten. Bitte am Board antippen.';}
 else if(who!==undefined){bullPad.pos[who]={x:pm.x,y:pm.y};am.players.forEach((p,i)=>{if(p.bot!=null&&!bullPad.pos[i]&&humans.every(h=>bullPad.pos[h]))bullPad.pos[i]=bullSample(p.bot);});adMsg='Ausbullen gemessen: '+Math.round(Math.hypot(pm.x,pm.y))+' mm';}
}
// ---- Wurfeingang: eine Schleife für alle Seiten ----
// Lesen, werten und speichern hängen nicht an der sichtbaren Seite. Genau ein Fenster schreibt.
const adZeit=messung();
let adErster=true,adFehler=0,adHalt='',adZweitesFenster=false,klHtml='',klHits=[],klId='',stilleAb=Date.now();
const LESE_SEITEN=['active','live','kameratest','testlauf'],TEST_SEITEN=['kameratest','testlauf'];
const adDarf=()=>!ZUSCHAUER&&typeof fetch==='function'&&typeof location!=='undefined'&&LC.localCameraAllowed(location)&&!window.BullseyeAndroid;
const adKal=()=>{const o=adOff();return (o?[o.x,o.y].map(n=>Math.round(Number(n)||0)).join('/'):'0/0')+(pref('adInvertY',false)?'·y':'');};
function adOptionen(){
 const a=db.active;let start=false,ziel=null;
 if(a?.kind==='match'){start=startBullOpen(a,S.replay(a));const t=aim.trim().toUpperCase();if(t){try{M.field(t);ziel=t;}catch(e){}}}
 return {modus:TEST_SEITEN.includes(page)?'test':adAus?'aus':'spiel',ausbullen:start,ergaenzen:pref('adErgaenzen',false),ziel,position:adPosMm,kalibrierung:adKal()};
}
async function adSchleife(){
 try{await adLesen();}catch(e){dlogState('wurfeingang','eingang','fehler',{fehler:String(e?.message??e).slice(0,120)});}
 const t=setTimeout(adSchleife,adFehler>5?3000:LESE_SEITEN.includes(page)?150:1000);t?.unref?.();
}
async function adLesen(){
 if(bootError||pendingConflict)return;
 if(adAus===null)adAus=!pref('adDefault',true);
 const g=W.eingang(db);let feed=null;
 try{const r=await fetch('/api/autodarts-feed/journal?after='+g.nr+'&epoch='+encodeURIComponent(g.epoch),{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);feed=await r.json();adFehler=0;}
 catch(e){adFehler++;}
 const empfangen=Date.now();
 if(bootError||pendingConflict)return;
 adZustand(feed?.status??null);
 adVerarbeiten(feed,empfangen);
}
function adZustand(st){
 const alt=adLive;adLive={reachable:st?!!st.reachable:null,state:String(st?.state??''),installed:alt.installed,checkedAt:Date.now(),basis:st?.basis?.liste??null,erfolg:st?.letzterErfolg??null};
 if(st)dlogState('autodarts-status','ad',adLive.reachable,{zustand:adLive.state.slice(0,30),push:!!st.push});
 let neu=false;
 if(adLive.reachable&&!adAus&&!adOn){adOn=true;adMsg='Verbunden. Neue Würfe aus Autodarts werden übernommen.';neu=true;}
 if(adLive.reachable!==alt.reachable){stilleAb=Date.now();neu=true;if(adOn&&alt.reachable!==null)adMsg=adLive.reachable?'Wieder verbunden.':'Verbindung unterbrochen. BullseyeClub verbindet sich von selbst wieder. Bis dahin kannst du von Hand eingeben.';}
 if(st&&adFormatHint(st))neu=true;
 if(neu||adLive.state!==alt.state)topInfo();
 if(neu&&LESE_SEITEN.includes(page))render();
 const q=page==='play'&&document.querySelector('#vb-quelle');if(q)q.textContent=vbQuelle();
}
function adVerarbeiten(feed,empfangen=Date.now()){
 const vorher=db;let n=db;
 if(feed?.status){n=W.empfange(n,feed,{jetzt:Date.now(),erster:adErster});n=W.verbindung(n,feed.status);}
 const neue=n===vorher?[]:(feed.events??[]).filter(e=>e.nr>(W.eingang(vorher).epoch===feed.status.epoch?W.eingang(vorher).nr:0)&&W.eingang(vorher).epoch!=='');
 let v={db:n,meldungen:[],bull:[],halt:''};
 if(W.eingang(n).warte.length)v=W.verarbeite(n,adOptionen());
 const haltNeu=v.halt!==adHalt;adHalt=v.halt;
 if(v.db!==vorher){
  try{commit(v.db);}
  catch(e){adMsg='Würfe noch nicht gespeichert: '+e.message;if(page==='active')render();klaerungZeigen();return;} // Lesestand unverändert, nächster Takt versucht es erneut
 }
 if(feed?.status?.basis)adErster=false;
 praxisTakt(feed?.status,neue,v.meldungen);
 if(!neue.length&&!v.meldungen.length&&!haltNeu){klaerungZeigen();return;}
 const gespeichert=Date.now();
 if(v.meldungen.some(m=>m.art==='gebucht'))aim='';
 adAnzeigen(neue,v.meldungen);
 if(v.bull.length&&page==='active'&&db.active?.kind==='match'){const m=S.replay(db.active);for(const ev of v.bull)bullMessung(m,adPosMm(ev.pos));}
 if(vorher.active!==db.active)announce(vorher.active,db.active);
 for(const ev of neue)if(ev.typ==='wurf'){adZeit.start(ev.id,{abrufStart:ev.pollStart?Date.parse(ev.pollStart):null,erkannt:Date.parse(ev.at),empfangen,gespeichert});
  dlog('autodarts-wurf',{feld:ev.hit,nr:ev.nr,aufnahme:ev.aufnahme,dart:ev.dart,mitPosition:!!ev.pos,erkannt:ev.at,abfrageStart:ev.pollStart??null,pushVor:ev.pushVor??null,kanal:ev.pushVor?'push':'abfrage',nachgeholt:!!ev.nachgeholt});}
 for(const m of v.meldungen)dlog('wertung',{art:m.art,grund:m.grund,feld:m.hit});
 if(W.eingang(db).fall&&!W.eingang(vorher).fall)dlog('klaerung',{grund:W.eingang(db).fall.grund});
 if(LESE_SEITEN.includes(page)){render();const ids=neue.filter(e=>e.typ==='wurf').map(e=>e.id);if(ids.length&&typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(()=>ids.forEach(id=>adZeit.setze(id,'gezeichnet'))));}
 else{topInfo();botPlanen();}
 klaerungZeigen();
}
const AD_NOTIZ={frei:{pause:'Pause, nicht gewertet',handeingabe:'nicht gewertet (Handeingabe)',frei:'freier Wurf',test:'nur angezeigt','nach-spielende':'nach Spielende'},gebucht:'gebucht',gekoppelt:'schon von Hand erfasst','nach-zugende':'nach Ende der Aufnahme'};
function adAnzeigen(neue,meldungen){
 for(const ev of neue){
  if(ev.typ==='wurf'){
   const pm=adPosMm(ev.pos);adLogPush(ev,pm);
   if(page==='live')lvDarts.push({id:ev.id,hit:ev.hit,pos:pm,at:ev.at,aufnahme:ev.aufnahme});
   if(TEST_SEITEN.includes(page)){ctLog.unshift({id:ev.id,hit:ev.hit,pos:pm,at:ev.at,note:'nur angezeigt',n:++ctTotal});if(ctLog.length>40)ctLog.pop();}
  }else if(ev.typ==='korrektur')for(const l of [adLog,adTrail,lvDarts,ctLog])for(const e of l)if(e.id===ev.ref){e.hit=ev.hit;e.note='in Autodarts korrigiert';}
 }
 for(const m of meldungen){
  const e=adLog.find(x=>x.id===m.id),t=AD_NOTIZ[m.art],note=typeof t==='object'?t[m.grund]??'nicht gewertet':t;
  if(e&&note)e.note=note;
  if(m.art==='gebucht')adMsg='Autodarts: '+m.hit;
  if(m.art==='gekoppelt')adMsg='Autodarts bestätigt '+m.hit+'. Der Dart war schon von Hand erfasst und zählt einmal.';
  if(m.art==='korrigiert')adMsg='In Autodarts korrigiert: '+m.von+' → '+m.hit+'.';
  if(m.art==='ergaenzt')adMsg=m.anzahl+' nicht erkannte(r) Dart(s) als Fehlwurf ergänzt.';
  if(m.art==='nach-zugende')adMsg=m.hit+' kam nach Ende der Aufnahme und zählt nicht.';
 }
}
// Ein Fenster liest und schreibt. Schließt es, übernimmt das nächste offene.
function adSchleifeStart(){
 if(!adDarf())return;
 const los=()=>{adZweitesFenster=false;try{const n=W.einheitBeendet(db);if(n!==db&&!bootError)commit(n);}catch(e){}adSchleife();return new Promise(()=>{});};
 if(typeof navigator!=='undefined'&&navigator.locks?.request){adZweitesFenster=true;navigator.locks.request('bullseyeclub-wurfeingang',los).catch(()=>{adZweitesFenster=false;adSchleife();});}
 else los();
}
// ---- Klärung, Pause und Stille: fester Bereich über der Seite, unabhängig vom Seiteninhalt ----
function weiterspielen(){if(ZUSCHAUER||!W.eingang(db).pause)return;try{commit(W.pausiere(db,false));stilleAb=Date.now();}catch(e){notice(e.message);}}
const klDaten=()=>({hits:klHits});
const klFeld=(h,extra='')=>'<span class="kl-dart'+extra+'">'+esc(h==='MISS'?'Fehl':h)+'</span>';
function klaerungHtml(){
 if(ZUSCHAUER||bootError||!db.active)return '';
 const g=W.eingang(db);
 if(g.pause)return '<section class="klaerung ruhig" role="status"><b>Spiel pausiert.</b> <span>Würfe zählen gerade nicht.</span> '+btn('weiter','Weiterspielen','primary')+'</section>';
 if(adHalt==='aufnahme-modus')return '<section class="klaerung" role="status"><b>'+g.warte.filter(e=>e.typ==='wurf').length+' Würfe warten.</b> <span>Der Aufnahme-Modus nimmt keine Darts von Autodarts an.</span> '+btn('input-mode','Einzeldart-Modus einschalten','primary')+'</section>';
 if(g.fall&&g.fall.id!==klId){klId=g.fall.id;klHits=[];}
 const v=g.fall?W.fallAnsicht(db,klDaten(),adOptionen()):null;
 if(!v)return stilleHtml();
 if(page!=='active')return '<section class="klaerung" role="status"><b>Aufnahme prüfen.</b> <span>Die Wertung wartet auf deine Entscheidung.</span> '+nav('active','Jetzt klären','primary')+'</section>';
 const alleNeu=!!v.neuAmBoard?.length&&v.neuAmBoard.every(Boolean);
 const kopf='<h2 id="kl-titel">'+(v.uebung?'Übung prüfen':'Aufnahme prüfen')+(v.spieler?' · '+esc(v.spieler):'')+'</h2>'+(v.aufnahme?'<p class="kl-wo">'+(v.leg?'Leg '+v.leg+' · ':'')+'Aufnahme '+v.aufnahme+(v.dran&&v.dran!==v.spieler?' · am Wurf ist jetzt '+esc(v.dran):'')+'</p>':'')+'<p>'+esc(v.text)+(v.detail?' '+esc(v.detail):'')+'</p><div class="kl-stand"><div><small>Im Spiel gewertet</small><div>'+(v.imSpiel.length?v.imSpiel.map(d=>klFeld(d.hit)+(d.hand?'<small> von Hand</small>':'')).join(' '):'keine Darts')+'</div></div>'+(v.board?'<div><small>Laut Autodarts'+(alleNeu?', neu gemeldet':'')+'</small><div>'+(v.board.length?v.board.map((h,i)=>klFeld(h,v.neuAmBoard?.[i]?' neu':'')+(v.neuAmBoard?.[i]&&!alleNeu?'<small> neu gemeldet</small>':'')).join(' '):'keine Darts mehr am Board')+'</div></div>':'')+(v.rest!=null?'<div><small>Rest'+(v.spieler?' von '+esc(v.spieler):' im Spiel')+'</small><div><b>'+v.rest+'</b></div></div>':'')+'</div>';
 const warten=v.wartend?'<p class="muted">'+(v.wartend===1?'1 weiterer Wurf wartet':v.wartend+' weitere Würfe warten')+' und '+(v.wartend===1?'wird':'werden')+' danach in der richtigen Reihenfolge verarbeitet.</p>':'',seitdem=v.seitdem?.length?'<p class="kl-seitdem"><b>Seitdem hat Autodarts gemeldet:</b> '+v.seitdem.map(h=>klFeld(h,' neu')).join(' ')+'</p>':'';
 if(v.hand)return '<section class="klaerung" aria-labelledby="kl-titel">'+kopf+'<p><b>Du klärst von Hand.</b> Trag die Aufnahme über die Eingabe ein oder nimm Darts zurück. Drücke danach „Fertig“.</p><div class="row">'+btn('kl:fertig','Fertig, weiter werten','primary')+'</div>'+warten+'</section>';
 const felder=v.fehlende?'<div class="row">'+Array.from({length:v.fehlende},(_,i)=>'<label>'+(v.fehlende===1?'Fehlender Dart':'Fehlender Dart '+(i+1))+'<select id="kl-feld-'+i+'" data-kl="'+i+'">'+FIX_FIELDS.map(f=>'<option value="'+f+'"'+(f===(klHits[i]??'MISS')?' selected':'')+'>'+(f==='MISS'?'Fehlwurf':f)+'</option>').join('')+'</select></label>').join('')+'</div>':'';
 return '<section class="klaerung" aria-labelledby="kl-titel">'+kopf+seitdem+'<div class="kl-optionen">'+v.optionen.map(o=>'<div>'+btn('kl:'+o.id,o.label,o===v.optionen.find(x=>!x.fehler&&!x.warnung)?'primary':'',o.fehler?'disabled':'')+(o.id==='uebernehmen'?felder:'')+(o.was&&!o.fehler?'<p>'+esc(o.was)+'</p>':'')+(o.warnung?'<p class="error" role="alert"><b>Achtung:</b> '+esc(o.warnung)+'</p>':'')+'<small>'+esc(o.fehler?'Nicht möglich: '+o.fehler:o.text)+'</small></div>').join('')+'<div>'+btn('kl:hand','Manuell klären','quiet')+'<small>Du trägst selbst ein. Die Wertung wartet so lange.</small></div></div>'+warten+'</section>';
}
const stilleMs=()=>{try{const v=localStorage.getItem('bullseyeclub.adStilleSek');return v===null?STILLE_SCHWELLE_MS:Number(v)*1000;}catch(e){return STILLE_SCHWELLE_MS;}};
function stilleHtml(){
 const ms=stilleMs();if(!ms||page!=='active'||!adOn||!adLive.reachable||/takeout|stopped/i.test(adLive.state))return '';
 const seit=Math.max(letzteAktionMs,stilleAb);
 if(Date.now()-seit<ms)return '';
 let l;try{l=W.lage(db.active);}catch(e){return '';}
 if(!stilleHinweis({aktiv:!l.fertig&&!l.bot&&!l.ausbullen,letzterWurfMs:seit,schwelleMs:ms}))return '';
 return '<section class="klaerung ruhig" role="status"><b>Seit '+Math.round(ms/1000)+' Sekunden kam kein Wurf an.</b> <span>Hast du geworfen?</span> <span class="row">'+btn('ad-pruefen','Verbindung prüfen')+btn('mode-manual','Handeingabe')+btn('pause','Pause')+btn('stille-ok','Ausblenden','quiet')+'</span></section>';
}
function klaerungZeigen(){
 const el=$('#klaerung');if(!el)return;
 let h='';try{h=klaerungHtml();}catch(e){h='<section class="klaerung" role="alert"><b>Klärung kann nicht angezeigt werden:</b> '+esc(e.message)+' '+btn('kl:hand','Manuell klären')+'</section>';}
 if(h===klHtml)return;const fokus=document.activeElement?.id;klHtml=h;el.innerHTML=h;if(fokus?.startsWith?.('kl-'))document.getElementById?.(fokus)?.focus?.();
}
async function adPruefen(){
 try{
  const r=await fetch('/api/autodarts-feed/status',{cache:'no-store'}),j=await r.json();
  if(!j.reachable)return notice('Autodarts Desktop antwortet nicht. Prüfe, ob das Programm geöffnet ist.');
  const b=(j.basis?.liste??[]).map(d=>d.hit);
  notice('Autodarts antwortet. Zustand: '+(j.state||'unbekannt')+'. Darts am Board laut Autodarts: '+(b.length?b.join(', '):'keine')+'.');stilleAb=Date.now();klaerungZeigen();
 }catch(e){notice('Prüfung nicht möglich: '+e.message);}
}
function klaeren(option){
 const v=W.fallAnsicht(db,klDaten(),adOptionen());if(!v)return klaerungZeigen();
 const r=W.entscheide(db,{id:v.id,marke:v.marke,option,daten:klDaten()},adOptionen());
 if(!r.ok){notice(r.fehler??'Der Spielstand hat sich inzwischen geändert. Bitte noch einmal prüfen.');klaerungZeigen();return;}
 dlog('klaerung-entschieden',{grund:v.grund,wahl:option});
 const vorher=db.active;commit(r.db);announce(vorher,db.active);if(option==='hand')adMsg='Bitte die Aufnahme von Hand eintragen.';
 adVerarbeiten(null);render();
}
// Der Computer wirft auch weiter, wenn gerade eine andere Seite offen ist und Autodarts das Spiel führt.
function botDran(){
 const a=db.active;if(!a||ZUSCHAUER||bootError||pendingConflict||kor||W.eingang(db).pause||(page!=='active'&&!adOn))return false;
 if(a.kind==='match'){const m=S.replay(a);return !m.finished&&E.currentPlayer(m).bot!=null&&!E.bullOffDue(m)&&!startBullOpen(a,m);}
 if(a.kind==='mode'){const m=V.replayMode(a);return !m.finished&&m.players[m.turn].bot!=null;}
 return false;
}
function botPlanen(){
 clearTimeout(botTimer);if(!botDran())return;
 botTimer=setTimeout(()=>{if(page==='active')return run(()=>doAction('bot'));const a=db.active;if(!botDran())return;try{updateActive(a.kind==='mode'?V.modeAction(a,{type:'bot'}):S.matchAction(a,{type:'bot'}));}catch(e){dlog('bot-fehler',{fehler:String(e.message).slice(0,120)});return;}topInfo();botPlanen();},850);
}
function cancelLive(){
 liveGeneration++;clearTimeout(liveTimer);const old=liveLocal;liveLocal=null;liveBusy=false;
 if(old)Live.request('cancel',{ticketId:old.id}).catch(()=>{});
}
async function armLive(){
 if(liveBusy||liveLocal)return;
 if(db.cameraSourcePreference!=='own'){notice('Bitte unter Kamera-Verbindung Eigene Kamera als Eingabepräferenz wählen.');return;}
 const snapshot=db,g=++liveGeneration;liveBusy=true;liveMessage='';render();
 try{
  const c=await Live.context(snapshot);
  const t=await Live.request('arm',c);
  if(g!==liveGeneration||snapshot!==db||page!=='active'||pendingConflict){await Live.request('cancel',{ticketId:t.id});return;}
  liveLocal=t;liveMessage='Im Camera Lab „Nächsten Live-Dart koppeln“ drücken.';liveTimer=setTimeout(pollLive,400);
 }catch(e){if(g===liveGeneration)liveMessage=e.message;}
 finally{if(g===liveGeneration){liveBusy=false;render();}}
}
async function pollLive(){
 const t=liveLocal,snapshot=db,g=liveGeneration;if(!t)return;
 try{
  const r=await Live.request('status');
  if(g!==liveGeneration||snapshot!==db||page!=='active'||pendingConflict)return;
  if(!r||r.id!==t.id){cancelLive();liveMessage='Anfrage abgelaufen oder Verbindung neu gestartet. Keine Buchung.';render();return;}
  if(r.state==='ready'){
   const next=await Live.applyConfirmed(snapshot,r);
   if(g!==liveGeneration||snapshot!==db||page!=='active'||pendingConflict)return;
   // Stop polling before committing. Consumed ID and score are persisted together.
   cancelLive();commit(next);liveMessage='Kameradart übernommen: '+r.event.hit;render();return;
  }
  liveTimer=setTimeout(pollLive,500);
 }catch(e){if(g===liveGeneration){cancelLive();liveMessage='Keine automatische Wiederholung: '+e.message;render();}}
}
const startBullOpen=(a,m)=>startBull!==''&&startBull===a.id&&m.log.length===0&&m.visitNo===1&&a.actions.length===0;
function bullCategory(bot){ // 0 Bullseye, 1 Single Bull, 2 daneben; Computer je nach Stufe
 const l=(bot??5)/10,r=Math.random();
 return r<0.03+0.12*l?0:r<0.15+0.37*l?1:2;
}
function bullResult(m,humanIdx,humanCat){
 const cats=m.players.map((p,i)=>p.bot==null?(i===humanIdx?humanCat:2):bullCategory(p.bot));
 const best=Math.min(...cats),tied=cats.map((c,i)=>c===best?i:-1).filter(i=>i>=0);
 return {cats,winner:tied[Math.floor(Math.random()*tied.length)],tie:tied.length>1};
}
const BULL_NAMES=['Bullseye','Single Bull','daneben'];
let bullPad={key:'',pos:{},result:null};
const BULL_R=60,BULL_SB=15.9,BULL_DB=6.35;
function bullBoardSvg(m){
 const S=160/BULL_R;let s='<svg id="bullpad" viewBox="0 0 320 320" role="img" aria-label="Bull-Fläche: tippe, wo der Dart steckt">';
 [45,30].forEach(r=>{s+='<circle cx="160" cy="160" r="'+r*S+'" fill="none" stroke="var(--line)" stroke-dasharray="3 5"/><text x="'+(160+r*S*0.71+2)+'" y="'+(160-r*S*0.71)+'" class="ch-axis">'+r+' mm</text>';});
 s+='<circle cx="160" cy="160" r="'+BULL_SB*S+'" fill="var(--accent-soft)" stroke="var(--accent)"/><circle cx="160" cy="160" r="'+BULL_DB*S+'" fill="var(--accent)" opacity=".7"/><path d="M160 150v20M150 160h20" stroke="var(--bg)" stroke-width="1"/>';
 m.players.forEach((p,i)=>{const q=bullPad.pos[i];if(q)s+='<circle cx="'+(160+q.x*S).toFixed(1)+'" cy="'+(160+q.y*S).toFixed(1)+'" r="6" fill="'+(i?'var(--series-2)':'var(--text)')+'" stroke="var(--bg)" stroke-width="2"/><text x="'+(160+q.x*S+9).toFixed(1)+'" y="'+(160+q.y*S-8).toFixed(1)+'" class="ch-axis">'+esc(p.name.slice(0,10))+'</text>';});
 return s+'</svg>';
}
function bullSample(level){const sigma=Math.max(12,62-4.8*level),d=sigma*Math.sqrt(-2*Math.log(1-Math.random())),ang=Math.random()*Math.PI*2;return {x:d*Math.cos(ang),y:d*Math.sin(ang)};}
const bullMm=q=>Math.hypot(q.x,q.y);
function bullEval(m){
 if(Object.keys(bullPad.pos).length<m.players.length)return null;
 const d=m.players.map((_,i)=>bullMm(bullPad.pos[i])),best=Math.min(...d),tied=d.map((x,i)=>Math.abs(x-best)<0.5?i:-1).filter(i=>i>=0);
 return {d,winner:tied.length===1?tied[0]:-1};
}
function bullPadHtml(m){
 const humans=m.players.map((p,i)=>p.bot==null?i:-1).filter(i=>i>=0),next=humans.find(i=>!bullPad.pos[i]),res=bullEval(m);
 let h='<p>Tippe auf die Fläche, wo dein Dart am Board steckt (Mitte = Bull-Mitte). Die App misst den Abstand zur Mitte in Millimetern.</p>'+bullBoardSvg(m);
 if(res){h+='<div class="bull-info">'+m.players.map((p,i)=>'<span><b>'+esc(p.name)+'</b>: '+res.d[i].toFixed(1).replace('.',',')+' mm'+(p.bot!=null?' (Computer)':'')+'</span>').join('')+'</div>'+(res.winner<0?'<p class="muted">Gleichstand (unter 0,5 mm). Bitte neu messen.</p><div class="row">'+btn('bull-reset','Neu messen','primary')+'</div>':'<p><b>'+esc(m.players[res.winner].name)+'</b> ist näher dran.</p><div class="row">'+btn('bull-confirm','Ergebnis übernehmen','primary')+btn('bull-reset','Neu messen')+'</div>');}
 else if(next!==undefined)h+='<p class="muted">Jetzt dran: <b>'+esc(m.players[next].name)+'</b></p>';
 return h;
}
function bullCard(a,m,why){
 const key=a.id+':'+m.legNo+':'+why+':'+a.actions.length;if(bullPad.key!==key)bullPad={key,pos:{},result:null};
 const humans=m.players.map((p,i)=>p.bot==null?i:-1).filter(i=>i>=0);
 let h='<p>'+(why==='start'?'Jeder wirft einen Dart auf das Bull. Wer näher dran ist, beginnt.':'Nach '+m.config.bullOffAfter+' Darts je Spieler entscheidet das Ausbullen das Leg: jeder wirft einen Dart auf das Bull, wer näher dran ist, gewinnt das Leg.')+'</p>';
 if(m.players.length===2&&humans.length===2)h+='<p class="muted">Oder ohne Messen:</p><div class="row">'+m.players.map((p,i)=>btn('bull-win:'+i,esc(p.name)+' war näher dran')).join('')+'</div>';
 else if(humans.length===1)h+='<p>Dein Wurf:</p><div class="row">'+[0,1,2].map(c=>btn('bull-me:'+humans[0]+':'+c,BULL_NAMES[c])).join('')+'</div><small class="muted">Ohne Messen: der Computer wirft passend zu seiner Stufe mit, bei Gleichstand entscheidet das Los.</small>';
 else h+='<div class="row">'+btn('bull-sim','Computer werfen lassen','primary')+m.players.map((p,i)=>btn('bull-win:'+i,esc(p.name)+' war näher dran')).join('')+'</div>';
 return card(why==='start'?'Ausbullen – wer beginnt?':'Ausbullen – Leg entscheiden',(humans.length?'<div class="wide">'+bullPadHtml(m)+'</div><hr>':'')+h);
}
function bullApply(a,m,winner,why){
 if(why==='start'){const o={...a.options,starter:{...a.options.starter,first:winner}};const next=S.newMatch(o,a.playerIds,a.fixture);startBull='';updateActive({...next,id:a.id});notice(m.players[winner].name+' beginnt.');return;}
 updateActive(S.matchAction(a,{type:'bulloff',winner}));notice('Ausbullen: '+m.players[winner].name+' gewinnt das Leg.');
}
// ---- Laufendes Spiel: Spielstand aus spiel-ansicht.mjs, daneben Eingabe oder Auswertung ----
const BA=berichtAnsicht({esc,btn,card,CH});
const TK=trefferkarteAnsicht({esc,btn,card,CH,choices}),EA=einheitAnsicht({esc,card,CH,TK,TK_START}),LS=leistungAnsicht({esc,btn,nav,card,CH,BA,choices});
let berichtLeg=null,berichtSchritt=null,berichtWer=null;
const berichtNeu=()=>{berichtLeg=null;berichtSchritt=null;berichtWer=null;};
// Würfe einer Person in einem Spiel: Trefferkarte, Heatmap und getroffene Zahlen. Der Computer hat keine echten Würfe und fehlt deshalb.
let paCache=null;
const spielArtText=c=>c.mode+(c.start==='double'?' mit Double In':'')+({double:' mit Double Out',master:' mit Master Out'}[c.end]??'');
function werWirft(namen,ids,bots){const l=ids.map((_,i)=>i).filter(i=>bots[i]==null),i=l.includes(berichtWer)?berichtWer:l.find(i=>ids[i]===db.profile.id)??l[0];return {i,wahl:l.length<2?'':'<div class="row tk-ansichten" role="group" aria-label="Spieler">'+l.map(j=>btn('bericht-wer:'+j,esc(namen[j]),'quiet'+(j===i?' on':''),'aria-pressed="'+(j===i)+'"')).join('')+'</div>'};}
function spielWuerfe(p,{live=false}={}){
 const r=p.record,{i,wahl}=werWirft(r.players.map(x=>x.name),p.playerIds,r.players.map(x=>x.bot));if(i==null)return '';
 const key=[p.quelle??r,i,live,db.matches,archiv?.rows(),W.eingang(db).archiv];
 if(!paCache?.key.every((x,n)=>x===key[n])){const wuerfe=M.wurfliste({partien:[p],wuerfe:einheitZeilen(p.id).filter(x=>!x.zurueck)},{playerId:p.playerIds[i],asOf:S.now()}).wuerfe;paCache={key,wuerfe,d:M.partieAuswertung(p,i,wuerfe,live?[]:db.matches)};}
 const {d,wuerfe}=paCache;if(!d.n)return '';
 return wahl+EA.bilder(d,wuerfe)+EA.felder(d)+(live?'':EA.spielVergleich(d,spielArtText(r.config)));
}
// Cricket, Shootout und die übrigen Spiele: gleiche Bilder, aber kein Average zum Vergleichen
const modusWuerfe=(a,m)=>felderBild(a,m.players.map(x=>x.name),m.players.map(x=>x.bot),i=>V.modeFelder(m,i));
const teamWuerfe=a=>felderBild(a,a.teams.flatMap(t=>t.players),a.playerIds.map(()=>null),i=>T.teamFelder(a)[i]);
function felderBild(a,namen,bots,felder){
 const {i,wahl}=werWirft(namen,a.playerIds,bots);if(i==null)return '';
 const hits=felder(i);if(!hits.length)return wahl;
 const wuerfe=M.loseWuerfe({wuerfe:einheitZeilen(a.id)},{playerId:a.playerIds[i],asOf:S.now()}),d={n:hits.length,ziel:null,felder:M.felderZaehlen(hits),karte:M.kartenKennzahlen(wuerfe)};
 return wahl+EA.bilder(d,wuerfe)+EA.felder(d);
}
// Gespeicherte Partie zum Matchbericht: freies Spiel oder Partie aus Liga und Pokal
const gespeichert=id=>db.matches.find(x=>x.id===id)?.record??db.competitions.flatMap(c=>c.fixtures??[]).find(f=>f.id===id&&f.result)?.result.record;
const ansichtVon=a=>ZUSCHAUER?'tv':profilWert('ansicht',{})[ansichtSchluessel(a)]??(pref('tvView',false)&&a.kind==='match'?'tv':'standard');
// Außenwurf mit bekanntem Sektor heißt im Spiel M20 statt MISS. akt: Aktion oder Wurf der laufenden Einheit.
function aussenFeld(a){
 let m=null;return akt=>{
  m??=new Map(einheitZeilen(a.kind==='training'?a.session.id:a.id).filter(r=>r.hit==='MISS'&&!r.zurueck).map(r=>[a.kind==='training'?r.nr:r.id,r]));
  let k=akt+1;if(a.kind!=='training'){try{k=JSON.parse(a.actions?.[akt]?.cameraEvent??'null')?.[1];}catch{k=null;}}
  const r=m.get(k),f=r?M.feldMitSektor(r):null;return f==='MISS'?null:f;};
}
function spielTeile(a,{titel=null}={}){const o={...spielModell(a,{titel,name:db.profile.name}),aussen:aussenFeld(a)},ansicht=ansichtVon(a);return {a,o,ansicht,stand:geistLeiste(a)+spielHtml(o,{esc,ansicht,umschalter:!ZUSCHAUER,schreibgeschuetzt:ZUSCHAUER})};}
// Gegen ein früheres eigenes Leg: Vergleich nach gleich vielen Aufnahmen. Kein zweiter Spieler, zählt als normales Spiel allein.
function geistLeiste(a){
 const g=a.geist;if(a.kind!=='match'||!g||!Array.isArray(g.reste))return '';
 const m=S.replay(a),legs=M.zerlege(E.toRecord(m)),l=legs.at(-1),hier=l&&(m.finished||l.leg===m.legNo&&l.set===m.setNo),s=SA.geistStand(g,{aufnahmen:hier?l.aufnahmen:[],fertig:m.finished,offen:m.finished?0:m.visitDarts}),tag=g.datum.slice(8,10)+'.'+g.datum.slice(5,7)+'.'+g.datum.slice(0,4);
 const text=s.fertig?[s.abstand>0?Math.abs(s.abstand)+(s.abstand===1?' Dart':' Darts')+' schneller als damals':s.abstand<0?Math.abs(s.abstand)+(s.abstand===-1?' Dart':' Darts')+' langsamer als damals':'Genauso schnell wie damals','Heute '+s.darts+' Darts, damals '+s.damals]:s.vorbei?['Damals schon fertig, nach '+g.darts+' Darts','Spiel dein Leg trotzdem zu Ende']:!s.aufnahmen?['Dein Leg vom '+tag+' brauchte '+g.darts+' Darts','Erste Aufnahme damals: '+s.naechste]:[s.vorsprung?Math.abs(s.vorsprung)+(Math.abs(s.vorsprung)===1?' Punkt ':' Punkte ')+(s.vorsprung>0?'vorn':'zurück'):'Gleichauf','Damals Rest '+s.rest+' nach '+s.aufnahmen+(s.aufnahmen===1?' Aufnahme':' Aufnahmen')+', danach '+s.naechste+' Punkte'];
 return '<section class="geist '+((s.fertig?s.abstand:s.vorbei?-1:s.vorsprung)<0?'zurueck':'vorn')+'" aria-label="Früheres Leg"><small>Gegen dein Leg vom '+esc(tag)+'</small><b>'+esc(text[0])+'</b><span>'+esc(text[1])+'</span></section>';
}
const eingabeArt=()=>adOn?'ad':pref('camDetect',true)&&labBase()?'cam':'manual';
const eingabeWahl=()=>{const m=eingabeArt();return '<div class="mode-switch" role="group" aria-label="Eingabeart"><small class="muted">Eingabe</small><div class="mode-seg">'+[['ad','Autodarts','mode-ad'],['cam','Eigene Kamera','mode-cam'],['manual','Manuelle Eingabe','mode-manual']].map(([k,t,a])=>'<button data-action="'+a+'" class="'+(k===m?'on':'')+'" aria-pressed="'+(k===m)+'">'+t+'</button>').join('')+'</div></div>';};
/** neben: Eingabe und Details (Standard). fokus: nur das Nötigste. analyse: Auswertung. unten: unter dem Spielstand. */
function seite(t,{unten='',oben=false,neben='',fokus='',analyse='',extra=''}){
 const v=t.ansicht,fertig=t.o.fertig;if(ZUSCHAUER)return '<div class="spiel v-tv">'+t.stand+'</div>';
 const bot=t.o.wurf?.bot,notfall=!fertig?'<details class="card notfall"><summary>Korrigieren oder von Hand eingeben</summary>'+(bot?btn('bot','Computer jetzt werfen'):keypad())+'<div class="row spacer">'+btn('undo','Letzten Wurf zurück')+'</div>'+(v==='standard'?'':fixPanel(t.a))+'</details>':'';
 const seitlich=fertig?neben:v==='standard'?neben:v==='analyse'?analyse+notfall:fokus;
 return '<div class="spiel v-'+v+(fertig?' fertig':'')+(eingabeArt()==='cam'?' cam-on':'')+(adOn?' ad-on':'')+'"><div class="sp-links">'+(oben?unten+t.stand:t.stand+unten)+adBadge()+(v==='fokus'||v==='tv'?notfall:'')+extra+'</div>'+(seitlich?'<div class="sp-rechts">'+seitlich+'</div>':'')+'</div>'+
  '<div class="row sp-fuss">'+(fertig?'':btn('pause','Pausieren'))+(typeof window.open==='function'&&!window.BullseyeAndroid?btn('zuschauer','Zuschauerfenster öffnen','quiet'):'')+btn('discard','Verwerfen (halten)','danger hold','data-hold="1"')+'</div>';
}
const wurfBoard=()=>{const l=adLog.filter(e=>e.pos).slice(0,3).reverse().map(e=>({token:e.hit,pos:e.pos}));return l.length?card('',adBoardHtml()):'';};
// Ein Tipp legt das Doppel fest, das jetzt beenden würde. Ohne diesen Tipp bleibt das Ziel unbekannt.
function zielKnopf(rest,regel){const f=rest===50?'DB':rest>=2&&rest<=40&&rest%2===0?'D'+rest/2:null;return f&&(regel==='double'||regel==='master')?' '+btn('ziel:'+f,'Ich ziele auf '+(f==='DB'?'Bull 50':f),aim===f?'selected':'','aria-pressed="'+(aim===f)+'"')+' ':'';}
function matchView(a){
 const m=S.replay(a),t=spielTeile(a),p=E.currentPlayer(m),bot=!m.finished&&p.bot!=null;
 if(m.finished)return seite(t,{unten:matchEnde(a,m),oben:true,neben:''})+(ZUSCHAUER?'':'<div class="bericht">'+spielWuerfe({id:a.id,date:S.now(),playerIds:a.playerIds,record:E.toRecord(m),positions:a.positions??[],quelle:a})+BA.bericht(M.matchBericht(E.toRecord(m)),{leg:berichtLeg,schritt:berichtSchritt})+(a.playerIds.includes(db.profile.id)?'<details class="card"><summary>Persönliche Matchanalyse und Trainingsvorschlag</summary>'+reviewPanel([...S.getAdaptedMatches(db),M.adaptEngineMatch(E.toRecord(m),{matchId:a.id,date:S.now(),playerIds:a.playerIds})],a.id,false)+'</details>':'')+'</div>');
 const bullWhy=E.bullOffDue(m)?'leg':startBullOpen(a,m)?'start':'';
 if(bullWhy)return seite({...t,ansicht:'standard'},{neben:bullCard(a,m,bullWhy)+'<div class="row">'+btn('undo','Korrigieren')+'</div>'});
 const draftMode=a.inputMode==='visit',draft=a.pendingVisit??[],preview=draftMode&&!bot?I.previewDraft(a):null,draftScore=draft.reduce((n,x)=>n+M.field(x.hit).points,0);
 const draftStatus=preview&&draft.length?'<div class="draft-status">Entwurf: '+draftScore+' Punkte ('+esc(draft.map(x=>x.hit).join(' · '))+') · '+(preview.state.log.at(-1)?.bust?'BUST':preview.state.log.at(-1)?.checkout?'CHECKOUT':'Rest '+preview.state.players[E.currentIndex(m)].remaining)+'</div>':'';
 const gvRaw=gameViewPanel(a,m),cam=eingabeArt()==='cam'?gvRaw:'',weg=t.o.wurf.weg;
 const eingabe=bot?card('Computer','<p class="muted">Computer wirft automatisch …</p>'+btn('bot','Computer jetzt werfen')):card('Eingabe',eingabeWahl()+draftStatus+manualOr('<div class="row between">'+btn('input-mode',draftMode?'Einzeldart-Modus':'Aufnahme-Modus','quiet',draft.length?'disabled':'')+(draftMode?'<small>Würfe zuerst prüfen, dann bestätigen.</small>':'')+'</div>'+(!draftMode&&m.visitDarts===0?quick3Row():'')+keypad(preview?.terminal)+(draftMode?btn('confirm-draft','Aufnahme bestätigen','full primary',draft.length?'':'disabled')+(m.visitDarts===0&&!draft.length?'<div class="quick-combos"><small>Exakte Kombinationen übernehmen, nur wenn so geworfen:</small><div class="row">'+btn('combo:S20,S20,S20','60 · 3× S20')+btn('combo:T20,T20,T20','180 · 3× T20')+btn('combo:MISS,MISS,MISS','0 · 3× Fehl')+'</div></div>'+quickPanel(a):''):btn('end','Aufnahme beenden','full',m.visitDarts?'':'disabled')))+
  '<details class="aim-detail" '+(aim||zielKnopf(p.remaining,a.options.end)?'open':'')+'><summary>Ziel erfassen (optional)</summary><label>Zielfeld<input id="aim" value="'+esc(aim)+'" placeholder="D20, T19 oder DB" maxlength="4" autocapitalize="characters"></label>'+zielKnopf(p.remaining,a.options.end)+'<small class="muted">Gilt für den nächsten Dart. Nur so zählt er im Match als bestätigter Zielversuch.</small></details>');
 const wege=weg&&(weg.alternativen.length||weg.fehl.length)?'<details class="card"><summary>Andere Wege</summary>'+weg.alternativen.map(r=>'<p class="route klein">'+esc(r)+'</p>').join('')+weg.fehl.map(x=>'<div class="row between"><span>'+esc(x.hit)+' · '+esc(x.kind)+'</span><b>'+esc(x.text)+'</b></div>').join('')+'</details>':'';
 const zahlen='<details class="card"><summary>Kennzahlen und letzte Aufnahmen</summary>'+BA.kennTabelle(M.matchBericht(E.toRecord(m)).spieler)+recentVisitsList(m,E.currentIndex(m))+'</details>';
 const werkzeug=(!bot&&adOn?'<details class="card"><summary>Autodarts</summary>'+adPanel(a)+'</details>':'')+(bot||adOn?'':'<div class="mode-cam">'+livePanel(a)+'</div><div class="mode-ad">'+adPanel(a)+'</div>');
 const analyse=()=>{const b=M.matchBericht(E.toRecord(m));return card('Restverlauf',b.legs.length?CH.lineChart({max:b.start,labels:[],series:b.legs.at(-1).kurven.map((k,j)=>({name:b.spieler[j].name,color:['var(--accent)','var(--series-2)','var(--series-3)','var(--muted)'][j],points:k.map((y,x)=>({x,y}))}))}):'<p class="muted">Noch keine Aufnahme.</p>')+card('Vergleich',BA.kennTabelle(b.spieler))+card('Letzte Aufnahmen',recentVisitsList(m,E.currentIndex(m))||'<p class="muted">Noch keine.</p>')+wege;};
 return seite(t,{unten:cam+(t.ansicht==='analyse'&&!ZUSCHAUER?spielWuerfe({id:a.id,date:S.now(),playerIds:a.playerIds,record:E.toRecord(m),positions:a.positions??[],quelle:a},{live:true}):''),neben:eingabe+wurfBoard()+wege+zahlen+fixPanel(a)+werkzeug,analyse:t.ansicht==='analyse'?analyse():''});
}
/** Übungsvorschlag nach einem Match: aus der bestehenden Matchanalyse, sonst Standardtest. */
function matchUebung(a,m){try{const d=M.matchReview([...S.getAdaptedMatches(db),M.adaptEngineMatch(E.toRecord(m),{matchId:a.id,date:S.now(),playerIds:a.playerIds})],{matchId:a.id,playerId:db.profile.id})?.drill;return d?{mode:d.mode,options:d.options,grund:d.evidence?d.evidence.successes+' von '+d.evidence.opportunities+' Gelegenheiten im letzten Match genutzt.':'Standortbestimmung nach dem Match.'}:null;}catch(e){return null;}}
/** Nach dem Spiel: nächste Runde der Warteliste oder Revanche. Gilt für X01 und die anderen Spiele. */
function endeKnoepfe(a,m,fertig){
 const r=a.fixture?null:warteRunde(a,m),name=id=>[db.profile,...db.friends].find(p=>p.id===id)?.name??m.players[a.playerIds.indexOf(id)]?.name??'–';
 return (r?'<p class="ende-warte"><b>Als Nächstes: '+esc(r.spieler.map(name).join(' gegen '))+'.</b> '+(r.spieler.length>1?esc(name(r.spieler[0]))+' beginnt. ':'')+(r.leute.length?'Danach: '+esc(r.leute.map(name).join(', '))+'.':'')+'</p>':'')+
 '<div class="row">'+(r?btn('warte-weiter','Nächste Runde starten','primary gross'):'')+btn(fertig,'Ergebnis speichern',r?'':'primary gross')+(a.fixture?'':btn('revanche','Revanche')+btn('spieler-wechseln','Spieler wechseln'))+btn('undo','Korrigieren','quiet')+'</div>';
}
function matchEnde(a,m){
 const u=!a.fixture&&a.playerIds.includes(db.profile.id)?matchUebung(a,m):null,schon=db.vorgemerkt?.[db.profile.id];
 const b=M.matchBericht(E.toRecord(m)),mo=SA.momente(b),saetze=(m.config.sets?.n??1)>1,stand=m.players.length===2?' '+[m.winner,1-m.winner].map(i=>saetze?m.players[i].setsWon:b.legs.filter(l=>l.sieger===i).length).join(':')+(saetze?' Sätze':''):'';
 const fakten=[...b.spieler.map(s=>[s.name,s.average==null?'–':'Ø '+BA.n1(s.average)]),...(mo.hoch?[['Höchste Aufnahme',mo.hoch.punkte+(b.spieler.length>1?' · '+mo.hoch.name:'')+(b.legs.length>1?' · Leg '+mo.hoch.leg:'')]]:[]),...(mo.finish?[['Höchstes Finish',mo.finish.punkte+(b.spieler.length>1?' · '+mo.finish.name:'')+(b.legs.length>1?' · Leg '+mo.finish.leg:'')]]:[])];
 return card(m.players.length>1?'Sieger':'Geschafft','<div class="ende-titel">'+esc(m.players[m.winner].name)+stand+'</div><dl class="ende-fakten">'+fakten.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'+endeKnoepfe(a,m,'finish-match')+(u?'<div class="row spacer"><span><b>'+esc(M.MODES[u.mode])+'</b> · '+esc(aufgabeText(u))+'<br><small class="muted">'+esc(u.grund)+'</small></span>'+(schon&&schon.mode===u.mode&&JSON.stringify(schon.options)===JSON.stringify(u.options)?'<span class="pill ok">Vorgemerkt</span>':btn('vormerken:'+JSON.stringify(u),'Übung vormerken'))+'</div>':''));
}
const vormerkKarte=()=>{const d=db.vorgemerkt?.[db.profile.id];return d?card('Vorgemerkt','<div class="row between"><span><b>'+esc(M.MODES[d.mode])+'</b> · '+esc(aufgabeText(d))+'<br><small class="muted">'+esc(d.grund??'')+'</small></span><span class="row">'+btn('vorgemerkt-start','Starten','primary')+btn('vorgemerkt-weg','Entfernen','quiet')+'</span></div>','breit'):'';};
function teamMatchView(a){
 const t=spielTeile(a),v=T.teamView(a),m=v.match;
 const einzel=card('Einzelstatistik · abgeschlossene Aufnahmen',v.rows.map(r=>'<div class="row between"><span>'+esc(r.name)+'</span><b>'+r.darts+' Darts · Ø '+fmt(r.average)+'</b></div>').join(''));
 if(m.finished)return seite(t,{unten:card('Sieger','<div class="ende-titel">'+esc(m.players[m.winner].name)+'</div><div class="row">'+btn('finish-team','Ergebnis speichern','primary gross')+btn('undo','Korrigieren','quiet')+'</div>'),oben:true,neben:einzel})+(ZUSCHAUER?'':'<div class="bericht">'+teamWuerfe(a)+'</div>');
 const ein=card('Eingabe',manualOr(keypad()+btn('end','Aufnahme beenden','full',m.visitDarts?'':'disabled')));
 return seite(t,{unten:t.ansicht==='analyse'&&!ZUSCHAUER?teamWuerfe(a):'',neben:ein+wurfBoard()+fixPanel(a)+einzel,analyse:einzel});
}
function modeView(a){
 const t=spielTeile(a),m=V.replayMode(a),shoot=a.game==='shootout170',bot=t.o.wurf?.bot;
 const verlauf=()=>{const l=m.log.slice(-18),z=[];for(const d of l){const v=z.at(-1);if(v&&v.p===d.player&&d.visitDart>v.n)v.d.push(d),v.n=d.visitDart;else z.push({p:d.player,n:d.visitDart,d:[d]});}const w=d=>d.num===0?'Fehl':d.num===25?(d.mult===2?'DB':'SB'):'SDT'[d.mult-1]+d.num;return card('Letzte Aufnahmen',z.reverse().map(v=>'<div class="row between"><span>'+esc(m.players[v.p].name)+'</span><b>'+v.d.map(w).join(' · ')+'</b></div>').join('')||'<p class="muted">Noch keine.</p>');};
 if(m.finished){const rows=shoot?Shoot.standings(m).rows:[],w=shoot?m.winners.map(i=>m.players[i].name).join(' / '):m.winner==null?'Unentschieden':m.players[m.winner].name;
  return seite(t,{unten:card(m.players.length>1?'Ergebnis':'Geschafft','<div class="ende-titel">'+esc(w)+'</div>'+(shoot&&m.winners.length>1?'<p>Geteilter Platz</p>':'')+(shoot?rows.map(r=>'<p>'+esc(r.name)+' · '+r.successes+'/10 · '+r.dartsInSuccesses+' Darts in erfolgreichen Versuchen</p>').join(''):'<p>'+m.log.length+' Darts insgesamt</p>')+endeKnoepfe(a,m,'finish-mode')),oben:true,neben:verlauf()})+(ZUSCHAUER?'':'<div class="bericht">'+modusWuerfe(a,m)+'</div>');}
 const regel=shoot&&m.log.at(-1)?.bust?'<p class="notice">Bust: Rest auf Aufnahmestart zurückgesetzt, Darts zählen.</p>':'';
 const ein=bot?card('Computer','<p>Computer wirft automatisch …</p>'+btn('bot','Computer jetzt werfen')):card('Eingabe',manualOr(keypad()));
 return seite(t,{unten:regel+(t.ansicht==='analyse'&&!ZUSCHAUER?modusWuerfe(a,m):''),neben:ein+wurfBoard()+verlauf()+fixPanel(a),analyse:verlauf()});
}
// ---- Trefferkarte ----
let tk={...TK_START,filter:{...TK_START.filter}},tkCache=null,tkTimer=null;
const karteLaufend=()=>{const x=db.active;if(x?.kind==='match'&&S.replay(x).log.length)return {partien:[{id:x.id,date:S.now(),playerIds:x.playerIds,record:E.toRecord(S.replay(x)),positions:x.positions??[]}]};if(x?.kind==='training'&&!x.einwerfen&&x.session.events.length)return {training:[{...x.session,endedAt:S.now()}]};return {};};
// Alle Würfe eines Spielers einschließlich der laufenden Einheit. Die laufende zählt nur hier, nicht in den Statistiken.
function karteDaten(){
 const leute=[db.profile,...db.friends],wer=leute.some(p=>p.id===tk.spieler)?tk.spieler:db.profile.id,rev=coachWuerfe(),key=[db.matches,db.trainingSessionsV1,db.active,wer,rev?.length,rev?.at(-1),tk.tage,tk.quelle,heuteTag()];
 if(!tkCache||tkCache.key.some((x,i)=>x!==key[i])){const l=karteLaufend();const daten={partien:[...db.matches,...(l.partien??[])],training:[...(db.trainingSessionsV1??[]),...(l.training??[])],wuerfe:rev??[]},o={playerId:wer,asOf:S.now(),tage:+tk.tage||null,quelle:tk.quelle},frei=['alle','frei'].includes(tk.quelle)?M.loseWuerfe(daten,o):[],liste=tk.quelle==='frei'?[]:M.wurfliste(daten,o).wuerfe;tkCache={key,alle:frei.length?[...frei,...liste].map(w=>[Date.parse(w.t),w]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]):liste};}
 const wechsel=wer===db.profile.id?dartWechsel():[],namen=new Map((db.equipmentSetups??[]).map(e=>[e.id,e.name])),alle=tkCache.alle,auswahl=M.filtereWuerfe(alle,tk.filter,{wechsel}),x=tk.filter.einheit&&alle.find(w=>w.partie===tk.filter.einheit);
 return {leute,wer,alle,auswahl,setups:[...new Set(wechsel.map(w=>w.id))].map(i=>[i,namen.get(i)??'Setup']),einheit:x?x.t.slice(8,10)+'.'+x.t.slice(5,7)+'., '+(x.quelle==='frei'?'Andere Würfe':x.quelle==='match'?'Match '+x.modus:M.MODES[x.modus]):''};
}
const tkStopp=()=>{clearInterval(tkTimer);tkTimer=null;tk.laeuft=false;};
function tkAbspielen(){
 if(tk.laeuft){tkStopp();return render();}
 const n=karteDaten().auswahl.length;if(!n)return;tk.laeuft=true;tk.schritt=tk.schritt==null||tk.schritt>=n?1:tk.schritt;
 tkTimer=setInterval(()=>{const l=page==='camera'?karteDaten().auswahl.length:0;if(!l||tk.schritt>=l){tkStopp();if(l)render();return;}tk.schritt++;render();},Math.max(120,Math.min(700,20000/n)));render();
}
// Der Export zeigt immer jeden Punkt der Auswahl, unabhängig vom Ausschnitt auf dem Bildschirm.
async function tkBild(){
 const d=karteDaten(),name=d.leute.find(p=>p.id===d.wer)?.name??'',b=TK.exportBild(d.auswahl,tk,tk.filter.ziel,name),h=document.createElement('div');h.className='tk-export';h.innerHTML=b.svg;document.body.appendChild(h);
 try{const png=await svgPng(h.firstChild,b.zeilen),a=document.createElement('a');a.href=URL.createObjectURL(png);a.download='trefferkarte-'+heuteTag()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);notice('Bild gespeichert: '+b.anzahl+' von '+b.orte+' Positionen.');}finally{h.remove();}
}
function oeffneKarte(f={},x={}){tkStopp();tk={...tk,schritt:null,wahl:null,...x,filter:{...TK_START.filter,...f}};go('camera');}
// Archiv samt noch nicht geschriebener Aufträge, einschließlich zurückgenommener Würfe
const einheitZeilen=id=>W.archivAnwenden(archiv?.rows()??[],W.eingang(db).archiv).filter(r=>r.sitzung===id);
const einheitWuerfe=s=>M.wurfliste({training:[{...s,endedAt:s.endedAt??S.now()}],wuerfe:einheitZeilen(s.id).filter(r=>!r.zurueck)},{playerId:s.playerId,asOf:S.now()}).wuerfe;
// Trefferkarte und Vollständigkeit einer Übung: alle Darts der Einheit, auch nach einem Neustart der App
function einheitKarte(s,{gross=false}={}){
 const l=einheitWuerfe(s),orte=l.filter(w=>w.pos),ziel=s.config.target!=null?String(s.config.target):null,b=TK.bild(l,{st:{...TK_START,zoom:'auto',nummern:orte.length<=12},ziel,k:M.kartenKennzahlen(l),art:'karte'}),v=M.vollstaendigkeit({darts:s.events,zeilen:einheitZeilen(s.id),dargestellt:b.gezeigt});
 return (orte.length?'<div class="ad-board'+(gross?' big':'')+' zoomable" title="Anklicken zum Vergrößern">'+b.svg+'<small class="muted">'+b.gezeigt+' von '+l.length+' Darts sichtbar'+(b.fern?', '+b.fern+' weiter draußen':'')+(l.length-orte.length?', '+(l.length-orte.length)+' ohne Position':'')+'</small></div>':'')+TK.vollstaendig(v);
}
// Vollständige Auswertung einer Einheit, während des Werfens und danach. Verglichen wird mit früheren Einheiten derselben Aufgabe.
let eaCache=null;
function auswertung(s){
 const key=[s,db.trainingSessionsV1,db.trainingPrograms,archiv?.rows(),W.eingang(db).archiv,db.profile.id];
 if(!eaCache?.key.every((x,i)=>x===key[i])){
  const ohne=new Set(M.einwerfenIds(eigenePlaene())),je=new Map(),wuerfe=einheitWuerfe(s);for(const w of bestand().wuerfe)if(w.quelle==='training')(je.get(w.partie)??je.set(w.partie,[]).get(w.partie)).push(w);
  eaCache={key,wuerfe,d:M.einheitAuswertung(s,wuerfe,(db.trainingSessionsV1??[]).filter(x=>x.playerId===s.playerId&&!ohne.has(x.id)).map(session=>({session,wuerfe:je.get(session.id)??[]})))};
 }
 return eaCache;
}
// ---- Einwerfen: Darts davor, die nirgends zählen ----
const EINWERFEN_PAUSE_MS=45*60000,EINWERFEN_FRAGE_BIS=9;
const zuletztGespielt=()=>Math.max(0,...(db.trainingSessionsV1??[]).filter(s=>s.playerId===db.profile.id).map(s=>Date.parse(s.endedAt)||0),...[...(db.matches??[]),...(db.modeMatches??[]),...(db.teamMatches??[])].filter(m=>m.playerIds?.includes(db.profile.id)).map(m=>Date.parse(m.date)||0));
const planEinwerfen=a=>!!a.programLink&&!!eigenePlaene().find(p=>p.id===a.programLink.programId)?.sessions.some(s=>s.blocks.some(b=>b.id===a.programLink.blockId&&b.zweck==='einwerfen'));
/** Gefragt wird am Anfang einer Übung, wenn in den letzten 45 Minuten nichts gespielt wurde. */
function fragtEinwerfen(a,r){return !ZUSCHAUER&&a.kind==='training'&&!a.einwerfen&&!a.eingeworfen&&!r.done&&r.darts<=EINWERFEN_FRAGE_BIS&&!planEinwerfen(a)&&Date.now()-zuletztGespielt()>EINWERFEN_PAUSE_MS;}
function einwurfFrage(r){
 const n=r.darts;return '<section class="card einwurf-frage" aria-labelledby="einwurf-titel"><h2 id="einwurf-titel">'+(n?(n===1?'Zählt dein erster Dart schon?':'Zählen deine ersten '+n+' Darts schon?'):'Bist du schon eingeworfen?')+'</h2><p>'+(n?'Waren sie zum Einwerfen, nimmt die App sie heraus und die Übung beginnt danach bei null.':'Darts beim Einwerfen zählen nicht, weder in der Übung noch in deinen Statistiken.')+'</p><div class="row">'+btn('einwerfen-ja',n?'Ja, sie zählen':'Ja, direkt starten','primary')+btn('einwerfen-nein',n?'Nein, das war Einwerfen':'Nein, erst einwerfen')+'</div></section>';
}
function starteEinwerfen(a){
 const {mode,config}=a.session;if(a.session.events.length)updateActive({...a,session:{...a.session,events:[]}}); // nimmt sie auch aus dem Trefferbild
 adTrail=[];updateActive({...db.active,einwerfen:{danach:{mode,options:{...config}}},session:M.createSession('count-up',{id:S.id(),playerId:a.session.playerId,seed:S.seed(),startedAt:S.now(),options:{rounds:100}})});
}
function einwerfenFertig(a){
 const {einwerfen,...rest}=a,{mode,options}=einwerfen.danach;adTrail=[];updateActive({...rest,eingeworfen:true,session:M.createSession(mode,{id:S.id(),playerId:a.session.playerId,seed:S.seed(),startedAt:S.now(),options})});
}
function einwerfenAnsicht(a,t){
 const d=a.einwerfen.danach,s=a.session,l=einheitWuerfe(s),orte=l.filter(w=>w.pos);
 return seite(t,{unten:card('Wirf dich locker ein','<p>Zum Beispiel drei Aufnahmen auf die 20 und drei auf dein Ziel. Nichts davon wird gespeichert oder gewertet.</p>'+btn('einwerfen-fertig','Eingeworfen: '+M.uebungsName(d.mode,d.options)+' starten','primary gross')),neben:(adOn?'':card('Treffer eingeben',keypad()))+(orte.length?card('Trefferbild vom Einwerfen',TK.bild(l,{st:{...TK_START,zoom:'scheibe'},art:'karte'}).svg):'')+fixPanel(a)});
}
// Früher aufhören: Übungen mit festem Ziel und Dartzahl lassen sich an jeder Stelle werten. Aus 100 geplanten werden dann zum Beispiel 60.
const kuerzbar=a=>!a.programLink&&!a.followupLink&&(a.session.mode==='segment'||/^100-/.test(a.session.mode));
function beendeFrueher(a){
 const s=a.session,n=s.events.length;if(!kuerzbar(a)||n<9||n>=s.config.limit)throw Error('Diese Übung lässt sich hier nicht vorzeitig werten.');
 updateActive({...a,geplant:{mode:s.mode,config:s.config},session:{...s,mode:'segment',config:{limit:n,target:s.config.target}}});
}
// ---- Leistungsansicht ----
let ls={tab:'ueberblick',zeit:'30',doppel:'D20'},lsAlles=null,lsCache=null;
const scoringZiel=(d=db)=>{const z=d.scoringziel?.[d.profile.id];return M.SCORINGZIELE.includes(z)?z:'T20';};
// Startgewichtung gilt für das Profil, mit dem die App zuerst trainiert. Weitere Profile legen eigene Anteile fest oder trainieren ohne.
const gewichtung=(d=db)=>d.trainingsgewichte===undefined?M.neueGewichtung({at:S.now()}):d.trainingsgewichte[d.profile.id]??null;
function bestand(d=db){const w=coachWuerfe(d),key=[d.matches,d.trainingSessionsV1,w,d.profile.id,heuteTag()];if(!lsAlles?.key.every((x,i)=>x===key[i]))lsAlles={key,l:M.wurfliste({partien:d.matches,training:d.trainingSessionsV1??[],wuerfe:w},{playerId:d.profile.id,asOf:S.now()})};return lsAlles.l;}
function letzteListe(){const x=karteLaufend(),p=(db.matches??[]).filter(m=>m.playerIds.includes(db.profile.id)).at(-1),s=(db.trainingSessionsV1??[]).filter(s=>s.playerId===db.profile.id&&s.endedAt).at(-1),q=x.partien||x.training?x:p&&(!s||Date.parse(p.date)>Date.parse(s.endedAt))?{partien:[p]}:s?{training:[s]}:{};return M.wurfliste({...q,wuerfe:coachWuerfe()},{playerId:db.profile.id,asOf:S.now()});}
// Sticht keine einzelne Übung heraus, gilt der größte Trainingsanteil.
function anteilSchwerpunkt(k){const g=gewichtung();if(!g||!k.uebungen.length)return null;const [b,n]=Object.entries(g.aktuell).sort((a,b)=>b[1]-a[1])[0];return {titel:M.GEWICHT_NAMEN[b],text:'Im Moment sticht keine einzelne Schwäche heraus. '+M.GEWICHT_NAMEN[b]+' hat mit '+n+' % deinen größten Trainingsanteil.'};}
const phasenZiele=(d=db)=>{const g=M.normalizeGoals(d.performanceGoals??M.DEFAULT_GOALS);return {average:g.average,checkout:g.checkout};};
function leistung(){
 const st=planStand(),k=coachDaten(),key=[bestand(),ls.zeit,ls.doppel,db.active,db.trainingsgewichte,db.scoringziel,db.performanceGoals,db.trainingPrograms,db.dartwechsel,db.equipmentSetups,db.trainingsauftraege,k];
 if(!lsCache?.key.every((x,i)=>x===key[i])){
  const a=offenerAuftrag(),emp=st?.program.schwerpunkt??M.empfehlungen(k)[0]??M.messaufgaben(k)[0]??null,n=st&&!st.program.pause?st.naechste:null,z=n?{titel:M.MODES[n.mode]+(n.options?.target?' · '+n.options.target:''),text:n.reason??'',knopf:btn('plan-start:'+n.id,n.heute?'Jetzt starten':'Schon jetzt starten','primary')}:null,m=!z&&!st?M.messaufgaben(k)[0]??M.empfehlungen(k)[0]:null;
  lsCache={key,d:leistungDaten({alles:bestand(),letzte:ls.zeit==='einheit'?letzteListe():null,zeit:ls.zeit,doppel:ls.doppel,ziel:scoringZiel(),asOf:S.now(),programm:aktuellerPlan(),programme:eigenePlaene(),training:db.trainingSessionsV1??[],playerId:db.profile.id,k,setups:dartWechsel(),setupNamen:new Map((db.equipmentSetups??[]).map(e=>[e.id,e.name])),ziele:phasenZiele(),gewichtung:gewichtung(),
   schwerpunkt:a?{titel:a.titel??emp?.titel??'Persönlicher Auftrag',text:emp?.text??''}:emp??anteilSchwerpunkt(k),naechste:z??(m?{titel:m.titel,text:m.text,knopf:nav('training','Zum Training','primary')}:null)})};
 }
 const fremd=an.spieler&&an.spieler!==db.profile.id?db.friends.find(p=>p.id===an.spieler)?.name:null;
 return (fremd?'<p class="notice">In der Statistik ist '+esc(fremd)+' gewählt. Das Leistungscenter zeigt immer dein eigenes Profil: '+esc(db.profile.name)+'.</p>':'')+LS.seite(ls,lsCache.d);
}
// Nach jeder Einheit und jedem Match: Rechtfertigen die Belege andere Anteile? Matches zählen über die Spielphasen mit.
function gewichteFortschreiben(next){
 try{
  const g=gewichtung(next);if(!g)return next;const neu=next.trainingsgewichte===undefined?{...next,trainingsgewichte:{[next.profile.id]:g}}:next,asOf=S.now(),l=bestand(next),ab=M.shiftDay(M.calendarDay(asOf),-55),legs=M.phasenLegs(l.legs).filter(x=>M.calendarDay(x.date)>=ab);
  const k=M.uebungsKennzahlen({training:next.trainingSessionsV1??[],wuerfe:coachWuerfe(next)},{playerId:next.profile.id,asOf,ohne:M.einwerfenIds(eigenePlaene(next)),setups:dartWechsel(next)}),r=M.passeGewichteAn(g,k,{asOf,phasen:M.phasenEmpfehlung(legs,{ziele:phasenZiele(next)})});
  return r.geaendert?{...neu,trainingsgewichte:{...neu.trainingsgewichte,[next.profile.id]:r.gewichtung}}:neu;
 }catch(e){dlog('gewichte',{fehler:String(e.message).slice(0,160)});return next;}
}
// ---- Analysezentrum ----
let an={tage:30,quelle:'alle',modus:'alle',ziel:null,dart:0,spieler:null};
let anCache=null;
// Zeitraum, Spieler und Quelle gelten auf Statistik, Trefferbild und im Leistungscenter gemeinsam.
function gemeinsam(was,wert){const r=SA.teileFilter({an,tk,ls},was,wert);an=r.an;tk=r.tk;ls=r.ls;if(was==='spieler')statPlayer=wert??'';}
function analyseDaten(wer){
 const rev=archiv?.gueltig(),key=[db.matches,db.trainingSessionsV1,wer,rev?.length,rev?.at(-1),an.tage,an.quelle,an.modus,heuteTag()];
 if(!anCache||anCache.key.some((x,i)=>x!==key[i]))anCache={key,d:M.wurfliste({partien:db.matches,training:db.trainingSessionsV1??[],wuerfe:rev??[]},{playerId:wer,asOf:S.now(),tage:an.tage||null,quelle:an.quelle,modus:an.modus})};
 return anCache.d;
}
function analyseZentrum(){
 const leute=[db.profile,...db.friends],wer=leute.some(p=>p.id===an.spieler)?an.spieler:statPlayer&&leute.some(p=>p.id===statPlayer)?statPlayer:db.profile.id,d=analyseDaten(wer);
 const wahl=(k,l,o,v)=>'<label>'+l+'<select data-an="'+k+'">'+choices(o,v)+'</select></label>',k=M.kennzahlenAus(d.legs,l=>l.ich),z=M.zielWuerfe(d.wuerfe,an.ziel,an.dart),mat=M.doppelMatrix(d.wuerfe),modi=[...new Set(db.matches.map(r=>r.record.config.mode))].sort((a,b)=>a-b);
 const filter='<div class="form analyse-filter">'+wahl('tage','Zeitraum',[[7,'7 Tage'],[30,'30 Tage'],[90,'90 Tage'],[365,'1 Jahr'],[0,'Alles']],an.tage)+(leute.length>1?wahl('spieler','Spieler',leute.map(p=>[p.id,p.name]),wer):'')+wahl('quelle','Quelle',[['alle','Match und Training'],['match','Nur Match'],['training','Nur Training']],an.quelle)+wahl('modus','Modus',[['alle','Alle'],...modi.map(n=>[n,n])],an.modus)+wahl('ziel','Ziel',[['','Alle Würfe'],...M.FIELDS.filter(f=>f!=='MISS').map(f=>[f,f==='DB'?'Bull 50':f==='SB'?'Bull 25':f])],an.ziel??'')+wahl('dart','Dart',[[0,'1, 2 und 3'],[1,'Erster'],[2,'Zweiter'],[3,'Dritter']],an.dart)+btn('an-weg','Zurücksetzen','quiet')+'</div>';
 if(!d.wuerfe.length)return card('Analyse',filter+'<p class="muted">Keine Würfe in dieser Auswahl.'+(an.tage?' Wähle einen längeren Zeitraum.':'')+'</p>','breit');
 const kpi=(t,w,s)=>'<div><small>'+t+'</small><b>'+w+'</b><small>'+s+'</small></div>',leg=d.legs.filter(l=>l.aufnahmen.some(v=>v.spieler===l.ich)).map(l=>{const e=M.kennzahlenAus([l],l.ich);return {t:l.date,w:e.average,d:e.darts,won:l.sieger===l.ich};}).filter(x=>x.w!=null).slice(-60);
 const kopf='<div class="an-kpi">'+(k.darts?kpi('Average',BA.n1(k.average),k.punkte+' Punkte in '+k.darts+' Darts')+kpi('First 9 / First 12',BA.n1(k.first9Avg)+' / '+BA.n1(k.first12Avg),k.legs+' Legs'+(k.first9.kurz?', '+k.first9.kurz+' kürzer als 9 Darts':''))+kpi('Checkout',k.checkout.chancen?Math.round(k.checkoutQuote)+' %':'–',k.checkout.erfolge+' von '+k.checkout.chancen+' Aufnahmen mit Finishchance')+kpi('Finish je Chance',k.finishDarts.chancen?Math.round(k.finishQuote)+' %':'–',k.finishDarts.erfolge+' von '+k.finishDarts.chancen+' Darts mit Finishchance'):kpi('Würfe',d.wuerfe.length,'aus Übungen'))+'</div>';
 const klassen=k.aufnahmen?'<h3>Aufnahmen nach Punkten</h3>'+CH.barChart({h:190,bars:M.KLASSEN.map((c,i)=>({label:c[0],value:k.klassen[i],tip:c[0]+' Punkte: '+k.klassen[i]+' von '+k.aufnahmen+' Aufnahmen'}))})+'<p class="muted">60 und mehr: '+k.ab60+' · 100 und mehr: '+k.ab100+' · 140 und mehr: '+k.ab140+' · 180: '+k.n180+' · Busts: '+k.busts+' von '+k.aufnahmen+' Aufnahmen</p>':'';
 const zaehl={};for(const w of (an.ziel?z.wuerfe:d.wuerfe))zaehl[w.feld]=(zaehl[w.feld]??0)+1;
 const vert=Object.entries(z.verteilung).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([f,n])=>'<div class="row between"><span>'+(f==='MISS'?'Fehlwurf':esc(f))+'</span><b>'+n+' · '+Math.round(100*n/z.n)+' %</b></div>').join('');
 const text=an.ziel?(z.n?'<p><b>'+z.treffer+' von '+z.n+'</b> bestätigten Zielversuchen auf '+esc(an.ziel)+' getroffen ('+Math.round(100*z.treffer/z.n)+' %). Fehlversuche sind eingerechnet.</p>':'<p>Kein bestätigter Zielversuch auf '+esc(an.ziel)+' in dieser Auswahl.</p>')+(z.chancen.length?'<p class="muted">'+(z.chancen.length===1?'Eine Finishchance':z.chancen.length+' Finishchancen')+' ohne bekanntes Ziel, zählen nicht zur Quote.</p>':'')+(z.ohneZiel?'<p class="muted">'+z.ohneZiel+' Feldtreffer in '+esc(an.ziel)+' ohne bekanntes Ziel'+(z.chancen.some(w=>w.feld===an.ziel)?', auch aus Finishchancen':'')+'. Sie zählen nicht als Zielversuch.</p>':''):'<p>Alle '+z.n+' Würfe. Tippe ein Feld an, um nur Würfe auf dieses Ziel zu sehen.</p>';
 const brett='<div class="an-board" id="analyse-board"><div>'+BA.board({ziel:an.ziel,punkte:z.mitPosition,zaehlung:zaehl})+'<small class="muted">'+(z.mitPosition.length?z.mitPosition.length+' von '+z.n+' Würfen mit Position':'Keine Positionen in dieser Auswahl, nur Feldzählung')+'</small></div><div><h3>'+(an.ziel?'Ziel '+esc(an.ziel):'Trefferbild')+'</h3>'+text+vert+'</div></div>';
 const artName={versuch:'Zielversuch',chance:'Finishchance',treffer:'Feldtreffer'},alleZeilen=an.ziel?d.wuerfe.filter(w=>(!an.dart||w.dart===an.dart)&&M.grundlage(w,an.ziel)):z.wuerfe,proben=alleZeilen.slice(-60).reverse(),liste='<details'+(an.offen&&an.ziel?' open':'')+'><summary>Zugrunde liegende Würfe ('+alleZeilen.length+')</summary><div class="scroll"><table class="mini"><tr><th>Tag</th><th>Quelle</th><th>Dart</th><th>Ziel</th><th>Getroffen</th><th>Rest</th>'+(an.ziel?'<th>Zählt als</th>':'')+'</tr>'+proben.map(w=>'<tr><td>'+esc(w.t.slice(0,10))+'</td><td>'+(w.quelle==='match'?esc(w.modus):esc(M.MODES[w.modus]))+'</td><td>'+w.dart+'</td><td>'+esc(w.ziel??'–')+'</td><td>'+(w.feld==='MISS'?w.sektor?'M'+w.sektor:'Fehl':esc(w.feld))+'</td><td>'+(w.rest??'–')+'</td>'+(an.ziel?'<td>'+artName[M.grundlage(w,an.ziel)]+(M.grundlage(w,an.ziel)==='chance'&&w.feld===an.ziel?', Feldtreffer':'')+'</td>':'')+'</tr>').join('')+'</table></div>'+(alleZeilen.length>60?'<small class="muted">Die letzten 60.</small>':'')+'</details>';
 return card('Analyse',filter+kopf+(leg.length>1?'<h3>Average je Leg</h3>'+CH.lineChart({h:220,max:Math.max(60,20*Math.ceil(Math.max(...leg.map(x=>x.w))/20)),labels:leg.map(x=>x.t.slice(8,10)+'.'+x.t.slice(5,7)+'.'),series:[{name:'Average',color:'var(--accent)',points:leg.map((x,i)=>({x:i,y:x.w,tip:x.t.slice(0,10)+': '+BA.n1(x.w)+' in '+x.d+' Darts'+(x.won?', gewonnen':'')}))}]}):'')+brett+(an.ziel&&an.quelle==='alle'&&an.modus==='alle'?BA.gegen(M.uebungGegenMatch(d.wuerfe,an.ziel,an.dart)):'')+liste+klassen+'<h3>Doppel</h3>'+BA.matrix(mat,an.ziel)+(k.darts?BA.situationen(M.situationen(d.legs)):''),'breit')+BA.abend(M.abendBericht(db.matches,{asOf:S.now()}))+eloKarte();
}
function eloKarte(){const l=M.eloListe(db.matches);return l.length<2?'':card('Elo unter Freunden','<table><tr><th>#</th><th>Spieler</th><th>Wert</th><th>Duelle</th><th>Siege</th></tr>'+l.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(x.name)+'</td><td><b>'+Math.round(x.wert)+'</b></td><td>'+x.spiele+'</td><td>'+x.siege+'</td></tr>').join('')+'</table><p class="muted">Nur beendete X01-Duelle zwischen zwei Menschen. Start 1500, höchstens 24 Punkte je Duell. Nach Korrekturen neu gerechnet.</p>');}
const trainingGroups=[['Scoring',['100-20','100-19','100-18','high-score','scoring-consistency']],['Präzision',['segment','double-clock','triple-clock','double-elimination','target-switch']],['Finish',['checkout-121','checkout-random','matchdart']],['Trainingsspiele',['shanghai','halve-it','bobs-27']]];
for(const [id,info] of Object.entries(M.ADVANCED_INFO))trainingGroups[info.category==='scoring'?0:info.category==='precision'?1:info.category==='spiel'?3:2][1].push(id);
/* 0.27.1 AP05: Jede Übung hat eine Startkachel. Übungen ohne Gruppe landen in „Weitere Übungen“. */
{const listed=new Set([...M.DOPPELTE_UEBUNGEN,...trainingGroups.flatMap(g=>g[1])]);const rest=Object.keys(M.MODES).filter(k=>!listed.has(k));if(rest.length)trainingGroups.push(['Weitere Übungen',rest]);}
function dailyPanel(compact=false){
 const r=M.dailyCoach(db.trainingSessionsV1,opts()),next=r.blocks.find(b=>!b.done);
 return card('Dein Tagestraining','<div class="row between"><b>'+r.completed+' / '+r.total+' Übungen</b><small>'+r.darts+' Darts erfasst</small></div>'+bar(r.completed,r.total)+(compact?(next?'<p>'+esc(next.title)+' · '+esc(next.options.target??'Rest 40')+'</p>'+nav('training','Tagesplan öffnen','primary'):'<p>Alle Übungen abgeschlossen.</p>'):r.blocks.map(b=>'<div class="row between spacer"><div><b>'+esc(b.title)+'</b><br><small>'+esc(b.options.target??'Rest 40')+(b.evidence?' · bisher '+pct(100*b.evidence.rate)+' aus '+b.evidence.attempts+' Würfen':'')+(b.done?' · '+b.hits+'/'+b.attempts+' Treffer / Abschlüsse':'')+'</small></div>'+(b.done?'<b>✓</b>':btn('daily-block:'+b.id,'Starten'))+'</div>').join('')+'<p class="muted">'+esc(r.notice)+'</p>'));
}
const bestNames={'leg-average':'Bester Leg-Average','first9':'Bester First 9','shortest-leg':'Kürzestes gewonnenes Leg','highest-visit':'Höchste volle Aufnahme','highest-finish':'Höchster Checkout','training-score':'High Score · 30 Darts','training-D20':'D20 · Treffer / 30','training-D16':'D16 · Treffer / 30','training-T20':'T20 · Treffer / 30','training-finish40':'Rest 40 · Erfolge / 10'};
function bestPanel(dataset){
 const r=M.personalBests(dataset,opts());
 return card('Persönliche Bestleistungen',r.records.length?'<div class="scroll"><table><tr><th>Disziplin</th><th>Bestwert</th><th>Datum</th><th>Vorher</th></tr>'+r.records.map(x=>'<tr><td>'+esc(bestNames[x.metric])+'</td><td><b>'+fmt(x.best.value,['leg-average','first9'].includes(x.metric)?1:0)+'</b></td><td>'+esc(x.best.date.slice(0,10))+'</td><td>'+fmt(x.previousBest?.value,['leg-average','first9'].includes(x.metric)?1:0)+'</td></tr>').join('')+'</table></div><p class="muted">'+esc(r.notice)+'</p>':'<p class="muted">Noch keine vergleichbaren Bestleistungen erfasst.</p>');
}
function weekPanel(){
 const r=M.trainingWeek(db.trainingSessionsV1,opts()),a=r.current,b=r.previous,max=Math.max(1,...a.days.map(d=>d.darts));
 const signed=n=>n==null?'–':(n>0?'+':'')+fmt(n);
 const value=(p,m)=>m.value==null?'–':fmt(m.value)+(p.unit==='percent'?' %':'');
 return card('Trainings-Wochenvergleich',`<p class="muted">${a.from} – ${a.to} vs. ${b.from} – ${b.to}</p><div class="grid">${metric('Darts',a.darts,'Vorwoche '+b.darts)}${metric('Aktive Tage',a.activeDays+' / 7','Vorwoche '+b.activeDays)}${metric('Einheiten',a.sessions,'Vorwoche '+b.sessions)}</div><div class="trend">${a.days.map((d,i)=>'<div class="trend-col"><b>'+d.darts+'</b><div class="trend-track"><div style="height:'+100*d.darts/max+'%"></div></div><small>'+['Mo','Di','Mi','Do','Fr','Sa','So'][i]+'</small></div>').join('')}</div><details><summary>Vergleichbare Standardtests</summary><div class="scroll"><table><tr><th>Disziplin</th><th>Woche</th><th>Vorwoche</th><th>Δ</th></tr>${r.protocols.map(p=>'<tr><td>'+esc(p.title)+'</td><td>'+value(p,p.current)+'<br><small>n='+p.current.denominator+'</small></td><td>'+value(p,p.prior)+'<br><small>n='+p.prior.denominator+'</small></td><td>'+signed(p.delta)+(p.delta!=null&&p.unit==='percent'?' PP':'')+'</td></tr>').join('')}</table></div><p class="muted">${esc(r.notice)}</p><div class="row wrap">${r.protocols.map(p=>btn('weekly-test:'+p.id,p.title,'quiet')).join('')}</div></details>`);
}
let checkoutBudget=3;
function checkoutDiagnosisPanel(){
 const r=M.checkoutDiagnosis(db.trainingSessionsV1,{...opts(),budget:checkoutBudget});
 return card('Checkout-Trainingsdiagnose','<label>Darts je Versuch<select id="checkout-budget">'+choices(Array.from({length:9},(_,i)=>i+1).map(n=>[n,n+' Darts']),checkoutBudget)+'</select></label><p class="muted">Letzte 30 Kalendertage · '+r.sessions+' Einheiten</p><div class="grid dashboard-grid">'+metric('Erfolgsquote',pct(r.total.successPct),r.total.successes+' / '+r.total.attempts)+metric('Bust-Versuche',pct(r.total.bustPct),r.total.bustedAttempts+' Versuche')+metric('Ø Darts',fmt(r.total.dartsPerAttempt),r.total.darts+' tatsächlich geworfen')+'</div><details><summary>Restbereiche und Fehler</summary><div class="scroll"><table><tr><th>Rest</th><th>Erfolge</th><th>Quote</th><th>Bust</th></tr>'+r.groups.map(g=>'<tr><td>'+g.min+'–'+g.max+'</td><td>'+g.successes+' / '+g.attempts+'</td><td>'+pct(g.successPct)+'</td><td>'+g.bustedAttempts+'</td></tr>').join('')+'</table></div><p>Doppelrest-Finish: '+pct(r.total.finishAtDoubleRestPct)+' ('+r.total.finishedAtDoubleRest+' / '+r.total.atDoubleRest+' Darts)</p><p class="muted">'+esc(r.notice)+'</p><div class="scroll"><table><tr><th>Einzelrest</th><th>Erfolge</th><th>Quote</th></tr>'+r.restRows.map(g=>'<tr><td>'+g.rest+'</td><td>'+g.successes+' / '+g.attempts+'</td><td>'+pct(g.successPct)+'</td></tr>').join('')+'</table></div></details>'+(r.plan?'<p>Gezielt üben: Rest '+r.plan.rest+' · '+r.plan.observed.successes+'/'+r.plan.observed.attempts+' bisher geschafft.</p>'+btn('checkout-retest','10 Versuche starten','primary'):'<p class="muted">Ein gezielter Wiederholungstest erscheint ab mindestens fünf Versuchen auf einem noch nicht sicher abgeschlossenen Rest.</p>'));
}
let longMonths=12;
function longTrainingPanel(){
 const r=M.trainingLongitudinal(db.trainingSessionsV1,{...opts(),months:longMonths}),max=Math.max(1,...r.volume.map(x=>x.darts));
 const display=(p,n)=>n==null?'–':fmt(n)+(p.unit==='percent'?' %':' Pkt.');
 const change=(p,n)=>n==null?'–':(n>0?'+':'')+fmt(n)+(p.unit==='percent'?' PP':' Pkt.');
 return card('Deine langfristige Trainingsentwicklung',
  '<div class="row between"><b>'+r.queue.length+' / '+r.protocols.length+' Standardtests offen</b><label>Umfang<select id="long-months">'+choices([[6,'6 Monate'],[12,'12 Monate']],longMonths)+'</select></label></div>'+
  (r.next?'<p>'+esc(r.next.status==='baseline'?'Erster Vergleichswert: ':'Nächster Wiederholungstest: ')+'<b>'+esc(r.next.title)+'</b></p>'+btn('long-retest:'+r.next.id,'Test starten','primary'):'<p>Alle Standardtests sind aktuell. Wiederhole sie nach dem angegebenen Datum.</p>')+
  '<details><summary>Monatsverlauf und Testvergleich</summary><div class="grid dashboard-grid">'+metric('Darts',r.totalDarts)+metric('Einheiten',r.totalSessions)+metric('Aktive Tage',r.activeDays)+'</div><div class="month-chart">'+r.volume.map(x=>'<div class="month-row"><span>'+esc(x.month)+(x.partial?'*':'')+'</span><div class="bar"><span style="width:'+100*x.darts/max+'%"></span></div><b>'+x.darts+'</b></div>').join('')+'</div><small>* Laufender Monat, nicht abgeschlossen.</small>'+
  '<div class="scroll"><table><tr><th>Standardtest</th><th>Letzter Wert</th><th>Δ 3 / 3 Tage</th><th>Fällig</th></tr>'+r.protocols.map(p=>'<tr><td>'+esc(p.title)+'<br><small>'+p.testDays+' Testtage</small></td><td>'+display(p,p.latest?.value)+'<br><small>'+esc(p.latest?.day??'Noch offen')+'</small></td><td>'+change(p,p.delta)+'</td><td>'+esc(p.nextDay)+'</td></tr>').join('')+'</table></div>'+
  r.protocols.map(p=>'<details><summary>'+esc(p.title)+' · Testhistorie</summary>'+(p.comparable?'<p>Vorher '+display(p,p.prior.value)+' ('+p.prior.from+' – '+p.prior.to+') · später '+display(p,p.recent.value)+' ('+p.recent.from+' – '+p.recent.to+')</p>':'<p class="muted">Mindestens sechs unterschiedliche Testtage für den Vergleich nötig.</p>')+(p.tests.length?'<div class="scroll"><table><tr><th>Datum</th><th>Wert</th><th>Darts</th></tr>'+p.tests.slice().reverse().map(t=>'<tr><td>'+t.day+'</td><td>'+display(p,t.value)+'</td><td>'+t.darts+'</td></tr>').join('')+'</table></div>':'')+btn('long-retest:'+p.id,'Test wiederholen','quiet')+'</details>').join('')+
  '<p class="muted">'+esc(r.notice)+'</p>'+btn('long-report','Trainingsverlauf sichern')+'</details>');
}
let practiceGroup='double',practiceDays=30;
function targetPracticePanel(){
 const r=M.targetPractice(db.trainingSessionsV1,{...opts(),days:practiceDays,group:practiceGroup});
 const names={wrongRing:'Falscher Ring',neighbor:'Nachbarsegment',other:'Anderes Feld',miss:'Fehlwurf'};
 return card('Zielfeld-Analyse','<div class="form"><label>Felder<select id="practice-group">'+choices([['double','Doppel'],['triple','Triple'],['single','Single'],['all','Alle']],practiceGroup)+'</select></label><label>Zeitraum<select id="practice-days">'+choices([7,30,90].map(n=>[n,n+' Tage']),practiceDays)+'</select></label></div><p>'+r.tested+' / '+r.fields.length+' Felder geübt · '+r.eligible+' mit mindestens 20 Würfen.</p>'+
 (r.plan?'<p>'+esc(r.plan.reason==='repeat'?'Gezielt wiederholen: ':'Weitere Messdaten erfassen: ')+'<b>'+esc(r.plan.target)+'</b>'+(r.plan.evidence.attempts?' · '+r.plan.evidence.hits+'/'+r.plan.evidence.attempts+' Treffer':'')+'</p>'+btn('practice-next:'+r.plan.target,'30 Darts trainieren','primary'):'<p>Alle Felder ausreichend erfasst und ohne beobachteten Fehler.</p>')+
 '<details><summary>Alle Trefferfelder und Abweichungen</summary><div class="scroll"><table><tr><th>Feld</th><th>Treffer</th><th>Quote</th><th>Ring</th><th>Nachbar</th><th>Andere</th><th>0</th></tr>'+r.fields.map(x=>'<tr><td><button class="quiet" data-action="practice-next:'+esc(x.target)+'">'+esc(x.target)+'</button></td><td>'+x.hits+'/'+x.attempts+'</td><td>'+pct(x.hitPct)+'</td><td>'+x.wrongRing+'</td><td>'+x.neighbor+'</td><td>'+x.other+'</td><td>'+x.miss+'</td></tr>').join('')+'</table></div>'+
 (r.fields.some(x=>x.dominant)?'<p>Häufigste beobachtete Fehlerart bei ausreichender Stichprobe:</p>'+r.fields.filter(x=>x.dominant).map(x=>'<div class="row between"><b>'+esc(x.target)+'</b><span>'+esc(names[x.dominant])+' · '+x[x.dominant]+'</span></div>').join(''):'')+
 '<p class="muted">'+esc(r.notice)+'</p>'+btn('practice-report','Zielfeldbericht sichern')+'</details>');
}
const followupLabels={baseline:'Ausgangstest',practice1:'Training 1',practice2:'Training 2',retest:'Wiederholungstest'};
function followupPortfolio(){
 return M.followupPortfolio(db.matchFollowups??[],S.getAdaptedMatches(db),db.trainingSessionsV1,{...opts(),claimed:(db.trainingPrograms??[]).flatMap(p=>Object.values(p.links))});
}
function followupPanel(){
 const list=followupPortfolio(),r=list.find(x=>x.plan.matchId===followupMatchId)??list.at(-1);
 if(!r)return card('Persönliches Match-Nachtraining','<p class="muted">Erstelle in der Matchanalyse einen individuellen Vier-Einheiten-Plan und vergleiche deinen Ausgangstest mit dem Wiederholungstest.</p>'+nav('stats','Zur Matchanalyse'));
 const p=r.plan,label=p.mode==='segment'?p.options.target+' · 30 Darts':p.mode==='checkout-random'?p.options.min+' Rest · 10 Versuche':'High Score · 30 Darts';
 const val=x=>x==null?'–':fmt(x.value)+(x.unit==='pct'?' %':'');
 const delta=r.delta==null?'–':(r.delta>0?'+':'')+fmt(r.delta)+(r.retest.unit==='pct'?' PP':' Pkt.');
 const b=r.transfer.before,a=r.transfer.after,change=r.transfer.averageDelta;
 const transfer='<h3>Übertrag auf deine Matches</h3><div class="grid two">'+metric('Vorher',fmt(b.average),b.matches+' Matches · '+b.darts+' Darts')+metric('Nachher',fmt(a.average),a.matches+' Matches · '+a.darts+' Darts')+metric('Average-Veränderung',change==null?'–':(change>0?'+':'')+fmt(change))+metric('Finishbare Aufnahmen',r.transfer.finishDelta==null?'–':(r.transfer.finishDelta>0?'+':'')+fmt(r.transfer.finishDelta)+' PP')+'</div><small>Bis zu fünf vergleichbare Partien vor Planbeginn und die ersten fünf nach dem Wiederholungstest. Erst ab 3 Matches / 90 Darts pro Gruppe; für Finishquote je mindestens 10 finishbare Aufnahmen. Kein Kausalnachweis.</small>';

 return card('Persönliches Match-Nachtraining','<label>Plan<select id="followup-select">'+choices(list.map(x=>[x.plan.matchId,x.plan.createdAt.slice(0,10)+' · '+M.MODES[x.plan.mode]+' · '+x.steps.length+'/4']),p.matchId)+'</select></label><h3>'+esc(label)+'</h3><div class="grid two">'+metric('Ausgangstest',val(r.baseline))+metric('Wiederholungstest',val(r.retest))+metric('Veränderung',delta)+metric('Einheiten',r.steps.length+'/4',r.darts+' Darts')+'</div>'+M.FOLLOWUP_STEPS.map((phase,i)=>{const a=r.steps[i];return '<div class="row between spacer"><span>'+followupLabels[phase]+'</span><b>'+(a?esc(a.day)+' · '+val(a):r.next===phase?'Als Nächstes':'Geplant')+'</b></div>';}).join('')+'<p class="muted">Identische Testregeln, maximal eine Einheit pro Kalendertag (Berlin). Übe zwischen den Tests; eine Verbesserung ist nicht automatisch ein Beweis für bessere Matchleistung.</p>'+(r.available?btn('followup-start:'+p.matchId,followupLabels[r.next]+' starten','primary'):r.complete?'<b>Plan abgeschlossen</b>':'<p>Nächste Einheit ab '+esc(r.availableDay)+'</p>')+btn('followup-report:'+p.matchId,'Bericht sichern','quiet')+btn('followup-source:'+p.matchId,'Ursprungsmatch ansehen','quiet')+transfer);
}
// ---- Coach: Belege, Plan und Übungskarten (Rechnung in modules/src/training-evidence.mjs und training-plan-dynamik.mjs) ----
const CA=coachAnsicht({esc,btn,card});
let coachWochen=4,uebungenAlle=false,letzteEinheit=null,planTagOffen=null,coachCache=null,auftragCache=null,wurfCache=null;
const eigenePlaene=(d=db)=>(d.trainingPrograms??[]).filter(p=>p.playerId===d.profile.id);
const aktuellerPlan=()=>eigenePlaene().at(-1)??null;
const uebungsZiele=(d=db)=>d.uebungsziele?.[d.profile.id]??{};
const dartWechsel=(d=db)=>{const l=d.dartwechsel?.[d.profile.id];return Array.isArray(l)?l:[];};
const auftraege=(d=db)=>{const l=d.trainingsauftraege?.[d.profile.id];return Array.isArray(l)?l:[];};
const offenerAuftrag=(d=db)=>auftraege(d).find(a=>a.status==='offen')??null;
// Archivwürfe samt der Aufträge, die noch im Spielstand warten: So fehlt direkt nach der Einheit keine Aufnahme.
function coachWuerfe(d=db){
 const rows=archiv?.rows()??[],l=W.eingang(d).archiv;
 if(wurfCache&&wurfCache.rows===rows&&wurfCache.n===l.length&&wurfCache.letzter===l.at(-1))return wurfCache.wert;
 wurfCache={rows,n:l.length,letzter:l.at(-1),wert:(l.length?W.archivAnwenden(rows,l):rows).filter(r=>!r.zurueck)};return wurfCache.wert;
}
const heuteTag=()=>M.calendarDay(S.now());
function coachDaten(wochen=4){
 const wuerfe=coachWuerfe(),key=[db.trainingSessionsV1,db.trainingPrograms,db.uebungsziele,db.dartwechsel,db.profile.id,wuerfe,wochen,heuteTag()];
 if(coachCache&&coachCache.key.every((x,i)=>x===key[i]))return coachCache.k;
 const k=M.uebungsKennzahlen({training:db.trainingSessionsV1??[],wuerfe},{...opts(),tage:wochen*7,ziele:uebungsZiele(),setups:dartWechsel(),ohne:M.einwerfenIds(eigenePlaene())});
 coachCache={key,k};return k;
}
// Läuft bei jedem Speichern mit: neue Trainingsergebnisse und geänderte Ziele wirken sofort auf offene Termine.
function plaeneAnpassen(vorher,next){
 if(['trainingSessionsV1','uebungsziele','dartwechsel','matches','trainingsgewichte'].every(k=>next[k]===vorher[k]))return next;
 if(next.trainingSessionsV1!==vorher.trainingSessionsV1||next.matches!==vorher.matches)next=gewichteFortschreiben(next);
 if(next.trainingSessionsV1!==vorher.trainingSessionsV1||next.uebungsziele!==vorher.uebungsziele||next.dartwechsel!==vorher.dartwechsel)next=auftraegeFortschreiben(next);if(!next.trainingPrograms?.some(p=>p.dynamisch))return next;
 const eigene=eigenePlaene(next),pl=next.active?.programLink;
 try{return {...next,trainingPrograms:next.trainingPrograms.map(p=>p.dynamisch&&p.playerId===next.profile.id?M.aktualisierePlan(p,{training:next.trainingSessionsV1??[],wuerfe:coachWuerfe(next),programme:eigene},{playerId:p.playerId,asOf:S.now(),ziele:uebungsZiele(next),setups:dartWechsel(next),auftrag:offenerAuftrag(next),gewichte:gewichtung(next)?.aktuell??null,activeBlockId:pl?.programId===p.id?pl.blockId:null}).program:p)};}
 catch(e){dlog('plan-anpassung',{fehler:String(e.message).slice(0,160)});return next;}
}
// Persönliche Aufträge aus dem Trefferbild (Rechnung in modules/src/trefferbild-auftrag.mjs)
function auftraegeFortschreiben(next){
 try{
  const eigene=eigenePlaene(next),plan=eigene.at(-1),p=plan?.dynamisch?plan:null,daten={training:next.trainingSessionsV1??[],wuerfe:coachWuerfe(next)},alt=auftraege(next),asOf=S.now(),heute=M.calendarDay(asOf);
  if(!daten.training.some(s=>s.playerId===next.profile.id))return next;
  const o={playerId:next.profile.id,asOf,ohne:M.einwerfenIds(eigene),setups:dartWechsel(next)},k=M.uebungsKennzahlen(daten,{...o,ziele:uebungsZiele(next)});
  const r=M.aktualisiereAuftraege(alt,daten,{...o,k,id:S.id(),termine:p&&!p.pause?p.sessions.map(s=>s.day).filter(d=>d>heute):[],schwerpunkt:()=>p?M.bestimme(k,{goal:p.wunschGoal??'auto',wunschdoppel:p.wunschdoppel??null,bisher:p.schwerpunkt??null}):M.empfehlungen(k)[0]??null});
  return r.liste.length===alt.length&&r.liste.every((a,i)=>a===alt[i])?next:{...next,trainingsauftraege:{...(next.trainingsauftraege??{}),[next.profile.id]:r.liste}};
 }catch(e){dlog('auftrag',{fehler:String(e.message).slice(0,160)});return next;}
}
// Reichen die vorhandenen Daten schon beim Start, entsteht der Auftrag ohne eine weitere Einheit.
function auftragNachziehen(){if(ZUSCHAUER||bootError||db.active||offenerAuftrag())return;const n=auftraegeFortschreiben(db);if(n!==db)commit(n);}
function auftragLage(a=offenerAuftrag()){
 if(!a)return null;const wuerfe=coachWuerfe(),key=[a,db.trainingSessionsV1,db.dartwechsel,wuerfe,heuteTag()];
 if(!auftragCache||!auftragCache.key.every((x,i)=>x===key[i]))auftragCache={key,s:M.auftragStand(a,{training:db.trainingSessionsV1??[],wuerfe},{...opts(),ohne:M.einwerfenIds(eigenePlaene()),setups:dartWechsel()})};
 return auftragCache.s;
}
function auftragKarte(){
 const s=auftragLage();if(!s)return '';const st=planStand(),n=st&&!st.program.pause&&st.naechste&&st.naechste.heute&&blockKey(st.naechste)===s.auftrag.key?st.naechste:null;
 return CA.auftragKarte(s,{block:n,tempo:M.tempo(db.trainingSessionsV1??[],opts())});
}
const blockKey=b=>{const s=M.createSession(b.mode,{id:'x',playerId:db.profile.id,startedAt:S.now(),options:b.options??{}});return M.uebungsMass(s,M.evaluate(s)).key;};
function planStand(p=aktuellerPlan()){if(!p)return null;const fortschritt=M.programProgress(p,db.trainingSessionsV1??[],opts()),heute=heuteTag();return {program:p,fortschritt,heute,naechste:M.naechsteAufgabe(fortschritt,heute),tempo:M.tempo(db.trainingSessionsV1??[],opts())};}
function coachKarte(){
 const st=planStand();if(st&&(st.naechste||st.program.pause))return CA.heuteKarte(st);
 const k=coachDaten(),v=M.empfehlungen(k)[0]??M.messaufgaben(k)[0]??null;if(v&&v.key===offenerAuftrag()?.key)return CA.planAngebot();
 return CA.ohnePlan(v,k);
}
const uebungsKarten=()=>CA.uebersicht(coachDaten(coachWochen),{wochen:coachWochen,alle:uebungenAlle});
const punkteKarte=s=>EA.punkte(M.punkteUebung(s,db.trainingSessionsV1??[]),s.mode);
const ganzeAuswertung=s=>{const {d,wuerfe}=auswertung(s);return '<details class="ea-ganz"><summary>Ganze Auswertung</summary><div class="bericht">'+punkteKarte(s)+EA.bilder(d,wuerfe)+EA.tendenz(d)+EA.felder(d)+EA.verlauf(d)+'</div></details>';};
function abschlussKarte(){
 if(!letzteEinheit)return '';const s=(db.trainingSessionsV1??[]).find(x=>x.id===letzteEinheit.id&&x.playerId===db.profile.id);if(!s)return '';
 const mass=M.uebungsMass(s,M.evaluate(s));if(!mass.nenner)return '';
 const ohne=new Set(M.einwerfenIds(eigenePlaene())),frueher=(db.trainingSessionsV1??[]).filter(x=>x.playerId===db.profile.id&&x.id!==s.id&&!ohne.has(x.id)&&Date.parse(x.endedAt)<Date.parse(s.endedAt)&&Date.parse(x.endedAt)>=Date.parse(s.endedAt)-28*864e5).map(x=>M.uebungsMass(x,M.evaluate(x))).filter(x=>x.key===mass.key&&x.nenner),n=frueher.reduce((a,x)=>a+x.nenner,0),st=planStand();
 return CA.abschluss({session:s,mass,vorher:n?(mass.einheit==='%'?100:1)*frueher.reduce((a,x)=>a+x.zaehler,0)/n:null,kennzahl:coachDaten().uebungen.find(u=>u.key===mass.key),naechste:st&&!st.program.pause?st.naechste:null,planGrund:letzteEinheit.planGrund,auftrag:auftragErgebnis(s,mass),karte:einheitKarte(s)+btn('tk-einheit:'+s.id,'Trefferbild auswerten','quiet')+ganzeAuswertung(s),heute:heuteTag()});
}
// Was die gerade beendete Einheit für den Auftrag bedeutet: Messwerte dieser einen Einheit, Stand seit dem Start, neuer oder beendeter Auftrag.
function auftragErgebnis(s,mass){
 const l=auftraege(),beendet=l.find(a=>a.id===letzteEinheit.beendet)??null,neu=l.find(a=>a.id===letzteEinheit.neu)??null,a=[offenerAuftrag(),beendet].find(a=>a&&a.key===mass.key&&a!==neu)??beendet;
 const offen=offenerAuftrag();if(!a&&!neu)return offen?{offen}:null;const punkte=a?coachWuerfe().filter(w=>w.sitzung===s.id&&w.ziel===a.ziel&&w.pos).map(w=>w.pos):[],b=punkte.length>=M.AUFTRAG_REGELN.minJeEinheit?M.streuung(punkte,a.ziel):null;
 return {offen,auftrag:a,beendet,neu,stand:a&&a.status==='offen'?auftragLage(a):null,einheit:b?{n:punkte.length,radius:b.radius,abstand:b.versatz?.abstand}:null};
}
const TAUSCH=()=>[...coachDaten().uebungen.map(u=>['k:'+u.key,u.titel]),...Object.keys(M.MODES).filter(m=>!['checkout-streak','checkout-sudden','catch-40','jdc-challenge',...M.DOPPELTE_UEBUNGEN].includes(m)).map(m=>['m:'+m,M.MODES[m]])];
function planUebung(v){const [art,x]=[v.slice(0,1),v.slice(2)];if(art==='k'){const u=coachDaten().uebungen.find(u=>u.key===x);if(!u)throw Error('Übung nicht gefunden');return u.start;}return {mode:x,options:{...M.createSession(x,{id:'x',playerId:db.profile.id,startedAt:S.now()}).config}};}
const planRechnen=p=>M.aktualisierePlan(p,{training:db.trainingSessionsV1??[],wuerfe:coachWuerfe(),programme:eigenePlaene().map(x=>x.id===p.id?p:x)},{playerId:p.playerId,asOf:S.now(),ziele:uebungsZiele(),setups:dartWechsel(),auftrag:offenerAuftrag(),gewichte:gewichtung()?.aktuell??null,erzwinge:true,activeBlockId:db.active?.programLink?.blockId??null}).program;
function planAendern(id,fn){const p=eigenePlaene().find(p=>p.id===id);if(!p)throw Error('Programm fehlt');const neu=fn(p);commit({...db,trainingPrograms:db.trainingPrograms.map(x=>x===p?neu:x)});return neu;}
const planMitBlock=id=>{const p=eigenePlaene().find(p=>p.sessions.some(s=>s.blocks.some(b=>b.id===id)));if(!p)throw Error('Übung nicht mehr im Plan. Bitte den aktuellen Plan ansehen.');return p;};
function training(){
 return header('Trainingscenter',Object.keys(M.MODES).length-M.DOPPELTE_UEBUNGEN.length+' Übungen · von Scoring bis Matchdart.')+abschlussKarte()+(db.active?card('Laufende Einheit',nav('active','Fortsetzen','primary')):'')+vormerkKarte()+auftragKarte()+coachKarte()+uebungsKarten()+'<details class="mehr-start section breit" data-merken="training-mehr"'+(pref('training-mehr',false)?' open':'')+'><summary>Trainingsleiter, Tagesplan und Langzeitauswertung</summary>'+formCoachPanel()+ladderPanel()+sequenceCard()+followupPanel()+dailyPanel()+longTrainingPanel()+weekPanel()+checkoutDiagnosisPanel()+targetPracticePanel()+card('Persönlicher Coach',`<div class="row"><label>Minuten<select id="coach-min">${choices([5,10,20,30,45,60].map(x=>[x,x]),20)}</select></label><label>Schwerpunkt<select id="coach-goal">${choices([['auto','Automatisch'],['balanced','Ausgewogen'],['scoring','Scoring'],['doubles','Doppel'],['checkout','Checkout'],['precision','Präzision']],'auto')}</select></label>${btn('plan','Plan erstellen','primary')}${btn('four-week','4-Wochen-Plan')}${btn('warmup','Aufwärmen')}${btn('matchprep','Matchvorbereitung')}</div>${coachPlan?'<p class="muted">'+esc(coachPlan.diagnosis?.skill??'')+'</p>':''}${coachPlan?coachPlan.blocks.map((b,i)=>`<div class="row between spacer"><div><b>${esc(M.MODES[b.mode])}</b><br><small>${esc(b.reason)} · ca. ${b.estimatedMinutes} Min.</small></div>${btn('block:'+i,'Start')}</div>`).join(''):''}${plan4?'<h3>Vier Wochen · '+plan4.plans.length+' Einheiten</h3>'+plan4.plans.map((p,i)=>'<details><summary>'+p.day+' · '+esc(p.phase)+' · '+p.estimatedMinutes+' Min.</summary>'+p.blocks.map((b,j)=>'<div class="row between spacer"><span>'+esc(M.MODES[b.mode])+'</span>'+btn('week-block:'+i+':'+j,'Start')+'</div>').join('')+'</details>').join(''):''}`)+card('Standardisierte Leistungstests',M.diagnosticComparison(db.trainingSessionsV1,opts()).map((p,i)=>'<div class="row between spacer"><div>'+esc(M.MODES[p.mode])+' <small>'+esc(p.options.target??'')+' · '+fmt(p.latest?.value)+' · Δ '+fmt(p.delta)+'</small></div>'+btn('diagnostic:'+i,'Test starten')+'</div>').join(''))+'</details>'+trainingGroups.map(([t,modes])=>`<h2 class="section">${t}</h2><div class="grid">${modes.map(m=>`<button class="tile" data-action="train-setup:${m}"><span class="accent">◎</span><b>${esc(M.MODES[m])}</b><small>Übung starten ›</small></button>`).join('')}</div>`).join('')+'<div id="training-config" class="section"></div>';
}
/* 0.27.1 AP05: Offener Schritt im Trainingsplan für diese Übung (erste Fundstelle, nicht verknüpft). */
function openPlanStep(mode){
 for(const p of (db.trainingPrograms??[]).filter(x=>x.playerId===db.profile.id)){
  for(const sess of p.sessions){for(const b of sess.blocks){if(b.mode===mode&&!p.links[b.id])return {program:p,block:b,day:sess.day};}}
 }
 return null;
}
const TRAINING_WAHL={wechsel:{name:'Ziel wechselt',werte:[['aufnahme','mit jeder Aufnahme'],['dart','mit jedem Dart']]},ring:{name:'Ziel',werte:[['triple','Triple'],['sektor','Ganze Zahl']]}};
const uebungsRegel=(mode,c=null)=>mode==='segment'&&c?'Alle Darts auf '+(typeof c.target==='number'?(c.target===25?'das Bull. Bull 25 und Bull 50 zählen als Treffer.':'die '+c.target+'. Single, Doppel und Triple zählen als Treffer.'):TK.feldText(c.target)+'.'):M.ADVANCED_INFO[mode]?.rules??M.UEBUNG_REGEL[mode]??'';
function configTraining(mode){
 const step=openPlanStep(mode);
 const stepNote=step?'<div class="notice">Passt zu deinem Trainingsplan (Termin '+esc(step.day)+'). <button data-action="plan-step:'+esc(step.program.id)+'|'+esc(step.block.id)+'">Als Plan-Schritt starten</button></div>':'';
 const s=M.createSession(mode,{id:'preview',playerId:db.profile.id,startedAt:S.now()});
 const fixed=['finish-170','finish-40','finish-32','pressure-9'].includes(mode);const options=Object.entries(mode==='catch-40'?{}:s.config).filter(([k])=>(!fixed||!['min','max'].includes(k))&&!(k==='target'&&/^100-/.test(mode))).map(([k,v])=>TRAINING_WAHL[k]?`<label>${esc(TRAINING_WAHL[k].name)}<select name="${k}">${choices(TRAINING_WAHL[k].werte,v)}</select></label>`:typeof v==='boolean'?`<label>${esc(k)}<select name="${k}"><option value="true" ${v?'selected':''}>Ja</option><option value="false" ${!v?'selected':''}>Nein</option></select></label>`:`<label>${esc(({limit:'Anzahl Darts',rounds:'Aufnahmen',target:'Ziel (z. B. D20)',min:'Rest von',max:'Rest bis',start:'Startrest',darts:'Darts je Aufgabe',attempts:'Aufgaben',pool:'Zielgruppe',targetScore:'Zielpunkte',tolerance:'Toleranz',threshold:'Mindestpunkte',step:'Zielschritt',goalPoints:'Punkteziel',hitsPerTarget:'Treffer je Ziel',segment:'Segment',streakGoal:'Serienziel',includeBull:'Bull einschließen',a:'Erste Zahl',b:'Zweite Zahl'})[k]??k)}<input name="${k}" value="${esc(v)}"></label>`).join('');
 $('#training-config').innerHTML=stepNote+card(M.MODES[mode],`<p>${esc(uebungsRegel(mode))}</p><form id="training-form" data-mode="${mode}"><div class="form">${options}</div>${s.config.limit&&(mode==='segment'||/^100-/.test(mode))?'<div class="row dartzahl" role="group" aria-label="Anzahl Darts">'+[30,60,100].map(n=>btn('dartzahl:'+n,n+' Darts','quiet','type="button"')).join('')+'</div>':''}<button class="primary full" type="submit">Training starten</button></form>`);$('#training-config').scrollIntoView({block:'center'});
}
function startTraining(mode,options={},link=null){active();
 if(/^100-/.test(mode)&&!link&&options.limit!=null&&options.limit!==100){options={target:+mode.slice(4),limit:options.limit};mode='segment';} // „60 Darts auf 20“: gleiche Aufgabe, andere Dartzahl
 adTrail=[];updateActive({kind:'training',...(link?{programLink:link}:{}),session:M.createSession(mode,{id:S.id(),playerId:db.profile.id,seed:S.seed(),startedAt:S.now(),options})});mult='S';go('active');}
const dartPts=h=>{try{return M.field(h).points;}catch(e){return 0;}};
function chunkRounds(hits){const out=[];for(let i=0;i<hits.length;i+=3)out.push(hits.slice(i,i+3));return out;}
function roundsList(rounds,title){
 if(!rounds.length)return '';
 return '<div class="rounds"><small class="muted">'+esc(title)+'</small>'+rounds.slice(-6).reverse().map((r,i)=>'<div class="round-row"><span>'+(rounds.length-i)+'.</span><span>'+r.map(esc).join(' · ')+'</span><b>'+r.reduce((n,h)=>n+dartPts(h),0)+'</b></div>').join('')+'</div>';
}
function trainingStatsCard(s){
 const hits=s.events.map(e=>e.hit),n=hits.length,sum=hits.reduce((x,h)=>x+dartPts(h),0);
 const all=(db.trainingSessionsV1??[]).filter(r=>r.playerId===s.playerId).flatMap(r=>(r.events??[]).map(e=>e.hit)),an=all.length+n,asum=all.reduce((x,h)=>x+dartPts(h),0)+sum;
 const avg=n?(3*sum/n).toFixed(1).replace('.',','):'–',avgAll=an?(3*asum/an).toFixed(1).replace('.',','):'–';
 return card('Dein Schnitt',`<div class="row between"><div><small>Ø diese Einheit (3 Darts)</small><div class="metric">${avg}</div></div><div><small>Ø gesamt (alle Trainings)</small><div class="metric">${avgAll}</div><small>${an} Darts</small></div></div>${roundsList(chunkRounds(hits),'Letzte Runden dieser Einheit (Darts · Summe)')}`);
}
const FIX_FIELDS=['MISS','SB','DB',...[1,2,3].flatMap(k=>Array.from({length:20},(_,i)=>'SDT'[k-1]+(i+1)))];
function adBadge(){
 if(!adOn&&!adMsg)return '';
 // Viele Würfe außerhalb der Scheibe: nur hinweisen, kalibriert wird in Autodarts.
 const ow=adOn?OW.outsideBoardWarning(adLog.slice(0,10).reverse()):{warn:false};
 const outWarn=ow.warn?'<div class="notice" role="status">'+ow.count+' von den letzten '+ow.of+' Würfen lagen außerhalb der Scheibe. Bitte die Kalibrierung in Autodarts prüfen.</div>':'';
 const weg=adOn&&adLive.reachable===false,bad=!adOn||weg||/nicht gebucht|noch nicht gespeichert|keine Position/i.test(adMsg);
 return outWarn+'<div class="row ad-badge" role="status"><span class="pill" style="'+(bad?'background:var(--bad);color:#fff':'')+'">Autodarts '+(!adOn?'getrennt':weg?'unterbrochen':bad?'Problem':'verbunden')+'</span><small class="muted">'+esc(adMsg)+'</small></div>';
}
// ---- Direkte Korrektur: angezeigten Dart antippen, neues Feld wählen, Folgen sehen, bestätigen ----
// Der Dialog liegt außerhalb der Seite. Neue Würfe zählen währenddessen weiter und die Vorschau rechnet mit ihnen neu.
let kor=null,korHtml='';
const korGruppen=[['S','Single'],['D','Doppel'],['T','Triple']];
function korrOeffnen(aktion,hit=null){
 if(ZUSCHAUER||bootError||!db.active)return;const d=KO.dartListe(db.active).find(x=>x.aktion===aktion);if(!d)throw Error('Diesen Dart gibt es nicht mehr.');
 clearTimeout(botTimer);kor={aktion,alt:d.hit,hit,ring:/^[SDT]\d/.test(hit??d.hit)?(hit??d.hit)[0]:'S',einheit:db.active.id??db.active.session.id,marke:KO.merkmal(db.active,aktion),hinweis:'',zurueck:'[data-action="wk:'+aktion+'"]'};korHtml='';korrZeigen();
}
function korrZu(){
 const wohin=kor?.zurueck,d=$('#korrektur');kor=null;korHtml='';if(d?.open)d.close?.();if(d)d.innerHTML='';
 (document.querySelector(wohin)??document.querySelector('#app .sp-wurf button'))?.focus?.();if(page==='active')render();else botPlanen();
}
function korrDialog(){
 const a=db.active,v=KO.vorschau(a,kor.aktion,kor.hit??kor.alt),d=v.dart,taste=(h,t,cls='')=>'<button type="button" data-action="kf:'+h+'" class="'+(kor.hit===h?'selected ':'')+cls+'" aria-pressed="'+(kor.hit===h)+'" aria-label="'+esc(KO.klarLang(h))+'"'+(h===kor.alt?' disabled':'')+'>'+esc(t)+'</button>';
 const geaendert=kor.hit!=null&&kor.hit!==kor.alt;
 const folge=!geaendert?'<p class="muted">Wähle das Feld, in dem der Dart wirklich steckt. Bis du bestätigst, ändert sich nichts.</p>':!v.ok?'<p class="error"><b>Nicht möglich.</b> '+esc(v.fehler)+'</p>':
  (v.reste.length?'<div class="kor-reste">'+v.reste.map(r=>'<div><small>'+(W.lage(a).art==='mode'?'Stand ':'Rest ')+esc(r.name)+'</small><div><span>'+esc(r.alt)+'</span> <i aria-label="wird zu">→</i> <b>'+esc(r.neu)+'</b></div></div>').join('')+'</div>':'')+'<ul class="kor-folgen">'+v.folgen.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul>';
 return '<h2 id="korr-titel">Dart korrigieren</h2><p class="kor-wo">'+esc(KO.ort(d))+'</p>'+(kor.hinweis?'<p class="notice" role="status">'+esc(kor.hinweis)+'</p>':'')+
  '<div class="kor-tausch" aria-live="polite"><div><small>Bisher</small><b>'+esc(KO.klar(kor.alt))+'</b></div><i aria-hidden="true">→</i><div class="'+(geaendert?'an':'')+'"><small>Neu</small><b>'+(geaendert?esc(KO.klar(kor.hit)):'–')+'</b></div></div>'+
  '<div class="kor-wahl"><small>Meistens gemeint</small><div class="kor-nah">'+KO.naheliegend(kor.alt).map(h=>taste(h,KO.klar(h))).join('')+'</div>'+
  '<div class="kor-ring" role="group" aria-label="Ring">'+korGruppen.map(([k,t])=>'<button type="button" data-action="kr:'+k+'" class="'+(kor.ring===k?'selected':'')+'" aria-pressed="'+(kor.ring===k)+'">'+t+'</button>').join('')+'</div>'+
  '<div class="kor-zahlen">'+Array.from({length:20},(_,i)=>taste(kor.ring+(i+1),String(i+1))).join('')+'</div><div class="kor-rest">'+taste('SB','Bull 25')+taste('DB','Bull 50')+taste('MISS','Fehlwurf')+'</div>'+
  '<label class="kor-tippen">Oder eintippen<input id="kor-text" autocomplete="off" placeholder="T20, D16, 25, 0" maxlength="10" value=""></label></div>'+
  '<div class="kor-vorschau" aria-live="polite">'+folge+'</div><div class="kor-knoepfe">'+btn('kor-ja',v.ok&&v.streicht&&geaendert?'Korrigieren und streichen':'Korrigieren','primary gross',geaendert&&v.ok?'':'disabled')+btn('kor-nein','Abbrechen','gross')+'</div>';
}
function korrZeigen(){
 const d=$('#korrektur');if(!kor||!d)return;const a=db.active;
 if(!a||(a.id??a.session.id)!==kor.einheit){korrZu();notice('Das Spiel ist inzwischen beendet. Es wurde nichts korrigiert.');return;}
 const m=KO.merkmal(a,kor.aktion),da=KO.dartListe(a).find(x=>x.aktion===kor.aktion);
 if(!da){korrZu();notice('Der Dart wurde inzwischen zurückgenommen. Es wurde nichts korrigiert.');return;}
 if(m!==kor.marke){kor.hinweis=da.hit!==kor.alt?'Der Dart wurde inzwischen in Autodarts geändert: '+KO.klar(kor.alt)+' → '+KO.klar(da.hit)+'.':'Inzwischen kam ein weiterer Wurf dazu. Die Vorschau rechnet ihn mit.';if(da.hit!==kor.alt){kor.alt=da.hit;if(kor.hit===da.hit)kor.hit=null;}kor.marke=m;}
 let h;try{h=korrDialog();}catch(e){korrZu();notice('Korrektur nicht möglich: '+e.message);return;}
 if(h!==korHtml){const el=document.activeElement,text=el?.id==='kor-text'?el.value:null,akt=el?.closest?.('#korrektur')?el.dataset?.action:null;korHtml=h;d.innerHTML=h;
  if(text!==null){const i=$('#kor-text');i.value=text;i.focus();}else if(akt)d.querySelector('[data-action="'+akt+'"]:not(:disabled)')?.focus();}
 if(!d.open){d.showModal?.();d.querySelector('.kor-nah button')?.focus?.();}
}
function korrWaehle(h){if(!kor)return;M.field(h);kor.hit=h;if(/^[SDT]\d/.test(h))kor.ring=h[0];korrZeigen();}
function korrBestaetigen(){
 if(!kor)return;const a=db.active;if(KO.merkmal(a,kor.aktion)!==kor.marke)return korrZeigen(); // Stand hat sich geändert: erst neue Folgen zeigen
 if(kor.hit==null||kor.hit===kor.alt)return;const v=KO.vorschau(a,kor.aktion,kor.hit);if(!v.ok)return korrZeigen();
 dlog('wurf-korrigiert',{von:kor.alt,zu:kor.hit,art:a.kind,gestrichen:v.streicht});
 const praxisId=praxisLaeuft()?PT.dartId(a,kor.aktion):null;updateActive(v.active);if(praxisId){praxisMerke(PT.korrigiert(pt,db.active,{id:praxisId,von:kor.alt,zu:kor.hit}));praxisZeigen();}const t=(v.dart.spieler?v.dart.spieler+': ':'')+KO.klar(v.dart.hit)+' zu '+KO.klar(kor.hit)+' korrigiert.';korrZu();notice(t);stilleAb=Date.now();
}
document.addEventListener('cancel',e=>{if(e.target.id==='korrektur'){e.preventDefault();korrZu();}},true);
// Der Browser meldet „close“ verspätet. Ist der Dialog inzwischen für den nächsten Dart offen, gilt die alte Meldung nicht mehr.
document.addEventListener('close',e=>{if(e.target.id==='korrektur'&&kor&&!e.target.open)korrZu();},true);
document.addEventListener('input',e=>{if(e.target.id!=='kor-text'||!kor)return;const h=KO.leseFeld(e.target.value);if(h&&h!==kor.alt)korrWaehle(h);});
document.addEventListener('keydown',e=>{if(!kor||e.target.id!=='kor-text'||e.key!=='Enter')return;e.preventDefault();const h=KO.leseFeld(e.target.value);if(h&&h===kor.hit)korrBestaetigen();else if(h)korrWaehle(h);});
function fixPanel(x){
 const list=KO.dartListe(x,12);if(!list.length)return '';
 const rows=list.map((q,i)=>'<tr'+(i&&list[i-1].zug!==q.zug?' class="neu"':'')+'>'+(q.spieler?'<td>'+esc(q.spieler)+'</td>':'')+(q.aufnahme?'<td>'+(q.leg?'Leg '+q.leg+', ':'')+'Aufnahme '+q.aufnahme+'</td>':'')+'<td>Dart '+q.dart+'</td><td><b>'+esc(KO.klar(q.hit))+'</b></td><td>'+btn('wk:'+q.aktion,'Ändern','quiet','aria-label="'+esc(KO.ort(q)+', '+KO.klar(q.hit)+', ändern')+'"')+'</td></tr>').join('');
 return '<details class="card"><summary>Würfe korrigieren</summary><p class="muted">Am schnellsten: den Dart oben im Spielstand antippen. Hier stehen auch ältere Würfe. Vor dem Bestätigen siehst du, was sich ändert.</p><table class="mini kor-liste">'+rows+'</table></details>';
}
function recentVisitsList(m,idx){
 const byVisit=new Map();for(const d of m.log)if(d.player===idx){const l=byVisit.get(d.visit)??[];l.push(d);byVisit.set(d.visit,l);}
 const rows=[...byVisit.values()].map(ds=>ds.map(d=>d.hit.label));
 return roundsList(rows,'Letzte Aufnahmen');
}
function chartsPanel(legs,chosen){
 const mine=legs.flatMap(l=>{const p=l.players.find(x=>x.playerId===chosen);return p?[{date:String(l.date??''),p}]:[];}).sort((x,y)=>x.date.localeCompare(y.date));
 const day=d=>d.slice(5,10).split('-').reverse().join('.');
 const f1=n=>n.toFixed(1).replace('.',','),pc=(n,t)=>t?(100*n/t).toFixed(1).replace('.',',')+' %':'–';
 const kpi=(l,v,s)=>'<div class="kpi"><small>'+esc(l)+'</small><b>'+esc(v)+'</b>'+(s?'<small>'+esc(s)+'</small>':'')+'</div>',kpis=a=>'<div class="kpis">'+a.join('')+'</div>';
 const tr=(db.trainingSessionsV1??[]).filter(r=>r.playerId===chosen);
 const tabs=[['avg','Average-Verlauf'],['scores','Aufnahmen'],['heat','Trefferbild'],['doubles','Doppelquoten'],['spread','Streuung'],['train','Training']];
 let body='';
 if(chartTab==='avg'){
  const pts=[];let cp=0,cd=0;
  mine.forEach(l=>{const vs=l.p.visits;if(vs.some(v=>v.dartsThrown==null))return;const pp=vs.reduce((n,v)=>n+v.scoredPoints,0),dd=vs.reduce((n,v)=>n+v.dartsThrown,0);if(!dd)return;cp+=pp;cd+=dd;pts.push({leg:3*pp/dd,run:3*cp/cd,date:l.date,won:l.p.won,darts:dd});});
  if(pts.length){
   const best=pts.reduce((x,y)=>y.leg>x.leg?y:x),worst=pts.reduce((x,y)=>y.leg<x.leg?y:x),last5=pts.slice(-5),l5=last5.reduce((n,p)=>n+p.leg,0)/last5.length,wins=pts.filter(p=>p.won).length,sd=Math.sqrt(pts.reduce((n,p)=>n+(p.leg-cp/cd*1)**2,0)/pts.length),prev5=pts.slice(-10,-5),trend=prev5.length?l5-prev5.reduce((n,p)=>n+p.leg,0)/prev5.length:null;
   body=kpis([kpi('Gesamt-Average',f1(3*cp/cd),pts.length+' Legs · '+cd+' Darts'),kpi('Bestes Leg',f1(best.leg),day(best.date)),kpi('Schwächstes Leg',f1(worst.leg),day(worst.date)),kpi('Letzte 5 Legs',f1(l5),trend==null?'noch kein Vergleich':(trend>=0?'+':'')+f1(trend)+' zu davor'),kpi('Legs gewonnen',wins+' / '+pts.length,pc(wins,pts.length))])+CH.lineChart({labels:pts.map(p=>day(p.date)),series:[{name:'Leg-Average',color:'var(--series-2)',dash:true,width:1.5,points:pts.map((p,i)=>({x:i,y:p.leg,tip:'Leg '+(i+1)+' · '+p.date.slice(0,10)+': Ø '+f1(p.leg)+' · '+p.darts+' Darts'+(p.won?' · gewonnen':' · verloren')}))},{name:'Gesamt-Average',color:'var(--accent)',points:pts.map((p,i)=>({x:i,y:p.run,tip:'Nach Leg '+(i+1)+': Gesamt-Ø '+f1(p.run)}))}]})+'<small class="muted">Jeder Punkt ist ein Leg. Fahre mit der Maus darüber für Details.</small>';
  }else body='<p class="muted">Noch keine Legs mit erfassten Darts. Spiele ein Match, dann erscheint hier dein Verlauf.</p>';
 }else if(chartTab==='scores'){
  const B=[['0',0,0],['1–19',1,19],['20–39',20,39],['40–59',40,59],['60–79',60,79],['80–99',80,99],['100–139',100,139],['140–179',140,179],['180',180,180]],cnt=B.map(()=>0);let total=0,sum=0,busts=0,hi=0;
  mine.forEach(l=>l.p.visits.forEach(v=>{const i=B.findIndex(b=>v.scoredPoints>=b[1]&&v.scoredPoints<=b[2]);if(i>=0){cnt[i]++;total++;sum+=v.scoredPoints;if(v.bust)busts++;hi=Math.max(hi,v.scoredPoints);}}));
  body=total?kpis([kpi('Aufnahmen',String(total)),kpi('Ø pro Aufnahme',f1(sum/total)),kpi('100+',String(cnt[6]+cnt[7]+cnt[8]),pc(cnt[6]+cnt[7]+cnt[8],total)),kpi('140+',String(cnt[7]+cnt[8]),pc(cnt[7]+cnt[8],total)),kpi('180er',String(cnt[8])),kpi('Bust',String(busts),pc(busts,total)),kpi('Höchste Aufnahme',String(hi))])+CH.barChart({bars:B.map((b,i)=>({label:b[0],value:cnt[i],tip:b[0]+' Punkte: '+cnt[i]+' Aufnahmen ('+pc(cnt[i],total)+')'}))})+'<small class="muted">Wie oft du welche Punktzahl pro Aufnahme wirfst.</small>':'<p class="muted">Noch keine Aufnahmen vorhanden.</p>';
 }else if(chartTab==='heat'){
  const counts={};
  mine.forEach(l=>l.p.visits.forEach(v=>(v.darts??[]).forEach(d=>{if(d?.hit)counts[d.hit]=(counts[d.hit]??0)+1;})));
  tr.forEach(r=>(r.events??[]).forEach(e=>{if(e?.hit)counts[e.hit]=(counts[e.hit]??0)+1;}));
  const tot=Object.values(counts).reduce((n,x)=>n+x,0),ring={S:0,D:0,T:0,B:0,M:0};
  Object.entries(counts).forEach(([k,n])=>{if(k==='MISS')ring.M+=n;else if(k==='SB'||k==='DB')ring.B+=n;else ring[k[0]]+=n;});
  const top=Object.entries(counts).filter(([k])=>k!=='MISS').sort((x,y)=>y[1]-x[1]).slice(0,8);
  body=tot?'<div class="chart-split">'+CH.boardHeat(counts)+'<div>'+kpis([kpi('Darts gesamt',String(tot)),kpi('Singles',pc(ring.S,tot),ring.S+' Darts'),kpi('Doubles',pc(ring.D,tot),ring.D+' Darts'),kpi('Triples',pc(ring.T,tot),ring.T+' Darts'),kpi('Bull',pc(ring.B,tot),ring.B+' Darts'),kpi('Fehlwürfe',pc(ring.M,tot),ring.M+' Darts')])+'<h3>Häufigste Felder</h3><table class="mini"><tr><th>Feld</th><th>Darts</th><th>Anteil</th></tr>'+top.map(([k,n])=>'<tr><td><b>'+esc(k)+'</b></td><td>'+n+'</td><td><span class="bar" style="width:'+Math.max(4,Math.round(120*n/top[0][1]))+'px"></span>'+pc(n,tot)+'</td></tr>').join('')+'</table></div></div><small class="muted">Wohin deine Darts gehen (Match-Darts mit Treffern und Training). Die Zahl im Feld ist die Anzahl Treffer; Mouseover zeigt Anzahl und Anteil.</small>':'<p class="muted">Noch keine Treffer erfasst.</p>';
 }else if(chartTab==='doubles'){
  const r=M.analyzeMisses({legs,trainings:tr,playerId:chosen,minAttempts:1}),ds=r.rows.filter(x=>/^D(?:[1-9]|1\d|20)$/.test(x.target)).sort((x,y)=>Number(x.target.slice(1))-Number(y.target.slice(1)));
  if(ds.length){
   const A=ds.reduce((n,x)=>n+x.attempts,0),H=ds.reduce((n,x)=>n+x.hits,0),ok=ds.filter(x=>x.attempts>=5),bst=ok.length?ok.reduce((x,y)=>y.rate>x.rate?y:x):null,wst=ok.length?ok.reduce((x,y)=>y.rate<x.rate?y:x):null;
   body=kpis([kpi('Versuche',String(A)),kpi('Treffer',String(H),pc(H,A)),kpi('Bestes Double',bst?bst.target+' · '+Math.round(bst.rate*100)+' %':'–',bst?bst.attempts+' Versuche':'ab 5 Versuchen'),kpi('Schwächstes Double',wst?wst.target+' · '+Math.round(wst.rate*100)+' %':'–',wst?wst.attempts+' Versuche':'ab 5 Versuchen')])+CH.barChart({max:100,unit:' %',bars:ds.map(x=>({label:x.target,value:Math.round(x.rate*100),tip:x.target+': '+x.hits+' von '+x.attempts+' ('+Math.round(x.rate*100)+' %)'+(x.tendency?' · meist '+M.MISS_LABEL[x.tendency]:'')}))})+'<small class="muted">Nur bestätigte Zielversuche: Übungen mit festem Ziel und Darts mit erfasstem Ziel.'+(r.chancen?' Dazu '+r.chancen+' Finishchancen ohne bekanntes Ziel, sie zählen nicht zur Quote.':'')+' Zeig auf einen Balken für Versuche und häufigsten Fehler.</small>';
  }else body='<p class="muted">Noch keine bestätigten Zielversuche auf ein Doppel.'+(r.chancen?' Es gibt '+r.chancen+' Finishchancen, aber das Ziel ist nicht bekannt.':'')+'</p>';
 }else if(chartTab==='spread'){
  const cut={all:0,today:Date.now()-Date.now()%86400000,'7':Date.now()-7*864e5,'30':Date.now()-30*864e5}[spreadRange]??0;
  const all=dartPos().filter(r=>!cut||Date.parse(r.at??0)>=cut),stats=M.spreadStats(all),sel=stats.find(s=>s.target===spreadTarget)??stats[0];
  const when=at=>at?new Date(at).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'ohne Zeit';
  const ctl='<div class="row spread-ctl"><label>Zeitraum<select id="spread-range">'+choices([['all','Alle'],['today','Heute'],['7','7 Tage'],['30','30 Tage']],spreadRange)+'</select></label><label>Ansicht<select id="spread-view">'+choices([['board','Ganzes Board'],['target','Abweichung vom Ziel']],spreadView)+'</select></label>'+(stats.length?'<label>Zielfeld<select id="spread-target">'+choices([['*','Alle Ziele'],...stats.map(s=>[s.target,s.target+' ('+s.n+' Darts)'])],spreadView==='board'&&spreadTarget==='*'?'*':sel.target)+'</select></label>':'')+'</div>';
  if(!stats.length)body=ctl+'<p class="muted">Noch keine Positionsdaten im gewählten Zeitraum. Sobald Autodarts oder die Kamera zeigt, wo der Dart steckt, erscheint hier jeder einzelne Dart (aus dem Training mit festem Ziel und eingeschaltetem Autodarts).</p>';
  else{
   const times=all.map(r=>Date.parse(r.at??0)||0),t0=Math.min(...times),t1=Math.max(...times,t0+1);
   const age=r=>((Date.parse(r.at??0)||t0)-t0)/(t1-t0||1);
   if(spreadView==='board'){
    const list=spreadTarget==='*'?all:all.filter(r=>r.t===sel.target),tg=spreadTarget==='*'?null:sel.target;
    const pts=list.map(r=>{const c=M.targetCenterMm(r.t),d=c?Math.round(Math.hypot(r.x-c.x,r.y-c.y)):0;return {x:r.x,y:r.y,hit:r.h===r.t,age:age(r),tip:'Ziel '+r.t+' · getroffen '+(r.h??'?')+' · '+when(r.at)+' · '+d+' mm vom Zielmittelpunkt (x '+Math.round(r.x)+' / y '+Math.round(r.y)+')'};});
    const hits=pts.filter(p=>p.hit).length;
    body=ctl+'<div class="chart-split">'+CH.boardDots({points:pts,target:tg})+'<div>'+kpis([kpi('Darts',String(pts.length)),kpi('Ziel getroffen',pc(hits,pts.length),hits+' Darts'),kpi('Ø Abstand',Math.round(pts.reduce((n,p)=>n+(M.targetCenterMm(list[pts.indexOf(p)].t)?Math.hypot(p.x-M.targetCenterMm(list[pts.indexOf(p)].t).x,p.y-M.targetCenterMm(list[pts.indexOf(p)].t).y):0),0)/Math.max(1,pts.length))+' mm')])+'<h3>Letzte Darts</h3><table class="mini"><tr><th>Zeit</th><th>Ziel</th><th>Getroffen</th><th>Abstand</th></tr>'+[...list].reverse().slice(0,10).map(r=>{const c=M.targetCenterMm(r.t);return '<tr><td>'+esc(when(r.at))+'</td><td>'+esc(r.t)+'</td><td><b>'+esc(r.h??'?')+'</b></td><td>'+(c?Math.round(Math.hypot(r.x-c.x,r.y-c.y))+' mm':'–')+'</td></tr>';}).join('')+'</table><small class="muted">Jeder Punkt ist ein Dart. Fahre mit der Maus darüber für Zeit, Ziel und Abstand.</small></div></div>';
   }else{
    const s2=spreadTarget==='*'?stats[0]:sel,pts=s2.points.map((p,i)=>({...p}));
    body=ctl+'<div class="chart-split">'+CH.scatterChart({points:s2.points,mean:{x:s2.meanX,y:s2.meanY},label:'Streuung '+s2.target})+'<div>'+kpis([kpi('Darts',String(s2.n)),kpi('Ø Abstand',Math.round(s2.meanDist)+' mm'),kpi('Streuung',Math.round(s2.sd)+' mm'),kpi('Versatz',Math.round(Math.hypot(s2.meanX,s2.meanY))+' mm',s2.text.replace(/^Im Schnitt /,'').split(' neben')[0])])+'<p>'+esc(s2.text)+(s2.enough?'':' (noch wenig Daten)')+'</p><div class="row">'+btn('practice-next:'+s2.target,'30 Darts üben')+btn('ad-inv',pref('adInvertY',false)?'Höhenachse: umgekehrt':'Höhenachse: normal','quiet')+'</div><small class="muted">Annahme: x nach rechts, y nach oben, Angaben in mm. Wirkt oben/unten vertauscht, die Höhenachse umkehren.</small></div></div>';
   }
  }
 }else{
  const days=[];const t0=new Date();for(let i=29;i>=0;i--){const d=new Date(t0);d.setDate(d.getDate()-i);days.push(d.toISOString().slice(0,10));}
  const per=Object.fromEntries(days.map(d=>[d,0]));tr.forEach(r=>{const d=String(r.startedAt??'').slice(0,10);if(d in per)per[d]+=(r.events??[]).length;});
  const total=days.reduce((n,d)=>n+per[d],0),act=days.filter(d=>per[d]>0).length,bd=days.reduce((x,y)=>per[y]>per[x]?y:x),sess=tr.filter(r=>days.includes(String(r.startedAt??'').slice(0,10))).length;
  body=total?kpis([kpi('Trainingsdarts',String(total),'letzte 30 Tage'),kpi('Einheiten',String(sess)),kpi('Aktive Tage',act+' / 30'),kpi('Ø je aktivem Tag',String(Math.round(total/act))),kpi('Bester Tag',String(per[bd]),bd.split('-').reverse().join('.'))])+CH.barChart({bars:days.map(d=>({label:d.slice(8)+'.'+d.slice(5,7),value:per[d],tip:d.split('-').reverse().join('.')+': '+per[d]+' Trainingsdarts'}))})+'<small class="muted">Trainingsdarts pro Tag, letzte 30 Tage.</small>':'<p class="muted">In den letzten 30 Tagen noch kein Training.</p>';
 }
 return card('Grafiken','<div class="row chart-tabs">'+tabs.map(([k,l])=>btn('chart-tab:'+k,l,k===chartTab?'primary':'quiet')).join('')+'</div>'+body);
}
// ---- Spielerkarte als Bild ----
function cardFacts(){
 const dataset=data(),p=M.dashboardModel(dataset,opts()).progress,x01=M.summarizeLegs(dataset.legs,{playerId:db.profile.id,excludeBots:true})[0]??null;
 const miss=M.analyzeMisses({legs:dataset.legs,trainings:db.trainingSessionsV1??[],playerId:db.profile.id,minAttempts:5});
 const dbl=miss.rows.filter(r=>/^D(?:[1-9]|1\d|20)$/.test(r.target)&&r.enough).sort((x,y)=>y.rate-x.rate)[0];
 const sp=M.spreadStats(dartPos(),{minN:5}),all=sp.reduce((n,s)=>n+s.n,0),dist=all?sp.reduce((n,s)=>n+s.meanDist*s.n,0)/all:null;
 return {name:db.profile.name,level:p.level,rank:p.rank,avg:x01?.average3??x01?.average3KnownSubset??null,f9:x01?.first9Average??null,co:x01?.checkoutDartPct??null,wins:x01?.wins??0,legs:x01?.legs??0,streak:p.streak?.current??0,best:p.streak?.longest??0,darts:p.trainingDarts,dbl:dbl?dbl.target+' ('+Math.round(dbl.rate*100)+' %)':'–',dist};
}
function cardSvg(f){
 const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||'#888';
 const bg=css('--bg'),panel=css('--panel'),line=css('--line'),tx=css('--text'),mu=css('--muted'),ac=css('--accent');
 const E2=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const fmtN=v=>v==null||!Number.isFinite(v)?'–':(Math.round(v*10)/10).toString().replace('.',',');
 const tiles=[['3-Dart-Average',fmtN(f.avg)],['First 9',fmtN(f.f9)],['Checkout-Quote',f.co==null?'–':Math.round(f.co)+' %'],['Legs gewonnen',f.wins+' / '+f.legs],['Lieblings-Double',f.dbl],['Streuung',f.dist==null?'–':Math.round(f.dist)+' mm'],['Serie',f.streak+' Tage'],['Beste Serie',f.best+' Tage']];
 const cells=tiles.map((t,i)=>{const x=60+(i%2)*500,y=470+Math.floor(i/2)*190;return '<rect x="'+x+'" y="'+y+'" width="460" height="160" rx="24" fill="'+panel+'" stroke="'+line+'"/><text x="'+(x+30)+'" y="'+(y+52)+'" font-size="28" fill="'+mu+'">'+E2(t[0])+'</text><text x="'+(x+30)+'" y="'+(y+118)+'" font-size="56" font-weight="700" fill="'+tx+'">'+E2(t[1])+'</text>';}).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350" font-family="system-ui,Segoe UI,Roboto,sans-serif"><rect width="1080" height="1350" fill="'+bg+'"/><g transform="translate(805 115) scale(1.25)"><circle cx="60" cy="60" r="50" fill="none" stroke="'+ac+'" stroke-width="4"/><circle cx="60" cy="60" r="34" fill="none" stroke="'+ac+'" stroke-width="3"/><circle cx="60" cy="60" r="12" fill="'+ac+'"/><g transform="translate(60 60) rotate(-45)"><polygon points="0,0 14,-4.5 14,4.5" fill="'+mu+'"/><rect x="13" y="-5" width="34" height="10" rx="3" fill="'+tx+'"/><rect x="46" y="-6" width="7" height="12" rx="2" fill="'+ac+'"/><rect x="52" y="-1.5" width="12" height="3" fill="'+mu+'"/><polygon points="62,0 74,-14 82,-14 76,0 82,14 74,14" fill="'+ac+'"/></g></g><circle cx="880" cy="190" r="28" fill="'+ac+'"/><text x="60" y="120" font-size="34" font-weight="700" fill="'+ac+'" letter-spacing="3">BULLSEYECLUB</text><text x="60" y="260" font-size="96" font-weight="800" fill="'+tx+'">'+E2(f.name.slice(0,18))+'</text><text x="60" y="330" font-size="40" fill="'+mu+'">Level '+f.level+' · '+E2(f.rank)+'</text><rect x="60" y="370" width="960" height="4" fill="'+line+'"/><text x="60" y="440" font-size="30" fill="'+mu+'">Meine Darts-Zahlen</text>'+cells+'<text x="60" y="1300" font-size="26" fill="'+mu+'">'+new Date().toLocaleDateString('de-DE')+' · '+f.darts+' Trainingsdarts</text></svg>';
}
async function cardPng(svg0){
 const svg=svg0??cardSvg(cardFacts()),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=1080;c.height=1350;c.getContext('2d').drawImage(img,0,0);return await new Promise(r=>c.toBlob(r,'image/png'));}
 finally{URL.revokeObjectURL(url);}
}
async function cardShare(svg0,fname='bullseyeclub-karte.png',title='Meine Darts-Zahlen'){
 try{const blob=await cardPng(svg0);if(!blob)throw Error('Bild konnte nicht erzeugt werden');
  const file=new File([blob],fname,{type:'image/png'});
  if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title});return;}
  const url=URL.createObjectURL(blob),el=document.createElement('a');el.href=url;el.download=fname;el.click();setTimeout(()=>URL.revokeObjectURL(url),4000);notice('Bild gespeichert.');
 }catch(e){if(e.name!=='AbortError')notice('Teilen nicht möglich: '+e.message);}
}
function profileCard(){
 let svg='';try{svg=cardSvg(cardFacts());}catch(e){return '';}
 return card('Deine Spielerkarte','<div class="pcard">'+svg+'</div><div class="row">'+btn('card-share','Als Bild teilen oder speichern','primary')+'</div><small class="muted">Das Bild enthält nur deine Zahlen, keinen Verlauf. Teilen öffnet das Teilen-Menü des Geräts.</small>');
}
// ---- CSV-Export (Excel, Semikolon, UTF-8 mit BOM) ----
function csvCell(v){const s=v==null?'':String(v);return /[";\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function dartsCsv(){
 const rows=[['Datum','Quelle','Übung','Ziel','Treffer','Punkte']];
 for(const r of (db.trainingSessionsV1??[]).filter(x=>x.playerId===db.profile.id))
  for(const e of r.events??[]){let p='';try{p=M.field(e.hit).points;}catch(err){}rows.push([String(r.startedAt).slice(0,19).replace('T',' '),'Training',r.mode,r.config?.target??'',e.hit,p]);}
 for(const l of dataset0().legs)for(const pl of l.players??[]){if(pl.playerId!==db.profile.id)continue;
  for(const v of pl.visits??[])for(const d of v.darts??[]){let p='';try{p=M.field(d.hit).points;}catch(err){}rows.push([String(l.date).slice(0,19).replace('T',' '),'X01','X01 '+(l.mode??''),d.target??'',d.hit??'',p]);}}
 return '\ufeff'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n');
}
const dataset0=()=>data();
function csvDownload(){
 const text=dartsCsv(),n=text.split('\r\n').length-1;
 if(!n){notice('Noch keine Würfe zum Exportieren.');return;}
 const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),el=document.createElement('a');el.href=url;el.download='bullseyeclub-wuerfe.csv';el.click();setTimeout(()=>URL.revokeObjectURL(url),4000);notice(n+' Würfe als CSV bereitgestellt (Excel: Semikolon-getrennt).');
}
function csvCard(){return card('Daten für Excel','<p class="muted">Alle deine Würfe (Training und X01) als Tabelle: Datum, Übung, Ziel, Treffer, Punkte.</p><div class="row">'+btn('csv-export','Würfe als CSV speichern')+'</div>');}
// ---- Wochenziele ----
const GOALKEY='bullseyeclub.goals';
const goalsGet=()=>{try{const g=JSON.parse(localStorage.getItem(GOALKEY)||'[]');return Array.isArray(g)?g.filter(x=>x&&x.id&&x.kind):[];}catch(e){return [];}};
const goalsSet=g=>{try{localStorage.setItem(GOALKEY,JSON.stringify(g.slice(0,12)));}catch(e){}};
function goalProgress(g,dataset){
 const now=Date.now(),wk=now-7*864e5,mo=now-30*864e5,me=db.profile.id;
 if(g.kind==='darts'){
  const n=(db.trainingSessionsV1??[]).filter(s=>s.playerId===me&&Date.parse(s.startedAt)>wk).reduce((s,r)=>s+(r.events?.length??0),0);
  return {text:n+' von '+g.value+' Trainingsdarts diese Woche',frac:n/g.value,label:'Trainingsdarts pro Woche: '+g.value};
 }
 if(g.kind==='avg'){
  const ls=dataset.legs.filter(l=>Date.parse(l.date)>mo),s=M.summarizeLegs(ls,{playerId:me,excludeBots:true})[0],v=s?.average3??s?.average3KnownSubset??null;
  return {text:v==null?'Noch keine X01-Legs in 30 Tagen':fmt(v)+' von '+g.value+' (30 Tage)',frac:v==null?0:v/g.value,label:'3-Dart-Average '+g.value};
 }
 const r=M.analyzeMisses({legs:dataset.legs.filter(l=>Date.parse(l.date)>wk),trainings:(db.trainingSessionsV1??[]).filter(s=>Date.parse(s.startedAt)>wk),playerId:me,minAttempts:1}),row=r.rows.find(x=>x.target===g.field);
 if(!row||row.attempts<3)return {text:'Noch zu wenige Würfe auf '+g.field+' (mind. 3 diese Woche)',frac:0,label:g.field+' treffen: '+g.value+' %'};
 return {text:Math.round(row.rate*100)+' % bei '+row.attempts+' Würfen (Ziel '+g.value+' %)',frac:row.rate*100/g.value,label:g.field+' treffen: '+g.value+' %'};
}
function goalsCard(){
 const dataset=data(),gs=goalsGet();
 const list=gs.map(g=>{const p=goalProgress(g,dataset),done=p.frac>=1;return '<div class="goal"><div class="row between"><b>'+esc(p.label)+'</b>'+(done?'<span class="ok">✓ erreicht</span>':'<small class="muted">'+Math.round(Math.min(1,p.frac)*100)+' %</small>')+btn('goal-del:'+g.id,'×','', 'aria-label="Ziel löschen" title="Ziel löschen"')+'</div>'+bar(Math.min(1,p.frac),1)+'<small class="muted">'+esc(p.text)+'</small></div>';}).join('');
 const fields=['D20','D16','D8','D10','D12','T20','T19','DB'];
 const form='<details'+(gs.length?'':' open')+'><summary>Ziel hinzufügen</summary><div class="row goal-form"><label>Art<select id="goal-kind"><option value="rate">Feld treffen (% pro Woche)</option><option value="darts">Trainingsdarts pro Woche</option><option value="avg">3-Dart-Average (30 Tage)</option></select></label><label>Feld (nur bei „Feld treffen“)<select id="goal-field">'+choices(fields.map(f=>[f,f]),'D20')+'</select></label><label>Zielwert<input id="goal-val" type="number" inputmode="numeric" min="1" max="1000" value="40"></label>'+btn('goal-add','Ziel speichern','primary')+'</div><small class="muted">Feld: Prozent der Würfe, die treffen (zum Beispiel 40). Darts: Anzahl pro Woche. Average: zum Beispiel 50.</small></details>';
 return card('Wochenziele',(list||'<p class="muted">Setze dir ein Ziel, zum Beispiel „D16 treffen: 40 %“. Der Fortschritt zählt die letzten 7 Tage.</p>')+form);
}
// ---- Matchbericht als Bild ----
function reportSvg(){
 const list=M.reviewMatches(data().matches,db.profile.id),sel=list.find(x=>x.match.matchId===reviewMatchId)??list[0];if(!sel)return null;
 const r=M.matchReview(data().matches,{matchId:sel.match.matchId,playerId:db.profile.id}),s=r.stats,o=r.opponents[0];
 const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||'#888';
 const bg=css('--bg'),panel=css('--panel'),line=css('--line'),tx=css('--text'),mu=css('--muted'),ac=css('--accent');
 const E2=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const f1=v=>v==null||!Number.isFinite(v)?'–':(Math.round(v*10)/10).toString().replace('.',','),won=sel.match.winnerId===db.profile.id;
 const tiles=[['Average',f1(s.average3??s.average3KnownSubset)],['First 9',f1(s.first9Average)],['Checkout-Aufnahmen',s.finishableVisitWins+' / '+s.finishableVisits],['Höchste Aufnahme',s.highVisit?.points??s.highVisit??'–'],['180er',s.n180??0],['Busts',s.busts??0]];
 const cells=tiles.map((t,i)=>{const x=60+(i%2)*500,y=560+Math.floor(i/2)*190;return '<rect x="'+x+'" y="'+y+'" width="460" height="160" rx="24" fill="'+panel+'" stroke="'+line+'"/><text x="'+(x+30)+'" y="'+(y+52)+'" font-size="28" fill="'+mu+'">'+E2(t[0])+'</text><text x="'+(x+30)+'" y="'+(y+118)+'" font-size="56" font-weight="700" fill="'+tx+'">'+E2(t[1])+'</text>';}).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350" font-family="system-ui,Segoe UI,Roboto,sans-serif"><rect width="1080" height="1350" fill="'+bg+'"/><text x="60" y="110" font-size="34" font-weight="700" fill="'+ac+'" letter-spacing="3">BULLSEYECLUB · MATCHBERICHT</text><text x="60" y="190" font-size="32" fill="'+mu+'">'+E2(sel.match.date.slice(0,10).split('-').reverse().join('.'))+' · '+E2(sel.match.mode)+'</text><text x="60" y="330" font-size="84" font-weight="800" fill="'+tx+'">'+E2(String(db.profile.name).slice(0,12))+'</text><text x="60" y="410" font-size="44" fill="'+mu+'">gegen '+E2(String(o?.name??'–').slice(0,22))+'</text><text x="1020" y="400" text-anchor="end" font-size="150" font-weight="800" fill="'+(won?ac:tx)+'">'+s.wins+' : '+(o?.wins??0)+'</text><text x="1020" y="460" text-anchor="end" font-size="40" font-weight="700" fill="'+(won?ac:mu)+'">'+(won?'SIEG':'NIEDERLAGE')+'</text><rect x="60" y="490" width="960" height="4" fill="'+line+'"/>'+cells+'<text x="60" y="1300" font-size="26" fill="'+mu+'">Erstellt mit BullseyeClub</text></svg>';
}
// ---- Spieler-Vergleich ----
let cmpPlayer='';
function cmpCard(rows,people,chosen){
 const others=people.filter(p=>p.id!==chosen);if(!others.length)return '';
 const other=others.find(p=>p.id===cmpPlayer)??others[0],A=rows.find(x=>x.playerId===chosen),B=rows.find(x=>x.playerId===other.id),nameA=(people.find(p=>p.id===chosen)?.name)??'Du';
 const defs=[['Average','average3',1,1],['First 9','first9Average',1,1],['Checkout-Darts %','checkoutDartPct',1,1],['Doppel-Treffer %','doubleTargetPct',1,1],['Finish-Aufnahmen %','checkoutVisitPct',1,1],['Legs gewonnen %','legWinPct',1,1],['180er','n180',0,1],['Legs gespielt','legs',0,0]];
 const tr=defs.map(([t,k,d,cmp])=>{const x=A?.[k],y=B?.[k],better=cmp&&x!=null&&y!=null&&x!==y?(x>y?'a':'b'):'';const c=v=>v==null?'–':fmt(v,d);return '<tr><td>'+esc(t)+'</td><td class="'+(better==='a'?'win':'')+'">'+c(x)+'</td><td class="'+(better==='b'?'win':'')+'">'+c(y)+'</td></tr>';}).join('');
 return card('Spieler-Vergleich','<label>Vergleichen mit<select id="cmp-player">'+choices(others.map(p=>[p.id,p.name]),other.id)+'</select></label><div class="scroll"><table class="cmp"><tr><th>Wert</th><th>'+esc(nameA)+'</th><th>'+esc(other.name)+'</th></tr>'+tr+'</table></div><small class="muted">Grün = besserer Wert. Nur Legs, in denen beide gegen Menschen oder Computer gespielt haben, zählen so, wie sie in der Statistik stehen (Computer sind ausgeschlossen).</small>');
}
// ---- Finish-Schwächen ----
const weakFinish=()=>{try{return M.finishWeakness(data().matches,{playerId:db.profile.id});}catch(e){return {matchesUsed:0,doubles:[],rests:[],enough:false};}};
function finishCard(){
 const w=weakFinish();
 if(!w.enough)return card('Deine Finish-Schwächen','<p class="muted">Sobald du ein paar Double-Out-Matches gespielt hast (mindestens drei Versuche auf ein Double oder einen Rest), zeigt die App hier, woran du beim Beenden am häufigsten scheiterst, und startet die passende Übung.</p>');
 const row=x=>'<div class="row between"><span><b>'+(x.kind==='double'?esc(x.key):'Rest '+esc(String(x.key)))+'</b> <small class="muted">'+x.successes+' von '+x.opportunities+' ('+Math.round(x.pct)+' %)</small></span>'+btn('finish-train:'+x.kind+':'+x.key,'Üben')+'</div>';
 const first=[...w.doubles,...w.rests].sort((p,q)=>p.pct-q.pct)[0];
 return card('Deine Finish-Schwächen','<p class="muted">Aus deinen letzten '+w.matchesUsed+' Double-Out-Matches. Gezählt sind Finishchancen: Darts, mit denen das Leg zu Ende gewesen wäre. Ob du auf dieses Feld gezielt hast, ist nicht bekannt.</p>'+(w.doubles.length?'<h3>Doubles</h3>'+w.doubles.map(row).join(''):'')+(w.rests.length?'<h3>Restzahlen</h3>'+w.rests.map(row).join(''):'')+'<div class="row">'+btn('finish-train:'+first.kind+':'+first.key,'Schwächstes zuerst üben','primary')+'</div>');
}
function weekCard(legs,playerId){
 const r=M.weeklyReview({legs,trainings:db.trainingSessionsV1??[],playerId,now:Date.now()}),pc=x=>Math.round(x*100)+' %';
 if(!r.thisWeek.attempts&&!r.lastWeek.attempts)return card('Wochen-Rückblick','<p class="muted">Noch keine Würfe mit bekanntem Zielfeld in den letzten 14 Tagen. Trainiere mit festem Ziel, dann siehst du hier, was besser oder schlechter wurde.</p>');
 const line=x=>'<li><b>'+esc(x.target)+'</b>: '+pc(x.before)+' → '+pc(x.now)+' <small class="muted">('+(x.diff>0?'+':'')+Math.round(x.diff*100)+' Punkte, '+x.attemptsNow+' / '+x.attemptsBefore+' Versuche)</small></li>';
 return card('Wochen-Rückblick · letzte 7 Tage gegen die Woche davor',
  '<div class="kpis"><div class="kpi"><small>Diese Woche</small><b>'+(r.thisWeek.attempts?pc(r.thisWeek.rate):'–')+'</b><small>'+r.thisWeek.attempts+' Würfe auf ein Ziel</small></div><div class="kpi"><small>Woche davor</small><b>'+(r.lastWeek.attempts?pc(r.lastWeek.rate):'–')+'</b><small>'+r.lastWeek.attempts+' Würfe</small></div></div>'+
  (r.enough?(r.improved.length?'<h3>Besser geworden</h3><ul>'+r.improved.map(line).join('')+'</ul>':'')+(r.worse.length?'<h3>Schlechter geworden</h3><ul>'+r.worse.map(line).join('')+'</ul>'+btn('practice-next:'+r.worse[0].target,'Jetzt '+r.worse[0].target+' üben','primary'):'')+(!r.improved.length&&!r.worse.length?'<p class="muted">Keine deutlichen Veränderungen ('+r.stable+' Felder verglichen).</p>':''):'<p class="muted">Für einen Vergleich brauchst du in beiden Wochen mindestens ein paar Würfe auf ein Ziel.</p>'));
}
function missPanel(legs,chosen){
 const r=M.analyzeMisses({legs,trainings:db.trainingSessionsV1??[],playerId:chosen});
 if(!r.totalAttempts)return card('Fehlwurf-Analyse','<p class="muted">Noch keine Würfe mit bekanntem Zielfeld. Die Analyse nutzt Übungen mit festem Ziel und Match-Darts mit erfasstem Ziel.'+(r.chancen?' '+r.chancen+' Finishchancen aus Matches zählen nicht, weil das Ziel nicht bekannt ist.':'')+'</p>');
 const lab=M.MISS_LABEL;
 const rows=r.rows.filter(x=>x.enough).sort((p,q)=>p.rate-q.rate).slice(0,8);
 let h='<p class="muted">Ausgewertet: '+r.totalAttempts+' bestätigte Zielversuche, Trefferquote '+Math.round(100*r.overallRate)+' %. Ab '+r.minAttempts+' Versuchen je Feld.'+(r.chancen?' '+r.chancen+' Finishchancen ohne bekanntes Ziel zählen nicht mit.':'')+'</p>';
 if(rows.length)h+='<table><tr><th>Ziel</th><th>Quote</th><th>Versuche</th><th>Häufigster Fehler</th><th></th></tr>'+rows.map(x=>'<tr><td><b>'+esc(x.target)+'</b></td><td>'+Math.round(x.rate*100)+' %</td><td>'+x.attempts+'</td><td>'+(x.tendency?esc(lab[x.tendency]):'verteilt')+'</td><td>'+btn('practice-next:'+x.target,'Üben','quiet')+'</td></tr>').join('')+'</table>';
 else h+='<p>Noch zu wenig Würfe pro Feld für eine Aussage.</p>';
 if(r.suggestions.length)h+='<h3>Verbesserungen</h3><ul>'+r.suggestions.map(s=>'<li>'+esc(s.text)+'</li>').join('')+'</ul><small class="muted">Faustregeln aus Zählungen, keine Messung der Wurfbewegung. Genauer wird es mit Positionsdaten aus Kamera oder Autodarts.</small>';
 return card('Fehlwurf-Analyse',h);
}
// Training: läuft Autodarts, zeigt die Ansicht zuerst Würfe, Trefferkarte und Schnitt; die manuelle Eingabe ist eingeklappt.
// Läuft Autodarts nicht, kommt eine klare Meldung mit Startknopf. Freies Segmenttraining zeigt zusätzlich den Treffer-Zähler.
function trainingTail(a,s,r){
 const letzter=esc(s.events.at(-1)?.hit??'–');
 if(r.done)return card('Training beendet',`<p>${r.darts} Darts · Score ${r.score}</p><div class="row">${btn('finish-training','Training speichern','primary')}${a.geplant?btn('weiterwerfen','Doch bis '+a.geplant.config.limit+' weiterwerfen'):''}${btn('undo','Korrigieren')}</div>`);
 const korr=card('Korrigieren','<div class="row">'+btn('undo','Letzten Wurf korrigieren','primary')+'</div><small class="muted">Nur bis zum nächsten Dart möglich.</small>');
 if(adOn){
  const board=s.events.length?einheitKarte(s,{gross:true}):'<p class="muted">Warte auf den ersten Wurf mit Position.</p>';
  const ansicht=card('Autodarts wird verwendet','<p><b>Die Würfe kommen automatisch von Autodarts.</b> Eingeben musst du nur zum Korrigieren.</p>'+board+adLogHtml(adTrail.slice(-12).reverse()));
  const manuell=card('Manuelle Eingabe','<details><summary>Manuell eingeben öffnen</summary>'+keypad()+'</details>');
  return ansicht+trainingStatsCard(s)+korr+manuell;
 }
 const offline=card('Autodarts läuft nicht','<p><b>Ohne Autodarts gibst du die Würfe von Hand ein.</b> Starte Autodarts, dann kommen die Würfe automatisch an.</p><div class="row">'+btn('ad-app-start','Autodarts starten','primary')+btn('ad-on','Autodarts einschalten')+'</div>');
 return offline+card('Treffer eingeben',keypad()+`<small>Letzter Treffer: ${letzter}</small>`)+trainingStatsCard(s)+adPanel(a);
}
// Titel der Challenge folgt der eingestellten Schwelle (Trainingsleiter startet 30+, 45+ … ).
const sessionTitle=s=>M.uebungsName(s.mode,s.config);
function trainingView(a){
 const s=a.session,r=M.evaluate(s),t=spielTeile(a,{titel:sessionTitle(s)});if(a.einwerfen)return einwerfenAnsicht(a,t);
 const zusatz=(a.followupLink?'<p class="muted">Match-Nachtraining · '+followupLabels[a.followupLink.phase]+'</p>':'')+(r.targetScore!=null?'<p>Zielpunkte je Aufnahme: '+r.targetScore+'</p>':'')+(r.goalPoints!=null?'<p>Punkteziel: '+r.goalPoints+'</p>':'')+(r.requiredTargetHits!=null?'<p>Treffer am Ziel: '+r.targetHits+'/'+r.requiredTargetHits+'</p>':'')+(r.dartsLeft!=null&&!r.done?'<p>Darts übrig: '+r.dartsLeft+'</p>':''),auf=offenerAuftrag(),mitAuftrag=auf&&!r.done&&M.uebungsMass(s,r).key===auf.key;
 const vor=(mitAuftrag?CA.auftragLaeuft(auf):'')+(zusatz?card('',zusatz):'');
 if(r.done){
  if(ZUSCHAUER)return seite(t);const {d,wuerfe}=auswertung(s);
  return seite(t,{unten:vor+punkteKarte(s)+EA.bilder(d,wuerfe)+EA.verlauf(d),neben:trainingTail(a,s,r)+EA.tendenz(d)+EA.felder(d)+trainingStatsCard(s)});
 }
 const regel=r.darts?'':card('So geht’s','<p>'+esc(uebungsRegel(s.mode,s.config))+'</p>'),analyse=()=>{if(!r.darts)return trainingTail(a,s,r);const {d,wuerfe}=auswertung(s);return (adOn?'':card('Treffer eingeben',keypad()))+EA.bilder(d,wuerfe)+EA.tendenz(d)+EA.felder(d)+trainingStatsCard(s);};
 return seite(fragtEinwerfen(a,r)?{...t,stand:einwurfFrage(r)+t.stand}:t,{unten:vor+regel,neben:trainingTail(a,s,r)+fixPanel(a),analyse:t.ansicht==='analyse'&&!ZUSCHAUER?analyse():'',extra:kuerzbar(a)&&r.darts>=9?'<div class="row">'+btn('frueher-beenden','Hier aufhören und '+r.darts+' Darts werten','quiet')+'</div>':''});
}
let knowTag='all',knowQ='';
function knowCard(k){return '<article class="know"><small class="muted">'+esc(KN.TAGS[k.tag])+'</small><h3>'+esc(k.t)+'</h3><p><b>'+esc(k.s)+'</b></p><p class="muted">'+esc(k.x)+'</p></article>';}
function know(){
 const q=knowQ.trim().toLowerCase(),list=KN.KNOW.filter(k=>(knowTag==='all'||k.tag===knowTag)&&(!q||(k.t+' '+k.s+' '+k.x).toLowerCase().includes(q))),t=KN.todayItem();
 return header('Nice to know','Dart-Begriffe, Spitznamen und Fakten. Zum Nachschlagen und Staunen.')+
 card('Begriff des Tages',knowCard(t))+
 card('',`<div class="row know-ctl"><label>Suchen<input id="know-q" value="${esc(knowQ)}" placeholder="z. B. 170, Mad House, Shanghai" autocomplete="off"></label><label>Thema<select id="know-tag">${choices([['all','Alle Themen'],...Object.entries(KN.TAGS)],knowTag)}</select></label></div><small class="muted">${list.length} von ${KN.KNOW.length} Einträgen</small>`)+
 (list.length?'<div class="know-grid">'+list.map(knowCard).join('')+'</div>':card('Nichts gefunden','<p class="muted">Anderes Wort oder anderes Thema probieren.</p>'))+
 '<p class="muted">'+esc(KN.SOURCE_NOTE)+'</p>';
}
function pickQuestion(){question=M.reviewQueue(db.academyAnswersV1,{...opts(),lesson,limit:1,scope:'all'})[0]??null;answerFeedback=null;}
// 0.27.1 AP03: Fehlwurftraining. Zustand nur im Speicher; Engine-Restwege aus missAlternatives.
let drill=null;
function drillStart(){
 const remaining=41+Math.floor(Math.random()*130);
 const alts=CPRO.missAlternatives({remaining,dartsLeft:3,planned:{label:'T20'},rule:'double',profile:'pro'});
 const cases=CD.drillCases(alts);
 drill={remaining,item:cases[Math.floor(Math.random()*cases.length)],last:null};
}
function drillAnswer(a){
 if(!drill||drill.last)return;
 const r=CD.checkDrillAnswer(drill.item,a);
 drill.last=r;
 const rec={id:S.id(),playerId:db.profile.id,remaining:drill.remaining,label:drill.item.label,outcome:drill.item.outcome,expected:String(r.expected),answer:String(a??'').trim().toUpperCase().slice(0,12),correct:r.correct,answeredAt:S.now()};
 commit({...db,drillResultsV1:[...(db.drillResultsV1??[]),rec]});
}
function drillCard(){
 const hist=(db.drillResultsV1??[]).map(x=>({correct:x.correct}));
 const score=hist.length?`<small>${CD.drillScore(hist).correct} von ${hist.length} richtig (gespeichert)</small>`:'';
 if(!drill)return card('Fehlwurf-Übung',`<p class="muted">Der Dart hat das Ziel verfehlt. Wie geht es mit dem nächsten Dart weiter?</p>${score}<button class="primary" data-action="drill-new">Übung starten</button>`);
 const it=drill.item,after=it.remainingAfter==null?'Bust':it.remainingAfter;
 const text=`<p>Der Dart war <b>${esc(it.label)}</b> (Rest vorher ${drill.remaining}). Restwert danach: <b>${esc(String(after))}</b>.</p>`;
 if(drill.last){const l=drill.last;return card('Fehlwurf-Übung',text+`<p>${l.correct?'Richtig.':'Falsch. Erwartet: '+esc(String(l.expected))+(l.route?.length?' ('+esc(l.route.join(' '))+')':'')}</p>${score}<button class="primary" data-action="drill-new">Nächste Übung</button>`);}
 return card('Fehlwurf-Übung',text+`<p>Welcher Dart kommt als Nächstes? (z. B. T20, D16, fertig, bust oder kein)</p><form id="drill-form"><label>Nächster Dart<input name="answer" autocomplete="off" required></label><button class="primary">Prüfen</button></form>`);
}
function answer(a){if(!question||answerFeedback)return;const e=M.recordAnswer({id:S.id(),playerId:db.profile.id,questionId:question.id,answer:a,answeredAt:S.now()});commit(M.appendAcademyAnswer(db,e));answerFeedback=M.checkAnswer(question.id,a);render();window.scrollTo(0,document.body.scrollHeight);}
function referenceCard(legs,chosen){
 const r=M.referenceComparison(legs,{...opts(),playerId:chosen,mode:reportMode==='all'?undefined:+reportMode},reportDays);
 const word={besser:'besser',schlechter:'schlechter','im Rahmen':'im Rahmen','zu wenig Daten':'zu wenig Daten'};
 return card('Vergleich mit den '+r.referenceDays+' Tagen davor','<p class="muted">Abweichung zum eigenen Niveau davor. Ab 30 Darts je Zeitraum, sonst „zu wenig Daten“.</p><div class="scroll"><table><thead><tr><th>Kennzahl</th><th>Zeitraum</th><th>Vorher</th><th>Abweichung</th><th>Einordnung</th></tr></thead><tbody>'+r.rows.map(x=>'<tr><td>'+esc(x.label)+'</td><td>'+(x.current==null?'–':fmt(x.current))+'</td><td>'+(x.reference==null?'–':fmt(x.reference))+'</td><td>'+(x.delta==null?'–':(x.delta>0?'+':'')+fmt(x.delta))+'</td><td>'+esc(word[x.status]??x.status)+'</td></tr>').join('')+'</tbody></table></div>');
}
function performancePanel(legs,chosen,people){
 const pOpts={...opts(),playerId:chosen,mode:reportMode==='all'?undefined:+reportMode};
 const r=M.playerReport(data(),{...pOpts,days:reportDays}),p=r.performance,m=p.metrics,head=duelOpponent&&duelOpponent!==chosen?M.headToHead(legs,{...pOpts,fromDay:r.from,toDay:r.to,opponentId:duelOpponent}):null;
 const opposite=people.filter(x=>x.id!==chosen),f=p.heatmap.fields.filter(x=>x.field!=='MISS'),maxHit=Math.max(1,...f.map(x=>x.hitCount));
 const fmtMetric=x=>x.value==null?'–':x.unit==='pct'?pct(x.value):x.unit==='count'?fmt(x.value,0):fmt(x.value);
 const mot=M.motivationModel(data(),{...opts(),playerId:chosen}),recent=legs.filter(l=>l.players.some(p=>p.playerId===chosen)).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))[0],lastMatch=recent?M.matchReport(legs,{...opts(),matchId:recent.matchId}).players.find(x=>x.playerId===chosen):null,lastTraining=M.completedTraining(db.trainingSessionsV1,{...opts(),playerId:chosen}).at(-1);
 return card('Performance Center',`<div class="form"><label>Zeitraum<select id="report-days">${choices([7,30,90,365].map(n=>[n,n+' Tage']),reportDays)}</select></label><label>Spielmodus<select id="report-mode">${choices([['all','Alle Modi'],...E.X01_MODES.map(n=>[n,n])],reportMode)}</select></label></div><div class="grid">${metric('Average',fmt(m.average3.value),'Δ '+fmt(r.delta.average3))}${metric('Scoring-Average',fmt(m.scoringAverage.value),'Rest über Max-Finish')}${metric('Streuung volle Aufnahmen',fmt(m.fullVisitSD.value),'Punkte, '+m.fullVisits.value+' Aufnahmen')}</div><p>Matches: ${r.matchOutcomes.finishedMatches} · Siege: ${r.matchOutcomes.matchWins} · Wettkampf-Siegquote: ${pct(r.matchOutcomes.competitiveWinPct)}</p><p class="muted">${p.selectedLegIds.length} Legs · fehlende Daten als – · Nur gutgeschriebene Punkte.</p>${btn('report-export','Bericht sichern')}<details><summary>Alle ${Object.keys(m).length} Kennzahlen</summary><div class="scroll"><table><tr><th>Messwert</th><th>Wert</th><th>N / Abdeckung</th></tr>${Object.values(m).map(x=>'<tr><td>'+esc(x.label)+'</td><td>'+fmtMetric(x)+'</td><td>'+(x.sample==null?'–':x.sample)+(x.coverage==null?'':' / '+pct(x.coverage))+'</td></tr>').join('')}</table></div></details>`)+
 card('Average-Verlauf',r.timeline.length?'<div class="scroll"><table><tr><th>Periode</th><th>Average</th><th>Legs / Darts</th></tr>'+r.timeline.map(x=>'<tr><td>'+x.day+'</td><td>'+fmt(x.average3)+'</td><td>'+x.legs+' / '+x.knownDarts+'</td></tr>').join('')+'</table></div>':'<p class="muted">Noch keine auswertbaren Spiele im Zeitraum.</p>')+
 card('Feldbezogene Trefferkarte',`<p class="muted">Zahl = beobachtete Treffer; Intensität relativ zum häufigsten Feld. Keine exakten Wurfkoordinaten.</p><div class="field-grid">${f.map(x=>'<div class="field-cell" style="--intensity:'+x.hitCount/maxHit+'" title="'+esc(x.field)+'"><b>'+esc(x.field)+'</b><small>'+x.hitCount+'</small></div>').join('')}</div><p>Fehlwürfe: ${p.heatmap.fields.find(x=>x.field==='MISS').hitCount} · bekannte Ziele: ${p.heatmap.aimKnown}</p><details><summary>Zielabweichungen</summary><table><tr><th>Ziel</th><th>Treffer / Versuche</th><th>Falscher Ring / Nachbar</th></tr>${f.filter(x=>x.aimAttempts).map(x=>'<tr><td>'+esc(x.field)+'</td><td>'+x.aimHits+' / '+x.aimAttempts+'</td><td>'+x.sameSegmentMisses+' / '+x.neighborMisses+'</td></tr>').join('')}</table></details>`)+
 card('Checkout nach Restbereichen','<table><tr><th>Rest</th><th>Erfolge / Aufnahmen</th><th>Quote</th></tr>'+p.checkoutBrackets.map(x=>'<tr><td>'+x.from+'–'+x.to+'</td><td>'+x.successes+' / '+x.attempts+'</td><td>'+pct(x.pct)+'</td></tr>').join('')+'</table>')+
 card('Head-to-Head',`<label>Gegner<select id="duel-opponent">${choices([['','Auswählen'],...opposite.map(x=>[x.id,x.name])],duelOpponent)}</select></label>${head?'<p>'+head.legs+' direkte Legs · '+head.myWins+' Siege · '+head.opponentWins+' Niederlagen · '+pct(head.myWinPct)+'</p>':'<p class="muted">Direkte Zweier-Legs, keine künstliche Matchwertung.</p>'}`)+
 card('Trainingsbericht & Coach',`<p>${r.training.sessions} Einheiten · ${r.training.darts} Darts · Trainings-Scoring Ø ${fmt(r.training.scoringAverage)}</p><details><summary>Druckübungen (Training)</summary>${r.training.pressureTasks.map(x=>'<p>'+esc(M.MODES[x.mode])+': '+x.wins+'/'+x.attempts+' · '+pct(x.pct)+'</p>').join('')}</details>${r.recommendations.map(x=>'<p><b>'+esc(M.MODES[x.mode])+'</b><br><small>'+esc(x.reason)+'</small></p>').join('')}`)+
 card('Letzte Ergebnisberichte',(lastMatch?'<p>Letztes Match: Ø '+fmt(lastMatch.metrics.average3.value)+' · '+lastMatch.metrics.wins.value+' gewonnene Legs · '+lastMatch.metrics.finishes.value+' Checkouts</p>':'<p class="muted">Noch kein Matchbericht.</p>')+(lastTraining?'<p>Letztes Training: '+esc(M.MODES[lastTraining.session.mode])+' · '+M.trainingReport(lastTraining.session).darts+' Darts · Score '+M.trainingReport(lastTraining.session).score+'</p>':'<p class="muted">Noch kein Trainingsbericht.</p>'))+
 card('Erfolge & Trophäen',`<p>${mot.unlocked} / ${mot.total} neue Meilensteine</p><details><summary>Erfolge anzeigen</summary>${mot.achievements.map(a=>'<div class="row between spacer"><span>'+esc(a.title)+'</span><b>'+ (a.unlocked?'✓':a.actual+'/'+a.target)+'</b></div>').join('')}</details>`);
}
function gespeicherterBericht(id){const r=gespeichert(id);return r?'<div class="bericht" id="alter-bericht">'+(p=>p?spielWuerfe(p):'')(db.matches.find(x=>x.id===id))+BA.bericht(M.matchBericht(r),{leg:berichtLeg,schritt:berichtSchritt})+'</div>':'';}
function reviewPanel(matches,id='',interactive=true){
 const list=M.reviewMatches(matches,db.profile.id),selected=list.find(x=>x.match.matchId===id)??list[0];
 if(!selected)return interactive?card('Matchanalyse PRO','<p class="muted">Beende ein X01-Match für deine persönliche Nachanalyse.</p>'):'';
 const r=M.matchReview(matches,{matchId:selected.match.matchId,playerId:db.profile.id}),a=r.stats,d=r.drill;
 const label=d.reason==='direct-double'?'30 Darts auf '+d.options.target:d.reason==='finishable-rest'?'10 Checkout-Versuche bei '+d.options.min:'30 Darts High Score als Ausgangstest';
 const detail=d.evidence?d.evidence.successes+' von '+d.evidence.opportunities+' Gelegenheiten erfolgreich.':'Noch kein wiederholt auffälliger Checkout-Rest belegt. Ein standardisierter Scoring-Test liefert weitere Daten.';
 const delta=r.reference.delta;
 const grid='<div class="grid two">'+metric('Average',fmt(a.average3),a.knownDarts+' erfasste Darts')+metric('First 9',fmt(a.first9Average))+metric('Finishbare Aufnahmen',a.finishableVisitWins+'/'+a.finishableVisits)+metric('Busts',a.busts)+metric('Scoring bei Rest über 170',fmt(r.scoring.average),r.scoring.darts+' Darts · nur Straight-In')+metric('Vergleich zu vorher',delta==null?'–':(delta>0?'+':'')+fmt(delta),r.reference.matches+' vergleichbare Matches · '+r.reference.darts+' Darts')+'</div>';
 const table='<div class="scroll"><table><tr><th>Spieler</th><th>Legs</th><th>Average</th><th>Checkout</th></tr>'+[a,...r.opponents].map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+p.wins+'</td><td>'+fmt(p.average3)+'</td><td>'+p.finishableVisitWins+'/'+p.finishableVisits+'</td></tr>').join('')+'</table></div>';
 const rows=(rs)=>rs.slice(0,8).map(x=>'<div class="row between"><b>'+esc(x.key)+'</b><span>'+x.successes+' / '+x.opportunities+'</span></div>').join('')||'<p class="muted">Keine erfassten Gelegenheiten.</p>';
 return card('Matchanalyse PRO',(interactive?'<label>Partie<select id="review-match-select">'+choices(list.map(x=>[x.match.matchId,x.match.date.slice(0,16).replace('T',' ')+' · '+x.match.mode+' · '+(x.match.winnerId===db.profile.id?'gewonnen':'verloren')]),selected.match.matchId)+'</select></label>':'')+grid+(interactive?'<div class="row">'+btn('report-share','Matchbericht als Bild teilen')+'</div>':'')+'<p class="muted">Vergleich nur mit bis zu zehn früheren Matches gleicher Startpunkte und In-/Out-Regeln, ab drei Matches und 90 Darts. Checkout = erfolgreiche / finishbare Aufnahmen, nicht Doppelversuche.</p>'+table+'<details><summary>Leg-Verlauf ('+r.legs.length+')</summary>'+r.legs.map((l,i)=>'<div class="row between"><span>Leg '+(i+1)+'</span><b>'+fmt(l.stats?.average3)+' · '+(l.stats?.knownDarts??0)+' Darts · '+(l.stats?.wins?'Sieg':'Niederlage')+'</b></div>').join('')+'</details><details><summary>Direkte Doppelreste</summary>'+rows(r.directDoubles)+'<small>Darts bei direktem Doppelrest, unabhängig vom tatsächlichen Ziel. Nur Straight-In / Double-Out.</small></details><details><summary>Finishbare Restpunkte</summary>'+rows(r.finishableRests)+'</details><h3>Dein nächstes Training</h3><b>'+esc(label)+'</b><p class="muted">'+esc(detail)+'</p>'+(interactive?btn('review-train:'+selected.match.matchId,'Übung starten','primary')+btn('followup-create:'+selected.match.matchId,(db.matchFollowups??[]).some(p=>p.matchId===selected.match.matchId)?'Nachtrainingsplan ansehen':'Vier Einheiten planen'):'<small>Nach dem Speichern in der Statistik starten.</small>'))+(interactive?gespeicherterBericht(selected.match.matchId):'');
}
function stats(){
 const legs=S.getLegs(db),rows=M.summarizeLegs(legs),people=[{id:db.profile.id,name:db.profile.name},...db.friends,...rows.filter(x=>legs.some(l=>l.players.some(p=>p.playerId===x.playerId&&!p.isBot))&&!([db.profile.id,...db.friends.map(f=>f.id)].includes(x.playerId))).map(x=>({id:x.playerId,name:x.name}))];
 const chosen=statPlayer||db.profile.id,r=rows.find(x=>x.playerId===chosen),d=M.dashboardModel(data(),{...opts(),playerId:chosen}),legacy=S.legacyRead(localStorage),archive=db.legacyArchive?S.parseLegacyArchive(db.legacyArchive):null;
 return header('Leistungsanalyse','Echte Dartanzahl und gutgeschriebene Punkte. Unbekannte Zielversuche bleiben unbekannt.')+analyseZentrum()+matchBoardCard()+nav('level','Persönliches Leistungscenter','primary')+
 (chosen===db.profile.id?reviewPanel(data().matches,reviewMatchId)+bestPanel(data()):'')+chartsPanel(legs,chosen)+(chosen===db.profile.id?goalsCard():'')+weekCard(legs,chosen)+cmpCard(rows,people,chosen)+(chosen===db.profile.id?profileCard()+csvCard():'')+missPanel(legs,chosen)+card('',`<label>Spieler<select id="stat-player">${choices(people.map(x=>[x.id,x.name]),chosen)}</select></label>`)+
 `<div class="grid">${metric('Average',fmt(r?.average3))}${metric('First 9',fmt(r?.first9Average))}${metric('Checkout-Darts',pct(r?.checkoutDartPct),(r?.checkoutAttempts??0)+' bekannte Versuche · '+pct(r?.checkoutClassificationCoverage)+' Abdeckung')}${metric('Doppel-Treffer',pct(r?.doubleTargetPct),(r?.knownDoubleTargets??0)+' bekannte Versuche · '+pct(r?.targetCoverage)+' Zielabdeckung')}${metric('Finishbare Aufnahmen',pct(r?.checkoutVisitPct))}${metric('180er',r?.n180??0)}</div>
 <div class="section">${performancePanel(legs,chosen,people)}${referenceCard(legs,chosen)}${card('Zeiträume',`<table><tr><th>Zeitraum</th><th>Average</th><th>Training</th></tr>${d.periods.map(p=>`<tr><td>${p.days} Tage</td><td>${fmt(p.x01?.average3)}</td><td>${p.trainingDarts} Darts</td></tr>`).join('')}</table>`)}${card('Trefferverteilung',r?Object.entries(r.hitCounts).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([k,n])=>`<div class="row between"><span>${esc(k)}</span><b>${n}</b></div>${bar(n,Math.max(...Object.values(r.hitCounts)))}`).join(''):'Noch keine Treffer erfasst.')}${card('Erfolge',d.progress.achievements.map(a=>`<div class="row between"><span>${esc(a.name??a.title??a.id)}</span><small>${a.unlocked?'✓':a.actual+'/'+a.target}</small></div>`).join(''))}${card('Altbestand (getrennt)',legacy?.error?esc(legacy.error):legacy?'<p>'+legacy.legs.length+' alte X01-Legs · '+legacy.issues.length+' nicht auswertbare Datensätze</p>'+M.summarizeLegs(legacy.legs).map(x=>`<p>${esc(x.name)}: Ø ${fmt(x.average3)}</p>`).join(''):'Keine alten Daten auf diesem Browser-Ursprung gefunden.')}${archive?card('Importiertes Altarchiv (nicht zusammengeführt)', '<p>'+archive.legs.length+' X01-Legs · '+archive.issues.length+' Hinweise</p>'+M.summarizeLegs(archive.legs).map(x=>'<p>'+esc(x.name)+': Ø '+fmt(x.average3)+'</p>').join('')):''}</div>`;
}
function career(){
 const own=Profiles.ownCompetitions(db),leagues=own.filter(c=>c.type==='league'),cups=own.filter(c=>c.type==='cup'),c=own.find(x=>x.id===careerId)??leagues.at(-1);
 let h=header('Deine Darts-Karriere','Eine virtuelle Liga mit sieben Computergegnern und einem K.-o.-Pokal.')+careerPortfolio();
 if(!c)return h+card('Karriere starten',`<form id="career-form"><div class="form">${select('division','Liga',M.CAREER_DIVISIONS.map((x,i)=>[i+1,x]),1)}${select('mode','Startpunkte',[301,501,701].map(x=>[x,x]),501)}${select('legs','Gewinnlegs je Satz',[1,2,3,4,5].map(x=>[x,x]),1)}${select('sets','Gewinnsätze',[1,2,3,4,5].map(x=>[x,x]),1)}${select('double','Spielplan',[[0,'Hinrunde'],[1,'Hin- und Rückrunde']],0)}</div><button class="primary full">Saison beginnen</button></form>`);
 careerId=c.id;
 const round=M.currentRound(c),f=M.nextHumanFixture(c),name=id=>c.players.find(p=>p.id===id)?.name??id;
 h+=card('',`<div class="row between"><label>Wettbewerb<select id="career-select">${choices([...leagues,...cups].map(x=>[x.id,x.type==='league'?'Saison '+x.seasonNo+' · '+M.divisionNames(x)[x.division-1]:(x.title??'Pokal')+' · '+x.id.split(':').slice(-2).join(' ')]),c.id)}</select></label>${c.type==='league'&&!cups.some(x=>x.id.startsWith(c.id+':'))?btn('cup','Pokal starten'):''}</div>`);
 if(c.type==='league')h+=card(M.divisionNames(c)[c.division-1],`<div class="scroll"><table><tr><th>#</th><th>Spieler</th><th>Sp.</th><th>Diff.</th><th>Pkt.</th></tr>${M.standings(c).map(x=>`<tr class="${x.id===c.playerId?'highlight':''}"><td>${x.rank}</td><td>${esc(x.name)}</td><td>${x.played}</td><td>${x.legDiff}</td><td>${x.points}</td></tr>`).join('')}</table></div>`);
 h+=card(round==null?'Wettbewerb beendet':'Spieltag '+round,`<div class="scroll"><table>${c.fixtures.filter(x=>round==null||x.round===round).map(x=>`<tr><td>${esc(name(x.home))}</td><td>${x.result?x.result.homeLegs+' : '+x.result.awayLegs:'–'}</td><td>${esc(name(x.away))}</td></tr>`).join('')}</table></div><div class="row spacer">${f?btn('fixture','Dein Match starten','primary'):''}${round!=null?btn('simulate','Bot-Spiele simulieren'):''}${round==null&&c.type==='league'&&!leagues.some(x=>x.seasonNo===c.seasonNo+1)?btn('next-season','Nächste Saison','primary'):''}</div>${c.champion?'<p>Pokalsieger: '+esc(name(c.champion))+'</p>':''}${round==null&&c.type==='league'?'<p>Dein Platz: '+M.seasonSummary(c).rank+' · '+({promoted:'Aufstieg',relegated:'Abstieg',stay:'Liga gehalten'})[M.seasonSummary(c).movement]+'</p>':''}`);
 const form=M.careerForm(c,opts());
 h+=card('Deine Form im Wettbewerb','<div class="grid two">'+metric('Average',fmt(form.total.average))+metric('First 9',fmt(form.total.first9))+metric('Checkout',pct(form.total.checkout),form.total.checkoutAttempts+' bekannte Versuche')+metric('Serie',form.streak?form.streak.count+(form.streak.won?' Siege':' Niederlagen'):'–')+'</div><p>Letzte fünf: '+form.recent.wins+' S / '+form.recent.losses+' N · Ø '+fmt(form.recent.average)+'</p><p>Änderung zu den fünf vorherigen Matches: '+(form.averageDelta==null?'–':(form.averageDelta>0?'+':'')+fmt(form.averageDelta))+'</p>'+form.form.map(r=>'<div class="row between spacer"><span>'+esc(r.opponent)+' · '+esc(r.date.slice(0,10))+'</span><b>'+r.legsFor+' : '+r.legsAgainst+' · Ø '+fmt(r.average)+'</b></div>').join('')+'<p class="muted">'+esc(form.notice)+'</p>');
 if(form.next)h+=card('Nächster Gegner','<b>'+esc(form.next.name)+'</b><p>Spieltag '+form.next.round+' · '+(form.next.versus.matches?form.next.versus.wins+' Siege / '+form.next.versus.losses+' Niederlagen im direkten Vergleich':'Noch kein direktes Duell in diesem Wettbewerb')+'</p>');
 const prep=M.careerPreparation(c,opts());
 if(prep.next){const gap=(n,unit)=>n==null?'–':(n>0?'+':'')+fmt(n)+' '+unit;
 h+=card('Matchvorbereitung','<h3>'+esc(prep.next.opponent)+'</h3><div class="scroll"><table><tr><th></th><th>Du</th><th>Computer</th></tr><tr><td>Spiele</td><td>'+prep.human.matches+'</td><td>'+prep.rival.matches+'</td></tr><tr><td>Average</td><td>'+fmt(prep.human.average)+'</td><td>'+fmt(prep.rival.average)+'</td></tr><tr><td>Checkout-Darts</td><td>'+pct(prep.human.checkout)+'</td><td>'+pct(prep.rival.checkout)+'</td></tr></table></div><div class="grid two">'+metric('Average-Differenz',gap(prep.averageGap,'Pkt.'))+metric('Checkout-Differenz',gap(prep.checkoutGap,'PP'))+'</div><p class="muted">'+esc(prep.reason)+'</p><h3>Aufwärmen vor dem Match</h3>'+prep.drills.map(d=>'<div class="row between spacer"><div><b>'+esc(M.MODES[d.mode])+'</b><br><small>'+esc(d.reason)+'</small></div>'+btn('career-drill:'+d.id,'Starten')+'</div>').join(''));}
 if(c.type==='league'){
 h+=careerOutlookPanel(c);
 h+=seasonMissionPanel(c);
 const eligible=M.majorEligibility(c);h+=card('Major-Qualifikation',eligible.map(m=>'<div class="row between spacer"><div><b>'+esc(m.title)+'</b><br><small>'+esc(m.reason)+'</small></div>'+(m.qualified&&!cups.some(x=>x.id===c.id+':major-'+m.id)?btn('major:'+m.id,'Starten'):'')+'</div>').join(''));
 if(c.plannedStartDay)h+=card('Virtueller Saisonkalender',M.careerCalendar(c,{firstDay:c.plannedStartDay}).map(x=>'<div class="row between spacer"><span>Spieltag '+x.round+'</span><b>'+x.plannedDay+(x.complete?' ✓':'')+'</b></div>').join(''));
 }
 const hist=M.careerHistory(db.competitions,opts());h+=card('Karrierehistorie',`<p>${hist.seasons.length} Saisons · ${hist.titles.length} Titel</p>${hist.titles.map(t=>'<p>🏆 '+esc(t.title)+'</p>').join('')}${hist.rivals.slice(0,7).map(r=>'<div class="row between"><span>'+esc(r.name)+'</span><small>'+r.wins+' S / '+r.losses+' N</small></div>').join('')}`);
 const trend=M.careerSeasonTrend(db.competitions,opts());
 h+=card('Saisonvergleich',trend.map(r=>'<details class="spacer"><summary>Saison '+r.seasonNo+' · '+esc(r.division)+' · Ø '+fmt(r.total.average)+'</summary><p>'+r.total.wins+' / '+r.total.matches+' Siege · '+r.total.darts+' Darts · Checkout '+pct(r.total.checkout)+'</p><p class="muted">'+esc(r.reason)+'</p>'+(r.comparison?'<div class="grid two">'+metric('Average Δ',fmt(r.comparison.averageDelta))+metric('Checkout Δ',r.comparison.checkoutDelta==null?'–':fmt(r.comparison.checkoutDelta)+' PP')+metric('Siege Δ',r.comparison.winDelta)+metric('Verglichene Matches',r.comparison.matches+' / Saison')+'</div>':'')+'</details>').join('')||'<p class="muted">Noch keine Saison vorhanden.</p>');
 return h;
}
function careerOutlookPanel(c){
 const o=M.careerOutlook(c,opts()),label={guaranteed:'Sicher',impossible:'Nicht mehr erreichbar',open:'Noch offen'};
 const status=(state,eligible)=>eligible?label[state]:'In dieser Liga nicht möglich';
 const rankRange=(best,worst)=>best===worst?String(best):best+'–'+worst;
 const winsText=n=>n===null?'Keine Garantie aus Punktgrenzen':n===0?'Bereits sicher':n+' weitere Siege für Garantie';
 return card('Aufstiegs- und Saisonrechner','<div class="grid dashboard-grid">'+metric('Punkte',o.points+' / '+o.maximumPoints,'aktueller / maximaler Stand')+metric('Noch zu spielen',o.remaining+' Matches')+metric('Mögliche Platzierungsgrenzen',rankRange(o.bestRank,o.worstRank),'konservativer Korridor')+'</div><div class="grid two">'+metric('Aufstieg (Top 2)',status(o.topTwo,o.promotionEligible),o.promotionEligible&&!o.complete?winsText(o.guaranteedTopTwoWins):'')+metric('Klassenerhalt (Top 6)',o.relegationEligible?label[o.topSix]:'Kein Abstieg möglich',o.relegationEligible&&!o.complete?winsText(o.guaranteedTopSixWins):'')+'</div><details><summary>Was bringen weitere Siege?</summary><div class="scroll"><table><tr><th>Siege</th><th>Endpunkte</th><th>Ranggrenzen</th><th>Top 2</th><th>Top 6</th></tr>'+o.rows.map(r=>'<tr><td>'+r.wins+'</td><td>'+r.points+'</td><td>'+rankRange(r.bestRank,r.worstRank)+'</td><td>'+label[r.topTwo]+'</td><td>'+label[r.topSix]+'</td></tr>').join('')+'</table></div></details><details><summary>Restprogramm und Punktemaximum</summary>'+ (o.remainingFixtures.length?o.remainingFixtures.map(f=>'<div class="row between spacer"><span>Spieltag '+f.round+' · '+esc(f.opponent)+'</span><small>'+(f.home?'Heim':'Auswärts')+'</small></div>').join(''):'<p>Alle eigenen Matches beendet.</p>')+'<div class="scroll"><table><tr><th>Spieler</th><th>Punkte</th><th>Maximal</th></tr>'+o.rivals.map(r=>'<tr class="'+(r.id===c.playerId?'highlight':'')+'"><td>'+esc(r.name)+'</td><td>'+r.points+'</td><td>'+r.maxPoints+'</td></tr>').join('')+'</table></div></details><details><summary>Platzierung nach abgeschlossenen Spieltagen</summary>'+(o.timeline.length?'<div class="scroll"><table><tr><th>Spieltag</th><th>Platz</th><th>Punkte</th><th>Leg-Diff.</th></tr>'+o.timeline.map(r=>'<tr><td>'+r.round+'</td><td>'+r.rank+'</td><td>'+r.points+'</td><td>'+r.legDiff+'</td></tr>').join('')+'</table></div>':'<p>Noch kein vollständiger Spieltag.</p>')+'</details><p class="muted">'+esc(o.note)+'</p>'+btn('career-outlook-export','Saisonanalyse sichern'));
}
function tacticalResult(rest,darts,end){const p=CV.checkoutPlan(rest,darts,end);if(p.kind==='none')return '<div class="card"><p>'+esc(p.text)+'</p></div>';if(p.kind==='setup')return '<div class="card"><small>Vorbereitung</small><div class="route">'+esc(p.setup.join(' → '))+'</div><p>'+esc(p.text)+'</p></div>';return '<div class="card">'+(p.bogey?'<p class="muted">'+esc(p.text)+'</p>':'')+'<small>Sicher</small><div class="route">'+esc(p.safe.join(' → '))+'</div>'+'<small>Typisch</small><div class="route">'+esc(p.typical.join(' → '))+'</div>'+(p.aggressive?'<small>Aggressiv</small><div class="route">'+esc(p.aggressive.join(' → '))+'</div>':'')+'<h3>Wenn der erste Dart daneben geht</h3>'+p.misses.map(b=>'<div class="row between"><span>'+esc(b.hit)+' · '+esc(b.kind)+'</span><b>'+esc(b.status==='bust'?'Bust':b.status==='finish'?'Finish':b.remaining+(b.route?' · '+b.route.join(' → '):' · kein Finish in dieser Aufnahme'))+'</b></div>').join('')+'<p class="muted">Taktische Auswahl nach möglichen Ring- und Nachbarfeldtreffern. Keine gemessenen Wahrscheinlichkeiten.</p></div>';}
function personalCheckoutPanel(rest,darts,rule,source,days){
 const profile=source==='camera'?M.checkoutCameraProfile(db.labHistory??[],{...opts(),days}):M.checkoutTrainingProfile(db.trainingSessionsV1,{...opts(),days});
 const r=M.personalCheckout(rest,darts,rule,profile);
 let h='<p class="muted">'+(profile.source==='camera'?'Kamera-/Messdaten · '+esc(profile.cohort?profile.cohort.boardId+' / '+profile.cohort.equipmentId+' / '+profile.cohort.calibrationId:'noch kein Setup'):'Manuelle Zielübungen')+' · '+days+' Tage · '+profile.attempts+' bekannte Zielwürfe · '+profile.eligible+' ausreichend erfasste Zielfelder.</p>';
 if(profile.blocked)return card('Persönliche Checkout-Taktik',h+'<p>'+esc(profile.reason)+'</p>');
 if(profile.source==='camera')h+='<small>Ohne Ziel: '+profile.unknown+' · Geometriekonflikt ausgeschlossen: '+profile.excluded+'</small>';
 const b=r.best;
 if(b)h+='<div class="grid two">'+metric('Persönliches Zielfeld',b.aim,b.attempts+' Würfe / '+b.sessions+' Sitzungen')+metric('Modell-Erfolgsanteil',pct(100*b.success),'Offen: '+pct(100*b.unresolved))+'</div><h3>Deine beobachteten Treffer beim Zielen auf '+esc(b.aim)+'</h3>'+b.branches.slice(0,8).map(x=>'<div class="row between spacer"><span>'+esc(x.hit)+' · '+pct(100*x.share)+'</span><b>'+esc(x.status==='bust'?'Bust':x.status==='finish'?'Finish':'Rest '+x.remaining+(x.nextAim?' → '+x.nextAim:x.status==='possible'?' · weiterer Weg nicht gemessen':' · kein Finish'))+'</b></div>').join('');
 else h+='<p>Keine ausreichend belegte persönliche Empfehlung. Der klassische / taktische Weg oben bleibt verfügbar.</p>';
 if(r.measured.length)h+='<details><summary>Gemessene erste Zielfelder ('+r.measured.length+')</summary>'+r.measured.map(x=>'<div class="row between spacer"><b>'+esc(x.aim)+' · '+x.attempts+' Würfe</b><span>'+pct(100*x.success)+' · offen '+pct(100*x.unresolved)+'</span></div>').join('')+'</details>';
 if(r.missing.length)h+='<details><summary>Weitere Finish-Ziele messen ('+r.missing.length+')</summary><small>60 Zielwürfe aus mindestens zwei Sitzungen je Feld nötig. Manuelle Zielübungen bleiben getrennt von Kameradaten.</small>'+r.missing.slice(0,12).map(x=>'<div class="row between spacer"><span>'+esc(x.aim)+' · '+x.attempts+'/60</span>'+btn('practice-next:'+x.aim,'30 Darts üben')+'</div>').join('')+'</details>';
 return card('Persönliche Checkout-Taktik',h+'<small>'+esc(r.note)+' Die klassische Route wird nicht überschrieben; nicht gemessene Alternativen können besser sein.</small>');
}
const recoveryLabels={exact:'Zielfeld',wrongRing:'Falscher Ring',clockwise:'Nachbar im Uhrzeigersinn',counterclockwise:'Nachbar gegen Uhrzeigersinn',other:'Sonstiges Feld',miss:'Fehlwurf'};
const recoveryStatus={bust:'Bust · Aufnahme zählt 0',finish:'Finish!',end:'Aufnahme beendet','no-finish':'Kein Finish',possible:'Finish möglich'};
function recoveryProfile(settings=recoverySettings){
 return settings.source==='camera'?M.checkoutCameraProfile(db.labHistory??[],{...opts(),days:settings.days}):M.checkoutTrainingProfile(db.trainingSessionsV1,{...opts(),days:settings.days});
}
function recovery(){
 const profile=recoveryProfile(),report=M.checkoutErrorReport(profile),v=M.recoveryVisitState(recoveryVisit);
 const suggested=v.finishPossible?recoverySuggestion(v.rest,v.dartsLeft,recoveryVisit.rule,recoverySettings.preferred):null;
 const preference=suggested?.preferred?(suggested.available?'Bevorzugtes Doppel ist möglich.':'Bevorzugtes Doppel nicht erreichbar; Alternative angezeigt.'):'Taktischer Standardweg.';
 let h=header('Checkout-Trainer PRO','Fehlwürfe im Kopf lösen, typische Situationen simulieren und eigene Zielfelder trainieren.');
 h+=card('Deine Übungsdaten','<form id="recovery-profile"><div class="form">'+select('source','Datenquelle',[['training','Manuelle Zielübungen'],['camera','Letztes Kamera-Setup']],recoverySettings.source)+select('days','Zeitraum',[[30,'30 Tage'],[90,'90 Tage']],recoverySettings.days)+select('preferred','Bevorzugtes Doppel',[['auto','Automatisch'],...Array.from({length:20},(_,i)=>['D'+(i+1),'D'+(i+1)]),['DB','Bull']],recoverySettings.preferred)+'</div><button class="full">Profil anwenden</button></form><small>'+esc(profile.source==='camera'?'Kamera-/Messdaten · '+(profile.cohort?profile.cohort.boardId+' / '+profile.cohort.calibrationId+' / '+profile.cohort.equipmentId:'kein Setup'):'Manuelle Zielübungen')+' · '+profile.attempts+' bekannte Zielwürfe · '+profile.sessions+' Sitzungen</small>');
 h+=card('Checkout-Sandbox','<form id="recovery-visit"><div class="form"><label>Rest vor der Aufnahme<input name="rest" type="number" min="1" max="180" required value="'+recoveryVisit.start+'"></label>'+select('darts','Darts',[1,2,3].map(x=>[x,x]),recoveryVisit.startDarts)+select('rule','Out-Regel',rules,recoveryVisit.rule)+'</div><button class="full">Neue Beispielaufnahme</button></form><div class="grid two spacer">'+metric('Aktueller Rest',v.rest)+metric('Darts übrig',v.dartsLeft)+'</div>'+(v.status==='open'?(suggested?.route?'<div class="route">'+esc(suggested.route.join(' → '))+'</div><small>'+esc(preference)+'</small>':'<p>Kein Finish mehr in dieser Aufnahme möglich; du kannst weitere Treffer als Setup simulieren.</p>'):'<p><b>'+esc(recoveryStatus[v.status])+'</b></p>')+
 (v.status==='open'?'<form id="recovery-hit"><label>Tatsächlicher Beispieltreffer<select name="hit">'+choices(M.FIELDS.map(x=>[x,x]),suggested?.route?.[0]??'MISS')+'</select></label><button class="primary full">Treffer übernehmen</button></form>':'')+
 (v.history.length?'<div class="row">'+v.history.map(d=>'<span class="pill">'+esc(d.hit)+' · '+d.before+' → '+d.after+'</span>').join('')+'</div>'+btn('recovery-undo','Letzten Dart zurücknehmen'):'')+'<p class="muted">Nur Simulation, kein Match und keine Trefferquote. Diese Ansicht und das Quiz bleiben nur bis zum Neuladen erhalten. Beim Bust wird der ursprüngliche Rest wiederhergestellt.</p>');
 const q=recoveryQuiz?.questions[recoveryQuiz.answers.length];
 h+=card('Fehlwurf-Quiz · 10 Situationen',!recoveryQuiz?'<p>Du bekommst Restpunkte, Ziel und einen angenommenen Fehlwurf. Finde den Finishweg oder erkenne Bust bzw. kein Finish.</p>'+btn('recovery-quiz-start','Quiz starten','primary full'):
 q?'<small>Frage '+(recoveryQuiz.answers.length+1)+' / 10'+(q.personal?' · aus deinen beobachteten Feldfehlern ausgewählt':' · Standardfall')+'</small><div class="metric">'+q.rest+' Rest · '+q.darts+' Darts</div><p>Gezielt: <b>'+esc(q.aim)+'</b> · Beispieltreffer: <b>'+esc(q.hit)+'</b></p><form id="recovery-answer"><label>Finishweg oder Status<input name="answer" placeholder="T20 D20, BUST, FINISH oder KEIN FINISH" required maxlength="45" autocomplete="off"></label><button class="primary full">Antwort prüfen</button></form>'+ (recoveryQuiz.answers.length?'<p class="muted">'+(recoveryQuiz.answers.at(-1).correct?'Vorherige Antwort richtig.':'Vorherige Antwort falsch.')+'</p>':''):
 '<div class="metric accent">'+recoveryQuiz.answers.filter(a=>a.correct).length+' / 10</div>'+recoveryQuiz.answers.map(a=>'<p>'+esc(a.question.rest+' · '+a.question.aim+' → '+a.question.hit)+' · '+(a.correct?'Richtig':'Falsch')+'<br><small>'+esc(a.solution)+'</small></p>').join('')+btn('recovery-quiz-start','Neues Quiz')+btn('recovery-export','Auswertung sichern'));
 h+=card('Deine häufigsten Zielfeldfehler',report.blocked?'<p>'+esc(report.reason)+'</p>':report.rows.length?'<div class="scroll"><table><tr><th>Ziel</th><th>Treffer</th><th>Falscher Ring</th><th>Uhrzeigersinn</th><th>Gegenuhrzeigersinn</th><th>Sonstige / Fehl</th></tr>'+report.rows.slice(0,20).map(r=>'<tr><td>'+esc(r.target)+'</td><td>'+r.counts.exact+'/'+r.attempts+' · '+pct(r.hitPct)+'</td><td>'+r.counts.wrongRing+'</td><td>'+r.counts.clockwise+'</td><td>'+r.counts.counterclockwise+'</td><td>'+r.counts.other+' / '+r.counts.miss+'</td></tr>').join('')+'</table></div>'+(report.recommendation?'<p>Übungsempfehlung: '+esc(report.recommendation.options.target)+(report.recommendation.evidence.dominant?' · '+esc(recoveryLabels[report.recommendation.evidence.dominant]):'')+'</p>'+btn('recovery-practice','30 echte Darts gezielt trainieren','primary'):'<p>Noch keine ausreichend erfasste Schwäche (mindestens 30 Darts in 2 Sitzungen).</p>')+'<p class="muted">'+esc(report.note)+'</p>':'<p>Keine bekannten Zielfeldtreffer in diesem Zeitraum. Starte ein festes Zieltraining.</p>'+btn('recovery-baseline','30 Darts auf D20 üben'));
 return h+card('Auf dem echten Board',recoveryVisit.rule==='double'&&M.canFinish(recoveryVisit.start,recoveryVisit.startDarts,'double')?'<p>Trainiere den ursprünglichen Rest in zehn echten Versuchen.</p>'+btn('recovery-real','Checkout-Training starten','primary'):'<p>Für das echte Checkout-Training ist ein finishbarer Double-Out-Rest erforderlich.</p>');
}
function checkout(){return header('Checkout-Rechner','Klassische und taktische Wege mit Alternativen nach Fehlwürfen.')+card('Fehlwürfe trainieren',nav('recovery','Checkout-Trainer PRO','primary'))+finishCard()+drillCard()+card('',`<form id="checkout-form"><div class="form"><label>Restpunkte<input type="number" min="1" max="350" name="rest" value="170" required></label>${select('darts','Darts übrig',[[1,1],[2,2],[3,3]],3)}${select('rule','Out-Regel',rules,'double')}${select('profileSource','Persönliche Daten',[['training','Manuelle Zielübungen'],['camera','Letztes Kamera-Setup']],'training')}${select('profileDays','Zeitraum',[[30,'30 Tage'],[90,'90 Tage']],90)}</div><button class="primary full">Wege anzeigen</button></form><div id="routes" class="spacer"></div>`);}
let bk=null,bkMsg='',bkBusy=false,bkTried=false;
const bkJson=async(url,body)=>{const r=await fetch(url,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.error||('HTTP '+r.status));return j;};
async function bkLoad(){try{bk=await bkJson('/api/backup/config');}catch(e){bk=null;}if(page==='settings')render();}
const archivHinweis=()=>{const n=archiv.sicherung().gekuerzt;return n?' (ohne die '+n+' ältesten Würfe des Archivs)':'';};
async function bkRun(){
 if(bkBusy)return;bkBusy=true;
 try{const snap=await Full.makeSnapshot({...db,autodartsWuerfe:archiv.sicherung().rows}),j=await bkJson('/api/backup/save',{snapshot:snap});localStorage.setItem('bullseyeclub.lastBackup',String(Date.now()));bk={...(bk??{}),files:j.files};bkMsg='Gesichert: '+j.name+archivHinweis()+(j.removed?' · '+j.removed+' alte Sicherung(en) gelöscht':'')+'.';}
 catch(e){bkMsg='Sicherung fehlgeschlagen: '+e.message;}
 bkBusy=false;if(page==='settings')render();
}
async function bkAuto(){
 try{const c=await bkJson('/api/sync/config');if(c.enabled)await syPublish();}catch(e){}
 try{const j=await bkJson('/api/backup/config'),last=Number(localStorage.getItem('bullseyeclub.lastBackup')||0);if(j.config.enabled&&Date.now()-last>j.config.everyHours*3600000)await bkRun();}catch(e){}
 const t=setTimeout(bkAuto,30*60000);t?.unref?.();
}
// ---- Handy-Abgleich ----
let sy=null,syMode='',syMsg='',syBusy=false,syTried=false,syAt=0;
const PEER='bullseyeclub.syncPeer';
const peer=()=>{try{return JSON.parse(localStorage.getItem(PEER)||'{}');}catch(e){return {};}};
async function syLoad(){
 try{const r=await fetch('/api/sync/config',{cache:'no-store'});if(r.ok){sy=await r.json();syMode='pc';}else syMode='client';}catch(e){syMode='client';}
 if(page==='settings')render();
}
async function syPost(path,body={}){return bkJson('/api/sync/'+path,body);}
async function syPublish(){
 if(syBusy)return;syBusy=true;
 try{sy=await syPost('publish',{snapshot:await Full.makeSnapshot(db)});syMsg='Daten für das Handy bereitgestellt.';}catch(e){syMsg='Bereitstellen fehlgeschlagen: '+e.message;}
 syBusy=false;if(page==='settings')render();
}
async function syApply(snap,from){
 const v=await Full.inspectSnapshot(JSON.stringify(snap));
 const info=Object.keys(v.data??{}).length+' Datenbereiche';
 if(!confirm('Alle Daten auf diesem Gerät durch die Daten '+from+' ersetzen?\n\nVorher wird eine Sicherheitskopie der aktuellen Daten angelegt ('+info+' in der Sicherung). Das lässt sich nicht automatisch rückgängig machen.'))return false;
 try{const kopie=JSON.stringify(await Full.makeSnapshot(db));if(kopie.length>LAGER_GRENZE/2)throw Error('zu groß');localStorage.setItem('bullseyeclub.preSyncBackup',kopie);}
 catch(e){if(!confirm('Die Sicherheitskopie ist zu groß für den Browser-Speicher. Trotzdem ersetzen? (Besser vorher unter „Vollständige Sicherung“ als Datei sichern.)'))return false;}
 {const {autodartsWuerfe:_,...rest}=v.data;await mitPlatz(rest,()=>commit(W.nachWiederherstellung(db,rest)));}return true;
}
const peerUrl=p=>{let u=String(p.addr??'').trim().replace(/\/+$/,'');if(!u)throw Error('Bitte die PC-Adresse eintragen.');if(!/^https?:\/\//.test(u))u='http://'+u;if(!/:\d+$/.test(u))u+=':8095';return u;};
async function peerCall(method,body){
 const fm=document.querySelector('#sy-form');if(fm){const d=Object.fromEntries(new FormData(fm));localStorage.setItem(PEER,JSON.stringify({addr:String(d.addr??'').trim(),code:String(d.code??'').trim().toUpperCase()}));}
 const p=peer(),u=peerUrl(p);if(!p.code)throw Error('Bitte den Kopplungscode eintragen.');
 let r;try{r=await fetch(u+'/sync/api/snapshot',{method,headers:{Authorization:'Bearer '+p.code.trim(),...(body?{'Content-Type':'application/json'}:{})},body,signal:AbortSignal.timeout(20000)});}
 catch(e){throw Error('PC nicht erreichbar. Gleiches WLAN? Handy-Abgleich am PC eingeschaltet? Windows-Firewall erlaubt?');}
 if(r.status===401)throw Error('Kopplungscode falsch.');if(r.status===404)throw Error('Der PC hat noch keine Daten bereitgestellt (am PC: „Jetzt bereitstellen“).');if(r.status===429)throw Error('Zu viele Versuche. Kurz warten.');
 if(!r.ok)throw Error('Fehler '+r.status);return r.json();
}
function syPanel(){
 if(Date.now()-syAt>4000){syAt=Date.now();syLoad();}
 if(syMode==='pc'&&sy){
  const urls=sy.addresses.map(x=>'http://'+x+':'+sy.port+'/sync/');
  return card('Handy-Abgleich',`<p class="muted">Mit der Handy-App oder dem Handy-Browser Daten austauschen. Nur im eigenen WLAN, nur mit Kopplungscode, nur auf Wunsch. Aus, wenn du es nicht brauchst.</p><div class="row">${btn('sy-toggle',sy.enabled?'Handy-Abgleich ausschalten':'Handy-Abgleich einschalten',sy.enabled?'':'primary')}</div>${sy.enabled?`<p>Adresse am Handy: ${urls.length?urls.map(u=>'<b>'+esc(u)+'</b>').join(' · '):'<span class="muted">keine Netzwerkadresse gefunden</span>'}</p><p>Kopplungscode: <b style="letter-spacing:.08em">${esc(sy.token)}</b> ${btn('sy-token','Neuer Code','quiet')}</p><div class="row">${btn('sy-publish','Jetzt Daten für das Handy bereitstellen','primary',syBusy?'disabled':'')}</div><small class="muted">Beim ersten Einschalten fragt die Windows-Firewall, ob BullseyeClub im privaten Netzwerk erlaubt wird. Das ist nötig. ${sy.published?'Zuletzt bereitgestellt: '+esc(new Date(sy.published).toLocaleString('de-DE'))+'.':'Noch nichts bereitgestellt.'}</small>${sy.inbox?`<div class="card"><b>Vom Handy empfangen</b> <small class="muted">(${esc(new Date(sy.inbox.receivedAt).toLocaleString('de-DE'))})</small><div class="row">${btn('sy-inbox','Auf dem PC übernehmen','primary')}${btn('sy-inbox-drop','Verwerfen','quiet')}</div></div>`:''}`:''}${syMsg?'<p><b>'+esc(syMsg)+'</b></p>':''}`);
 }
 if(syMode==='client'){
  const p=peer();
  return card('Abgleich mit dem PC',`<p class="muted">Holt die Daten vom BullseyeClub-PC-Programm oder schickt deine Daten dorthin. Am PC: Einstellungen → Handy-Abgleich einschalten, Adresse und Kopplungscode hier eintragen. Beide Geräte im selben WLAN. Es wird immer alles ersetzt, nie vermischt; vorher fragt die App und legt eine Sicherheitskopie an.</p><form id="sy-form"><div class="form"><label>PC-Adresse<input name="addr" value="${esc(p.addr??'')}" placeholder="192.168.1.20" inputmode="url" autocomplete="off"></label><label>Kopplungscode<input name="code" value="${esc(p.code??'')}" placeholder="XXXXX-XXXXX" autocomplete="off" autocapitalize="characters"></label></div><div class="row"><button class="primary">Speichern</button>${btn('sy-pull','Vom PC holen',''  ,'type="button"')}${btn('sy-push','Zum PC senden','','type="button"')}</div></form>${syMsg?'<p><b>'+esc(syMsg)+'</b></p>':''}`);
 }
 return '';
}
// ---- Spielansicht und Kamera-Labor in der App ----
// Das Kamera-Labor läuft im eigenen Origin (Kalibrierung und Kameras bleiben dort getrennt). Wir zeigen es als eingebettetes Fenster,
// das beim Neuzeichnen nicht neu geladen wird: ein einzelnes iframe liegt über einem Platzhalter der Seite.
const LAB_TABS=[['wiz','Einrichtungsassistent','/assistent'],['rig','Gerätecheck','/rig'],['rec','Erkennung testen','/'],['lib','Video Center','/library'],['gv','Spielansicht testen','/gameview']];
let labTab='wiz',gvTried=false,frameFull=false;
const labBase=()=>{const p=localScan?.cameraPort;return Number.isInteger(p)&&p>=1024&&p<=65535?'http://127.0.0.1:'+p:null;};
function gvSync(){
 try{
  if(typeof document.querySelector!=='function'||typeof document.createElement!=='function')return;
  const slot=document.querySelector('.frame-slot'),base=labBase();
  let f=document.getElementById('app-frame');
  if(!slot||!base||typeof slot.getBoundingClientRect!=='function'){f?.remove?.();return;}
  const path=slot.id==='lab-slot'?(LAB_TABS.find(t=>t[0]===labTab)?.[2]??'/rig'):'/gameview',want=base+path+(path==='/gameview'&&pref('camDetect',true)&&(page==='active'||page==='testlauf'||page==='kameratest')?'?detect=1':'');
  if(!f){f=document.createElement('iframe');f.id='app-frame';f.setAttribute('allow',"camera 'src'");f.setAttribute('title','Kamera');document.body.appendChild(f);}
  if(f.dataset.url!==want){f.dataset.url=want;f.src=want;}
  if(frameFull){f.style.cssText='position:fixed;left:0;top:0;width:100vw;height:100vh;border:0;background:#0b100e;z-index:100';return;}
  const r=slot.getBoundingClientRect();
  f.style.cssText='position:absolute;left:'+(r.left+window.scrollX)+'px;top:'+(r.top+window.scrollY)+'px;width:'+r.width+'px;height:'+r.height+'px;border:0;border-radius:12px;background:#0b100e;z-index:5';
 }catch(e){}
}
let camMsg='',camReady=false;
function camEvent(d){
 if(d.type==='ready'){camReady=true;camMsg='Kamera-Erkennung bereit ('+d.cameras+' Kameras). Das Board muss ruhig sein.';return render();}
 if(d.type==='review'){camMsg='Dart nicht sicher erkannt ('+String(d.text||d.reason).slice(0,80)+'). Bitte von Hand eingeben.';return render();}
 if(d.type==='removed'){camMsg='Darts entfernt.';return render();}
 if(d.type!=='dart'||typeof d.hit!=='string'||!d.pos||!Number.isFinite(d.pos.x)||!Number.isFinite(d.pos.y))return;
 const ev={id:'cam-'+String(d.epoch).slice(0,12)+'-'+Number(d.n),hit:d.hit,pos:{x:d.pos.x,y:d.pos.y},at:d.at};
 dlog('kamera-wurf',{feld:d.hit,x:Math.round(d.pos.x),y:Math.round(d.pos.y),nahLinie:!!d.nearWire});
 camMsg='Kamera erkannt: '+d.hit+(d.nearWire?' (knapp an der Linie)':'');
 if(page==='kameratest'){ctPaarCam(ev,d.at);return render();}
 if(page==='testlauf'){ctLog.unshift({hit:ev.hit,pos:TL.applyOffset(ev.pos,offOf(CAM_OFF)),at:ev.at,note:'nur angezeigt',n:++ctTotal,src:'cam'});if(ctLog.length>40)ctLog.pop();return render();}
 if(page==='active'&&!adOn){liveHit(ev);return;}
 render();
}
try{window.addEventListener('resize',()=>gvSync());window.addEventListener('message',e=>{if(e.origin!==labBase())return;if(e.data?.bc==='editor'){frameFull=e.data.open===true;gvSync();}else if(e.data?.bc==='cam'){if(e.data.type==='snapshot')snapWait?.(e.data);else camEvent(e.data);}else if(e.data?.bc==='wizard'&&e.data.next==='testlauf'){frameFull=false;location.hash='#testlauf';}});}catch(e){}
function kamera(){
 if(!LC.localCameraAllowed(location)||window.BullseyeAndroid)return header('Kameras einrichten','Board wählen, Kameras kalibrieren und Erkennung testen')+card('Nur am PC','<p class="muted">Das Kamera-Labor gibt es nur im BullseyeClub-Programm am Windows-PC.</p>');
 if(!gvTried&&!localScan){gvTried=true;refreshLocalCamera();}
 const base=labBase();
 const tabs='<div class="row">'+LAB_TABS.map(t=>btn('lab-tab:'+t[0],t[1],labTab===t[0]?'primary':'')).join('')+nav('testlauf','Testdurchlauf nach dem Kalibrieren')+'</div>';
 return header('Kameras einrichten','Der Assistent lädt die gespeicherte Kalibrierung deines Boards und schlägt neue Punkte automatisch vor. Du bestätigst nur oder korrigierst im großen Bild.')+card('',tabs+(base?'<div id="lab-slot" class="frame-slot lab"></div><small class="muted">Startet die Kamera nicht: Autodarts beenden, es kann nicht gleichzeitig auf dieselben Kameras zugreifen.</small>':'<p class="muted">Das Kamera-Labor wurde noch nicht gefunden. '+btn('local-camera-refresh','Erneut suchen','primary')+'</p>'));
}
const GV_ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const gvTok=h=>!h||h.num===0||h.mult===0?'MISS':h.num===25?(h.mult===2?'DB':'SB'):'SDT'[h.mult-1]+h.num;
// Mitte des Feldes in Brett-mm (y nach unten, 20 oben), falls keine echte Position bekannt ist.
function gvCenter(token){
 const l=String(token).toUpperCase();
 if(l==='DB')return {x:0,y:0};if(l==='SB')return {x:0,y:-11};
 const mm=/^([SDT])(\d{1,2})$/.exec(l),i=mm?GV_ORDER.indexOf(Number(mm[2])):-1;
 if(i<0)return null;
 const r={S:134,T:103,D:166}[mm[1]],a=i*18*Math.PI/180;
 return {x:r*Math.sin(a),y:-r*Math.cos(a)};
}
function gvHits(a,m){
 if(E.bullOffDue(m)||startBullOpen(a,m)){
  const l=adLog.filter(e=>e.note==='Ausbullen').slice(0,2).reverse();
  return {title:'Ausbullen',hits:l.map(e=>({token:e.hit,points:null,pos:e.pos,note:e.pos?Math.round(Math.hypot(e.pos.x,e.pos.y))+' mm vom Bull':'keine Position'}))};
 }
 const map=x=>({token:gvTok(x.hit),points:x.hit?.points??0});
 let cur=m.log.filter(x=>x.visit===m.visitNo).map(map),title='Aktuelle Aufnahme';
 for(const d of a.pendingVisit??[]){try{cur.push({token:String(d.hit).toUpperCase(),points:M.field(d.hit).points});}catch(e){}}
 if(!cur.length&&m.visitNo>1){const prev=m.log.filter(x=>x.visit===m.visitNo-1);if(prev.length){cur=prev.map(map);title='Letzte Aufnahme';}}
 const recent=adLog.slice(0,cur.length).reverse(),ok=cur.length>0&&recent.length===cur.length&&recent.every((e,i)=>e.hit===cur[i].token&&e.pos);
 return {title,hits:cur.map((c,i)=>({...c,pos:ok?recent[i].pos:null}))};
}
function gvBoardSvg(hits,older=[],opt={}){
 const P=(r,d)=>[r*Math.sin(d*Math.PI/180),-r*Math.cos(d*Math.PI/180)],f=n=>n.toFixed(1);
 // Der Rahmen wächst mit, damit kein Außenwurf abgeschnitten wird. Sehr weite Darts stehen als Punkt am Rand.
 const a=M.ausschnitt([...hits.filter(h=>h.pos).map(h=>h.pos),...older]),H=a.halb;
 let s='<svg class="gv-svg'+(opt.cls?' '+opt.cls:'')+'" viewBox="'+[-H,-H,2*H,2*H+30].map(f).join(' ')+'" role="img" aria-label="Dartscheibe mit den erkannten Treffern"><circle r="200" class="gv-bg"/>';
 for(let i=0;i<20;i++){
  const a0=i*18-9,a1=a0+18,light=i%2;
  for(const [r1,r2,c] of [[15.9,99,light?'l':'d'],[99,107,light?'g':'r'],[107,162,light?'l':'d'],[162,170,light?'g':'r']]){
   const [x0,y0]=P(r2,a0),[x1,y1]=P(r2,a1),[x2,y2]=P(r1,a1),[x3,y3]=P(r1,a0);
   s+='<path class="gv-'+c+'" d="M'+f(x0)+' '+f(y0)+'A'+r2+' '+r2+' 0 0 1 '+f(x1)+' '+f(y1)+'L'+f(x2)+' '+f(y2)+'A'+r1+' '+r1+' 0 0 0 '+f(x3)+' '+f(y3)+'Z"/>';
  }
  const [tx,ty]=P(186,i*18);s+='<text class="gv-num" x="'+f(tx)+'" y="'+f(ty)+'">'+GV_ORDER[i]+'</text>';
 }
 s+='<circle r="15.9" class="gv-g"/><circle r="6.35" class="gv-r"/>';
 s+='<text class="gv-miss" x="0" y="'+f(H+17)+'">'+(a.fern.length?a.fern.length+(a.fern.length===1?' Dart':' Darts')+' weiter draußen':'MISS (Fehlwurf)')+'</text>';
 if(opt.target){const c=gvCenter(opt.target);if(c)s+='<circle class="tl-target" cx="'+f(c.x)+'" cy="'+f(c.y)+'" r="'+(opt.target==='DB'?11:14)+'"/>';}
 (opt.fixes||[]).forEach(o=>{s+='<circle class="tl-fix" cx="'+f(o.x)+'" cy="'+f(-o.y)+'" r="4"/>';});
 older.forEach(o=>{s+='<circle class="gv-old" cx="'+f(o.x)+'" cy="'+f(-o.y)+'" r="2.4"/>';});
 const fern=new Set(a.fern.map(x=>hits.filter(h=>h.pos)[x.i]));for(const x of a.fern)s+='<circle class="gv-fern" cx="'+f(x.x)+'" cy="'+f(-x.y)+'" r="4"/>';
 hits.forEach((h,i)=>{
  if(fern.has(h))return;const same=hits.slice(0,i).filter(o=>o.token===h.token&&!o.pos).length,c=h.pos?null:gvCenter(h.token);
  const p=h.pos?{x:h.pos.x,y:-h.pos.y}:c?{x:c.x+same*12,y:c.y+same*5}:{x:-150+i*20,y:H-14};
  s+='<g class="gv-dart'+(h.pos?' real':'')+'"><circle cx="'+f(p.x)+'" cy="'+f(p.y)+'" r="3.6"/><text x="'+f(p.x+8)+'" y="'+f(p.y-6)+'">'+(i+1)+'</text></g>';
 });
 return s+'</svg>';
}
function gvList(v){
 const sum=v.hits.reduce((n,h)=>n+(h.points??0),0);
 const flip=v.hits.filter(h=>h.pos&&boardHit(h.pos.x,-h.pos.y)!==h.token&&boardHit(h.pos.x,h.pos.y)===h.token).length;
 return '<h3>'+esc(v.title)+'</h3>'+(v.hits.length?'<ol class="gv-list">'+v.hits.map(h=>'<li><b>'+esc(h.token)+'</b>'+(h.points!=null?' · '+h.points+' Punkte':'')+(h.note?' <small class="muted">'+esc(h.note)+'</small>':(h.pos?' <small class="muted">gemessen</small>':' <small class="muted">Feldmitte</small>'))+'</li>').join('')+'</ol>'+(v.title!=='Ausbullen'?'<p><b>Summe '+sum+'</b></p>':''):'<p class="muted">Noch kein Dart.</p>')+(flip?'<p class="notice">Die gemessene Position passt nur gespiegelt zum erkannten Feld. '+btn('ad-inv','Höhenachse umkehren')+'</p>':'');
}
function gameViewPanel(a,m){
 if(!LC.localCameraAllowed(location)||window.BullseyeAndroid)return '';
 if(pref('gvOff',false))return '<div class="row"><small class="muted">Spielansicht ausgeblendet.</small>'+btn('gv-toggle','Spielansicht einblenden')+'</div>';
 if(!gvTried&&!localScan){gvTried=true;refreshLocalCamera();}
 const base=labBase(),v=gvHits(a,m);
 const cam=base?'<div id="gv-slot" class="frame-slot gv"></div>':'<div class="gv-nocam"><p class="muted">Das Kamera-Labor wurde noch nicht gefunden.</p>'+btn('local-camera-refresh','Erneut suchen')+'</div>';
 return '<section class="card gv-panel'+(adOn?'':' gv-small')+'"><div class="row between"><h2>Spielansicht</h2>'+btn('gv-toggle','Ausblenden','quiet')+'</div><div class="gv-grid"><div class="gv-cam">'+cam+'<small class="muted">Alle Kameras zusammengesetzt, die 20 liegt oben. Braucht gespeicherte Kalibrierungen (Kamera-Labor → Kalibrierung merken).</small><div class="row">'+btn('cam-toggle','Kamera-Erkennung: '+(pref('camDetect',true)?'an':'aus'),pref('camDetect',true)?'':'quiet')+'</div>'+(pref('camDetect',true)&&camMsg?'<p><small>'+esc(camMsg)+'</small></p>':'')+'</div><div class="gv-board">'+gvBoardSvg(v.hits,adLog.slice(v.hits.length,40).filter(e=>e.pos).map(e=>e.pos))+gvList(v)+'</div></div></section>';
}
// ---- Wurfprotokoll und Kameratest ----
const adLog=[];
// adTrail sammelt alle Autodarts-Würfe seit Beginn der laufenden Übung (für die Trefferkarte der Übung).
let adTrail=[];
// Geht der nächste Dart auf ein Doppel? Dann ist ein Dart knapp außen normal.
function aufDoppel(){const a=db.active,l=W.lage(a);if(!l)return false;return a.kind==='training'?/^D(\d|$)/.test(a.session.config?.target??'')||/^D\d/.test(l.ziel??'')||/double|bobs|d16|d20|checkout|matchdart|catch/.test(a.session.mode):l.rest!=null?l.rest<=50&&a.options?.end!=='straight':/killer|double/.test(a.mode??a.options?.mode??'');}
function adLogPush(ev,pm){const e={id:ev.id,hit:ev.hit,pos:pm,at:ev.at,note:'',doppel:aufDoppel()};adLog.unshift(e);if(adLog.length>15)adLog.pop();if(pm||ev.hit)adTrail.push(e);return e;}
const adTime=at=>{try{return new Date(at).toLocaleTimeString('de-DE');}catch(e){return '';}};
const adPosTxt=p=>p?Math.round(p.x)+' / '+Math.round(p.y)+' mm':'keine Position';
function adLogHtml(list=adLog,rate=false){
 if(!list.length)return '<p class="muted"><small>Noch keine Autodarts-Würfe in dieser Sitzung.</small></p>';
 return '<details'+(rate?' open':'')+'><summary>Letzte Autodarts-Würfe ('+list.length+')</summary><table><tr><th>Zeit</th><th>Feld</th><th>Position</th><th>Status</th>'+(rate?'<th>Stimmt?</th>':'')+'</tr>'+list.map((e,i)=>'<tr><td>'+esc(adTime(e.at))+'</td><td><b>'+esc(e.hit)+'</b></td><td>'+esc(adPosTxt(e.pos))+'</td><td>'+esc(e.note||'')+'</td>'+(rate?'<td>'+(e.rated?(e.rated==='ok'?'✓':'✗'):btn('ct-ok:'+i,'stimmt')+' '+btn('ct-bad:'+i,'falsch'))+'</td>':'')+'</tr>').join('')+'</table></details>';
}
const CT_KEY='bullseyeclub.camtest';
const CT_STEPS=[
 ['conn','Verbindung','Autodarts läuft, oben steht „erreichbar: ja“.'],
 ['hit','Felder','10 Darts werfen, nach jeder Aufnahme entfernen. Unten bei jedem Wurf „stimmt“ oder „falsch“ wählen.'],
 ['miss','Fehlwurf','Einen Dart neben das Board werfen. Es muss MISS erscheinen.'],
 ['same','Gleiches Feld','Zwei Darts nacheinander ins gleiche Feld. Beide müssen erscheinen.'],
 ['take','Entnehmen','Darts aus dem Board ziehen. Es darf nichts Neues erscheinen.'],
 ['pos','Position oben','10 Darts auf T20. Die Positionen sollten bei etwa 0 / +103 mm liegen (y nach oben).'],
 ['bull','Bull','Ein Dart ins Bull. Position nahe 0 / 0.'],
 ['save','Bericht','Testbericht speichern und weitergeben.']
];
let ctTotal=0,ctLog=[];
const ctDone=()=>{try{return JSON.parse(localStorage.getItem(CT_KEY)||'{}');}catch(e){return {};}};
const ctSave=o=>{try{localStorage.setItem(CT_KEY,JSON.stringify(o));}catch(e){}};
const ctHinweis=()=>adLive.reachable?(adUnkSeen?'Autodarts hat Würfe gemeldet, die BullseyeClub nicht lesen kann. Bitte den Bericht speichern.':''):'Autodarts ist nicht erreichbar.';
// Aktuelle Kamerabilder über das eingebettete Kamerafenster holen (nur wenn die eigene Kamera läuft)
let snapWait=null;
function kameraSchnappschuss(){
 const f=document.getElementById('app-frame'),base=labBase();
 if(!f?.contentWindow||!base||!String(f.dataset.url||'').startsWith(base+'/gameview'))return Promise.resolve(null);
 const id=String(Date.now());
 return new Promise(res=>{const t=setTimeout(()=>{snapWait=null;res(null);},4000);snapWait=d=>{if(d.id!==id)return;clearTimeout(t);snapWait=null;res(d);};f.contentWindow.postMessage({bc:'cam-cmd',cmd:'snapshot',id},base);});
}
// Fehlerpaket: Diagnose, Spielstand ohne Namen und Zeitpunkt. Als Datei speichern, damit es sich gezielt prüfen lässt.
async function kameraPaket(){
 const snap=await kameraSchnappschuss();
 if(!snap)return {hinweis:'Eigene Kamera läuft gerade nicht. Im Modus „Eigene Kamera“ liegen Bilder im Paket.'};
 if(!snap.now)return {zeit:snap.at,hinweis:'Kamera läuft, aber es liegt noch kein Bild vor.'};
 return {zeit:snap.at,bilder:snap.now};
}
async function fehlerPaket(){
 let diag=null;
 try{const r=await fetch('/api/autodarts-feed/diagnose',{cache:'no-store'});if(r.ok)diag=await r.json();}catch(e){}
 const m=db.active;
 let rec=null;try{rec=m?E.toRecord(S.replay(m)):null;}catch(e){rec=null;}
 const log=rec?.log??[];
 return {schema:'bullseyeclub.fehlerpaket.v1',createdAt:new Date().toISOString(),version:R.APP_VERSION,page,
  autodartsStatus:adLive.reachable===true?'verbunden':adLive.reachable===false?'getrennt':'unbekannt',
  autodartsDiagnose:diag,
  laufzeit:adZeit.bericht(),wurfeingang:(g=>({pause:g.pause,klaerung:g.fall?.grund??null,wartend:g.warte.length,archivOffen:g.archiv.length}))(W.eingang(db)),wurfarchiv:archiv?.status()??null,
  kamera:await kameraPaket(),
  spiel:m?{kind:m.kind??null,mode:m.mode??m.config?.mode??null,anzahlWuerfe:log.length,
   letzteWuerfe:log.slice(-30).map(e=>({hit:e.hit?.label??e.hit??null,punkte:e.points??e.creditedPoints??null,bust:!!e.bust,checkout:!!e.checkout})),
   positionen:(m.positions??[]).slice(-15).map(p=>({hit:p.hit??null,x:p.x??null,y:p.y??null,src:p.src??null}))}:null,
  protokoll:dlogBuf.slice(-300),
  hinweis:'Enthält keine Namen, IDs oder Schlüssel. Kamerabilder nur, wenn die eigene Kamera läuft.'};
}
async function fehlerPaketSave(){
 try{const j=await fehlerPaket();downloadJson(j,'bullseyeclub-fehlerpaket.json');notice('Fehlerpaket gespeichert. Die Datei kannst du mir schicken.');}
 catch(e){notice('Fehlerpaket nicht möglich: '+e.message);}
}
function ctReport(){
 const rated=ctLog.filter(e=>e.rated);
 return {schema:'bullseyeclub.kameratest.v1',createdAt:new Date().toISOString(),version:R.APP_VERSION,invertY:pref('adInvertY',false),
  steps:ctDone(),rating:{ok:rated.filter(e=>e.rated==='ok').length,bad:rated.filter(e=>e.rated==='bad').length},
  throws:ctLog.map(e=>({hit:e.hit,pos:e.pos,at:e.at,rated:e.rated??null,camHit:e.camHit??null,camPos:e.camPos??null}))};
}
// Kamera-Wurf zum Autodarts-Wurf derselben Aufnahme legen (höchstens 5 s Abstand), sonst als eigener Eintrag.
function ctPaarCam(ev,at){
 const t=Date.parse(at),pos=TL.applyOffset(ev.pos,offOf(CAM_OFF));
 const ziel=Number.isFinite(t)?ctLog.find(e=>e.src!=='cam'&&!e.camHit&&Number.isFinite(Date.parse(e.at))&&Math.abs(Date.parse(e.at)-t)<=5000):null;
 if(ziel){ziel.camHit=ev.hit;ziel.camPos=pos;return;}
 ctLog.unshift({hit:ev.hit,pos,at,note:'nur Kamera',n:++ctTotal,src:'cam',camHit:ev.hit,camPos:pos});if(ctLog.length>40)ctLog.pop();
}
const TL_KEY='bullseyeclub.testlauf';
let tl={on:false,round:0,from:0,rounds:[],fix:{},pick:null};
const tlName=t=>t==='DB'?'Bull (Mitte)':t==='SB'?'Single-Bull':({S:'Single ',D:'Double ',T:'Triple '}[t[0]]||'')+t.slice(1);
const tlDarts=()=>ctLog.filter(e=>e.n>tl.from).reverse().slice(0,TL.DARTS_PER_ROUND);
const tlLast=()=>{try{return JSON.parse(localStorage.getItem(TL_KEY)||'null');}catch(e){return null;}};
function tlSamples(extra){
 const out=[];
 [...tl.rounds,...(extra?[extra]:[])].forEach(r=>r.darts.forEach((d,i)=>{const f=r.fix[i];if(f&&f.kind!=='ok'&&d.pos){const p=TL.actualPos(f,d,r.target);if(p)out.push({reported:d.pos,actual:p,src:d.src||'ad'});}}));
 return out;
}
const tlFmt=n=>n.toFixed(1).replace('.',',');
function tlDartRows(target,darts,fix){
 return '<table><tr><th>Dart</th><th>Erkannt</th><th>Abstand zur Feldmitte</th><th>Stimmt das?</th></tr>'+darts.map((d,i)=>{
  const j=TL.judge(d,target),f=fix[i];
  let st;
  if(f?.kind==='ok')st='<b>bestätigt</b>';
  else if(f?.kind==='target')st='<b>korrigiert:</b> steckte im Ziel';
  else if(f?.kind==='point')st='<b>korrigiert:</b> Stelle markiert';
  else if(tl.pick===i)st='<b>Tippe auf die Scheibe an die Stelle, wo der Dart steckt.</b>';
  else st=btn('tl-ok:'+i,'Stimmt')+' '+btn('tl-target:'+i,'Falsch, steckte im Ziel')+' '+btn('tl-pick:'+i,'Falsch, steckte woanders');
  return '<tr><td>'+(i+1)+'</td><td><b>'+esc(d.hit)+'</b> '+(j.ok?'✓':'<span class="muted">(Ziel '+esc(target)+')</span>')+'</td><td>'+(j.dist!=null?tlFmt(j.dist)+' mm':'<span class="muted">keine Position</span>')+'</td><td>'+st+'</td></tr>';
 }).join('')+'</table>';
}
function camSlot(){
 if(!LC.localCameraAllowed(location)||window.BullseyeAndroid)return '';
 if(!gvTried&&!localScan){gvTried=true;refreshLocalCamera();}
 return labBase()?'<div id="tl-slot" class="frame-slot gv"></div>':'';
}
function testlauf(){
 const head=header('Testdurchlauf','Die App nennt dir ein Zielfeld, du wirfst 3 Darts. Dann siehst du, was erkannt wurde und wo. Korrigierst du Fehler, merkt sich die App den Versatz.'),last=tlLast(),off=adOff();
 const off2=offOf(CAM_OFF),learned=off2&&!off?'<p>Gemerkte Korrektur (Kamera): <b>'+tlFmt(off2.x)+' mm</b> seitlich, <b>'+tlFmt(off2.y)+' mm</b> in der Höhe. '+btn('tl-forget','Korrektur vergessen')+'</p>':off?'<p>Gemerkte Korrektur: <b>'+tlFmt(off.x)+' mm</b> seitlich, <b>'+tlFmt(off.y)+' mm</b> in der Höhe. '+btn('tl-forget','Korrektur vergessen')+'</p>':'';
 if(!tl.on)return head+card('Vorbereitung','<ol><li>Autodarts läuft und die Kameras sind kalibriert.</li><li>Die Darts kommen in 5 Runden zu je 3 Darts: <b>'+TL.PLAN.map(tlName).join(', ')+'</b>.</li><li>Nach jeder Runde die Darts aus dem Board ziehen.</li></ol>'+(camSlot()||'')+(camReady?'<p><small class="muted">'+esc(camMsg)+'</small></p>':ctHinweis()?'<p><b>'+esc(ctHinweis())+'</b></p>':'')+learned+(last?'<p class="muted">Letzter Durchlauf ('+esc(adTime(last.at))+'): '+last.ok+' von '+last.darts+' Darts im Zielfeld erkannt, mittlerer Abstand '+(last.meanDist==null?'–':tlFmt(last.meanDist)+' mm')+'.</p>':'')+'<div class="row">'+btn('tl-start','Testdurchlauf starten','primary')+nav('kameratest','Kameratest (Fehlersuche)')+'</div>');
 if(tl.round>=TL.PLAN.length){
  const S2=TL.summarize(tl.rounds),est=TL.estimateOffset(tlSamples()),flip=TL.flipBetter(tl.rounds),ok=S2.darts?S2.ok/S2.darts:0;
  let learn;
  if(est.ok)learn='<p>Die gemeldeten Positionen liegen im Mittel <b>'+tlFmt(Math.abs(est.x))+' mm '+(est.x>0?'zu weit rechts':'zu weit links')+'</b> und <b>'+tlFmt(Math.abs(est.y))+' mm '+(est.y>0?'zu hoch':'zu tief')+'</b> (aus '+est.n+' Korrekturen). Die App kann das ab jetzt ausgleichen. Das verschiebt die angezeigten Positionen (Trefferbild, Spielansicht). Das Feld, das Autodarts meldet, bleibt wie es ist.</p><div class="row">'+btn('tl-learn','Korrektur merken','primary')+'</div>';
  else learn='<p class="muted">'+esc(est.reason)+'</p>';
  return head+card('Ergebnis','<div class="grid two">'+metric('Im Zielfeld erkannt',S2.ok+' von '+S2.darts,Math.round(ok*100)+' Prozent')+metric('Mittlerer Abstand zur Feldmitte',S2.meanDist==null?'–':tlFmt(S2.meanDist)+' mm','kleiner ist besser')+'</div>'+(flip?'<p><b>Die Höhenachse ist vermutlich gespiegelt</b> (Darts oben erscheinen unten). '+btn('ad-inv','Höhenachse umkehren ('+(pref('adInvertY',false)?'aktiv':'aus')+')')+'</p>':'')+learn+learned+'<div class="row">'+btn('tl-restart','Nochmal von vorn')+btn('tl-save','Ergebnis speichern und beenden','primary')+'</div>');
 }
 const target=TL.PLAN[tl.round],darts=tlDarts(),full=darts.length>=TL.DARTS_PER_ROUND;
 const fixes=darts.map((d,i)=>{const f=tl.fix[i];return f?TL.actualPos(f,d,target):null;}).filter(Boolean);
 const svg=gvBoardSvg(darts.map(d=>({token:d.hit,pos:d.pos})),[],{target,fixes,cls:'tl-svg'});
 return head+card('Runde '+(tl.round+1)+' von '+TL.PLAN.length,(camSlot()||'')+'<p class="tl-goal">Steck die Darts in <b>'+esc(tlName(target))+'</b> ('+esc(target)+'). Darts erkannt: <b>'+darts.length+' von '+TL.DARTS_PER_ROUND+'</b>.'+(!camReady&&ctHinweis()?' <b>'+esc(ctHinweis())+'</b>':'')+(camMsg?' <small class="muted">'+esc(camMsg)+'</small>':'')+'</p><div class="gv-grid"><div>'+svg+'<small class="muted">Roter Ring = Ziel. Gelbe Punkte = erkannte Darts, grüne Punkte = deine Korrektur.</small></div><div>'+(darts.length?tlDartRows(target,darts,tl.fix):'<p class="muted">Warte auf den ersten Dart …</p>')+'</div></div><div class="row">'+btn('tl-next',full?'Weiter (Darts vorher entfernen)':'Runde überspringen',full?'primary':'quiet')+btn('tl-restart','Abbrechen','quiet')+'</div>');
}
// ---- Praxistest: geführtes Spiel am echten Board, nur in der Testversion. Regeln und Auswertung stehen in praxistest.mjs. ----
const PT_KEY='bullseyeclub.praxistest';
let pt=null,ptEdit=null,ptHtml='',ptBoard=null,ptSieht='',ptMeldung='',ptSpeichern=null;
function praxisLaden(){
 try{pt=JSON.parse(localStorage.getItem(PT_KEY)||'null');}catch(e){pt=null;}
 if(pt&&pt.v!==1)pt=null;
 if(pt&&!pt.ende&&db.active?.id===pt.spiel&&page!=='active'){page='active';location.hash='active';}
}
const praxisLaeuft=()=>testversion&&!!pt&&!pt.ende&&db.active?.id===pt.spiel;
function praxisMerke(n){
 if(n===pt)return;const wichtig=Object.keys(n.ziele).length!==Object.keys(pt?.ziele??{}).length||n.antworten!==pt?.antworten;pt=n;
 try{localStorage.setItem(PT_KEY,JSON.stringify(pt));}catch(e){dlog('praxistest',{fehler:String(e.message).slice(0,120)});}
 if(wichtig&&!pt.ende){clearTimeout(ptSpeichern);ptSpeichern=setTimeout(()=>praxisDatei(false).catch(()=>{}),1500);}
}
async function praxisRoh(){
 const r=await fetch('/api/autodarts-feed/roh?after='+pt.rohNr,{cache:'no-store'}),j=await r.json();
 if(pt&&!pt.ende&&j.epoch===pt.epoch)praxisMerke(PT.rohDazu(pt,j.roh.filter(x=>x.nr>pt.rohNr)));
}
function praxisTakt(status,events,meldungen){
 if(!testversion)return;
 const sieht=JSON.stringify([status?.board,status?.state==='stopped',status?.reachable]);
 if(status&&sieht!==ptSieht){ptSieht=sieht;ptBoard=status.board;if(page==='praxistest'&&!praxisLaeuft())render();}
 if(!praxisLaeuft())return;
 const alt=pt;praxisMerke(PT.beobachte(pt,{status,events,meldungen,active:db.active,fall:!!W.eingang(db).fall}));
 if(pt!==alt||events.length)praxisRoh().catch(()=>{});
 praxisZeigen();praxisEnde();
}
const ptGestoppt=()=>adLive.reachable===true&&adLive.state==='stopped';
// Vom Wurfplatz lesbar: wer ist dran, wie viel Rest, oder warten.
function praxisDran(offen){
 const l=W.lage(db.active);if(W.eingang(db).fall)return '<p class="pt-dran">Beantworte zuerst die Rückfrage oben.</p>';
 if(ptGestoppt())return '<p class="pt-dran">Drücke in Autodarts auf Start. Vorher kommt kein Wurf an.</p>';
 if(offen)return '<p class="pt-dran">Noch nicht ziehen. Erst die Frage beantworten.</p>';
 return '<p class="pt-dran">'+(l.bot?'Der Computer wirft. Zieh deine Darts und warte kurz.':esc(l.name)+' wirft Dart '+(l.darts+1)+' · Rest '+l.rest)+'</p>';
}
const ptFeld=h=>h==='MISS'?'daneben':h,ptDart=d=>{const s=d.id&&d.hit==='MISS'?PT.sektor(pt,d.id)?.sektor:null;return klFeld(s?'M'+s:d.hit);};
function praxisHtml(){
 if(!praxisLaeuft()||page!=='active')return '';
 const n=PT.naechster(pt,db.active),o=PT.offene(pt,db.active),a=o[0],zahl=Math.min(PT.SOLL,PT.bestaetigt(pt,db.active));
 if(ptEdit&&ptEdit.key!==a?.key)ptEdit=null;
 const haken='<ul class="pt-ziele">'+PT.ZIELE.map(([k,t])=>{const z=pt.ziele[k];return '<li class="'+(z?z.ok?'ok':z.uebersprungen?'weg':'bad':n.id===k?'jetzt':'')+'"><span aria-hidden="true">'+(z?z.ok?'✓':z.uebersprungen?'–':'!':'○')+'</span> '+esc(t)+(z?.uebersprungen?' (übersprungen)':z&&!z.ok?' (Fehler: '+esc(z.text||'')+')':'')+'</li>';}).join('')+'</ul>';
 let frage='';
 if(a&&!ptEdit)frage='<div class="pt-frage"><p><b>Spieler '+a.spieler+': '+a.darts.map(ptDart).join(' ')+'</b></p><p>Steckten die Darts wirklich so?</p><div class="row">'+btn('praxis:ja','Ja, stimmt','primary')+btn('praxis:nein','Nein')+(a.darts.some(d=>d.id&&PT.sektor(pt,d.id)?.sektor)?btn('praxis:sektor','Nur die M-Zahl ist falsch','quiet'):'')+'</div>'+(o.length>1?'<small>Danach '+(o.length===2?'wartet noch eine Aufnahme':'warten noch '+(o.length-1)+' Aufnahmen')+'.</small>':'')+'</div>';
 if(a&&ptEdit)frage='<div class="pt-frage"><p><b>Was steckte wirklich?</b> BullseyeClub hat gezählt: Spieler '+a.spieler+', '+a.darts.map(d=>klFeld(d.hit)).join(' ')+'</p><div class="row">'+[0,1,2].map(i=>'<label>Dart '+(i+1)+'<select id="pt-feld-'+i+'" data-pt="'+i+'">'+[PT.KEIN,...FIX_FIELDS].map(f=>'<option value="'+f+'"'+(f===ptEdit.wahr[i]?' selected':'')+'>'+(f===PT.KEIN?'nicht geworfen':f==='MISS'?'daneben oder abgeprallt':f)+'</option>').join('')+'</select></label>').join('')+'</div><label class="pt-haken"><input type="checkbox" id="pt-spieler"'+(ptEdit.spieler?' checked':'')+'> Die Darts gehörten zum anderen Spieler</label><div class="row">'+btn('praxis:so','So war es wirklich','primary')+btn('praxis:zurueck','Zurück')+'</div></div>';
 return '<section class="praxis" aria-labelledby="pt-titel"><div class="row between"><h2 id="pt-titel">'+esc(n.titel)+'</h2><b>'+zahl+' von '+PT.SOLL+' Darts bestätigt</b></div>'+praxisDran(a)+'<p>'+(a?'':/^1\. /.test(n.text)?'</p><ol>'+n.text.split(/\s*\d\. /).filter(Boolean).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p>':esc(n.text))+(ptMeldung?' <b>'+esc(ptMeldung)+'</b>':'')+'</p>'+frage+haken+'<div class="row">'+(n.id==='ausfall'&&pt.weg&&!pt.weg.zurueck?btn('ad-app-start','Autodarts starten','primary'):'')+(PT.ZIELE.some(([k])=>k===n.id)?btn('praxis:weiter:'+n.id,'Diesen Schritt überspringen','quiet'):'')+btn('praxis:ende','Test beenden','quiet')+'</div></section>';
}
function praxisZeigen(){
 const el=$('#praxis');if(!el)return;const h=praxisHtml();if(h===ptHtml)return;
 const fokus=document.activeElement?.id;ptHtml=h;el.innerHTML=h;if(fokus?.startsWith?.('pt-'))document.getElementById?.(fokus)?.focus?.();
}
async function praxisInhalt(sicherung){
 return {schema:PT.SCHEMA,...PT.ergebnis(pt,db.active,{sicherung,archiv:einheitZeilen(db.active.id)}),test:{id:pt.id,start:pt.at,ende:pt.ende,version:pt.version,boardVorStart:pt.board},rohdaten:{antworten:pt.antworten,wuerfe:pt.wuerfe,autodarts:pt.roh,ereignisse:pt.ereignisse,spiel:db.active},laufzeit:adZeit.bericht(),fehlerpaket:await fehlerPaket()};
}
async function praxisDatei(schluss){
 let sicherung=null;
 if(schluss)try{const roh={...db,autodartsWuerfe:archiv.sicherung().rows},r=await Full.inspectSnapshot(JSON.stringify(await Full.makeSnapshot(roh)));sicherung={ok:JSON.stringify(r.data.active)===JSON.stringify(roh.active)&&r.data.autodartsWuerfe.length===roh.autodartsWuerfe.length,wuerfe:roh.autodartsWuerfe.length};}catch(e){sicherung={ok:false,text:e.message};}
 const inhalt=await praxisInhalt(sicherung),r=await fetch('/api/praxistest/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:pt.id,inhalt})}),j=await r.json();
 if(!r.ok)throw Error(j.error||'HTTP '+r.status);return {datei:j.datei,urteil:inhalt.urteil,zahlen:inhalt.zahlen,schritte:inhalt.schritte,sicherung};
}
let ptSchluss=false;
async function praxisEnde(erzwungen=false){
 if(ptSchluss||!praxisLaeuft()||W.eingang(db).fall&&!erzwungen||!erzwungen&&PT.naechster(pt,db.active).id!=='fertig')return;
 ptSchluss=true;clearTimeout(ptSpeichern);
 try{
  await praxisRoh().catch(()=>{});const d=await praxisDatei(true);
  praxisMerke({...pt,ende:new Date().toISOString(),ergebnis:d});commit({...db,active:null});ptEdit=null;ptMeldung='';go('praxistest');
 }catch(e){ptMeldung='Die Datei ließ sich nicht schreiben: '+e.message+' Der Test ist noch da, drücke „Test beenden“ für einen neuen Versuch.';praxisZeigen();}
 finally{ptSchluss=false;}
}
function praxisAktion(v){
 if(!testversion)throw Error('Nur in der Testversion.');
 const [k,x]=v.split(':');
 if(k==='start'){
  active();if(adLive.reachable!==true)throw Error('Autodarts ist nicht verbunden.');
  const t=S.now(),stempel=t.replace(/[-:]/g,'').replace('T','-').slice(0,15),spieler=[{name:'Spieler 1',bot:null},{name:'Spieler 2',bot:null},{name:'Computer',bot:1}];
  const spiel=S.newMatch({...PT.spielOptionen(S.seed()),...P.freeMatchBotOptions(spieler,'balanced')},[...PT.SPIELER,'bot:1']);
  adAus=false;commit(W.pausiere({...db,active:spiel},false));ptEdit=null;ptMeldung='';pt=null;
  praxisMerke({...PT.neuerTest({id:stempel,at:t,epoch:W.eingang(db).epoch,version:R.APP_VERSION,board:ptBoard??[]}),spiel:spiel.id});
  if(!(ptBoard??[]).length)praxisMerke(PT.ueberspringe(pt,'steckend'));
  praxisRohStart();return go('active');
 }
 if(k==='neu'){if(pt&&!pt.ende)throw Error('Der Test läuft noch.');pt=null;try{localStorage.removeItem(PT_KEY);}catch(e){}return render();}
 if(!praxisLaeuft())throw Error('Es läuft kein Praxistest.');
 const a=PT.offene(pt,db.active)[0];
 if(k==='ende'){if(!confirm('Test beenden und die Datei mit dem bisherigen Ergebnis schreiben?'))return;return praxisEnde(true);}
 if(k==='weiter')praxisMerke(PT.ueberspringe(pt,x));
 if(k==='ja'&&a)praxisMerke(PT.antworte(pt,db.active,a.key));
 if(k==='sektor'&&a)praxisMerke(PT.antworte(pt,db.active,a.key,{sektorFalsch:true}));
 if(k==='nein'&&a)ptEdit={key:a.key,wahr:[0,1,2].map(i=>a.darts[i]?.hit??PT.KEIN),spieler:false};
 if(k==='zurueck')ptEdit=null;
 if(k==='so'&&a&&ptEdit){praxisMerke(PT.antworte(pt,db.active,a.key,{wahr:ptEdit.wahr,spielerFalsch:ptEdit.spieler}));ptEdit=null;}
 praxisZeigen();praxisEnde();
}
// Rohstände vor dem Start gehören nicht zum Test, nur der letzte Stand am Board.
function praxisRohStart(){fetch('/api/autodarts-feed/roh?after=0',{cache:'no-store'}).then(r=>r.json()).then(j=>{if(pt&&!pt.rohNr&&j.epoch===pt.epoch)praxisMerke(PT.rohDazu(pt,j.roh.slice(-1)));}).catch(()=>{});}
function praxisKarte(){
 if(!testversion)return '';
 if(pt?.ende)return card('Praxistest','<p>Letztes Ergebnis: <b>'+esc(pt.ergebnis.urteil)+'</b>.</p>'+nav('praxistest','Ergebnis ansehen'));
 if(praxisLaeuft())return card('Praxistest','<p>Der Test läuft noch.</p>'+nav('active','Weiter testen','primary'));
 return card('Praxistest mit Autodarts','<p>Ein geführtes Spiel mit 50 Darts. Am Ende schreibt die Testversion die Ergebnisdatei selbst.</p>'+nav('praxistest','Praxistest öffnen','primary'));
}
function praxistest(){
 const kopf=header('Praxistest','Ein geführtes Spiel am echten Board, das die Verbindung zu Autodarts prüft.');
 if(!testversion)return kopf+card('','<p>Der Praxistest läuft nur in der BullseyeClub Testversion.</p>'+nav('home','Zur Startseite'));
 if(pt?.ende){
  const e=pt.ergebnis,z=e.zahlen,zeile=(t,n)=>'<tr><td>'+esc(t)+'</td><td><b>'+n+'</b></td></tr>',text={bestanden:'Alles hat gepasst.',auffällig:'Es gab Abweichungen. Sie stehen genau in der Datei.',unvollständig:'Es fehlen noch Schritte oder bestätigte Darts.'}[e.urteil];
  return kopf+card('Ergebnis: '+e.urteil,'<p>'+esc(text)+' Sag Claude nur, dass der Test fertig ist. Die Datei liegt hier:</p><p class="pt-datei"><code>'+esc(e.datei)+'</code></p><table>'+zeile('Bestätigte Darts',z.bestaetigt)+zeile('Fehlende Darts',z.fehlend)+zeile('Doppelt gezählte Darts',z.doppelt+z.doppeltGebucht+(z.handUndAutodarts??0))+(z.nachEnde?zeile('Nach dem Ende der Aufnahme geworfen, zählen nicht',z.nachEnde):'')+zeile('Falscher Spieler',z.falscherSpieler)+zeile('Falsches Feld, schon in Autodarts',z.feldAutodarts)+zeile('Falsches Feld, nur in BullseyeClub',z.feldNurBullseye)+zeile('Von Hand geklärt',z.vonHand)+zeile('Rückfragen',z.klaerungen)+'</table><ul class="pt-ziele">'+e.schritte.map(s=>'<li class="'+({bestanden:'ok',Fehler:'bad'}[s.stand]??'weg')+'">'+esc(s.name)+': '+esc(s.stand)+(s.text?' ('+esc(s.text)+')':'')+'</li>').join('')+'<li class="'+(e.sicherung?.ok?'ok':'bad')+'">Sicherung geprüft: '+(e.sicherung?.ok?'bestanden':'Fehler')+'</li></ul><div class="row">'+btn('praxis:neu','Neuen Test vorbereiten')+'</div>');
 }
 if(praxisLaeuft())return kopf+card('Der Test läuft',nav('active','Weiter testen','primary'));
 const b=ptBoard??[],da=adLive.reachable===true;
 return kopf+(db.active?card('Laufende Einheit','<p>Beende zuerst die laufende Einheit.</p>'+nav('active','Zur Einheit')):'')+card('So geht es','<ol><li>Du spielst abwechselnd Spieler 1 und Spieler 2. Dazu kommt ein Computer.</li><li>Oben im Spiel steht immer, was als Nächstes dran ist.</li><li>Nach jeder Aufnahme drückst du „Ja, stimmt“ oder „Nein“. Schau dafür aufs Board, bevor du die Darts ziehst.</li><li>Nach 50 bestätigten Darts und allen Schritten schreibt die Testversion die Datei selbst.</li></ol><p>Rechne mit etwa 20 bis 30 Minuten. Du kannst jederzeit schließen und später weitermachen.</p>')+
  card('Vor dem Start','<ul class="pt-ziele"><li class="'+(da?'ok':'jetzt')+'"><span aria-hidden="true">'+(da?'✓':'○')+'</span> '+(da?'Autodarts ist verbunden.':'Autodarts ist noch nicht verbunden.')+'</li>'+(da?'<li class="'+(ptGestoppt()?'jetzt':'ok')+'"><span aria-hidden="true">'+(ptGestoppt()?'○':'✓')+'</span> '+(ptGestoppt()?'Das Board ist angehalten. Drücke in Autodarts auf Start.':'Das Board läuft.')+'</li>':'')+'<li class="'+(b.length===2?'ok':'jetzt')+'"><span aria-hidden="true">'+(b.length===2?'✓':'○')+'</span> Wirf 2 Darts und lass sie stecken. Am Board laut Autodarts: <b>'+(b.length?b.map(ptFeld).map(esc).join(', '):'keine Darts')+'</b>.</li></ul><div class="row">'+(da?'':btn('ad-app-start','Autodarts starten'))+btn('praxis:start',b.length||!da?'Testspiel starten':'Ohne steckende Darts starten','primary',da&&!ptGestoppt()&&!db.active?'':'disabled')+'</div>');
}
// Protokoll für die Fehlersuche: nur Ereignisse und Zustandswechsel, ohne Namen, IDs oder Schlüssel. Wird im Fehlerpaket mitgeschickt.
let dlogBuf=[],dlogPrev={};
function dlog(kind,data={}){dlogBuf.push({t:new Date().toISOString(),k:kind,...data});if(dlogBuf.length>400)dlogBuf.shift();}
function dlogState(kind,key,value,data={}){if(dlogPrev[key]!==value){dlogPrev[key]=value;dlog(kind,{stand:value,...data});}}
// Live-Würfe: jeder Wurf aus dem Wurfeingang erscheint groß auf dem Monitor.
let lvDarts=[];
// Autodarts-Stil: dunkle Scheibe, Single und Doppel/Triple abwechselnd, Zahlen am Rand, Darts als Punkte.
const LV_ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function lvBoard(darts){
 const pt=(r,a)=>{const t=a*Math.PI/180;return (r*Math.sin(t)).toFixed(2)+' '+(-r*Math.cos(t)).toFixed(2);};
 const wedge=(ro,ri,a0,a1,fill)=>'<path d="M'+pt(ro,a0)+' A'+ro+' '+ro+' 0 0 1 '+pt(ro,a1)+' L'+pt(ri,a1)+' A'+ri+' '+ri+' 0 0 0 '+pt(ri,a0)+' Z" fill="'+fill+'"/>';
 let g='';
 LV_ORDER.forEach((v,k)=>{
  const a0=k*18-9,a1=k*18+9,even=k%2===0;
  const sing=even?'#14110f':'#e9dcc2',dbl=even?'#e0283c':'#119a55';
  g+=wedge(107,15.9,a0,a1,sing)+wedge(170,162,a0,a1,dbl)+wedge(107,99,a0,a1,dbl)+wedge(162,107,a0,a1,sing)+wedge(99,15.9,a0,a1,sing);
  g+='<text x="'+pt(183,k*18).split(' ')[0]+'" y="'+pt(183,k*18).split(' ')[1]+'" fill="#e9e6dc" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="middle">'+v+'</text>';
 });
 g+='<circle r="15.9" fill="#119a55"/><circle r="6.35" fill="#e0283c"/>';
 const dots=darts.filter(d=>d.pos).map((d,i,a)=>{const last=i===a.length-1;return '<circle cx="'+d.pos.x.toFixed(1)+'" cy="'+(-d.pos.y).toFixed(1)+'" r="'+(last?6:4.5)+'" fill="'+(last?'#ffd23f':'#4aa3ff')+'" stroke="#0b0d0a" stroke-width="1.5"/>';}).join('');
 return '<svg viewBox="-196 -196 392 392" role="img" aria-label="Dartscheibe mit Würfen" style="width:min(100%,460px);height:auto;display:block;margin:auto"><circle r="195" fill="#0b1220"/><circle r="193" fill="none" stroke="#2fbf71" stroke-width="3"/>'+g+dots+'</svg>';
}
function live(){
 const last=lvDarts.at(-1),pos=lvDarts.filter(e=>e.pos).slice(-30);
 const rows=lvDarts.slice(-12).reverse().map(e=>'<tr><td>'+esc(adTime(e.at))+'</td><td><b>'+esc(e.hit)+'</b></td><td>'+dartPts(e.hit)+'</td><td>'+esc(adPosTxt(e.pos))+'</td></tr>').join('');
 const turn=(last?.aufnahme!=null?lvDarts.filter(e=>e.aufnahme===last.aufnahme):lvDarts).slice(-3).map(e=>'<span class="lv-tok">'+esc(e.hit)+'</span>').join('');
 const down=adLive.reachable===false?'<p class="notice" role="alert"><b>Autodarts läuft nicht.</b> Ohne Autodarts kommen keine Würfe an. '+btn('ad-app-start','Autodarts starten','primary')+'</p>':'';
 return header('Live-Würfe','Jeder Wurf, den Autodarts bucht, erscheint hier. Für den Monitor: Vollbild im Browser (F11).')+down+
  '<div class="lv-strip" aria-label="Würfe dieser Aufnahme">'+(turn||'<span class="muted">Warte auf den ersten Wurf …</span>')+'</div>'+
  card('Dartscheibe',lvBoard(pos))+
  card('Letzter Wurf',last?'<div class="big accent">'+esc(last.hit)+'</div><p>'+dartPts(last.hit)+' Punkte · '+esc(adPosTxt(last.pos))+'</p>':'<p class="muted">Noch kein Wurf seit dem Öffnen dieser Seite.</p>')+
  card('Würfe seit dem Öffnen',lvDarts.length?'<table><tr><th>Zeit</th><th>Feld</th><th>Punkte</th><th>Position</th></tr>'+rows+'</table>':'<p class="muted">'+'Warte auf den ersten Wurf …'+'</p>');
}
function kameratest(){
 const done=ctDone(),n=CT_STEPS.filter(s=>done[s[0]]).length;
 const rated=ctLog.filter(e=>e.rated),ok=rated.filter(e=>e.rated==='ok').length;
 const topT20=ctLog.filter(e=>/^[SDT]20$/.test(e.hit)&&e.pos);
 const flip=topT20.length>=3&&topT20.filter(e=>e.pos.y<0).length>topT20.length/2;
 const steps='<ul class="ct">'+CT_STEPS.map(s=>'<li><label><input type="checkbox" data-action="ct-step:'+s[0]+'" '+(done[s[0]]?'checked':'')+'> <b>'+esc(s[1])+'</b></label><br><small class="muted">'+esc(s[2])+'</small></li>').join('')+'</ul>';
 return header('Kameratest','Prüft Schritt für Schritt, ob Autodarts richtig ankommt. Die Würfe werden hier nur angezeigt, nicht gebucht.')+
  adDiagCard()+
  card('Schritte ('+n+' von '+CT_STEPS.length+')',steps+'<div class="row">'+btn('ct-reset','Zurücksetzen')+'</div>')+
  card('Live-Würfe',(ctHinweis()?'<p>'+esc(ctHinweis())+'</p>':'')+(flip?'<p><b>Hinweis:</b> Würfe auf die 20 liegen unten. Die Höhenachse ist vermutlich gespiegelt. '+btn('ad-inv','Höhenachse umkehren ('+(pref('adInvertY',false)?'aktiv':'aus')+')')+'</p>':'')+(rated.length?'<p>Bewertet: <b>'+ok+' von '+rated.length+'</b> richtig.</p>':'')+adLogHtml(ctLog,true))+
  card('Bericht',btn('ct-report','Testbericht speichern','primary')+' '+btn('ct-clear','Liste leeren')+'<p class="muted"><small>Der Bericht enthält Würfe, Positionen und deine Bewertung, keine Namen und keine Zugangsdaten.</small></p>');
}
// ---- Autodarts-Diagnose ----
let adDiag=null,adDiagAt=0;
async function adDiagLoad(){
 adDiagAt=Date.now();
 try{const r=await fetch('/api/autodarts-feed/diagnose',{cache:'no-store'});adDiag=r.ok?await r.json():{na:true};}catch(e){adDiag={na:true};}
 if(page==='settings'||page==='kameratest')render();
}
// Übersicht je Übung (Auswertung in modules/src/exercise-overview.mjs): Treffer bzw. Quote, Trend.
function exerciseOverviewCard(){
 const rows=EO.exerciseOverview(db.trainingSessionsV1??[],{playerId:db.profile.id});
 if(!rows.length)return card('Übersicht je Übung','<p class="muted">Noch keine abgeschlossene Übung. Danach siehst du hier Treffer, Quote und Trend.</p>');
 const fmt1=x=>x.toFixed(1).replace('.',',');
 const html=rows.map(r=>{
  const main=r.target?r.hits+' Treffer · Quote '+fmt1(r.rate)+' %':'Ø '+fmt1(r.rate)+' Punkte je 3 Darts';
  const unit=r.target?'Prozentpunkte':'Punkte je 3 Darts';
  const trend=r.trend?((r.trend.direction==='up'?'↑ ':r.trend.direction==='down'?'↓ ':'→ ')+fmt1(Math.abs(r.trend.delta))+' '+unit):'–';
  return '<tr><td>'+esc(M.MODES[r.mode]+(r.target?' · '+r.target:''))+'</td><td>'+r.sessions+'</td><td>'+r.darts+'</td><td>'+main+'</td><td>'+trend+'</td></tr>';
 }).join('');
 return card('Übersicht je Übung','<div class="scroll"><table><tr><th>Übung</th><th>Einheiten</th><th>Darts</th><th>Ergebnis</th><th>Trend</th></tr>'+html+'</table></div>');
}
// Reihenfolge sichtbar machen: erst richtige Zahl, dann Scoring, dann Finish.
function sequenceCard(){
 return card('Empfohlene Reihenfolge','<ol><li><b>Richtige Zahl treffen:</b> D20, dann D16 (Zielquote steigt mit der Trainingsleiter).</li><li><b>Scoring:</b> 30+ bis 120+ Punkte je Aufnahme. Die Schwelle steigt erst nach bestandenen Tests.</li><li><b>Finish:</b> Checkout 121, Rest 40 und die Finish-Übungen.</li></ol><small class="muted">Die Trainingsleiter zeigt darunter deine aktuelle Stufe in jedem Bereich.</small>');
}
// Einstellungen rund um Autodarts: Stillehinweis, Abpraller, Wurfarchiv und gemessene Laufzeit
function adEinstellungen(){
 const a=archiv?.status(),mb=n=>(n/1048576).toFixed(1).replace('.',','),sek=String(stilleMs()/1000),b=adZeit.bericht(),ms=n=>n==null?'–':Math.round(n)+' ms';
 return card('Autodarts im Spiel','<label>Hinweis, wenn kein Wurf ankommt<select id="ad-stille">'+choices([['0','aus'],['30','nach 30 Sekunden'],['45','nach 45 Sekunden'],['60','nach 60 Sekunden'],['90','nach 90 Sekunden']],sek)+'</select></label><p><b>Darts gezogen, bevor drei erkannt waren</b> (zum Beispiel nach einem Abpraller)</p><div class="row">'+btn('ad-ergaenzen:0','Nachfragen',pref('adErgaenzen',false)?'':'selected')+btn('ad-ergaenzen:1','Fehlende Darts als Fehlwurf werten',pref('adErgaenzen',false)?'selected':'')+'</div>')+
 card('Wurfarchiv','<p>'+a.anzahl.toLocaleString('de-DE')+' Würfe gespeichert, etwa '+mb(a.bytes)+' MB. '+(a.ort==='localstorage'?'Der große Speicher ist hier nicht verfügbar. Es bleiben nur die neuesten 5.000 Würfe erhalten.':'Es wird nichts automatisch gelöscht.')+'</p>'+(archivFehler?'<p class="notice" role="alert">Speichern im Archiv fehlgeschlagen: '+esc(archivFehler)+'. Die Würfe bleiben vorgemerkt.</p>':'')+btn('archiv-export','Wurfarchiv als Datei sichern')+
 '<details><summary>Laufzeit vom Abruf bis zur Anzeige ('+b.wuerfe+' Würfe seit Programmstart)</summary>'+(b.wuerfe?'<table class="mini"><tr><th>Abschnitt</th><th>Median</th><th>95 % schneller als</th><th>Würfe</th><th>ohne Zeit</th></tr>'+b.abschnitte.map(x=>'<tr><td>'+esc(x.label)+'</td><td>'+ms(x.median)+'</td><td>'+ms(x.p95)+'</td><td>'+x.n+'</td><td>'+x.fehlend+'</td></tr>').join('')+'</table>':'<p class="muted">Noch keine Würfe gemessen.</p>')+'<small class="muted">Die Zeit vom Einschlag bis zur Erkennung in Autodarts ist nicht enthalten. Autodarts liefert dafür keinen Zeitstempel.</small></details>');
}
function adDiagCard(){
 if(typeof fetch!=='function'||typeof location==='undefined'||!/^https?:$/.test(location.protocol||''))return '';
 if(Date.now()-adDiagAt>4000)adDiagLoad();
 const d=adDiag;
 let st;
 if(!d)st='<p class="muted">Lade …</p>';
 else if(d.na)st='<p class="muted">Die Diagnose gibt es nur im PC-Programm.</p>';
 else st='<div class="grid two">'+metric('Autodarts erreichbar',d.reachable?'ja':'nein',d.reachable?'Abfragen: '+d.polls:esc0(d.error||'noch keine Verbindung'))+metric('Würfe erkannt',d.recognizedThrows,'nicht erkannt: '+d.unrecognizedThrows)+'</div><p class="muted">Feld „throws“ im Zustand: <b>'+(d.hasThrowsKey?'vorhanden':'fehlt (noch)')+'</b> · Abfragen mit Würfen: '+d.pollsWithThrows+(d.throwSamples?.length?'</p><code class="diag-code">'+esc(JSON.stringify(d.throwSamples[0]).slice(0,140))+'</code><p class="muted">':'')+'</p>';
 return card('Autodarts-Diagnose',st+'<div class="row">'+btn('ad-diag-save','Diagnose speichern','primary')+btn('ad-diag-refresh','Aktualisieren')+btn('protokoll-save','Protokoll speichern (Autodarts und Kamera)')+(page==='kameratest'?'':nav('kameratest','Kameratest öffnen'))+'</div><small class="muted">Wirf ein paar Darts, dann „Diagnose speichern“. Die Datei zeigt nur den Aufbau der Daten und die Wurfwerte. Namen, IDs, Schlüssel und Zugangsdaten werden entfernt. So lässt sich die Anbindung an dein echtes Autodarts anpassen.</small>');
}
const esc0=t=>esc(String(t));
// ---- Update-Prüfung (GitHub Releases) ----
const UPD_REPO='Thomas-2601/darts-bullseyeclub';
let upd=null,updBusy=false,updAt=0;
const verNum=v=>String(v).replace(/^v/i,'').split('.').map(n=>parseInt(n,10)||0);
const verNewer=(a2,b2)=>{const x=verNum(a2),y=verNum(b2);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);}return false;};
async function updCheck(manual){
 await fassungBereit;if(updBusy||testversion)return;updBusy=true;if(manual){upd={state:'busy'};render();}
 try{
  const r=await fetch('https://api.github.com/repos/'+UPD_REPO+'/releases/latest?_='+Date.now(),{cache:'no-store',headers:{Accept:'application/vnd.github+json'}});
  if(!r.ok)throw Error('GitHub antwortet mit '+r.status);
  const j=await r.json(),latest=String(j.tag_name||'').replace(/^v/i,'');
  if(!/^\d+\.\d+\.\d+$/.test(latest))throw Error('Unbekannte Versionsangabe');
  const assets=(j.assets||[]).map(x=>({name:x.name,url:x.browser_download_url,size:x.size}));
  upd={state:verNewer(latest,R.APP_VERSION)?'new':'current',latest,page:j.html_url,notes:String(j.body||'').slice(0,600),assets,at:Date.now()};
  try{localStorage.setItem('bullseyeclub.updLast',String(Date.now()));}catch(e){}
 }catch(e){upd={state:'error',msg:e.message};}
 finally{updBusy=false;updAt=Date.now();if(manual)render();else topInfo();}
}
const updAsset=(re)=>(upd?.assets||[]).find(x=>re.test(x.name)&&!/-ci\./.test(x.name));
let updLater=false,updRun=null;
let desktopSvc=null,testversion=false;
// PC-Programm: am Electron-Fenster oder daran erkennbar, dass der lokale Update-Dienst antwortet (auch im Browser-Tab).
const isDesktopApp=()=>/Electron/i.test(navigator.userAgent)||desktopSvc===true;
let fassungBereit=null;
try{if(typeof fetch==='function'&&typeof location!=='undefined'&&/^https?:$/.test(location.protocol||''))fassungBereit=fetch('/api/update/progress',{cache:'no-store'}).then(async r=>{desktopSvc=r.ok;testversion=(await r.json()).testversion===true;if(testversion){document.title='BullseyeClub Testversion';topInfo();praxisLaden();render();}}).catch(()=>{});}catch(e){}
// Kopfzeile: Version und Update-Hinweis. Nur dieser kleine Bereich wird neu gezeichnet, die Seite bleibt unverändert.
function topInfo(){
 const el=$('#topinfo');if(!el)return;
 const st=upd?.state;
 const chip=testversion?'<span class="upd-chip test" title="Eigene Testdaten, getrennt von der installierten App. Keine Updates.">Testversion</span>':st==='new'?'<button class="upd-chip" data-action="upd-open">Update '+esc(upd.latest)+' verfügbar</button>':
  st==='busy'?'<span class="upd-chip quiet">prüft …</span>':
  st==='current'?'<span class="upd-chip ok">aktuell</span>':
  st==='error'?'<span class="upd-chip bad" title="'+esc(upd.msg)+'">Update-Prüfung nicht möglich</span>':'';
 el.innerHTML='<button class="nav-toggle" data-action="nav-toggle" aria-controls="nav" aria-expanded="'+menueSichtbar()+'" aria-label="Seitenleiste ein- oder ausblenden" title="Seitenleiste ein- oder ausblenden">☰</button>'+adChip()+chip+'<span class="ver-chip">v'+esc(R.APP_VERSION)+'</span>';
}
// Autodarts-Status in der Kopfzeile: verbunden, nicht gestartet, nicht installiert oder unbekannt
// Autodarts-Status in der Kopfzeile: live aus dem Board Manager (alle 3 Sekunden geprüft)
let adLive={reachable:null,installed:null,checkedAt:0};
function adChip(){
 const v=adStatusView({on:adOn,reachable:adLive.reachable,state:adLive.state,installed:adInstall?false:adLive.installed,offen:db.active&&W.eingang(db).fall?1:0});
 if(v.key==='nicht-installiert')return '<a class="ad-chip bad" href="https://autodarts.io" target="_blank" rel="noopener">'+esc(v.label)+' · herunterladen</a>';
 const cls={ok:'ok',warn:'warn',bad:'bad',ready:'ready',quiet:'quiet'}[v.tone]??'quiet';
 const dot=v.key==='verbunden'?'<span class="ad-dot"></span>✓ ':'';
 if(v.action)return '<button class="ad-chip '+cls+'" data-action="'+v.action+'" title="'+esc(v.title)+'">'+dot+esc(v.label)+'</button>';
 return '<span class="ad-chip '+cls+'" title="'+esc(v.title)+'">'+dot+esc(v.label)+'</span>';
}
// Ein Klick: verbinden (läuft es schon) oder nach kurzer Rückfrage starten und verbinden
async function adConnect(){
 if(adLive.reachable&&adLive.state==='stopped'){notice('Autodarts läuft, aber das Spiel ist nicht gestartet. Klicke in Autodarts Desktop auf Start. BullseyeClub kann das nicht für dich auslösen.');return;}
 if(adLive.reachable){adStart();return;}
 if(!confirm('Autodarts Desktop jetzt starten und verbinden?'))return;
 await adAppStart();
}
let updOpened=false; // Klick auf den Update-Knopf im Kopf: Balken auf jeder Seite zeigen
function updBanner(){
 // Auf Seiten außer Übersicht, Einstellungen und Hilfe reicht der Status in der Kopfzeile.
 if(!['home','settings','help'].includes(page)&&!updRun&&!updOpened)return '';
 if(upd?.state!=='new'||(updLater&&!updRun))return '';
 let right;
 if(updRun?.state==='busy'){const p=updRun.prog||{},mb=x=>(x/1048576).toFixed(1).replace('.',','),pct=p.total?Math.min(100,Math.round(100*p.received/p.total)):null,txt=p.phase==='verify'?(window.BullseyeAndroid?'Datei wird geprüft …':'Signatur wird geprüft …'):p.phase==='install'?'Übergebe an Android …':p.phase==='download'?'Lade Installer: '+mb(p.received)+' von '+mb(p.total||p.received)+' MB'+(pct!=null?' ('+pct+' %)':''):'Starte …';right='<span class="upd-prog"><span>'+txt+'</span><progress max="100" '+(p.phase==='verify'?'value="100"':pct!=null?'value="'+pct+'"':'')+' aria-label="Fortschritt des Updates"></progress></span>';}
 else if(updRun?.state==='started')right=updRun.android?'<span>Android fragt jetzt nach der Bestätigung. Bitte mit „Installieren“ bestätigen, die App startet danach neu.</span>':'<span>Das Update wird jetzt im Hintergrund installiert. BullseyeClub schließt sich kurz und startet danach von selbst mit der neuen Version. Nichts weiter tun.</span>';
 else right='<span class="row">'+btn('upd-now','Jetzt aktualisieren','primary')+btn('upd-later','Später')+'</span>'+(updRun?.state==='error'?'<small class="bad">'+esc(updRun.msg)+'</small>':'');
 return '<div class="upd-banner" role="status"><span><b>Neue Version '+esc(upd.latest)+'</b> ist verfügbar (du hast '+esc(R.APP_VERSION)+').</span>'+right+'</div>';
}
async function updNow(){
 if(!upd||upd.state!=='new')return;
 if(isDesktopApp()){
  const a2=updAsset(/Setup.*\.exe$/i);
  if(!a2){updRun={state:'error',msg:'Kein Installer am Release gefunden. Bitte die Downloadseite öffnen.'};return render();}
  updRun={state:'busy',prog:{}};render();
  const poll=setInterval(async()=>{try{const j=await (await fetch('/api/update/progress',{cache:'no-store'})).json();if(updRun?.state==='busy'){updRun.prog=j;const b=document.querySelector('.upd-banner');if(b)b.outerHTML=updBanner();}}catch(e){}},300);
  try{const r=await fetch('/api/update/install',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:a2.url})}),j=await r.json().catch(()=>({}));
   if(!r.ok)throw Error(j.error||'Update fehlgeschlagen');updRun={state:'started'};}
  catch(e){updRun={state:'error',msg:'Update nicht möglich: '+e.message+' – Alternativ unter Einstellungen → Updates über „Alle Downloads“ von Hand laden.'};}
  finally{clearInterval(poll);}
  render();return;
 }
 if(window.BullseyeAndroid?.downloadApk){
  const a2=updAsset(/\.apk$/i);
  if(!a2){updRun={state:'error',msg:'Kein APK am Release gefunden. Bitte die Downloadseite öffnen.'};return render();}
  updRun={state:'busy',prog:{}};render();
  window.BullseyeAndroid.downloadApk(a2.url);
  await new Promise(res=>{const t=setInterval(()=>{let j={};try{j=JSON.parse(window.BullseyeAndroid.apkProgress());}catch(e){}
   if(j.state==='download')updRun={state:'busy',prog:{phase:'download',received:j.received,total:j.total}};
   else if(j.state==='verify')updRun={state:'busy',prog:{phase:'verify'}};
   else if(j.state==='install')updRun={state:'busy',prog:{phase:'install'}};
   else if(j.state==='confirm'||j.state==='done'){updRun={state:'started',android:true};clearInterval(t);res();}
   else if(j.state==='error'){updRun={state:'error',msg:(j.msg||'Update fehlgeschlagen')+' – Du kannst die APK-Datei auch unter Einstellungen → Updates im Browser laden.'};clearInterval(t);res();}
   const b=document.querySelector('.upd-banner');if(b)b.outerHTML=updBanner();},300);});
  return render();
 }
 if(window.BullseyeAndroid){const a2=updAsset(/\.apk$/i);window.open(a2?a2.url:upd.page,'_blank');return;}
 try{const regs=await navigator.serviceWorker?.getRegistrations?.();for(const r of regs??[])await r.update();}catch(e){}
 location.reload();
}
function updPanel(){
 if(testversion)return card('Updates','<p><b>Testversion '+esc(R.APP_VERSION)+'</b></p><p class="muted">Sie hat eigene Testdaten und installiert keine Updates. Deine normale App bleibt unberührt.</p>');
 const on=pref('updAuto',true),isAndroid=!!window.BullseyeAndroid,isDesktop=isDesktopApp();
 const want=isAndroid?/\.apk$/i:isDesktop?/Setup.*\.exe$/i:null,a2=want?updAsset(want):null;
 let st='<p class="muted">Du hast Version '+esc(R.APP_VERSION)+'. Die Prüfung läuft bei jedem Start und fragt nur öffentlich bei GitHub nach der neuesten Version, es werden keine Daten von dir gesendet.</p>';
 if(upd?.state==='busy')st='<p>Prüfe …</p>';
 else if(upd?.state==='error')st='<p class="bad">Prüfung nicht möglich: '+esc(upd.msg)+'</p>';
 else if(upd?.state==='current')st='<p class="ok">Du hast die neueste Version ('+esc(R.APP_VERSION)+').</p>';
 else if(upd?.state==='new')st='<p><b>Neue Version '+esc(upd.latest)+' ist da</b> (du hast '+esc(R.APP_VERSION)+').</p>'+(upd.notes?'<small class="muted">'+esc(upd.notes.split('\n').slice(0,4).join(' '))+'</small>':'')+'<div class="row">'+(a2?((isDesktop||isDesktopApp()||(isAndroid&&window.BullseyeAndroid?.downloadApk))&&updRun?.state!=='busy'&&updRun?.state!=='started'?btn('upd-now','Jetzt aktualisieren ('+Math.round(a2.size/1048576)+' MB)','primary'):(updRun?.state==='busy'||updRun?.state==='started')?'<span class="muted">Update läuft, siehe Hinweis oben.</span>':'<a class="btn primary" href="'+esc(a2.url)+'" target="_blank" rel="noopener">'+(isAndroid?'APK laden':'Installer laden')+' ('+Math.round(a2.size/1048576)+' MB)</a>'):'')+'<a class="btn" href="'+esc(upd.page)+'" target="_blank" rel="noopener">Alle Downloads</a></div>'+(updRun?.state==='error'?'<small class="bad">'+esc(updRun.msg)+'</small>':'')+(isDesktop?'<small class="muted">Das Update wird im Programm geladen und geprüft, danach startet der Installer und ersetzt die alte Version. Deine Daten bleiben erhalten (vorher gern „Jetzt sichern“).</small>':!want?'<small class="muted">Die Web-App aktualisiert sich selbst: Seite einmal schließen und neu öffnen.</small>':'');
 return card('Updates','<div class="row between"><b>Beim Start nach neuer Version suchen</b>'+btn('upd-auto',on?'an':'aus',on?'primary':'')+'</div>'+st+'<div class="row">'+btn('upd-check','Jetzt prüfen',upd?.state==='new'?'':'primary')+'</div>');
}
// Alle 30 Sekunden nachsehen, ob eine Prüfung fällig ist. GitHub erlaubt anonym nur 60 Anfragen pro Stunde,
// deshalb fragt die App selbst höchstens alle 10 Minuten (manuelles „Jetzt prüfen“ ist davon nicht betroffen).
function updTick(){if(pref('updAuto',true)&&!updBusy&&Date.now()-updAt>=600000)updCheck(false);}
async function updStartup(){
 const updTimer=setInterval(updTick,30000);updTimer?.unref?.(); // in Tests nicht den Prozess offen halten
 if(!pref('updAuto',true))return;
 await updCheck(false);
 if(upd?.state==='error'){setTimeout(()=>updCheck(false),30000);setTimeout(()=>updCheck(false),120000);}
}
function bkPanel(){
 if(!bkTried){bkTried=true;bkLoad();}
 if(!bk)return card('Automatische Sicherung','<p class="muted">Die automatische Sicherung auf Festplatte gibt es nur im installierten BullseyeClub-Programm. Hier kannst du weiter oben eine Datei manuell sichern.</p>');
 const c=bk.config,files=bk.files??[],kb=n=>(n/1024).toFixed(n>1048576?0:1).replace('.',',')+' KB';
 return card('Automatische Sicherung',`<form id="bk-form"><div class="form"><label><input type="checkbox" name="enabled" ${c.enabled?'checked':''}> Automatisch sichern</label><label>Sicherungsordner<input name="dir" value="${esc(c.dir)}"></label><label>Alle … Stunden<input type="number" name="every" min="1" max="168" value="${c.everyHours}"></label><label>Anzahl Sicherungen behalten<input type="number" name="keep" min="1" max="365" value="${c.keep}"></label><label>Alte Sicherungen löschen nach … Tagen (0 = nie)<input type="number" name="maxAge" min="0" max="3650" value="${c.maxAgeDays}"></label></div><div class="row"><button class="primary">Einstellungen speichern</button>${btn('bk-pick','Ordner wählen …')}${btn('bk-now','Jetzt sichern')}${btn('bk-clean','Jetzt aufräumen')}</div></form><p class="muted">Aufgeräumt wird nach jeder Sicherung: es bleiben die neuesten Sicherungen, ältere werden gelöscht. Die neueste bleibt immer. Gelöscht werden nur Dateien dieser App (bullseyeclub-backup-….json) in diesem Ordner.</p>${bkMsg?'<p><b>'+esc(bkMsg)+'</b></p>':''}${files.length?'<small class="muted">'+files.length+' Sicherungen im Ordner:</small><ul>'+files.slice(0,8).map(f=>'<li>'+esc(f.name)+' <small class="muted">('+kb(f.size)+')</small></li>').join('')+(files.length>8?'<li class="muted">… und '+(files.length-8)+' weitere</li>':'')+'</ul>':'<small class="muted">Noch keine Sicherung im Ordner.</small>'}`);
}
function fullBackupPanel(){return card('Vollständige Sicherung · alle Profile','<p class="muted">Alles in einer Datei, für den Umzug auf einen anderen PC. Kein Video.</p>'+'<label>Passwort (freiwillig, verschlüsselt die Datei)<input type="password" id="full-pw" autocomplete="new-password" placeholder="mindestens '+CB.MIN_PASSWORD+' Zeichen"></label>'+btn('full-export','Vollständiges Backup erstellen','primary',fullBusy?'disabled':'')+'<label>Vollständige Sicherung prüfen<input type="file" id="full-import" accept=".json,application/json"></label>'+(vorstand?'<div class="notice"><p><b>Stand vor Version 2.0</b> vom '+esc(vorstand.at.slice(8,10)+'.'+vorstand.at.slice(5,7)+'.'+vorstand.at.slice(0,4))+' liegt unverändert bereit. Damit kommst du zur früheren Version zurück.</p>'+btn('vorstand-export','Als Vollsicherung speichern')+'</div>':vorstandFehler?'<p class="notice" role="alert">Der Stand vor Version 2.0 konnte nicht abgelegt werden. Bitte jetzt ein vollständiges Backup erstellen.</p>':'')+(fullEnc?'<p class="notice">Diese Sicherung ist verschlüsselt. Passwort oben eintragen und auf „Entschlüsseln“ tippen.</p>'+btn('full-decrypt','Entschlüsseln und prüfen','primary')+btn('full-cancel','Abbrechen'):'')+'<small class="muted">Merke dir das Passwort: Es gibt keine Wiederherstellung. Die automatische Sicherung in den Ordner am PC bleibt unverschlüsselt, damit sie ohne Eingabe läuft.</small><p class="muted">Wiederherstellung nur in einer unbenutzten App (z. B. anderer Browser/alternativer Port). Keine Daten überschreiben. Prüfsumme schützt vor versehentlicher Beschädigung, nicht vor absichtlicher Manipulation.</p>'+(fullPending?'<p>'+fullPending.summary.profiles+' Profile · '+fullPending.summary.matches+' X01-Matches · '+fullPending.summary.training+' Trainings · '+fullPending.summary.measurements+' Messsitzungen · laufend: '+esc(fullPending.summary.active??'nein')+'</p>'+fullPending.summary.warnings.map(x=>'<p class="muted">'+esc(x)+'</p>').join('')+(Full.pristine(db)?btn('full-restore','Vollständig wiederherstellen','primary'):'<p class="notice">Bestehende Daten erkannt. Nur selektiven Import verwenden oder einen unbenutzten Browser öffnen.</p>')+btn('full-cancel','Abbrechen'):'') );}
// Spieler-Seite: Profile, Namen, Freunde (aus den Einstellungen ausgelagert).
function players(){return header('Spieler','Spielerprofile, Namen und Freunde.')+card('Spielerprofile','<div class="row between"><b>'+esc(db.profile.name)+'</b><span class="pill">Aktiv</span></div>'+db.friends.map(p=>'<div class="row between spacer"><span>'+esc(p.name)+'</span>'+btn('profile-switch:'+p.id,'Aktivieren')+'</div>').join('')+'<p class="muted">Alle Spieler behalten ihre ID. Gemeinsame Matches werden für beide ausgewertet, Training und Kameramessungen bleiben beim gewählten Profil. Vor einem Profilwechsel beende oder verwerfe die laufende Einheit ausdrücklich.</p>')+card('Dein Profil',`<form id="profile-form" class="row"><label style="flex:1">Spielername<input name="name" value="${esc(db.profile.name)}" required maxlength="80" autocomplete="off"></label><button class="primary">Speichern</button></form>`)+card('Weiteres Spielerprofil erstellen',`<form id="friend-form"><div class="row"><label>Name<input name="name" required maxlength="80" autocomplete="off"></label><button class="primary">Hinzufügen</button></div></form>${db.friends.map(f=>'<p>'+esc(f.name)+'</p>').join('')}`);}
function settings(){const d=db.matchDefaults??{};return header('Einstellungen','Profile, Anzeige, Kamera und Datensicherung.')+setJump()+updPanel()+sec('Spielregeln & Anzeige')+card('Standardregeln (aktives Profil)','<form id="match-defaults-form"><div class="form">'+select('mode','Startpunkte',E.X01_MODES.map(x=>[x,x]),d.mode??501)+select('start','In-Regel',rules,d.start??'straight')+select('end','Out-Regel',rules,d.end??'double')+select('legs','Gewinnlegs',[1,2,3,4,5].map(x=>[x,x]),d.legs??1)+select('sets','Gewinnsets',[1,2,3,4,5].map(x=>[x,x]),d.sets??1)+select('starter','Anwurf',[['alternate','Wechselnd'],['random','Zufällig'],['fixed','Fest'],['loser','Verlierer'],['winner','Gewinner']],d.starter??'alternate')+'</div><button class="primary">Vorgaben speichern</button></form>')+card('Darstellung',palettePicker()+'<p class="muted">Vollbild: F11 wechselt zwischen Fenster und Vollbild, Esc beendet es.</p>')+speechCard()+sec('Daten & Updates')+fullBackupPanel()+'<details class="set-more"><summary>Automatische Sicherung und Teil-Sicherung</summary>'+bkPanel()+card('Teil-Sicherung (JSON)',`<p class="muted">Sichert Training, Akademie, Prüfungen, Matches und Turniere als eine Datei. Zum Zurückholen einzelner Teile. Für den Umzug auf einen anderen PC nimm die vollständige Sicherung.</p><label>Alt-App JSON als schreibgeschütztes Archiv einlesen<input id="legacy-import" type="file" accept="application/json,.json"></label><p class="muted">Alte X01-Statistik bleibt getrennt. Das Archiv überschreibt keine Spiele.</p>${btn('export','JSON sichern')}<label>Eigene Sicherung prüfen<input type="file" id="backup-import" accept=".json,application/json"></label>${backupPending?'<p>Quelle: '+esc(backupPending.preview.sourceName)+' · Ziel: '+esc(db.profile.name)+'</p><p class="muted">Lokale Profil-ID ist kein Identitätsnachweis. Nur deine eigene Sicherung übernehmen.</p>'+Object.entries(backupPending.preview.summary).map(([k,v])=>'<p>'+esc(({trainingSessionsV1:'Training',academyAnswersV1:'Akademie',checkoutExams:'Prüfungen',labHistory:'Lab-Sitzungen',developmentCycles:'Entwicklungszyklen',equipmentSetups:'Dart-Setups',matches:'X01-Matches',doubleCups:'Doppel-K.o.-Turniere',captureJournals:'Kamera-Journale',equipmentTrials:'Materialvergleiche',matchFollowups:'Match-Nachtraining',friends:'Freunde und Profile',trainingPrograms:'Trainingsprogramme',seasonMissions:'Saison-Missionen',teamMatches:'Teamspiele',modeMatches:'Modus-Partien',competitions:'Ligen und Gruppen',swissTournaments:'Schweizer Turniere'})[k]??k)+': '+v.added+' neu, '+v.duplicates+' vorhanden, '+v.skipped+' übersprungen</p>').join('')+'<p class="muted">Nicht importiert: '+Object.entries(backupPending.preview.skipped).map(([k,v])=>esc(k)+': '+v).join(' · ')+' · Profil, Einstellungen, rollierende Ziele, aktive Einheit und Altarchiv bleiben unverändert.</p>'+btn('backup-apply','Eigene Sicherung übernehmen','primary')+btn('backup-cancel','Abbrechen'):''} <a href="../legacy/index.html">Original-App öffnen</a>`)+'</details>'+sec('Autodarts')+adEinstellungen()+adDiagCard()+sec('Kamera & Handy')+card('Kamera & Eingabe',nav('connections','Kamera-Einstellungen öffnen','primary'))+syPanel();}
function careerPortfolio(){
 const r=M.careerCenter(db.competitions,opts()),t=r.totals;
 return card('Karriere-Übersicht',`<div class="grid two">${metric('Titel',t.titles)}${metric('Aufstiege',t.promotions)}${metric('Saisons beendet',t.completedSeasons)}${metric('Match-Siege',t.wins+' / '+t.played)}</div>`+
 (r.seasons.length?'<div class="scroll"><table><tr><th>Saison / Liga</th><th>Platz</th><th>Spiele</th><th>Punkte</th></tr>'+r.seasons.map(x=>'<tr><td>'+x.seasonNo+' · '+esc(x.divisionName)+'</td><td>'+(x.rank??'–')+'</td><td>'+x.played+' / '+(x.played+x.remaining)+'</td><td>'+x.points+(x.complete?'':' / max. '+x.maximumPoints)+'</td></tr>').join('')+'</table></div>':'<p class="muted">Dein Saisonverlauf beginnt mit dem ersten Spiel.</p>'));
}
function formCoachPanel(showForm=false){
 const r=M.coachNext(data(),{...opts(),days:levelDays,goals:db.performanceGoals??M.DEFAULT_GOALS});
 const labels={average:'3-Dart-Average',first9:'First 9',checkout:'Checkout-Dart-Quote'},states={up:'Verbessert',down:'Rückgang',stable:'Stabil',mixed:'Uneinheitlich',insufficient:'Weitere Daten nötig'};
 const f=(v,unit)=>v==null?'–':fmt(v)+(unit==='pp'?' %':'');
 const d=(v,unit)=>v==null?'–':(v>0?'+':'')+fmt(v)+(unit==='pp'?' PP':' Pkt.');
 const form=showForm?card('Formcheck PRO','<p class="muted">'+r.report.days+' Tage gegen gleich lange Vorperiode · '+esc(r.report.rule)+'</p><div class="scroll"><table><tr><th>Messwert</th><th>Aktuell</th><th>Vorher</th><th>Form</th></tr>'+Object.entries(r.report.metrics).map(([k,x])=>'<tr><td>'+esc(labels[k])+'</td><td>'+f(x.current.value,x.unit)+'<br><small>'+x.current.days+' Testtage</small></td><td>'+f(x.previous.value,x.unit)+'<br><small>'+x.previous.days+' Testtage</small></td><td>'+esc(states[x.status])+'<br><small>'+d(x.delta,x.unit)+'</small></td></tr>').join('')+'</table></div><details><summary>Stichproben und Tageswerte</summary>'+Object.entries(r.report.metrics).map(([k,x])=>'<p><b>'+esc(labels[k])+'</b> · Stichprobe '+x.current.sample+' / '+x.previous.sample+' · Abdeckung '+pct(x.current.coverage)+' / '+pct(x.previous.coverage)+' · typischer Tageswert '+f(x.current.medianDay,x.unit)+' / '+f(x.previous.medianDay,x.unit)+'</p>').join('')+'</details><small>'+esc(r.report.note)+'</small>'):'';
 return form+card('Persönlicher Coach 2.0','<div class="row between"><b>'+esc(M.MODES[r.mode])+(r.options.target?' · '+esc(r.options.target):'')+'</b><span class="pill">'+esc(({baseline:'Referenztest',practice:'Gezielte Übung',retest:'Kontrolltest'})[r.kind])+'</span></div><p>'+esc(r.reason)+'</p>'+(r.targetEvidence?'<small>'+r.targetEvidence.attempts+' Zielwürfe · '+r.targetEvidence.days+' Tage · '+pct(r.targetEvidence.pct)+'</small>':'')+'<p class="muted">'+esc(r.notice)+'</p>'+(r.completedToday?'<p>Heute bereits absolviert. Nächste Wiederholung ab '+esc(r.nextDay)+'.</p>':btn('form-coach-start','Empfohlene Einheit starten','primary'))+btn('form-coach-report','Formbericht sichern','quiet'));
}
function level(){
 const goals=M.normalizeGoals(db.performanceGoals??M.DEFAULT_GOALS),r=M.levelCenter(data(),{...opts(),days:levelDays,goals}),c=r.current,p=r.previous;
 const labels={average:'3-Dart-Average',checkout:'Checkout-Dart-Quote (%)',trainingDarts:'Trainingsdarts'};
 const state={insufficient:'Weitere Daten nötig',achieved:'Ziel erreicht','in-progress':'In Arbeit'};
 const delta=(x,d=1)=>x==null?'–':(x>0?'+':'')+fmt(x,d);
 const rows=r.goals.map(x=>'<div class="row between spacer"><div><b>'+esc(labels[x.key])+'</b><br><small>'+esc(state[x.state])+' · '+x.sample+' '+(x.key==='average'?'Darts':x.key==='checkout'?'Versuche':'Einheiten')+'</small></div><b>'+fmt(x.actual,x.key==='trainingDarts'?0:1)+' / '+x.target+'</b></div>'+(x.actual==null?'':bar(x.actual,x.target))+'<small>Änderung zum vorherigen Zeitraum: '+delta(x.delta,x.key==='trainingDarts'?0:1)+(x.key==='checkout'?' Prozentpunkte':'')+'</small>').join('');
 const camera=M.cameraProgress(db.cameraRecords??[],{...opts(),days:levelDays});
 return header('Dein Leistungscenter','Wo du stehst, was sich ändert und was als Nächstes dran ist.')+leistung()+'<details class="mehr-start section breit"><summary>Persönliche Ziele, Formcheck und weitere Auswertungen</summary><div class="mehr-raster">'+
 card('Zeitraum',`<label>Auswertung<select id="level-days">${choices([[7,'7 Tage'],[30,'30 Tage'],[90,'90 Tage']],levelDays)}</select></label><p class="muted">${c.fromDay} – ${c.toDay} · Vergleich: ${p.fromDay} – ${p.toDay}</p>`)+
 formCoachPanel(true)+nav('development','Entwicklungsplan öffnen','primary')+card('Persönliche Ziele',rows+`<details class="spacer"><summary>Ziele bearbeiten (für gewählten Zeitraum)</summary><form id="goal-form"><div class="form"><label>Average<input name="average" type="number" min="1" max="180" required value="${goals.average}"></label><label>Checkout (%)<input name="checkout" type="number" min="1" max="100" required value="${goals.checkout}"></label><label>Trainingsdarts<input name="trainingDarts" type="number" min="1" max="100000" required value="${goals.trainingDarts}"></label></div><button class="primary">Ziele speichern</button></form></details><p class="muted">Average-Ziel ab 5 Legs und 90 Darts; Checkout ab 20 bekannten Abschlussversuchen. Trainingsziel für den gewählten Zeitraum.</p>`)+
 card('501 · Straight-In / Double-Out',`<div class="grid two">${metric('Legs',c.legs)}${metric('First 9',fmt(c.first9),c.first9Legs+' Legs')}${metric('Median Leg-Average',fmt(c.legMedian),c.scorableLegs+' Legs')}${metric('Streuung voller Aufnahmen',fmt(c.fullVisitSD),c.fullVisits+' Aufnahmen')}${metric('Doppel-Zielquote',pct(c.doublePct),c.doubleAttempts+' Versuche')}${metric('Checkout-Abdeckung',pct(c.checkoutCoverage))}</div><p class="muted">Unbekannte oder andere In-Regeln werden ausgeschlossen. ${r.excludedUnknownInRule} ohne In-Regel; ${r.excludedOtherInRule} andere In-Regel (gesamter Bestand bis heute).</p>`)+
 card('Training',`<p>${c.trainingDarts} Darts · ${c.trainingSessions} Einheiten · ${c.trainingDays} aktive Tage</p><p class="muted">Vorperiode: ${p.trainingDarts} Darts · ${p.trainingSessions} Einheiten</p>`)+
 longTrainingPanel()+card('Kamera-Fortschritt',camera.length?'<div class="scroll"><table><tr><th>Board / Ziel</th><th>Darts aktuell / vorher</th><th>Treffer Δ</th><th>Abstand Δ</th></tr>'+camera.map(x=>'<tr><td>'+esc(x.group.boardId+' / '+x.group.calibrationId+' · '+x.target)+'</td><td>'+x.current.count+' / '+x.previous.count+'</td><td>'+delta(x.hitDelta)+' pp</td><td>'+delta(x.errorDeltaMm)+' mm</td></tr>').join('')+'</table></div><p class="muted">Vergleich nur bei gleicher Kalibrierung und Ziel; mindestens 10 je Zeitraum. Abstand zusätzlich bei identischen expliziten Zielkoordinaten.</p>':'<p class="muted">Noch keine echten Kamera-Daten mit bekannten Zielen für den Vergleich.</p>')+
 nav('camera','Trefferbild öffnen')+careerPortfolio()+'</div></details>';
}

const goalLabels={average:'3-Dart-Average',checkout:'Checkout-Dart-Quote (%)',trainingDarts:'Trainingsdarts',rank:'Abschlussplatz (höchstens)',wins:'Siege'};
const goalStates={achieved:'Erreicht',missed:'Nicht erreicht',insufficient:'Zu wenige Daten',collecting:'Daten sammeln','on-target':'Aktuell im Ziel','in-progress':'In Arbeit',provisional:'Vorläufig'};
function goalRows(rows){return rows.map(g=>'<div class="row between spacer"><div><b>'+esc(goalLabels[g.key])+'</b><br><small>'+esc(goalStates[g.state])+(g.sample!=null?' · '+g.sample+' Stichprobe':'')+'</small></div><b>'+fmt(g.value,['rank','wins','trainingDarts'].includes(g.key)?0:1)+' / '+g.target+'</b></div>'+(g.key==='rank'||g.value==null?'':bar(g.value,g.target))+(g.delta==null?'':'<small>Δ zur gleich langen Vorperiode: '+fmt(g.delta,g.key==='trainingDarts'?0:1)+(g.key==='checkout'?' PP':'')+'</small>')).join('');}
function seasonMissionPanel(c){
 const mission=(db.seasonMissions??[]).find(m=>m.seasonId===c.id);
 if(mission){const r=M.seasonMissionReport(c,mission,opts());return card('Saisonziele', '<p>'+r.played+'/'+r.total+' deiner Matches · '+(r.complete?r.achieved+'/4 Ziele erreicht':'Wertung am Saisonende')+'</p>'+goalRows(r.goals));}
 if(c.fixtures.some(f=>f.result))return card('Saisonziele','<p class="muted">Diese Saison hat bereits Ergebnisse. Neue Ziele können vor der nächsten Saison angelegt werden.</p>');
 const own=c.fixtures.filter(f=>f.home===db.profile.id||f.away===db.profile.id).length;
 return card('Saisonziele festlegen','<form id="mission-form"><div class="form"><label>Max. Platz<input name="rank" type="number" min="1" max="8" value="4" required></label><label>Siege<input name="wins" type="number" min="1" max="'+own+'" value="'+Math.ceil(own/2)+'" required></label><label>Average<input name="average" type="number" min="1" max="180" value="50" required></label><label>Checkout (%)<input name="checkout" type="number" min="1" max="100" value="20" required></label></div><button class="primary full">Ziele festlegen</button></form><p class="muted">Nach Festlegung unveränderlich. Keine zusätzlichen XP oder Änderungen an der Liga.</p>');
}
function ladderPanel(detailed=false){
 const r=M.trainingLadders(db.trainingSessionsV1,opts());
 return card('Adaptive Trainingsleiter','<p class="muted">Vier unabhängige Entwicklungsbereiche · je sechs Stufen.</p>'+r.tracks.map(t=>'<div class="row between spacer"><div><b>'+esc(t.title)+' · Stufe '+t.level+'/'+t.totalLevels+'</b><br><small>'+esc(t.stage.label)+' · '+t.passStreak+'/3 bestandene Tests'+(t.mastered?' · höchste Stufe bestätigt':'')+'</small></div>'+(t.available?btn('ladder-start:'+t.id,r.next===t.id?'Empfohlen':'Start',r.next===t.id?'primary':'quiet'):'<small>Ab '+esc(t.nextDay)+'</small>')+'</div>'+bar(t.level,t.totalLevels)+(detailed?'<details><summary>Testregeln und 12-Wochen-Verlauf</summary><p>Bestanden ab '+t.stage.pass+' %, niedriger Test bis '+t.stage.fail+' %. '+(t.expired?'Serie nach Pause zurückgesetzt.':'')+'</p><div class="scroll"><table><tr><th>28-Tage-Abschnitt</th><th>Tests</th><th>Bestanden</th><th>Stufe</th></tr>'+t.milestones.map(m=>'<tr><td>'+m.from.slice(5)+' – '+m.to.slice(5)+'</td><td>'+m.tests+'</td><td>'+m.passes+'</td><td>'+m.startLevel+' → '+m.endLevel+'</td></tr>').join('')+'</table></div>'+(t.observations.length?'<p>Letzte Tests: '+t.observations.slice(-3).map(o=>esc(o.day.slice(5)+' · '+fmt(o.pct)+' % (Stufe '+o.level+')')).join(' / ')+'</p>':'<p>Noch kein passender Test.</p>')+'</details>':'')).join('')+'<p class="muted">'+esc(r.note)+'</p>'+ (detailed?btn('ladder-report','Trainingsverlauf sichern','quiet'):nav('development','Langzeitentwicklung ansehen')));
}
function development(){
 const cycles=(db.developmentCycles??[]).filter(c=>c.playerId===db.profile.id).slice().reverse(),current=cycles.find(c=>Date.parse(c.endsAt)>Date.now());
 const goals=M.normalizeGoals(db.performanceGoals??M.DEFAULT_GOALS);
 let h=header('Dein Entwicklungsplan','Feste Ziele über 7, 28 oder 56 Tage; Fortschritt aus tatsächlichen Einheiten.')+ladderPanel(true);
 if(!current)h+=card('Neuen Zyklus starten','<form id="development-form"><div class="form">'+select('days','Laufzeit',[[7,'7 Tage'],[28,'28 Tage'],[56,'56 Tage']],28)+'<label>Average<input name="average" type="number" min="1" max="180" value="'+goals.average+'" required></label><label>Checkout (%)<input name="checkout" type="number" min="1" max="100" value="'+goals.checkout+'" required></label><label>Trainingsdarts<input name="trainingDarts" type="number" min="1" max="100000" value="'+goals.trainingDarts+'" required></label></div><button class="primary full">Zyklus beginnen</button></form>');
 for(const c of cycles){const r=M.developmentCycleReport(c,data(),opts());h+=card(r.complete?'Abgeschlossener Zyklus':'Aktueller Zyklus','<p>'+esc(c.startedAt.slice(0,10))+' – '+esc(c.endsAt.slice(0,10))+' · '+fmt(r.elapsedDays,1)+' / '+c.days+' Tage</p>'+goalRows(r.goals)+'<p class="muted">'+esc(r.notice)+'</p>'+(r.complete?'<b>'+r.achieved+'/3 Ziele erreicht</b>':nav('program','Trainingsprogramm öffnen')));}
 return h;
}
function equipment(){
 const r=M.equipmentUsage(db.equipmentSetups??[],M.latestLabSessions(db.labHistory??[],db.profile.id),{playerId:db.profile.id});
 let h=header('Deine Dart-Setups','Erfasse Material und vergleiche echte Kamera-Sitzungen nach identischem Setup.')+card('Neues Setup','<form id="equipment-form"><div class="form"><label>Name<input name="name" required maxlength="80" autocomplete="off"></label><label>Gewicht (g, optional)<input name="weight" type="number" min="5" max="50" step="0.1"></label><label>Barrel<input name="barrel" maxlength="100"></label><label>Shaft<input name="shaft" maxlength="100"></label><label>Flight<input name="flight" maxlength="100"></label><label>Spitze<input name="point" maxlength="100"></label></div><label>Notizen<input name="notes" maxlength="500"></label><button class="primary full">Setup speichern</button></form><p class="muted">Verwende bei einem Materialwechsel eine neue Setup-ID. Bestehende Messungen werden nicht verändert.</p><p class="muted">„Damit werfe ich jetzt“ sagt dem Trainingscoach, welche Darts du benutzt. Trefferbilder verschiedener Darts vergleicht er nicht miteinander.</p>');
 for(const e of r.setups)h+=card(e.name,'<p>'+esc([e.weightGrams!=null?e.weightGrams+' g':'',e.barrel,e.shaft,e.flight,e.point].filter(Boolean).join(' · ')||'Keine Materialangaben')+'</p><p>'+e.sessions+' Sitzungen · '+e.darts+' Darts</p><p class="muted">Setup-ID für Journal / Lab: <code>'+esc(e.id)+'</code></p>'+(e.notes?'<p>'+esc(e.notes)+'</p>':'')+(e.archivedAt?'<small>Archiviert</small>':'<div class="row">'+(dartWechsel().at(-1)?.id===e.id?'<span class="pill ok">Deine aktuellen Darts</span>':btn('darts-aktuell:'+e.id,'Damit werfe ich jetzt'))+btn('equipment-archive:'+e.id,'Archivieren')+'</div>'));
 if(r.unregistered.length)h+=card('Externe Setup-IDs','<p>'+r.unregistered.map(esc).join(' · ')+'</p><p class="muted">Messungen bleiben unter ihren ursprünglichen IDs erhalten.</p>');
 const trials=(db.equipmentTrials??[]).filter(t=>t.playerId===db.profile.id).slice().reverse(),available=r.setups.filter(e=>!e.archivedAt),names=new Map(r.setups.map(e=>[e.id,e.name]));
 h+=card('Materialvergleich · A/B-Test',available.length<2?'<p>Erstelle zwei aktive Setups, um einen Vergleich zu starten.</p>':'<form id="trial-form"><div class="form">'+select('setupA','Setup A',available.map(e=>[e.id,e.name]),available[0].id)+select('setupB','Setup B',available.map(e=>[e.id,e.name]),available[1].id)+select('target','Zielfeld',['T20','T19','T18','D20','D16','D10','D8','S20','SB','DB'].map(t=>[t,t]),'T20')+select('count','Darts je Block',[[30,'30'],[60,'60']],30)+select('first','Reihenfolge',[['A','A – B – B – A'],['B','B – A – A – B']],'A')+'</div><button class="primary full">Vergleich starten</button></form><p class="muted">Vier Sitzungen innerhalb von 14 Tagen. Gleiche Quelle, Board und Kalibrierung, ausschließlich dasselbe Ziel. Importiere die Messsitzungen anschließend im Performance Lab.</p>');
 for(const t of trials){
  const report=M.equipmentTrialReport(t,db.labHistory??[],opts()),candidates=M.trialCandidates(t,db.equipmentTrials??[],db.labHistory??[],opts());
  const label=report.invalid?'Korrektur prüfen':report.complete?'Abgeschlossen':report.expired?'Zeitraum beendet':'In Arbeit';
  const display=(x)=>fmt(x.hitPct,1)+' % ('+x.hits+'/'+x.attempts+')';
  const delta=report.hitDelta==null?'–':(report.hitDelta>0?'+':'')+fmt(report.hitDelta,1)+' Prozentpunkte';
  h+=card((names.get(t.setupA)??t.setupA)+' vs. '+(names.get(t.setupB)??t.setupB),' <p>'+esc(t.target)+' · '+t.dartsPerBlock+' Darts pro Block · '+label+' · '+esc(t.startedAt.slice(0,10))+' – '+esc(t.endsAt.slice(0,10))+'</p>'+report.blocks.map(b=>'<div class="row between spacer"><div><b>Block '+b.index+' · '+esc(names.get(b.setupId)??b.setupId)+'</b><br><small>'+(!b.linked?'Offen':b.valid?'Revision '+b.revision+(b.revised?' · korrigiert':''):'Zuordnung nicht mehr gültig')+'</small></div><b>'+ (b.valid?pct(b.hitPct):'–')+'</b></div>').join('')+
  (report.nextIndex!==null&&candidates.length?'<form id="trial-link-form" data-id="'+esc(t.id)+'">'+select('session','Passende Messsitzung',candidates.map(s=>[s.key,s.startedAt.slice(0,16).replace('T',' ')+' · '+s.sessionId+' · '+s.boardId]),candidates[0].key)+'<button class="primary full">Block zuordnen</button></form>':report.nextIndex!==null?'<p class="muted">Noch keine passende Messsitzung für den nächsten Block.</p>':'')+(t.links.length?btn('trial-unlink:'+t.id,'Letzte Zuordnung lösen'):'')+
  '<div class="grid two spacer">'+metric('Setup A',report.a.attempts?display(report.a):'–')+metric('Setup B',report.b.attempts?display(report.b):'–')+'</div>'+ (report.complete?'<p>Trefferdifferenz B − A: '+delta+'</p><p>Mittlerer Zielabstand: A '+fmt(report.a.meanErrorMm)+' mm · B '+fmt(report.b.meanErrorMm)+' mm</p><p>Gruppierungsdurchmesser: A '+fmt(report.a.groupingMm)+' mm · B '+fmt(report.b.groupingMm)+' mm</p><p>95-%-Wilson: A '+fmt(report.a.interval.low)+'–'+fmt(report.a.interval.high)+' % · B '+fmt(report.b.interval.low)+'–'+fmt(report.b.interval.high)+' %</p><p><b>'+esc({A:'Deskriptiver Hinweis zugunsten A',B:'Deskriptiver Hinweis zugunsten B',unclear:'Kein klarer Unterschied','not-comparable':'Treffergeometrie widersprüchlich'}[report.indication])+'</b></p>':'<p class="muted">Eine vergleichende Bewertung folgt nach vier gültigen Blöcken.</p>')+
  '<p class="muted">'+esc(report.notice)+' Abstand nur bei vollständig gültigen Koordinaten und identischem Zielpunkt.</p>'+btn('trial-report:'+t.id,'Versuchsbericht sichern'));
 }
 return h+nav('lab','Messungen auswerten öffnen');
}
const PALETTES=[['gruen','Clubhouse Grün'],['pub','Pub Rot'],['navy','Navy Blau'],['holz','Holz & Gold'],['hell','Clean Hell']],PALETTE_KEY='bullseyeclub.palette';
function currentPalette(){try{const v=localStorage.getItem(PALETTE_KEY);if(PALETTES.some(p=>p[0]===v))return v;}catch(e){}return db.uiTheme==='light'?'hell':'gruen';}
/* Das gewählte Thema gilt für <html>. Alte Einstellung „helles Design“ wird als Clean Hell übernommen. */
function applyPalette(){if(!document.documentElement?.dataset)return;document.documentElement.dataset.theme=currentPalette();}
function palettePicker(){const cur=currentPalette();return '<p class="muted">Ein Klick wechselt das Farbthema sofort. Die Vorschau zeigt Hintergrund, Fläche, Akzent und Text.</p><div class="palette-grid" role="group" aria-label="Farbthema">'+PALETTES.map(([id,label])=>'<button data-action="palette:'+id+'" class="palette-chip'+(id===cur?' selected':'')+'" data-palette="'+id+'" aria-pressed="'+(id===cur)+'"><span class="pv" aria-hidden="true"><span class="pv-panel"><span class="pv-line"></span><span class="pv-btn"></span></span></span><span class="pv-label">'+esc(label)+'</span></button>').join('')+'</div>';}
// Kurze Anleitung in der App (aufklappbar, damit die Seite übersichtlich bleibt)
// Update-Verlauf aus der CHANGELOG.md, neueste Version zuerst und aufgeklappt
function updateHistoryHtml(){
 const blocks=CHANGELOG.split(/^# /m).filter(x=>x.trim());
 return blocks.map((blk,i)=>{const lines=blk.split(/\r?\n/),title=lines[0].trim(),bullets=lines.slice(1).filter(l=>l.startsWith('- ')).map(l=>l.slice(2));
  return '<details class="hb"'+(i===0?' open':'')+'><summary>'+esc(title)+'</summary><ul>'+bullets.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul></details>';}).join('');
}
// Handbuch: eigene Seite unter Hilfe, Inhalt in handbuch-inhalt.mjs
function handbuch(){
 const figs=s=>s.img?`<figure class="hb-fig"><img src="handbuch/${s.img[0]}" alt="${esc(s.img[1])}" loading="lazy"><figcaption>${esc(s.img[1])}</figcaption></figure>`:'';
 return header('Handbuch',`So funktioniert BullseyeClub, Version ${R.APP_VERSION}.`)+nav('help','Zurück zur Hilfe')+
  handbuchTeile().map((s,i)=>`<details class="hb hb-sec"${i===0?' open':''}><summary>${esc(s.t)}</summary>${s.b}${figs(s)}</details>`).join('');
}
function help(){return header('Hilfe & Version','BullseyeClub · Version '+R.APP_VERSION+' (Datenformat '+R.RELEASE+')')+
 card('Handbuch','<p class="muted">Bedienung, Autodarts, Training, Trefferbild und Sicherung, mit Bildern.</p>'+nav('handbuch','Handbuch öffnen','primary'))+card('Update-Verlauf','<div class="hb-list">'+updateHistoryHtml()+'</div>')+card('Erste Schritte','<ol><li>Unter System → Spieler deinen Namen und Freunde hinterlegen.</li><li>Autodarts Desktop starten. Steht oben „Verbunden“, zählen deine Würfe von selbst.</li><li>Unter Spielen X01 oder ein anderes Spiel wählen.</li><li>Nach dem Finish das Ergebnis speichern. Unter Statistik findest du die Auswertung.</li><li>Im Training eine Übung oder den Tagesplan starten.</li></ol><div class="row wrap">'+nav('settings','Profil öffnen')+nav('play','Spielen','primary')+'</div>')+
 card('Laufende Einheiten','<p>Du kannst eine laufende Einheit über die Übersicht fortsetzen. Beim Start einer anderen Einheit fragt die App nach: fortsetzen, verwerfen oder abbrechen. Ein fertiges Ergebnis kannst du vorher speichern.</p>')+
 card('iPhone & PC','<p>Auf dem iPhone die private Seite in Safari öffnen. Über Teilen → Zum Home-Bildschirm kannst du sie als Symbol hinzufügen, sofern diese Option verfügbar ist. Am PC im Browser öffnen.</p><p>Die private Web-App benötigt zum zuverlässigen Start eine Internetverbindung. Keine garantierte Offline-Nutzung, keine native App.</p>')+
 card('Daten schützen','<p>Deine Spieldaten liegen lokal in diesem Browser, nicht in einem gemeinsamen Konto. Benutze möglichst nur einen Tab. Ein Wechsel zu einem anderen Gerät oder Browser übernimmt die Daten nicht automatisch.</p><p>Speichere regelmäßig ein vollständiges Backup. Einlesen lässt es sich nur in einer leeren App, damit nichts überschrieben wird.</p>'+nav('settings','Zur Datensicherung','primary'))+
 card('Trefferbild und Autodarts','<p>Deine Würfe kommen direkt aus Autodarts. Das Performance Lab wertet zusätzlich importierte Messdaten aus.</p>'+nav('camera','Trefferbild öffnen'))+
 card('Release-Status','<p>Private Vorabversion für den Praxistest. Online-Multiplayer, geräteübergreifende Synchronisation und echte Kamera-Verbindung sind nicht enthalten. Die Computergegner basieren auf Modellannahmen.</p><p class="muted">Version '+R.RELEASE+' · Computergegner 4</p>');}
function more(){return header('Alle Funktionen','Wähle einen Bereich.')+groups.map(([label,keys])=>'<section class="section"><h2>'+esc(label)+'</h2><div class="grid two">'+keys.map(p=>'<button class="tile" data-nav="'+p+'"><b>'+esc(pages[p])+'</b><small>'+esc(descriptions[p]??'Deine Übersicht')+'</small></button>').join('')+'</div></section>').join('');}
function cameraLinks(){
 const port=localScan?.cameraPort;
 if(!LC.localCameraAllowed(location)||!Number.isInteger(port)||port<1024||port>65535)return '<p class="muted">Lokalen Status aktualisieren, um die Adresse des gestarteten Camera Lab zu ermitteln.</p>';
 const base='http://127.0.0.1:'+port;
 return '<div class="row">'+nav('kamera','Im Programm öffnen','primary')+'<a class="link-button" href="'+base+'/rig" target="_blank" rel="noopener">Kameras einrichten</a><a class="link-button" href="'+base+'/" target="_blank" rel="noopener">Erkennung öffnen</a><a class="link-button" href="'+base+'/library" target="_blank" rel="noopener">Video Center</a></div>';
}
function connections(){
 return header('Kamera & Eingabe','Lokale Verbindung am Windows-PC')+
 card('Aktives Profil','<div class="row between"><b>'+esc(db.profile.name)+'</b>'+nav('settings','Profil wechseln')+'</div><p class="muted">Messsitzungen werden erst nach deiner Bestätigung dem angezeigten Profil zugeordnet. Ein Match erhält dadurch keine zusätzlichen Darts.</p>')+
 card('Bevorzugte Eingabequelle','<form id="camera-source-form">'+select('source','Eingabe',Object.entries(Profiles.SOURCE_LABELS),db.cameraSourcePreference??'manual')+'<button class="primary spacer">Speichern</button></form><p class="muted">Die Auswahl merkt deine Präferenz. Im freien X01-Einzeldartmodus kann die eigene Kamera auf ausdrückliche Freigabe je Dart buchen. Autodarts ist noch keine bestätigte Live-Schnittstelle.</p>')+
 card('Eigene Kamera',cameraLinks()+btn('local-camera-refresh','Verbindung prüfen','primary')+(localScanError?'<p class="notice">'+esc(localScanError)+'</p>':'')+(localScan?'<p>'+esc(localScan.enabled?'Lokale Messdaten-Brücke erreichbar':'Brücke deaktiviert')+' · '+localScan.journals.length+' Sitzungen im Eingang</p>':'')+nav('lab','Messsitzungen prüfen')+'<p class="muted">Drei Kameras optional prüfen, kalibrieren, Treffer bestätigen. Ein Rückpraller wird als MISS manuell bestätigt; Entnahme erzeugt keinen Dart.</p>')+
 card('Autodarts','<p>Autodarts separat starten. Das Diagnose-Skript im Kamera-Ordner erfasst Schnittstelleninformationen, keine Zugangsdaten. Nicht gleichzeitig auf dieselben Kameras zugreifen.</p>')+
 card('Video & Kalibrierung','<p>Im Camera Lab: Aufnahme, Mindestscore und Zielordner, Kalibrierprofile, Gerätecheck. Im Video Center Clips vergleichen.</p>'+cameraLinks())+card('Anleitung',nav('help','Hilfe öffnen'));
}

function cameraData(){return cameraDemo?M.demoCapture(db.profile.id):(db.cameraRecords??[]);}
function cameraState(){
 const records=cameraData(),groups=M.captureGroups(records,db.profile.id);
 const group=groups.find(g=>g.key===cameraGroup)??groups[0];
 return {groups,group,report:M.cameraReport(records,{playerId:db.profile.id,group:group?.key,target:cameraTarget||undefined})};
}
// Trefferbild: eine Seite auf Basis der Autodarts-Würfe
function camera(){
 return header('Trefferbild','Wo deine Darts landen, auch neben der Scheibe.')+TK.karte(tk,karteDaten())+'<details class="mehr-start section breit"><summary>Würfe je Tag</summary><div class="mehr-raster">'+adWurfCard()+'</div></details>'+
  card('Messdaten (Performance Lab)','<p class="muted">Eigene Messdaten importierst und vergleichst du im Performance Lab.</p><div class="row wrap">'+nav('lab','Messdaten importieren')+nav('lablong','Wochenvergleich')+'</div>');
}
function labSelection(){
 const sessions=labDemoMode?[M.labDemo(db.profile.id)]:M.latestLabSessions(db.labHistory??[],db.profile.id);
 const session=sessions[labIndex]??sessions[0],targets=session?[...new Set(session.darts.map(d=>d.target).filter(Boolean))].sort():[];
 const target=targets.includes(labTarget)?labTarget:targets[0];
 return {sessions,session,targets,target,report:target?M.labTargetReport(session,target):null};
}
function labLongReport(){
 const {session,target}=labSelection();
 return session&&target?M.labLongitudinal(labDemoMode?[session]:db.labHistory??[],{reference:session,target,asOf:session.endedAt,weeks:labLongWeeks,allowDemo:labDemoMode}):null;
}
function adWurfCard(){
 const rows=wurfeLoad().filter(r=>r.spieler===db.profile.id);
 if(!rows.length)return card('Autodarts-Würfe','<p class="muted">Noch keine Würfe gespeichert. Sobald BullseyeClub läuft, werden Autodarts-Würfe automatisch mit Zeit und Position gesichert.</p>');
 const weeks=labLongWeeks,since=Date.now()-weeks*7*864e5;
 const inW=rows.filter(r=>Date.parse(r.t)>=since);
 const days=new Set(rows.map(r=>String(r.t).slice(0,10)));
 const first=rows.map(r=>String(r.t)).sort()[0].slice(0,10);
 const pts=inW.filter(r=>r.pos).map(r=>({token:r.hit,pos:r.pos}));
 const wk={};for(const r of inW){const k=String(r.t).slice(0,10);wk[k]=(wk[k]??0)+1;}
 const wkRows=Object.keys(wk).sort().reverse().map(k=>'<tr><td>'+esc(k)+'</td><td>'+wk[k]+'</td></tr>').join('');
 return card('Autodarts-Würfe',
  '<label>Zeitraum<select id="lablong-weeks">'+choices([4,8,12].map(n=>[n,'letzte '+n+' Wochen']),weeks)+'</select></label>'+
  '<div class="grid dashboard-grid">'+metric('Darts gesamt',rows.length,'seit '+first)+metric('Darts im Zeitraum',inW.length,'letzte '+weeks+' Wochen')+metric('Tage mit Würfen',days.size,'gesamt')+'</div>'+
  '<div class="grid two"><div>'+gvBoardSvg(pts,[],{})+'<p class="muted">'+pts.length+' Würfe mit Position im Zeitraum</p></div><div><div class="scroll"><table><tr><th>Tag</th><th>Darts</th></tr>'+(wkRows||'<tr><td colspan="2">Keine Würfe im Zeitraum</td></tr>')+'</table></div></div></div>');
}
function lablong(){
 const {sessions,session,targets,target}=labSelection(),r=labLongReport(),mm=n=>n==null?'–':fmt(n)+' mm',delta=(n,u)=>n==null?'–':(n>0?'+':'')+fmt(n)+' '+u;
 let h=header('Trefferbild über Wochen','Dein gemessenes Trefferbild über '+labLongWeeks+' Wochen.')+nav('camera','Zurück zum Trefferbild');
 
 if(!session)return h+card('Keine Messdaten','Importiere eine echte Kamera-Sitzung im Performance Lab.');
 h+=card('Vergleichsbestand',`<label>Stichtag / Referenzsitzung<select id="lablong-session">${choices(sessions.map((s,i)=>[i,s.endedAt.slice(0,10)+' · '+s.equipmentId+' · '+s.sessionId]),sessions.indexOf(session))}</select></label><div class="grid two"><label>Zielfeld<select id="lablong-target">${choices(targets.map(t=>[t,t]),target)}</select></label><label>Zeitraum<select id="lablong-weeks">${choices([4,8,12].map(n=>[n,n+' Wochen']),labLongWeeks)}</select></label></div><p class="muted">${esc(session.boardId)} / ${esc(session.calibrationId)} · ${esc(session.equipmentId)}</p>`);
 if(!r)return h+card('Kein bekanntes Zielfeld','Für die Zielanalyse muss ein beabsichtigtes Zielfeld dokumentiert sein.');
 if(r.blocked)return h+card('Vergleich gesperrt',esc(r.reason));
 const a=r.summary,c=r.comparison,o=r.order,table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 h+=card('Messbestand · '+r.from+' bis '+r.to,'<div class="grid dashboard-grid">'+metric('Trefferquote',pct(a.hitPct),a.hits+' / '+a.attempts+' Darts')+metric('Sitzungen',a.sessions,a.days+' Tage')+metric('R90',mm(a.spatial.r90),'90 % innerhalb dieses Zielabstands')+'</div><p class="muted">'+a.conflicts+' Geometriekonflikte · '+a.unknownTargets+' ohne Ziel · '+a.spatial.sample+' vollständig gemessene Zielwürfe. '+esc(r.note)+'</p>');
 h+=card('Wochenverlauf',table(['Bis','Würfe','Treffer','Quote','R90'],r.buckets.map(b=>[b.to,b.attempts,b.hits,pct(b.hitPct),mm(b.spatial.r90)]))+'<p class="muted">Auch kleine Stichproben werden deskriptiv angezeigt. Leere Zeiträume bleiben leer.</p>');
 h+=card('Erste gegen zweite Hälfte','<div class="grid two">'+metric('Erste Hälfte',pct(c.earlier.hitPct),c.earlier.attempts+' Darts')+metric('Zweite Hälfte',pct(c.recent.hitPct),c.recent.attempts+' Darts')+metric('Trefferentwicklung',delta(c.hitDelta,'PP'))+metric('R90-Entwicklung',delta(c.r90DeltaMm,'mm'))+'</div>'+(!c.comparable?'<p class="muted">Noch nicht genug vergleichbare Daten in beiden Hälften.</p>':'<small>Positiv bei Treffern, negativ bei R90 = beobachtete Verbesserung.</small>'));
 h+=card('Dart 1, 2 und 3', '<p>'+o.visits+' vollständige Aufnahmen · '+o.sessions+' Sitzungen. Ausgeschlossen: '+o.excluded.incomplete+' unvollständig, '+o.excluded.mixed+' gemischt, '+o.excluded.conflict+' Konflikte.</p>'+table(['Dart','Treffer','Quote','R90','Streuung RMS','Bias X / Y'],o.rows.map(v=>[v.dartNo,v.hits+'/'+v.sample,pct(v.hitPct),mm(v.spatial.r90),mm(v.spatial.centeredRms),v.spatial.comparable?fmt(v.spatial.biasX)+' / '+fmt(v.spatial.biasY)+' mm':'–']))+'<p>Mittlerer maximaler Abstand innerhalb einer Aufnahme: '+mm(o.groupingMeanMm)+'</p>'+table(['Übergang','Vorher','Stichprobe','Treffer danach'],o.transitions.map(t=>[t.from+' → '+t.to,t.previousHit?'Treffer':'Fehlwurf',t.sample,pct(t.hitPct)]))+'<p class="muted">Nur vollständige Aufnahmen auf dasselbe Zielfeld; Übergangsquote ab 20 Beobachtungen aus zwei Sitzungen. X rechts, Y unten. Keine Aussage über Ermüdung oder Ursache.</p>'+(o.advice?'<p>Beobachtung: Dart '+o.advice.dartNo+' hat die niedrigste Quote. '+esc(o.advice.note)+'</p>':''));
 h+=card('Setups im selben Zeitraum',table(['Setup','Würfe','Quote','Differenz','R90-Differenz'],r.setups.map(t=>[t.equipmentId,t.attempts,pct(t.hitPct),delta(t.hitDelta,'PP'),delta(t.r90DeltaMm,'mm')]))+'<p class="muted">Differenz zum gewählten Setup; keine Materialempfehlung aus unkontrollierten Messungen.</p>');
 h+=card('Gemeinsames Trefferbild',r.points.length?'<canvas id="lablong-board" class="dartboard" width="420" height="420" style="width:100%;max-width:420px;display:block;margin:auto" aria-label="Gemessenes Trefferbild"></canvas><p class="muted">'+r.points.length+' gemessene Punkte · '+r.outsidePlot+' außerhalb der Darstellung. Grün = Treffer, Orange = Abweichung, Blau = dokumentierter Zielpunkt.</p>':'Keine gültigen gemessenen Koordinaten.');
 return h+(labDemoMode?'':card('Nächster Schritt','<p>Manuell '+(o.advice?90:30)+' Darts auf '+esc(target)+' üben. Für die Messauswertung anschließend eine echte Sitzung importieren.</p><div class="row wrap">'+btn('lablong-train','Training starten','primary')+btn('lablong-export','Messbericht exportieren')+'</div>'));
}
function cameraProfilePanel(session){
 const p=M.cameraProfile(labDemoMode?[session]:db.labHistory??[],{reference:session,asOf:session.endedAt,days:precisionDays,allowDemo:labDemoMode});
 if(p.blocked)return card('Dein Wurfprofil','<p class="notice">'+esc(p.reason)+'</p>');
 const group={scoring:'Triple / Scoring',double:'Doppel',bull:'Bull',single:'Single'};
 const cat={sameSegment:'Ring',clockwise:'Nachbar ↻',counterClockwise:'Nachbar ↺',other:'Andere Felder',miss:'Fehl'};
 const rows=p.rows.slice().sort((a,b)=>a.group.localeCompare(b.group)||b.attempts-a.attempts||a.target.localeCompare(b.target));
 const comparison=p.scoringComparison;
 return card('Wurfprofil · '+precisionDays+' Tage','<p class="muted">Bis '+esc(session.endedAt.slice(0,10))+' · '+p.sessions+' Sitzungen · gleiches Board, Kalibrierung und Material.</p><div class="grid dashboard-grid">'+metric('Würfe',p.darts)+metric('Bekanntes Ziel',p.knownTargets)+metric('Ohne Ziel',p.unknownTargets)+'</div><p>'+esc(p.note)+'</p><h3>Scoring-Zielvergleich</h3><div class="grid dashboard-grid">'+p.scoring.map(r=>metric(r.target,fmt(r.average3),r.attempts+' Darts · '+r.sessions+' Sitzungen')).join('')+'</div>'+(comparison?'<p>Beobachteter Trainingsvorsprung: '+esc(comparison.leader)+' gegenüber '+esc(comparison.second)+' · '+fmt(comparison.delta)+' Punkte pro 3 Darts. Kein Beweis einer besseren Match-Strategie.</p>':'<p class="muted">Mindestens zwei vergleichbare Sitzungen und 60 Zielwürfe je Feld nötig.</p>')+
 '<details><summary>Alle Zielfelder und Fehlwürfe</summary><div class="scroll"><table><tr><th>Ziel</th><th>Treffer</th><th>Quote</th><th>Ring</th><th>↻</th><th>↺</th><th>Sonst / Fehl</th><th>Messabdeckung</th><th>Bias X / Y</th></tr>'+rows.map(r=>'<tr><td>'+esc(r.target)+'</td><td>'+r.hits+'/'+r.attempts+'</td><td>'+pct(r.hitPct)+'</td><td>'+r.miss.sameSegment+'</td><td>'+r.miss.clockwise+'</td><td>'+r.miss.counterClockwise+'</td><td>'+(r.miss.other+r.miss.miss)+'</td><td>'+pct(r.positionCoveragePct)+'</td><td>'+(r.bias?fmt(r.bias.x)+' / '+fmt(r.bias.y)+' mm':'–')+'</td></tr>').join('')+'</table></div><p class="muted">Bias nur bei mindestens 20 vollständig gemessenen Zielwürfen mit identischem Zielpunkt; X positiv rechts, Y positiv unten. Richtung entlang der Board-Zahlen, nicht automatisch eine Ursache der Wurftechnik. Kein Ziel = keine Zielquote.</p></details>'+
 '<h3>Dein nächstes Training</h3>'+p.blocks.map(b=>'<div class="row between spacer"><div><b>'+esc(b.target)+' · 30 Darts</b><p class="muted">'+esc(group[b.group])+' · '+esc(b.reason)+' · '+(b.phase==='baseline'?'Referenztest':b.attempts+' bisherige Zielwürfe')+'</p></div>'+(!labDemoMode?btn('camera-profile-train:'+b.target,'Starten','primary'):'')+'</div>').join('')+
 '<p class="muted">Manuelles Training zählt getrennt von Kamera-Messdaten. Für einen messbaren Vergleich danach eine neue echte Kamerasitzung importieren.</p>'+(labDemoMode?'':btn('camera-profile-export','Wurfprofil sichern')));
}
function journalStatusPanel(){
 const rows=M.cameraJournalStatus(db.captureJournals??[],db.profile.id);
 return card('Kamera-Journalstatus','<p class="muted">Dateiimport, kein Live-Verbindungsstatus. Für Windows: normalisiertes Journal über das lokale Hilfsprogramm erstellen und im Performance Lab prüfen.</p>'+(rows.length?rows.slice(0,8).map(r=>'<details><summary>'+esc(r.boardId)+' · '+esc(r.sessionId)+' · '+r.cursor+' Meldungen</summary><p>Quelle: '+esc(r.source)+' · Kalibrierung: '+esc(r.calibrationId)+'</p><p>Letztes Ereignis: '+esc(r.lastAt??'–')+'</p><p>Letzter Checkpoint: '+esc(r.lastCheckpoint??'–')+'</p><p>Korrekturen: '+r.corrections+' · Rücknahmen: '+r.retractions+' · '+r.unconfirmed+' Meldungen nach Checkpoint</p></details>').join(''):'<p>Noch kein Journal übernommen.</p>')+nav('lab','Journal importieren'));
}
function localCameraPanel(){
 if(!LC.localCameraAllowed(location))return card('Lokale Kamera-Brücke','<p class="muted">Am Windows-PC über START-KAMERA-LOKAL-WINDOWS.bat öffnen. Auf dieser Seite bleibt der Dateiimport verfügbar.</p>');
 const s=localScan,js=s?.journals??[],errors=(s?.files??[]).filter(f=>f.state==='error');
 return card('Lokale Kamera-Brücke','<p class="muted">Normalisierte Dateien werden lokal geprüft. Für die experimentelle Autodarts-Diagnose am Board-PC AUTODARTS-DIAGNOSE-WINDOWS.bat starten. Keine automatische Übernahme in laufende Spiele.</p><div class="row wrap">'+btn('local-camera-refresh',localScanBusy?'Lädt …':'Jetzt aktualisieren','primary',localScanBusy?'disabled':'')+btn('local-camera-auto',localScanAuto?'Status-Automatik stoppen':'Status automatisch aktualisieren')+'</div>'+(localScanError?'<p class="notice">'+esc(localScanError)+'</p>':'')+(s?'<p>'+esc(s.enabled?(s.scanning?'Scanner arbeitet':'Lokale Brücke aktiv'):'Lokale Brücke deaktiviert')+' · '+esc(s.lastScan??'–')+'</p>':'')+(s?.error?'<p class="notice">'+esc(s.error)+'</p>':'')+js.map(j=>'<div class="row between spacer"><div><b>'+esc(j.sessionId)+'</b><br><small>'+esc(j.source)+' · '+esc(j.boardId)+' · '+j.darts+' Darts · Revision '+j.revision+(j.dirty?' · unbestätigt':'')+'</small></div>'+btn('local-camera-preview:'+j.id,'Prüfen')+'</div>').join('')+(errors.length?'<details><summary>'+errors.length+' fehlerhafte Dateien</summary>'+errors.map(f=>'<p>'+esc(f.name)+' · '+esc(f.reason)+'</p>').join('')+'</details>':'')+(s?.enabled?'<small>'+js.length+' Journale · '+(s.files??[]).length+' Eingabedateien. Neue Daten werden erst nach ausdrücklicher Bestätigung gespeichert.</small>':''));
}
async function refreshLocalCamera(){
 if(localScanBusy||!LC.localCameraAllowed(location))return;
 const seq=++localScanSeq;localScanBusy=true;localScanError='';
 try{const r=await LC.localCameraStatus(location);if(seq===localScanSeq)localScan=r;}
 catch(e){if(seq===localScanSeq)localScanError=e.message;}
 finally{if(seq===localScanSeq){localScanBusy=false;if(page==='lab'||page==='connections'||page==='kamera'||page==='active')render();if(localScanAuto&&page==='lab'){clearTimeout(localScanTimer);localScanTimer=setTimeout(refreshLocalCamera,4000);}}}
}
function lab(){
 const {sessions,session,targets,target,report:r}=labSelection(),mm=n=>n==null?'–':fmt(n)+' mm';
 let h=header('Messungen auswerten','Gemessene Würfe, Gruppierung und Materialvergleich.')+nav('lablong','Trefferbild über Wochen öffnen','primary')+card('Kamera-Sitzungen','<div class="row between"><b>Sitzungsimport</b><span class="pill">'+(adLive.reachable?'Autodarts läuft':'Autodarts aus')+'</span></div><p class="muted">Lokaler Import unseres Sitzungsformats v2, zusätzlich zu den Würfen aus Autodarts.</p><label>JSON- oder CSV-Sitzung importieren<input type="file" id="lab-import" accept=".json,.csv,application/json,text/csv"></label><div class="row spacer">'+btn('lab-template','JSON-Vorlage')+btn('lab-csv-template','CSV-Vorlage')+'</div>');
 h+=localCameraPanel();
 h+=card('Kamera-Brücke',`<p><b>Zielprofil: ${esc(db.profile.name)}</b></p><p class="muted">Lokales Ereignisjournal für Würfe, Korrekturen und Wiederholungen. Würfe aus Autodarts werden direkt übernommen.</p><label>Journal-Datei prüfen<input type="file" id="bridge-import" accept=".json,application/json"></label>${bridgePending?'<p>'+esc(bridgePending.demo?'DEMO · Nicht speicherbar':bridgePending.result.journal.sessionId)+'</p><div class="grid two">'+metric('Sequenz',bridgePending.result.cursor)+metric('Neue Meldungen',bridgePending.result.added)+metric('Wiederholungen',bridgePending.result.duplicates)+metric('Korrekturen',bridgePending.result.corrections)+metric('Aktive Darts',bridgePending.result.darts.length)+metric('Sitzungsrevisionen',bridgePending.result.snapshots.length)+'</div><p class="muted">'+(bridgePending.result.dirty?'Offene Würfe: erst nach nächstem Checkpoint in der Statistik.':'Alle Würfe im letzten Checkpoint.')+'</p>'+(bridgePending.demo?'':btn('bridge-apply','Journal übernehmen','primary'))+btn('bridge-cancel','Schließen'):''}`);
 if(labPending)h+=card('Sitzung prüfen', '<p><b>Zielprofil: '+esc(db.profile.name)+'</b></p><p>'+esc(labPending.sessionId)+' · Revision '+labPending.revision+' · '+labPending.darts.length+' Darts · Setup '+esc(labPending.equipmentId)+'</p><p>'+labPending.darts.filter(d=>d.geometryMatches===false).length+' Geometriekonflikte</p><div class="row">'+btn('lab-save','Übernehmen','primary')+btn('lab-cancel','Verwerfen')+'</div>');
 
 if(!session)return h+card('Noch keine Sitzungen','Importiere eine echte Sitzung, oder warte auf Würfe aus Autodarts.');
 h+=card('Sitzung',`<label>Auswahl<select id="lab-session">${choices(sessions.map((s,i)=>[i,s.startedAt.slice(0,10)+' · '+s.equipmentId+' · '+s.darts.length+' Darts · R'+s.revision]),sessions.indexOf(session))}</select></label><p class="muted">${esc(session.boardId)} / ${esc(session.calibrationId)} · ${esc(session.sessionId)}</p><label>Zielfeld<select id="lab-target">${choices(targets.map(t=>[t,t]),target)}</select></label>`);
 const qual=M.sessionQuality(session);
 h+=card('Messdaten-Qualität','<div class="grid dashboard-grid">'+metric('Bekannte Ziele',pct(qual.targetCoveragePct),qual.knownTargets+' / '+qual.darts)+metric('Gültige Koordinaten',pct(qual.coordinateCoveragePct),qual.usableCoordinates+' / '+qual.darts)+metric('Geometriekonflikte',qual.geometryConflicts,qual.missingCoordinates+' ohne Koordinaten')+'</div><p class="muted">Fehlende Koordinaten oder Zielfelder werden nicht geschätzt. Abweichende Geometrie fließt nicht in räumliche Kennzahlen ein.</p>');
 h+=cameraProfilePanel(session);
 if(target&&!labDemoMode){const a=M.aimExperiment(db.labHistory??[],{reference:session,target,asOf:session.endedAt,days:precisionDays});h+=card('Zielpunkt-Experiment',a.eligible?'<p class="muted">'+esc(a.note)+'</p><div class="grid two">'+metric('Frühere Zielwürfe',a.trainingDarts)+metric('Prüfstichprobe',a.holdoutDarts)+metric('Versatz horizontal',fmt(a.offset.x)+' mm')+metric('Versatz vertikal',fmt(a.offset.y)+' mm')+metric('Prüfung ohne Versatz',fmt(a.objective==='points'?a.holdout.baseline.average3:a.holdout.baseline.hitPct)+(a.objective==='points'?' Pkt / 3':' %'))+metric('Prüfung mit Versatz',fmt(a.objective==='points'?a.holdout.shifted.average3:a.holdout.shifted.hitPct)+(a.objective==='points'?' Pkt / 3':' %'))+'</div><p>'+ (a.suggestRetest?'Kandidat für einen neuen kontrollierten Vergleich.':'Kein positiver Kandidat in der Prüfstichprobe.')+'</p><small>Positiv: rechts / unten. Keine automatische Änderung deiner Zielwahl.</small>':'<p class="muted">'+esc(a.reason)+'</p>');}

 if(!r)return h+card('Keine bekannten Ziele','Feldtreffer ohne Ziel bleiben erhalten, aber nicht als Zielquote bewertet.');
 h+='<div class="grid dashboard-grid">'+metric('Zieltreffer',pct(r.targetHitPct),r.knownTargets+' Darts')+metric('Abstand',mm(r.meanErrorMm),r.knownTargetPoints+' Zielpunkte')+metric('Gruppierung',mm(r.grouping.meanDiameterMm),r.grouping.visits+' vollständige Aufnahmen')+'</div>';
 const precision=M.precisionReport(labDemoMode?[session]:db.labHistory??[],{reference:session,target,asOf:session.endedAt,days:precisionDays,allowDemo:labDemoMode});
 h+=card('Präzisionsprofil', '<label>Zeitraum bis ausgewählte Sitzung<select id="precision-days">'+choices([7,30,90].map(n=>[n,n+' Tage']),precisionDays)+'</select></label>'+(precision.blocked?'<p class="notice">'+esc(precision.reason)+'</p>':'<p class="muted">'+precision.sessions+' Sitzungen · '+precision.attempts+' Zielwürfe · '+esc(session.endedAt.slice(0,10))+'</p><div class="grid two">'+metric('R50',mm(precision.spatial.r50))+metric('R90',mm(precision.spatial.r90))+metric('Innerhalb 10 mm',pct(precision.spatial.within10))+metric('Innerhalb 20 mm',pct(precision.spatial.within20))+'</div><p class="muted">'+esc(precision.note)+'</p>'+(precision.spatial.comparable?'<div class="grid two">'+metric('Seitliche Abweichung',mm(precision.spatial.biasX),'positiv: rechts')+metric('Höhenabweichung',mm(precision.spatial.biasY),'positiv: unten')+'</div>':'<p>Für Distanzkennzahlen fehlen vollständig vergleichbare Messdaten.</p>')+'<h3>Treffer je Dart in der Aufnahme</h3><div class="scroll"><table><tr><th>Dart</th><th>Treffer</th><th>Quote</th></tr>'+precision.rows.map(x=>'<tr><td>'+x.dartNo+'</td><td>'+x.hits+' / '+x.attempts+'</td><td>'+pct(x.hitPct)+'</td></tr>').join('')+'</table></div><p class="muted">'+precision.completeVisits+' vollständige Aufnahmen · 0 / 1 / 2 / 3 Treffer: '+Object.values(precision.patterns).join(' / ')+'</p>'+(precision.advice?'<p class="muted">'+esc(precision.advice.message)+'</p>':'')+(precision.topMisses.length?'<h3>Häufigste Abweichungen</h3>'+precision.topMisses.map(x=>'<div class="row between"><b>'+esc(x.field)+'</b><span>'+x.count+' · '+pct(x.pct)+'</span></div>').join(''):'')+(!labDemoMode?btn('precision-report','Präzisionsbericht sichern'):'') ));
 const retest=M.labRetest(labDemoMode?[session]:db.labHistory??[],{reference:session,target,asOf:S.now(),allowDemo:labDemoMode});
 const delta=(n,unit)=>n==null?'–':(n>0?'+':'')+fmt(n)+' '+unit;
 h+=card('Persönlicher Wiederholungstest','<p>'+esc(retest.reason)+'</p><div class="grid two">'+metric('Zielfeld',target)+metric('Messumfang',retest.plan.attempts+' Darts')+'</div>'+
 (retest.baseline?'<p>Ausgangstest: '+esc(retest.baseline.startedAt.slice(0,10))+' · '+retest.baseline.hits+'/'+retest.baseline.attempts+' Treffer</p>':'')+
 (retest.retest?'<p>Wiederholung: '+esc(retest.retest.startedAt.slice(0,10))+' · '+retest.retest.hits+'/'+retest.retest.attempts+' Treffer</p><div class="grid two">'+metric('Trefferquote Δ',delta(retest.comparison.hitDelta,'PP'))+metric('R90 Δ',delta(retest.comparison.r90Delta,'mm'))+metric('Nachbarfeld-Fehler Δ',delta(retest.comparison.neighborDelta,'Darts'))+metric('Ringfehler Δ',delta(retest.comparison.ringDelta,'Darts'))+'</div><p class="muted">'+(retest.comparison.spatialComparable?'Negativer Zielabstand = näher am Ziel.':'Kein vollständig vergleichbarer gemessener Zielpunkt.')+' '+retest.skipped+' nicht passende spätere Sitzungen übersprungen.</p>':'')+
 '<details><summary>So führst du den Test durch</summary><ol>'+retest.plan.instructions.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol><p class="muted">Tagesgrenze: UTC. Manuelles Training zählt separat, nicht als Kamera-Wiederholungstest.</p></details>'+
 (btn('retest-train:'+target,'30 Darts gezielt üben','primary')+btn('retest-report','Testbericht sichern')));
 const density=M.spatialDensity(session,target),spread=M.spatialSpread(session,target);
 h+=card('Trefferbild',r.positions?btn('lab-density',labDensityMode?'Einzelpunkte anzeigen':'Dichtekarte anzeigen')+(labDensityMode?'<p class="muted">10 mm Raster · '+density.maxCount+' Darts im dichtesten Feld · '+density.outsidePlot+' außerhalb der Karte</p>':'')+'<canvas id="lab-board" width="800" height="800" aria-label="Gemessene Trefferpositionen"></canvas>':'<p>Keine räumlich nutzbaren Koordinaten.</p>');
 const miss=M.labFieldDistance(session,target,{zoomMm:aimZoomMm}),z=miss.zoom;
 h+=card('Knapp daneben · Zielfeldabstand','<div class="grid dashboard-grid">'+metric('Fehlwürfe bis 5 mm',miss.measuredMisses?miss.nearMisses+' / '+miss.measuredMisses:'–')+metric('Ø Abstand bei Fehlwurf',mm(miss.meanMissDistanceMm))+metric('Nicht lokalisierte Fehlwürfe',miss.unmeasuredMisses,miss.misses+' Fehlwürfe gesamt')+'</div><div class="scroll"><table><tr><th>Abstand zum Zielfeld</th><th>Fehlwürfe</th></tr>'+miss.bins.map(b=>'<tr><td>'+esc(b.label)+'</td><td>'+b.count+'</td></tr>').join('')+'</table></div><p class="muted">'+esc(miss.note)+'</p>');
 h+=card('Zielpunkt-Zoom','<label>Ausschnitt<select id="aim-zoom">'+choices([20,40,80].map(n=>[n,'±'+n+' mm']),aimZoomMm)+'</select></label>'+(z.aimPoint?'<canvas id="aim-zoom-board" width="640" height="640" aria-label="Gemessene Treffer relativ zum expliziten Zielpunkt"></canvas><div class="capture-legend"><span>● Zieltreffer</span><span>● Abweichung</span><span>＋ Zielpunkt</span></div><p>'+z.visible.length+' sichtbar · '+z.outside+' außerhalb des Ausschnitts · '+z.missing+' ohne gültigen Zielpunkt und Trefferposition.</p><p class="muted">X: rechts positiv; Y: unten positiv. '+(z.complete?'Alle Zielwürfe erfasst.':'Unvollständige Messreihe: keine Aussage über alle Würfe.')+'</p>':'<p class="muted">'+(z.multipleAims?'Mehrere Zielpunkte; kein gemeinsamer Zoom.':'Keine gültige explizite Zielkoordinate vorhanden.')+'</p>')+(!labDemoMode?btn('aim-distance-report','Zielfeldabstand sichern'):''));
 h+=card('Streuungsrichtung',spread.comparable?'<div class="grid two">'+metric('Hauptachse',mm(spread.majorRmsMm))+metric('Nebenachse',mm(spread.minorRmsMm))+metric('Richtung',spread.angleDeg==null?'–':fmt(spread.angleDeg)+'°')+metric('Gemessene Darts',spread.sample)+'</div><p class="muted">RMS um den Schwerpunkt; Winkel relativ zur waagerechten Board-Achse. Keine Diagnose der Wurftechnik.</p>':'Mindestens 10 gemessene Darts mit gleichem expliziten Zielpunkt erforderlich.');
 const prior=sessions.find(s=>s.sessionId!==session.sessionId&&s.endedAt<=session.startedAt&&['source','boardId','calibrationId','equipmentId'].every(k=>s[k]===session[k])&&s.darts.some(d=>d.target===target));
 if(prior){const c=M.compareLabSessions(prior,session,target);h+=card('Vergleich mit vorheriger Sitzung','<p>'+esc(prior.startedAt.slice(0,10))+' → '+esc(session.startedAt.slice(0,10))+'</p><div class="grid two">'+metric('Trefferquote Δ',c.hitDelta==null?'–':fmt(c.hitDelta)+' PP',c.previous.count+' / '+c.current.count+' Zielwürfe')+metric('Abstand Δ',mm(c.errorDeltaMm))+metric('Gruppierung Δ',mm(c.groupingDeltaMm))+'</div><p class="muted">Mind. 20 Zielwürfe je Sitzung; Distanz nur mit identischem Zielpunkt und je 20 gemessenen Darts. Keine Kausalität.</p>');}
 h+=card('Abweichungen','<div class="grid two">'+metric('Nachbarsegmente',r.neighborMisses)+metric('Falscher Ring',r.wrongRing)+metric('RMS-Streuung',mm(r.dispersionRmsMm))+metric('Ø Paarabstand',mm(r.grouping.meanPairMm))+'</div><p class="muted">Gruppierung nur bei drei bekannten Treffern mit identischem explizitem Zielpunkt.</p><div class="scroll"><table><tr><th>Feld</th><th>Treffer</th></tr>'+Object.entries(r.hitMap).sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<tr><td>'+esc(k)+'</td><td>'+n+'</td></tr>').join('')+'</table></div>');
 h+=card('Verlauf in dieser Sitzung','<div class="grid two">'+metric('Erstes Drittel',pct(r.phase.firstPct),mm(r.phase.firstErrorMm))+metric('Letztes Drittel',pct(r.phase.lastPct),mm(r.phase.lastErrorMm))+'</div><p class="muted">Je '+r.phase.samplePerPhase+' Zielwürfe. Ab 10 je Abschnitt, Distanz nur bei gleicher Zielkoordinate. Unterschiede beweisen keine Ermüdung.</p>');
 if(!labDemoMode){const trend=M.labTrendSeries(db.labHistory??[],{playerId:db.profile.id,source:session.source,boardId:session.boardId,calibrationId:session.calibrationId,equipmentId:session.equipmentId,target});
 const t=trend.comparison;
 h+=card('Langzeittrend',`<div class="grid two">${metric('Trefferquote Δ',t.hitDelta==null?'–':fmt(t.hitDelta)+' PP')}${metric('Zielabstand Δ',mm(t.errorDeltaMm))}</div><p class="muted">${esc(trend.notice)}</p><div class="scroll"><table><tr><th>Sitzung</th><th>Versuche</th><th>Quote</th><th>Abstand</th></tr>${trend.points.map(p=>'<tr><td>'+esc(p.startedAt.slice(0,10))+'</td><td>'+p.attempts+'</td><td>'+pct(p.hitPct)+'</td><td>'+mm(p.errorMm)+'</td></tr>').join('')}</table></div>`);}
 const eq=M.equipmentComparison(sessions,target).filter(x=>x.boardId===session.boardId&&x.calibrationId===session.calibrationId&&x.source===session.source);
 h+=card('Materialvergleich',eq.length?'<div class="scroll"><table><tr><th>Setup</th><th>Darts</th><th>Quote</th><th>Zielpunkt (mm)</th><th>Abstand</th></tr>'+eq.map(x=>'<tr><td>'+esc(x.equipmentId)+'</td><td>'+x.attempts+'</td><td>'+pct(x.hitPct)+'</td><td>'+esc(x.aimPoint?JSON.parse(x.aimPoint).slice(1).join(' / '):'–')+'</td><td>'+mm(x.errorMm)+'</td></tr>').join('')+'</table></div><p class="muted">Mind. 20 Darts; dieselbe Quelle, Kalibrierung und Ziel. Abstand nur bei einheitlichem Zielpunkt je Setup; bei unterschiedlichem Zielpunkt nicht vergleichen. Keine Materialwirkung ableiten.</p>':'<p class="muted">Noch kein echter Vergleich vorhanden.</p>');
 if(!labDemoMode){const coach=M.labCoach(db.labHistory??[],{...opts(),source:session.source,boardId:session.boardId,calibrationId:session.calibrationId,equipmentId:session.equipmentId});h+=card('Coach · letzte 30 Tage','<p class="muted">'+esc(coach.reason)+'</p>'+coach.recommendations.map(r=>'<div class="row between spacer"><div><b>'+esc(r.target)+' · '+pct(r.hitPct)+'</b><br><small>'+r.attempts+' Versuche · '+esc(r.reason)+'</small></div>'+btn('lab-coach-train:'+r.target,'30 Darts')+'</div>').join(''));}
 const recommendations=labDemoMode?[]:M.labRecommendations(session);
 return h+card('Gezielt trainieren',recommendations.length?recommendations.map(r=>'<div class="row between spacer"><div><b>'+esc(r.target)+'</b><br><small>'+pct(r.hitPct)+' · '+r.attempts+' Darts</small></div>'+btn('lab-train:'+r.target,'30 Darts')+'</div>').join(''):'<p class="muted">Mindestens 20 echte Zielwürfe pro Feld nötig.</p>');
}
const PLAN_FOKUS=[['auto','Automatisch nach Belegen'],['scoring','Scoring'],['doubles','Doppel'],['checkout','Checkout'],['precision','Präzision']];
function program(){
 const programs=eigenePlaene(),p=programs.find(p=>p.id===programId)??programs.at(-1),kopf=header('Dein Trainingsprogramm','Eingangstest, Einheiten nach deinen Ergebnissen, Abschlusstest.');
 const form=card('Neues Programm',`<form id="program-form"><div class="form"><label>Dauer<select name="weeks">${choices([4,8,12].map(n=>[n,n+' Wochen']),4)}</select></label><label>Minuten<select name="minutes">${choices([15,20,30,45,60].map(n=>[n,n]),30)}</select></label><label>Trainingsrhythmus<select name="days">${choices([['1,3,5','Mo · Mi · Fr'],['2,4,6','Di · Do · Sa'],['6,7','Sa · So'],['1,2,3,4,5','Mo bis Fr'],['1,2,3,4,5,6,7','Täglich']],'1,3,5')}</select></label><label>Fokus<select name="goal">${choices([['auto','Automatisch'],['balanced','Ausgewogen'],['scoring','Scoring'],['doubles','Doppel'],['checkout','Checkout'],['precision','Präzision']],'auto')}</select></label><label>Wunschdoppel (freiwillig)<select name="wunschdoppel">${choices([['','Keins'],...['D20','D16','D10','D8','D12','D18','D4','D2','DB'].map(d=>[d,d==='DB'?'Bull':d])],'')}</select></label></div><label class="haken"><input type="checkbox" name="dynamisch" value="ja" checked> Plan nach jeder Einheit an meine Ergebnisse anpassen</label><button class="primary full">Programm anlegen</button></form>`);
 if(!p)return kopf+auftragKarte()+form+CA.auftragVerlauf(auftraege());programId=p.id;
 const st=planStand(p),r=st.fortschritt,dyn=!!p.dynamisch,l=M.levelCenter(data(),{...opts(),days:30});
 let h=kopf+abschlussKarte()+auftragKarte()+(st.naechste||p.pause?CA.heuteKarte(st,true):card('Programm abgeschlossen','<p>Alle Termine liegen hinter dir. Unten siehst du den Vergleich von Eingangs- und Abschlusstest.</p>','breit'));
 h+='<div class="grid dashboard-grid">'+metric('Übungen',r.completed+' / '+r.total)+metric('Darts',r.darts)+metric('Ausgelassen',r.overdue,r.overdue?'Wird nicht nachgestapelt':'')+metric('Zeitraum',p.weeks+' Wochen','bis '+p.until)+'</div>';
 h+=dyn?card('Steuerung','<div class="form"><label>Schwerpunkt<select id="plan-fokus">'+choices(PLAN_FOKUS,p.wunschGoal??'auto')+'</select></label>'+(programs.length>1?'<label>Aktives Programm<select id="program-select">'+choices(programs.map(p=>[p.id,p.start+' · '+p.weeks+' Wochen']),p.id)+'</select></label>':'')+'</div><div class="row">'+(p.pause?btn('plan-weiter:'+p.id,'Plan fortsetzen','primary'):btn('plan-pause:'+p.id,'Plan pausieren'))+'</div><p class="muted">Angeheftete, laufende und erledigte Aufgaben ändert der Plan nie.</p>')+CA.revisionen(p):
  card('Deine Programme','<label>Aktives Programm<select id="program-select">'+choices(programs.map(p=>[p.id,p.start+' · '+p.weeks+' Wochen']),p.id)+'</select></label><p>Dieser Plan bleibt, wie er angelegt wurde.</p>'+btn('plan-auto:'+p.id,'Automatische Anpassung einschalten','primary'))+card('Plan anpassen',`<label>Neuer Fokus<select id="replan-goal">${choices([['auto','Automatisch'],['ladder','Adaptive Trainingsleiter'],['balanced','Ausgewogen'],['scoring','Scoring'],['doubles','Doppel'],['checkout','Checkout'],['precision','Präzision']],replanGoal)}</select></label>${btn('replan-preview','Vorschau berechnen')}${replanPending?.id===p.id?'<p>'+esc(replanPending.result.reason)+' · '+replanPending.result.changedDays.length+' Tage.</p>'+ (replanPending.result.changedDays.length?btn('replan-apply','Änderung übernehmen','primary'):''):''}<p class="muted">Nur offene zukünftige Entwicklungstage. Eingangstest, Wiederholungstest und erledigte Übungen bleiben erhalten. Revisionen: ${p.revision??0}.</p>`);
 h+=CA.kalender({...st,tauschListe:dyn?TAUSCH():[],offen:planTagOffen});
 h+=CA.auftragVerlauf(auftraege());
 h+=card('Eingangs- und Wiederholungstest','<div class="scroll"><table><tr><th>Übung</th><th>Start</th><th>Ende</th><th>Δ</th></tr>'+r.comparisons.map(x=>'<tr><td>'+esc(x.target??'Scoring Ø')+'</td><td>'+fmt(x.baseline)+'</td><td>'+fmt(x.retest)+'</td><td>'+fmt(x.delta)+'</td></tr>').join('')+'</table></div><p class="muted">Identische Testkonfigurationen. Änderung wird nur bei Retest an einem späteren Kalendertag gezeigt. Doppelquoten in Prozent, Änderung in Prozentpunkten.</p>');
 h+=card('Übertrag ins Match','<div class="grid two">'+metric('Average, letzte 30 Tage',fmt(l.current.average),'davor '+fmt(l.previous.average)+' · '+l.current.legs+' gegen '+l.previous.legs+' Legs')+metric('Checkout, letzte 30 Tage',pct(l.current.checkout),'davor '+pct(l.previous.checkout)+' · '+l.current.checkoutAttempts+' gegen '+l.previous.checkoutAttempts+' Versuche')+'</div><p class="muted">501 Double-Out. Getrennt vom Training, weil im Match andere Bedingungen gelten. Kein Beweis für eine Wirkung des Trainings.</p>');
 return h+'<details class="mehr-start section breit"><summary>Neues Programm anlegen</summary>'+form+'</details>';
}

// Cricket, Killer, Partyspiele und alle anderen Spiele außer X01, aus gespeicherten Spielen
function bestenlisteKarte(ab){
 const l=SA.bestenliste(db,[db.profile,...db.friends],{ab});
 return card('Bestenliste der anderen Spiele',l.length?l.map((s,i)=>'<details class="bestenliste"'+(i<3?' open':'')+'><summary>'+esc(s.titel)+' <small class="muted">'+s.partien+(s.partien===1?' Partie':' Partien')+'</small></summary><div class="scroll"><table><tr><th>Platz</th><th>Spieler</th><th>Siege</th><th>Bestwert</th></tr>'+s.leute.map((z,j)=>'<tr><td>'+(z.duelle?j+1:'–')+'</td><td>'+esc(z.name)+'</td><td>'+(z.duelle?z.siege+' von '+z.duelle:'nur allein gespielt')+'</td><td>'+(z.best?esc(z.best.text)+' <small class="muted">'+z.best.datum.slice(8,10)+'.'+z.best.datum.slice(5,7)+'.</small>':'–')+'</td></tr>').join('')+'</table></div></details>').join('')+'<p class="muted">Sortiert nach Siegen, dann nach Siegquote und Bestwert. Siege gegen den Computer zählen mit, Spiele allein nur für den Bestwert. Bei Cricket, Around the Clock und Gotcha zählen die wenigsten Darts eines Siegers.</p>':'<p class="muted">In diesem Zeitraum gibt es noch kein gespeichertes Cricket, Killer, Partyspiel oder Doppel.</p>'+nav('play','Spiel vorbereiten'));
}
function club(){
 const people=[db.profile,...db.friends],r=M.friendLeaderboard(S.getLegs(db),people,{...opts(),days:clubDays}),records=M.personalRecords(S.getLegs(db),opts());
 return header('Deine Clubhouse-Rangliste','501 im Duell mit Freunden, dazu die Bestenliste aller anderen Spiele.')+
 card('Zeitraum',`<label>Auswertung<select id="club-days">${choices([7,30,90,365].map(n=>[n,n+' Tage']),clubDays)}</select></label><p class="muted">${r.fromDay} – ${r.toDay}</p>`)+
 card('Rangliste 501','<p class="muted">Direkte Zweierpartien mit Freunden, 501 Straight-In und Double-Out.</p><div class="scroll"><table><tr><th>Platz</th><th>Spieler</th><th>Legs / Siege</th><th>Average</th><th>Checkout</th></tr>'+r.rows.map(p=>'<tr><td>'+(p.rank??'–')+'</td><td>'+esc(p.name)+'</td><td>'+p.legs+' / '+p.wins+'</td><td>'+fmt(p.average)+'</td><td>'+pct(p.checkout)+' <small>('+p.checkoutAttempts+')</small></td></tr>').join('')+'</table></div><p class="muted">Rang nach ungerundetem Average erst ab 5 Legs und 90 bekannten Darts. Keine Bots, keine Solo-Spiele, keine Liga-Karriere. Checkout nur bekannte Abschlussversuche.</p>'+nav('settings','Freunde verwalten'))+
 bestenlisteKarte(r.fromDay)+
 card('Deine 501-Rekorde','<div class="grid two">'+metric('Höchste Aufnahme',records.highestVisit??'–')+metric('Höchstes Finish',records.highestFinish??'–')+metric('Kürzestes gewonnenes Leg',records.shortestWonLeg??'–','Darts')+metric('180er',records.n180)+'</div><p class="muted">Alle eigenen abgeschlossenen 501 Straight-In / Double-Out Legs, inklusive Training gegen Computer und Karriere; getrennt von Freundesrangliste.</p>');
}
function swissPanel(){
 const list=db.swissTournaments??[],rec=list.find(x=>x.id===swissId)??list.at(-1);
 let h=card('Schweizer System',(swissNotice?'<p class="muted">'+esc(swissNotice)+'</p>':'')+'<form id="swiss-form"><label>Turniername<input name="name" required maxlength="80" placeholder="Clubabend"></label>'+pickPanel('swiss-form')+'<label>Teilnehmer (eine Zeile je Name, mindestens 4)<textarea name="players" rows="5" required></textarea></label><label>Runden (leer = Standard)<input name="rounds" type="number" min="1" max="50"></label><button class="full">Turnier anlegen</button></form>');
 if(list.length)h+=card('Schweizer Turniere',list.slice().reverse().map(x=>'<div class="row between spacer"><b>'+esc(x.name)+'</b>'+btn('swiss-select:'+x.id,x.id===rec?.id?'Ausgewählt':'Öffnen',x.id===rec?.id?'primary':'')+'</div>').join(''));
 if(!rec)return h;
 const st=SV.status(rec.t);
 h+=card(rec.name,'<p>'+esc(st.text)+'</p>'+(st.phase==='ready'||st.phase==='between'?btn('swiss-next:'+rec.id,'Nächste Runde auslosen','primary'):'')+(st.phase==='running'?'<form id="swiss-result"><input type="hidden" name="tid" value="'+esc(rec.id)+'"><label>Paarung<select name="pair">'+SV.openPairs(rec.t).map(o=>'<option value="'+esc(o.value)+'">'+esc(o.label)+'</option>').join('')+'</select></label><div class="form"><label>Legs links<input name="legsA" type="number" min="0" max="50" required></label><label>Legs rechts<input name="legsB" type="number" min="0" max="50" required></label></div><button class="full primary">Ergebnis speichern</button></form>':''));
 h+=card('Tabelle',SV.standingRows(rec.t).length?'<div class="scroll"><table><tr><th>#</th><th>Spieler</th><th>Pkt.</th><th>S</th><th>N</th><th>Legs +</th><th>Legs −</th></tr>'+SV.standingRows(rec.t).map(r=>'<tr><td>'+r.place+'</td><td>'+esc(r.name)+'</td><td>'+r.points+'</td><td>'+r.wins+'</td><td>'+r.losses+'</td><td>'+r.legsWon+'</td><td>'+r.legsLost+'</td></tr>').join('')+'</table></div>':'<p>Noch keine Ergebnisse.</p>');
 return h;
}
// 0.27.1 AP04: Gruppenturnier. Teilnehmer sind Namen; Ergebnisse werden als Legs eingetragen (manuell, ohne Spielprotokoll).
let groupId=null;
const groupList=()=>db.groupCups??[];
function curGroup(){const l=groupList();return l.find(x=>x.id===groupId)??l.at(-1)??null;}
function saveGroup(g){const list=groupList();commit({...db,groupCups:list.some(x=>x.id===g.id)?list.map(x=>x.id===g.id?g:x):[...list,g]});}
function openGroupPairs(g){
 const out=[];
 for(const grp of g.groups){
  const ps=grp.players;
  for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
   const done=g.groupResults.some(r=>r.group===grp.name&&[r.a,r.b].sort().join('|')===[ps[i],ps[j]].sort().join('|'));
   if(!done)out.push({group:grp.name,a:ps[i],b:ps[j]});
  }
 }
 return out;
}
function openKoMatches(g){return g.ko?g.ko.tree.rounds.flat().filter(m=>m.a&&m.b&&!m.bye&&!m.winner):[];}
function groupPanel(){
 const g=curGroup();
 let h=card('Gruppenturnier','<form id="group-form"><label>Turniername<input name="name" required maxlength="80" placeholder="Gruppenabend"></label>'+pickPanel('group-form')+'<label>Teilnehmer (eine Zeile je Name, mindestens 4)<textarea name="players" rows="5" required></textarea></label><div class="form"><label>Gruppen<input name="groupCount" type="number" min="2" max="16" value="2" required></label><label>Plätze je Gruppe weiter<input name="perGroup" type="number" min="1" max="8" value="2" required></label><label>Legs bis Sieg<input name="legs" type="number" min="1" max="11" value="3" required></label></div><button class="full">Gruppenturnier anlegen</button></form>');
 if(groupList().length)h+=card('Gruppenturniere',groupList().slice().reverse().map(x=>'<div class="row between spacer"><b>'+esc(x.name)+'</b>'+btn('group-select:'+x.id,x.id===g?.id?'Ausgewählt':'Öffnen',x.id===g?.id?'primary':'')+'</div>').join(''));
 if(!g)return h;
 const tables=CS.groupTables(g);
 h+=card(g.name,tables.map(t=>'<h3>'+esc(t.group)+'</h3><div class="scroll"><table><tr><th>Spieler</th><th>Spiele</th><th>S</th><th>N</th><th>Legs +/−</th><th>Pkt.</th></tr>'+t.table.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+r.played+'</td><td>'+r.won+'</td><td>'+r.lost+'</td><td>'+r.legsFor+':'+r.legsAgainst+'</td><td>'+r.points+'</td></tr>').join('')+'</table></div>').join(''));
 const open=openGroupPairs(g);
 if(!g.ko){
  if(open.length){
   h+=card('Gruppenspiel eintragen',`<form id="group-result"><label>Paarung<select name="pair">${open.map((o,i)=>'<option value="'+i+'">'+esc(o.group)+': '+esc(o.a)+' – '+esc(o.b)+'</option>').join('')}</select></label><div class="form"><label>Legs ${esc(open[0].a)}<input name="legsA" type="number" min="0" max="11" required></label><label>Legs Gegner<input name="legsB" type="number" min="0" max="11" required></label></div><button class="full">Ergebnis speichern</button></form>`);
   h+=`<input type="hidden" id="group-open" value="${esc(JSON.stringify(open))}">`;
  }else h+=card('K.o.-Runde',btn('group-ko-start:'+g.id,'K.o.-Runde starten','primary'));
 }else{
  const om=openKoMatches(g);
  if(om.length)h+=card('K.o.-Spiel eintragen',`<form id="group-ko-result"><label>Spiel<select name="matchId">${om.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.a)+' – '+esc(m.b)+'</option>').join('')}</select></label><label>Sieger<select name="winner">${om.map(m=>'<option value="'+esc(m.a)+'">'+esc(m.a)+'</option><option value="'+esc(m.b)+'">'+esc(m.b)+'</option>').join('')}</select></label><button class="full">Sieger eintragen</button></form>`);
  else h+=card('K.o.-Runde','<p>Alle K.o.-Spiele sind entschieden.</p>');
 }
 return h;
}
// 0.27.1 AP04: einfaches K.o.-Turnier (Engine-Typ knockout). Teilnehmer sind Namen; Siege werden manuell eingetragen.
let koId=null;
const koList=()=>db.knockoutCups??[];
function curKo(){const l=koList();return l.find(x=>x.id===koId)??l.at(-1)??null;}
function saveKo(c){const list=koList();commit({...db,knockoutCups:list.some(x=>x.id===c.id)?list.map(x=>x.id===c.id?c:x):[...list,c]});}
/* 0.27.1 AP04: Eigenständige Liga (Engine: CS.createLeague, recordLeagueResult, leagueTable). Speicher: db.leagues. */
let leagueId=null;
function leagueList(){return Array.isArray(db.leagues)?db.leagues:[];}
function curLeague(){const l=leagueList();return l.find(x=>x.id===leagueId)??l.at(-1)??null;}
function saveLeague(l){const list=leagueList();commit({...db,leagues:list.some(x=>x.id===l.id)?list.map(x=>x.id===l.id?l:x):[...list,l]});}
function openLeaguePairs(l){const done=new Set(l.results.map(r=>[r.a,r.b].sort().join('|')));const out=[];for(let i=0;i<l.players.length;i++)for(let j=i+1;j<l.players.length;j++){const a=l.players[i],b=l.players[j];if(!done.has([a,b].sort().join('|')))out.push([a,b]);}return out;}
function leaguePanel(){
 const l=curLeague();
 let h=card('Liga','<form id="league-form"><label>Name<input name="name" required maxlength="80" placeholder="Ligaabend"></label>'+pickPanel('league-form')+'<label>Spieler (eine Zeile je Name, 2 bis 8; bei Teams leer lassen)<textarea name="players" rows="4"></textarea></label><label>Teams (optional, eine Zeile je Team: Name: Spieler1, Spieler2)<textarea name="teams" rows="3" placeholder="Die Adler: Anna, Ben"></textarea></label><label>Legs bis Sieg<input name="legs" type="number" min="1" max="11" value="3" required></label><button class="full">Liga anlegen</button></form>');
 if(leagueList().length)h+=card('Ligen',leagueList().slice().reverse().map(x=>'<div class="row between spacer"><b>'+esc(x.name)+'</b>'+btn('league-select:'+x.id,x.id===l?.id?'Ausgewählt':'Öffnen',x.id===l?.id?'primary':'')+'</div>').join(''));
 if(!l)return h;
 const rows=CS.leagueTable(l);
 const head=['Spieler','Sp','S','U','N','Legs','Diff','Punkte'];h+=card(l.name,'<div class="scroll"><table><thead><tr>'+head.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+[r.name,r.played,r.won,r.drawn,r.lost,r.legsFor+':'+r.legsAgainst,r.legDiff,r.points].map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');
 const open=openLeaguePairs(l);
 h+=open.length?card('Ergebnis eintragen','<form id="league-result"><label>Paarung<select name="pair">'+open.map((p,i)=>'<option value="'+i+'">'+esc(p[0])+' – '+esc(p[1])+'</option>').join('')+'</select></label><div class="form"><label>Legs '+esc(open[0][0])+'<input name="legsA" type="number" min="0" max="11" required></label><label>Legs '+esc(open[0][1])+'<input name="legsB" type="number" min="0" max="11" required></label></div><button class="primary full">Eintragen</button></form>'):'<p class="muted">Alle Paarungen sind eingetragen.</p>';
 return h;
}
function koPanel(){
 const c=curKo();
 let h=card('K.o.-Turnier','<form id="ko-form"><label>Turniername<input name="name" required maxlength="80" placeholder="Pokal"></label>'+pickPanel('ko-form')+'<label>Teilnehmer (eine Zeile je Name, mindestens 4)<textarea name="players" rows="5" required></textarea></label><label>Legs bis Sieg<input name="legs" type="number" min="1" max="11" value="3" required></label><button class="full">K.o.-Turnier anlegen</button></form>');
 if(koList().length)h+=card('K.o.-Turniere',koList().slice().reverse().map(x=>'<div class="row between spacer"><b>'+esc(x.name)+'</b>'+btn('ko-select:'+x.id,x.id===c?.id?'Ausgewählt':'Öffnen',x.id===c?.id?'primary':'')+'</div>').join(''));
 if(!c)return h;
 const rounds=c.tree.rounds;
 const open=rounds.flat().filter(m=>m.a&&m.b&&!m.bye&&!m.winner);
 h+=card(c.name,rounds.map((r,i)=>'<h3>Runde '+(i+1)+'</h3>'+r.map(m=>'<div class="row between"><span>'+esc(m.a??'–')+' – '+esc(m.b??'–')+'</span><b>'+(m.winner?esc(m.winner):(m.bye?'Freilos':'offen'))+'</b></div>').join('')).join(''));
 if(open.length)h+=card('Spiel eintragen',`<form id="ko-result"><label>Spiel<select name="matchId">${open.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.a)+' – '+esc(m.b)+'</option>').join('')}</select></label><label>Sieger<select name="winner">${open.map(m=>'<option value="'+esc(m.a)+'">'+esc(m.a)+'</option><option value="'+esc(m.b)+'">'+esc(m.b)+'</option>').join('')}</select></label><button class="full">Sieger eintragen</button></form>`);
 return h;
}
function cups(){
 const all=db.doubleCups??[],available=[db.profile,...db.friends,...cupBots()],c=all.find(x=>x.id===cupId)??all.at(-1);
 let h=header('Turniere','Schweizer System, Gruppen, Doppel-K.o. · 501 Double-Out.')+swissPanel()+groupPanel()+koPanel()+leaguePanel();
 h+=card('Neues Turnier',available.length<4?'<p>Du brauchst mindestens vier gespeicherte Spieler.</p>'+nav('settings','Freunde hinzufügen'):`<form id="cup-form"><label>Turniername<input name="name" required maxlength="80" placeholder="Clubabend"></label><p>Teilnehmer auswählen (4–64)</p><div class="row">${tb('cup-all:1','Alle Spieler')}${tb('cup-all:0','Keinen')}</div>${[db.profile,...db.friends].map((p,i)=>'<label class="row"><input type="checkbox" name="p:'+esc(p.id)+'" value="1" '+(i<4?'checked':'')+' style="width:auto"> '+esc(p.name)+'</label>').join('')}<label>Gäste (eine Zeile je Name, nur für dieses Turnier)<textarea name="guests" rows="3" maxlength="600" placeholder="z. B. Klaus"></textarea></label><p>Computer (beliebig viele je Stufe)</p><div class="cup-bots">${E.LEVELS.map(l=>'<label class="bot-count">'+esc(l.id+' · '+l.name)+'<input type="number" name="bots:'+l.id+'" min="0" max="16" value="0"></label>').join('')}</div><small class="muted" id="cup-total"></small><div class="form">${select('legs','Gewinnlegs',[1,2,3,4,5,7,9].map(n=>[n,n]),1)}${select('draw','Auslosung',[['random','Zufällig'],['seed','Reihenfolge der Spielerliste']],'random')}${select('reset','Grand Final',[['yes','Reset bei Sieg des Verliererbaums'],['no','Ein Finale ohne Reset']],'yes')}</div><button class="primary full">Turnier erstellen</button></form>`);
 if(!c)return h;
 const v=C.cupView(c),history=CP.tournamentHistory(all),report=CP.tournamentReport(c,db.matches);
 h+=card('Turnierübersicht', '<div class="grid two">'+metric('Laufend',history.active.length)+metric('Abgeschlossen',history.complete.length)+'</div>'+[...history.active,...history.complete].map(x=>'<div class="row between spacer"><div><b>'+esc(x.name)+'</b><br><small>'+x.participants+' Teilnehmer · '+x.played+' Partien'+(x.champion?' · Sieger: '+esc(x.champion):' · '+x.ready+' bereit')+'</small></div>'+btn('cup-select:'+x.id,x.id===c.id?'Ausgewählt':'Öffnen',x.id===c.id?'primary':'')+'</div>').join(''));
 h+=card(c.name,`<p>${c.players.length} Teilnehmer · ${v.completed} Partien gespielt · ${c.legs} Gewinnlegs</p>${v.finished?'<div class="metric">🏆 '+esc(v.champion)+'</div>':'<p>Spielbereite Begegnungen können direkt gestartet werden.</p>'}`);
 if(report.ready.length)h+=card('Jetzt spielbereit',report.ready.map(r=>'<div class="row between spacer"><div><small>'+esc(r.id)+'</small><br><b>'+esc(r.a)+' – '+esc(r.b)+'</b></div>'+btn('cup-fixture:'+c.id+':'+r.id,'Spielen','primary')+'</div>').join(''));
 h+=card('Turnierstatistik','<div class="scroll"><table><tr><th>Spieler</th><th>S / N</th><th>Legs S</th><th>Ø 3</th><th>First 9</th><th>CO</th><th>High Finish</th><th>180</th></tr>'+report.rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+r.wins+' / '+r.losses+'</td><td>'+r.legWins+'</td><td>'+fmt(r.average)+'</td><td>'+fmt(r.first9)+'</td><td>'+pct(r.checkout)+' <small>('+r.checkoutAttempts+')</small></td><td>'+fmt(r.highFinish,0)+'</td><td>'+r.n180+'</td></tr>').join('')+'</table></div><p class="muted">Nur bestätigte Partien dieses Turniers. CO basiert ausschließlich auf bekannten Zielwürfen.</p>'+btn('cup-report:'+c.id,'Turnierbericht sichern'));
 if(report.results.length)h+=card('Letzte Turnierpartien',report.results.slice(-8).reverse().map(r=>'<div class="row between spacer"><span>'+esc(r.a)+' – '+esc(r.b)+'<br><small>'+esc(r.matchId)+' · '+esc(r.date.slice(0,10))+'</small></span><b>'+r.score.join(' : ')+'</b></div>').join(''));
 for(const [key,title] of [['W','Gewinnerbaum'],['L','Verliererbaum'],['GF','Grand Final']]){
  const rows=v.rows.filter(r=>r.bracket===key);
  h+=card(title,rows.map(r=>`<div class="row between spacer"><div><small>${esc(r.id)}</small><br><b>${esc(r.a??'Offen')} – ${esc(r.b??(r.bye?'Freilos':'Offen'))}</b>${r.winner?'<br><small>Weiter: '+esc(r.winner)+'</small>':''}</div>${r.ready?btn('cup-fixture:'+c.id+':'+r.id,'Spielen','primary'):''}</div>`).join('')||'Noch keine Begegnung.');
 }
 if(v.placements)h+=card('Platzierungen',v.placements.map(r=>'<div class="row between"><b>'+r.place+'.</b><span>'+esc(r.name)+'</span></div>').join('')+'<p class="muted">Bei gleichzeitig möglichen Ausscheidungen entscheidet die Reihenfolge der abgeschlossenen Partien.</p>');
 return h;
}
function exam(){
 const list=(db.checkoutExams??[]).filter(e=>e.playerId===db.profile.id),current=list.at(-1),r=current?M.checkoutExamState(current):null;
 let h=header('Checkout-Prüfung','10 gültige Finishwege · Double-Out · bestanden ab 80 %.');
 if(!r||r.done)h+=card('Neue Prüfung',`<form id="exam-form"><label>Schwierigkeit<select name="level">${choices([['beginner','Einsteiger · 2–40'],['intermediate','Fortgeschritten · 41–100'],['advanced','Experte · 101–170']],'beginner')}</select></label><button class="primary full">Prüfung beginnen</button></form>`);
 if(r&&!r.done)h+=card('Frage '+(r.answered+1)+' / 10',`<div class="big accent">${r.question.rest}</div><p>Maximal 3 Darts, Double-Out.</p><form id="exam-answer"><label>Finishweg<input name="route" placeholder="T20 D20" required maxlength="20" autocomplete="off"></label><button class="primary full">Antwort festlegen</button></form><p class="muted">Auswertung erst nach der letzten Frage. Gültige Alternativwege zählen.</p>`);
 if(r?.done)h+=card(r.passed?'Prüfung bestanden':'Noch nicht bestanden',`<div class="metric">${r.correct} / 10</div>`+r.results.map(x=>'<div class="row between spacer"><span>'+esc(x.questionId.replace('finish-','Rest ').replace(/-3$/,''))+' · '+esc(x.route.join(' '))+'</span><b>'+ (x.correct?'Richtig':'Falsch')+'</b></div><small>'+esc(x.explanation)+'</small>').join(''));
 const history=list.slice().reverse().map(e=>({e,r:M.checkoutExamState(e)})).filter(x=>x.r.done);
 return h+card('Prüfungsverlauf',history.length?history.map(({e,r})=>'<div class="row between"><span>'+esc(e.startedAt.slice(0,10))+' · '+esc(({beginner:'Einsteiger',intermediate:'Fortgeschritten',advanced:'Experte'})[e.level])+'</span><b>'+r.correct+'/10 · '+(r.passed?'Bestanden':'Offen')+'</b></div>').join(''):'Noch keine abgeschlossene Prüfung.');
}

function downloadJson(value,name){const blob=new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const renderers={praxistest,handbuch,players,live,testlauf,home,play,sparring,wm,training,know,stats,career,checkout,recovery,settings,kameratest,kamera,connections,camera,level,lab,lablong,program,club,development,equipment,cups,exam,help,more,active:()=>db.active?(db.active.kind==='match'?matchView(db.active):db.active.kind==='mode'?modeView(db.active):db.active.kind==='team'?teamMatchView(db.active):trainingView(db.active)):ZUSCHAUER?header('Gleich geht es weiter','Hier erscheint das nächste Spiel von selbst.'):header('Keine laufende Einheit')+nav('home','Zur Übersicht')};
function render(){
 if(ZUSCHAUER)page='active';
 klaerungZeigen();praxisZeigen();if(kor)korrZeigen();
 CH.installTooltips();queueMicrotask(()=>{FX.afterRender(page);try{applyHelp();}catch(e){}});
 topInfo();clearTimeout(botTimer);if(document.body.dataset){if(document.body?.classList)document.body.classList.toggle('nav-hidden',pref('navHidden',false));if(document.body.dataset){document.body.dataset.page=page;document.body.dataset.ansicht=ZUSCHAUER?'tv':page==='active'&&db.active&&!bootError?ansichtVon(db.active):'';}document.body.dataset.theme=db.uiTheme??'dark';}applyPalette();menueZeigen();$('#crumb').textContent=page==='active'?'Live / Aufnahme':pages[page];$('#profile').textContent=db.profile.name;
 if(bootError){$('#app').innerHTML=header('Speicher kann nicht gelesen werden',bootError)+'<p>Es wurden keine gespeicherten Daten überschrieben. Lade die Seite neu. Wenn das Problem bleibt, sichere die Originaldaten, bevor du etwas löschst.</p>'+btn('reload','Neu laden','primary')+btn('raw-recovery','Rohdaten sichern');return;}
 try{$('#app').innerHTML=updBanner()+(dataWarning?'<div class="notice" role="alert">'+esc(dataWarning)+' <button data-action="data-warning-ok">Verstanden</button></div>':'')+renderers[page]();gvSync();const board=$('#dartboard');if(board?.getContext)drawBoard(board);const capture=$('#capture-board');if(page==='camera'&&capture?.getContext)drawCapture(capture,cameraState().report);const labBoard=$('#lab-board');if(page==='lab'&&labBoard?.getContext){const selection=labSelection();if(labDensityMode)drawDensity(labBoard,M.spatialDensity(selection.session,selection.target));else drawCapture(labBoard,selection.report);}const aimBoard=$('#aim-zoom-board');if(page==='lab'&&aimBoard?.getContext){const {session,target}=labSelection();drawAimZoom(aimBoard,M.labFieldDistance(session,target,{zoomMm:aimZoomMm}).zoom);}const longBoard=$('#lablong-board');if(page==='lablong'&&longBoard?.getContext){const rr=labLongReport();if(rr&&!rr.blocked)drawCapture(longBoard,rr);}botPlanen();}catch(e){$('#app').innerHTML=header('Ansicht nicht verfügbar',e.message)+nav('home','Übersicht');}
}
function doAction(a){
 const [k,v]=a.split(/:(.*)/s),x=db.active,c=Profiles.ownCompetitions(db).find(y=>y.id===careerId);
 if(k==='lablong-train'||k==='lablong-export'){const r=labLongReport();if(labDemoMode||!r||r.blocked)throw Error('Keine vergleichbaren eigenen Messdaten');if(k==='lablong-export')return downloadJson(r,'darts-langzeit-messbericht.json');return startTraining('segment',{target:r.target,limit:r.order.advice?90:30});}
 if(k==='vorstand-export'){if(vorstand)vorstandVoll(vorstand).then(async({d,fehlend})=>{downloadJson(await Full.makeSnapshot(d),'bullseyeclub-stand-vor-2.0.json');notice('Stand vor Version 2.0 zum Download bereitgestellt.'+(fehlend?' Achtung: '+fehlend+' ältere Partien ließen sich nicht laden und fehlen in der Datei.':''));}).catch(e=>notice(e.message));return;}
 if(k==='full-export'){if(fullBusy)return;fullBusy=true;const snapshot={...db,autodartsWuerfe:archiv.sicherung().rows};const pw=fullPw();Full.makeSnapshot(snapshot).then(async v=>{if(pw){const env=await CB.encryptBackup(JSON.stringify(v),pw);downloadJson(env,'bullseyeclub-vollbackup-verschluesselt.json');notice('Verschlüsseltes Backup bereitgestellt'+archivHinweis()+'. Das Passwort wird nirgends gespeichert, ohne es ist die Datei nicht lesbar.');}else{downloadJson(v,'bullseyeclub-vollbackup.json');notice('Vollständiges Backup zum Download bereitgestellt'+archivHinweis()+'.');}}).catch(e=>notice(e.message)).finally(()=>{fullBusy=false;});return;}
 if(k==='full-cancel'){fullSeq++;fullPending=null;fullEnc=null;return render();}
 if(k==='full-decrypt'){const raw=fullEnc,pw=fullPw(),seq=++fullSeq;if(!raw)return;CB.decryptBackup(raw,pw).then(t=>Full.inspectSnapshot(t)).then(r=>{if(seq!==fullSeq)return;fullPending=r;fullEnc=null;render();}).catch(e=>notice(e.message));return;}
 if(k==='full-restore'){if(!fullPending)throw Error('Zuerst Sicherung prüfen');if(!confirm('Alle Daten in den unbenutzten App-Speicher wiederherstellen?'))return;{const {autodartsWuerfe:wd,...restDb}=fullPending.data;Full.restoreSnapshot(db,{data:restDb});const fertig=()=>{commit(Full.restoreSnapshot(db,{data:restDb}));if(Array.isArray(wd))archiv.ersetzen(wd).then(()=>render()).catch(e=>notice('Spielstand wiederhergestellt, Wurfarchiv nicht: '+e.message));fullPending=null;go('home');};const p=mitPlatz(restDb,fertig);p?.catch?.(e=>notice('Nicht wiederhergestellt: '+e.message));return;}}
 if(k==='live-arm'){armLive();return;}
 if(k==='bull-win'||k==='bull-me'||k==='bull-sim'){const x=db.active;if(x?.kind!=='match')throw Error('Keine laufende Einheit');const m=S.replay(x),why=E.bullOffDue(m)?'leg':startBullOpen(x,m)?'start':'';if(!why)throw Error('Ausbullen ist gerade nicht dran');let w;if(k==='bull-win')w=+v;else if(k==='bull-me'){const [i,c]=v.split(':').map(Number),r=bullResult(m,i,c);w=r.winner;notice('Du: '+BULL_NAMES[c]+' · Computer: '+BULL_NAMES[r.cats.find((_,j)=>j!==i)]+(r.tie?' · Gleichstand, Los entscheidet':''));}else w=Math.floor(Math.random()*m.players.length);bullApply(x,m,w,why);return render();}
 if(k==='tp-add'){const [fid,n]=v.split('|');tpAppend(fid,n==='*all'?[db.profile,...db.friends].map(p=>p.name):[n]);return;}
 if(k==='tp-guest'){const fid=v,inp=document.querySelector('#'+fid+' .tp-guest'),n=(inp?.value??'').trim();if(!n){notice('Bitte einen Namen für den Gast eingeben.');return;}tpAppend(fid,[n]);inp.value='';return;}
 if(k==='tp-bots'){const fid=v,root=document.querySelector('#'+fid),lv=E.LEVELS.find(l=>String(l.id)===root.querySelector('.tp-level').value),cnt=Math.max(1,Math.min(16,Math.floor(Number(root.querySelector('.tp-count').value)||1)));const ta=root.querySelector('textarea'),have=new Set(ta.value.split(/\r?\n/).map(x=>x.trim().toLowerCase()));const names=[];for(let n=1;names.length<cnt&&n<100;n++){const nm=botName(lv,n,cnt>1||n>1?2:1);if(!have.has(nm.toLowerCase()))names.push(nm);}tpAppend(fid,names);return;}
 if(k==='cup-all'){document.querySelectorAll('#cup-form input[type=checkbox]').forEach(c=>{c.checked=v==='1';});return;}
 if(k==='sy-toggle'){syPost('enable',{enabled:!sy.enabled}).then(j=>{sy=j;syMsg=j.enabled?'Eingeschaltet.':'Ausgeschaltet.';if(j.enabled)return syPublish();render();}).catch(e=>{syMsg='Nicht möglich: '+e.message;render();});return;}
 if(k==='sy-token'){if(!confirm('Neuen Kopplungscode erzeugen? Der alte Code gilt dann nicht mehr.'))return;syPost('token').then(j=>{sy=j;render();}).catch(e=>{syMsg=e.message;render();});return;}
 if(k==='sy-publish'){syPublish();return;}
 if(k==='sy-inbox-drop'){syPost('inbox/clear').then(j=>{sy=j;render();});return;}
 if(k==='sy-inbox'){syPost('inbox').then(async j=>{if(!j.inbox)throw Error('Nichts empfangen');if(await syApply(j.inbox.snapshot,'vom Handy')){await syPost('inbox/clear');syMsg='Daten vom Handy übernommen.';go('home');}}).catch(e=>{syMsg=e.message;render();});return;}
 if(k==='sy-pull'){peerCall('GET').then(async snap=>{if(await syApply(snap,'vom PC')){syMsg='Daten vom PC übernommen.';go('home');}}).catch(e=>{syMsg=e.message;render();});return;}
 if(k==='sy-push'){(async()=>{try{if(!confirm('Alle Daten dieses Geräts zum PC senden? Der PC fragt vor dem Übernehmen noch einmal.'))return;await peerCall('PUT',JSON.stringify(await Full.makeSnapshot(db)));syMsg='Gesendet. Am PC unter Einstellungen → Handy-Abgleich übernehmen.';}catch(e){syMsg=e.message;}render();})();return;}
 if(k==='ad-inv'){setPref('adInvertY',!pref('adInvertY',false));return render();}
 if(k==='bk-pick'){bkJson('/api/backup/pick',{}).then(j=>{if(j.dir)return bkJson('/api/backup/config',{...bk.config,dir:j.dir});}).then(j=>{if(j)bk=j;render();}).catch(e=>{bkMsg=e.message;render();});return;}
 if(k==='bk-now'){bkRun();return;}
 if(k==='bk-clean'){bkJson('/api/backup/clean',{}).then(j=>{bk={...bk,files:j.files};bkMsg=j.removed+' alte Sicherung(en) gelöscht.';render();}).catch(e=>{bkMsg=e.message;render();});return;}
 if(k==='wm-refresh'){wmStatus='';wmLoad(true);return render();}
 if(k==='wm-fav'){const l=wmFavs(),i=l.indexOf(v);if(i>=0)l.splice(i,1);else l.push(v);setWmFavs(l);return render();}
 if(k==='bull-reset'){bullPad={...bullPad,pos:{},result:null};return render();}
 if(k==='bull-confirm'){const x=db.active,m=S.replay(x),why=E.bullOffDue(m)?'leg':startBullOpen(x,m)?'start':'',r=bullEval(m);if(!why||!r||r.winner<0)throw Error('Messung unvollständig');bullPad={key:'',pos:{},result:null};bullApply(x,m,r.winner,why);return render();}
 if(k==='chart-tab'){chartTab=v;return render();}
 if(k==='wm-start'){active();const r=wmSet().results[+v];if(!r)throw Error('Match nicht gefunden');const b=wmBot(r.winnerAvg||85),setsN=WM.WM_INFO.setsToWin[r.round]??3,opp=E.LEVELS.find(l=>l.id===b.level);const players=[{name:db.profile.name,bot:null},{name:r.winner,bot:b.level}],ids=[db.profile.id,'bot:'+b.level];const nextMatch=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:3},sets:{type:'firstTo',n:setsN},starter:{policy:'alternate',first:0},...P.freeMatchBotOptions(players,'balanced'),seed:S.seed()},ids);quickTotal=null;commit({...db,active:nextMatch});try{localStorage.setItem('bullseyeclub.wmActive',JSON.stringify({id:nextMatch.id,key:wmKey(r)}));}catch(e){}aim='';mult='S';notice('WM-Challenge: du spielst gegen den Computer auf dem Niveau von '+r.winner+' (Ø '+fmtAvg(r.winnerAvg)+').');go('active');return;}
 if(k==='ad-on'){adStart();return;}
 if(k==='ad-off'){adStop('Autodarts ausgeschaltet.');return render();}
 if(k==='live-cancel'){cancelLive();liveMessage='Anfrage abgebrochen.';return render();}
 if(k==='profile-switch'){
  active();const next=Profiles.switchPlayer(db,v);if(next===db)return;
  commit(next);stopLocalCamera();clearTimeout(botTimer);labImportSeq++;cameraImportSeq++;backupImportSeq++;labPending=null;cameraPending=null;bridgePending=null;backupPending=null;careerId='';statPlayer='';duelOpponent='';labIndex=0;labDemoMode=false;cameraDemo=false;location.hash='home';if(typeof location.reload==='function')location.reload();else go('home');return;
 }
 if(k==='reload'){location.reload();return;}
 if(k==='raw-recovery'){let raw=R.rawRecovery(localStorage);if(lager&&raw.includes('"lager"'))try{raw=JSON.stringify(lager.fuellen(JSON.parse(raw)));}catch(e){}const blob=new Blob([raw],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='darts-tracker-rohdaten.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Rohdaten zum Download bereitgestellt.');return;}
 if(k.startsWith('conflict-'))return resolveConflict(k.slice(9));
 if(k==='recovery-undo'){recoveryVisit=M.recoveryUndo(recoveryVisit);return render();}
 if(k==='recovery-quiz-start'){recoveryQuiz={questions:M.recoveryQuestions(recoveryProfile(),S.seed()),answers:[]};return render();}
 if(k==='recovery-export')return downloadJson({quiz:recoveryQuiz,profile:M.checkoutErrorReport(recoveryProfile()),note:'Hypothetische Fragen; keine echten Darts.'},'darts-checkout-trainer.json');
 if(k==='recovery-practice'){const rec=M.checkoutErrorReport(recoveryProfile()).recommendation;if(!rec)throw Error('Keine Empfehlung');return startTraining(rec.mode,rec.options);}
 if(k==='recovery-baseline')return startTraining('segment',{target:'D20',limit:30});
 if(k==='recovery-real'){const v=recoveryVisit;if(v.rule!=='double'||!M.canFinish(v.start,v.startDarts,'double'))throw Error('Kein gültiger Double-Out');return startTraining('checkout-random',{min:v.start,max:v.start,darts:v.startDarts,attempts:10});}
 if(k==='sparring-report')return downloadJson(sparReport(),'darts-sparringbericht.json');
 if(k==='sparring-continuous'){
  active();const r=sparReport(),chosen=SC.sparringChoice(r,v==='preset'?'equal':v);
  let target=Number(chosen.target.toFixed(2));
  if(v==='preset'){if(!sparSettings.preset)throw Error('Bitte Vorgabe wählen.');target=currentPreset().target;}
  if(target<20||target>110)throw Error('Ziel außerhalb der kalibrierten Stärke');
  const level=Math.max(1,Math.min(10,Math.round((target-20)/10)+1));
  const players=[{name:db.profile.name,bot:null},{name:'CPU · Ziel '+fmt(target),bot:level,type:r.type}];
  const a=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:sparSettings.legs},sets:{type:'firstTo',n:1},starter:{policy:sparSettings.starter,first:0},botVersion:4,strength:{version:4,target},players,seed:S.seed()},[db.profile.id,'cpu-strength']);
  quickTotal=null;commit({...db,sparringEstimate:r.estimate,active:v==='preset'?{...a,cpuPreset:sparSettings.preset}:a});aim='';mult='S';return go('active');
 }
 if(k==='sparring-start'){
  active();const r=sparReport(),chosen=SC.sparringChoice(r,v),level=chosen.selected.level;
  const players=[{name:db.profile.name,bot:null},{name:E.LEVELS.find(l=>l.id===level).name,bot:level}];
  const a=S.newMatch({mode:501,start:'straight',end:'double',legs:{type:'firstTo',n:sparSettings.legs},sets:{type:'firstTo',n:1},starter:{policy:sparSettings.starter,first:0},...P.freeMatchBotOptions(players,r.type),seed:S.seed()},[db.profile.id,'bot:'+level]);
  quickTotal=null;commit({...db,sparringEstimate:r.estimate,active:a});aim='';mult='S';return go('active');
 }
 if(k==='ladder-start'||k==='ladder-report'){const r=M.trainingLadders(db.trainingSessionsV1,opts());if(k==='ladder-report')return downloadJson(r,'darts-trainingsleiter.json');const t=r.tracks.find(x=>x.id===v);if(!t||!t.available)throw Error('Stufentest heute bereits absolviert oder nicht verfügbar');return startTraining(t.stage.mode,t.stage.options);}
 if(k==='form-coach-start'||k==='form-coach-report'){const r=M.coachNext(data(),{...opts(),days:levelDays,goals:db.performanceGoals??M.DEFAULT_GOALS});if(k==='form-coach-report')return downloadJson(r,'darts-formbericht.json');if(r.completedToday)throw Error('Empfohlene Einheit heute bereits absolviert');return startTraining(r.mode,r.options);}
 if(k==='practice-next'){const target=M.field(v).field;if(target==='MISS')throw Error('Zielfeld fehlt');return startTraining('segment',{target,limit:30});}
 if(k==='practice-report'){return downloadJson(M.targetPractice(db.trainingSessionsV1,{...opts(),days:practiceDays,group:practiceGroup}),'darts-zielfeldbericht.json');}
 if(k==='long-report'){return downloadJson(M.trainingLongitudinal(db.trainingSessionsV1,{...opts(),months:longMonths}),'darts-langzeit-training.json');}
 if(k==='long-retest'){const p=M.WEEK_PROTOCOLS.find(p=>p.id===v);if(!p)throw Error('Standardtest nicht verfügbar');return startTraining(p.mode,p.options);}
 if(k==='checkout-retest'){const p=M.checkoutDiagnosis(db.trainingSessionsV1,{...opts(),budget:checkoutBudget}).plan;if(!p)throw Error('Kein Wiederholungstest verfügbar');return startTraining(p.mode,p.options);}
 if(k==='weekly-test'){const p=M.WEEK_PROTOCOLS.find(p=>p.id===v);if(!p)throw Error('Standardtest nicht verfügbar');return startTraining(p.mode,p.options);}
 if(k==='daily-block'){const b=M.dailyCoach(db.trainingSessionsV1,opts()).blocks.find(b=>b.id===v&&!b.done);if(!b)throw Error('Tagesübung nicht verfügbar');return startTraining(b.mode,b.options);}
 if(k==='career-outlook-export'){if(c?.type!=='league')throw Error('Liga fehlt');downloadJson(M.careerOutlook(c,opts()),'darts-saisonanalyse.json');return;}
 if(k==='career-drill'){if(!c)throw Error('Wettbewerb fehlt');const d=M.careerPreparation(c,opts()).drills.find(d=>d.id===v);if(!d)throw Error('Übung nicht verfügbar');return startTraining(d.mode,d.options);}
 if(k==='cup-report'){const cup=(db.doubleCups??[]).find(x=>x.id===v);if(!cup)throw Error('Turnier fehlt');downloadJson(CP.tournamentReport(cup,db.matches),'darts-turnierbericht.json');return;}
 if(k==='cup-select'){cupId=v;return render();}
 if(k==='swiss-select'){swissId=v;return render();}
 if(k==='swiss-next'){const rec=(db.swissTournaments??[]).find(x=>x.id===v);if(!rec)throw Error('Turnier fehlt');commit({...db,swissTournaments:db.swissTournaments.map(x=>x.id===v?SV.nextRound(x):x)});swissId=v;swissNotice='';return render();}
 if(k==='cup-fixture'){active();const [id,mid]=v.split(':');const cup=(db.doubleCups??[]).find(x=>x.id===id);if(!cup)throw Error('Turnier fehlt');const f=C.cupFixture(cup,mid);cupId=id;updateActive(S.newMatch({...f.options,seed:S.seed()},f.playerIds,{doubleCupId:id,matchId:mid}));return go('active');}
 if(k==='trial-unlink'){if(confirm('Letzte Zuordnung lösen? Messdaten bleiben erhalten.'))commit({...db,equipmentTrials:M.removeLastTrialLink(db.equipmentTrials??[],v,opts())});return render();}
 if(k==='trial-report'){const t=(db.equipmentTrials??[]).find(x=>x.id===v);if(!t)throw Error('Testplan fehlt');downloadJson(M.equipmentTrialReport(t,db.labHistory??[],opts()),'darts-materialvergleich.json');return;}
 if(k==='equipment-archive'){if(confirm('Setup archivieren? Messdaten bleiben erhalten.'))commit({...db,equipmentSetups:M.archiveEquipment(db.equipmentSetups??[],v,{playerId:db.profile.id,at:S.now()})});return render();}
 if(k==='retest-report'||k==='retest-train'){const {session,target}=labSelection();if(labDemoMode||!session||!target)throw Error('Keine eigene Sitzung');const r=M.labRetest(db.labHistory??[],{reference:session,target,asOf:S.now()});if(k==='retest-report'){downloadJson(r,'darts-wiederholungstest.json');return;}if(v!==target)throw Error('Zielfeld nicht verfügbar');return startTraining(r.plan.mode,r.plan.options);}
 if(k==='camera-profile-export'||k==='camera-profile-train'){const s=labSelection().session;if(!s||labDemoMode)throw Error('Keine echte Sitzung');const report=M.cameraProfile(db.labHistory??[],{reference:s,asOf:s.endedAt,days:precisionDays});if(report.blocked)throw Error(report.reason);if(k==='camera-profile-export')return downloadJson(report,'darts-wurfprofil.json');const block=report.blocks.find(b=>b.target===v);if(!block)throw Error('Übung nicht verfügbar');return startTraining(block.mode,block.options);}
 if(k==='lab-coach-train'){const s=labSelection().session;if(!s||labDemoMode)throw Error('Keine echte Sitzung');const rec=M.labCoach(db.labHistory??[],{...opts(),source:s.source,boardId:s.boardId,calibrationId:s.calibrationId,equipmentId:s.equipmentId}).recommendations.find(r=>r.target===v);if(!rec)throw Error('Empfehlung nicht verfügbar');return startTraining(rec.mode,rec.options);}
 if(k==='local-camera-refresh'){refreshLocalCamera();return;}
 if(k==='local-camera-auto'){localScanAuto=!localScanAuto;clearTimeout(localScanTimer);if(localScanAuto){refreshLocalCamera();}else render();return;}
 if(k==='local-camera-preview'){
  const j=localScan?.journals.find(j=>j.id===v);if(!j)throw Error('Journal fehlt');
  const seq=++bridgeImportSeq;bridgePending=null;
  LC.localCameraJournal(j,location).then(raw=>{if(seq!==bridgeImportSeq||page!=='lab')return;run(()=>{bridgePending={raw,result:M.previewBridgeImport(db,raw,{playerId:db.profile.id}),demo:false};render();});}).catch(e=>{if(seq===bridgeImportSeq&&page==='lab')notice(e.message);});return;
 }
 
 if(k==='bridge-cancel'){bridgeImportSeq++;bridgePending=null;return render();}
 if(k==='bridge-apply'){if(bridgePending?.raw)Profiles.assertSessionOwner(db,bridgePending.raw);if(!bridgePending||bridgePending.demo)throw Error('Keine echte Journaldatei');const r=M.previewBridgeImport(db,bridgePending.raw,{playerId:db.profile.id});if(r.cursor!==bridgePending.result.cursor||r.added!==bridgePending.result.added||r.addedSnapshots!==bridgePending.result.addedSnapshots)throw Error('Vorschau veraltet, Journal erneut auswählen');commit(r.db);bridgePending=null;labDemoMode=false;labIndex=0;labTarget='';render();notice('Journal übernommen: '+r.addedSnapshots+' neue Revisionen.');return;}
 if(k==='lab-density'){labDensityMode=!labDensityMode;return render();}
 if(k==='backup-cancel'){backupImportSeq++;backupPending=null;return render();}
 if(k==='backup-apply'){if(!backupPending)throw Error('Keine Sicherung ausgewählt');const p=B.previewVerifiedBackup(db,backupPending.raw);if(JSON.stringify([p.summary,p.skipped])!==JSON.stringify([backupPending.preview.summary,backupPending.preview.skipped]))throw Error('Vorschau veraltet, Datei erneut auswählen');const stand=db,q=mitPlatz(p.db,()=>{if(db!==stand)throw Error('Der Spielstand hat sich geändert, bitte noch einmal übernehmen.');commit(p.db);backupPending=null;render();notice('Ausgewählte Daten übernommen.');});q?.catch?.(e=>notice(e.message));return;}
 if(k==='replan-preview'||k==='replan-apply'){const p=(db.trainingPrograms??[]).find(p=>p.id===programId);if(!p)throw Error('Programm fehlt');const result=M.previewProgramReplan(p,data(),{...opts(),goal:replanGoal,activeBlockId:db.active?.programLink?.blockId});if(k==='replan-preview'){replanPending={id:p.id,base:p,result};return render();}if(!replanPending||replanPending.base!==p||JSON.stringify(result.program.sessions)!==JSON.stringify(replanPending.result.program.sessions))throw Error('Vorschau veraltet');if(result.changedDays.length)commit({...db,trainingPrograms:db.trainingPrograms.map(a=>a.id===p.id?result.program:a)});replanPending=null;return render();}
 if(k==='lab-demo'){labDemoMode=!labDemoMode;labIndex=0;labTarget='';return render();}
 if(k==='lab-csv-template'){const blob=new Blob([M.labCsvTemplate()],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='darts-session-template.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 if(k==='aim-distance-report'){const {session,target}=labSelection();if(!session||!target||labDemoMode)throw Error('Keine eigene Sitzung');downloadJson(M.labFieldDistance(session,target,{zoomMm:aimZoomMm}),'darts-zielfeldabstand.json');return;}
 if(k==='precision-report'){const {session,target}=labSelection();if(!session||!target||labDemoMode)throw Error('Keine eigene Sitzung');downloadJson(M.precisionReport(db.labHistory??[],{reference:session,target,asOf:session.endedAt,days:precisionDays}),'darts-praezisionsbericht.json');return;}
 if(k==='lab-template'){const d=M.labDemo(db.profile.id);const v={schema:M.LAB_SCHEMA,source:'measurement',sessionId:'replace-session-id',revision:1,boardId:'your-board',calibrationId:'your-calibration',equipmentId:'your-setup',coordinates:'board-mm-x-right-y-down',startedAt:d.startedAt,endedAt:d.endedAt,darts:[]};downloadJson(v,'darts-session-template.json');return;}
 if(k==='lab-cancel'){labImportSeq++;labPending=null;return render();}
 if(k==='lab-save'){if(labPending)Profiles.assertSessionOwner(db,labPending);if(!labPending)throw Error('Keine Sitzung ausgewählt');const r=M.labHistory(db.labHistory??[],labPending);commit({...db,labHistory:r.history});labPending=null;labDemoMode=false;labIndex=0;labTarget='';render();notice(r.added?'Sitzung gespeichert.':'Revision bereits vorhanden.');return;}
 if(k==='lab-train'){const s=labSelection().session;if(labDemoMode||!s||!M.labRecommendations(s).some(r=>r.target===v))throw Error('Keine echte Empfehlung');return startTraining('segment',{target:v,limit:30});}
 if(k==='plan-step'){const [pid,bid]=String(v).split('|');const p=(db.trainingPrograms??[]).find(x=>x.id===pid&&x.playerId===db.profile.id);if(!p||p.links[bid])throw Error('Übung nicht verfügbar');const b=M.programBlock(p,bid);return startTraining(b.mode,b.options,{programId:p.id,blockId:bid});}
 if(k==='program-block'){const p=(db.trainingPrograms??[]).find(x=>x.id===programId&&x.playerId===db.profile.id);if(!p||p.links[v])throw Error('Übung nicht verfügbar');const b=M.programBlock(p,v);return startTraining(b.mode,b.options,{programId:p.id,blockId:v});}
 if(k==='data-warning-ok'){dataWarning=null;return render();}
 if(k==='palette'){if(!PALETTES.some(p=>p[0]===v))throw Error('Unbekanntes Farbthema');try{localStorage.setItem(PALETTE_KEY,v);}catch(e){}applyPalette();return render();}
 
 
 if(k==='camera-template'){downloadJson({schema:M.CAMERA_SCHEMA,source:'measurement',boardId:'your-board-id',calibrationId:'your-calibration-id',coordinates:'board-mm-x-right-y-down',darts:[]},'darts-camera-template.json');return;}
 if(k==='camera-cancel'){cameraImportSeq++;cameraPending=null;return render();}
 if(k==='camera-save'){if(!cameraPending)throw Error('Keine Importdatei');const merged=M.mergeCapture(db.cameraRecords??[],cameraPending.records);commit({...db,cameraRecords:merged.records});cameraPending=null;cameraDemo=false;cameraGroup='';cameraTarget='';render();notice(merged.added+' neue Darts, '+merged.duplicates+' Duplikate übersprungen.');return;}
 if(k==='input-mode'){if(x.kind!=='match'||x.pendingVisit?.length)throw Error('Aufnahme zuerst bestätigen oder korrigieren');updateActive({...x,inputMode:x.inputMode==='visit'?'dart':'visit'});return render();}
 if(k==='confirm-draft'){updateActive(I.confirmDraft(x));aim='';return render();}
 if(k==='quick'){if(!Q.QUICK_TOTALS.includes(+v))throw Error('Unbekannte Schnellwahl');Q.quickSuggestions(x,+v);quickTotal=+v;return render();}
 if(k==='combo'){if(x.kind!=='match'||x.inputMode!=='visit'||x.pendingVisit?.length)throw Error('Aufnahme nicht leer');let next=x;for(const hit of v.split(','))next=I.addDraft(next,hit);updateActive(next);quickTotal=null;return render();}
 if(k==='board'){showBoard=!showBoard;return render();}
 if(k==='mult'){mult=v;return render();}
 if(k==='auto-single'){autoSingle=!autoSingle;setPref('autoSingle',autoSingle);if(autoSingle)mult='S';return render();}
 if(k==='lab-tab'){if(LAB_TABS.some(t=>t[0]===v))labTab=v;return render();}
 if(k==='gv-toggle'){setPref('gvOff',!pref('gvOff',false));return render();}
 if(k==='ct-step'){const o=ctDone();o[v]=!o[v];ctSave(o);return render();}
 if(k==='ct-reset'){ctSave({});return render();}
 if(k==='ad-app-start'){adAppStart();return;}
 if(k==='praxis')return praxisAktion(v);
 if(k==='ad-klaerung'){go('active');return;}
 if(k==='kl'){klaeren(v);return;}
 if(k==='ziel'){M.field(v);aim=aim===v?'':v;return render();}
 if(k==='wk')return korrOeffnen(+v);
 if(k==='kf')return korrWaehle(v);
 if(k==='kr'){if(kor){kor.ring=v;korrZeigen();}return;}
 if(k==='kor-ja')return korrBestaetigen();
 if(k==='kor-nein')return korrZu();
 if(k==='pause'){commit(W.pausiere(db,true));go('home');return;}
 if(k==='weiter'){go('active');return;}
 if(k==='stille-ok'){stilleAb=Date.now();klaerungZeigen();return;}
 if(k==='ad-ergaenzen'){setPref('adErgaenzen',v==='1');return render();}
 if(k==='archiv-export'){downloadJson({schema:'bullseyeclub.wurfarchiv.v1',createdAt:S.now(),wuerfe:archiv.rows()},'bullseyeclub-wurfarchiv.json');return;}
 if(k==='ad-pruefen'){adPruefen();return;}
 if(k==='ad-connect'){adConnect();return;}
 if(k==='jump'){document.getElementById(String(v??''))?.scrollIntoView({block:'start',behavior:'smooth'});return;}
 if(k==='protokoll-save'){downloadJson({schema:'bullseyeclub.protokoll.v1',createdAt:new Date().toISOString(),version:R.APP_VERSION,eintraege:dlogBuf.slice(-400)},'bullseyeclub-protokoll.json');notice('Protokoll gespeichert. Die Datei kannst du mir schicken.');return;}
 if(k==='nav-toggle'){if(schmal())document.body.classList.toggle('menue-offen');else{setPref('navHidden',!pref('navHidden',false));document.body?.classList?.toggle('nav-hidden',pref('navHidden',false));}topInfo();document.querySelector('.nav-toggle')?.focus?.();return;}
 if(k==='menue'){const o=profilWert('menue',{});o[v]=!gruppeOffen(v,page,o);setProfilWert('menue',o);menueZeigen();document.querySelector('[data-action="menue:'+v+'"]')?.focus?.();return;}
 if(k==='uebungen-alle'){uebungenAlle=true;return render();}
 if(k==='abschluss-zu'){letzteEinheit=null;return render();}
 if(k==='plan-seite')return go('program');
 if(k==='uebung-start'){const u=coachDaten().uebungen.find(u=>u.key===v)?.start??M.messaufgaben(coachDaten()).find(u=>u.key===v)?.uebung;if(!u)throw Error('Übung nicht gefunden');return startTraining(u.mode,u.options);}
 if(k==='auftrag-start'){const a=offenerAuftrag();if(a?.id!==v)throw Error('Auftrag nicht mehr aktuell');return startTraining('segment',{target:a.ziel,limit:a.darts});}
 if(k==='auftrag-ende'){if(!confirm('Diesen Auftrag beenden? Deine Ergebnisse bleiben erhalten.'))return;commit({...db,trainingsauftraege:{...db.trainingsauftraege,[db.profile.id]:M.beendeAuftrag(auftraege(),v,{asOf:S.now()})}});return render();}
 if(k==='darts-aktuell'){if(!(db.equipmentSetups??[]).some(e=>e.id===v&&e.playerId===db.profile.id&&!e.archivedAt))throw Error('Setup nicht gefunden');commit({...db,dartwechsel:{...(db.dartwechsel??{}),[db.profile.id]:[...dartWechsel(),{at:S.now(),id:v}].slice(-200)}});notice('Ab jetzt zählen neue Würfe zu diesem Setup.');return render();}
 if(k==='plan-start'){const p=planMitBlock(v);if(p.links[v])throw Error('Übung bereits abgeschlossen');const b=M.programBlock(p,v);return startTraining(b.mode,b.options,{programId:p.id,blockId:v});}
 if(k==='plan-fest'){const p=planMitBlock(v),b=M.programBlock(p,v);planTagOffen=b.plannedDay;planAendern(p.id,p=>M.hefteAn(p,v,!b.fest));render();document.querySelector('[data-action="plan-fest:'+v+'"]')?.focus?.();return;}
 if(k==='plan-pause'){planAendern(v,p=>M.pausierePlan(p,{asOf:S.now()}));return render();}
 if(k==='plan-weiter'){planAendern(v,p=>M.setzePlanFort(p,{asOf:S.now()}));notice('Plan läuft weiter. Offene Termine sind nach hinten gerückt.');return render();}
 if(k==='plan-auto'){planAendern(v,p=>planRechnen({...p,dynamisch:true,wunschGoal:['scoring','doubles','checkout','precision'].includes(p.goal)?p.goal:'auto'}));return render();}
 if(k==='heute-start'){const e=naechsteEinheit();if(!e)return go('training');return e.start();}
 if(k==='spiel-bericht'){reviewMatchId=v;berichtNeu();gemeinsam('spieler',db.profile.id);return go('stats');}
 if(k==='mode-ad'){setPref('adDefault',true);setPref('camDetect',false);camMsg='';if(!adOn)adStart();return render();}
 if(k==='mode-cam'){setPref('adDefault',false);if(adOn)adStop('Autodarts ausgeschaltet.');setPref('camDetect',true);camReady=false;camMsg='';return render();}
 if(k==='mode-manual'){setPref('adDefault',false);if(adOn)adStop('Autodarts ausgeschaltet.');setPref('camDetect',false);camMsg='';return render();}
 if(k==='cam-toggle'){setPref('camDetect',!pref('camDetect',true));camReady=false;camMsg='';return render();}
 if(k==='tl-start'){tl={on:true,round:0,from:ctTotal,rounds:[],fix:{},pick:null};return render();}
 if(k==='tl-restart'){tl={on:false,round:0,from:0,rounds:[],fix:{},pick:null};return render();}
 if(k==='tl-ok'){tl.fix[Number(v)]={kind:'ok'};return render();}
 if(k==='tl-target'){tl.fix[Number(v)]={kind:'target'};return render();}
 if(k==='tl-pick'){tl.pick=Number(v);return render();}
 if(k==='tl-next'){const d=tlDarts().slice();tl.rounds.push({target:TL.PLAN[tl.round],darts:d.map(e=>({hit:e.hit,pos:e.pos,src:e.src||'ad'})),fix:{...tl.fix}});tl.round++;tl.from=ctTotal;tl.fix={};tl.pick=null;return render();}
 if(k==='tl-learn'){const smp=tlSamples(),est=TL.estimateOffset(smp),key=(smp[0]?.src==='cam')?CAM_OFF:AD_OFF,o=offOf(key)||{x:0,y:0};if(!est.ok)return render();try{localStorage.setItem(key,JSON.stringify({x:(o.x||0)+est.x,y:(o.y||0)+est.y,n:est.n,at:new Date().toISOString()}));}catch(e){}notice('Korrektur gemerkt. Sie gilt ab dem nächsten Dart.');tl.on=false;return render();}
 if(k==='tl-forget'){try{localStorage.removeItem(AD_OFF);localStorage.removeItem(CAM_OFF);}catch(e){}notice('Korrektur vergessen.');return render();}
 if(k==='tl-save'){const S2=TL.summarize(tl.rounds);try{localStorage.setItem(TL_KEY,JSON.stringify({at:new Date().toISOString(),ok:S2.ok,darts:S2.darts,meanDist:S2.meanDist}));}catch(e){}tl.on=false;return render();}
 if(k==='ct-ok'||k==='ct-bad'){const e=ctLog[Number(v)];if(e)e.rated=k==='ct-ok'?'ok':'bad';return render();}
 if(k==='ct-clear'){ctLog=[];return render();}
 if(k==='ct-report'){downloadJson(ctReport(),'bullseyeclub-kameratest.json');const o=ctDone();o.save=true;ctSave(o);notice('Testbericht gespeichert.');return render();}
 if(k==='ad-diag-refresh'){adDiagLoad();return;}
 if(k==='error-bundle'){fehlerPaketSave();return;}
 if(k==='ad-diag-save'){(async()=>{try{const r=await fetch('/api/autodarts-feed/diagnose',{cache:'no-store'});if(!r.ok)throw Error('Nur im PC-Programm');downloadJson(await r.json(),'bullseyeclub-autodarts-diagnose.json');notice('Diagnose gespeichert.');}catch(e){notice('Diagnose nicht möglich: '+e.message);}})();return;}
 if(k==='upd-now'){updNow();return;}
 if(k==='upd-later'){updLater=true;updOpened=false;render();return;}
 if(k==='upd-open'){updLater=false;updOpened=true;render();return;}
 if(k==='upd-check'){updCheck(true);return;}
 if(k==='upd-auto'){setPref('updAuto',!pref('updAuto',true));if(pref('updAuto',true))updCheck(true);else render();return;}
 if(k==='finish-train'){const [kind,key]=[v.slice(0,v.indexOf(':')),v.slice(v.indexOf(':')+1)],w=weakFinish(),x=[...w.doubles,...w.rests].find(y=>y.kind===kind&&String(y.key)===key);if(!x)throw Error('Diese Schwäche ist nicht mehr aktuell. Die Karte wurde neu berechnet.');return startTraining(x.drill.mode,x.drill.options);}
 if(k==='goal-add'){const kind=document.getElementById('goal-kind')?.value,field=document.getElementById('goal-field')?.value,val=Number(document.getElementById('goal-val')?.value);
  if(!['rate','darts','avg'].includes(kind)||!Number.isFinite(val)||val<=0)throw Error('Bitte einen gültigen Zielwert eintragen.');
  if(kind==='rate'&&val>100)throw Error('Bei „Feld treffen“ sind höchstens 100 % möglich.');
  const g=goalsGet();g.push({id:'g'+Date.now().toString(36),kind,field:kind==='rate'?field:undefined,value:Math.round(val),created:S.now()});goalsSet(g);return render();}
 if(k==='goal-del'){goalsSet(goalsGet().filter(x=>x.id!==v));return render();}
 if(k==='report-share'){const s=reportSvg();if(!s)throw Error('Noch kein beendetes X01-Match.');cardShare(s,'bullseyeclub-matchbericht.png','Mein Matchbericht');return;}
 if(k==='csv-export'){csvDownload();return;}
 if(k==='card-share'){cardShare();return;}
 if(k==='speech-test'){speak('Stark gemacht! Hundertachtzig!',{rate:1.16,pitch:1.75});return;}
 if(k==='vb'){const [was,wert]=v.split(/:(.*)/s);return vbSetze(VB.aendere(vbStand(),was,wert,db),'[data-action='+JSON.stringify(a)+']');}
 if(k==='vb-anlegen')return vbFreundAnlegen(document.querySelector('#vb-neu')?.value??vbNeu);
 if(k==='vb-sparring'){sparSettings={...sparSettings,type:vbStand().stil};return go('sparring');}
 if(k==='ansicht'){if(!x)return;setProfilWert('ansicht',{...profilWert('ansicht',{}),[ansichtSchluessel(x)]:v});render();document.querySelector('[data-action="ansicht:'+v+'"]')?.focus?.();return;}
 if(k==='zuschauer'){window.open(location.pathname+'?zuschauer','bullseye-zuschauer');return;}
 if(k==='anderes-spiel'){spielBericht=spielBericht===v?null:v;berichtNeu();render();document.querySelector('[data-action="anderes-spiel:'+v+'"]')?.focus?.();return;}
 if(k==='bericht-wer'){berichtWer=+v;render();document.querySelector('[data-action="bericht-wer:'+v+'"]')?.focus?.();return;}
 if(k==='bericht-schritt'){berichtSchritt=v==='aus'?null:Math.max(0,+v);return render();}
 if(['revanche','spieler-wechseln','warte-weiter'].includes(k)){
  const m=x?.kind==='match'?S.replay(x):x?.kind==='mode'?V.replayMode(x):null;if(!m?.finished||x.fixture)throw Error('Spiel noch nicht beendet');
  const r=k==='warte-weiter'?warteRunde(x,m):null;if(k==='warte-weiter'&&!r)throw Error('Niemand wartet');
  const neu=k==='spieler-wechseln'?null:folgeSpiel(x,r?.spieler);if(x.kind==='match')wmRecordResult(x);
  commit(A.finishActive(db,S.now()));berichtNeu();if(!neu){notice('Ergebnis gespeichert. Wähle die nächsten Spieler.');return go('play');}
  commit({...db,active:neu});if(r)setWarteliste({...warteliste(),leute:r.leute});aim='';mult='S';notice(r?'Ergebnis gespeichert. Die nächste Runde läuft.':'Ergebnis gespeichert. Revanche läuft.');return go('active');
 }
 if(k==='warte'){
  const w=warteliste(),[was,id]=v.split(/:(.*)/s),i=w.leute.indexOf(id);
  const leute=was==='dazu'&&i<0?[...w.leute,id]:was==='weg'?w.leute.filter(x=>x!==id):was==='hoch'&&i>0?[...w.leute.slice(0,i-1),id,w.leute[i-1],...w.leute.slice(i+1)]:was==='leer'?[]:w.leute;
  setWarteliste({...w,leute,regel:was==='regel'?id:w.regel});return vbSetze(vbStand(),'[data-action='+JSON.stringify(was==='weg'||was==='leer'?'vb:wer:freunde':a)+']');
 }
 if(k==='vormerken'){const d=JSON.parse(v);M.createSession(d.mode,{id:'x',playerId:db.profile.id,startedAt:S.now(),options:d.options});commit({...db,vorgemerkt:{...(db.vorgemerkt??{}),[db.profile.id]:{...d,at:S.now()}}});notice('Übung vorgemerkt. Du findest sie im Training ganz oben.');return render();}
 if(k==='vorgemerkt-start'){const d=db.vorgemerkt?.[db.profile.id];if(!d)throw Error('Keine Übung vorgemerkt');active();const {[db.profile.id]:_,...rest}=db.vorgemerkt;startTraining(d.mode,d.options);commit({...db,vorgemerkt:rest});return render();}
 if(k==='vorgemerkt-weg'){const {[db.profile.id]:_,...rest}=db.vorgemerkt??{};commit({...db,vorgemerkt:rest});return render();}
 if(k==='an-ziel'){an.ziel=an.ziel===v?null:v;an.offen=true;render();document.querySelector('#analyse-board')?.scrollIntoView?.({block:'nearest'});return;}
 if(k==='ls-tab'||k==='ls-doppel'){if(k==='ls-tab'){if(!LEISTUNG_TABS.some(x=>x[0]===v))throw Error('Bereich');ls.tab=v;}else{ls.doppel=M.field(v).field;ls.tab='doppel';}if(page!=='level')return go('level');render();document.querySelector('[data-action="'+(k==='ls-tab'?'ls-tab:'+v:'ls-doppel:'+v)+'"]')?.focus?.();return;}
 if(k==='ls-uebung'){const a=M.aufnahmenAus(bestand().wuerfe),f=M.scoringKennzahlen(a.filter(M.freieAufnahme).slice(-60));const [mode,o]=uebungStart(v,f.genug?f:M.scoringKennzahlen(a.filter(M.scoringPhase).slice(-60)));return startTraining(mode,o);}
 if(k==='ls-ziel'){if(!M.SCORINGZIELE.includes(v))throw Error('Scoringziel');commit({...db,scoringziel:{...(db.scoringziel??{}),[db.profile.id]:v}});notice(M.scoringZielText(v)+' ist jetzt dein Scoringziel.');return render();}
 if(k==='ls-gewicht-start'){commit({...db,trainingsgewichte:{...(db.trainingsgewichte??{}),[db.profile.id]:M.neueGewichtung({at:S.now()})}});return render();}
 if(k==='tk-ansicht'){tk.ansicht=v;tk.wahl=null;render();document.querySelector('[data-action="tk-ansicht:'+v+'"]')?.focus?.();return;}
 if(k==='tk-weg'){tkStopp();tk={...tk,filter:{...TK_START.filter},schritt:null,wahl:null,mehr:false};gemeinsam('tage',30);gemeinsam('quelle','alle');gemeinsam('spieler',null);return render();}
 if(k==='tk-nummern'){tk.nummern=!tk.nummern;return render();}
 if(k==='tk-wurf'){tk.wahl=!v||tk.wahl===v?null:v;return render();}
 if(k==='tk-schritt'){tkStopp();const n=karteDaten().auswahl.length;tk.schritt=v==='alle'?null:Math.max(1,Math.min(n,+v));return render();}
 if(k==='tk-play')return tkAbspielen();
 if(k==='tk-einheit'){tk.filter={...tk.filter,einheit:v||null};tk.schritt=null;return page==='camera'?render():oeffneKarte({einheit:v},{tage:0,quelle:'alle',ansicht:'karte'});}
 if(k==='tk-ziel')return oeffneKarte({ziel:v||null});
 if(k==='tk-gross'){const el=document.querySelector('.tk');if(document.fullscreenElement)document.exitFullscreen?.();else el?.requestFullscreen?.();return;}
 if(k==='tk-bild')return void tkBild();
 if(k==='an-weg'){an={...an,modus:'alle',ziel:null,dart:0};gemeinsam('tage',30);gemeinsam('quelle','alle');gemeinsam('spieler',null);return render();}
 if(k==='speech'){speechOn=!speechOn;setPref('speech',speechOn);speak('Sprachansagen sind an');return render();}
 if(k==='welcome-done'){setPref('welcomed',true);return render();}
 if(k==='sound'){soundOn=!soundOn;setPref('sound',soundOn);ding('T20');return render();}
 if(k==='quick3'){
  if(!x||x.kind!=='match'||x.inputMode==='visit')throw Error('Nur im Einzeldart-Modus');
  let next=x;const v0=S.replay(x).visitNo;
  for(const hit of v.split(',')){const mm=S.replay(next);if(mm.finished||mm.visitNo!==v0)break;next=S.matchAction(next,{type:'dart',hit,aim:null});}
  ding(v.split(',')[0]);updateActive(next);return render();
 }
 if(k==='hit'||k==='bot'||k==='end'){if(!x)throw Error('Keine laufende Einheit');if(k==='hit'){ding(v);if(autoSingle)mult='S';}if(x.kind==='team'){updateActive(T.teamAction(x,k==='hit'?{type:'dart',hit:v}:{type:k}));}else if(x.kind==='mode'){if(k==='end')return;updateActive(V.modeAction(x,k==='hit'?{type:'dart',hit:v}:{type:k}));}else if(x.kind==='training'){if(k!=='hit')return;updateActive({...x,session:M.recordDart(x.session,v)});}else if(x.inputMode==='visit'&&k==='hit'){updateActive(I.addDraft(x,v,aim.trim().toUpperCase()||null));aim='';}else{updateActive(S.matchAction(x,k==='hit'?{type:'dart',hit:v,aim:aim.trim().toUpperCase()||null}:{type:k}));aim='';}return render();}
 if(k==='undo'){if(x.kind==='match'&&x.pendingVisit?.length)updateActive(I.removeDraft(x));else if(x.kind==='team')updateActive(T.undoTeam(x));else if(x.kind==='mode')updateActive(V.undoMode(x));else if(x.kind==='training')updateActive({...x,session:M.undoDart(x.session)});else updateActive(S.undoAction(x));return render();}
 if(k==='einwerfen-ja'){if(x?.kind==='training')updateActive({...x,eingeworfen:true});return render();}
 if(k==='einwerfen-nein'){if(x?.kind==='training'&&!x.einwerfen)starteEinwerfen(x);return render();}
 if(k==='einwerfen-fertig'){if(x?.einwerfen)einwerfenFertig(x);return render();}
 if(k==='frueher-beenden'){if(x?.kind==='training')beendeFrueher(x);return render();}
 if(k==='weiterwerfen'){if(x?.geplant){const {geplant,...rest}=x;updateActive({...rest,session:{...x.session,mode:geplant.mode,config:geplant.config}});}return render();}
 if(k==='dartzahl'){const e=document.querySelector('#training-form [name=limit]');if(e)e.value=v;return;}
 if(k==='discard-direct'){updateActive(null);go('home');return;}
 if(k==='discard'){if(confirm('Laufende Einheit wirklich verwerfen?'))doAction('discard-direct');return;}
 if(['finish-team','finish-mode','finish-match','finish-training'].includes(k)){
  if(!x||k!=='finish-'+x.kind)throw Error('Einheit passt nicht zur Aktion');
  if(x.kind==='match')wmRecordResult(x);
  const revVor=aktuellerPlan()?.revision??0,planVor=aktuellerPlan()?.id,aufVor=auftraege();commit(A.finishActive(db,S.now()));
  if(x.kind==='training'){const p=aktuellerPlan();letzteEinheit={id:x.session.id,planGrund:p&&p.id===planVor&&(p.revision??0)>revVor?p.replanHistory.at(-1).grund:'',neu:auftraege().find(a=>a.status==='offen'&&!aufVor.some(b=>b.id===a.id))?.id??null,beendet:auftraege().find(a=>a.status!=='offen'&&aufVor.some(b=>b.id===a.id&&b.status==='offen'))?.id??null};planTagOffen=null;}
  berichtNeu();if(x.kind==='match')reviewMatchId=x.fixture?.fixtureId??x.id;
  go(x.kind==='match'?(x.fixture?.doubleCupId?'cups':x.fixture?'career':'stats'):x.kind==='training'?(x.programLink?'program':x.followupLink?'training':'home'):'play');
  notice(({team:'Doppel',mode:'Spiel',match:'Match',training:'Training'})[x.kind]+' gespeichert.');return;
 }
 if(k==='followup-create'){
  const plans=db.matchFollowups??[];
  if(!plans.some(p=>p.matchId===v)){
   const matches=S.getAdaptedMatches(db),p=M.createFollowup(matches,{...opts(),matchId:v,createdAt:S.now()}),next=[...plans,p];
   M.followupPortfolio(next,matches,db.trainingSessionsV1,{...opts(),claimed:(db.trainingPrograms??[]).flatMap(p=>Object.values(p.links))});
   commit({...db,matchFollowups:next});
  }
  followupMatchId=v;return go('training');
 }
 if(k==='followup-start'){
  active();
  const r=followupPortfolio().find(x=>x.plan.matchId===v);
  if(!r?.available)throw Error('Diese Einheit ist noch nicht verfügbar');
  const p=r.plan;followupMatchId=v;
  updateActive({kind:'training',followupLink:{matchId:v,phase:r.next},session:M.createSession(p.mode,{id:S.id(),playerId:db.profile.id,seed:S.seed(),startedAt:S.now(),options:p.options})});
  mult='S';return go('active');
 }
 if(k==='followup-report'){const r=followupPortfolio().find(x=>x.plan.matchId===v);if(!r)throw Error('Plan fehlt');return downloadJson(r,'darts-nachtraining.json');}
 if(k==='followup-source'){reviewMatchId=v;berichtNeu();gemeinsam('spieler',db.profile.id);return go('stats');}
 if(k==='review-train'){const r=M.matchReview(data().matches,{matchId:v,playerId:db.profile.id});if(!r)throw Error('Match nicht gefunden');return startTraining(r.drill.mode,r.drill.options);}
 if(k==='train-setup'){return configTraining(v);}
 if(['plan','warmup','matchprep','four-week'].includes(k)){const options={...opts(),minutes:+$('#coach-min').value,goal:$('#coach-goal').value};if(k==='four-week')plan4=M.fourWeekPlan(data(),options);else coachPlan=M.adaptivePlan(data(),{...options,phase:k==='plan'?'development':k});return render();}
 if(k==='week-block'){const [i,j]=v.split(':').map(Number);const b=plan4?.plans[i]?.blocks[j];if(!b)throw Error('Plan nicht vorhanden');return startTraining(b.mode,b.options);}
 if(k==='diagnostic'){const p=M.diagnosticProtocol()[+v];return startTraining(p.mode,p.options);}
 if(k==='block'){const b=coachPlan.blocks[+v];return startTraining(b.mode,b.options);}
 if(k==='lesson'){lesson=v;pickQuestion();render();window.scrollTo(0,document.body.scrollHeight);return;}
 if(k==='next-question'){pickQuestion();render();window.scrollTo(0,document.body.scrollHeight);return;}
 if(k==='group-select'){groupId=v;render();return;}
 if(k==='league-select'){leagueId=v;render();return;}
 if(k==='ko-select'){koId=v;render();return;}
 if(k==='group-ko-start'){const g=curGroup();saveGroup(CS.startGroupKnockout(g));render();return;}
 if(k==='drill-new'){drillStart();render();return;}
 if(k==='answer')return answer(v);
 if(k==='fixture'){active();const f=M.nextHumanFixture(c);updateActive(S.newMatch(M.fixtureOptions(c,f.id),[f.home,f.away],{competitionId:c.id,fixtureId:f.id}));return go('active');}
 if(k==='simulate'){active();const r=M.simulateRoundBots(c,E,{endedAt:S.now()});commit({...db,competitions:db.competitions.map(y=>y.id===c.id?r.competition:y)});render();notice(r.completed.length+' Bot-Spiele beendet, '+r.unfinished.length+' offen.');return;}
 if(k==='next-season'||k==='cup'||k==='major'){active();const next=k==='major'?M.createCareerMajor(c,v,{legsToWin:c.legsToWin}):k==='cup'?M.createCup({season:c,cupId:'cup',legsToWin:c.legsToWin}):{...M.nextSeason(c,{botVersion:4}),plannedStartDay:M.calendarDay(S.now())};if(db.competitions.some(x=>x.id===next.id))throw Error('Schon vorhanden');commit({...db,competitions:[...db.competitions,next]});careerId=next.id;return render();}
 if(k==='report-export'){const report=M.playerReport(data(),{...opts(),playerId:statPlayer||db.profile.id,mode:reportMode==='all'?undefined:+reportMode,days:reportDays});const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='darts-leistungsbericht.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Bericht erstellt.');return;}
 if(k==='export'){const blob=new Blob([JSON.stringify({next:db,legacy:S.legacyRead(localStorage)?.original??null},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='darts-tracker-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Sicherungsdatei zum Download bereitgestellt. Bitte prüfen, ob sie gespeichert wurde.');}
}
let pendingConflict=null;
function closeConflict(){
 pendingConflict=null;const d=$('#active-conflict');if(d?.open)d.close?.();
}
function showConflict(retry){
 cancelLive();
 clearTimeout(botTimer);
 let info;try{info=A.activeSummary(db.active);}catch(e){info={title:'Laufende Einheit',detail:'Spielstand konnte nicht ausgewertet werden: '+e.message,finished:false};}
 pendingConflict={expected:db.active,retry};
 const d=$('#active-conflict');
 d.innerHTML='<h2 id="conflict-title">'+(info.finished?'Ergebnis noch nicht gespeichert':'Du hast noch eine laufende Einheit')+'</h2><p><b>'+esc(info.title)+'</b><br><span class="muted">'+esc(info.detail)+'</span></p><p>'+(info.finished?'Möchtest du das fertige Ergebnis speichern und danach weitermachen?':'Möchtest du zurück zur laufenden Einheit oder sie beenden und mit deiner neuen Auswahl fortfahren?')+'</p><div class="conflict-actions">'+btn('conflict-resume',info.finished?'Zum Ergebnis':'Fortsetzen','primary','autofocus')+(info.finished?btn('conflict-save','Speichern und weiter'):'')+btn('conflict-discard','Verwerfen und weiter','danger')+btn('conflict-cancel','Abbrechen','quiet')+'</div><small>Verwerfen löscht nur diese ungespeicherte Einheit. Bereits gespeicherte Spiele und Trainings bleiben erhalten.</small>';
 d.showModal?.();
}
function resolveConflict(choice){
 const p=pendingConflict;if(!p)return;
 closeConflict();
 if(choice==='resume')return go('active');
 if(choice==='cancel'){if(page==='active')render();return;}
 if(bootError)throw Error('Speicher gesperrt: '+bootError);
 const previous=db,staged=A.stageReplacement(db,p.expected,choice,S.now());
 db=staged;
 try{
  p.retry();
  if(db===staged){db=previous;throw Error('Neue Auswahl nicht gespeichert. Die bisherige Einheit bleibt erhalten.');}
 }catch(e){if(db===staged)db=previous;throw e;}
}
function run(fn){notice();try{fn();}catch(e){if(e instanceof A.ActiveConflict)showConflict(fn);else notice(e.message);}}
let holdTimer=null,holdDone=false;const HOLD_MS=900;
function clearHolds(){clearTimeout(holdTimer);holdTimer=null;if(document.querySelectorAll)document.querySelectorAll('.holding').forEach(n=>n.classList.remove('holding'));}
document.addEventListener('toggle',e=>{const k=e.target.dataset?.merken;if(k)setPref(k,e.target.open);},true);
document.addEventListener('click',e=>{if(document.body?.classList?.contains('menue-offen')&&!e.target.closest?.('#nav,.nav-toggle')){document.body.classList.remove('menue-offen');topInfo();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body?.classList?.contains('menue-offen')){document.body.classList.remove('menue-offen');topInfo();document.querySelector('.nav-toggle')?.focus?.();}});
// Felder der interaktiven Dartscheibe sind keine Buttons: Klick, Enter und Leertaste wählen das Ziel.
const feldWahl=e=>{const f=e.target.closest?.('.ib[data-action],.tk-p[data-action]');if(!f||e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();run(()=>doAction(f.dataset.action));};
document.addEventListener('click',feldWahl);document.addEventListener('keydown',feldWahl);
document.addEventListener('click',e=>{const s=e.target?.closest?.('a.skip');if(s&&s.className==='skip'&&typeof e.preventDefault==='function'){e.preventDefault();const m=document.getElementById('main');m?.focus();m?.scrollIntoView?.();}});
document.addEventListener('click',e=>{const svg=e.target.closest?.('#bullpad');if(!svg||!db.active||db.active.kind!=='match')return;const x=db.active,m=S.replay(x),why=E.bullOffDue(m)?'leg':startBullOpen(x,m)?'start':'';if(!why)return;const humans=m.players.map((p,i)=>p.bot==null?i:-1).filter(i=>i>=0),who=humans.find(i=>!bullPad.pos[i]);if(who===undefined)return;const r=svg.getBoundingClientRect(),px=((e.clientX-r.left)/r.width*320-160)*BULL_R/160,py=((e.clientY-r.top)/r.height*320-160)*BULL_R/160;if(Math.hypot(px,py)>BULL_R*1.02){notice('Außerhalb der Fläche. Tippe näher an die Mitte.');return;}bullPad.pos[who]={x:px,y:py};m.players.forEach((p,i)=>{if(p.bot!=null&&!bullPad.pos[i]&&humans.every(h=>bullPad.pos[h]))bullPad.pos[i]=bullSample(p.bot);});notice('');render();});
document.addEventListener('pointerdown',e=>{druck.druecken(e);const b=e.target.closest?.('button[data-hold]');if(!b||!e.isTrusted)return;clearHolds();holdDone=false;b.classList.add('holding');holdTimer=setTimeout(()=>{holdTimer=null;holdDone=true;clearHolds();run(()=>doAction(b.dataset.action+'-direct'));},HOLD_MS);});
document.addEventListener('pointerup',e=>{if(holdTimer)clearHolds();const b=druck.ersatz(e);if(b&&!repeatBlocked(b.dataset.action??'nav',{x:e.clientX,y:e.clientY,t:e.timeStamp}))run(()=>b.dataset.nav?go(b.dataset.nav):doAction(b.dataset.action));});
document.addEventListener('pointercancel',()=>{if(holdTimer)clearHolds();});
document.addEventListener('click',e=>{const sv=e.target.closest?.('svg.tl-svg');if(!sv||tl.pick==null)return;const r=sv.getBoundingClientRect(),x=(e.clientX-r.left)*410/r.width-205,y=(e.clientY-r.top)*410/r.height-205;tl.fix[tl.pick]={kind:'point',x,y:-y};tl.pick=null;render();});
document.addEventListener('click',e=>{if(e.target.id==='dartboard'){const r=e.target.getBoundingClientRect(),hit=boardHit((e.clientX-r.left)*SIZE/r.width-SIZE/2,(e.clientY-r.top)*SIZE/r.height-SIZE/2);if(hit&&!(e.isTrusted&&repeatBlocked('hit:'+hit,{x:e.clientX,y:e.clientY,t:e.timeStamp})))run(()=>doAction('hit:'+hit));return;}const b=e.target.closest('button[data-action],button[data-nav]');if(!b)return;if(b.dataset.hold&&holdDone){holdDone=false;return;}if(!b.dataset.nav&&e.isTrusted&&repeatBlocked(b.dataset.action,{x:e.clientX,y:e.clientY,t:e.timeStamp}))return;run(()=>b.dataset.nav?go(b.dataset.nav):doAction(b.dataset.action));});
document.addEventListener('input',e=>{if(e.target.id==='vb-neu')vbNeu=e.target.value;if(e.target.id==='vb-suche'){vbSuche=e.target.value;vbSetze(vbStand());const i=document.querySelector('#vb-suche');if(i){i.focus({preventScroll:true});i.setSelectionRange(i.value.length,i.value.length);}}if(e.target.id==='aim')aim=e.target.value;if(e.target.id==='know-q'){knowQ=e.target.value;render();const i=document.querySelector('#know-q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}}});
document.addEventListener('change',e=>{
 if(e.target.id==='bericht-leg'){berichtLeg=+e.target.value;berichtSchritt=null;return render();}
 if(e.target.dataset?.vb){const k=e.target.dataset.vb,v=e.target.value;run(()=>{if(k==='estimate'){if(!(+v>=10&&+v<=150))throw Error('Bitte einen Average zwischen 10 und 150 eingeben.');commit({...db,sparringEstimate:+v});return vbSetze(vbStand(),'[data-vb="estimate"]');}vbSetze(VB.aendere(vbStand(),k,v,db),'[data-vb="'+k+'"]');});return;}
 if(e.target.dataset?.tk){const k=e.target.dataset.tk,v=e.target.value;if(k!=='zoom'){tkStopp();tk.schritt=null;tk.wahl=null;}if(k==='schritt')tk.schritt=+v;else if(k==='tage'||k==='spieler'||k==='quelle')gemeinsam(k,v);else if(k==='zoom'||k==='a'||k==='b')tk[k]=v;else tk.filter={...tk.filter,[k]:k==='dart'?+v:v||null};tk.mehr=!!document.querySelector('.tk-mehr')?.open;render();document.querySelector('[data-tk="'+k+'"]')?.focus?.();return;}
 if(e.target.dataset?.ls){const k=e.target.dataset.ls,v=e.target.value;if(k==='ziel')return run(()=>doAction('ls-ziel:'+v));if(k==='zeit')gemeinsam(k,v);else ls[k]=v;render();document.querySelector('[data-ls="'+k+'"]')?.focus?.();return;}
 if(e.target.dataset?.an){const k=e.target.dataset.an,v=e.target.value;if(['tage','quelle','spieler'].includes(k))gemeinsam(k,v);else an[k]=k==='dart'?+v:k==='ziel'?(v||null):v;render();document.querySelector('[data-an="'+k+'"]')?.focus?.();return;}
 if(ptEdit&&e.target.dataset?.pt){ptEdit.wahr[+e.target.dataset.pt]=e.target.value;return praxisZeigen();}
 if(ptEdit&&e.target.id==='pt-spieler'){ptEdit.spieler=e.target.checked;return praxisZeigen();}
 if(e.target.id==='coach-wochen'){coachWochen=+e.target.value;return render();}
 if(e.target.id==='plan-fokus'){run(()=>{planAendern(programId,p=>planRechnen({...p,wunschGoal:e.target.value}));render();});return;}
 if(e.target.dataset?.tausch){if(!e.target.value)return;run(()=>{const id=e.target.dataset.tausch,p=planMitBlock(id);planTagOffen=M.programBlock(p,id).plannedDay;planAendern(p.id,p=>M.tausche(p,id,planUebung(e.target.value),{asOf:S.now(),dartsProMinute:M.tempo(db.trainingSessionsV1??[],opts()).dartsProMinute}));render();});return;}
 if(e.target.dataset?.verschiebe){run(()=>{const t=e.target.dataset.verschiebe,n=e.target.value;if(!n||n===t)return;planAendern(programId,p=>M.verschiebe(p,t,n,{asOf:S.now()}));planTagOffen=n;notice('Termin verschoben.');render();});return;}
 if(e.target.dataset?.schnell){const alt=schnellwahl(profilWert('schnell',null),pages),p=e.target.dataset.schnell;setProfilWert('schnell',e.target.checked?[...alt,p].slice(0,8):alt.filter(x=>x!==p));const auf=!!e.target.closest('details')?.open;render();const d=document.querySelector('.schnell-wahl');if(d&&auf)d.open=true;document.querySelector('[data-schnell="'+p+'"]')?.focus?.();return;}if(e.target.id==='ad-stille'){try{localStorage.setItem('bullseyeclub.adStilleSek',e.target.value);}catch(err){}return;}if(e.target.dataset?.kl!==undefined){klHits[+e.target.dataset.kl]=e.target.value;for(let i=0;i<klHits.length;i++)klHits[i]??='MISS';klaerungZeigen();return;}if(e.target.id==='speech-voice'){try{localStorage.setItem('bullseyeclub.speechVoice',e.target.value);}catch(err){}return;}if(e.target.id==='speech-vol'){try{localStorage.setItem('bullseyeclub.speechVol',e.target.value);}catch(err){}return;}if(e.target.id==='cmp-player'){cmpPlayer=e.target.value;render();return;}if(e.target.id==='full-import'){const file=e.target.files?.[0],seq=++fullSeq;fullPending=null;if(!file)return render();if(file.size>Full.MAX_BYTES*2){notice('Sicherung zu groß.');return;}file.text().then(async raw=>{if(CB.isEncryptedBackup(raw)){const pw=fullPw();if(!pw){fullEnc=raw;fullPending=null;render();return null;}raw=await CB.decryptBackup(raw,pw);}return Full.inspectSnapshot(raw);}).then(result=>{if(seq!==fullSeq||!result)return;fullPending=result;fullEnc=null;render();}).catch(err=>{if(seq===fullSeq)notice(err.message);});return;}if(e.target.id==='lablong-weeks'){const n=+e.target.value;if([4,8,12].includes(n))labLongWeeks=n;return render();}if(e.target.id==='lablong-session'){const n=+e.target.value;if(Number.isInteger(n)&&n>=0&&n<labSelection().sessions.length){labIndex=n;labTarget='';}return render();}if(e.target.id==='lablong-target'){if(labSelection().targets.includes(e.target.value))labTarget=e.target.value;return render();}if(e.target.id==='followup-select'){followupMatchId=e.target.value;return render();}if(e.target.id==='review-match-select'){reviewMatchId=e.target.value;berichtNeu();return render();}if(e.target.id==='practice-group'){practiceGroup=e.target.value;return render();}if(e.target.id==='practice-days'){practiceDays=+e.target.value;return render();}if(e.target.id==='long-months'){longMonths=+e.target.value;return render();}if(e.target.id==='checkout-budget'){checkoutBudget=+e.target.value;return render();}if(e.target.id==='bridge-import'){const file=e.target.files?.[0],seq=++bridgeImportSeq;bridgePending=null;if(!file)return render();if(file.size>2*1024*1024){render();notice('Journal zu groß (2 MiB).');return;}file.text().then(raw=>{if(seq!==bridgeImportSeq)return;const parsed=JSON.parse(raw);bridgePending={raw:parsed,result:M.previewBridgeImport(db,parsed,{playerId:db.profile.id}),demo:false};render();}).catch(err=>{if(seq===bridgeImportSeq){bridgePending=null;render();notice(err.message);}});return;}if(e.target.id==='replan-goal'){replanGoal=e.target.value;replanPending=null;render();return;}if(e.target.id==='backup-import'){const file=e.target.files?.[0],seq=++backupImportSeq;backupPending=null;if(!file)return render();if(file.size>15*1024*1024){notice('Datei zu groß (15 MiB).');return;}file.text().then(raw=>{if(seq!==backupImportSeq)return;const parsed=JSON.parse(raw);backupPending={raw:parsed,preview:B.previewVerifiedBackup(db,parsed)};render();}).catch(err=>{if(seq===backupImportSeq){backupPending=null;render();notice(err.message);}});return;}if(e.target.id==='club-days'){clubDays=+e.target.value;render();return;}if(e.target.id==='program-select'){programId=e.target.value;render();return;}if(e.target.id==='aim-zoom'){aimZoomMm=+e.target.value;return render();}if(e.target.id==='precision-days'){precisionDays=+e.target.value;render();return;}if(e.target.id==='lab-session'){labIndex=+e.target.value;labTarget='';render();return;}if(e.target.id==='lab-target'){labTarget=e.target.value;render();return;}if(e.target.id==='lab-import'){const file=e.target.files?.[0];if(file){const seq=++labImportSeq;labPending=null;render();if(file.size>2_000_000){notice('Datei zu groß (2 MB).');return;}file.text().then(raw=>{if(seq!==labImportSeq)return;run(()=>{labPending=/\.csv$/i.test(file.name??'')?M.importLabCsv(raw,{playerId:db.profile.id}):M.normalizeLabSession(JSON.parse(raw),{playerId:db.profile.id});M.labHistory(db.labHistory??[],labPending);render();});}).catch(e=>{if(seq===labImportSeq)notice(e.message);});}return;}if(e.target.id==='level-days'){levelDays=+e.target.value;render();return;}if(e.target.id==='camera-group'){cameraGroup=e.target.value;cameraTarget='';render();return;}if(e.target.id==='camera-target'){cameraTarget=e.target.value;render();return;}if(e.target.id==='camera-import'){const file=e.target.files?.[0];if(file){const seq=++cameraImportSeq;cameraPending=null;render();if(file.size>2_000_000){notice('Datei zu groß (2 MB).');return;}file.text().then(raw=>{if(seq!==cameraImportSeq)return;run(()=>{cameraPending={records:M.normalizeCapture(JSON.parse(raw),{playerId:db.profile.id})};render();});}).catch(e=>{if(seq===cameraImportSeq)notice(e.message);});}return;}if(e.target.id==='legacy-import'){const file=e.target.files?.[0];if(file){if(file.size>2_000_000){notice('Datei zu groß.');return;}file.text().then(raw=>run(()=>{commit(S.archiveLegacy(db,raw));render();notice('Altarchiv gespeichert.');})).catch(e=>notice(e.message));}return;}if(e.target.id==='career-select'){careerId=e.target.value;render();}if(e.target.id==='know-tag'){knowTag=e.target.value;render();return;}if(e.target.id==='spread-target'){spreadTarget=e.target.value;render();return;}if(e.target.id==='spread-range'){spreadRange=e.target.value;render();return;}if(e.target.id==='spread-view'){spreadView=e.target.value;render();return;}if(e.target.id==='wm-round'){wmRound=e.target.value;render();return;}if(e.target.id==='stat-player'){gemeinsam('spieler',e.target.value);duelOpponent='';render();}if(e.target.id==='report-days'){reportDays=+e.target.value;render();}if(e.target.id==='report-mode'){reportMode=e.target.value;render();}if(e.target.id==='duel-opponent'){duelOpponent=e.target.value;render();}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,submitted=Object.fromEntries(new FormData(f));run(()=>{const v={...submitted};
 if(f.id==='recovery-profile'){const settings={source:v.source,days:+v.days,preferred:v.preferred};if(!['training','camera'].includes(settings.source)||![30,90].includes(settings.days)||settings.preferred!=='auto'&&M.field(settings.preferred).multiplier!==2)throw Error('Ungültiger Filter');recoveryProfile(settings);recoverySettings=settings;return render();}
 if(f.id==='recovery-visit'){recoveryVisit=M.createRecoveryVisit(+v.rest,+v.darts,v.rule);return render();}
 if(f.id==='recovery-hit'){recoveryVisit=M.recoveryThrow(recoveryVisit,v.hit);return render();}
 if(f.id==='recovery-answer'){const q=recoveryQuiz?.questions[recoveryQuiz.answers.length];if(!q)throw Error('Quiz beendet');const result=M.checkRecoveryAnswer(q,v.answer),b=result.branch,solution=b.status==='possible'?(TC.tacticalCheckout(b.remaining,b.remainingDarts,q.rule).recommended?.route.join(' → ')??'Finish möglich'):recoveryStatus[b.status];recoveryQuiz={...recoveryQuiz,answers:[...recoveryQuiz.answers,{question:q,answer:v.answer,correct:result.correct,solution}]};return render();}
 if(f.id==='sparring-config'){
  const settings={type:v.type,estimate:+v.estimate,legs:+v.legs,starter:v.starter,preset:v.preset||''};
  if(settings.preset&&!['equal','plus5','plus10','training'].includes(settings.preset))throw Error('Voreinstellung unbekannt.');
  if(![1,2,3,4,5].includes(settings.legs)||!['alternate','random','fixed'].includes(settings.starter))throw Error('Ungültiges Matchformat');
  sparReport(settings);sparSettings=settings;return render();
 }
 if(f.id==='profile-form'){commit(Profiles.renamePlayer(db,v.name));render();}
 if(f.id==='friend-form'){commit(Profiles.createPlayer(db,v.name,S.id()));render();}
 if(f.id==='match-defaults-form'){commit(Profiles.setMatchDefaults(db,v));render();}
 if(f.id==='camera-source-form'){commit(Profiles.setSource(db,v.source));render();}
 if(f.id==='sy-form'){localStorage.setItem(PEER,JSON.stringify({addr:v.addr.trim(),code:v.code.trim().toUpperCase()}));syMsg='Gespeichert.';return render();}
 if(f.id==='bk-form'){bkJson('/api/backup/config',{enabled:v.enabled==='on',dir:v.dir,keep:+v.keep,maxAgeDays:+v.maxAge,everyHours:+v.every}).then(j=>{bk=j;bkMsg='Einstellungen gespeichert.';render();}).catch(e=>{bkMsg=e.message;render();});return;}
 if(f.id==='match-form'){active();const players=[{name:db.profile.name,bot:null}],ids=[db.profile.id];if(v.opponent?.startsWith('spar-')){if(+v.mode!==501||v.start!=='straight'||v.end!=='double'||[v.opponent2,v.opponent3].some(x=>x&&x!=='solo'))throw Error('Persönliches Sparring nur im 501 Straight-In / Double-Out Duell');const report=SC.sparringCenter(db.matches,{...opts(),type:v.x01BotType||'balanced',estimate:+(v.sparEstimate||40)}),rec=SC.sparringChoice(report,v.opponent.slice(5));v.opponent='bot:'+rec.selected.level;v.sparring=report;}if(v.opponent==='adaptive'){if(+v.mode!==501||v.start!=='straight'||v.end!=='double'||[v.opponent2,v.opponent3].some(x=>x&&x!=='solo'))throw Error('Empfehlung nur im 501 Straight-In / Double-Out Duell');v.opponent='bot:'+P.botRecommendation(db.matches,db.profile.id,S.now()).level;}for(const opponent of [v.opponent,v.opponent2,v.opponent3].filter(Boolean)){if(opponent.startsWith('bot:')){const n=+opponent.slice(4),key='bot:'+n,duplicate=ids.filter(x=>x===key||x.startsWith(key+':')).length;players.push({name:E.LEVELS.find(l=>l.id===n).name+(duplicate?' #'+(duplicate+1):''),bot:n});ids.push(duplicate?key+':'+(duplicate+1):key);}else if(opponent.startsWith('friend:')){const fr=db.friends.find(x=>x.id===opponent.slice(7));players.push({name:fr.name,bot:null});ids.push(fr.id);}}const nextMatch=S.newMatch({mode:+v.mode,start:v.start,end:v.end,legs:{type:'firstTo',n:+v.legs},sets:{type:'firstTo',n:+v.sets},starter:{policy:v.starter==='bull'?'alternate':v.starter,first:+v.first||0},...(+v.bulloff>0?{bullOffAfter:+v.bulloff}:{}),...P.freeMatchBotOptions(players,v.x01BotType||'balanced'),seed:S.seed()},ids);const geist=v.geist&&ids.length===1?SA.waehleGeist(SA.eigeneLegs(db.matches,db.profile.id,{mode:+v.mode,start:v.start,end:v.end}),v.geist):null;if(geist)nextMatch.geist=geist;startBull=v.starter==='bull'?nextMatch.id:'';if(v.sparring){quickTotal=null;commit({...db,sparringEstimate:v.sparring.estimate,active:nextMatch});}else updateActive(nextMatch);aim='';mult='S';go('active');}

 if(f.id==='team-form'){active();const ids=[db.profile.id,v.partner,v.opponentA,v.opponentB];const names=ids.map(id=>[db.profile,...db.friends].find(p=>p.id===id)?.name);if(names.some(n=>!n)||new Set(ids).size!==4)throw Error('Bitte vier verschiedene Spieler auswählen');names.forEach((n,i)=>{names[i]=S.spielName(n);});const teams=[{name:'Team 1',players:names.slice(0,2)},{name:'Team 2',players:names.slice(2)}];updateActive(T.newTeam({id:S.id(),teams,playerIds:ids,options:{mode:+v.mode,start:'straight',end:'double',legs:{type:'firstTo',n:+v.legs},sets:{type:'firstTo',n:1},seed:S.seed()}}));mult='S';go('active');}
 if(f.id==='mode-form'){active();const players=[{name:db.profile.name,bot:null}],ids=[db.profile.id];for(const opponent of [v.opponent,v.opponent2,v.opponent3]){if(opponent?.startsWith('bot:')){const n=+opponent.slice(4);players.push({name:E.LEVELS.find(l=>l.id===n).name+' #'+(players.length),bot:n,type:v.botType||'balanced'});ids.push('bot:'+n+':'+players.length);}else if(opponent?.startsWith('friend:')){const fr=db.friends.find(x=>x.id===opponent.slice(7));if(!fr)throw Error('Freund fehlt');players.push({name:fr.name,bot:null});ids.push(fr.id);}}updateActive(V.newMode({id:S.id(),game:v.game,players,playerIds:ids,seed:S.seed(),slots:+(v.slots||9)}));mult='S';go('active');}
 if(f.id==='gewicht-form'){commit({...db,trainingsgewichte:{...(db.trainingsgewichte??{}),[db.profile.id]:M.setzeGewichte(gewichtung(),{scoring:+v.scoring,doppel:+v.doppel,checkout:+v.checkout},{at:S.now(),fest:!!v.fest})}});notice('Anteile gespeichert.');return render();}
 if(f.id==='training-form'){const options=Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x==='true'?true:x==='false'?false:/^\d+$/.test(x)?+x:x]));startTraining(f.dataset.mode,options);}
 if(f.id==='route-form')answer(v.route.trim().toUpperCase().split(/[ ,;→]+/));
 if(f.id==='career-form'){active();const c={...M.createSeason({careerId:S.id(),playerId:db.profile.id,playerName:db.profile.name,division:+v.division,seed:S.seed(),doubleRound:v.double==='1',legsToWin:+v.legs,mode:+v.mode||501,setsToWin:+v.sets||1,ladderVersion:2,botVersion:4}),plannedStartDay:M.calendarDay(S.now())};commit({...db,competitions:[...db.competitions,c]});careerId=c.id;render();}
 if(f.id==='exam-form'){const list=db.checkoutExams??[],old=list.filter(e=>e.playerId===db.profile.id).at(-1);if(old&&!M.checkoutExamState(old).done)throw Error('Prüfung zuerst abschließen');const x=M.createCheckoutExam({examId:S.id(),playerId:db.profile.id,seed:S.seed(),startedAt:S.now(),level:v.level});commit({...db,checkoutExams:[...list,x]});render();return;}
 if(f.id==='exam-answer'){const list=db.checkoutExams??[],current=list.filter(e=>e.playerId===db.profile.id).at(-1);if(!current)throw Error('Keine Prüfung');const x=M.answerCheckoutExam(current,v.route.trim().toUpperCase().split(/[ ,;→]+/));commit({...db,checkoutExams:list.map(e=>e.id===x.id?x:e)});render();return;}
 if(f.id==='uebungsziel-form'){const n=v.ziel===''?null:Number(v.ziel);if(n!==null&&!(n>=1&&n<=180))throw Error('Ziel zwischen 1 und 180 angeben');const id=db.profile.id,z={...uebungsZiele()};if(n===null)delete z[f.dataset.key];else z[f.dataset.key]=n;commit({...db,uebungsziele:{...(db.uebungsziele??{}),[id]:z}});notice(n===null?'Ziel entfernt.':'Ziel gespeichert.');return render();}
 if(f.id==='program-form'){if((db.trainingPrograms??[]).length>=50)throw Error('Maximal 50 Programme lokal');const p=M.createProgram(data(),{...opts(),programId:S.id(),weeks:+v.weeks,minutes:+v.minutes,days:v.days.split(',').map(Number),goal:v.goal,dynamisch:v.dynamisch==='ja',wunschdoppel:v.wunschdoppel||null,ziele:uebungsZiele(),wuerfe:archiv?.gueltig()??[],programme:eigenePlaene(),gewichte:gewichtung()?.aktuell??null});commit({...db,trainingPrograms:[...(db.trainingPrograms??[]),p]});programId=p.id;render();return;}
 if(f.id==='cup-form'){active();const humans=[db.profile,...db.friends].filter(p=>v['p:'+p.id]==='1'),guests=String(v.guests??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map((n,gi)=>({id:'guest:'+S.id().slice(0,8)+gi,name:n.slice(0,40)})),bots=E.LEVELS.flatMap(l=>{const n=Math.max(0,Math.min(16,Math.floor(Number(v['bots:'+l.id])||0)));return Array.from({length:n},(_,q)=>({id:'cup-bot:'+l.id+':'+(q+1),name:botName(l,q+1,n),bot:l.id}));}),players=[...humans,...guests,...bots];if(players.length<4)throw Error('Mindestens 4 Teilnehmer nötig (aktuell '+players.length+').');if(players.length>64)throw Error('Höchstens 64 Teilnehmer.');const c=C.createCup({id:S.id(),name:v.name,players,...(players.some(p=>p.bot!=null)?{botVersion:4}:{}),seed:S.seed(),randomDraw:v.draw==='random',gfReset:v.reset==='yes',legs:+v.legs,createdAt:S.now()});if((db.doubleCups??[]).length>=50)throw Error('Maximal 50 lokale Turniere');commit({...db,doubleCups:[...(db.doubleCups??[]),c]});cupId=c.id;return render();}
 if(f.id==='trial-form'){const t=M.createEquipmentTrial({id:S.id(),playerId:db.profile.id,setupA:v.setupA,setupB:v.setupB,target:v.target,dartsPerBlock:+v.count,first:v.first,startedAt:S.now()},db.equipmentSetups??[]);commit({...db,equipmentTrials:M.addEquipmentTrial(db.equipmentTrials??[],t)});render();return;}
 if(f.id==='trial-link-form'){commit({...db,equipmentTrials:M.linkEquipmentTrial(db.equipmentTrials??[],f.dataset.id,v.session,db.labHistory??[],opts())});render();return;}
 if(f.id==='equipment-form'){const e=M.createEquipment({id:S.id(),playerId:db.profile.id,createdAt:S.now(),name:v.name,weightGrams:v.weight?+v.weight:null,barrel:v.barrel,shaft:v.shaft,flight:v.flight,point:v.point,notes:v.notes});commit({...db,equipmentSetups:M.addEquipment(db.equipmentSetups??[],e)});render();return;}
 if(f.id==='development-form'){const c=M.createDevelopmentCycle({cycleId:S.id(),playerId:db.profile.id,startedAt:S.now(),days:+v.days,goals:{average:+v.average,checkout:+v.checkout,trainingDarts:+v.trainingDarts}});commit({...db,developmentCycles:M.appendDevelopmentCycle(db.developmentCycles??[],c)});render();return;}
 if(f.id==='drill-form'){drillAnswer(v.answer);render();return;}
 if(f.id==='group-form'){const ps=String(v.players??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const base=CS.createGroupCup({name:v.name,players:ps,groupCount:+v.groupCount,perGroup:+v.perGroup,legsToWin:+v.legs});const g={id:S.id(),createdAt:S.now(),...base};saveGroup(g);groupId=g.id;render();return;}
 if(f.id==='group-result'){const g=curGroup();const o=openGroupPairs(g)[+v.pair];if(!o)throw Error('Paarung fehlt');saveGroup(CS.recordGroupResult(g,o.group,{a:o.a,b:o.b,legsA:+v.legsA,legsB:+v.legsB}));render();return;}
 if(f.id==='ko-form'){const ps=String(v.players??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const base=CS.createCup({name:v.name,players:ps,legsToWin:+v.legs});const c={id:S.id(),createdAt:S.now(),...base};saveKo(c);koId=c.id;render();return;}
 if(f.id==='league-form'){const lines=s=>String(s??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const teamLines=lines(v.teams);const teams=teamLines.length?teamLines.map(t=>{const i=t.indexOf(':');if(i<0)throw Error('Teamzeile: Name: Spieler1, Spieler2');return {name:t.slice(0,i).trim(),players:t.slice(i+1).split(',').map(x=>x.trim()).filter(Boolean)};}):null;const base=teams?CS.createLeague({name:v.name,teams,legsToWin:+v.legs}):CS.createLeague({name:v.name,players:lines(v.players),legsToWin:+v.legs});const l={id:S.id(),createdAt:S.now(),...base};saveLeague(l);leagueId=l.id;render();return;}
if(f.id==='league-result'){const l=curLeague();const p=openLeaguePairs(l)[+v.pair];if(!p)throw Error('Paarung fehlt');saveLeague(CS.recordLeagueResult(l,{a:p[0],b:p[1],legsA:+v.legsA,legsB:+v.legsB}));render();return;}
if(f.id==='ko-result'){const c=curKo();saveKo(CS.recordCupResult(c,v.matchId,v.winner));render();return;}
 if(f.id==='group-ko-result'){const g=curGroup();saveGroup(CS.recordGroupKoResult(g,v.matchId,v.winner));render();return;}
 if(f.id==='mission-form'){const c=Profiles.ownCompetitions(db).find(x=>x.id===careerId);if((db.seasonMissions??[]).some(m=>m.seasonId===c?.id))throw Error('Saisonziele bereits festgelegt');const m=M.createSeasonMission(c,{createdAt:S.now(),targetRank:+v.rank,targetWins:+v.wins,average:+v.average,checkout:+v.checkout});commit({...db,seasonMissions:[...(db.seasonMissions??[]),m]});render();return;}
 if(f.id==='goal-form'){const goals=M.normalizeGoals({average:+v.average,checkout:+v.checkout,trainingDarts:+v.trainingDarts});commit({...db,performanceGoals:goals});render();return;}
 if(f.id==='swiss-form'){const rec=SV.newSwissRecord({name:v.name,namesText:v.players,rounds:v.rounds??'',seed:S.seed(),id:S.id()});commit({...db,swissTournaments:[...(db.swissTournaments??[]),rec]});swissId=rec.id;swissNotice='Turnier angelegt.';return render();}
 if(f.id==='swiss-result'){const rec=(db.swissTournaments??[]).find(x=>x.id===v.tid);if(!rec)throw Error('Turnier fehlt');commit({...db,swissTournaments:db.swissTournaments.map(x=>x.id===v.tid?SV.enterResult(x,{pair:v.pair,legsA:v.legsA,legsB:v.legsB}):x)});swissNotice='Ergebnis gespeichert.';return render();}
 if(f.id==='checkout-form'){$('#routes').innerHTML=tacticalResult(+v.rest,+v.darts,v.rule)+personalCheckoutPanel(+v.rest,+v.darts,v.rule,v.profileSource??'training',+(v.profileDays??90));}
});});
window.addEventListener('hashchange',()=>{const p=location.hash.slice(1);if(p!==page&&(Object.hasOwn(pages,p)||p==='active')){if(p!=='lab')stopLocalCamera();closeConflict();page=p;menueSeite(p);if(p==='active')weiterspielen();if(p==='live')lvDarts=[];render();}});
window.addEventListener('storage',e=>{if(e.key===S.KEY){if(ZUSCHAUER){try{db=R.openLocalSession(localStorage,lager).initial;}catch(err){return;}render();return;}cancelLive();closeConflict();clearTimeout(botTimer);bootError=R.STALE_MESSAGE;render();}});
document.addEventListener('cancel',e=>{if(e.target.id==='active-conflict'){e.preventDefault();resolveConflict('cancel');}},true);
document.addEventListener('keydown',e=>{if(e.target.id!=='vb-neu'||e.key!=='Enter')return;e.preventDefault();run(()=>vbFreundAnlegen(e.target.value));});
document.addEventListener('keydown',e=>{if(pendingConflict||kor||page!=='active'||!db.active||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName))return;if(['s','d','t'].includes(e.key.toLowerCase()))run(()=>doAction('mult:'+e.key.toUpperCase()));if(e.key==='Backspace'){e.preventDefault();run(()=>doAction('undo'));return;}
 if(e.key==='Enter'){e.preventDefault();run(()=>doAction('end'));return;}
 const kk=e.key.toLowerCase();
 if(kk==='b'){run(()=>doAction('hit:'+(mult==='D'?'DB':'SB')));return;}
 if(/^[0-9]$/.test(kk)){kbuf+=kk;clearTimeout(kt);kt=setTimeout(()=>{const n=Number(kbuf);kbuf='';if(n===0||n===25||n===50||(n>=1&&n<=20))run(()=>doAction('hit:'+(n===0?'MISS':n===25?'SB':n===50?'DB':mult+n)));},330);}
});
let kbuf='',kt=null;
FX.init({pages,descriptions,go});
if(typeof navigator!=='undefined'&&navigator.serviceWorker&&typeof location!=='undefined'&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){navigator.serviceWorker.register('sw.js').catch(()=>{});}
if(typeof fetch==='function'&&typeof location!=='undefined'&&/^https?:$/.test(location.protocol||'')){setTimeout(updStartup,3000);const t=setTimeout(bkAuto,6000);t?.unref?.();}
if(typeof window!=='undefined')window.__bullseyeMessung=()=>adZeit.bericht(); // nur lesend, für Prüfstand und Diagnose
adSchleifeStart();
page=Object.hasOwn(pages,location.hash.slice(1))||location.hash==='#active'?location.hash.slice(1):'home';render();

// Spielstand für alle Spiele und Übungen: erst ein gemeinsames Modell, dann eine Darstellung in vier Ansichten.
// Rechnet nichts Eigenes: Punkte, Marken, Ziele und Wege kommen aus den Engines.
import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import * as S from './store.mjs';
import * as V from './modes.mjs';
import * as T from './team-match.mjs';
import * as CV from './checkout-view.mjs';
export const ANSICHTEN=[['standard','Standard'],['fokus','Fokus'],['tv','TV'],['analyse','Analyse']];
export const ansichtSchluessel=a=>a.kind==='mode'?a.game:a.kind==='training'?'training':a.kind==='team'?'team':'x01';
// Zu jedem Dart die Aktion, aus der er entstand. So lässt sich genau der angezeigte Dart korrigieren.
const mitAktionen=(spiele,a)=>{const akt=[];const m=spiele(a,(x,i,s)=>{const n=(s.log??s.match.log).length;while(akt.length<n)akt.push(x.type==='dart'?i:null);});return [m,akt];};
const feld=d=>d.hit?.label??(d.label??(d.num===0?'MISS':d.num===25?(d.mult===2?'DB':'SB'):['','S','D','T'][d.mult]+d.num)),punkte=d=>d.bust?0:(d.creditedPoints??d.points??0);
const OUT={double:'DOUBLE OUT',straight:'STRAIGHT OUT',master:'MASTER OUT'},IN={straight:'',double:'DOUBLE IN · ',master:'MASTER IN · '};
/** Regelgerechter Weg für den aktuellen Rest. Oberhalb der Finishgrenze ein Vorbereitungswurf. */
export function weg(rest,darts,end='double'){
 if(darts<1||rest<1||rest>350)return null;const p=CV.checkoutPlan(rest,darts,end);
 return p.kind==='finish'?{art:'finish',darts:p.safe,text:p.safe.join(' → '),alternativen:[p.typical,p.aggressive].filter(r=>r&&r.join()!==p.safe.join()).map(r=>r.join(' → ')),fehl:CV.missLines(p)}:p.kind==='setup'&&rest<=230?{art:'vorbereitung',darts:p.setup,text:p.setup.join(' → '),alternativen:[],fehl:[]}:null;
}
const letzteAufnahme=(m,akt=[],mensch=false)=>{const l=m.log.filter(d=>(m.finished||d.visit<m.visitNo)&&(!mensch||m.players[d.player].bot==null));if(!l.length)return null;const v=l.at(-1).visit,ds=l.filter(d=>d.visit===v);return {name:m.players[ds[0].player].name,visit:v,aktionen:ds.map(d=>akt[m.log.indexOf(d)]??null),darts:ds.map(feld),summe:ds.some(d=>d.bust)?0:ds.reduce((n,d)=>n+punkte(d),0),bust:ds.some(d=>d.bust),checkout:ds.some(d=>d.checkout)};};
function x01(a,m,{team=null,entwurf=[],akt=[]}={}){
 const i=E.currentIndex(m),p=m.players[i],cur=m.finished?[]:m.log.filter(d=>d.visit===m.visitNo),uebrig=3-m.visitDarts,c=m.config,offen=p.opened||c.start==='straight';
 const zu=(f,wort)=>f?.type==='bestOf'?'Best of '+f.n+' '+wort:'bis '+(f?.n??1)+' '+((f?.n??1)===1?{Legs:'Leg',Sätze:'Satz'}[wort]:wort),sets=(c.sets?.n??1)>1;
 return {art:team?'team':'x01',titel:m.finished&&!team?'Match beendet':c.mode+' · '+IN[c.start]+OUT[c.end],stand:(m.finished?c.mode+' · '+IN[c.start]+OUT[c.end]+' · ':'')+(sets?'Set '+m.setNo+' · ':'')+'Leg '+m.legNo+' · '+(sets?zu(c.sets,'Sätze')+', ':'')+zu(c.legs,'Legs'),fertig:m.finished,
  spieler:m.players.map((x,j)=>{const ds=m.log.filter(d=>d.player===j),b=x.bot!=null;return {name:x.name,bot:b,zusatz:b&&!team?(c.strength?'Computer · Ziel '+Math.round(c.strength.target):'Computer · Stufe '+x.bot)+(STIL[x.type]?' · '+STIL[x.type]:''):'',stil:b?x.type:null,gross:m.finished&&m.winner===j?0:x.remaining,klein:(sets?'Sätze '+x.setsWon+' · ':'')+'Legs '+x.legsInSet,schnitt:ds.length?3*ds.reduce((n,d)=>n+punkte(d),0)/ds.length:null,sieger:m.finished&&m.winner===j,aktiv:!m.finished&&j===i};}),
  wurf:m.finished?null:{name:team?.thrower??p.name,bot:p.bot!=null&&!team,darts:[...cur.map(feld),...entwurf],aktionen:cur.map(d=>akt[m.log.indexOf(d)]??null),summe:m.visitPoints,uebrig:Math.max(0,uebrig-entwurf.length),hinweis:!offen?(c.start==='master'?'Doppel oder Triple zum Öffnen':'Doppel zum Öffnen'):'',weg:offen?weg(p.remaining,uebrig,c.end):null,moeglich:p.remaining<=CV_MAX[c.end]},
  zuletzt:m.finished?null:letzteAufnahme(m,akt),zuletztMensch:letzteAufnahme(m,akt,true)};
}
const STIL={scorer:'Scorer',doubles:'Doppel-Spezialist',consistent:'Konstant',streaky:'Schwankend'};
const CV_MAX={double:170,straight:180,master:180};
const rang=(l,i)=>1+l.filter(x=>x>l[i]).length;
// Feld, das mit einem Dart genau diese Punktzahl bringt, sonst null.
const feldFuer=n=>n<1?null:n<=20?'S'+n:n===25?'SB':n===50?'DB':n<=40&&n%2===0?'D'+n/2:n<=60&&n%3===0?'T'+n/3:null;
const PARTY_ZIEL={D:'Jedes Doppel',T:'Jedes Triple',DB:'DB',25:'Bull'};
/** Gotcha, Golf, Baseball, Bermuda: Stand, Ziel und was der nächste Dart bewirkt. */
function party(m,o,wurf,basis){
 const p=m.players[m.turn],g=m.game,golf=g==='golf9'||g==='golf18',ziel=E.partyZiel(g,m.round),platz=j=>m.players.length>1?' · Platz '+(1+m.players.filter(x=>golf?x.score<m.players[j].score:x.score>m.players[j].score).length):'',bisher=E.partyAufnahme(m),letzter=m.log.at(-1);
 o.art=g;
 o.spieler=m.players.map((x,j)=>({...basis(x,j),gross:x.score,klein:(golf?'Schläge':g==='baseball'?'Runs':g==='gotcha'?'noch '+(E.GOTCHA_ZIEL-x.score):'Punkte')+platz(j),...(g==='gotcha'?{balken:x.score/E.GOTCHA_ZIEL}:{})}));
 const runde=Math.min(m.round+1,m.rounds??Infinity);
 o.stand=golf?'Loch '+runde+' / '+m.rounds+' · wenigste Schläge gewinnen':g==='baseball'?(m.rounds>9?'Verlängerung · Inning '+runde:'Inning '+runde+' / 9'):g==='bermuda'?'Runde '+runde+' / '+m.rounds:letzter?.raus?letzter.raus.map(i=>m.players[i].name).join(' und ')+' zurück auf 0':'Genau '+E.GOTCHA_ZIEL+' gewinnt';
 if(m.finished)return;
 if(g==='gotcha'){
  const rest=E.GOTCHA_ZIEL-p.score,ende=feldFuer(rest),wurfe=m.players.flatMap((x,j)=>j!==m.turn&&feldFuer(x.score-p.score)?[[x.name,feldFuer(x.score-p.score)]]:[]);
  wurf.ziel=ende??'noch '+rest;wurf.summe=p.score-p.start;wurf.hinweis=[ende?ende+' gewinnt':'',...wurfe.map(([n,f])=>f+' wirft '+n+' auf 0')].filter(Boolean).slice(0,3).join(' · ')||'Triff genau den Stand eines Gegners, dann fällt er auf 0';
  return;
 }
 wurf.ziel=PARTY_ZIEL[ziel]??ziel;
 if(golf){wurf.hinweis='Doppel 1 · Triple 2 · Single 4 · daneben 5. Der beste Dart zählt.';wurf.summe=bisher;}
 else if(g==='baseball'){wurf.hinweis='Single 1 · Doppel 2 · Triple 3 Runs';wurf.summe=bisher??0;}
 else{wurf.summe=bisher??0;wurf.hinweis=bisher?'Ziel getroffen, keine Halbierung':wurf.uebrig===1?'Letzter Dart: ohne Treffer bleiben '+Math.floor(p.score/2)+' von '+p.score:'Ohne Treffer wird halbiert';}
}
function modus(a){
 const [m,akt]=mitAktionen(V.replayMode,a),[titel,fam,variante]=V.GAMES[a.game],i=m.turn,p=m.players[i],log=m.log,cur=m.finished?[]:m.visitDarts?log.slice(-m.visitDarts):[],uebrig=3-m.visitDarts;
 const o={art:fam==='rounds'?a.game:fam,variante,titel,stand:'',fertig:m.finished,spieler:[],wurf:null,zuletzt:null};
 const sieger=j=>m.finished&&(m.winners?m.winners.includes(j):m.winner===j),basis=(x,j)=>({name:x.name,bot:x.bot!=null,zusatz:x.bot!=null?'Computer · Stufe '+x.bot:'',schnitt:null,aktiv:!m.finished&&j===i,sieger:sieger(j)});
 const wurf={name:p.name,bot:p.bot!=null,darts:cur.map(feld),aktionen:akt.slice(log.length-cur.length),summe:null,uebrig,hinweis:'',weg:null};
 const davor=(ende,mensch)=>{let e=ende;while(mensch&&e>0&&m.players[log[e-1].player].bot!=null)e--;if(e<1)return null;let k=e-1;const w=log[k].player;while(k>0&&log[k-1].player===w&&log[k-1].visitDart<log[k].visitDart)k--;return {name:m.players[w].name,visit:k,aktionen:akt.slice(k,e),darts:log.slice(k,e).map(feld),summe:null,bust:log[e-1].bust===true};};
 if(!m.visitDarts&&log.length&&!m.finished)o.zuletzt=davor(log.length,false);
 o.zuletztMensch=davor(m.finished?log.length:log.length-cur.length,true);
 if(fam==='atc'){
  const bull=variante==='standard'?'Bull':'DB',nenn=t=>t==null?'fertig':t===25?bull:(variante==='double'?'D':variante==='triple'?'T':'')+t;
  o.stand={standard:'Jeder Ring zählt, zum Schluss Bull',double:'Nur Doppel, zum Schluss Bull 50',triple:'Nur Triple, zum Schluss Bull 50'}[variante];
  o.spieler=m.players.map((x,j)=>({...basis(x,j),gross:nenn(E.ATC_TARGETS[x.targetIdx]),klein:x.targetIdx+' von 21 · '+x.darts+' Darts',balken:x.targetIdx/21}));
  wurf.ziel=nenn(E.ATC_TARGETS[p.targetIdx]);
 }else if(fam==='cricket'){
  const offen=x=>E.CRICKET_TARGETS.filter(t=>x.marks[t]<3).length,ohne=variante==='noscore';
  o.stand={standard:'15 bis 20 und Bull. Geschlossen mit drei Marken, danach Punkte.',tactics:'Der schließende Dart punktet nicht.',cutthroat:'Punkte gehen an die Gegner. Wenig ist gut.',noscore:'Wer zuerst alles schließt, gewinnt.'}[variante];
  o.spieler=m.players.map((x,j)=>({...basis(x,j),gross:ohne?7-offen(x):x.score,klein:ohne?'von 7 Feldern geschlossen':(variante==='cutthroat'?'Strafpunkte · ':'Punkte · ')+offen(x)+' Felder offen'}));
  o.marken=E.CRICKET_TARGETS.slice().sort((a,b)=>b-a).map(t=>({feld:t===25?'Bull':String(t),marken:m.players.map(x=>Math.min(3,x.marks[t])),tot:m.players.every(x=>x.marks[t]>=3)})).sort((a,b)=>(a.feld==='Bull')-(b.feld==='Bull'));
  wurf.hinweis=offen(p)?'Offen: '+E.CRICKET_TARGETS.filter(t=>p.marks[t]<3).sort((a,b)=>b-a).map(t=>t===25?'Bull':t).join(', '):'Alles geschlossen';
 }else if(fam==='killer'){
  o.stand='Eigenes Doppel macht zum Killer, danach kosten gegnerische Doppel ein Leben.';
  o.spieler=m.players.map((x,j)=>({...basis(x,j),gross:x.lives,einheit:x.lives===1?'Leben':'Leben',klein:'D'+x.number+' · '+(x.lives<1?'ausgeschieden':x.killer?'Killer':'noch kein Killer'),aus:x.lives<1,leben:x.lives}));
  wurf.ziel=p.killer?m.players.filter((x,j)=>j!==i&&x.lives>0).map(x=>'D'+x.number).join(' · '):'D'+p.number;wurf.hinweis=p.killer?'Gegner treffen':'Erst selbst Killer werden';
 }else if(fam==='shootout'){
  const rest=Math.min(uebrig,m.config.slots-p.attemptDarts);
  o.stand='10 Versuche · '+m.config.slots+' Darts je Versuch · Double-Out';
  o.spieler=m.players.map((x,j)=>({...basis(x,j),gross:x.rem,klein:x.results.filter(r=>r.ok).length+' geschafft · '+x.results.length+'/10 Versuche'}));
  Object.assign(wurf,{hinweis:'Versuch '+Math.min(10,p.attempt+1)+'/10 · noch '+(m.config.slots-p.attemptDarts)+' von '+m.config.slots+' Darts',uebrig:rest,weg:weg(p.rem,rest,'double')});
 }else if(fam==='party')party(m,o,wurf,basis);
 else{
  const ziel=a.game==='shanghai'?m.round+1:a.game==='halveit'?[15,16,17,18,19,20,25][m.round]:null,punkteListe=m.players.map(x=>x.score);
  o.stand='Runde '+Math.min(m.round+1,m.rounds)+' / '+m.rounds;
  o.spieler=m.players.map((x,j)=>({...basis(x,j),gross:x.score,klein:'Punkte'+(m.players.length>1?' · Platz '+rang(punkteListe,j):'')}));
  if(!m.finished){
   wurf.ziel=ziel===25?'Bull':ziel;wurf.summe=ziel==null?cur.reduce((n,d)=>n+d.num*d.mult,0):cur.filter(d=>d.num===ziel).reduce((n,d)=>n+d.num*d.mult,0);
   if(a.game==='halveit')wurf.hinweis=p.visit.hit?'Ziel getroffen, keine Halbierung':uebrig===1?'Letzter Dart: ohne Treffer bleiben '+Math.floor(p.score/2)+' von '+p.score:'Ohne Treffer wird halbiert';
   if(a.game==='shanghai'){const f=cur.filter(d=>d.num===ziel).map(d=>d.mult),fehlt=[1,2,3].filter(k=>!f.includes(k));wurf.hinweis=cur.length&&fehlt.length===uebrig?'Shanghai möglich: noch '+fehlt.map(k=>'SDT'[k-1]+ziel).join(' und '):'S, D und T der '+ziel+' in einer Aufnahme gewinnt sofort';}
  }
 }
 if(!m.finished)o.wurf=wurf;return o;
}
/** Was gerade gilt, für Übungen mit mehreren Teilen. */
function uebungsHinweis(s,r){
 if(s.mode!=='jdc-challenge'||r.done)return '';
 const teil='Teil '+r.teil+' von 3 · ';if(r.teil===2)return teil+(r.target==='DB'?'nur Bull 50 zählt, 100 Punkte':'ein Dart je Doppel, 50 Punkte je Treffer');
 const da=s.events.slice(r.darts-r.roundDarts).map(e=>M.field(e.hit)).filter(d=>d.segment===r.target).map(d=>d.multiplier),fehlt=[1,2,3].filter(k=>!da.includes(k));
 return teil+(fehlt.length<=3-r.roundDarts?(r.roundDarts?'noch ':'')+fehlt.map(k=>'SDT'[k-1]+r.target).join(', ').replace(/, (\S+)$/,' und $1')+': 100 Punkte extra':'jeder Treffer auf die '+r.target+' zählt');
}
/** Ergebnis: {art,titel,stand,fertig,spieler:[{name,gross,klein,schnitt,aktiv,sieger}],wurf:{name,darts,summe,uebrig,ziel,weg,hinweis},zuletzt,marken?} */
export function spielModell(a,{titel=null,name=''}={}){
 if(a.kind==='match'){const [m,akt]=mitAktionen(S.replay,a);return x01(a,m,{entwurf:(a.pendingVisit??[]).map(d=>d.hit),akt});}
 if(a.kind==='team'){const t=T.teamView(a);let akt=[];[,akt]=mitAktionen(T.replayTeam,a);return {...x01(a,t.match,{team:{thrower:t.thrower},akt}),titel:'Doppel · '+t.match.config.mode};}
 if(a.kind==='mode')return modus(a);
 const s=a.session,r=M.evaluate(s),n=s.events.length,ein=a.einwerfen,inAufnahme=r.done?0:n%3,rest=r.visitDartsLeft??Math.min(3-(r.roundDarts%3),s.config.darts-r.roundDarts),gesamt=s.config.limit??s.config.attempts??s.config.rounds??r.gesamtDarts??null,ist=s.config.limit||r.gesamtDarts?r.darts:s.config.attempts?r.attempts:r.round;
 const mass=M.uebungsMass(s,r);
 return {art:'training',titel:ein?'Einwerfen':titel??M.MODES[s.mode],lob:ein?null:M.lobText(M.trefferSerie(s)),stand:ein?'Diese Darts zählen nicht':gesamt?Math.min(ist,gesamt)+' von '+gesamt+(s.config.limit||r.gesamtDarts?' Darts':s.config.attempts?' Versuchen':' Aufnahmen'):r.darts+' Darts',fertig:!ein&&r.done,fortschritt:!ein&&gesamt?Math.min(1,ist/gesamt):null,
  spieler:[],training:ein?{ziel:null,art:'Geworfen',wert:r.darts,danach:M.uebungsName(ein.danach.mode,ein.danach.options)}:{ziel:r.rest??r.target??null,art:r.rest!=null?'Rest':r.target!=null?'Ziel':'Punkte',wert:r.rest??(r.target===25?'Bull':r.target)??r.score,score:r.score,einheit:r.scoreUnit??'Punkte',zaehler:mass.nenner?(mass.einheit==='%'?mass.zaehler+' von '+mass.nenner:(Math.round(10*mass.zaehler/mass.nenner)/10).toLocaleString('de-DE')+' Ø'):'–',darts:r.darts,runden:r.round,quote:mass.einheit==='%'&&mass.nenner?Math.round(100*mass.zaehler/mass.nenner):null,uebrig:s.config.limit||r.gesamtDarts?Math.max(0,gesamt-r.darts):null},
  wurf:r.done?null:{name,bot:false,darts:s.events.slice(n-inAufnahme).map(e=>e.hit),aktionen:s.events.slice(n-inAufnahme).map((_,i)=>n-inAufnahme+i),summe:null,uebrig:Number.isFinite(rest)?Math.max(1,rest):3-inAufnahme,hinweis:uebungsHinweis(s,r),weg:r.rest!=null?weg(r.rest,Number.isFinite(rest)&&rest>0?Math.min(3,rest):3,'double'):null},
  zuletzt:!r.done&&n&&!inAufnahme?{name,darts:s.events.slice(-3).map(e=>e.hit),summe:null}:null,
  zuletztMensch:n-inAufnahme>0?(()=>{const bis=n-inAufnahme,von=Math.max(0,bis-(bis%3||3));return {name,darts:s.events.slice(von,bis).map(e=>e.hit),aktionen:s.events.slice(von,bis).map((_,i)=>von+i),summe:null};})():null};
}
const fmt=n=>n==null?'–':(Math.round(n*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1});
export function spielHtml(o,{esc,ansicht='standard',status='',umschalter=true,schreibgeschuetzt=false}){
 const n=o.spieler.length,w=o.wurf,z=o.zuletzt;
 const schalter=umschalter?'<div class="ansicht-wahl" role="group" aria-label="Ansicht">'+ANSICHTEN.map(([k,t])=>'<button data-action="ansicht:'+k+'" aria-pressed="'+(k===ansicht)+'">'+t+'</button>').join('')+'</div>':'';
 const kopf='<div class="sp-kopf"><div><h1>'+esc(o.titel)+'</h1><p class="muted">'+esc(o.stand)+'</p></div>'+status+schalter+'</div>';
 const karte=x=>'<section class="card sp-spieler'+(x.aktiv?' active':'')+(x.aus?' aus':'')+(x.sieger?' sieger':'')+'"'+(x.aktiv?' aria-current="true"':'')+(x.stil?' data-stil="'+esc(x.stil)+'"':'')+'><div class="sp-name"><span class="sp-zeiger" aria-hidden="true">'+(x.aktiv?'▶':x.sieger?'★':'')+'</span><b title="'+esc(x.name)+'">'+esc(x.name)+'</b></div><div class="big">'+esc(x.gross)+'</div><small>'+esc(x.klein)+'</small>'+(x.leben!=null?'<div class="leben" aria-hidden="true">'+'●'.repeat(Math.max(0,x.leben))+'○'.repeat(Math.max(0,5-x.leben))+'</div>':'')+(x.balken!=null?'<div class="bar" aria-hidden="true"><span style="width:'+Math.round(100*x.balken)+'%"></span></div>':'')+'<div class="score-meta">'+(x.schnitt!=null?'Ø '+fmt(x.schnitt):o.art==='x01'?'Ø –':'')+(x.zusatz?(o.art==='x01'?' · ':'')+esc(x.zusatz):'')+'</div></section>';
 let mitte='';
 if(o.marken){const ZEICHEN=['','／','✕','⊗'],WORT=['keine Marke','eine Marke','zwei Marken','geschlossen'];
  mitte='<section class="card sp-marken"><table><thead><tr><th scope="col">Feld</th>'+o.spieler.map(x=>'<th scope="col" class="'+(x.aktiv?'accent':'')+'">'+esc(x.name)+'</th>').join('')+'</tr></thead><tbody>'+o.marken.map(r=>'<tr class="'+(r.tot?'tot':'')+'"><th scope="row">'+r.feld+'</th>'+r.marken.map((k,j)=>'<td class="m'+k+(o.spieler[j].aktiv?' an':'')+'"><span aria-label="'+WORT[k]+'">'+(ZEICHEN[k]||'·')+'</span></td>').join('')+'</tr>').join('')+'</tbody></table></section>';}
 if(o.training){const t=o.training;mitte='<section class="card sp-training"><div><small>'+esc(t.art)+'</small><div class="big accent">'+esc(t.wert)+'</div></div>'+(t.danach?'<div><small>Danach</small><div class="metric">'+esc(t.danach)+'</div></div>':'<div><small>Ergebnis</small><div class="metric">'+esc(t.zaehler)+'</div><small>'+esc(t.einheit)+' '+esc(t.score)+' · '+t.darts+' Darts</small></div>')+(t.quote!=null?'<div><small>Quote</small><div class="metric">'+t.quote+' %</div></div>':'')+(t.uebrig!=null?'<div><small>Noch</small><div class="metric">'+t.uebrig+'</div><small>'+(t.uebrig===1?'Dart':'Darts')+'</small></div>':'')+(o.fortschritt!=null?'<div class="bar" role="progressbar" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(100*o.fortschritt)+'"><span style="width:'+Math.round(100*o.fortschritt)+'%"></span></div>':'')+'</section>'+(o.lob?'<p class="sp-lob" role="status">'+esc(o.lob)+'</p>':'');}
 const klick=!schreibgeschuetzt;
 // Ein geworfener Dart ist ein Knopf: Antippen öffnet die Korrektur genau dieses Darts.
 const dartKnopf=(feld,akt,cls,wo)=>{const h=(feld==='MISS'||feld==='Fehl')&&akt!=null?o.aussen?.(akt)??feld:feld;return klick&&akt!=null?'<button type="button" class="'+cls+'" data-action="wk:'+akt+'" title="Korrigieren" aria-label="'+esc(wo+', '+(h==='MISS'||h==='Fehl'?'Fehlwurf':/^M\d/.test(h)?'Fehlwurf außen bei der '+h.slice(1):h)+', korrigieren')+'">'+esc(h)+'</button>':'<span class="'+cls+'">'+esc(h)+'</span>';};
 const zm=o.zuletztMensch,letzte=zm?'<div class="sp-letzte"><small>'+(o.training?'Davor':'Letzte Aufnahme '+esc(zm.name))+'</small><span class="chips klein">'+zm.darts.map((h,i)=>dartKnopf(h,zm.aktionen?.[i],'f','Letzte Aufnahme'+(zm.name?' von '+zm.name:'')+', Dart '+(i+1))).join('')+'</span>'+(zm.bust?'<b class="bust">BUST</b>':zm.summe!=null?'<b>'+zm.summe+'</b>':'')+'</div>':'';
 let wurf='';
 if(w){
  const plaetze=[0,1,2].map(i=>w.darts[i]?dartKnopf(w.darts[i],w.aktionen?.[i],'f'+(i===w.darts.length-1?' new':''),(w.name?w.name+', ':'')+'Dart '+(i+1)):'<span class="'+(i<w.darts.length+w.uebrig?'':'weg')+'">–</span>').join('');
  const route=w.weg?'<div class="sp-weg"><small>'+(w.weg.art==='finish'?'Checkout':'Vorbereitung')+'</small><div class="route">'+w.weg.darts.map(d=>'<b>'+esc(d)+'</b>').join(' <i>→</i> ')+'</div></div>':w.ziel!=null&&!o.training?'<div class="sp-weg"><small>Ziel</small><div class="route"><b>'+esc(w.ziel)+'</b></div></div>':'<div class="sp-weg"><small>Checkout</small><div class="route">–</div></div>';
  const vorher=z&&!(!z.bust&&zm&&zm.visit===z.visit&&zm.name===z.name)?(z.bust?'<b class="bust">BUST</b> '+esc(z.name)+': '+esc(z.darts.join(' · '))+'. Die Aufnahme zählt nicht.':'Letzte Aufnahme '+esc(z.name)+': '+esc(z.darts.join(' · '))+(z.summe!=null?' = <b>'+z.summe+'</b>':'')):'';
  wurf='<section class="card sp-wurf"><div class="sp-wer"><b>'+(o.training?'':esc(w.name)+' am Wurf')+'</b><span>'+(w.uebrig===1?'Noch 1 Dart':'Noch '+w.uebrig+' Darts')+'</span></div><div class="chips">'+plaetze+'</div><div class="sp-werte">'+(w.summe!=null?'<div><small>Aufnahme</small><div class="metric">'+w.summe+'</div></div>':'')+(o.marken||o.training&&!w.weg?'':route)+'</div><p class="sp-hinweis">'+(vorher||esc(w.hinweis)||'&nbsp;')+(vorher&&w.hinweis?'<br>'+esc(w.hinweis):'')+'</p>'+letzte+'</section>';
 }else if(o.fertig&&letzte)wurf='<section class="card sp-wurf sp-ende">'+letzte+'</section>';
 return kopf+'<div class="sp-stand" data-n="'+n+'">'+(n?'<div class="scoreboard" data-n="'+n+'">'+o.spieler.map(karte).join('')+'</div>':'')+mitte+wurf+'</div>'+(schreibgeschuetzt?'<p class="muted sp-nurlesen">Zuschaueransicht, nur Anzeige.</p>':'');
}

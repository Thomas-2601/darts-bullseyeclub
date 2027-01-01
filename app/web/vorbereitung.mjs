// Spielvorbereitung: erst das Spiel, dann mit wem, dann nur die Einstellungen, die dafür gelten.
// Es gibt genau eine aktive Konfiguration (sv) und einen Startknopf. Reine Daten und HTML, ohne Zugriff auf Speicher oder Seite.
import {GAMES} from './modes.mjs';
import {GEIST_WAHL,waehleGeist,WARTE_MAX} from './spielabend.mjs';
import * as E from '../engine/src/engine/index.js';

export const FAMILIEN=Object.freeze([
 ['x01','X01','Von 501 auf null',[['x01','X01']]],
 ['atc','Around the Clock','Alle Zahlen der Reihe nach',[['atc-standard','Jeder Ring'],['atc-double','Nur Doppel'],['atc-triple','Nur Triple']]],
 ['cricket','Cricket','Felder schließen und punkten',[['cricket-standard','Standard'],['cricket-cutthroat','Cut-Throat'],['cricket-noscore','No Score'],['cricket-tactics','Tactics']]],
 ['killer','Killer','Ab zwei Spielern',[['killer','Killer']]],
 ['highscore','High Score','Punkte sammeln',[['highscore','20 Runden'],['countup','8 Runden (Count Up)']]],
 ['halveit','Halve It','Ziel verfehlt, Punkte halb',[['halveit','Halve It']]],
 ['shanghai','Shanghai','Single, Doppel und Triple',[['shanghai','Shanghai']]],
 ['shootout170','170 Shootout','10 Finishversuche',[['shootout170','170 Shootout']]],
 ['team','Doppel','Zwei gegen zwei',[['team','Doppel']]],
 ['party','Partyspiele','Gotcha, Golf und mehr',[['gotcha','Gotcha'],['golf9','Golf, 9 Löcher'],['golf18','Golf, 18 Löcher'],['baseball','Baseball'],['bermuda','Bermuda']]]
]);
const GOLF='Loch 1 ist die 1, Loch 2 die 2 und so weiter. Doppel zählt 1 Schlag, Triple 2, Single 4, daneben 5. Der beste von drei Darts zählt, ein Doppel beendet das Loch. Wenigste Schläge gewinnen.';
export const PARTY_REGELN=Object.freeze({
 gotcha:'Von 0 auf genau 301. Triffst du genau den Stand eines Gegners, fällt er auf 0. Mehr als 301: Die Aufnahme zählt nicht.',
 golf9:GOLF,golf18:GOLF,
 baseball:'Neun Innings auf die Zahlen 1 bis 9. Single bringt 1 Run, Doppel 2, Triple 3. Bei Gleichstand geht es mit 10, 11 und so weiter weiter.',
 bermuda:'13 Runden: 12, 13, 14, jedes Doppel, 15, 16, 17, jedes Triple, 18, 19, 20, Bull, Bull 50. Ohne Treffer halbieren sich deine Punkte.'
});
const familieVon=spiel=>FAMILIEN.find(f=>f[3].some(v=>v[0]===spiel));
export const spielTitel=sv=>sv.spiel==='x01'?String(sv.mode):sv.spiel==='team'?'Doppel · '+sv.mode:GAMES[sv.spiel][0];
export const ARTEN=Object.freeze([
 ['adaptive','Empfohlener Gegner','Aus deinen Duellen'],['spar-equal','Auf Augenhöhe','Dein Average'],['spar-challenge','Anspruchsvoller','Dein Average +5'],['spar-hard','Stärker','Dein Average +10'],['stufe','Feste Stufe','Du wählst 1 bis 10']]);
export const STILE=Object.freeze({balanced:['Ausgewogen','Sammelt Punkte und trifft Doppel gleich sicher.'],scorer:['Scorer','Genauer beim Punktesammeln, unsicherer auf Doppel.'],doubles:['Doppel-Spezialist','Genauer auf Doppel, ungenauer beim Punktesammeln.'],consistent:['Konstant','Wirft gleichmäßig, mit wenigen Ausreißern.'],streaky:['Schwankende Tagesform','Starke und schwache Phasen wechseln sich ab.']});
const regelName={straight:'Straight',double:'Double',master:'Master'},START=['alternate','random','fixed','loser','winner'];
export const MAX_GEGNER=3,NAME_MAX=40;

const ganz=(v,l,sonst)=>l.includes(+v)?+v:sonst,aus=(v,l,sonst)=>l.includes(v)?v:sonst,signatur=d=>JSON.stringify([d.mode,d.start,d.end,d.legs,d.sets,d.starter]);
/** Gespeicherten Stand lesen. Unbekanntes fällt auf Vorgaben zurück, neue Standardregeln aus den Einstellungen gelten sofort. */
export function stand(db,alt=null){
 const d={mode:501,start:'straight',end:'double',legs:1,sets:1,starter:'alternate',...(db.matchDefaults??{})},s=alt&&typeof alt==='object'?alt:{},regeln=s.vorgabe===signatur(d)?s:{...d,danach:START.includes(d.starter)&&d.starter!=='random'?d.starter:'alternate',beginnt:d.starter==='random'?'random':'0'};
 const freunde=(Array.isArray(s.freunde)?s.freunde:zuletzt(db).filter((f,i,l)=>f.at||l.length===1).slice(0,1).map(f=>f.id)).filter((id,i,l)=>db.friends.some(f=>f.id===id)&&l.indexOf(id)===i).slice(0,MAX_GEGNER);
 const bots=(Array.isArray(s.bots)?s.bots:[]).filter(b=>b&&typeof b==='object').slice(0,MAX_GEGNER).map(b=>({art:aus(b.art,ARTEN.map(a=>a[0]),'stufe'),stufe:ganz(b.stufe,E.LEVELS.map(l=>l.id),3)}));
 return {v:1,vorgabe:signatur(d),spiel:s.spiel==='x01'||s.spiel==='team'||Object.hasOwn(GAMES,s.spiel??'')?s.spiel:'x01',wer:aus(s.wer,['allein','freunde','computer'],db.friends.length?'freunde':'computer'),freunde,bots:bots.length?bots:[{art:'adaptive',stufe:3}],misch:s.misch===true,stil:Object.hasOwn(STILE,s.stil??'')?s.stil:'balanced',
  mode:ganz(regeln.mode,E.X01_MODES,501),start:aus(regeln.start,Object.keys(regelName),'straight'),end:aus(regeln.end,Object.keys(regelName),'double'),legs:ganz(regeln.legs,[1,2,3,4,5],1),sets:ganz(regeln.sets,[1,2,3,4,5],1),beginnt:/^([0-3]|bull|random)$/.test(regeln.beginnt)?String(regeln.beginnt):'0',danach:aus(regeln.danach,['alternate','fixed','loser','winner'],'alternate'),
  bulloff:ganz(s.bulloff,[0,21,30,45],0),slots:ganz(s.slots,[3,6,9],9),geist:aus(s.geist,GEIST_WAHL.map(g=>g[0]),''),team:Array.isArray(s.team)&&s.team.length===3&&s.team.every(id=>db.friends.some(f=>f.id===id))?s.team:db.friends.slice(0,3).map(f=>f.id)};
}
/** Freunde, zuletzt Mitspielende zuerst, danach nach Namen. */
export function zuletzt(db){
 const at=new Map();for(const m of [...(db.matches??[]),...(db.modeMatches??[]),...(db.teamMatches??[])])for(const id of m.playerIds??[])if(!at.has(id)||at.get(id)<m.date)at.set(id,m.date);
 return db.friends.map(f=>({...f,at:at.get(f.id)??null})).sort((a,b)=>(b.at??'').localeCompare(a.at??'')||a.name.localeCompare(b.name,'de'));
}
const x01=sv=>sv.spiel==='x01',standard501=sv=>sv.mode===501&&sv.start==='straight'&&sv.end==='double';
const mitBots=sv=>sv.wer==='computer'||sv.wer==='freunde'&&sv.misch,mitFreunden=sv=>sv.wer==='freunde'||sv.wer==='computer'&&sv.misch;
/** Gegner in Wurfreihenfolge. Außerhalb von X01 und in gemischten Runden gilt immer die feste Stufe. */
export function gegner(sv,db){
 if(sv.spiel==='team')return [];
 const f=mitFreunden(sv)?sv.freunde.map(id=>({art:'freund',id,name:db.friends.find(x=>x.id===id)?.name??''})):[],b=mitBots(sv)?sv.bots.map((x,i)=>({art:x01(sv)&&sv.wer==='computer'&&i===0?x.art:'stufe',stufe:x.stufe,bot:true,name:E.LEVELS.find(l=>l.id===x.stufe).name})):[];
 return (sv.wer==='freunde'?[...f,...b]:[...b,...f]).slice(0,MAX_GEGNER);
}
/** Passt alles zusammen? Hinweise stehen vor dem Start da, samt Knopf, der sie behebt. */
export function pruefe(sv,db){
 const g=gegner(sv,db),fehler=(text,...hilfe)=>({ok:false,text,hilfe});
 if(sv.spiel==='team'){if(db.friends.length<3)return fehler('Für ein Doppel brauchst du drei Freunde. '+(db.friends.length?'Es '+(3-db.friends.length===1?'fehlt noch einer':'fehlen noch zwei')+'.':'Leg sie unten an.')+' Computer spielen im Doppel nicht mit.');
  return new Set(sv.team).size===3?{ok:true}:fehler('Wähle drei verschiedene Mitspieler.');}
 if(sv.wer==='freunde'&&!sv.freunde.length)return fehler(db.friends.length?'Wähle mindestens einen Freund.':'Noch kein Freund angelegt. Trag unten einen Namen ein.');
 if((sv.spiel==='killer'||sv.spiel==='gotcha')&&!g.length)return fehler(GAMES[sv.spiel][0]+' braucht mindestens zwei Spieler.',['wer:freunde','Mit Freunden'],['wer:computer','Gegen den Computer']);
 const persoenlich=g.find(x=>x.bot&&x.art!=='stufe');
 if(persoenlich&&g.length>1)return fehler('„'+ARTEN.find(a=>a[0]===persoenlich.art)[1]+'“ gibt es nur im Duell zu zweit.',['art:stufe','Feste Stufe nehmen']);
 if(persoenlich&&!standard501(sv))return fehler('„'+ARTEN.find(a=>a[0]===persoenlich.art)[1]+'“ gibt es nur bei 501 mit Straight-In und Double-Out. Dafür liegen Vergleichswerte vor.',['passend','Auf 501 Double-Out stellen'],['art:stufe','Feste Stufe nehmen']);
 return {ok:true};
}
/** Eine Änderung. Gültige Eingaben bleiben erhalten, auch wenn sie gerade nicht sichtbar sind. */
export function aendere(sv,was,wert,db){
 const n={...sv},platz=MAX_GEGNER-gegner(sv,db).length;
 if(was==='familie'){const f=FAMILIEN.find(x=>x[0]===wert);if(!f)throw Error('Unbekanntes Spiel');if(familieVon(sv.spiel)!==f)n.spiel=f[3][0][0];}
 else if(was==='spiel'){if(!familieVon(wert))throw Error('Unbekanntes Spiel');n.spiel=wert;}
 else if(was==='wer'){if(!['allein','freunde','computer'].includes(wert))throw Error('Unbekannte Auswahl');n.wer=wert;n.misch=false;}
 else if(was==='freund'){if(sv.freunde.includes(wert))n.freunde=sv.freunde.filter(x=>x!==wert);else{if(!db.friends.some(f=>f.id===wert))throw Error('Freund fehlt');if(platz<1)throw Error('Höchstens vier Spieler. Nimm zuerst jemanden heraus.');n.freunde=[...sv.freunde,wert];}if(sv.wer==='computer'&&!n.freunde.length)n.misch=false;}
 else if(was==='misch'){n.misch=!sv.misch;if(n.misch){if(platz<1)throw Error('Höchstens vier Spieler. Nimm zuerst jemanden heraus.');if(sv.wer==='freunde')n.bots=sv.bots.slice(0,1);else n.freunde=sv.freunde.slice(0,platz);}}
 else if(was==='bot+'){if(platz<1)throw Error('Höchstens vier Spieler. Nimm zuerst jemanden heraus.');n.bots=[...sv.bots,{art:'stufe',stufe:sv.bots.at(-1).stufe}];}
 else if(was==='bot-'){n.bots=sv.bots.filter((_,i)=>i!==+wert);if(!n.bots.length){n.bots=[{art:'stufe',stufe:3}];if(sv.wer==='freunde')n.misch=false;}}
 else if(was==='art'){if(!ARTEN.some(a=>a[0]===wert))throw Error('Unbekannter Gegner');n.bots=sv.bots.map((b,i)=>i?b:{...b,art:wert});}
 else if(was==='passend'){Object.assign(n,{mode:501,start:'straight',end:'double'});}
 else if(/^stufe[0-2]$/.test(was))n.bots=sv.bots.map((b,i)=>i===+was[5]?{...b,stufe:+wert}:b);
 else if(/^team[0-2]$/.test(was)){n.team=sv.team.slice();const i=+was[4],j=n.team.indexOf(wert);if(j>=0)n.team[j]=n.team[i];n.team[i]=wert;}
 else if(['mode','legs','sets','bulloff','slots'].includes(was))n[was]=+wert;
 else if(['start','end','stil','beginnt','danach','geist'].includes(was))n[was]=wert;
 else throw Error('Unbekannte Einstellung');
 if(/^\d$/.test(n.beginnt)&&+n.beginnt>gegner(n,db).length)n.beginnt='0';
 return stand(db,n);
}
/** Werte des Formulars, wie sie die Startlogik erwartet. */
export function werte(sv,db){
 if(sv.spiel==='team')return {partner:sv.team[0],opponentA:sv.team[1],opponentB:sv.team[2],mode:sv.mode,legs:sv.legs};
 const g=gegner(sv,db).map(x=>x.bot?x.art==='stufe'?'bot:'+x.stufe:x.art:'friend:'+x.id),o={opponent:g[0]??'solo',opponent2:g[1]??'solo',opponent3:g[2]??'solo'};
 if(!x01(sv))return {game:sv.spiel,slots:sv.slots,botType:sv.stil,...o};
 const wahl=/^\d$/.test(sv.beginnt);return {...o,mode:sv.mode,start:sv.start,end:sv.end,legs:sv.legs,sets:sv.sets,starter:wahl||!g.length?sv.danach:sv.beginnt,first:wahl&&g.length?sv.beginnt:0,bulloff:sv.bulloff,x01BotType:sv.stil,...(sv.geist&&!g.length?{geist:sv.geist}:{})};
}

/** ctx: esc, btn, choices, empfehlung (P.botRecommendation), spar (SC.sparringCenter), referenz(stil) → [{level,average}], quelle (Text), estimate, suche, neu */
export function ansicht(sv,db,ctx){
 const {esc}=ctx,g=gegner(sv,db),p=pruefe(sv,db),fam=familieVon(sv.spiel),ich=db.profile.name,zahl=(n,k=1)=>n==null?'–':n.toFixed(k).replace('.',',');
 const knopf=(akt,an,inhalt,cls='',attr='')=>'<button type="button" data-action="vb:'+esc(akt)+'" class="'+cls+(an?' selected':'')+'" aria-pressed="'+an+'" '+attr+'>'+inhalt+'</button>';
 const wahl=(k,l,o,v,nr='')=>'<label>'+l+'<select data-vb="'+k+nr+'">'+ctx.choices(o,v)+'</select></label>',reihe=n=>Array.from({length:n},(_,i)=>[i+1,i+1]),block=(titel,html,cls='')=>'<section class="vb-block '+cls+'"><h2>'+titel+'</h2>'+html+'</section>';
 const spiele='<div class="vb-spiele" role="group" aria-label="Spiel">'+FAMILIEN.map(f=>knopf('familie:'+f[0],f===fam,'<b>'+(f[0]==='x01'&&f===fam?'X01 · '+sv.mode:f[1])+'</b><small>'+f[2]+'</small>')).join('')+'</div>'+(fam[3].length>1?'<div class="vb-segment" role="group" aria-label="Variante">'+fam[3].map(([k,t])=>knopf('spiel:'+k,k===sv.spiel,t)).join('')+'</div>':'')+(PARTY_REGELN[sv.spiel]?'<p class="vb-grund">'+PARTY_REGELN[sv.spiel]+'</p>':'');
 const liste=zuletzt(db),such=(ctx.suche??'').trim().toLocaleLowerCase('de'),gezeigt=liste.filter(f=>!such||sv.freunde.includes(f.id)||f.name.toLocaleLowerCase('de').includes(such)),voll=g.length>=MAX_GEGNER;
 const mix=(t)=>voll&&!sv.misch?'':ctx.btn('vb:misch',t,'quiet');
 const neuFeld='<input id="vb-neu" aria-label="Neuer Freund" maxlength="'+NAME_MAX+'" autocomplete="off" placeholder="Neuer Freund: Name" value="'+esc(ctx.neu??'')+'">'+ctx.btn('vb-anlegen','Anlegen'),neuerFreund='<div class="vb-zeile">'+neuFeld+'</div>';
 const freunde='<div class="vb-freunde"><div class="vb-chips" role="group" aria-label="Freunde">'+(liste.length>6?'<input id="vb-suche" type="search" aria-label="Freund suchen" placeholder="Freund suchen" autocomplete="off" value="'+esc(ctx.suche??'')+'">':'')+gezeigt.map(f=>{const an=sv.freunde.includes(f.id);return knopf('freund:'+f.id,an,'<b>'+esc(f.name)+'</b>'+(f.at?'<small>zuletzt '+f.at.slice(8,10)+'.'+f.at.slice(5,7)+'.</small>':''),'vb-chip','title="'+esc(f.name)+'"'+(voll&&!an?' disabled':''));}).join('')+(gezeigt.length||!such?'':'<span class="muted">Niemand gefunden.</span>')+'</div><div class="vb-zeile">'+neuFeld+(sv.wer==='freunde'?mix(sv.misch?'Ohne Computer':'Computer dazunehmen'):'')+'</div></div>';
 const b0=sv.bots[0],persoenlich=x01(sv)&&sv.wer==='computer',art=persoenlich?b0.art:'stufe',passt=g.length<=1&&standard501(sv);
 const stufeWahl=(b,i)=>'<div class="vb-stufen" role="group" aria-label="Stufe">'+E.LEVELS.map(l=>knopf('stufe'+i+':'+l.id,l.id===b.stufe,String(l.id),'','aria-label="Stufe '+l.id+', '+l.name+'" title="'+l.name+'"')).join('')+'<span>'+esc(E.LEVELS.find(l=>l.id===b.stufe).name)+'</span></div>';
 function gegnerInfo(){
  const spar=ctx.spar,rec=art.startsWith('spar-')?spar.recommendations.find(r=>r.challenge===art.slice(5)):null,stufe=rec?rec.selected.level:art==='adaptive'?ctx.empfehlung.level:b0.stufe,ref=ctx.referenz(sv.stil).find(r=>r.level===stufe),r=spar.recent;
  const zuWenig=spar.source==='estimate',daten=r.matches+' eigene 501-Matches, '+r.darts+' Darts an '+r.days+(r.days===1?' Tag':' Tagen')+' in den letzten 30 Tagen';
  const grund=art==='stufe'?'Du hast die Stufe selbst gewählt.':art==='adaptive'?/^zu wenige/i.test(ctx.empfehlung.reason)?'<b>Einstiegsschätzung.</b> Für eine Empfehlung aus deinen Duellen fehlen noch Daten: Nötig sind 3 Matches 501 Double-Out gegen den Computer mit zusammen 30 Aufnahmen.':'Empfehlung aus deinen letzten Duellen gegen den Computer: '+esc(ctx.empfehlung.reason)+'.':zuWenig?'<b>Einstiegsschätzung.</b> Es gibt noch zu wenige Daten von dir: '+daten+'. Nötig sind 3 Matches, 90 Darts und 2 Tage. Bis dahin zählt dein geschätzter Average.':'Grundlage: dein Average '+zahl(spar.base)+' aus den letzten '+(spar.source==='30d'?'30':'90')+' Tagen.';
  return '<div class="vb-gegner"><div><b>Stufe '+stufe+' · '+esc(E.LEVELS.find(l=>l.id===stufe).name)+'</b><span>'+esc(STILE[sv.stil][0])+'. '+esc(STILE[sv.stil][1])+'</span></div>'+(x01(sv)?'<div><b>Ø '+zahl(ref?.average)+'</b><span>simuliert, im Mittel vieler Legs</span></div>':'')+'</div><p class="vb-grund">'+grund+'</p>'+(rec?.outside?'<p class="vb-grund">Dein Ziel-Average '+zahl(rec.target)+' liegt außerhalb der zehn Stufen. Gewählt ist die nächste.</p>':'');
 }
 const computer='<div class="vb-computer">'+(persoenlich?'<div class="vb-arten" role="group" aria-label="Gegner">'+ARTEN.map(([k,t,s])=>knopf('art:'+k,art===k,'<b>'+t+'</b><small>'+s+'</small>','',k!=='stufe'&&!passt&&art!==k?'disabled title="Nur im Duell mit 501 Straight-In und Double-Out"':'')).join('')+'</div>':'')+
  (art==='stufe'?sv.bots.map((b,i)=>'<div class="vb-bot">'+(sv.bots.length>1?'<span>Computer '+(i+1)+'</span>':'')+stufeWahl(b,i)+(sv.bots.length>1?ctx.btn('vb:bot-:'+i,'Entfernen','quiet'):'')+'</div>').join(''):sv.bots.slice(1).map((b,i)=>'<div class="vb-bot"><span>Computer '+(i+2)+'</span>'+stufeWahl(b,i+1)+ctx.btn('vb:bot-:'+(i+1),'Entfernen','quiet')+'</div>').join(''))+
  '<div class="vb-zeile">'+wahl('stil','Spielstil',Object.entries(STILE).map(([k,v])=>[k,v[0]]),sv.stil)+(art.startsWith('spar-')&&ctx.spar.source==='estimate'?'<label>Dein geschätzter Average<input data-vb="estimate" type="number" min="10" max="150" step="1" value="'+esc(ctx.estimate)+'"></label>':'')+(voll?'':ctx.btn('vb:bot+','Weiterer Computer','quiet'))+(sv.wer==='computer'?mix(sv.misch?'Ohne Freunde':'Freunde dazunehmen'):'')+'</div>'+gegnerInfo()+
  '<details class="vb-mehr"><summary>Was ist simuliert, was ist gemessen?</summary><p>Der Computer wirft jeden Dart einzeln: Streuung um das Ziel, Nachbarfelder, Fehlwürfe und Tagesform. '+(x01(sv)?'Sein Average ist der Mittelwert aus 10.000 simulierten 501-Legs. In einem einzelnen Match kann er deutlich darüber oder darunter liegen. ':'')+'Die Stufe bleibt im ganzen Match gleich. Gemessen sind nur deine eigenen Matches.</p><p>Einen Gegner mit genauem Ziel-Average stellst du im Sparringscenter ein.</p>'+ctx.btn('vb-sparring','Feine Zielstärke im Sparringscenter')+'</details></div>';
 // Früheres Leg: nur allein und X01, nur mit eigenen gewonnenen Legs gleicher Regeln
 const legs=ctx.legs??[],tag=l=>l.datum.slice(8,10)+'.'+l.datum.slice(5,7)+'.'+l.datum.slice(0,4),gegnerLeg=x01(sv)&&!g.length?waehleGeist(legs,sv.geist):null;
 const frueher=!x01(sv)||sv.wer!=='allein'?'':'<h3>Gegen ein früheres Leg von dir</h3>'+(legs.length?'<div class="vb-segment" role="group" aria-label="Früheres Leg">'+knopf('geist:',!gegnerLeg,'Ohne')+GEIST_WAHL.map(([k,t])=>{const l=waehleGeist(legs,k);return l?knopf('geist:'+k,!!gegnerLeg&&sv.geist===k,t+' · '+l.darts+' Darts','','title="Vom '+tag(l)+'"'):'';}).join('')+'</div><p class="vb-grund">'+(gegnerLeg?'Dein Leg vom '+tag(gegnerLeg)+' läuft mit. Nach jeder Aufnahme siehst du, ob du vorn liegst. Gespeichert wird ein normales Spiel allein.':'Aus '+legs.length+(legs.length===1?' eigenen gewonnenen Leg':' eigenen gewonnenen Legs')+' mit diesen Regeln.')+'</p>':'<p class="vb-grund">Sobald du ein Leg mit diesen Regeln gewonnen hast, kannst du dagegen antreten.</p>');
 // Warteliste: nur mit Freunden und ohne Computer
 const w=ctx.warte,person=id=>id===db.profile.id?ich:db.friends.find(f=>f.id===id)?.name??'–',wartet=w?w.leute.filter(id=>id!==db.profile.id&&!sv.freunde.includes(id)):[],frei=w&&w.leute.length<WARTE_MAX?liste.filter(f=>!sv.freunde.includes(f.id)&&!w.leute.includes(f.id)):[],wk=(akt,t,cls='quiet',attr='')=>ctx.btn('warte:'+akt,t,cls,'type="button" '+attr);
 const warteliste=!w||sv.wer!=='freunde'||sv.misch||sv.spiel==='team'||!(wartet.length||frei.length)?'':'<details class="vb-mehr warteliste"'+(wartet.length?' open':'')+'><summary>Warteliste'+(wartet.length?' ('+wartet.length+')':'')+'</summary><p class="muted">Für Abende mit mehr Leuten als Plätzen. Nach jedem Spiel steht da, wer als Nächstes dran ist.</p>'+(wartet.length?'<ol>'+wartet.map((id,i)=>'<li><span>'+esc(person(id))+'</span>'+(i?wk('hoch:'+id,'Nach vorn','quiet','aria-label="'+esc(person(id))+' nach vorn"'):'')+wk('weg:'+id,'Entfernen','quiet','aria-label="'+esc(person(id))+' von der Warteliste nehmen"')+'</li>').join('')+'</ol><div class="vb-segment" role="group" aria-label="Wer wechselt">'+[['gewinner','Gewinner bleibt'],['alle','Alle wechseln']].map(([k,t])=>'<button type="button" data-action="warte:regel:'+k+'" class="'+(w.regel===k?'selected':'')+'" aria-pressed="'+(w.regel===k)+'">'+t+'</button>').join('')+'</div>'+wk('leer','Liste leeren'):'')+(frei.length?'<div class="vb-chips" role="group" aria-label="Auf die Warteliste">'+frei.map(f=>wk('dazu:'+f.id,f.name+' wartet')).join('')+'</div>':'')+'</details>';
 const mitWem=sv.spiel==='team'?block('Mit wem?',(db.friends.length>=3?'<div class="vb-felder">'+[['0','Dein Partner'],['1','Gegner 1'],['2','Gegner 2']].map(([i,t])=>wahl('team',t,liste.map(f=>[f.id,f.name]),sv.team[i],i)).join('')+'</div>':'')+neuerFreund):
  block('Mit wem?','<div class="vb-segment gross" role="group" aria-label="Mit wem">'+[['allein','Allein'],['freunde','Mit Freunden'],['computer','Gegen den Computer']].map(([k,t])=>knopf('wer:'+k,sv.wer===k,t)).join('')+'</div>'+(sv.wer==='allein'?frueher:sv.wer==='freunde'?freunde+(sv.misch?'<h3>Computer</h3>'+computer:'')+warteliste:computer+(sv.misch?'<h3>Freunde</h3>'+freunde:'')));
 const anwurf=g.length?wahl('beginnt','Wer beginnt',[['0',ich+' (du)'],...g.map((x,i)=>[String(i+1),x.bot?'Computer'+(g.filter(y=>y.bot).length>1?' '+(g.slice(0,i+1).filter(y=>y.bot).length):''):x.name]),['bull','Ausbullen'],['random','Zufall']],sv.beginnt):'';
 const regeln=x01(sv)?block('Regeln','<div class="vb-felder sechs">'+wahl('mode','Startpunkte',E.X01_MODES.map(x=>[x,x]),sv.mode)+wahl('start','In-Regel',Object.entries(regelName),sv.start)+wahl('end','Out-Regel',Object.entries(regelName),sv.end)+wahl('legs','Gewinnlegs',reihe(5),sv.legs)+wahl('sets','Gewinnsets',reihe(5),sv.sets)+anwurf+'</div><details class="vb-mehr"'+(sv.bulloff||sv.danach!=='alternate'?' open':'')+'><summary>Weitere Einstellungen</summary><div class="vb-felder">'+(g.length&&sv.beginnt!=='random'&&sv.beginnt!=='bull'?wahl('danach','Anwurf in den nächsten Legs',[['alternate','Wechselnd'],['fixed','Immer gleich'],['loser','Verlierer beginnt'],['winner','Gewinner beginnt']],sv.danach):'')+wahl('bulloff','Ausbullen im Leg',[[0,'Aus'],[21,'Nach mehr als 20 Darts'],[30,'Nach 30 Darts'],[45,'Nach 45 Darts']],sv.bulloff)+'</div></details>'):
  sv.spiel==='team'?block('Regeln','<div class="vb-felder">'+wahl('mode','Startpunkte',E.X01_MODES.map(x=>[x,x]),sv.mode)+wahl('legs','Gewinnlegs',reihe(5),sv.legs)+'</div><p class="muted">Straight-In und Double-Out. Dein Team beginnt.</p>'):
  sv.spiel==='shootout170'?block('Regeln','<div class="vb-felder">'+wahl('slots','Darts je Versuch',[[3,'3 Darts'],[6,'6 Darts'],[9,'9 Darts']],sv.slots)+'</div>'):'';
 const name=x=>x.bot?'Computer · '+(x.art==='stufe'?'Stufe '+x.stufe:ARTEN.find(a=>a[0]===x.art)[1]):x.name,tn=id=>db.friends.find(f=>f.id===id)?.name??'–';
 const mitspieler=sv.spiel==='team'?[ich+' und '+tn(sv.team[0]),tn(sv.team[1])+' und '+tn(sv.team[2])]:[ich,...g.map(name)];
 const beginn=sv.spiel==='team'?'Dein Team':!g.length||!x01(sv)?'Du':sv.beginnt==='bull'?'Ausbullen':sv.beginnt==='random'?'Zufall':+sv.beginnt?name(g[+sv.beginnt-1]):'Du';
 const laenge=(sv.legs===1?'1 Leg':sv.legs+' Legs')+(sv.spiel==='x01'&&sv.sets>1?' je Satz, '+sv.sets+' Sätze':' zum Sieg');
 const quelle='<span id="vb-quelle">'+esc(ctx.quelle)+'</span>';
 const zeilen=[['Spieler','<ol>'+mitspieler.map(m=>'<li title="'+esc(m)+'">'+esc(m)+'</li>').join('')+'</ol>'],...(x01(sv)||sv.spiel==='team'?[['Regeln',(x01(sv)?regelName[sv.start]+'-In, '+regelName[sv.end]+'-Out':'Straight-In, Double-Out')],['Länge',laenge]]:sv.spiel==='shootout170'?[['Regeln','10 Versuche mit je '+sv.slots+' Darts']]:[]),...(g.length||sv.spiel==='team'?[['Es beginnt',esc(beginn)]]:[]),...(gegnerLeg?[['Früheres Leg',gegnerLeg.darts+' Darts, '+tag(gegnerLeg)]]:[]),...(warteliste&&wartet.length?[['Es warten',wartet.map(id=>esc(person(id))).join(', ')]]:[]),['Würfe über',quelle]];
 const v=werte(sv,db),form=sv.spiel==='team'?'team-form':x01(sv)?'match-form':'mode-form';
 const start='<form id="'+form+'" class="vb-start">'+Object.entries(v).map(([k,x])=>'<input type="hidden" name="'+k+'" value="'+esc(x)+'">').join('')+(x01(sv)&&g.some(x=>x.art?.startsWith?.('spar-'))?'<input type="hidden" name="sparEstimate" value="'+esc(ctx.estimate)+'">':'')+'<small>Du startest</small><h2 id="vb-titel">'+esc(spielTitel(sv))+'</h2><dl>'+zeilen.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>'+
  (p.ok?'':'<div class="vb-fehler" role="alert"><p>'+esc(p.text)+'</p>'+(p.hilfe.length?'<div class="row">'+p.hilfe.map(([a,t])=>ctx.btn('vb:'+a,t,'','type="button"')).join('')+'</div>':'')+'</div>')+'<button class="primary full vb-los" type="submit"'+(p.ok?'':' disabled')+'>'+esc(sv.spiel==='team'?'Doppel':spielTitel(sv))+' starten</button></form>';
 return '<div class="vb"><div class="vb-links">'+block('Was spielst du?',spiele)+mitWem+regeln+'</div>'+start+'</div>';
}

// Darstellung für Coach, Übungskarten und Trainingsplan. Nur Anzeige: Zahlen kommen fertig aus training-evidence und training-plan-dynamik.
import {trefferbild,auftragText,fehltAuftrag,ZUSATZMESSUNG,FOKUS,wertText,fehltText,ZWECK_TEXT,MASS_BESCHREIBUNG,MODES,shiftDay} from '../modules/src/index.mjs';
const WT=['So','Mo','Di','Mi','Do','Fr','Sa'];
export const tagText=(d,heute)=>d===heute?'heute':d===shiftDay(heute,1)?'morgen':WT[new Date(d+'T00:00:00Z').getUTCDay()]+' '+d.slice(8)+'.'+d.slice(5,7)+'.';
const z=(n,d=1)=>n==null?'–':(Math.round(n*10**d)/10**d).toLocaleString('de-DE'),vz=(n,d=1)=>n==null?'–':(n>0?'+':n<0?'−':'±')+z(Math.abs(n),d);
export const aufgabeText=(b)=>{const o=b.options??{},t=o.target;return t!=null?(typeof t==='number'?'Zahl '+t:t==='DB'?'Bull':t)+(o.limit?' · '+o.limit+' Darts':''):o.min!=null?(o.min===o.max?'Rest '+o.min:'Rest '+o.min+' bis '+o.max)+' · '+o.attempts+' Versuche':o.threshold?o.threshold+'+ je Aufnahme · '+o.rounds+' Aufnahmen':o.rounds?o.rounds+' Aufnahmen':o.limit?o.limit+' Darts':'';};
export function coachAnsicht({esc,btn,card}){
 const klasse={verbessert:'ok',verschlechtert:'bad'};
 function verlauf(u){
  const l=u.verlauf;if(l.length<2)return '';const w=l.map(p=>p.wert),max=Math.max(...w,u.zielwert??0,1),x=i=>4+i*(192/(l.length-1)),y=v=>40-v/max*34;
  return '<svg class="mini-verlauf" preserveAspectRatio="xMinYMid meet" viewBox="0 0 200 44" role="img" aria-label="Verlauf der letzten '+l.length+' Einheiten, zuletzt '+esc(wertText(u,w.at(-1)))+'">'+(u.zielwert?'<line x1="0" x2="200" y1="'+y(u.zielwert)+'" y2="'+y(u.zielwert)+'" class="ziel"/>':'')+'<polyline points="'+w.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')+'"/>'+l.map((p,i)=>'<circle cx="'+x(i).toFixed(1)+'" cy="'+y(p.wert).toFixed(1)+'" r="2.6"><title>'+esc(p.day+': '+wertText(u,p.wert)+' ('+p.zaehler+' von '+p.nenner+')')+'</title></circle>').join('')+'</svg>';
 }
 function kennzahlen(u){
  const a=u.aktuell,r=u.raum,t=u.trend;
  const haupt=u.einheit==='%'?['<b>'+a.zaehler+' von '+a.nenner+'</b>',wertText(u,a.wert)]:['<b>'+wertText(u,a.wert)+'</b>',a.nenner+' Darts'];
  const raum=r.status==='nicht-anwendbar'?['<b>–</b>','Nicht anwendbar']:r.status==='fehlt'?['<b>–</b>','Position fehlt']:['<b>'+z(r.radius,0)+' mm</b>',r.n+' von '+r.von+' Positionen'+(r.versatz?' · Zentrum '+(r.versatz.richtung==='mittig'?'mittig':z(r.versatz.abstand,0)+' mm '+r.versatz.richtung):'')+(r.status==='wenig'?' · noch wenig Daten':'')];
  const tr=t.differenz==null?['<b>–</b>',t.text]:['<b class="'+(klasse[t.status]??'')+'">'+vz(t.differenz)+'</b>',(u.einheit==='%'?'Prozentpunkte · ':'')+t.text+' · '+u.vorher.zaehler*(u.einheit==='%'?1:0)+(u.einheit==='%'?' von '+u.vorher.nenner+' davor':'')];
  if(u.einheit!=='%'&&t.differenz!=null)tr[1]=t.text+' · davor '+wertText(u,u.vorher.wert);
  return '<div class="kz">'+[[u.einheit==='%'?'Trefferquote':'Ergebnis',...haupt],['Streuung',...raum],['Trend',...tr]].map(([l,w,s])=>'<div><small>'+l+'</small>'+w+'<small>'+esc(s)+'</small></div>').join('')+'</div>';
 }
 // Trefferbild in Worten. Ohne Zielpunkt oder ohne Positionen bleibt es bei der Trefferquote.
 function befund(u){
  if(u.raum.status==='nicht-anwendbar')return '';const b=trefferbild(u);if(b.art==='ohne-ziel')return '';
  const weiter=b.art==='widerspruch'||b.art==='unentschieden'?' '+ZUSATZMESSUNG:['mitte','streuung'].includes(b.art)&&!u.bestaetigt?u.massstab?' Ein persönlicher Auftrag entsteht, sobald eine weitere Einheit den Rückstand bestätigt.':' Mit einem eigenen Ziel für diese Übung kann daraus ein persönlicher Auftrag werden.':'';
  return '<details class="befund"'+(b.art==='unzureichend'?'':' open')+'><summary>Was sagt das Trefferbild?</summary><p>'+esc(b.text+weiter)+'</p></details>';
 }
 const WERT={abstand:['Gruppenmitte zum Ziel','mm'],radius:['Streuung','mm'],quote:['Trefferquote','%']};
 const reihe=a=>[FOKUS[a.art].wert,...['abstand','radius','quote'].filter(k=>k!==FOKUS[a.art].wert)];
 const vergleich=(a,v)=>'<div class="scroll"><table class="auftrag-werte"><tr><th>Kennzahl</th><th>Start</th><th>Jetzt</th></tr>'+reihe(a).map((k,i)=>'<tr'+(i?'':' class="haupt"')+'><td>'+WERT[k][0]+(i?'':' <small>(entscheidet)</small>')+'</td><td>'+z(v[k].vorher)+' '+WERT[k][1]+'</td><td>'+(v[k].jetzt==null?'–':z(v[k].jetzt)+' '+WERT[k][1])+'</td></tr>').join('')+'</table></div>';
 const datum=d=>d.slice(8)+'.'+d.slice(5,7)+'.'+d.slice(0,4);
 function auftragKarte(s,{block=null,tempo}){
  const a=s.auftrag,t=auftragText({...a,ausgang:s.ausgang},{dartsProMinute:tempo.dartsProMinute,...(block?.options?.limit?{darts:block.options.limit}:{})}),neu=s.status==='unvergleichbar'||s.status==='veraltet';
  return card('Dein aktueller Schwerpunkt','<div class="auftrag"><div class="auftrag-ziel"><b>'+esc(a.titel==='DB'?'Bull':a.titel)+'</b><small>'+esc(t.kennzahl)+'</small></div><div><h3>Was fällt auf?</h3><p>'+esc(t.treffer)+'. '+esc(t.beobachtung)+'</p><h3>Deine nächste Aufgabe</h3><p>'+esc(neu?s.text+' Wirf dafür an drei Tagen je 30 Darts auf '+a.titel+'.':t.aufgabe)+'</p></div></div>'+
   '<div class="kz"><div><small>Umfang</small><b>'+t.darts+' Darts</b><small>etwa '+t.minuten+' min</small></div><div><small>Startwert</small><b>'+esc(t.ausgangswert)+'</b><small>'+esc(t.kennzahl)+'</small></div><div><small>Kontrolle</small><b>'+esc(s.heute>=a.kontrolle?'jetzt':datum(a.kontrolle).slice(0,6))+'</b><small>'+esc(s.genug?'genug Daten':'noch '+fehltAuftrag(s.fehlt))+'</small></div></div>'+
   '<div class="row">'+(block?btn('plan-start:'+block.id,'Auftrag starten · '+t.darts+' Darts','primary gross'):btn('auftrag-start:'+a.id,'Auftrag starten · '+t.darts+' Darts','primary gross'))+'</div>'+
   (s.aktuell?'<h3>Stand seit dem Start</h3>'+vergleich(a,s.vergleich)+'<p>'+esc(s.text)+'</p>':'')+
   '<details class="warum"><summary>Worauf wir achten und warum</summary><p>'+esc(t.kennzahl)+' wird bei der nächsten vergleichbaren Messung erneut betrachtet. Trefferquote und '+(a.art==='mitte'?'Streuung':'Lage der Gruppenmitte')+' bleiben zusätzlich sichtbar.</p><p>'+esc(a.grund)+'</p><p class="muted">'+esc(t.warum.replace(/(\d{4})-(\d\d)-(\d\d)/g,'$3.$2.$1'))+(s.korrigiert?' Der Startwert ist nach einer Korrektur neu berechnet.':'')+(a.folge?' Frühere Aufträge zu diesem Ziel ohne belegte Verbesserung: '+a.folge+'.':'')+'</p>'+btn('auftrag-ende:'+a.id,'Auftrag beenden','quiet')+'</details>','breit');
 }
 const auftragLaeuft=a=>'<section class="card auftrag-laeuft"><small>Dein Auftrag</small><b>'+(a.art==='mitte'?'Bring die Mitte deiner Gruppe näher ans Ziel.':'Halte die Darts enger zusammen.')+'</b></section>';
 const planAngebot=()=>card('Trainingsplan','<p>Ein Plan verteilt deinen Auftrag auf feste Trainingstage und prüft ihn regelmäßig.</p>'+btn('plan-seite','Trainingsplan anlegen'),'breit');
 const URTEIL={verbessert:'Belegt verbessert',verschlechtert:'Belegt verschlechtert',unklar:'Keine verlässliche Änderung',beschreibend:'Noch nicht bewertbar'};
 function auftragVerlauf(l){
  const alt=l.filter(a=>a.status!=='offen').reverse();if(!alt.length)return '';
  return card('Abgeschlossene Aufträge',alt.slice(0,10).map(a=>'<details class="revision"><summary><b>'+esc(a.titel)+'</b> · '+esc(FOKUS[a.art].kennzahl)+' <span class="muted">'+datum(a.erstellt.slice(0,10))+' bis '+datum(a.ergebnis.am)+' · '+esc(URTEIL[a.ergebnis.urteil]??{abgelehnt:'Von dir beendet',unvergleichbar:'Messbedingungen geändert',veraltet:'Startwert zu alt'}[a.ergebnis.status]??'Beendet')+'</span></summary><p>'+esc(a.beobachtung)+'</p>'+(a.ergebnis.vergleich?vergleich(a,a.ergebnis.vergleich):'')+'<p>'+esc(a.ergebnis.text)+'</p></details>').join(''),'breit');
 }
 function auftragNachher(x){
  if(!x?.auftrag&&!x?.neu)return '';const a=x.auftrag;let h='';
  if(a)h+='<h3>Dein Auftrag: '+esc(a.titel)+'</h3>'+(x.einheit?'<p>Diese Einheit: Gruppenmitte '+z(x.einheit.abstand)+' mm vom Ziel, Streuung '+z(x.einheit.radius)+' mm, aus '+x.einheit.n+' Positionen. Das ist eine einzelne Einheit.</p>':'')+(x.stand?(x.stand.aktuell?vergleich(a,x.stand.vergleich):'')+'<p>'+esc(x.stand.text)+'</p>':x.beendet?(a.ergebnis.vergleich?vergleich(a,a.ergebnis.vergleich):'')+'<p><b>Kontrolle: '+esc(URTEIL[a.ergebnis.urteil]??'Auftrag beendet')+'.</b> '+esc(a.ergebnis.text)+'</p>':'');
  if(x.neu)h+='<p class="notice">Neuer Auftrag: '+esc(x.neu.titel)+'. '+esc(x.neu.beobachtung)+'</p>';
  return '<div class="auftrag-nachher">'+h+'</div>';
 }
 function uebungskarte(u,k,darf=true){
  const a=u.aktuell,mass=MASS_BESCHREIBUNG[u.start.mode];
  const zustand=!u.genug?'<span class="pill">Zu wenig Daten: noch '+esc(fehltText(u.fehlt))+'</span>':u.luecke>0?'<span class="pill warn">'+esc(wertText({...u,einheit:u.einheit},u.luecke))+(u.einheit==='%'?'-Punkte':'')+' unter '+(u.massstab.art==='ziel'?'deinem Ziel':'deiner Vorperiode')+(u.bestaetigt?'':' · Bestätigung offen')+'</span>':u.zielwert!=null?'<span class="pill ok">Ziel erreicht</span>':'';
  return '<article class="uebung"><div class="row between"><h3>'+esc(u.titel)+'</h3>'+zustand+'</div>'+kennzahlen(u)+verlauf(u)+
   befund(u)+'<div class="row">'+(darf?btn('uebung-start:'+u.key,'Üben'):'')+'</div><details><summary>Rechnung und Ziel</summary><p class="muted">Gezählt: '+esc(mass.zaehler)+'. Geteilt durch: '+esc(mass.nenner)+'. Nicht dabei: '+esc(mass.ausschluss)+'. Mehr ist besser.</p>'+
   '<p class="muted">Zeitraum '+k.ab+' bis '+k.heute+' gegen '+k.vorAb+' bis '+shiftDay(k.ab,-1)+'. '+a.einheiten+' Einheiten an '+a.tage+' Tagen.'+(a.intervall?' Der wahre Wert liegt mit 95 % Sicherheit zwischen '+z(a.intervall.von,0)+' und '+z(a.intervall.bis,0)+' %.':'')+(u.trend.intervall?' Änderung zwischen '+vz(u.trend.intervall.von)+' und '+vz(u.trend.intervall.bis)+'.':'')+(u.raum.andereKalibrierung?' '+u.raum.andereKalibrierung+' Positionen aus einer anderen Kalibrierung sind nicht eingerechnet.':'')+'</p>'+
   (darf?'<form class="row uebungsziel" data-key="'+esc(u.key)+'" id="uebungsziel-form"><label>Dein Ziel ('+(u.einheit==='%'?'%':'Punkte')+')<input name="ziel" type="number" min="1" max="'+(u.einheit==='%'?100:180)+'" step="1" value="'+(u.zielwert??'')+'"></label><button>Ziel speichern</button></form>':'')+'</details></article>';
 }
 function uebersicht(k,{wochen,alle=false,darf=true}){
  const l=k.uebungen,sicht=alle?l:l.slice(0,6);
  return card('Übersicht je Übung','<div class="row between"><label>Zeitraum<select id="coach-wochen">'+[[4,'4 Wochen'],[8,'8 Wochen'],[12,'12 Wochen']].map(([v,t])=>'<option value="'+v+'"'+(v===wochen?' selected':'')+'>'+t+'</option>').join('')+'</select></label></div>'+(l.length?'<div class="uebungen">'+sicht.map(u=>uebungskarte(u,k,darf)).join('')+'</div>'+(l.length>sicht.length?btn('uebungen-alle','Alle '+l.length+' Übungen zeigen'):''):'<p class="muted">Noch keine abgeschlossene Übung. Danach siehst du hier Trefferquote, Streuung und Trend.</p>'),'breit');
 }
 const warum=(s,extra='')=>'<details class="warum"><summary>Warum diese Übung?</summary><p>'+esc(s.text)+'</p>'+(s.rechnung?'<p class="muted">Rechnung: Lücke zum Ziel '+z(100*s.rechnung.relativ,0)+' % × Nutzung '+z(s.rechnung.nutz,2)+' × Datenmenge '+z(s.rechnung.menge,2)+' = '+z(s.rechnung.prioritaet,2)+'. Die größte Zahl gewinnt.</p>':'')+extra+'</details>';
 const zeile=(b,knopf='')=>'<div class="aufgabe'+(b.status==='done'?' fertig':'')+'"><span class="min">'+b.estimatedMinutes+' min</span><div><b>'+esc(MODES[b.mode])+'</b><small>'+esc(aufgabeText(b))+(b.zweck?' · '+esc(ZWECK_TEXT[b.zweck]):'')+(b.fest?' · angeheftet':'')+'</small></div>'+(b.status==='done'?'<b class="ok">✓</b>':knopf)+'</div>';
 function heuteKarte({program,fortschritt,naechste,heute,tempo},aufPlan=false){
  if(program.pause)return card('Dein Training','<p>Pausiert seit '+esc(tagText(program.pause.seit,heute))+'. Offene Termine rücken nach der Pause nach hinten.</p>'+btn('plan-weiter:'+program.id,'Plan fortsetzen','primary'),'breit');
  if(!naechste)return card('Dein Training','<p>Dieses Programm ist durch.</p>'+btn('plan-seite','Ergebnis und neues Programm','primary'),'breit');
  const nach=fortschritt.sessions.find(x=>x.day>naechste.tag&&(x.phase==='retest'||x.blocks.some(b=>b.zweck==='kontrolle')));
  const s=fortschritt.sessions.find(s=>s.day===naechste.tag),fertig=s.blocks.filter(b=>b.status==='done').length,phase={baseline:'Eingangstest',retest:'Abschlusstest',development:program.schwerpunkt?.titel?'Schwerpunkt '+program.schwerpunkt.titel:'Training'}[s.phase];
  return card(naechste.heute?'Heute':s.day<heute?'Offen seit '+tagText(s.day,heute):'Nächste Einheit: '+tagText(s.day,heute),'<div class="row between"><b>'+esc(phase)+'</b><span class="muted">'+fertig+' von '+s.blocks.length+' erledigt · '+s.blocks.reduce((n,b)=>n+b.estimatedMinutes,0)+' min</span></div><div class="aufgaben">'+s.blocks.map(b=>zeile(b)).join('')+'</div><div class="row">'+btn('plan-start:'+naechste.id,(fertig?'Weiter: ':'Starten: ')+MODES[naechste.mode]+' · '+naechste.estimatedMinutes+' min','primary gross')+(aufPlan?'':btn('plan-seite','Ganzer Plan'))+'</div>'+(nach?'<p class="muted">Nächster Vergleichstest: '+esc(tagText(nach.day,heute))+'</p>':'')+warum({text:naechste.reason||program.schwerpunkt?.text||'',rechnung:naechste.zweck==='haupt'?program.schwerpunkt?.rechnung:null},program.schwerpunkt&&s.phase==='development'?'<p class="muted">Schwerpunkt seit '+esc(program.schwerpunkt.seit)+'. Zeitangaben nach '+(tempo.geschaetzt?'Schätzwert (6 Darts je Minute)':'deinem Tempo ('+z(tempo.dartsProMinute)+' Darts je Minute)')+'.</p>':''),'breit');
 }
 function ohnePlan(vorschlag,k){
  return card('Dein nächstes Training',vorschlag?'<p><b>'+esc(vorschlag.titel)+'</b> · '+esc({schwerpunkt:'Belegter Schwerpunkt',bestaetigen:'Erst bestätigen',messung:'Standortbestimmung'}[vorschlag.art]??'')+'</p><p>'+esc(vorschlag.text)+'</p>'+(vorschlag.uebung?'<p>Übung: '+esc(MODES[vorschlag.uebung.mode])+' · '+esc(aufgabeText(vorschlag.uebung))+(vorschlag.nachtest?'. Am '+esc(tagText(vorschlag.nachtest,k.heute))+' wiederholst du denselben Test.':'.')+'</p>':'')+'<div class="row">'+btn('uebung-start:'+vorschlag.key,'Jetzt üben','primary gross')+btn('plan-seite','Trainingsplan anlegen')+'</div>'+(vorschlag.rechnung?warum(vorschlag):''):'<p>Keine belegte Schwäche. Setze je Übung ein Ziel, dann zeigt dir der Coach die größte Lücke.</p><div class="row">'+btn('plan-seite','Trainingsplan anlegen','primary')+'</div>','breit');
 }
 function abschluss({session,mass,vorher,kennzahl,naechste,planGrund,auftrag=null,karte='',heute}){
  const wert=mass.einheit==='%'?mass.zaehler+' von '+mass.nenner+' ('+z(100*mass.zaehler/mass.nenner)+' %)':z(mass.zaehler/mass.nenner)+' Punkte je Aufnahme';
  const jetzt=(mass.einheit==='%'?100:1)*mass.zaehler/mass.nenner,d=vorher==null?null:jetzt-vorher;
  const gut=[d!=null&&d>0?'Besser als dein Schnitt davor ('+z(vorher)+(mass.einheit==='%'?' %':'')+').':'',kennzahl?.zielwert&&jetzt>=kennzahl.zielwert?'Ziel von '+wertText(kennzahl,kennzahl.zielwert)+' in dieser Einheit erreicht.':'',kennzahl?.trend.status==='verbessert'?'Über '+kennzahl.aktuell.einheiten+' Einheiten belegt verbessert.':''].filter(Boolean);
  const offen=[kennzahl&&!kennzahl.genug?'Für eine verlässliche Aussage fehlen noch '+fehltText(kennzahl.fehlt)+'.':'',kennzahl?.luecke>0?'Es fehlen '+z(kennzahl.luecke)+(mass.einheit==='%'?' Prozentpunkte':' Punkte')+' bis zum '+(kennzahl.massstab.art==='ziel'?'Ziel':'früheren Niveau')+'.':'',d!=null&&d<0?'Diese Einheit lag unter deinem Schnitt davor ('+z(vorher)+(mass.einheit==='%'?' %':'')+'). Eine einzelne Einheit sagt noch wenig.':''].filter(Boolean);
  return card('Einheit beendet: '+mass.titel,'<p class="ergebnis">'+esc(wert)+'</p><div class="drei"><div><h3>Was lief gut?</h3><p>'+esc(gut.join(' ')||'Einheit vollständig absolviert.')+'</p></div><div><h3>Was bleibt offen?</h3><p>'+esc(offen.join(' ')||'Nichts Auffälliges.')+'</p></div><div><h3>Nächste Einheit</h3><p>'+(naechste?esc((naechste.tag<heute?'Offen seit '+tagText(naechste.tag,heute):tagText(naechste.tag,heute))+': '+MODES[naechste.mode]+' · '+aufgabeText(naechste)):(auftrag?.offen?esc(auftrag.offen.titel+' · '+auftrag.offen.darts+' Darts, dein persönlicher Auftrag. Am besten an einem anderen Tag.'):'Such dir eine Übung aus oder leg einen Plan an.'))+'</p></div></div>'+auftragNachher(auftrag)+(karte?'<div class="einheit-karte">'+karte+'</div>':'')+(planGrund?'<p class="notice">Plan angepasst: '+esc(planGrund)+'</p>':'')+'<div class="row">'+(naechste?btn('plan-start:'+naechste.id,naechste.heute?'Weiter mit '+MODES[naechste.mode]:'Jetzt schon starten',naechste.heute?'primary':''):btn('plan-seite','Trainingsplan öffnen'))+btn('abschluss-zu','Schließen')+'</div>','breit');
 }
 function kalender({program,fortschritt,heute,tauschListe,offen}){
  const s=fortschritt.sessions,erste=s.findIndex(x=>x.day>=heute);
  const tag=(x,i)=>{
   const phase={baseline:'Eingangstest',retest:'Abschlusstest',development:x.blocks.find(b=>b.zweck==='haupt')?aufgabeText(x.blocks.find(b=>b.zweck==='haupt')).split(' · ')[0]:'Training'}[x.phase],n=x.blocks.filter(b=>b.status==='done').length,vorbei=x.day<heute,frei=!n;
   return '<details class="plan-tag"'+(offen===x.day||offen==null&&i===erste?' open':'')+' data-tag="'+x.day+'"><summary><b>'+esc(tagText(x.day,heute))+'</b> <span>'+esc(phase)+'</span><span class="muted">'+(n===x.blocks.length?'erledigt':vorbei?(n?n+' von '+x.blocks.length:'ausgelassen'):x.verschobenVon?'verschoben':x.blocks.reduce((m,b)=>m+b.estimatedMinutes,0)+' min')+'</span></summary>'+
    x.blocks.map(b=>zeile(b,b.orphaned?'':'<span class="row">'+btn('plan-start:'+b.id,'Start')+(program.dynamisch&&x.phase==='development'?btn('plan-fest:'+b.id,b.fest?'Lösen':'Anheften','quiet','aria-pressed="'+!!b.fest+'"')+'<select data-tausch="'+esc(b.id)+'" aria-label="'+esc(MODES[b.mode])+' tauschen"><option value="">Tauschen …</option>'+tauschListe.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')+'</select>':'')+'</span>')+(b.status==='done'?'':'<p class="muted grund">'+esc(b.reason)+'</p>')).join('')+
    (program.dynamisch&&frei?'<label class="verschieben">Termin verschieben<input type="date" data-verschiebe="'+x.day+'" value="'+x.day+'" min="'+heute+'"></label>':'')+'</details>';
  };
  return card('Trainingskalender',s.map(tag).join(''),'breit');
 }
 const revisionen=p=>{const l=(p.replanHistory??[]).slice().reverse();return card('Was sich am Plan geändert hat',l.length?l.slice(0,8).map(r=>'<div class="revision"><b>'+esc(r.at.slice(0,10))+'</b><p>'+esc(r.grund??'Neuer Fokus: '+r.goal)+'</p><small class="muted">'+r.days.length+(r.days.length===1?' Termin':' Termine')+' angepasst</small></div>').join(''):'<p class="muted">Noch keine Änderung. Nach jeder abgeschlossenen Einheit prüft der Plan deine Ergebnisse und passt offene Termine an.</p>');};
 return {auftragKarte,auftragLaeuft,auftragVerlauf,planAngebot,befund,uebersicht,uebungskarte,heuteKarte,ohnePlan,abschluss,kalender,revisionen,kennzahlen};
}

// Persönlicher Trainingsauftrag aus dem Trefferbild: Beobachtung, Ausgangswert, Kontrolle, Ergebnis.
// Reine Rechenlogik ohne Uhr, Speicher oder Oberfläche. Beschreibt nur, wo Darts landen. Keine Aussage über Haltung, Griff,
// Wurfbewegung oder Kopf. Eine Trainingseinheit ist hier ein Kalendertag: zwei Übungen am selben Abend sind keine zwei Belege.
import {calendarDay,shiftDay,completedTraining} from './player-history.mjs';
import {uebungsKennzahlen,uebungsMass,streuung,trend,tageAus,EVIDENZ_REGELN,setupAm} from './training-evidence.mjs';

export const AUFTRAG_REGELN=Object.freeze({
 minPositionen:EVIDENZ_REGELN.minPositionen,minEinheiten:EVIDENZ_REGELN.minPositionEinheiten,
 minJeEinheit:9,        // eine einzelne Aufnahme ist keine Einheit
 eng:20,                // mm: die Hälfte der Darts liegt höchstens so weit von der eigenen Gruppenmitte
 minVersatz:5,          // mm: kleinere Abweichungen sind keine Beobachtung
 deutlich:8,            // mm: Versatz eines Tages, der für einen Widerspruch zählt
 sicher:2.5,            // Vielfaches des Schätzfehlers, das ein Versatz übersteigen muss
 anteilTage:.75,widerspruch:.5,radiusSprung:2.2,
 schwelleAbstand:3,     // mm Änderung, ab der ein Unterschied zählt
 kontrolleTage:14,nachfristTage:14,maxAlterTage:84,darts:30,hoechstens:50
});
export const FOKUS=Object.freeze({mitte:{kennzahl:'Abstand der Gruppenmitte zum Ziel',wert:'abstand'},streuung:{kennzahl:'Streuung um die eigene Gruppenmitte',wert:'radius'}});
const mm=n=>(Math.round(n*10)/10).toLocaleString('de-DE')+' mm',ganz=n=>Math.round(n)+' mm',pz=n=>(Math.round(n*10)/10).toLocaleString('de-DE')+' %',mz=(n,e,m)=>n+' '+(n===1?e:m);
const ziel=t=>/^(D|T)\d+$|^DB$/.test(t??''),wo=r=>({links:'links vom Ziel',rechts:'rechts vom Ziel',oben:'oberhalb des Ziels',unten:'unterhalb des Ziels','mittig':'mittig'})[r]??r+' vom Ziel';

/** Messwerte einer Menge von Tagen auf ein Ziel. */
export function messwerte(tage,target){
 const punkte=tage.flatMap(t=>t.punkte),s=streuung(punkte,target),n=tage.reduce((a,t)=>a+t.nenner,0),z=tage.reduce((a,t)=>a+t.zaehler,0);
 return {n:punkte.length,tage:tage.length,zaehler:z,nenner:n,quote:n?100*z/n:null,radius:s?.radius??null,abstand:s?.versatz?.abstand??null,x:s?.versatz?.x??null,y:s?.versatz?.y??null,richtung:s?.versatz?.richtung??null};
}
const fehler=(radius,n)=>1.25*(radius/1.177)/Math.sqrt(n); // Schätzfehler einer Gruppenmitte (Median) je Achse

/** Was das Trefferbild einer Übung hergibt.
 * art: mitte | streuung | unentschieden | widerspruch | gut | unzureichend | ohne-ziel. Nur mitte und streuung tragen einen Auftrag. */
export function trefferbild(u,R=AUFTRAG_REGELN){
 const r=u.raum;if(!ziel(u.ziel))return {art:'ohne-ziel',text:'Für diese Übung gibt es keinen einzelnen Zielpunkt.'};
 const anders=r.andereKalibrierung||r.anderesSetup?'Die Messbedingungen haben sich verändert ('+[r.andereKalibrierung?'andere Kalibrierung':'',r.anderesSetup?'anderes Dart-Setup':''].filter(Boolean).join(', ')+'). '+mz((r.andereKalibrierung??0)+(r.anderesSetup??0),'frühere Position ist','frühere Positionen sind')+' deshalb nicht eingerechnet.':'';
 const wenig=(text,fehlt={})=>({art:'unzureichend',fehlt,anders,text:[text,anders].filter(Boolean).join(' ')});
 if(r.status==='fehlt')return wenig('Deine Trefferquote ist verfügbar. Für eine räumliche Auswertung fehlen die Positionen. Sie kommen automatisch, wenn du mit Autodarts übst.',{positionen:R.minPositionen,einheiten:R.minEinheiten});
 if(r.kal==null)return wenig('Zu diesen Positionen ist keine Kalibrierung bekannt. Ein Vergleich über mehrere Einheiten wäre nicht verlässlich.',{kalibrierung:true});
 const tage=r.tage.filter(t=>t.punkte.length>=R.minJeEinheit),n=tage.reduce((a,t)=>a+t.punkte.length,0),fp=Math.max(0,R.minPositionen-n),fe=Math.max(0,R.minEinheiten-tage.length);
 if(fp||fe)return wenig([fp?'Für eine zuverlässige Einschätzung '+(fp===1?'fehlt noch 1 verwertbarer Wurf.':'fehlen noch '+fp+' verwertbare Würfe.'):'',fe?'Für einen Vergleich '+(fe===1?'fehlt noch 1 weitere Trainingseinheit':'fehlen noch '+fe+' weitere Trainingseinheiten')+' an einem anderen Tag, jeweils mit mindestens '+R.minJeEinheit+' Darts.':''].filter(Boolean).join(' '),{positionen:fp,einheiten:fe});
 const g=messwerte(tage,u.ziel),je=tage.map(t=>{const w=messwerte([t],u.ziel);return {day:t.day,n:w.n,x:w.x,y:w.y,abstand:w.abstand,radius:w.radius,deutlich:w.abstand>=Math.max(R.deutlich,R.sicher*fehler(w.radius,w.n))};});
 const basis={werte:g,je,anders,von:je[0].day,bis:je.at(-1).day},hat=x=>({...basis,...x,text:[x.text,anders].filter(Boolean).join(' ')});
 const summe=je.reduce((a,t)=>a+t.abstand,0),einig=summe?Math.hypot(je.reduce((a,t)=>a+t.x,0),je.reduce((a,t)=>a+t.y,0))/summe:1,rad=je.map(t=>t.radius),sprung=Math.max(...rad)/Math.max(1,Math.min(...rad));
 if(je.filter(t=>t.deutlich).length>=2&&einig<R.widerspruch)return hat({art:'widerspruch',text:'Deine Gruppe lag an verschiedenen Tagen an verschiedenen Stellen neben dem Ziel. Eine wiederkehrende Abweichung ist nicht erkennbar.'});
 if(sprung>=R.radiusSprung&&Math.max(...rad)>R.eng)return hat({art:'widerspruch',text:'Deine Darts lagen an manchen Tagen eng beieinander ('+ganz(Math.min(...rad))+'), an anderen weit verteilt ('+ganz(Math.max(...rad))+'). Ein einheitliches Bild ist nicht erkennbar.'});
 const gleich=je.filter(t=>(t.x*g.x+t.y*g.y)/(g.abstand||1)>=2).length,versatz=g.abstand>=R.minVersatz&&g.abstand>=R.sicher*fehler(g.radius,g.n)&&gleich>=R.minEinheiten&&gleich/je.length>=R.anteilTage,eng=g.radius<=R.eng;
 const lage='Die Mitte deiner Gruppe liegt '+ganz(g.abstand)+' '+wo(g.richtung)+', an '+gleich+' von '+je.length+' Trainingstagen in dieselbe Richtung.',weite='Die Hälfte deiner Darts liegt höchstens '+ganz(g.radius)+' von der Gruppenmitte entfernt.';
 if(versatz&&eng)return hat({art:'mitte',text:'Deine Darts liegen wiederholt eng beieinander. '+weite+' '+lage});
 if(versatz&&g.abstand>=g.radius)return hat({art:'mitte',text:lage+' Das ist mehr als die Streuung ('+ganz(g.radius)+'), deshalb kommt die Gruppenmitte zuerst.'});
 if(!eng&&(!versatz||g.abstand<=g.radius/3))return hat({art:'streuung',text:'Deine Darts verteilen sich weit. '+weite+(versatz?' '+lage+' Das ist deutlich weniger als die Streuung, deshalb kommt die Gruppierung zuerst.':' Eine feste Richtung daneben ist nicht belegt.')});
 if(versatz)return hat({art:'unentschieden',text:'Deine Darts verteilen sich weit ('+ganz(g.radius)+') und die Mitte liegt '+ganz(g.abstand)+' '+wo(g.richtung)+'. Welcher Punkt wichtiger ist, lässt sich noch nicht sicher sagen.'});
 return hat({art:'gut',text:'Deine Darts liegen eng beieinander und mittig. '+weite});
}
export const ZUSATZMESSUNG='Wirf an drei Tagen je 30 Darts auf dasselbe Feld, mit gleichem Board, gleicher Kalibrierung und gleichen Darts. Danach lässt sich mehr sagen.';

/** Alle abgeschlossenen Einheiten einer Übung mit ihren Positionen, ohne Zeitfenster. */
export function einheitenVon({training=[],wuerfe=[]},key,{playerId,asOf,timeZone='Europe/Berlin',ohne=[],setups=[]}){
 const raus=new Set(ohne),l=[],pos=new Map();
 for(const {session,result,day} of completedTraining(training,{playerId,asOf,timeZone})){
  if(raus.has(session.id))continue;const m=uebungsMass(session,result);if(m.key!==key||!m.nenner)continue;
  const e={id:session.id,day,zeit:session.endedAt,start:session.startedAt,zaehler:m.zaehler,nenner:m.nenner,ziel:m.ziel,setup:setupAm(setups,session.endedAt),punkte:[]};l.push(e);pos.set(e.id,e);
 }
 for(const w of wuerfe){if(w.zurueck||w.spieler!==playerId||w.art!=='training')continue;const e=pos.get(w.sitzung);if(e&&w.ziel===e.ziel&&Number.isFinite(w.pos?.x)&&Number.isFinite(w.pos?.y))e.punkte.push({x:w.pos.x,y:w.pos.y,kal:w.kal??null});}
 return l;
}
const gleicheLage=(l,a)=>l.filter(e=>(e.setup??null)===(a.setup??null)).map(e=>({...e,punkte:e.punkte.filter(p=>p.kal===a.kal)}));
const richtig=(l,R)=>tageAus(l.filter(e=>e.punkte.length)).filter(t=>t.punkte.length>=R.minJeEinheit);

/** Neuer Auftrag aus bestätigtem Schwerpunkt und belegtem Trefferbild. */
export function erstelleAuftrag(u,bild,{id,playerId,asOf,timeZone='Europe/Berlin',termine=[],folge=0,grund='',R=AUFTRAG_REGELN}){
 if(!['mitte','streuung'].includes(bild.art))throw Error('Kein belegtes Trefferbild');
 const heute=calendarDay(asOf,timeZone),ab=shiftDay(heute,R.kontrolleTage),tage=u.raum.tage.filter(t=>t.punkte.length>=R.minJeEinheit);
 return {v:1,id,playerId,key:u.key,titel:u.titel,ziel:u.ziel,art:bild.art,erstellt:new Date(asOf).toISOString(),kontrolle:termine.filter(t=>t>=ab).sort()[0]??ab,darts:R.darts,beobachtung:bild.text,grund,kal:u.raum.kal,...(u.raum.setup?{setup:u.raum.setup}:{}),
  ausgang:{...messwerte(tage,u.ziel),einheiten:tage.flatMap(t=>t.ids),von:tage[0].day,bis:tage.at(-1).day},...(folge?{folge}:{}),...(folge>=2?{variante:true}:{}),status:'offen'};
}
const alleP=l=>l.flatMap(t=>t.punkte),LESEN={quote:()=>l=>{let z=0,n=0;for(const t of l){z+=t.zaehler;n+=t.nenner;}return n?100*z/n:null;},abstand:z=>l=>streuung(alleP(l),z)?.versatz?.abstand??null,radius:z=>l=>streuung(alleP(l),z)?.radius??null};
/** Aktueller Stand eines Auftrags gegen seinen Ausgangswert. */
export function auftragStand(a,daten,{asOf,timeZone='Europe/Berlin',ohne=[],setups=[],R=AUFTRAG_REGELN}){
 const heute=calendarDay(asOf,timeZone),alle=einheitenVon(daten,a.key,{playerId:a.playerId,asOf,timeZone,ohne,setups}),ids=new Set(a.ausgang.einheiten),passend=gleicheLage(alle,a);
 // Ausgang nachrechnen, solange alle Einheiten da sind: So wirkt eine spätere Korrektur auch auf den Vergleichswert.
 const alt=richtig(passend.filter(e=>ids.has(e.id)),R),da=alt.flatMap(t=>t.ids).length===ids.size,neuGerechnet=da?messwerte(alt,a.ziel):null,gleich=(x,y)=>x===y||Math.abs(x-y)<1e-6;
 const korrigiert=!!neuGerechnet&&['n','zaehler','nenner','abstand','radius'].some(k=>!gleich(neuGerechnet[k],a.ausgang[k])),ausgang=korrigiert?{...a.ausgang,...neuGerechnet}:a.ausgang;
 const spaeter=x=>Date.parse(x.start)>=Date.parse(a.erstellt)&&!ids.has(x.id),neu=passend.filter(spaeter),tage=richtig(neu,R),n=tage.reduce((s,t)=>s+t.punkte.length,0),fehlt={positionen:Math.max(0,R.minPositionen-n),einheiten:Math.max(0,R.minEinheiten-tage.length)},genug=!fehlt.positionen&&!fehlt.einheiten;
 const letzte=alle.filter(spaeter).filter(e=>e.punkte.length>=R.minJeEinheit).at(-1),letzteKal=letzte?.punkte.at(-1)?.kal??null,fremd=letzte&&((letzte.setup??null)!==(a.setup??null)?'Dart-Setup':letzteKal!==a.kal?'Kalibrierung':null)||null;
 const aktuell=tage.length?messwerte(tage,a.ziel):null,belastbar=da&&alt.length>=EVIDENZ_REGELN.minEinheitenTrend;
 const art={quote:{schwelle:EVIDENZ_REGELN.schwelleQuote,besser:1},abstand:{schwelle:R.schwelleAbstand,besser:-1},radius:{schwelle:EVIDENZ_REGELN.schwelleRadius,relativ:true,besser:-1}},vergleich={};
 for(const [k,o] of Object.entries(art)){
  const t=!aktuell||aktuell[k]==null?{status:'offen',differenz:null}:da?trend(tage,alt,LESEN[k](a.ziel),o,EVIDENZ_REGELN):{status:'beschreibend',differenz:aktuell[k]-ausgang[k]};
  vergleich[k]={vorher:ausgang[k],jetzt:aktuell?.[k]??null,differenz:t.differenz,status:t.status,...(t.intervall?{intervall:t.intervall}:{})};
 }
 const alter=Math.round((Date.parse(heute)-Date.parse(ausgang.bis))/864e5),faellig=heute>=a.kontrolle,fokus=vergleich[FOKUS[a.art].wert];
 const status=fremd&&!genug?'unvergleichbar':genug&&faellig&&(tage.length>=EVIDENZ_REGELN.minEinheitenTrend||!belastbar||heute>=shiftDay(a.kontrolle,R.nachfristTage))?'fertig':alter>R.maxAlterTage?'veraltet':faellig?'wartet':'laeuft';
 return {auftrag:a,heute,ausgang,korrigiert,aktuell,tage:tage.length,einheiten:neu.length,fehlt,genug,fremd,vergleich,status,urteil:fokus.status,alter,letzteTag:neu.at(-1)?.day??null,text:standText({a,ausgang,aktuell,vergleich,status,fehlt,fremd,genug,alter,tage:tage.length})};
}
const richtungsText=(k,v)=>{
 const d=v.differenz,x=Math.abs(d);
 if(k==='quote')return x<.05?'Die Trefferquote ist gleich geblieben.':'Die Trefferquote ist von '+pz(v.vorher)+' auf '+pz(v.jetzt)+(d>0?' gestiegen.':' gefallen.');
 if(k==='abstand')return x<.5?'Der Abstand der Gruppenmitte hat sich kaum verändert.':'Die Gruppenmitte liegt '+mm(x)+(d<0?' näher am Ziel.':' weiter vom Ziel weg.');
 return x<.5?'Die Streuung hat sich kaum verändert.':'Die Streuung ist um '+mm(x)+(d<0?' kleiner geworden.':' größer geworden.');
};
export const fehltAuftrag=f=>[f.positionen?mz(f.positionen,'verwertbarer Wurf','verwertbare Würfe'):'',f.einheiten?mz(f.einheiten,'weitere Trainingseinheit','weitere Trainingseinheiten'):''].filter(Boolean).join(' und ');
function standText({a,ausgang,aktuell,vergleich,status,fehlt,fremd,genug,alter,tage}){
 if(status==='unvergleichbar')return 'Die Messbedingungen haben sich verändert ('+fremd+'). Neue Positionen lassen sich nicht mit dem Ausgangswert vergleichen.';
 if(status==='veraltet')return 'Der Ausgangswert ist '+alter+' Tage alt. Für einen fairen Vergleich braucht es eine neue Standortbestimmung.';
 if(!aktuell)return 'Noch keine vergleichbare Einheit seit dem Start. Für die Kontrolle '+(fehlt.positionen===1&&!fehlt.einheiten?'fehlt':'fehlen')+' '+fehltAuftrag(fehlt)+'.';
 const f=FOKUS[a.art].wert,rest=['abstand','radius','quote'].filter(k=>k!==f),l=[f,...rest].map(k=>richtungsText(k,vergleich[k]));
 const urteil=!genug?'Das ist ein Zwischenstand. Für die Kontrolle '+(fehlt.positionen+fehlt.einheiten===1?'fehlt':'fehlen')+' noch '+fehltAuftrag(fehlt)+'.':
  {verbessert:'Die Verbesserung bei „'+FOKUS[a.art].kennzahl+'“ ist über '+tage+' Trainingstage belegt.',verschlechtert:'Die Verschlechterung bei „'+FOKUS[a.art].kennzahl+'“ ist über '+tage+' Trainingstage belegt.',unklar:'Eine verlässliche Veränderung ist momentan nicht erkennbar.',beschreibend:'Für eine verlässliche Bewertung reichen die Einheiten noch nicht. Dafür braucht es vorher und nachher je '+EVIDENZ_REGELN.minEinheitenTrend+' Trainingstage.',offen:''}[vergleich[f].status];
 const zeichen=k=>{const v=vergleich[k],d=v.differenz*(k==='quote'?1:-1);return Math.abs(v.differenz)<(k==='quote'?1:.5)?0:Math.sign(d);},s=new Set([f,...rest].map(zeichen).filter(Boolean));
 return l.join(' ')+(s.size>1?' Die Werte entwickeln sich unterschiedlich.':'')+' '+urteil;
}
/** Aufträge nach einer abgeschlossenen Einheit fortschreiben. schwerpunkt: aktueller Schwerpunkt der Planung oder null; als Funktion erst gefragt, wenn kein Auftrag mehr läuft. */
export function aktualisiereAuftraege(liste,daten,{k,schwerpunkt,playerId,asOf,timeZone='Europe/Berlin',ohne=[],setups=[],termine=[],id,R=AUFTRAG_REGELN}){
 const eigene=(liste??[]).filter(a=>a.playerId===playerId),offen=eigene.find(a=>a.status==='offen'),out=[...eigene],heute=calendarDay(asOf,timeZone);let meldung='',beendet=null;
 if(offen){
  const s=auftragStand(offen,daten,{asOf,timeZone,ohne,setups,R});
  if(!['fertig','unvergleichbar','veraltet'].includes(s.status))return {liste:s.korrigiert?out.map(a=>a===offen?{...a,ausgang:s.ausgang}:a):eigene,offen:s.korrigiert?{...offen,ausgang:s.ausgang}:offen,neu:null,beendet:null,meldung:''};
  beendet={...offen,ausgang:s.ausgang,status:s.status==='fertig'?'fertig':'beendet',ergebnis:{am:heute,status:s.status,urteil:s.status==='fertig'?s.urteil:null,aktuell:s.aktuell,vergleich:s.vergleich,text:s.text}};
  out[out.indexOf(offen)]=beendet;meldung='Auftrag '+offen.titel+' abgeschlossen. '+s.text;
 }
 if(typeof schwerpunkt==='function')schwerpunkt=schwerpunkt();
 const letzter=out.filter(a=>a.status!=='offen'&&a.key===schwerpunkt?.key).at(-1),pause=letzter?.status==='abgelehnt'&&heute<shiftDay(calendarDay(letzter.ergebnis.am+'T12:00:00Z',timeZone),R.kontrolleTage);
 // Nach einer Kontrolle zählt für den nächsten Auftrag nur, was seit dem letzten geworfen wurde. Sonst beschreibt er den alten Stand.
 const seit=beendet?.status==='fertig'&&beendet.key===schwerpunkt?.key?Date.parse(beendet.erstellt):null,k2=seit==null?k:uebungsKennzahlen({...daten,training:(daten.training??[]).filter(s=>Date.parse(s.startedAt)>=seit)},{playerId,asOf,timeZone,ohne,setups});
 const u=schwerpunkt?.art==='schwerpunkt'&&!pause?k2.uebungen.find(x=>x.key===schwerpunkt.key):null,bild=u?trefferbild(u,R):null;let neu=null;
 if(bild&&['mitte','streuung'].includes(bild.art)){
  const ohneFortschritt=letzter?.status==='fertig'&&letzter.art===bild.art&&letzter.ergebnis.urteil!=='verbessert'?(letzter.folge??0)+1:0;
  neu=erstelleAuftrag(u,bild,{id,playerId,asOf,timeZone,termine,folge:ohneFortschritt,grund:schwerpunkt.text,R});out.push(neu);meldung=(meldung?meldung+' ':'')+'Neuer persönlicher Auftrag: '+neu.titel+', '+FOKUS[neu.art].kennzahl+'.';
 }
 return {liste:out.slice(-R.hoechstens),offen:neu,neu,beendet,meldung};
}
export function beendeAuftrag(liste,id,{asOf,timeZone='Europe/Berlin'}){
 return liste.map(a=>a.id===id&&a.status==='offen'?{...a,status:'abgelehnt',ergebnis:{am:calendarDay(asOf,timeZone),status:'abgelehnt',urteil:null,text:'Von dir beendet.'}}:a);
}
/** Anzeige vor der Übung: Feld, Grund, Umfang, Dauer, Kennzahl, Kontrolle. */
export function auftragText(a,{dartsProMinute=6,darts=a.darts}={}){
 const min=Math.max(1,Math.round(darts/dartsProMinute));
 return {titel:a.titel,beobachtung:a.beobachtung,treffer:a.ausgang.zaehler+' von '+a.ausgang.nenner+' Versuchen getroffen ('+pz(a.ausgang.quote)+')',darts,aufgabe:'Wirf '+darts+' Darts auf '+a.titel+'. '+(a.art==='mitte'?'Bring die Mitte deiner Gruppe näher an die Mitte des Feldes.':'Halte die Darts enger zusammen, auch wenn die Gruppe gerade neben dem Feld liegt.'),minuten:min,kennzahl:FOKUS[a.art].kennzahl,ausgangswert:mm(a.ausgang[FOKUS[a.art].wert]),kontrolle:a.kontrolle,
  warum:'Die Beobachtung stammt aus '+a.ausgang.n+' Positionen an '+a.ausgang.tage+' Trainingstagen vom '+a.ausgang.von+' bis '+a.ausgang.bis+', mit gleicher Kalibrierung.'};
}
export function pruefeAuftraege(x){
 if(x===undefined)return;if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Ungültige Trainingsaufträge.');
 for(const [spieler,l] of Object.entries(x)){
  if(!Array.isArray(l)||l.length>200||new Set(l.map(a=>a?.id)).size!==l.length||l.filter(a=>a?.status==='offen').length>1)throw Error('Ungültige Trainingsaufträge.');
  for(const a of l)if(a?.v!==1||a.playerId!==spieler||typeof a.id!=='string'||!Object.hasOwn(FOKUS,a.art)||!ziel(a.ziel)||!Number.isFinite(Date.parse(a.erstellt))||!Array.isArray(a.ausgang?.einheiten)||!Number.isFinite(a.ausgang.radius)||!Number.isFinite(a.ausgang.abstand)||!['offen','fertig','beendet','abgelehnt'].includes(a.status))throw Error('Ungültiger Trainingsauftrag.');
 }
}

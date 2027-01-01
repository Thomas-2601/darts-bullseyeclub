// Auswertung einer Trainingseinheit: Trefferkarte, Heatmap, Tendenz, getroffene Felder und Vergleich.
// Alle Zahlen kommen aus modules/src/einheit-auswertung.mjs, hier wird nur dargestellt.
import {trifft,MODES} from '../modules/src/index.mjs';
import {felderListe,heatSaetze,HEAT_LEGENDE} from './trefferkarte-ansicht.mjs';
const z1=n=>n==null?'–':(Math.round(n*10)/10).toLocaleString('de-DE'),z0=n=>n==null?'–':Math.round(n).toLocaleString('de-DE');
const TRIPLE=103;
const tag=t=>t.slice(8,10)+'.'+t.slice(5,7)+'.'+t.slice(0,4);
export function einheitAnsicht({esc,card,CH,TK,TK_START}){
 const wertText=(d,w)=>w==null?'–':z1(w)+(d.mass.einheit==='%'?' %':' Punkte je Aufnahme');
 const zeile=(t,w,s='')=>'<tr><th scope="row">'+t+'</th><td><b>'+w+'</b>'+(s?'<small>'+s+'</small>':'')+'</td></tr>';
 const zielName=z=>z==null?'':z==='25'?'Bull':/^\d+$/.test(z)?'die '+z:TK.feldText(z);
 /** Wo die Darts landen und wie eng sie liegen, in ganzen Sätzen. */
 function tendenzSaetze(d){
  const k=d.karte,s=[];if(!k.positionen||k.positionen<5)return s;
  if(k.quer){const q=k.quer,nach=q.quer>0?q.uhr:q.gegen,gegen=q.quer>0?q.gegen:q.uhr,h=q.hoehe-TRIPLE;
   s.push(Math.abs(q.quer)<3?'Seitlich liegst du mittig.':'Die Mitte deiner Darts liegt '+z0(Math.abs(q.quer))+' mm Richtung '+nach.zahl+'.');
   if(q.uhr.n+q.gegen.n)s.push(nach.n===gegen.n?'Bei der '+nach.zahl+' und bei der '+gegen.zahl+' landeten je '+nach.n+' Darts.':'Bei der '+q.uhr.zahl+' landeten '+q.uhr.n+' Darts, bei der '+q.gegen.zahl+' waren es '+q.gegen.n+'.');
   s.push(Math.abs(h)<4?'In der Höhe liegst du beim Triple-Ring.':'In der Höhe liegst du '+z0(Math.abs(h))+' mm '+(h>0?'weiter außen':'weiter innen')+' als der Triple-Ring.');
  }else if(k.versatz&&k.versatz.n>=5){const v=k.versatz,r=[Math.abs(v.y)>=3?z0(Math.abs(v.y))+' mm zu '+(v.y>0?'hoch':'tief'):'',Math.abs(v.x)>=3?z0(Math.abs(v.x))+' mm zu weit '+(v.x>0?'rechts':'links'):''].filter(Boolean);
   s.push(r.length?'Die Mitte deiner Darts liegt '+r.join(' und ')+'.':'Die Mitte deiner Darts liegt genau auf dem Ziel.');}
  return s;
 }
 const streuRadius=d=>d.radius??(d.karte.versatz&&d.karte.versatz.n>=5?d.karte.versatz.radius:null);
 function bilder(d,wuerfe){
  const k=d.karte;if(!k.positionen)return card('Trefferbild','<p class="muted">Für Karte und Heatmap braucht es Positionen aus Autodarts. Von Hand eingegebene Darts haben keine.</p>');
  const st={...TK_START,zoom:'scheibe'},ziel=d.ziel,karte=TK.bild(wuerfe,{st,ziel,k,art:d.ziel?'gruppe':'karte',titel:'Trefferkarte'}),heat=TK.bild(wuerfe,{st,ziel,k,art:'heat',titel:'Heatmap'}),unbekannt=wuerfe.some(w=>trifft(w)===null),bekannt=wuerfe.some(w=>trifft(w)!==null);
  return card('Trefferbild','<div class="tk-paar ea-paar"><figure><figcaption>Trefferkarte</figcaption>'+karte.svg+'<div class="tk-legende">'+(unbekannt?'<span><i class="frei"></i>'+(bekannt?'Ziel unbekannt':'Dart')+'</span>':'')+(!bekannt?'':'<span><i class="ok"></i>Ziel getroffen</span><span><i class="neben"></i>Ziel verfehlt</span>')+'</div></figure><figure><figcaption>Heatmap</figcaption>'+heat.svg+'<div class="tk-legende">'+HEAT_LEGENDE+'</div></figure></div><p class="tk-hinweis">'+k.positionen+' von '+k.n+' Darts mit Position'+(d.ziel&&k.gruppe?.n>=5?'. Kreuz: Mitte deiner Darts. Im gestrichelten Kreis liegt die Hälfte davon.':'.')+(heat.hinweis?' '+heat.hinweis+'.':'')+'</p>'+heatSaetze(heat.heat).map(x=>'<p class="ea-satz">'+esc(x)+'</p>').join(''),'ea-bild');
 }
 function tendenz(d){
  const k=d.karte,s=tendenzSaetze(d),r=streuRadius(d);
  return card('Streuung und Tendenz',(s.length?'<p class="ea-satz">'+s.map(esc).join(' ')+'</p>':'<p class="muted">'+(k.positionen?'Ab fünf Darts mit Position siehst du hier, wohin deine Darts gehen.':'Ohne Positionen aus Autodarts lässt sich keine Streuung berechnen.')+'</p>')+
   '<table class="tk-werte">'+(d.versuche?zeile('Ziel getroffen',d.treffer+' von '+d.versuche,z1(100*d.treffer/d.versuche)+' %'):'')+(r!=null?zeile('Streuung',z0(r)+' mm','Die Hälfte deiner Darts liegt näher an ihrer Mitte.'):'')+(d.versuche?zeile('Längste Serie',d.laengste+(d.laengste===1?' Treffer':' Treffer am Stück')):'')+
   (k.aussen.n?zeile('Neben der Scheibe',String(k.aussen.n),z0(100*k.aussen.n/k.n)+' % deiner Darts'):'')+zeile('Schnitt',z1(d.punkteSchnitt),'Punkte je Aufnahme')+'</table>');
 }
 const felder=d=>d.felder.length?card('Getroffene Zahlen',felderListe(d.felder,{n:d.n,ziel:d.ziel,sektoren:d.karte.aussen.sektoren})):'';
 function verlauf(d){
  const v=d.verlauf,g=d.vergleich,p=d.mass.einheit==='%',punkte=n=>z1(Math.abs(n))+(p?(Math.abs(n)===1?' Prozentpunkt':' Prozentpunkte'):' Punkte');let h='';
  if(g){const satz=g.status==='besser'?'Klar besser als in deinen Einheiten davor.':g.status==='schlechter'?'Klar schwächer als in deinen Einheiten davor. Eine einzelne Einheit sagt noch wenig.':g.status==='gleich'?'Der Unterschied liegt noch im Bereich normaler Schwankung.':'Für ein Urteil sind es noch zu wenige Würfe.';
   h+='<h3>Gegenüber früher</h3><p class="ea-satz">'+(Math.abs(g.differenz)<.05?'Genau dein Schnitt.':'<b class="'+(g.differenz>0?'accent':'')+'">'+punkte(g.differenz)+(g.differenz>0?' mehr':' weniger')+'</b> als im Schnitt davor.')+' '+satz+'</p><table class="tk-werte">'+zeile('Diese Einheit',wertText(d,d.wert))+zeile('Schnitt davor',wertText(d,g.schnitt),g.einheiten+(g.einheiten===1?' Einheit':' Einheiten')+' in den letzten 28 Tagen')+(g.letzte?zeile('Letztes Mal',wertText(d,g.letzte.wert),g.letzte.n+' Darts'):'')+zeile('Bisher beste Einheit',wertText(d,g.beste))+(d.radius!=null&&g.letzte?.radius!=null?zeile('Streuung',z0(d.radius)+' mm','letztes Mal '+z0(g.letzte.radius)+' mm, weniger ist besser'):'')+'</table>';
   if(d.reihe.length){const l=[...d.reihe,{t:null,wert:d.wert,n:d.n}],lab=l.map(x=>x.t?x.t.slice(8,10)+'.'+x.t.slice(5,7)+'.':'jetzt');h+=CH.lineChart({w:560,h:180,labels:lab,unit:p?' %':'',series:[{name:p?'Trefferquote':'Punkte je Aufnahme',color:'var(--accent)',points:l.map((x,i)=>({x:i,y:x.wert,tip:lab[i]+': '+wertText(d,x.wert)+' aus '+x.n+' Darts'}))}]});}
  }else h+='<h3>Gegenüber früher</h3><p class="muted">'+(d.reihe.length?'In den 28 Tagen davor gab es keine gleiche Einheit, die letzte war am '+tag(d.reihe.at(-1).t)+'. Für einen Vergleich ist das zu lange her.':'Das ist deine erste Einheit dieser Art. Ab der nächsten siehst du hier, ob du besser geworden bist.')+'</p>';
  if(v){const e=x=>z1(x)+(v.einheit==='%'?' %':'');h+='<h3>Im Lauf dieser Einheit</h3><div class="scroll"><table class="mini"><tr><th>Darts</th><th>'+(v.einheit==='%'?'Treffer':'Punkte je Aufnahme')+'</th>'+(v.schnitte.every(x=>x.radius!=null)?'<th>Streuung</th>':'')+'</tr>'+v.schnitte.map(x=>'<tr><td>'+x.von+' bis '+x.bis+'</td><td><b>'+(v.einheit==='%'?x.treffer+' von '+x.n+'</b> · '+e(x.wert):e(x.wert)+'</b>')+'</td>'+(v.schnitte.every(y=>y.radius!=null)?'<td>'+z0(x.radius)+' mm</td>':'')+'</tr>').join('')+'</table></div><p class="muted">'+(v.klar?(v.differenz>0?'Zum Ende hin hast du klar öfter getroffen als am Anfang.':'Zum Ende hin hast du klar seltener getroffen als am Anfang.'):v.klar===false?'Anfang und Ende unterscheiden sich nicht klar.':(Math.abs(v.differenz)<.05?'Anfang und Ende sind gleich.':'Am Ende '+z1(Math.abs(v.differenz))+' Punkte '+(v.differenz>0?'mehr':'weniger')+' je Aufnahme als am Anfang.'))+'</p>';}
  return card('Verbesserung und Verlauf',h);
 }
 /** Spiel: Average gegenüber früheren Spielen gleicher Art. d: Ergebnis von partieAuswertung. */
 function spielVergleich(d,art){
  const g=d.vergleich,co=c=>c.chancen?c.erfolge+' von '+c.chancen:'–';if(!g)return card('Gegenüber früher','<p class="muted">'+(d.reihe.length?'In den 28 Tagen davor gab es kein gleiches Spiel ('+esc(art)+'), das letzte war am '+tag(d.reihe.at(-1).t)+'. Für einen Vergleich ist das zu lange her.':'Das ist dein erstes Spiel dieser Art ('+esc(art)+'). Ab dem nächsten siehst du hier, ob du besser geworden bist.')+'</p>');
  const satz=g.status==='besser'?'Klar besser als in deinen Spielen davor.':g.status==='schlechter'?'Klar schwächer als in deinen Spielen davor. Ein einzelnes Spiel sagt noch wenig.':g.status==='gleich'?'Der Unterschied liegt noch im Bereich normaler Schwankung.':'Für ein Urteil sind es noch zu wenige Aufnahmen.',l=[...d.reihe,{t:null,wert:d.average,n:d.n}],lab=l.map(x=>x.t?x.t.slice(8,10)+'.'+x.t.slice(5,7)+'.':'jetzt');
  return card('Gegenüber früher','<p class="ea-satz">'+(Math.abs(g.differenz)<.05?'Genau dein Schnitt.':'<b class="'+(g.differenz>0?'accent':'')+'">'+z1(Math.abs(g.differenz))+' Punkte '+(g.differenz>0?'mehr':'weniger')+'</b> je Aufnahme als im Schnitt davor.')+' '+satz+'</p><table class="tk-werte">'+zeile('Average in diesem Spiel',z1(d.average))+zeile('Average davor',z1(g.schnitt),g.spiele+(g.spiele===1?' Spiel ':' Spiele ')+esc(art)+' in den letzten 28 Tagen')+zeile('Letztes Spiel',z1(g.letztes))+zeile('Bisher bestes Spiel',z1(g.bestes))+zeile('Checkouts',co(d.checkout),'Aufnahmen mit Finishchance, davor '+co(g.checkout))+'</table>'+
   CH.lineChart({w:560,h:180,labels:lab,unit:'',series:[{name:'Average',color:'var(--accent)',points:l.map((x,i)=>({x:i,y:x.wert,tip:lab[i]+': '+z1(x.wert)+' aus '+x.n+' Darts'}))}]}));
 }
 /** Übung mit Gesamtpunktzahl: Ergebnis, Teile und die eigenen früheren Ergebnisse. p: aus punkteUebung. */
 function punkte(p,mode){
  if(!p)return '';const g=n=>n.toLocaleString('de-DE'),l=[...p.reihe,{t:null,score:p.score}],lab=l.map(x=>x.t?x.t.slice(8,10)+'.'+x.t.slice(5,7)+'.':'jetzt'),teil=(t,w,s)=>zeile(t,g(w),s);
  return card('Dein Ergebnis','<div class="metric accent">'+g(p.score)+(p.score===1?' Punkt':' Punkte')+'</div><p class="muted">'+esc(MODES[mode])+(p.max?', höchstens '+g(p.max)+' möglich':'')+'</p><p class="ea-satz">'+(!p.anzahl?'Das ist dein erstes Ergebnis in dieser Übung. Ab dem nächsten siehst du hier den Vergleich.':p.neu?'<b class="accent">Neuer Bestwert.</b> Bisher waren es '+g(p.bestes.score)+' am '+tag(p.bestes.t)+'.':p.score===p.bestes.score?'Bestwert eingestellt, zuerst geschafft am '+tag(p.bestes.t)+'.':'Dein Bestwert bleibt '+g(p.bestes.score)+' vom '+tag(p.bestes.t)+'.')+(p.letztes?' Beim letzten Mal waren es '+g(p.letztes.score)+'.':'')+'</p>'+
   (p.teile?'<table class="tk-werte">'+teil('Teil 1, 10 bis 15',p.teile[0],'höchstens 1.050')+teil('Teil 2, Doppel',p.teile[1],p.doppel+' von 21 getroffen')+teil('Teil 3, 15 bis 20',p.teile[2],'höchstens 1.230')+teil('Single, Doppel und Triple in einer Aufnahme',p.shanghais,'von 12 möglichen, je 100 Punkte extra')+'</table>':'')+
   (p.je?'<table class="tk-werte">'+['3 Punkte','2 Punkte','1 Punkt','Nicht geschafft'].map((t,i)=>teil(t,p.je[i],['mit 2 Darts, bei der 99 mit 3','mit 3 Darts','mit 4 bis 6 Darts','in sechs Darts'][i])).join('')+'</table>'+(p.offen.length?'<p class="muted">Offen geblieben: '+p.offen.join(', ')+'.</p>':''):'')+
   (p.anzahl?CH.lineChart({w:560,h:180,labels:lab,unit:'',series:[{name:'Punkte',color:'var(--accent)',points:l.map((x,i)=>({x:i,y:x.score,tip:lab[i]+': '+g(x.score)}))}]}):''));
 }
 return {punkte,spielVergleich,bilder,tendenz,felder,verlauf,tendenzSaetze,zielName};
}

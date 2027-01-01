// Hilfe-Knöpfe: ergänzt zu bekannten Feldnamen und Kartenüberschriften ein „?“ mit Erklärung (Mouseover, Antippen, Tastatur).
const H=[
 [/^turniername|^name$|^spielername/,'Frei wählbarer Name. Er erscheint in Listen, Statistiken und Sicherungen.'],
 [/^teilnehmer \(eine zeile/,'Ein Name pro Zeile. Mit den Knöpfen darüber fügst du Spieler aus deiner Spielerliste, Gäste oder Computer ein. Mindestens vier Teilnehmer.'],
 [/^spieler \(eine zeile/,'Ein Name pro Zeile, 2 bis 8 Spieler. Bei Teams bleibt das Feld leer.'],
 [/^teams \(optional/,'Eine Zeile je Team, Schreibweise: Teamname: Spieler1, Spieler2.'],
 [/^runden/,'Anzahl der Runden im Schweizer System. Leer lassen: die App wählt eine passende Zahl.'],
 [/^gruppen$/,'In wie viele Gruppen die Teilnehmer aufgeteilt werden. In jeder Gruppe spielt jeder gegen jeden.'],
 [/^plätze je gruppe/,'Wie viele Spieler pro Gruppe in die K.-o.-Runde kommen.'],
 [/^legs bis sieg|^gewinnlegs|^legs rechts|^legs links|^legs gegner/,'Ein Leg ist ein Spiel von 501 (oder dem gewählten Wert) bis auf null. „Legs bis Sieg“ ist die Zahl, die zum Matchgewinn nötig ist.'],
 [/^gewinnsets|^gewinnsätze|^sets/,'Ein Satz besteht aus mehreren Legs. Wer die eingestellte Zahl Sätze gewinnt, gewinnt das Match.'],
 [/^auslosung/,'Zufällig mischt die Teilnehmer. „Reihenfolge der Spielerliste“ setzt sie genau so ins Turnier, wie sie aufgelistet sind.'],
 [/^grand final/,'Im Doppel-K.-o. kommt der Sieger des Verliererbaums ins Finale. „Reset“ heißt: gewinnt er, wird noch ein Entscheidungsspiel gespielt, weil er dann auch erst eine Niederlage hat.'],
 [/^anwurf|^reihenfolge/,'Wer das Leg beginnt: wechselnd, zufällig, fest oder per Ausbullen (jeder wirft auf Bull, der Nähere beginnt).'],
 [/^ausbullen im leg/,'Nach so vielen Darts je Spieler ohne Sieger wird das Leg durch Ausbullen entschieden: jeder wirft einen Dart auf Bull, der Nähere gewinnt.'],
 [/^out-regel|^in-regel/,'Double-Out: das Leg muss mit einem Double (oder dem Bullseye) beendet werden. Straight: jedes Feld zählt. Double-In: erst ein Double öffnet das Leg.'],
 [/^startpunkte|^spielmodus/,'Mit wie vielen Punkten jeder startet, meistens 501. Weniger Punkte machen das Leg kürzer.'],
 [/^zielfeld|^ziel$/,'Das Feld, auf das du wirfst, zum Beispiel T20 (Triple 20), D16 (Double 16), SB (Bull außen), DB (Bullseye).'],
 [/^zeitraum/,'Welche Spanne ausgewertet wird. Kürzere Zeiträume zeigen deine aktuelle Form, längere den Trend.'],
 [/^average/,'Der Average ist der Durchschnitt der Punkte pro 3 Darts (3-Dart-Average). Je höher, desto besser.'],
 [/^checkout/,'Checkout ist das Beenden eines Legs mit dem letzten Dart. Die Quote zeigt, wie oft du bei einer Chance getroffen hast.'],
 [/^gegner nach profil/,'Wählt den Computer nach deinem tatsächlichen Average der letzten 30 Tage aus.'],
 [/^computerstil|^computer-spielstil|^spielstil/,'Wie der Computer wirft: klassisch oder mit einem Stil (zum Beispiel stark auf Triple 20). Die Stärke bleibt vergleichbar.'],
 [/^einstiegsschätzung|^dein geschätzter average/,'Eine grobe Schätzung deines Averages für den Einstieg. Mit echten Matches ersetzt die App sie durch deine Daten.'],
 [/^datenquelle|^bevorzugte eingabequelle/,'Woher die Darts kommen: Handeingabe, eigene Kamera oder die Autodarts-App. Nicht gleichzeitig eingeben.'],
 [/^sicherungsordner/,'Ordner auf deinem PC, in den die automatische Sicherung schreibt. Gelöscht werden nur Dateien dieser App.'],
 [/^alle … stunden/,'Wie oft gesichert wird, solange das Programm läuft.'],
 [/^anzahl sicherungen/,'So viele der neuesten Sicherungen bleiben. Ältere werden nach einer Sicherung gelöscht. Die neueste bleibt immer.'],
 [/^älter als/,'Sicherungen, die älter sind, werden gelöscht. 0 schaltet das ab.'],
 [/^automatisch sichern/,'Schaltet die regelmäßige Sicherung in den gewählten Ordner ein.'],
 [/^barrel|^shaft|^flight|^spitze/,'Teil deines Dart-Materials. Wenn du das notierst, vergleicht die App deine Ergebnisse je Setup.'],
 [/^gewicht/,'Gewicht des Darts in Gramm, optional.'],
 [/^darts je versuch|^darts je block|^darts übrig/,'Wie viele Darts ein Versuch oder ein Übungsblock hat.'],
 [/^restpunkte|^rest vor/,'Die Punkte, die noch bis null fehlen.'],
 [/^plan|^finishweg/,'Der Weg über drei Darts bis zum Checkout, zum Beispiel T20 D20.'],
 [/^teilnehmer auswählen/,'Haken setzen für Spieler aus deiner Liste. Computer legst du unten mit Stufe und Anzahl fest. Gäste trägst du unter „Gäste“ ein.'],
 [/^wettbewerb/,'Die Karriere besteht aus Ligasaison und Pokal. Hier wählst du, welchen du ansehen willst.'],
 [/^anzeige/,'Filter für die Liste darunter.'],
];
const C=[
 [/^fehlwurf-analyse/,'Zeigt, welche Felder du am häufigsten verfehlst und in welche Richtung. Daraus entstehen Übungsvorschläge.'],
 [/^deine wm-bilanz/,'Deine Ergebnisse gegen die WM-Sieger, die du hier gespielt hast.'],
 [/^autodarts/,'Autodarts Desktop muss laufen. Die App liest die Würfe lokal, es wird nichts ins Internet gesendet.'],
 [/^automatische sicherung/,'Speichert deine Daten regelmäßig als Datei in einen Ordner deiner Wahl und räumt alte Sicherungen auf.'],
 [/^dein nächster schritt/,'Die App sucht dein schwächstes Feld und schlägt die passende Übung vor.'],
 [/^grafiken/,'Interaktive Diagramme. Fahre mit der Maus über Punkte und Balken (am Handy: antippen), um Zahlen und Häufigkeit zu sehen.'],
 [/^performance center|^leistungsprofil/,'Zusammenfassung deiner Leistung über 7, 30 und 90 Tage.'],
 [/^materialvergleich/,'Vergleicht deine Ergebnisse mit verschiedenen Dart-Setups.'],
 [/^schweizer system/,'Alle spielen mehrere Runden. In jeder Runde treffen Spieler mit ähnlicher Punktzahl aufeinander. Niemand scheidet aus.'],
 [/^gruppenturnier/,'Spieler werden in Gruppen eingeteilt, jeder spielt in seiner Gruppe gegen jeden. Die Besten kommen in die K.-o.-Runde.'],
 [/^k\.o\.-turnier/,'Wer verliert, scheidet aus. Der Sieger bleibt übrig.'],
 [/^neues turnier/,'Doppel-K.-o.: Erst nach der zweiten Niederlage scheidest du aus. Computer können mitspielen und spielen ihre Matches selbst.'],
 [/^liga$/,'Jeder spielt gegen jeden. Punkte für Siege, am Ende steht eine Tabelle.'],
];
const norm=t=>String(t??'').replace(/\s+/g,' ').trim().toLowerCase();
const find=(list,t)=>{for(const [re,txt] of list)if(re.test(t))return txt;return null;};
function mark(el,txt,where){
  const s=document.createElement('span');s.className='help';s.tabIndex=0;s.setAttribute('role','img');s.setAttribute('aria-label','Hilfe: '+txt);s.dataset.tip=txt;s.textContent='?';
  where(s);
}
export function applyHelp(root=document){
  if(typeof root?.querySelectorAll!=='function'||typeof document?.createElement!=='function')return;
  for(const l of root.querySelectorAll('main label')){
    if(l.querySelector('.help'))continue;
    const own=[...l.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ');
    const t=norm(own)||norm(l.textContent);if(!t||t.length>90)continue;
    const txt=find(H,t);if(!txt)continue;
    const first=[...l.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
    mark(l,txt,s=>first?first.after(s):l.append(s));
  }
  for(const h of root.querySelectorAll('main .card > h2, main .card > h3, main .card > h1')){
    if(h.querySelector('.help'))continue;
    const txt=find(C,norm(h.firstChild?.textContent??h.textContent));if(!txt)continue;
    mark(h,txt,s=>h.append(s));
  }
  // Eingabehilfen: Zahlenfelder mit Ziffernblock, Namensfelder ohne Autokorrektur-Störung
  for(const i of root.querySelectorAll('main input[type="number"]:not([inputmode])'))i.setAttribute('inputmode','numeric');
  for(const i of root.querySelectorAll('main input[name="name"],main textarea[name="players"]')){i.setAttribute('autocomplete','off');i.setAttribute('autocapitalize','words');i.setAttribute('spellcheck','false');}
}

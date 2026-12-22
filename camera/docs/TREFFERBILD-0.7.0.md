# Trefferbildanalyse und Vergleich 0.7.0-alpha

## Anwendung
Feste Zielfeldwahl beim Sitzungsstart. Jeden Dart kontrollieren und bestätigen. Abschnitt 7 zeigt das geschätzte Trefferbild in Board-mm. Abschnitt 8 liest zwei exportierte abgeschlossene Messsitzungen lokal; Vergleich delta = B minus A. Für Singles vor Analyse Innen- oder Außenbereich wählen, wenn dies tatsächlich das Trainingsziel war. Kein einzelner Sollpunkt für SB. Die Auswahl ist nur eine Analyseannahme, nicht eine Änderung der Messung.

## Metriken
- Messabdeckung = behaltene Koordinaten / alle bestätigten Darts. Keine Koordinaten aus Trefferfeld geschätzt.
- Zielfeldquote = bestätigte Treffer im festgelegten Zielfeld / alle bestätigten Darts. Nicht nur gemessene Darts.
- Arithmetischer Schwerpunkt, RMS-Radius = sqrt(Mittel(r²)), r Abstand zum Schwerpunkt; R80 = linear interpoliertes empirisches 80%-Quantil, kein Konfidenzintervall.
- Kovarianzellipse: Populationskovarianz, Achsen sqrt(Eigenwert), 1 SD, nicht 68%-Konfidenzregion. Bei 1 Punkt ist keine Gruppierungsinterpretation möglich.
- RMS-Zielabweichung vom nominellen Ring-/Sektormittelpunkt. Horizontal X positiv rechts, Y positiv unten. Zielmittelpunkt ist keine gemessene Zielabsicht. Gruppierung und Zielgenauigkeit strikt getrennt.
- Aufnahme-Streuung: Mittel der RMS-Radien nur bei vollständig gemessenen drei Darts, keine Ergänzung fehlender Koordinaten.
- Warnschwellen 10 Messpunkte, 60% Abdeckung, 5 mm nomineller Bias sind vorsichtige Ingenieurannahmen, keine wissenschaftlich validierten Coachinggrenzen.

## Grenzen
Schätzungen beruhen auf Kamera-Projektion und menschlicher Feldbestätigung, nicht unabhängiger metrischer Referenz. Fehlende Koordinaten können besonders schwierige Treffer systematisch auslassen. Freie/gemischte Ziele dürfen nicht als Zielpräzision interpretiert werden. Vergleich nur bei gleichen festen Zielen, Board und Equipment; andere Kalibrierung wird gewarnt. Keine kausale Leistungs- oder Signifikanzbewertung. Keine echte AutoDarts-Verbindung, keine native Hintergrund-Videoverarbeitung.

## Nachweise
104/104 Node-Tests. Zehn neue analytische Tests, alter simulierter UI-Test durch Export und Vergleich ergänzt. CLI tatsächlich auf zwei künstlichen 12-Dart-Testdateien ausgeführt: Gruppenradius 3 mm → 1 mm, Delta -2 mm, jeweils 100% Messabdeckung. out/shot-comparison-synthetic-0.7.0.json ist ausdrücklich künstlich erzeugt und kein Referenzwert für tatsächliche Spieler oder Kameras. Chromium-Start versucht; Wrapper vorhanden, Binärdatei fehlt (out/browser-attempt-0.7.0.log). Kein echter Browser-, Windows- oder Hardwaretest.

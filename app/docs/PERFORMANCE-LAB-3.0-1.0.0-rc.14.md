# RC14 · Performance Lab 3.0 und CPU-Integration

Stand 21.12.2026. Private Testversion; keine Veröffentlichung.

## Einstieg
- Windows: ZIP separat entpacken, START-WINDOWS.bat ausführen (Node >=20); die im Starter angezeigte Adresse öffnen. Alte Daten nicht löschen; vorher Backup aus der bisherigen App exportieren. Browser/Origin kann einen anderen Speicher haben.
- Mehr → Performance Lab → Langzeit-Messlabor öffnen.
- Bei eigenen Sitzungen Referenzsitzung, Zielfeld und 4/8/12 Wochen wählen. Der Stichtag ist das Ende der ausgewählten Sitzung, nicht die aktuelle Uhrzeit. Leere Zeiträume ergeben keine Quote.
- Mehr → Sparringscenter PRO → Feine CPU-Zielstärke (Testversion). Auf Augenhöhe, +5 oder +10. Die bestehende Stufen-/Spielstilwahl bleibt separat verfügbar.

## Schnittstelle
`labLongitudinal(history,{reference,target,asOf,weeks,timeZone,allowDemo})` aus modules/src/lab-longitudinal.mjs erwartet kanonische Sitzungen v2, keine ungeprüften Rohdateien. Berechnet ausschließlich einen Bericht; verändert nichts. Neueste Revision pro Identität; Spieler, Quelle, Board und Kalibrierung fest. Sitzung vollständig im Fenster, Endtag bestimmt 7-Tage-Block. Überlappungen und doppelte Event-IDs sperren die Auswertung. Setup-Vergleich aus demselben Zeitfenster; Hauptbericht nur für Referenz-Setup. Demo nur opt-in, nicht exportierbar.
- Treffer: dokumentiertes Ziel gleich Treffer. Widerspruch zwischen Feld und Koordinate wird ausgeschlossen, unbekannte Zielangabe nicht als Fehlwurf behandelt. Vergleiche ab 60 konfliktfreien Zielwürfen, 2 Sitzungen, 2 Tagen und >=80% konfliktfreien Zielwürfen. Wilson-Intervalle rein deskriptiv, keine Korrektur für Abhängigkeit innerhalb einer Sitzung.
- R50/R90: empirischer Quantilabstand vom expliziten Zielpunkt (nearest rank), nicht Radius um die Trefferwolke. Bias = Mittel der X-/Y-Abweichung; centeredRms = RMS um beobachteten Schwerpunkt. mm-Metriken ab 20 vollständigen positions- und zielpunktbekannten Zielwürfen mit genau gleichem Zielpunkt. Kein mm-Vergleich bei unvollständiger Messung oder anderem Zielpunkt.
- Dartreihenfolge nur aus vollständigen Dreieraufnahmen auf gleiches Ziel, ohne Feldkonflikte. Räumliche Auswertung nur bei vollständiger Positionsabdeckung ≥20 Aufnahmen aus ≥2 Sitzungen. Übergangsquoten bedingt auf tatsächlichen vorherigen Treffer/Fehlwurf; je Gruppe 20 Beobachtungen aus 2 Sitzungen. Keine Kausalität oder Ermüdungsdiagnose.
- Bei eindeutig schwächstem Dart und ≥15 Prozentpunkten Abstand zwischen bester und schwächster Reihenfolge: 90-Dart-Übung. Sonst 30 Darts als Referenz. Manuelles Training bleibt separat, kein künstlicher Kameraimport.
- Trefferbild zeichnet nur tatsächlich gemessene konfliktfreie Koordinaten; außerhalb der Ansicht liegende Punkte werden gezählt. JSON-Export enthält Bericht und gültige gemessene Punkte, keine Testdaten.

## CPU-Integration
Claude-Engine 0.14.0-interim unverändert übernommen; RC11 aus seinem Gesamtpaket ausdrücklich nicht über die App kopiert. Engine-compat unverändert.
Neuer Host-Replay-Tag `0.14.0-strength-v2` schützt neue Saves vor Verwechslung mit alten Tags (0.2.2, 0.10.0). Aktuell nur menschlicher Spieler gegen einen CPU in 501 Straight-In / Double-Out, mit globaler Stärke v2 und botVersion 1. v1-Stärke, per-Spieler-Stärke und botVersion 3 bleiben im Host gesperrt. Die Engine selbst unterstützt weitere Modi, diese sind in der UI nicht für feine Zielstärke freigegeben. Keine nachträgliche Änderung einer laufenden Partie. Neue Ziele aus eigenen 501-Matches (30/90 Tage oder explizite Einstiegsschätzung). Keine Stilkalibrierung, keine echte Gewinnprognose. Kein stilles Klemmen außerhalb 20–110.
Bei späterer Änderung der Kalibrierung muss dieser Host-Tag durch eine neue Replay-Version ergänzt werden; alte Kalibrierung/Engine für alte Matches erhalten. Kein Export neuer Saves in ältere App-Versionen versprechen.

## Audit / Nachweise
- Eingehendes SHA256SUMS.txt geprüft.
- Engine-Dateien mit eingehendem Engine-Paket verglichen; keine Abweichung. Engine-compat mit RC13 verglichen, unverändert.
- Claudes Rohdaten nachgerechnet: 148 Seed-Zeilen, 74 gepoolte Ziel/Modus-Zeilen; maximale gepoolte Abweichung 1,158 Punkte; keine Abbrüche. 348 Duell-Zeilen, gepoolte Winrates 50,16%, 60,53%, 69,45% für 0/+5/+10. Keine Neu-Simulation aller dieser Zeilen.
- Eigene unabhängige Simulation Node 24, Seed 303, 501, 2.000 Legs je Ziel (10.000 insgesamt); mit neuem Engine-Hash a8c071da5c1928fa (identisch zum gelieferten Rohdatensatz). Soll/Ist: 20/20,03; 45/45,09; 65/64,77; 90/90,67; 110/110,02. Keine Abbrüche. Rohdaten out/rc14-strength-independent.jsonl.
- Reproduktion im engine/-Ordner: node tools/strength-sim-014.mjs --design sim --mode 501 --seeds 303 --legs 2000 --targets 20,45,65,90,110 --calib on --out ../out/rc14-strength-independent.jsonl
- 1225/1225 Gesamttests (Node 24.24.0, siehe Log). Neue Langzeitfälle und Host-Gate, Speichern, Wiedergabe, Manipulation, UI verdrahtet. Eine anschließende reine Hinweistext-Korrektur separat mit Sparring- und UI-Test geprüft.
- Browser-Test tatsächlich versucht, Chromium fehlt (/usr/lib/chromium/chromium not found). Keine realen Browser-/iPhone-Gerätetests oder Screenshots. UI-Test nutzt simuliertes DOM.
- Keine reale Autodarts-Kamera verbunden; keine neuen API-Endpunkte erfunden. Keine Live-Veröffentlichung, keine Migration realer Nutzerdaten durchgeführt.
- Kameraqualität, Vergleichsschwellen und Übungskriterien sind bewusst konservative Produktentscheidungen; mit echten Daten prüfen.

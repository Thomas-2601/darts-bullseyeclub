# Audit 0.2.1 / Integration 0.3.1

## Ergebnis
81 Originaltests bestanden. Integration mit ChatGPT 0.3.0: 185 Tests (81+91+13) vor Erweiterungen. Zusätzlich 7 Bridge-Tests und 14 Karriere-Tests: 206 insgesamt. Engine unverändert. Zwei Original-Simulationen zu 10.000 Legs je Seed vollständig reproduziert, CSVs byteidentisch. Erneut zwei korrigierte Statistik-Simulationen über den Adapter ausgeführt, insgesamt weitere 20.000 Legs. Beide Teilnehmer und Gesamt-Averages in allen Stufen und beiden Seeds im Zielbereich. Maximale Differenz der veröffentlichten Spieler-Averages: 1,85 (Seed 987654, Level 9), nicht 1,5.

## Korrekturen / offene Zahlen
Bob's 27: 3 Darts je Ziel, nur exakter Doppel-Treffer addiert 2N; bei drei verfehlten Zielen einmal -2N. Single/Triple oder falsches Doppel sind kein Zieltreffer. Solo/Mixed-Hits Test belegt Übereinstimmung mit unserem Trainingsmodul. Erfinder beschreibt Ende bei <=0; aus Startwert 27 und ganzzahligen geraden Deltas ist 0 nicht erreichbar. Multiplayer-Last-Man-Standing und Gleichstand aktuell als eigene Engine-Variante interpretieren.
Quelle: Bob Anderson im Dr. Darts Newsletter Juni 2014, Seite 3, https://darts501.com/dr-darts-newsletter-archive/dr-darts-newsletter-archive-issue-49.pdf

Original-Simulationsscript 0.2.1 berechnet die First9-Summe ohne Division durch 3 und schließt ggf. kurze Verlierer-Legs ein. finish_dart_pct ist Finishes / alle Darts, keine gezielte Checkout-Quote. 100/140/180 sind disjunkte Klassen. Korrigierte Dateien verwenden tatsächliche First9-Averages, Checkout-Zielversuche, exaktes Doppel-Ziel, finishbare Visits und kumulative Score-Schwellen. Anwurf wechselt wie im Original. Alle corrected CSVs aus echter Engine, keine geschätzten Daten.

## P0: Importprüfung noch nicht vollständig
tools/reproduce-open-issues.mjs reproduziert:
- IMPORT-ORDER-OUT-OF-RANGE: importMatch akzeptiert order [8,9] bei zwei Spielern. currentPlayer ist undefined.
- IMPORT-INVALID-BOT: importMatch akzeptiert bot 99.
- IMPORT-INVALID-HISTORY: importMatch akzeptiert history=[{}]; Undo lässt nur history stehen, restlicher State gelöscht.
- IMPORT-BOB-INVALID-SCORE: importBob akzeptiert score='invalid'.

Claude soll vollständige Rekursions-/Schema-Validierung bzw. sicheres Replay für gespeicherte Spielzustände und Undo-Snapshots entwickeln. In App bis dahin fremde Importdaten vor Speicherung validieren, originale Datei erhalten und Fehler melden. Normale JSON-Speicherung und Wiederherstellung sind getestet, kein Nachweis sicherer Fremdimporte. Keine Browserfreigabe. Potenzielle weitere offene Themen: Speicherkosten voller Undo-Snapshots bei langen Matches; Cache-Grenze oberhalb 180; UI-Aktion Undo pro Dart vs. Besuch. Nicht als neue bestätigte Bugs gewertet ohne weitere Tests.

## Adapter
0.2.1 liefert attemptedPoints und creditedPoints; Adapter verlangt diese bei version 2, prüft sie gegen Treffer/Visit, lehnt positive Gutschrift bei voided ab und braucht nicht mehr die alte points-Alias-Spalte. 0.2.0 Records ohne version 2 behalten bisherigen Fallback. Neue Integrationstests prüfen JSON-RNG-Replay, kompletter Bot-Visit-Undo, Credits, Bob-Solo-Konsistenz und alte Daten.

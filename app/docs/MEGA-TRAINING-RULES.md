# Trainingskatalog 0.5.0
Alle Übungen sind Solo-Module, unabhängig von Claudes Multiplayer-Engine.
Trefferfeld wird explizit eingegeben; kein Kameraschätzwert. Konfiguration
und Seed gehören zur Leistung, Bestwerte nur für gleiche Konfiguration.
Die 17 bestehenden Modi bleiben erhalten.

| ID neu | Standard | Auswertung |
|---|---|---|
| 180-hunt | 20 Aufnahmen | Anzahl echter 180er |
| ton-hunt | 20 Aufnahmen, threshold 100 | Aufnahmen ab Schwelle |
| scoring-ladder | 15 Aufnahmen, start 60, step 20 | Erfolgszahl, Schwelle ± Schritt (20–180) |
| score-race | limit 30, goalPoints 500 | Punkte, Ziel erreicht; kürzeste erfolgreiche Dartanzahl |
| single-clock | limit 100, includeBull true | S1…S20, optional SB |
| bull-practice | limit 30, target DB | exakte Treffer auf SB oder DB |
| d16-marathon | limit 30 | exakte D16-Treffer |
| d20-marathon | limit 30 | exakte D20-Treffer |
| double-ladder | limit 100, hitsPerTarget 2 | D20,D16,D10,D8,D5,D4,D2,D1,DB |
| triple-ladder | limit 100, hitsPerTarget 2 | T20 bis T1 |
| neighbor-switch | limit 30, segment 20 | Ziel und echte Board-Nachbarn nacheinander |
| bed-cycle | limit 30, segment 20 | S/D/T desselben Felds |
| finish-170 | darts 3, attempts 10 | Rest 170, Double-Out |
| finish-40 | darts 3, attempts 10 | Rest 40, Double-Out |
| finish-32 | darts 3, attempts 10 | Rest 32, Double-Out |
| checkout-sudden | min 2, max 80, darts 3, attempts 10 | erste erfolglose Aufgabe beendet Session |
| checkout-streak | min 2, max 80, darts 3, attempts 10, streakGoal 3 | erfolgreiche Serie, Ende bei Ziel oder Limit |
| pressure-9 | Rest 121, darts 9, attempts 10 | wiederholbares Drucktraining (keine Messung psychischer Belastung) |

Dartlimit 1–1000; Runden/Versuche 1–100; Checkout-Budget 1–9.
Checkout-Aufgabe wählt nur einen Rest mit möglichem Finish innerhalb von
min(3, Budget) Darts. Bust setzt die betroffene Aufnahme zurück und verbraucht
ihre restlichen Slots; für Statistik werden ausschließlich real eingegebene
Darts gezählt. Frühzeitiges Finish beendet die Aufgabe.

## Regelentscheidungen für Claude
- Variante 121 Ladder: Start 121, drei Aufnahmen / neun Darts, Double-Out.
  Standardbereich 101–170, 10 Versuche. Bei Erfolg auf die nächsthöhere
  mathematisch finishbare Zahl wechseln, bei Misserfolg auf die nächstniedrigere;
  an Bereichsgrenzen bleiben. Nicht finishbare Restwerte überspringen.
  Bust gilt pro Aufnahme, nicht für den gesamten Neun-Dart-Versuch.
  Das ist unsere explizite App-Trainingsregel, keine Behauptung, dass alle
  Vereine dieselbe Variante spielen. Multiplayer-Spielregeln separat definieren.
- 170 Shootout Solo: jedes Mal wieder bei 170 starten, Budget konfigurierbar,
  Standard drei Darts. Ein Multiplayer-Wettkampf benötigt eigene Siegbedingung.
- Bob's 27: Double-Treffer addieren 2N. Nur eine gesamte Aufnahme ohne Treffer
  zieht 2N einmal ab. Single und Triple zählen nicht als Double-Treffer.
  Bull als D25, Ende bei negativer Punktzahl. Kein konkurrierendes Umschreiben
  der Engine-Regel in diesem Paket.

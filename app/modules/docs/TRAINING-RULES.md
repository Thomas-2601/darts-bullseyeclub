# Trainingskatalog

Bewusst definierte Varianten; Bezeichnungen allein legen keine weltweit einheitliche Regelvariante fest. UI zeigt die Regeln vor dem Start. Jede Session ist pro Spieler gespeichert und über Events reproduzierbar.

| Modus-ID | Standard / konfigurierbar | Regel und Ergebnis |
|---|---|---|
| 100-20 | 100 Würfe | Punkte nur auf Segment 20 (S/D/T); Treffer und Punkte |
| 100-19 | 100 | analog 19 |
| 100-18 | 100 | analog 18 |
| segment | target: 20, limit: 30 (1–1000) | Ziel Zahl 1–20/25 oder konkretes S/D/T/SB/DB; nur Zielpunkte |
| high-score | rounds: 10 (1–100) | 3 Darts je Runde; maximale Gesamtsumme |
| count-up | rounds: 10 (1–100) | additive Gesamtsumme; dieselbe Aufgabe wie High Score. Seit 01.01.2027 nicht mehr zur Wahl (`DOPPELTE_UEBUNGEN`), alte Einheiten bleiben lesbar |
| jdc-challenge | fest, 57 Darts | je 3 Darts auf 10–15, je 1 Dart auf D1–D20 und DB, je 3 Darts auf 15–20. Teil 1 und 3: Feldwert, S+D+T in einer Aufnahme +100. Teil 2: Doppel 50, DB 100, SB 0 (Quellen legen SB nicht fest, hier zählt nur DB). Höchstens 3380 |
| catch-40 | fest, Reste 61–100, 6 Darts je Rest | Double-Out der Reihe nach; 2 Darts 3 Punkte, 3 Darts 2, 4–6 Darts 1; 99 mit 3 Darts 3 Punkte. Bust: Rest vom Beginn der Aufnahme, übrige Darts der Aufnahme entfallen (Hausregel wie bei allen Checkout-Übungen). Höchstens 120 |
| double-clock | limit: 300 (1–1000), includeBull: true | D1–D20 (+DB optional), Treffer rückt genau ein Feld weiter; kleinste Dartzahl bei Abschluss |
| triple-clock | limit: 300 (1–1000) | T1–T20, Treffer rückt weiter |
| checkout-121 | min 101, max 170, start 121, darts 9, attempts 10 | Double-Out Ladder; Erfolg +1, Misserfolg -1 (überspringt nicht finishbare Werte; am Rand bleibt Ziel). Bis 9 Slots, Bust verwirft aktuelle Aufnahme, nicht vorherige |
| checkout-random | min 2, max 170, darts 3, attempts 10 | deterministische Zufallsziele aus mathematisch finishbaren Werten; Double-Out |
| matchdart | min 2, max 170, darts 1, attempts 10 | immer finishbare Ein-Dart-Doppelziele; ein Versuch je Aufgabe |
| shanghai | rounds: 7 (1–20) | Ziel 1–n, je 3 Darts; nur Zielpunkte. S/D/T desselben Ziels in einer Runde beendet sofort mit Shanghai |
| halve-it | 9 Runden, Start 40 | Ziele 20,19, beliebiges Doppel,18,17, beliebiges Triple,16,15, Bull (SB/DB). Keine Treffer je 3 Darts: Gesamtpunktzahl halbiert, abrunden. Sonst Zielpunkte addiert |
| bobs-27 | Start 27, 21 Ziele | D1–D20, DB; je drei Darts. Treffer addieren Doppelwert. Erst nach drei Darts ohne Treffer wird der Doppelwert einmal abgezogen. Unter 0 beendet die Runde; Null bleibt spielbar |

Checkout-Optionen: darts 1–9, attempts 1–100, min/max 2–170; bei 121 muss start im Bereich und finishbar sein. Zufallsziele sind mit höchstens drei Darts finishbar, auch wenn neun Slots bereitstehen. Bust überspringt übrige Slots derselben Aufnahme, zählt sie nicht als geworfene Darts. Kein Double-In/Master-Out in Trainingsmodi. Matchdart ist ein Ein-Dart-Standardtraining, keine KI-Drucksimulation; optional kann es mit mehr Slots konfiguriert werden.

Die Bob-Variante ist ein eigener Trainingsmodus. Die bestehende Bob-Funktion von Claude wurde nicht verändert. Codex kann nach Abstimmung die alte Anzeige auf das neue Modul umstellen; Ergebnisse müssen wegen abweichender Altregeln getrennt bleiben.

## UI-Handoff
- Startmaske: Ziel, Runden, Versuche, Regeln, Rekord (identische Config).
- Laufende Session: Großes Ziel und Rest, tatsächliche Darts, Runde, Treffer/Quote, S/D/T oder Dartboard, Miss, Undo, Abbrechen.
- Checkout: angezeigte verbleibende Slots getrennt von tatsächlichen Darts; Checkout-Assistent aus Claudes Engine.
- Ergebnis: Score, Trefferquote (nur Zielmodi), Checkout-Erfolge/Versuche (nur Checkout), Rundengrund, Vergleich mit gleicher Konfiguration, Wiederholen.
- Trainingscenter: Scoring, Doppel/Triple, Checkout, Präzision, Druckübungen. Kein Überschreiben des alten Training-Hubs vor Regressionstests.

# Testbericht 0.3.0 (Zwischenrelease)

Alle Zahlen stammen aus `npm test` im Paket. Keine Zahl ist geschätzt.

| Datei | Tests | Ergebnis |
|---|---|---|
| tests/engine.test.js | 43 | bestanden |
| tests/regression-0.2.1.test.js | 38 | bestanden |
| tests/regression-0.2.2.test.js | 40 | bestanden |
| tests/modes-atc.test.js | 19 | bestanden |
| tests/modes-cricket-killer.test.js | 22 | bestanden |
| tests/modes-rounds.test.js | 11 | bestanden |
| tests/modes-ladder121-bots.test.js | 16 | bestanden |
| **Gesamt** | **189** | **189 bestanden, 0 fehlgeschlagen** |

Lauf: `npm test` (Node-Testrunner, Ausführung in dieser Umgebung).

## Abgedeckt
- 121-Training: Ladder-Regel (Erfolg höher, Fehlschlag tiefer), Bust, 9-Darts-Grenze, Undo, Trainingsende, Import.
- Variantenspezifische Bots: Double und Triple treffen seltener als Standard, Cut-Throat weicht von Standard ab, Stufen sind monoton.
- Regeltests für jeden Modus (Treffer, Marks, Punkte, Siege, Gleichstand).
- Grenzfälle: ungültige Felder und Triple-Bull werden vor jeder Änderung abgelehnt, Spielende blockiert weitere Darts.
- Undo einzelner Darts in allen neuen Modi.
- Computergegner: gleicher Seed ergibt gleichen Verlauf, höhere Stufen sind schneller.
- Import/Export: gültige Stände werden übernommen, manipulierte (Wurf, Punkte, Zufallszustand) abgelehnt.

## Nicht abgedeckt
- Mehrspieler-Ausgleich und Anwurf-Entscheidung (noch nicht implementiert).
- Cricket Tactics unterscheidet sich bei Bots nicht von Standard (siehe OPEN-ISSUES).
- Speicherwachstum der neuen Modi (nur qualitativ, ohne Messung).
- Performance-Grenzen über 8 Spieler hinaus (Obergrenze 8 ist im Code erzwungen, nicht getestet).
- Node 18 (nicht geprüft).

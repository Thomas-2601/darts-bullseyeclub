# Changelog

## 0.3.0 (Zwischenrelease)

### Neu
- Modus Around the Clock: Standard, Double, Triple (`src/engine/modes/around-the-clock.js`).
- Modus Cricket: Standard, Cut-Throat, No Score, Tactics (`src/engine/modes/cricket.js`).
- Modus Killer (`src/engine/modes/killer.js`).
- Punkte-Spiele Count Up, High Score, Halve It, Shanghai (`src/engine/modes/rounds.js`).
- 121-Training mit Ladder-Regel (`src/engine/modes/ladder121.js`): Start 121, neun Darts, Erfolg eine finishbare Restzahl höher, Fehlschlag eine tiefer.
- Variantenspezifische Computergegner (`src/engine/modes/bot-profile.js`): Trefferfaktoren je Feldtyp (nicht kalibriert). Around the Clock zielt auf das Feld der Variante, Cricket Cut-Throat wählt die Ziele nach offenen Gegnern.
- Gemeinsamer Undo-Verlauf für die neuen Modi (`src/engine/modes/history.js`): Snapshots speichern das Protokoll nur über seine Länge.
- Import/Export je Modus mit Version 1, Schema-Prüfung und Wiedergabe mit Vergleich (`importAtc`, `importCricket`, `importKiller`, `importRounds`).
- Massensimulation der neuen Modi einschließlich 121-Training: `tools/simulate-modes.mjs`.
- Tests: 189 insgesamt, davon 68 für die neuen Modi (ATC 19, Cricket und Killer 22, Punkte-Spiele 11, 121-Training und Bots 16). Details in TEST-REPORT.md.

### Unverändert
- X01, Bob’s 27, Computergegner der X01-Engine, Checkout-Engine, Protokollformat 2 und das Speicherformat 3 der X01-Engine.
- Das Integrationspaket (Statistik, Training, Coach, Akademie, Karriere) wurde nicht geändert.

### Bekannte Lücken
Siehe OPEN-ISSUES.md. Insbesondere fehlen 170 Shootout sowie Teams, Turniere, Ligen, Bot-Persönlichkeiten und die adaptive Schwierigkeit.

### Entscheidungen, die man prüfen sollte
Siehe GAME-RULES.md, Abschnitt „Entscheidungen“.

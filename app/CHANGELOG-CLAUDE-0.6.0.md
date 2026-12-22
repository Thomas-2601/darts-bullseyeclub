# Changelog 0.6.0 (Engine-Stand 0.3.0 + Bot-Modell + 121-Training)

Diese Version ersetzt den Engine-Ordner der ChatGPT-Version 0.5.0 durch den
Stand aus /home/claude/engine-030. Module, Web, Statistik, Training, Akademie,
Coach und Karriere sind unverändert.

## Neu
- Bot-Modell (src/engine/modes/bot-profile.js): Trefferquote je Feldtyp
  (Single, Double, Triple, Bull), Spielertypen (balanced, scorer, doubles,
  consistent, streaky), Nachbarfeld-Fehlwürfe, Tagesform. Jeder Bot-Wurf
  verbraucht genau drei Zufallszahlen, damit Replays deterministisch bleiben.
  Die Faktoren sind Annahmen, keine Kalibrierung gegen echte Spieler.
- 121-Checkout (ladder121.js) nach der Trainingsregel: Start 121, neun Darts
  je Versuch, Double-Out, Erfolg → nächsthöhere finishbare Restzahl,
  Misserfolg → nächstniedrigere, Bereich 101–170, zehn Versuche, Bust setzt
  nur die laufende Aufnahme zurück. Ränder bleiben stehen.
- Varianten-Bots in Around the Clock, Cricket, Killer und den Runden-Modi.

## Tests
- engine/tests: 194 Tests, alle bestanden (npm test im Engine-Ordner).
- Gesamtpaket (node --test engine/tests modules/tests tests/): 418 Tests,
  418 bestanden, 0 fehlgeschlagen.
- tools/reproduce-open-issues.mjs: alle vier Import-Defekte werden abgelehnt.

## Simulation
- out/modes-0.3.0-seed12345.csv und seed987654.csv, je 650 Zeilen, je
  1000 Spiele pro Kombination, 0 Abbrüche.

## Offen (nicht umgesetzt)
- AP 02 Teams und Doppel, Bull-Wurf-Start, Pausieren/Fortsetzen
- AP 04 170 Shootout (Regel noch zu definieren)
- AP 06 Turniere, AP 07 Ligen, AP 08 flexible Score-Eingabe, AP 10 Migration
- Cricket Tactics hat für Bots keine Wirkung
- AUDIT.md, AI-SYSTEM.md, CHECKOUT-ENGINE.md noch nicht geschrieben

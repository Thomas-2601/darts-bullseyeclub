# Offene Punkte 0.13.0-interim (Stand Übergabe)

## Erledigt in dieser Version (mit Tests)
- ST-01 Stärkemodus in X01 (opt-in, botVersion 1): config.strength = {version:1, target, seed}. Stufe je Aufnahme aus levelForVisit, im Replay identisch abgeleitet. Export/Import, Undo, Manipulationsprüfung (Ziel, Seed). Tests: tests/ap01-st01-integration.test.js (7).
- ST-02 Zufall: fmix32-Mischung ersetzt FNV-1a. Audit Seeds 0–999, 12 Aufnahmen, Ziel 45: 1 von 1000 einseitig (vorher 449), Wechselrate 49,75 % (vorher 5,95 %). Tests: tests/strength-zufall-validierung.test.js.
- ST-03 Validierung: Strings, NaN, Infinity, Prototyp-Modi, ungültige Seeds/Aufnahmen werden abgelehnt. Grenzen 20–110, Schritt höchstens 5, nie während eines Matches. Profil: Mindeststichprobe 30 Aufnahmen, sonst neutraler Fallback 45 mit Kennzeichnung.
- CP-01 bis CP-05 Checkout: Straight Rest 1, Straight Rest 2 ohne Bust, 0 Darts liefert nichts, 180 als echtes Finish, Setup 181–350 mit Mehr-Visit-Plan. Vollständigkeit gegen unabhängigen Enumerator (Reste 1–180 × 1–3 Darts × drei Regeln). Tests: tests/checkout-pro-vollstaendig.test.js.
- AP02 Simulation 501 (Seeds 1, 2) und 301/701/901 (Seed 1), je 1000 Legs, Ziele 20–110 in 5er-Schritten. Ergebnisse: docs/SIMULATION-STRENGTH-0.13.0-interim.md, out/strength/*.jsonl, SIMULATION-STRENGTH-ROWS.csv.

## Offen (nicht umgesetzt oder nicht gemessen)
- Kalibrierung für 301, 701, 901 fehlt. Dort liegen die Durchschnitte außerhalb des Zielbands (301 im Mittel -4, 701/901 im Mittel +2 bis +2,5). Nur 501 ist kalibriert.
- Bei Ziel 20 liegt der 501-Durchschnitt bei rund 15–16 und damit unter dem Band. Die Untergrenze der Stufe 1 wurde nicht geändert.
- Stärkemodus ist nicht in der App-Oberfläche. Pro-Spieler-Ziele je Computer sind nicht umgesetzt: ein Ziel gilt für alle Computer eines Matches.
- Direktduelle gleichauf/+5/+10 und Starterwechsel als getrennte Auswertung: nicht ausgeführt.
- Team-Simulation: nicht ausgeführt.
- Dart-Verteilung Single/Double/Triple je Wurf: nicht gemessen.
- Checkout: Fehlwurf-, Nachbarfeld- und SB/DB-Alternativen werden noch nicht als eigene Pfade ausgegeben.
- Turniere (Double Elimination, Gruppen+KO, Team-Turniere), Modi bis 21, Autodarts-Ereignisschnittstelle, Speicher-Migration für ältere Saves mit Stärkemodus: offen.
- Liga-Modul (league.js) ist getestet, aber nicht in die Oberfläche angebunden.
- Browser-, Hardware- und Veröffentlichungstests: nicht ausgeführt.

# Status 0.12.0 (Zwischenversion, RC2-Auftrag)

Kennzeichnung: ZWISCHENVERSION. Nicht als vollständiges Release 0.12.0 freigegeben.

## Erledigt und getestet
- A  Schweizer System (P0): die fünf gemeldeten Fehler sind behoben und haben Regressionstests (tests/ap05-regression-0.12.test.js). Replay-Import prüft Setzung, Runden, Freilose und Rematches.
- C  Checkout PRO (src/engine/checkout-pro.js): gültige Finishwege mit 1–3 Darts, Straight/Double/Master, Bogeys, Setup 181–350. Tests: tests/checkout-pro.test.js (Beispiele 82, 57, 40, 62, 70; Ungültigkeit über alle Reste 2–170 und alle Regeln).
  Einschränkung: Die Bewertung ist heuristisch. Trefferquoten sind nicht kalibriert und werden nicht behauptet.
- AP02 Liga (src/engine/league.js): Kreismethode, Rückrunde, Freispiel bei ungerader Teilnehmerzahl, Tabelle mit Direktvergleich, Handicap, Nachholspiele, Playoffs, Saisonabschluss, neue Saison, ewige Tabelle, Replay-Validierung. Tests: tests/ap02-liga.test.js (15).
  Einschränkung: Keine Schnittstelle in der App-Oberfläche, keine Simulation von Ligen, kein Schedule-Export als Datei.

## Test-Nachweis
- Engine allein (frisch entpackt): 480/480 bestanden.
- RC2-Bestand unverändert, Test-Glob der RC2-Suite: 903/903 bestanden. Der Auftrag nennt 977; diese Zahl wurde hier nicht reproduziert.
- RC2 mit eingesetzter 0.12-Engine (frisch entpackt): 1026/1026 bestanden.
- Außerhalb des Engine-Ordners sind die RC2-Dateien byte-identisch zum Upload (diff ohne Fehler).

- B  Kontinuierliche Zielstärke (src/engine/strength.js, opt-in, Version 1): Mischung der benachbarten Stufen pro Aufnahme, deterministisch über Seed und Aufnahmenummer; Modi gleich/+5/+10; sanfte Anpassung höchstens 5 Punkte je Match, nie während eines Matches oder manuell. Tests: tests/ap03-strength-continuous.test.js (10).
  Einschränkung: Die Zielmittelwerte der Mischung sind NICHT gemessen. Simulationen (1000 Legs je Ziel, 301/501/701/901, Direktduelle) stehen aus.

## Offen (nicht umgesetzt)
- B  Persönlicher CPU-Gegner PRO: kontinuierliche Zielstärke, Kalibrierung auf 20–110 Ziel-Averages, Simulationen mit 1000 Legs je Ziel, 301/501/701/901, Direktduelle, Adapter für unvollständige Profile. Nicht begonnen.
- D  Windows / Autodarts / eigene Kamera: keine aktuelle Dokumentationsrecherche durchgeführt, kein Adapter, keine Event-Felder bestätigt. Nicht begonnen.
- AP03  Turnier-Vereinheitlichung (KO, Doppel-KO, Gruppen, Teamturniere, Platzierungen).
- AP06  Vollständiger Checkout-Abgleich mit RC2-UI (Schnittstelle vorhanden, Anbindung offen).
- AP07  Modi bis 21 (nur vorhandene Modi).
- AP08  Autodarts-Schnittstelle erweitert.
- AP09  Speicher-Migration, Neustart-Wiederherstellung, Speicherverbrauch bei langen Spielen.
- AP10  Massensimulation über 301/501/701/901 sowie Team-, Turnier- und Liga-Simulationen mit Checkpoints. Nur 501 mit Checkpoints ist vorhanden (aus 0.11.x).
- AP11  Vollständige Dokumentation (README, CHANGELOG 0.12.0, ENGINE-API, GAME-RULES, MIGRATION, AUDIT, TEST-REPORT, SIMULATION-REPORT, HANDOVER). Nur Teile vorhanden.
- Live-App bleibt RC1; keine App-Module wurden geändert.

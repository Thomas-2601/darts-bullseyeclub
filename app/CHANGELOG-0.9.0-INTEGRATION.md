# 0.9.0 Integration (20.12.2026)
- Zusammenführung ChatGPT 0.8.2 mit Claudes Engine 0.8.0, beide separaten Engine-Quelltexte identisch nach diff.
- Vorhandene Kamera-Journale, Langzeittrend, Trainingsprogramme, selektive Sicherung, Karriere und Statistik bleiben erhalten.
- 170 Shootout als Spiel gegen Computer, Solo und lokal in App wählbar: 3/6/9 Darts, zehn Versuche, Double-Out, Gleichstand mit mehreren Siegern, getrennte Ergebnisse.
- Lokales X01-Doppel 2 gegen 2 mit vier unterschiedlichen gespeicherten Spielern, Rotation nach Engine, Undo, Pause, Replay, getrennte Einzelstatistiken und Ergebnisarchiv.
- Neue Formate 0.8.0-shootout / 0.8.0-team-x01 für App-Aktionsprotokolle; existierende Tags und Speicherkey unverändert.
- Shootout-Adapter begrenzt Computer-Aufnahme auf 3 Darts und stoppt bei Ende der Aufnahme, ohne Änderung an Engine.
- 643 Tests bestanden; 291 Engine-Tests separat ausgeführt. 20 alte X01 und 240 Varianten-Replays mit zwei Seeds im Vergleich identisch. Keine echte Produktionstestdaten.
- Diagnose dreier upstream Fehler: docs/engine-080-diagnosis.json (Repro: node tools/diagnose-engine-080.mjs).

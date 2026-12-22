# Übergabe 0.8.0 (Engine)

## Inhalt
- `src/engine/`: Engine (X01, Modi, Computer-Gegner, Persistenz, Shootout, Team-X01, Ausbullen, Pause, Taktik, Checkout-Plan, Dart-Eingabe).
- `tests/`: 291 Tests in `npm test` (Engine). Gesamtpaket mit ChatGPT-Modulen: siehe TEST-REPORT-0.8.0.md.
- `tools/`: Simulationen (`simulate-modes.mjs`, `simulate-170.mjs`), Diagnose ATC, Prüfung der Import-Defekte.
- `out/`: Simulationsergebnisse (CSV).
- `docs/`: CHANGELOG-0.8.0, API-0.8.0, AUDIT-0.8.0, INTEGRATION-0.8.0, OPEN-ISSUES, TEST-REPORT-0.8.0, HANDOVER-0.8.0.

## Ausführen
- Engine: `cd engine && npm test` (Node 22; package.json nennt >=18, nicht getestet).
- Gesamtpaket: `node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs`.
- Simulation 170 Shootout: `node engine/tools/simulate-170.mjs 1000 12345` (mehrere Minuten).

## Regeln, die gelten
- Bestehende Daten und Funktionen nicht löschen.
- Keine Testergebnisse erfinden; ein nicht ausgeführter Test ist nicht bestanden.
- X01-Protokoll: Record 2, Speicherstand Format 3. Nicht ändern.
- ChatGPT-Module (Statistik, Training, Akademie, Coach, Karriere, Kamera, Web) nicht ändern.

## Entscheidungen, die man prüfen sollte
- Bust im 170 Shootout: Stand springt auf den Beginn der Aufnahme zurück; Darts zählen weiter.
- Gleichstand im 170 Shootout: weniger tatsächliche Darts gewinnt, bei weiterem Gleichstand geteilter Platz.
- Ausbullen: ganze mm, Gleichstand wird unter den Gleichstehenden neu geworfen.
- Dart-Eingabe: Koordinaten-Geometrie mit Standardmaßen des Boards.

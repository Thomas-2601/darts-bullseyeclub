# Übergabe Darts Tracker, Stand 0.7.0

## Paket
- `engine/`: Engine 0.7.0 (Quellcode in `src/engine`, Tests in `tests/`, Simulation in `tools/`, Simulationsergebnisse in `out/`).
- `modules/`, `web/`, `tests/`, `tools/`, `legacy/` der ChatGPT-Version 0.5.0 (unverändert, siehe `CHANGELOG-0.5.0.md`).
- `CHANGELOG-0.6.0.md`, `CHANGELOG-0.7.0.md` (Engine-Änderungen), `engine/docs/` (API, Spielregeln, Architektur, Testbericht, offene Punkte).

## Wer hat was gebaut
- Claude: Engine (X01, Modi, Computer-Gegner, 121-Training, Eingabe-Logik, Turnier-/Liga-Logik, Lehrgang-Logik, Tests, Simulation).
- ChatGPT: Statistik, Training, Akademie, Coach, Karriere, Web-Oberfläche (Version 0.5.0).
- Codex: Integration und UI (nach Plan in `engine/docs/CODEX-INTEGRATION.md`).

## Tests (Stand dieser Übergabe)
- Engine: `cd engine && npm test` (232 Tests).
- Gesamtpaket: `node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs` (Ergebnis siehe Testbericht).
- Simulation: `node engine/tools/simulate-modes.mjs 1000 <seed>` (dauert einige Minuten).
- Import-Defekte: `node tools/reproduce-open-issues.mjs` (vier Defekte müssen abgelehnt werden).

## Regeln, die gelten bleiben
- Bestehende Daten und Funktionen nicht löschen.
- Keine Testergebnisse erfinden. Ein Test, der nicht läuft, ist nicht bestanden.
- X01-Protokoll bleibt Version 2 (Record) und Format 3 (Speicherstand), sonst bricht die Integration.
- Karriere, Statistik, Akademie und Training nur nach Abstimmung mit ChatGPT ändern.

## Was als Nächstes ansteht
Siehe `engine/docs/OPEN-ISSUES.md`. Priorität: Oberfläche für AP 02 (Codex), 170 Shootout (Regel festlegen), Bull-Wurf-Start,
Pausieren, Turnierdurchführung mit Persistenz, Karriere 2.0 und Leistungscenter (nach Abstimmung), dann Online-Modus, native App
und Gerätetests, die nur mit echten Geräten möglich sind.

## Bekannte Grenzen
- Die Bot-Werte sind Annahmen, keine Messung an echten Spielern.
- Cricket Tactics wirkt für Bots nicht.
- Korrektur vergangener Aufnahmen funktioniert nur bei Spielen ohne Computer-Gegner.
- Node-Version: getestet mit Node 22; package.json nennt >= 18 (nicht getestet).

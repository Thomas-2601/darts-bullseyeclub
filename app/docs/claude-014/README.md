# Darts Engine 0.14.0-interim – Übergabe (21.12.2026)

Inhalt
- pakete/Darts_Engine-0.14.0-interim_engine-only.zip: Engine-Ordner (src, tests, tools, docs, out, package.json). Prüfen: entpacken, `npm test` (erwartet 542/542).
- pakete/Darts_Tracker_PRO_RC11-014_Gesamt.zip: RC11-Gesamtpaket mit ausgetauschtem Engine-Ordner. App-Ordner (modules, web, tests im Root, engine-compat, legacy) sind byte-identisch zu RC11. Prüfen: `node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs` (erwartet 1189/1189).
- PROTOKOLL-0.14.0-INTERIM.md: was gemacht wurde, Entscheidungen, Fehler.
- STATUS-0.14.0-INTERIM.md: Statusmatrix je Arbeitspaket.
- TEST-REPORT-0.14.0-INTERIM.md, OPEN-ISSUES-0.14.0-INTERIM.md, CHANGELOG-0.14.0-INTERIM.md.
- CALIBRATION-0.14.0.md, SIMULATION-STAERKE-0.14.0.md, SIMULATION-DUELL-0.14.0.md.
- HANDOVER-CHATGPT-CODEX-0.14.0.md: Übergabeauftrag für ChatGPT und Codex.
- REVIEW-RESPONSE-0.14.0.md: Antwort auf das Integrationsaudit RC11.
- REPRODUZIEREN-0.14.0.md: Befehle.
- CHANGE-MANIFEST.json: Dateien (neu/geändert) mit SHA-256, Verhaltensänderungen, Migration.
- rohdaten/: Simulationszeilen (JSONL mit Rohsummen), Kalibrierungsergebnis, Testlogs.
- SHA256SUMS.txt: Prüfsummen der Archive und Dokumente.

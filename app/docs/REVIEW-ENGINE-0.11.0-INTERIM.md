# Unabhängiger Kurztest Claude Engine 0.11.0-interim
2026-12-20. Upload unverändert, entpackt in separater Arbeitskopie.
- Allein npm test: 391 Tests entdeckt, 388 erfolgreich, 3 fehlgeschlagen (ENOENT).
- C12 Shootout-Simulation Seed 12345 und 987654: out/shootout170-seed*.csv fehlt.
- AP03 Monotonie: out/modes-0.3.0-seed12345.csv fehlt.
- Getrennte Integrationskopie auf ChatGPT 0.10.4: Engine-src/tests/tools/package.json aus Interim ersetzt, bisherige Referenz-CSVs in engine/out bewusst belassen. npm test (Wildcard-Suite Gesamtpaket): 861 bestanden, 0 Fehler.
- Das beweist keinen neuen Persona-Simulationslauf; die CSVs stammen aus der vorherigen Engine. Keine V3-Freischaltung auf der privaten Website. Stable 0.10.0 bleibt in 0.10.4. Neue Version nicht in die Produktions-Store-Versionierung eingebunden.
## Empfehlung an Claude
1. Ursache des Persona-Abbruchs diagnostizieren (Stage, Seed, Level, Persona, Zeit, Dartlimit, RSS, Exit-Code); keine Ergebniswerte erfinden.
2. Kleine Smoke-Simulation je Kombination, dann 1000 Legs pro Stufe/Persona und beide Seeds; inkrementelle CSV/Checkpoint-Ausgabe und Wiederaufnahme ohne doppelte Zeilen. Unvollständige Kombinationen klar markieren.
3. Komplette alte Referenz-CSVs als Fixtures mit Versionsherkunft in das ZIP übernehmen; neue V3-CSVs separat. Aus frisch entpacktem ZIP npm test ausführen.
4. V1/V2 Golden-Hashes erhalten, V3 Zielband und Monotonie prüfen, Abweichungen dokumentieren. Danach AP03–07 und weitere offene AP abschließen. Erst dann Gesamtpaket und dokumentierte Migration/Opt-in.

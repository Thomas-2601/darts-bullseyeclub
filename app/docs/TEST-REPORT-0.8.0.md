# Testbericht 0.8.0 (tatsächlich ausgeführt)

| Suite | Befehl | Ergebnis |
|---|---|---|
| Engine | `npm test` im Engine-Ordner | 291 Tests, 291 bestanden, 0 fehlgeschlagen |
| Gesamtpaket | `node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs` | 571 Tests, 571 bestanden, 0 fehlgeschlagen |
| Import-Defekte | `node tools/reproduce-open-issues.mjs` | 4 von 4 abgelehnt (erwartet) |
| ATC-Diagnose | `node tools/diagnose-variant-atc.mjs` | akzeptiert, Typen erhalten (vorher abgelehnt) |
| 170 Shootout Simulation | `node tools/simulate-170.mjs 1000 12345` und `987654` | je 150 Zeilen, 1000 Spiele je Kombination, 0 Abbrüche, Erfolge monoton über Stufen (0 Verletzungen) |

Teilweise nicht ausgeführt:
- Simulation der klassischen Modi (`simulate-modes.mjs`) wurde in dieser Version nicht neu gelaufen. Die Ergebnisse aus 0.7.0 bleiben als Referenz im Ordner `out/`. Die Engine-Änderung betrifft nur den ATC-Import, nicht die Spielberechnung.
- Browser-Test (`test:browser`) und Tests auf Geräten: nicht ausgeführt.
- Node-Versionen außer 22: nicht getestet.

Keine Tests wurden als bestanden gemeldet, die nicht gelaufen sind.

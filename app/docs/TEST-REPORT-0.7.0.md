# Testbericht 0.7.0 (tatsächlich ausgeführt)

| Suite | Befehl | Ergebnis |
|---|---|---|
| Engine (npm test im Engine-Ordner) | `npm test` | 232 bestanden, 0 fehlgeschlagen |
| Gesamtpaket | `node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs` | 456 bestanden, 0 fehlgeschlagen |
| Import-Defekte | `node tools/reproduce-open-issues.mjs` | 4 von 4 abgelehnt |
| Simulation (Seed 12345, 987654) | `node engine/tools/simulate-modes.mjs 1000 <seed>` | je 650 Zeilen, 0 Abbrüche |

Nicht ausgeführt: Browser-Test (Chromium fehlte in der Umgebung), Tests auf echten iPhone- und Android-Geräten,
Node-Versionen außer 22.

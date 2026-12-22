# Testbericht – 20.12.2026

Laufzeit: Node.js v24.24.0. Keine externen Abhängigkeiten installiert.

| Prüfung | Ergebnis |
|---|---|
| Original-Release tests/regression.test.js | 34 bestanden, 0 fehlgeschlagen (inkl. eines statischen CSV-Checks, keine erneute KI-Simulation) |
| Neue Module npm test | 53 bestanden, 0 fehlgeschlagen |
| Legacy-Integration examples/verify-baseline.mjs | 1 Smoke-Test bestanden; tatsächliche Produktionsfunktionen xDart/endVisit/apply/matchRecord in VM, echte begonnene und verkürzte Aufnahmen mit simulierten DOM-Stubs |
| examples/demo.mjs | erfolgreich ausgeführt |
| Browser/E2E | nicht durchgeführt; Module nicht in HTML integriert |
| Bot-Simulation | nicht erneut ausgeführt |
| Vollständige App-Integration | ausstehend; Zuständigkeit Codex/Claude |

Reproduktion siehe README. Originale Regression benötigt unverändertes Release mit CSV-Dateien. Die neuen Tests laufen unmittelbar in diesem Paket. Die Testdateien enthalten unabhängige Erwartungswerte, keine Kopien produktiver Berechnungsfunktionen.

Getestete besondere Fälle: 501/14 Darts, Early Bust, Early Finish, unbekannte Dartanzahl, unklare Bull-Labels, Bogey Numbers, Double-Out, Zielpräzision, First9 über Aufnahmegrenze, Legacy-Datenerhalt, deterministische Checkout-Aufgaben, alle 14 Mode-IDs, Shanghai-Sofortgewinn, Halve-It-Halbierung, Bob's-27-Perfektrunde, Undo, ID-Konflikt, Coach-Mindeststichprobe.

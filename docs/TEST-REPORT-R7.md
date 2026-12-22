# Testbericht R7 · 21.12.2026
Tatsächlich ausgeführt: Linux, Node 24.24.0.
| Suite | Tests bestanden | Fehlgeschlagen |
|---|---:|---:|
| App (beide Claude-Deltas + R7-Profilprüfung) | 1344 | 0 |
| Kamera R6 unverändert | 186 | 0 |
| Lokale Integration | 11 | 0 |
| Gesamt | 1541 | 0 |

R6: 1517 Tests. Zuwachs 24 App-Tests (14 von Claude, 10 zusätzliche R7-Regressionen). Beide Deltas und Vollarchive ZIP-CRC geprüft; alle 9 Änderungsoperationen gegen jeweilige Alt-/Neuhashes und Vollarchive abgeglichen. R6-Kameraordner rekursiv bytegleich. Testbefehle: npm run test:app; npm run test:camera; npm test. Logs test-r7-*.log. App-Suite vor reiner Dokumentations-/Versionsanpassung ausgeführt. Neue Regressionsfälle: bestehende Profilkollision und doppelte Freunde, fehlende Namen, Schreibschutz und Rohdatenexport, wiederholter Import, doppelte Schlüssel bei Trainingsprogrammen/Missionen/Schweizer Turnieren/Nachtraining und Vollbackup.

## Grenzen / Freigabe
Nur Testpaket. Keine echte Hardware, Autodarts-Version, Windows oder iPhone getestet; Chromium-Binary fehlt laut R6-Test. Keine Veröffentlichung. Keine Reparatur oder Migration bestehender Daten. Bei beschädigter Spielerregistrierung Fehleransicht mit Rohdatenexport statt stiller Änderung; vor Update Vollbackup sichern. Selektive Importprüfung ist für Programme/Missionen nur teilweise fachlich implementiert (verwaiste Links und echte Schemas offen). Wettbewerbsrekonstruktion, mehrere parkbare Spiele, Browser- und Gerätetests bleiben Release-Blocker. Für Autodarts nur experimenteller Monitoring-/Importpfad, kein Auto-Scoring. Hinreichende Prüfung realer Daten erst nach Gerätetest.

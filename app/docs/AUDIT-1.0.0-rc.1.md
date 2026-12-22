# Audit 20.12.2026 · 1.0.0-rc.1
- Basis 0.10.9. `diff -qr` der Engine und engine-compat gegen Basis: keine Unterschiede.
- Gesamte Node-Suite: 893 Tests, 893 bestanden, 0 fehlgeschlagen. Neun neue Tests: Version, neue und alte lokale Daten, veralteter Tab, externe Löschung, Quota-Fehler, Rohdaten bei kaputtem JSON und unbekannter Version, fehlende/gesperrte Daten.
- Browser-Stichprobe (Sites-Preview, kein echtes iPhone): Übersicht mit bestehender Statistik; Hilfe; X01-Konfiguration; laufende High-Score-Einheit; Wechselkonflikt; Fortsetzen; Einstellungen mit Sicherungsoptionen. Testspiel nicht verworfen. Keine behauptete vollständige Browserregression.
- Der bisherige simulierte DOM-Smoke ist in den 893 enthalten und kein Browser-Test.
- Keine neuen KI-Simulationen; Engine unverändert. Frühere CSVs/Logs bleiben historische Referenzen, keine neuen Messdaten.
- Offene Risiken: Speicher nur lokal, selektiver Restore, nicht atomare tabübergreifende Sperre, kein garantierter Offline-Start, echte iPhone- und Kamera-Abnahme offen.
- Claude 0.11.0 Interim bleibt getrennt (siehe REVIEW-ENGINE-0.11.0-INTERIM.md); dessen fehlende Simulationen und Formatprüfung bleiben Freigabehindernisse für eine neue Engine.
- Entscheidung: private Release-Candidate statt produktiv behaupteter öffentlicher Version 1.0.0.

# Audit 0.8.2 / 20.12.2026
Basis 0.8.1.
## Nachweise
- npm test (Node v24.24.0): 575/575 grün; Testlog test-output.txt.
- 23 neue Tests: Ereignis-/Sequenzprüfungen, Wiedereinspielung, ungültige Korrekturen, Geometrie, offene Darts, Demo-Sperre, Revisionskonflikte, Langzeittrend.
- Belastungstest mit 1000 künstlichen Würfen, 50 Korrekturen, vier Checkpoints, 1054 Meldungen, überlappender Wiederübertragung in Abschnitten. Vollständiger und inkrementeller Replay liefern gleiche Ergebnisse.
- CLI mit synthetischem Fixture getestet: 4 Meldungen, 2 Revisionen.
- Simulierter DOM-Test umfasst Demo, Datei-Vorschau, Übernahme, Lab-Statistik. Kein echter Browser-, Safari- oder Kameratest.
- diff -qr gegen release 0.8.1: engine und engine-compat unverändert.
## Grenzen
- Autodarts-Datenformat nicht verifiziert; keine tatsächliche Verbindung, keine Kamera- oder Netzwerk-Schnittstelle. Die Demo wird nicht gespeichert. Synthetische Messwerte beweisen keine physische Genauigkeit.
- Journal-Vertrag akzeptiert bewusst nur sequenzielle Meldungen; fehlende Sequenz muss erneut gesendet werden. Rücknahme nur des letzten Darts; andere Korrekturen erhalten Wurfidentität.
- Formale Validierung ist kein Echtheitsnachweis. Ein falsch kalibriertes Gerät kann plausibel aussehende Daten melden.
- Kein vollständiger automatischer Rückimport aller Daten; Journal ist weiterhin im vollständigen JSON-Export enthalten.
- Match-Scoring bleibt unangetastet. Live-Würfe nicht automatisch in laufende Spiele übertragen.
## Backlog
P0 Gerätetest und Herstelleradapter; echte Datenbeispiele, sichere lokale Verbindung, Zugriff/Kalibrierung.
P0 nächstes Claude-Paket übernehmen, Replay-Tests und Migration.
P1 mobile Datenhaltung/Quota; vollständiger Backup-Import inklusive Journal, ohne doppelte Lab-Revisionen.
P1 Trainingsplanung mit realen Langzeittrends verknüpfen; Material- und Setup-Verwaltung.
P2 Karriere-Erweiterungen, native App/Online-Mehrspieler.

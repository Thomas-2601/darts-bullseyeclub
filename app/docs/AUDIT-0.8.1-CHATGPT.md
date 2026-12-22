# Audit 0.8.1 (20.12.2026)

## Testnachweis
- Node v24.24.0, npm test: 552/552 grün (538 vorher). Siehe test-output.txt.
- Neue Tests: 14 (adaptive Anpassung, Schutz vorhandener Tage, Dichte/Streuung, Vergleich, Validierung und Konflikte im Import).
- Simulierter DOM-Ablauf erweitert: Vorschau, Übernahme, Dichteanzeige, Speicher-UI. Kein WebKit-/Safari-Gerätetest.
- diff -qr gegen 0.8.0: engine/ und engine-compat/ identisch.
- Keine neue Bot-Simulation: die produktive KI wurde nicht verändert.
- Testdaten im Lab sind synthetisch und separat; echte Kameras nicht angeschlossen.

## Entscheidungen
- Programmänderungen erst nach expliziter Bestätigung, keine Änderungen an vergangenen/aktuellen/verknüpften Tagen.
- Nominelle Board-Koordinaten in mm; nur tatsächlich importierte gültige Positionen. Kamera-Fehler, Kalibrierung und Wiederholbarkeit nicht physisch gemessen.
- Sicherung bewusst selektiv. Auch formal korrekte, manipulierte Ereignisse sind nicht von realen Würfen unterscheidbar. Keine Identitätsprüfung mit der festen lokalen ID.
- Kein Überschreiben alter Daten oder Veränderung von Claudes Modulen.

## Offen / nächste Integration
P0: Safari/iPhone-Realtest (Touch, Reload, Backup-Dateiauswahl, Canvas), Speicherquota und Fehlerfälle auf Gerät.
P0: Claudes nächste Engine nach Übergabe einbinden, Engine-Protokolle prüfen, alle Tests erneut ausführen.
P1: Autodarts-Brücke mit echten Beispieldaten, dokumentierter lokaler Schnittstelle, Kalibrierung, Reconnect, Deduplikation und Korrekturen. Keine angebliche Live-Anbindung.
P1: Vollständige sichere Rücksicherung und Migration der Match-/Wettbewerbsdaten; stabile IDs statt Standardprofil.
P2: Trainingsprogramme exportieren/importieren, Verlauf der Revisionen ausführlicher anzeigen und Quellen/Kalibrierungen vergleichen.

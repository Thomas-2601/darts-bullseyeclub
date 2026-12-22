# Große Übergabe – Darts Tracker PRO 0.19.0 (Zwischenstand)

Stand: 21.12.2026. Basis: 1.0.0-rc.14. Dieses Dokument ist die Hauptübergabe. Es ersetzt keine der bestehenden Dateien, sondern fasst sie zusammen.

## 1. Kurzfazit
- Die Suite läuft grün: 1281 von 1281 Tests (`node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs`), auch auf frisch entpacktem ZIP.
- Das Ziel „alles fertig“ ist **nicht erreicht**. P0 ist weitgehend abgedeckt, P1 ist teilweise, P2 und P3 sind nicht begonnen.
- Nichts ist veröffentlicht. Die Live-App wurde nicht verändert.
- Die reservierten Kamera-, Autodarts- und Capture-Dateien sind laut `CHANGE-MANIFEST.json` unverändert (`reservedCheck: unverändert`).

## 2. Stand nach Arbeitspaket

| Paket | Stand | Was ist fertig | Was fehlt |
|---|---|---|---|
| P0 Datenintegrität | überwiegend fertig | Schweizer Turniere im Backup-Import (Duplikate, ID-Konflikt, kanonischer Vergleich, max. 50); Eingabe-Schutz nur für identische Aktion an gleicher Position innerhalb 40 ms; drei schnelle T20 zählen als 180 (Test) | Abbruch nach Absturz und Wiederherstellung nach Neustart nicht separat getestet; Backup für Teams, Gruppen und laufende Spiele nicht vollständig geprüft; 40-ms-Schwelle auf echtem Touchscreen ungeprüft |
| P1 Computergegner PRO | teilweise | Profil 7/30/90 Tage mit Mindeststichprobe (3 Matches, 90 Darts, 2 Tage); Voreinstellungen gleich/+5/+10/leicht; Erreichbarkeit je Stil; Anzeige im Sparringscenter; adaptive Anpassung als Funktion `adaptTarget` (±5 je Partie) | Voreinstellungen setzen das Ziel nicht automatisch; `adaptTarget` ist nicht in den Spielablauf verdrahtet; Form und Konstanz fließen nicht in das Ziel ein |
| P2 Checkout-Akademie | nicht begonnen | – | Trainingspfade typisch/sicher/aggressiv, bevorzugte Doppelfelder, individuelles Training aus Schwächen. Keine neuen parallelen Checkout-Engines (Vorgabe) |
| P3 Wettbewerbe | nicht begonnen | Schweizer System und Doppel-K.o. sind teilweise vorhanden | Gruppen, Teams, Doppelspiele, Teilnehmerverwaltung |
| P4 Release-Qualität | teilweise | 1281 Tests, Regressionstests, Manifest, Prüfsummen, frische Entpackprobe | Browser-, iPhone- und Desktop-Prüfung nicht ausgeführt; keine Playwright-Läufe |

## 3. Neu in 0.19.0
- `web/cpu-profile.mjs`: Profil über `performancePeriods` (Modul `modules/src/performance.mjs`) und `maxTargetForStyle` (Engine).
- `web/app.mjs`: `profileCardHtml()` im Sparringscenter, zeigt die Profilkarte über dem Gegnerformular.
- `web/verified-backup.mjs`: Merge von `swissTournaments` vor `report.captureJournals`.
- `web/input-guard.mjs`: Schutz nur für identische Aktion an gleicher Position innerhalb von 40 ms.
- Tests (Auswahl): `tests/p0-019-schweiz-backup.test.mjs` (7), `tests/p0-019-eingabe.test.mjs` (3), `tests/p1-019-cpu-profil.test.mjs` (7).

## 4. Bekannte Grenzen und Risiken
- Die Stärkewerte kommen aus Simulation (Dev-Seeds 101/102, Held-out 201/202). Sie sind keine statistischen Trefferwahrscheinlichkeiten für echte Spieler.
- Kalibrierung: max. |Residuum| < 0,2 an erreichbaren Punkten; Held-out-Abweichung max. 0,65 gegenüber der Vorgabe ±3.
- Die Checkout-Fehlwurf-Reihenfolge ist heuristisch, ohne Wahrscheinlichkeiten.
- Node in der Sandbox ist v22.23.5; RC14 nennt 24.24.0. Das ist dokumentiert und kein Testfehler.

## 5. Nächste Schritte in Priorität
1. P1 abschließen: `adaptTarget` zwischen Partien im Spielstart verdrahten; Voreinstellung wählbar machen, ohne das Ziel stumm zu ändern; v2-Verhalten und Host-Gate unverändert lassen; Tests für beide Pfade.
2. P0-Rest: Absturz- und Neustarttest, Backup-Merge für Teams, Gruppen und laufende Spiele.
3. P2 Checkout-Akademie auf Basis von `checkout-pro.js` und `checkout-recovery.mjs`, ohne neue Engine.
4. P3 Gruppen, Teams, Doppelspiele, Teilnehmerverwaltung.
5. P4: Browser-Smoke-Test, Gerätetest des Doppelklick-Schutzes, neues Gesamt-ZIP mit Manifest und Prüfsummen.

## 6. Reproduzieren
- Tests: `node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs`
- Manifest und Prüfsummen neu erzeugen nach jeder Änderung; danach ZIP bauen und in leeren Ordner entpacken und Tests dort laufen lassen.

## 7. Weitere Dokumente im Paket
START-HERE.md, STATUS-MATRIX.md, AUDIT-0.19.0.md, HANDOVER-CHATGPT-CODEX.md, TEST-REPORT.md, CHANGELOG-019.md, CHANGE-MANIFEST.json, SHA256SUMS.txt.

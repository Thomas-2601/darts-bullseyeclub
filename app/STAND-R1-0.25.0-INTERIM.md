# Release 1.0 – Zwischenstand 0.25.0 (21.12.2026) – INTERIM, kein Release

Dieses Paket ist NICHT freigegeben. Offene P0-Blocker sind unten aufgeführt.

## AP01 Datenintegrität und Profile (P0) – teilweise
- Behoben (ChatGPT-Befunde): Freund mit der ID des eigenen Profils wird abgelehnt; Freund ohne Namen wird abgelehnt; Trainingsprogramm eines unbekannten Profils wird abgelehnt; Trainingsprogramm ohne gültige Verknüpfungen oder mit ungültiger Wochenzahl wird abgelehnt; Saison-Mission ohne Saison-ID wird abgelehnt. Die Prüfung läuft vor jeder Übernahme; der aktuelle Stand bleibt bei jedem Fehler unverändert.
- Tests: app/tests/p10-025-profile-schema.test.mjs (8).
- Offen: doppelte IDs im bestehenden Datenbestand erkennen (nur beim Import geprüft); Pokale (Typ Pokal) und Spielplan-Rekonstruktion für Ligen; Gruppenturniere sind über Engine-Regeln geprüft, aber ohne unabhängige Spielplan-Rekonstruktion; Vollbackup vor Migration nicht implementiert; Profilwechsel während laufender Einheit nicht gesondert getestet; voller Speicher, Neustart und Browser-Tests nicht ausgeführt.

## AP02 bis AP08 – nicht begonnen beziehungsweise nicht abgeschlossen
- AP02 CPU-Gegner: Voreinstellungen, Glättung und Profil sind aus 0.20/0.21 vorhanden. Offen: Form und Konstanz im Ziel, Persistenz je Profil, Migrationstests.
- AP03 Checkout-Akademie: nicht begonnen.
- AP04 Wettbewerbe: nicht begonnen als Oberfläche für alle Formate; Engine vorhanden.
- AP05 Trainingscenter: Gegencheck aller Modi nicht ausgeführt.
- AP06 Karriere: nicht begonnen.
- AP07 Stabilität und Bedienung: nicht begonnen; Browser- und Gerätetests nicht ausgeführt.
- AP08 Release-Gate: Interim. Kein Release.

## Tests
- App: siehe r1-logs/r1-app.log. Kamera und Wurzel siehe Logs.

## Stand 0.26.0 (Integrationspatch R7 + AP01-Teil 2)
- ChatGPT-R7-Integrationspatch übernommen (player-profiles.mjs, store.mjs, verified-backup.mjs, full-backup.mjs, tests/r7-registry-integrity.test.mjs). Alte Dateihashes stimmten vorher überein.
- Trainingsprogramme: echte Schemaprüfung (schemaVersion 1, Wochen 4/8/12, Minuten 20/30/45/60, Einheiten, Verknüpfungen). Jede Verknüpfung wird über TP.linkProgramTraining neu geprüft. Verwaiste Verknüpfungen, unbekannte Übungen, fremde Trainings werden abgelehnt.
- Tests: app/tests/p11-026-programm-verknuepfung.test.mjs (7); ältere Programm-Fixtures in p8 und p10 durch echte createProgram-Fixtures ersetzt.
- Offen: Saison-Missionen nur über seasonId geprüft (keine fachliche Neuberechnung); Pokale, Ligen-Spielplan-Rekonstruktion, Vollbackup vor Migration, Speicher-voll- und Neustarttests, CPU-Form/Konstanz (AP02), AP03 bis AP08.
- Hinweis: Der Integrationspatch enthält keine R6-Kameradateien. Kamera-Tests dieses Pakets: 155 (R5-Stand); ChatGPT meldet 186 mit R6-Kamera. Nicht im Paket verifiziert.

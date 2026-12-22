# Update 0.3.0
Die folgenden 0.1.0-Angaben beschreiben die historische Grundlage. Aktuell 17 Trainingsmodi, 91 Modultests, 8 Lektionen/806 Aufgaben, Coach und Progression. Siehe ../README.md und docs/PROGRESSION-API.md.

# Darts Tracker · Statistics & Training v0.1.0
Stand: 20.12.2026 · Integrationspaket für Codex

Eigenständige JavaScript-ES-Module ohne Laufzeitabhängigkeiten, DOM, Framework oder localStorage-Zugriff. Kein Ersatz für die bestehende HTML-App und kein Patch an Claudes Game Engine.

## Schnellstart
Node.js >= 20 (verifiziert mit v24.24.0):
```sh
npm test
npm run demo
node examples/verify-baseline.mjs /pfad/darts-tracker-updated.html
```
Ein npm install ist nicht erforderlich.

## Lieferumfang
- src/darts.mjs: kanonische Felder, Punkte, mathematische Finish-Möglichkeit
- src/statistics.mjs: Kennzahlen, Legacy-Adapter, Datums-/Spieler-/Match-/Leg-/Set-Filter, Zeitreihe
- src/training.mjs: 14 Spielvarianten, deterministisches Session-Replay, Undo, persönliche Bestwerte
- src/storage.mjs: additive Speicherung, konfliktfreie ID-Behandlung, Importdiagnose
- src/training-analytics.mjs: gruppierte Trainingshistorie, Trefferquoten, einfache datenbasierte Trainingsempfehlung
- src/index.mjs: öffentliche Exports
- tests/: 53 automatisierte Tests
- examples/: Demo und Smoke-Test mit Original-Game-Engine
- docs/: Schnittstellen, Trainingsregeln, Audit, Codex-Backlog
- test-output.txt, docs/TEST-REPORT.md, CHANGELOG.md

## Integrationsprinzip
Die alte HTML-Datei bleibt unangetastet. Codex importiert die Module in die gemeinsame App und ersetzt später die statistischen Aufrufe auf Basis des finalen Datenvertrags von Claude. Das neue Training wird zusätzlich angeboten; alte Trainingsdaten bleiben unter db.training. Neue Einheiten werden unter db.trainingSessionsV1 gespeichert. Das Modul schreibt selbst keine Dateien oder Browserdaten. Der Aufrufer muss nach erfolgreichem Append atomar persistieren und die Fehler anzeigen.

## Wichtig
Alte Aufnahmen mit unbekannter Dartzahl ergeben keinen exakten Gesamtaverage. Fehlende Zielinformationen werden niemals als Fehlwürfe gewertet. Checkout-Versuche pro Dart, Double-Zielquote und finishbare Aufnahmen sind unterschiedliche Kennzahlen. Siehe Schnittstellendokumentation.

Das Paket enthält keine fertige Oberfläche, keine neue X01-Engine, keine Cloud-Synchronisierung und keinen Browser-Test. Es ist eine geprüfte technische Grundlage, keine vollständig integrierte App-Version.

Aktuelle Erweiterungen: ../docs/MEGA-API-0.5.0.md und ../CHANGELOG-0.5.0.md.

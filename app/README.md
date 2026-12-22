# Private Erstlieferung 1.0.0-rc.14

Aktuelle Anleitung: [Release-Handbuch](docs/RELEASE-1.0.0-rc.1.md) · [Audit](docs/AUDIT-1.0.0-rc.1.md). Nachfolgend historische Projektinformationen.

# BullseyeClub (vormals Darts Tracker Clubhouse) – MegaUpdate 0.8.0 – ChatGPT-Teilrelease
Gemeinsames Integrationspaket für Thomas, Codex und Claude. Stand 20.12.2026.
Lokale Entwicklungs-/Integrationsvorschau, kein produktives App-Store-Release.
Enthält Claudes Engine 0.7.0 unverändert, unabhängige Statistik-,
Trainings-, Akademie-, Coach- und Karrieremodule sowie eine lokale Web-Vorschau.

## Start
1. ZIP vollständig in einen neuen Ordner entpacken; vorhandene Projekte nicht überschreiben.
2. Node.js >=20 bereitstellen (geprüft mit Node 24.24.0).
3. `npm start` oder unter Windows START-WINDOWS.bat.
4. http://127.0.0.1:8080 öffnen. Die alte HTML-App bleibt separat unter /legacy/.
   Kein npm install für den lokalen Server oder die Node-Tests erforderlich.

## Umfang
- 35 Trainingsmodi (18 neu), 18 Akademie-Lektionen, 926 Fragen inklusive Rechenaufgaben.
- 86 numerische Analysemetriken mit Abdeckung und Stichprobe, Zeitvergleiche,
  Feldverteilung, Doppel-/Checkout-Auswertung, Head-to-Head, JSON-Berichte.
- Datengestützter Coach, Warm-up, Matchvorbereitung, standardisierte Tests,
  4-Wochen-Trainingsplan, Monatsziele, 128 neue gestufte Erfolge.
- Optionale Karriere mit 9 Ligen, 3 fiktiven Majors, Kalender und Historie.
- X01-Kern unverändert; die 12 neuen Engine-Varianten sind im Quellcode verfügbar,
  und seit 0.5.1 über die Spielauswahl angebunden. Trainingsmodi sind separat.

## Tests und Dokumentation
`npm test`: vollständige Engine-/Modul-/Host-Tests.
`npm run benchmark:mega`: 2.000 X01-Analyselegs und 875 synthetische Trainings.
`npm run test:browser`: optionaler Playwright-E2E-Test; benötigt lauffähiges
Chromium, Playwright und Python3. In der Testumgebung fehlte die Chromium-Binärdatei.
Siehe docs/MEGA-AUDIT-0.5.0.md, docs/MEGA-API-0.5.0.md,
docs/CODEX-0.5.0-HANDOFF.md, docs/MEGA-TRAINING-RULES.md, CHANGELOG-0.5.0.md.
Frühere Dokumente und Logs sind historische Versionen, nicht der aktuelle Stand.

## Daten
Neue Web-App nutzt denselben lokalen Speicher wie 0.4.0, getrennt von der alten
HTML-App. LocalStorage hängt von Browser und Origin (inklusive Port) ab.
Legacy-JSON kann als unverändertes Altarchiv hinzugefügt werden; keine unkontrollierte
Zusammenführung. Backup-Export vorhanden, Rückimport des neuen App-Backups noch offen.
Keine Cloud-Synchronisation. Keine Veröffentlichung des Claude-Artifacts.

## Mobile Beta 0.5.1
Siehe CHANGELOG-0.5.1.md für die Modus-Integration und aktuelle Testergebnisse (412).

## 0.6.0
Neu: Aufnahme-Eingabe mit Bestätigung, Live-Average, Mobilnavigation und
Trefferbild-Analyse. Autodarts-Vertrag in docs/AUTODARTS-INTEGRATION-0.6.0.md,
noch KEINE native Autodarts-Anbindung. Aktuelle Testergebnisse und Audit:
CHANGELOG-0.6.0.md, docs/AUDIT-0.6.0.md und test-output.txt.
Claude-0.6.0-Zwischenstand unverändert eingebunden; alte Modes zusätzlich
versionsgebunden in engine-compat/ für vorhandene lokale Spiele.

## 0.7.0 – Zusammengeführte Übergabe
Engine 0.7.0 unverändert aus Claudes Übergabe, kombiniert mit der neueren
0.6.0-Web-/Kamera-Basis. Neu: persönliches Leistungscenter mit Zielen,
vergleichbaren 501-Straight-In/Double-Out-Kohorten, Karriereübersicht,
Kamera-Trends und expliziter Schnellwahl im Aufnahme-Modus.
Aktueller Stand: CHANGELOG-0.7.0.md, docs/AUDIT-0.7.0.md,
docs/LEVEL-CENTER-API.md. START-WINDOWS.bat und npm start wie bisher.

## 0.8.0 ChatGPT-Teilrelease
Neue Bereiche Performance Lab, Trainingsprogramme, Freunde-Rangliste,
Checkout-Prüfung. Engine bleibt aus 0.7.0 bis zur nächsten Claude-Übergabe.
Start wie zuvor: npm start / START-WINDOWS.bat.
Näheres: CHANGELOG-0.8.0-CHATGPT.md, docs/PRO-0.8.0-API.md und
docs/AUDIT-0.8.0-CHATGPT.md. 538 automatisierte Tests.

## 0.8.1
Neue adaptive Programmrevision, räumliche Lab-Analyse und selektive Datensicherung. API und Grenzen: docs/PRO-0.8.1-API.md, docs/AUDIT-0.8.1-CHATGPT.md.

## 0.8.2
Neutrales Kamera-Journal und Langzeittrend. Siehe docs/CAPTURE-BRIDGE-0.8.2.md und docs/AUDIT-0.8.2-CHATGPT.md. Keine native Autodarts-Anbindung.

## 0.9.0 Integration
Engine 0.8.0 + ChatGPT 0.8.2, 170 Shootout und lokales 2v2. Siehe CHANGELOG-0.9.0-INTEGRATION.md und docs/AUDIT-0.9.0-INTEGRATION.md.

## 0.9.1
Entwicklungszyklen, Saisonziele, Dart-Setups und Kamera-Coach. Siehe docs/DEVELOPMENT-0.9.1-API.md. Engine unverändert.

## 0.9.2
Claude-Engine-Zwischenstand 0.9.1 integriert. Lokales Doppel-K.o. unter Spielen oder Mehr → Turniere; 4–64 Menschen, echte 501-Matches, Fortsetzen und lokale Speicherung. Details siehe docs/AUDIT-0.9.2.md.

## 0.9.3
Turnierleistungscenter und verifizierte Sicherungswiederherstellung für X01-, Doppel-K.o.- und Kamera-Journal-Daten. Neue X01-Matches speichern versionierten Replay-Nachweis. Siehe CHANGELOG-0.9.3-CHATGPT.md, docs/VERIFIED-BACKUP-0.9.3-API.md und docs/AUDIT-0.9.3-CHATGPT.md.

## 0.9.4
Dart-Setups: strukturierter Material-A/B-Vergleich (ABBA/BAAB, vier gleich große Blöcke, 14 Tage). Karriere: aktuelle Form und Direktvergleich. Sicherungen erhalten die Materialversuche. Siehe CHANGELOG-0.9.4-CHATGPT.md, docs/EQUIPMENT-TRIALS-0.9.4-API.md und docs/AUDIT-0.9.4-CHATGPT.md.

## 0.10.0
Claude-Engine 0.10.0 integriert. Neue freie X01-Computergegner v2 mit fünf Spielstilen und freiwilliger Stufenempfehlung. Gemischte Doppel-K.o.-Turniere mit Computergegnern. Alte Replays bleiben v1. Siehe CHANGELOG-0.10.0-INTEGRATION.md und docs/AUDIT-0.10.0-INTEGRATION.md.

## 0.10.1
Performance Lab mit Präzisionsprofil, Messdaten-Qualität und CSV-Sitzungsimport. Kein natives Autodarts-Format. Siehe CHANGELOG-0.10.1-CHATGPT.md und docs/PRECISION-LAB-0.10.1-API.md.

## 0.10.5
Trainings-Wochenvergleich und sechs Standardtests. Siehe CHANGELOG-0.10.5-CHATGPT.md und docs/TRAINING-WEEK-0.10.5-API.md.

## 0.10.6
Dialog beim Wechsel laufender Einheiten und Checkout-Trainingsdiagnose, siehe CHANGELOG-0.10.6-CHATGPT.md.

## 0.10.7
Langzeit-Trainingscoach, Monatsverlauf und Zielfeld-Analyse. Siehe CHANGELOG-0.10.7-CHATGPT.md und docs/TRAINING-COACH-0.10.7-API.md.

## 0.10.8
Performance Lab: Zielfeldabstand und Zielpunkt-Zoom für vorhandene Kamera-Sitzungen. Siehe docs/LAB-FIELD-DISTANCE-0.10.8-API.md. Kein nativer Autodarts-Import.

## 0.10.9
Karriere: Aufstiegs- und Saisonrechner, konservative Punkte-Ranggrenzen und Restprogramm. Siehe docs/CAREER-OUTLOOK-0.10.9-API.md.

## RC2 – neuer Integrationsstand
Siehe CHANGELOG-1.0.0-rc.2.md, docs/AUDIT-1.0.0-rc.2.md und docs/HANDOVER-CLAUDE-1.0.0-rc.2.md.
Windows Journal-Brücke: START-KAMERA-BRUECKE-WINDOWS.bat oder `node tools/camera-journal-windows.mjs input.json kamera-journal.json`. Eingabe ist **unser normalisiertes Format** (docs/CAPTURE-BRIDGE-0.8.2.md), noch kein Autodarts-Rohexport. Datei unter Performance Lab → Kamera-Brücke prüfen und übernehmen. Ein Writer pro Journal. Falls nach Prozessabbruch eine Lockdatei übrig bleibt, erst laufenden Prozess prüfen; danach die verwaiste Lockdatei entfernen. Reale Daten nicht durch Demos ersetzen.

Weitere Entwicklung RC3: [Kamera-Wurfprofil](docs/CAMERA-PROFILE-1.0.0-rc.3.md), [Changelog](CHANGELOG-1.0.0-rc.3.md). Claude-Handover RC2 bleibt gültig; neue App-Dateien erhalten.

## 1.0.0-rc.4
Matchanalyse PRO und direkt startbares Training aus abgeschlossenen X01-Matches. Siehe [API und Audit](docs/MATCH-REVIEW-1.0.0-rc.4.md).
[Unabhängige Prüfung Claude 0.12.0-interim](docs/REVIEW-ENGINE-0.12.0-INTERIM.md): Testkandidat separat geprüft, stabile Engine weiterhin 0.10.0.

## 1.0.0-rc.5
[Persönliches Match-Nachtraining](docs/MATCH-FOLLOWUP-1.0.0-rc.5.md): Trainingsplan, Vorher-Nachher-Vergleich, Matchtransfer, Datensicherung. [Review Claude-Zielstärke](docs/REVIEW-ENGINE-0.12.0-STRENGTH.md).

## 1.0.0-rc.6
[Persönliche Checkout-Taktik und CSV-Kamera-Brücke](docs/PERSONAL-CHECKOUT-1.0.0-rc.6.md)

## 1.0.0-rc.7
[Lokale Kamera-Brücke: Windows, API, Audit](docs/LOCAL-CAMERA-INBOX-1.0.0-rc.7.md). Enthält RC6.

## 1.0.0-rc.8
[Autodarts-Diagnose und Zielpunkt-Experiment](docs/AUTODARTS-DIAGNOSE-1.0.0-rc.8.md).

## 1.0.0-rc.9
[Formcheck PRO und Coach 2.0](docs/FORM-COACH-1.0.0-rc.9.md).

## 1.0.0-rc.10
[Adaptive Trainingsleiter](docs/TRAINING-LADDER-1.0.0-rc.10.md).

## 1.0.0-rc.11 – Integrationskandidat, nicht veröffentlicht
[Audit Engine 0.13.0-interim](docs/REVIEW-ENGINE-0.13.0-INTERIM.md) · [Claude nächster Auftrag](docs/HANDOVER-CLAUDE-0.14.0.md). Experimentelle Zielstärke und Bot v3 bleiben für App-Spielstände gesperrt. Manuelle Eingabe und bisherige Bot-v2-Sparrings bleiben verfügbar.

## 1.0.0-rc.12 – Sparringscenter PRO
[Anleitung, Schnittstellen und Audit](docs/SPARRING-CENTER-1.0.0-rc.12.md). Neue Gegnerempfehlung nutzt weiterhin ausschließlich den freigegebenen Bot v2. Keine Live-Veröffentlichung.

## 1.0.0-rc.13 – Checkout-Trainer PRO
[Anleitung, Schnittstellen und Audit](docs/CHECKOUT-TRAINER-1.0.0-rc.13.md). Hypothetische Sandbox und Fehlwurf-Quiz getrennt von tatsächlichen Würfen; gezielte echte Übungen aus getrennten Profilquellen. Keine neue Engine oder Live-Veröffentlichung.

## 1.0.0-rc.14 – Langzeit-Messlabor & CPU
[Integration, Anleitung und Audit](docs/PERFORMANCE-LAB-3.0-1.0.0-rc.14.md). Mehr → Langzeit-Messlabor; Mehr → Sparringscenter PRO → Feine CPU-Zielstärke. Engine 0.14.0-interim; alte Spielstände behalten ihre Tags. Keine Live-Veröffentlichung.

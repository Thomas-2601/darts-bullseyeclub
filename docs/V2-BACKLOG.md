# BullseyeClub V2 · Backlog

Pflegedokument für den V2-Entwicklungsauftrag. Arbeitszweig: `v2-entwicklung` (abgezweigt von `main` @ 7ced560, Desktop 1.18.11).
Status je Etappe und Nachweise: siehe `docs/V2-STATUS.md`. Diese Datei listet nur Arbeitspakete und ihren Zustand.

Legende: [x] fertig und getestet · [~] begonnen · [ ] offen · [H] wartet auf Hardware-/Praxistest durch Thomas

## Etappe 0 · Bestand und Sicherung
- [x] Repo-Stand prüfen (main = 7ced560, Arbeitsbaum sauber), Arbeitszweig anlegen
- [x] Wiederherstellbare Sicherung: `D:\Darts\BullseyeClub-backup-7ced560.bundle` (git bundle, verifiziert)
- [x] Baseline: `npm run test:app` 1463 bestanden / 1 übersprungen; `npm run test:camera` 230; `npm test` (Wurzel) 11
- [~] Funktions- und Speicherformat-Matrix (Spielvarianten, Eingaben, Bot-Versionen, Replay, Bildschirme)
- [ ] Referenzprofil (zwei Freunde, Gast, Bot, beendetes und laufendes Match, Übungsprogramm, historische Würfe)
- [ ] Sicherungs-Prüfung in leeren Profilen: Vollsicherung, Ordnersicherung, verschlüsselte Sicherung, Fehlerfälle ohne Teilimport
- [ ] Schemawechsel: versionierte Sicherung vor Migration, zweimalige Migration mit identischem Ergebnis
- [ ] Extraktion neuer Logik aus `app/web/app.mjs` in testbare Module (laufend, pro Paket)

## Etappe 1 · Autodarts hat Vorrang
- [x] 1.1a Abruf-Lücke: Netzwerkfehler verlor Würfe (`prev=null`). Behoben: letzter bestätigter Stand bleibt, Nachholen bei Anschluss, sonst Klärung. Test `tests/autodarts-luecke.test.mjs`
- [x] 1.1b Altes Verhalten im Testfall `autodarts-formats` (nach Wiederverbindung nur Ausgangslage) auf Lückenlogik umgestellt
- [ ] 1.2 Trennung Erreichbarkeit / Board / Feed / letzte bestätigte Buchung; begrenzte Wiederholungen mit Abstand
- [ ] 1.2 Stabile Wurf-IDs aus Payloads prüfen (Feed-Epoche + Sequenz; Aufnahme und Dartposition)
- [ ] 1.2 Ereignisarten: Erstkontakt, Fortsetzung, Korrektur, Entnahme, neue Aufnahme, Prozessneustart, Pufferlücke
- [ ] 1.2 Aufnahme-Klärung in der Oberfläche („Aufnahme prüfen“ mit Übernehmen / Korrigieren / Verwerfen)
- [ ] 1.2 Gemeinsame Ereignisverarbeitung für adPoll, Hintergrundrekorder, Live-Anzeige und Training
- [ ] 1.2 Werfer aus dem Spielzustand vor jedem Dart (kein Zuordnen während Bot-Zug, Pause, nach Finish)
- [ ] 1.2 Dauerhafter lokaler Eingang mit eindeutiger ID, atomarer Cursor, Doppelbuchungsschutz
- [ ] 1.2 Zielpositionen erst nach Annahme; Korrektur, Undo und Kameratreffer auf denselben logischen Dart
- [ ] 1.3 Statuszeile mit Symbol (Desktop nicht erreichbar / Autodarts öffnen / auf Start klicken / verbunden / verbinde erneut / Aufnahme prüfen)
- [ ] 1.3 Stille-Hinweis nach 45 Sekunden bei aktivem menschlichem Zug (unterdrückt bei Bot, Entnahme, Menü, Pause, Spielende)
- [ ] 1.3 Lokale begrenzte Diagnose mit Median / p95, Exportpaket, Anleitung für echte Würfe
- [H] Praxistest am Board: leeres Board, Neustart mit steckenden Darts, Verbindungsunterbrechung während einer Aufnahme, 100 reale Würfe mit Referenzliste

## Etappe 2 · Kompaktes Menü
- [ ] Bereiche Start / Spielen / Training / Auswertung / System mit aufklappbaren Gruppen
- [ ] Aktive Gruppe automatisch öffnen, Auswahl je Profil speichern
- [ ] Alle bisherigen Ziele über Alt-neu-Liste nachweisen
- [ ] Tastatur, Fokus, aria-expanded, F11/Esc erhalten; schmale Flächen mit ausblendbarer Seitenleiste

## Etappe 3 · Spielerbezogene Analyse und lernender Plan
- [ ] Datenqualität je Dart (stabile ID, Revision, Quelle, Ziel und Zielherkunft, Position, Kalibrierung)
- [ ] Kennzahlen je Übung: Trefferquote, Streuung, Trend (mit Stichprobe und Zeitraum)
- [ ] Entscheidungsregeln: Mindestumfang 30, Wilson-Intervall, Bootstrap-Differenz, Schwellen 5 Prozentpunkte / 10 % Radius
- [ ] Priorisierung der Lücken mit dokumentierter Formel
- [ ] Plan mit 4/8/12 Wochen und 15/20/30/45/60 Minuten; Eingangstest 15 Minuten
- [ ] Planrevision, Festpinnen, Verschieben; keine Stapelung verpasster Einheiten

## Etappe 4 · Spielansichten und Auswertungen
- [ ] Standardansicht je Modus (Tabelle in V2-STATUS), TV-Ansicht, Fokus-Ansicht
- [ ] X01-Abnahme: 42 Rest mit S10 → D16, Bust, Finish mit Dart eins, Undo
- [ ] Analysecenter: 3-Dart-Average (Konvention dokumentiert), Aufnahmeverteilung, Doppelmatrix, Trefferbild, Verlauf, Spielende
- [ ] Lokaler Abendbericht; optional getrennte Elo-Liste (nur Mensch gegen Mensch)
- [ ] UI-Abnahme 1366×768, 1920×1080, 4K mit Skalierung; Vorher-/Nachher-Bilder

## Etappe 5 · Realistische Bots und lokaler Spielabend
- [ ] Inventar Bot-Versionen je Spiel und Variante (Tabelle), fehlende Bot-Unterstützung ergänzen
- [ ] Versionierte Simulation mit Seed, Kalibrierstand, Stil und Regelversion
- [ ] Räumliches Wurfmodell (radial, tangential, Ausreißer) getrennt von realen Messdaten
- [ ] Kalibrierung: je Stufe mind. 5.000 Legs 501 DO pro Seed (12345 und 987654), 1.000 Partien je Variante
- [ ] CLI-Befehl, CSV, Bericht Soll/Ist; Gleichstand-Test mit vertauschtem Antritt
- [ ] Replay identisch nach Speichern und Laden; Mehrspieler am Spielabend geprüft

## Separat · Eigenes Erkennungssystem
- [ ] Entscheidungsvorlage (Weg A Schnittstellenschicht, Weg B eigene Erkennung) ohne Kameraaktivierung

## Querschnitt
- [ ] Nach jedem Paket: automatisierte Tests, Dokumentation, Handbuch mit neuen Screenshots
- [ ] Versionsnummern getrennt führen (Root, App, Engine, Datenformat, Desktop)
- [ ] SHA256SUMS und Geräte-Prüfung erst beim Release-Gate (nicht bei jedem Zwischenstand)

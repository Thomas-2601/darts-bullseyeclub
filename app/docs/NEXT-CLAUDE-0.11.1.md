# Auftrag Claude – Engine 0.11.1 / 0.12.0
Basis: Darts_Engine_MegaUpdate_0.11.0-interim.zip + aktuelles ChatGPT Gesamtpaket 0.10.5. Nur Engine, Engine-Tests, Simulationswerkzeuge und Engine-Dokumentation ändern. Keine Änderungen an ChatGPT-Modulen, Web, Speicher oder UI. Produktive Engine 0.10.0 bleibt bis zur Freigabe stabil.
## P0 – reproduzierbarer, fortsetzbarer Simulationslauf
- Ursache des Persona-Abbruchs diagnostizieren: Seed, Kombination, Laufzeit, Exit-Code, Speicher, Dartlimit, letzter Fortschritt. Nicht einfach blind neu starten.
- Smoke-Lauf mit 10 Legs je Kombination (5 Personas × 10 Stufen × 2 Seeds, 12345/987654), dann 1000 Legs je Kombination = 100.000 Legs. Versionen v1/v2 getrennt, falls erneut gerechnet.
- Atomare Checkpoints pro Kombination, stabile Run-ID aus Parametern/Versionshash, Resume ohne doppelte Zeilen; fehlende Kombinationen und abgebrochene Legs ausdrücklich markieren. CLI für einzelne Persona/Stufe und Zeit-/Dartlimit; reproduzierbare Seeds; kein Nachwürfeln zur Ergebnisoptimierung.
- CSV mit tatsächlichen Darts, gutgeschriebenen Punkten, 3-Dart-Average, Checkout-Versuchen (Definition), Doppelquote, Median/P90 Dartzahl, Abschlussquote, Laufzeit. Zielband und Monotonie pro Persona je Seed; Abweichungen offen ausweisen. Keine empirische Kalibrierung behaupten.
- 3 fehlende historische out-Fixtures aus 0.10.0 ergänzen (siehe REVIEW-ENGINE-0.11.0-INTERIM.md), Herkunft/Hash dokumentieren; V3-Ergebnisse separat speichern. Tests aus frisch entpacktem eigenem ZIP.
## P1 – Kompatibilität und robuste Teams
- V1/V2 Golden-Hashes erhalten. V3 ausdrücklich opt-in, Export/Import/Undo/Korrektur deterministisch, keine automatische Migration auf V3. Manipulierte Versionen, Treffer, Ziele und RNG ablehnen.
- AP03 gemischte Teams 2v2 bis 4v4, pro Spieler ID/Typ/Bot-Stufe/Persona; faire Rotation, Bust/Checkout/Anwurf, individuelle Statistik, leg/set-Grenzen, Undo und deterministisches Replay inklusive Export/Import. Alte Teamstände behalten ihre Semantik.
- AP04 adaptLevel v2: Mindestdaten, max. eine Stufe zwischen Matches, manuelle Sperre, nachvollziehbarer Grund, keine automatischen Änderungen im laufenden Match. Tests für wenig Daten, Ausreißer, Grenzstufen und Regression.
## P2 – nach P0/P1 (eigenes Teilrelease möglich)
- AP05 Turnier: Setzlisten/Freilose, Gruppenphase/Tiebreaker, Doppel-K.o.-Reset, Teamturniere, persistente Replay-Validierung.
- AP06 Liga: Spielplan, Tabellen/Handicap/Teams, Gleichstand, Direktvergleich, Korrektur und Import; deterministische Auswertung.
- AP07 neue Modi: klare Spielregeln vor Implementierung, Bots differenziert nach Feldtyp, Solo/Mehrspieler, Undo, Export/Import und Simulation. Keine stillen Regelwechsel.
- AP08/09/10 Ereignisvertrag: Treffer/Ziel/externe ID/Spieler/Quelle getrennt, Deduplikation, Korrektur; keine erfundenen Autodarts-Endpunkte oder Kamerakoordinaten. AP11 Performance profilieren. AP13–15 Audit, API, Migrationsguide.
## Abnahme
Engine-only ZIP Darts_Engine_MegaUpdate_0.11.1.zip (oder 0.12.0 bei vollständiger Umsetzung), Changelog, Prüfprotokoll, Open Issues, Simulations-CSVs/Checkpoint-Manifest, API/Migration und Integrationstests mit neuestem ChatGPT-Paket. Status je AP: erledigt/getestet/teilweise/offen. Bei Abbruch lauffähiger Zwischenstand mit Diagnose statt angeblich vollständigem Release. Keine UI-/Geräte-/Autodarts-Tests behaupten, sofern nicht tatsächlich ausgeführt.

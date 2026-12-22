# Matchanalyse PRO – Schnittstelle und Audit
Stand 2026-12-20. Basis RC3. Nur App und unabhängiges Modul geändert.
## API
`reviewMatches(adaptedMatches,playerId)` liefert chronologisch absteigend eigene beendete X01-Partien mit mindestens einem abgeschlossenen Leg. Gleiche Zeitpunkte werden anhand der ID stabil sortiert. Doppelte Match-IDs werden abgelehnt.
`matchReview(adaptedMatches,{matchId,playerId})` liefert null für nicht gefunden/nicht beendet/Bot; andernfalls match, rules, stats, opponents, reference, scoring, directDoubles, finishableRests, legs, drill. Keine Schreiboperation; die Adapterdaten aus engine-adapter.mjs sind Voraussetzung. Aufruf über index.mjs.
## Berechnungen
- 3-Dart-Average: 3 × gutgeschriebene Punkte / tatsächliche Dartanzahl; bei unbekannter Dartzahl kein Gesamtwert. First 9 und Busts aus vorhandener Statistik-Engine.
- Scoring: Aufnahmen ab Rest >170, nur Straight-In; alle Darts der Aufnahme einschließlich Bust-/Miss-Darts. Kein isolierter Triple-Score.
- Referenz: maximal zehn vorher abgeschlossene Partien mit identischer X01-Startpunktzahl und In-/Out-Regel. Gleicher Zeitstempel wird nicht als früher gewertet. Mindestumfang 3 Matches und 90 bekannte Darts bei vollständiger Dartzahl. Darts-gewichteter Average; keine ungewichteten Matchmittel.
- Finishbare Restpunkte: mathematisch finishbarer Rest zum Aufnahmestart (3 Darts), Treffer = tatsächlich gefinisht. Keine Gleichsetzung mit Doppelversuchsquote.
- Direkte Doppelreste: Straight-In/Double-Out, sequenzieller Rest anhand tatsächlicher Treffer vor jedem Dart; D1–D20/DB, Treffer nur korrekt beendendes Double. Auch ein absichtlicher Stellwurf ist eine Gelegenheit, keine bekannte Zielabsicht. Bust-Gutschriften bleiben 0. Ohne Einzeldarts keine entsprechende Beobachtung.
- Empfehlung: mindestens 3 Gelegenheiten bei einem direkten Doppelrest und maximal 50 % Erfolg → 30 Darts auf dieses Doppel; andernfalls bei mindestens 2 Gelegenheiten mit maximal 50 % Erfolg an einem finishbaren Rest (Straight-In/Double-Out) → 10 Versuche mit 3 Darts vom selben Rest. Sonst High Score 10 Aufnahmen als Referenz. Schwellen sind heuristische Produktentscheidungen, nicht wissenschaftlich kalibriert. Kein Nachweis einer dauerhaften Schwäche oder Ursache einer Niederlage.
## UI und Integration
Vor dem Speichern nur Vorschau, danach Übungsstart über Statistik. Bestehende Sperre für laufende Einheiten bleibt wirksam. Karriereergebnisse werden über Fixture-ID ausgewählt; Turniermatches über Match-ID. Andere Spiele/Team-X01 und Altarchiv werden hier nicht ausgewertet. Das Training bleibt eine normale Session ohne persistente Zuordnung zum Ursprungsmatch. Kein Live-Kamerazugriff.
## Übergabe
Neue Dateien: modules/src/match-review.mjs, modules/tests/match-review.test.mjs, diese Doku und Changelog. Manuell zusammenführen: modules/src/index.mjs, web/app.mjs, Tests und Versionsanzeige. Engine und engine-compat unverändert.

## Testnachweis
920 Tests erfolgreich, 0 fehlgeschlagen (npm test). Neun neue Modultests, erweiterter simulierter DOM-Test. Getrennter Test mit eingehender 0.12.0-interim: 1043 grün; zusätzliche Checkout-Befunde siehe REVIEW-ENGINE-0.12.0-INTERIM.md. Kein echter Browser-, iPhone- oder Kamera-Test.

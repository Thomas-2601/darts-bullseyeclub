# Engine 0.9.1 – Zwischenstand (Basis: Darts_Tracker_Integration_0.9.0)

Status: TEILLIEFERUNG. AP 01 und AP 02 (Engine) sind umgesetzt und getestet.
AP 03 (Profi-Bots v2) und AP 04 (1000-Leg-Simulationen, vollständige Doku) sind NICHT abgeschlossen.

## AP 01 Stabilisierung – umgesetzt
- ENGINE-080-01: Shootout-Bot-Aufnahme hatte bis zu 4 Darts. Schleife auf 3 begrenzt.
- ENGINE-080-02: Team-Import akzeptierte Computer-Stufe, die nicht zum Match passt. Jetzt Fehler "Computer-Stufe von <Team> passt nicht zum Spiel".
- ENGINE-080-03: Korrektur einer Aufnahme verlor die Zielangaben (aim). Replay trägt jetzt die aufgezeichneten Ziele. Zusätzlich Prüfung, dass die Korrektur die Spielerreihenfolge nicht verschiebt.
- Checkout-Plan: ungültige Standard-Doppelfelder (Punktwerte statt Feldnummern) korrigiert auf [20,16,8,25,18]. Neue Prüfung checkPreferredDoubles, Ausgang (straight/double/master) in setupSuggestion berücksichtigt, openingMultipliers eingeführt.

## AP 02 Doppel-K.o.-Turnier – umgesetzt (Modul src/engine/double-elim.js)
- 4 bis 64 Teilnehmer, Freilose über Setzliste, deterministische Auslosung per Seed.
- Gewinnerbaum und Verliererbaum, Grand Final mit Reset-Regel (gfReset true/false).
- Ausscheidung bei zweiter Niederlage, Platzierungen 1..n.
- Speichern und Wiederherstellen (format 'darts-double-elim', version 1). Der Import baut das Turnier neu auf und vergleicht; abweichende Daten werden abgelehnt.
- Offen: Anbindung an competition-store als eigene Turnierart (aktuell eigene Serialisierung im Modul).

## Tests
- Neue Dateien: tests/ap01-stabilisierung.test.js (11), tests/ap02-doppel-ko.test.js (11).
- Gesamte Engine-Suite: 313 Tests, 313 bestanden, 0 fehlgeschlagen (Befehl: npm test).

## Offen
- AP 03: Profi-Bots v2 (taktische Zielwahl, Fehlerkorrektur, bevorzugte Doppel, Restpunkte, Persönlichkeiten, adaptive Schwierigkeit, versionierte Logik). Nicht begonnen.
- AP 04: Simulationen mit 1000 Legs je Stufe und zwei Seeds, Prüfung der zehn Stufen, Tests alter Speicherformate, Audit, API- und Integrationsdoku. Nicht begonnen.
- Wahrscheinlichkeiten der Bots sind Annahmen, keine Messdaten von echten Spielern.

# Schweizer System (AP 05 PRO)

Modul: `src/engine/swiss.js`. Ein Turnier ist ein reiner Zustand (Teilnehmer, Setzung, Runden, Paarungen, Freilose, Ergebnisse). Ausgabe und Eingabe über `exportSwiss` / `importSwiss`.

## Entscheidungen
| Nr. | Entscheidung |
|---|---|
| S1 | Setzung: deterministisch aus Seed und Name (Hash). Gleicher Seed, gleiche Setzung. |
| S2 | Paarung: nach Punkten absteigend, dann Setzung. Oberster freier Teilnehmer bekommt den nächsten freien Gegner, gegen den noch nicht gespielt wurde. |
| S3 | Gibt es keinen solchen Gegner, wird eine Wiederholung erlaubt und im Feld `rematches` gezählt (ausgewiesen). |
| S4 | Ungerade Teilnehmerzahl: Freilos an den niedrigsten Teilnehmer ohne bisheriges Freilos. |
| S5 | Punkte: Sieg 2, Freilos 2, Niederlage 0. Kein Unentschieden, Ergebnisse brauchen einen Sieger. |
| S6 | Rangfolge: Punkte, Leg-Differenz, Legs gewonnen, Setzung. |
| S7 | Rundenzahl: Standard ceil(log2 n), mindestens 3, höchstens 50. |
| S8 | Ergebnisse nur für Paarungen der aktuellen Runde. Eine Runde muss vollständig sein, bevor die nächste ausgelost wird. |

## Grenzen
- 4 bis 128 Teilnehmer.
- Keine Tiebreaker über Buchholz (nicht umgesetzt, Rangfolge gemäß S6).
- Paarung ist ein greedy Verfahren, keine Optimierung über die gesamte Runde. Bei ungünstigen Ergebnissen kann eine Wiederholung nötig werden (S3).
- Die Spiele selbst werden außerhalb des Turniermoduls mit der X01-Engine gespielt. Das Turnier verwaltet nur Paarungen und Ergebnisse.

## Speicherung
Format `darts-swiss`, Version 1. Import prüft Struktur, Setzung, Freilose, Ergebnisse und Rundenvollständigkeit. Manipulierte Stände werden abgelehnt.

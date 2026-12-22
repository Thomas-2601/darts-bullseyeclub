# Adaptive Schwierigkeit 2.0 (AP 04 / AP 03 der Spezifikation)

Funktion: `adaptLevel2({ current, history, matchInProgress, manual })` in `src/engine/adaptive2.js`. `adaptLevel` (0.10.0) bleibt unverändert.

## Eingabe
Je Match: `average`, `visits`, `won`, optional `checkoutAttempts`, `checkoutHits`, `first9`.

## Entscheidungen
| Nr. | Entscheidung |
|---|---|
| E1 | Datenbasis: letzte 20 Matches, Fenster 5, 10, 20 getrennt. |
| E2 | Ausreißer: Match-Ø wird auf ±25 um den Median des 20er-Fensters begrenzt. |
| E3 | Spielstärke = 0,5·Ø10 + 0,3·Ø5 + 0,2·Ø20 (gewichtet nach Aufnahmen). |
| E4 | Aussagekraft = min(1, Aufnahmen im 20er-Fenster / 150). Unter 0,5: keine Änderung. |
| E5 | Form = Ø5 − Ø20 (nur Anzeige). |
| E6 | Checkout-Quote und Siegquote nur Anzeige, fließen nicht in die Stufe ein. |
| E7 | Totband 4 Punkte um die Zielmitte. Höchstens eine Stufe. Richtung aus der nächsten Stufe. |
| E8 | manual oder laufendes Match: keine Änderung. |
| E9 | Konstanz: Streuung der Match-Ø im 10er-Fenster über 20 → keine Anpassung, Grund wird genannt. |
| E10 | Entwicklung über die Zeit (Steigung je Match über 10) und First-9-Average werden nur angegeben. |

## Tests
`tests/ap04-adaptiv2.test.js`: 17 Tests.

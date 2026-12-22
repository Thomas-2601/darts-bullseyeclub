# Simulationsbericht 0.3.0

Quelle: `tools/simulate-modes.mjs`, 1000 Spiele je Stufe und Variante, Seeds 12345 und 987654.
Ausgaben: `out/modes-0.3.0-seed12345.csv` und `out/modes-0.3.0-seed987654.csv` (je 130 Zeilen).
Mean-Werte pro Spieler; bei Cricket und Killer Summe der Darts geteilt durch die Spieleranzahl.

## Ergebnis
- Alle 260 Zeilen (beide Seeds): 1000 von 1000 Spielen beendet, 0 Abbrüche.
- Die Werte beider Seeds liegen eng beieinander (z. B. Around the Clock Standard Stufe 1: 67,55 gegen 67,40 Darts).

## Varianten und Stufen (Seed 12345)
| Modus | Variante | Stufe | Darts je Spieler | Punkte | Runden |
|---|---|---|---|---|---|
| Around the Clock | Standard | 1 | 67,55 | – | – |
| Around the Clock | Standard | 10 | 22,83 | – | – |
| Around the Clock | Double | 10 | 37,22 | – | – |
| Around the Clock | Triple | 10 | 44,41 | – | – |
| Cricket | Standard | 1 | 80,20 | 11,50 | – |
| Cricket | Standard | 10 | 27,82 | 13,93 | – |
| Cricket | Cut-Throat | 1 | 89,98 | 6,38 | – |
| Cricket | Cut-Throat | 10 | 31,06 | 4,15 | – |
| Cricket | No Score | 10 | 25,89 | – | – |
| Killer | Standard | 1 | 27,53 | – | – |
| Killer | Standard | 10 | 9,35 | – | – |
| Count Up | – | 1 | 24,00 | 233,64 | 8 |
| Count Up | – | 10 | 24,00 | 679,14 | 8 |
| High Score | – | 1 | 60,00 | 575,82 | 20 |
| High Score | – | 10 | 60,00 | 1703,28 | 20 |
| Halve It | – | 1 | 21,00 | 87,34 | 7 |
| Halve It | – | 10 | 21,00 | 437,43 | 7 |
| Shanghai | – | 1 | 43,83 | 174,12 | 14,61 |
| Shanghai | – | 10 | 3,44 | 7,35 | 1,15 |
| 121-Training | Ladder | 1 | 8,54 Darts je Runde | Endrest 115,47 | 10 Runden |
| 121-Training | Ladder | 10 | 5,54 Darts je Runde | Endrest 129,64 | 10 Runden |

Bei Count Up und High Score ist die Dartzahl fest, die Punkte steigen mit der Stufe. Beim 121-Training ist die Spalte „Punkte“ die Restzahl am Ende der Ladder, die Spalte „Darts“ ist der Durchschnitt je Runde.

## Einordnung
- Stufen trennen klar: Around the Clock, Cricket, Killer und Shanghai brauchen mit höherer Stufe weniger Darts. Das 121-Training steigt mit der Stufe auf eine höhere Endrestzahl.
- Variantenunterschiede jetzt sichtbar: Around the Clock Double braucht bei Stufe 10 rund 37 Darts, Triple rund 44, Standard rund 23. Cut-Throat braucht mehr Darts als Standard (89,98 gegen 80,20 bei Stufe 1).
- Cricket Tactics liefert bei Bots dieselben Werte wie Standard. Die Regel greift bei Bots nie, siehe OPEN-ISSUES.
- Die Trefferfaktoren (Single 1,0, Double 0,6, Triple 0,5) sind Annahmen. Die Ergebnisse zeigen Konsistenz und Stufenwirkung, aber keine Kalibrierung gegen echte Spieler.
- Shanghai bei Stufe 10 endet im Mittel nach 3,44 Darts. Das folgt aus der sofortigen Siegregel bei hoher Trefferquote und ist kein Maßstab für Menschen.

## Keine Neukalibrierung
Die Stufen wurden nicht verändert. Für die neuen Modi gibt es noch keine Zielbereiche, gegen die kalibriert werden könnte.

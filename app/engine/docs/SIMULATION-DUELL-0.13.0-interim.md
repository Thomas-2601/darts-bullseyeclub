# Direktduelle 501 (AP02), 0.13.0-interim

Setup: Computer A auf Ziel t, Computer B auf Ziel t+d. d = 0 (gleichauf), 5, 10. Ziele t = 20…100 in 5er-Schritten. Je Paarung 1000 Legs je Seed, Seeds 1 und 2. Sitz des stärkeren Spielers wechselt pro Leg, Starter unabhängig davon. Angegeben ist die Siegquote des stärkeren Spielers (Sitz wechselt, siehe Methode).
Starter-Wirkung: Siegquote des stärkeren Spielers getrennt nach Starter.

## Zusammenfassung je Abstand
| Abstand d | Paarungen | Ø Siegquote stärkerer Spieler | Spanne | Ø wenn er beginnt | Ø wenn er nicht beginnt |
|---|---|---|---|---|---|
| 0 | 34 | 0.503 | 0.470 bis 0.529 | 0.505 | 0.502 |
| 5 | 34 | 0.600 | 0.508 bis 0.774 | 0.602 | 0.598 |
| 10 | 34 | 0.676 | 0.572 bis 0.908 | 0.677 | 0.675 |

## Je Paarung (Mittel über beide Seeds)
| Ziel A (schwächer) | Ziel B (stärker) bei d=0 / 5 / 10 | Siegquote stärker d=0 | d=5 | d=10 |
|---|---|---|---|---|
| 20 | 20 / 25 / 30 | 0.489 | 0.760 | 0.889 |
| 25 | 25 / 30 / 35 | 0.506 | 0.718 | 0.790 |
| 30 | 30 / 35 / 40 | 0.497 | 0.639 | 0.785 |
| 35 | 35 / 40 / 45 | 0.514 | 0.655 | 0.750 |
| 40 | 40 / 45 / 50 | 0.503 | 0.627 | 0.708 |
| 45 | 45 / 50 / 55 | 0.510 | 0.619 | 0.693 |
| 50 | 50 / 55 / 60 | 0.496 | 0.582 | 0.683 |
| 55 | 55 / 60 / 65 | 0.504 | 0.620 | 0.673 |
| 60 | 60 / 65 / 70 | 0.486 | 0.576 | 0.672 |
| 65 | 65 / 70 / 75 | 0.514 | 0.575 | 0.625 |
| 70 | 70 / 75 / 80 | 0.488 | 0.524 | 0.581 |
| 75 | 75 / 80 / 85 | 0.510 | 0.520 | 0.601 |
| 80 | 80 / 85 / 90 | 0.506 | 0.571 | 0.607 |
| 85 | 85 / 90 / 95 | 0.512 | 0.551 | 0.621 |
| 90 | 90 / 95 / 100 | 0.518 | 0.581 | 0.629 |
| 95 | 95 / 100 / 105 | 0.507 | 0.538 | 0.595 |
| 100 | 100 / 105 / 110 | 0.497 | 0.549 | 0.589 |

## Methode und Befunde
- Sitzausgleich: Der stärkere Spieler wechselt pro Leg den Sitz (leg % 2). Starter ist davon unabhängig (floor(leg/2) % 2).
- Befund Sitzeffekt: Vor dem Sitzausgleich lag die Siegquote bei gleichen Zielen für Sitz B bei etwa 0,43 (gleicher Seed, fester Starter). Die Engine bevorzugt also Sitz A. Der Ausgleich hebt diesen Effekt auf (d=0: 0,503). Ursache noch nicht geklärt, vermutlich Reihenfolge der Zufallsziehungen im geteilten RNG. Offener Punkt.
- Befund Starter: Siegquote des stärkeren Spielers ist beim Starten und beim Nicht-Starten praktisch gleich (Abweichung unter 0,01).
- Gemessen wird nur die Engine-Simulation (Computer gegen Computer). Keine Aussage über reale Spielerinnen oder Spieler.

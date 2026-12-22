# Simulation Zielstärke (AP02), 0.13.0-interim

Engine: 0.13.0-interim, strength v1, Modus 501 mit Seeds 1 und 2, Modi 301/701/901 nur Seed 1. Je Ziel 1000 Legs, Ziele 20,25,…,110 (19 Werte). Start abwechselnd (Legs gerade/ungerade). Beide Spieler sind Computer auf demselben Ziel.
Zählung: Ø 3 Darts = gutgeschriebene Punkte / Darts × 3 über alle Würfe beider Spieler. First-9 = Punkte der ersten 9 Darts je Spieler-Leg geteilt durch die gespielten Aufnahmen (höchstens 3), gemittelt. Checkout-Dartquote = Checkouts / Darts mit Rest ≤ 170.

## Zusammenfassung je Modus
| Modus | Ziele | im Band ±3 | Mittlere Abweichung | Spanne der Abweichungen (Ziel-Mittel) | monoton steigend |
|---|---|---|---|---|---|
| 501 | 19 | 16 | -0.09 | -4.26 bis +3.71 | ja |
| 301 | 19 | 5 | -4.04 | -6.78 bis +0.48 | ja |
| 701 | 19 | 11 | +1.71 | -3.66 bis +6.17 | ja |
| 901 | 19 | 8 | +2.46 | -3.15 bis +6.92 | ja |

Keine Abbrüche (alle Legs beendet). Alle Zeilen Status complete.

## Modus 501 je Ziel
| Ziel | Ø 3 Darts (Seed 1 / Seed 2) | Abweichung (Mittel) | im Band ±3 | First-9 Ø | Darts/Leg | Checkout-Dartquote | Bust-Quote | Legs beendet |
|---|---|---|---|---|---|---|---|---|
| 20 | 15.633 / 15.857 | -4.26 | nein | 18.4 | 180.1 | 0.014 | 0.0384 | 2000 |
| 25 | 21.204 / 21.004 | -3.90 | nein | 25.2 | 132.2 | 0.022 | 0.0274 | 2000 |
| 30 | 27.612 / 27.567 | -2.41 | ja | 31.2 | 99.9 | 0.030 | 0.0245 | 2000 |
| 35 | 32.279 / 32.558 | -2.58 | ja | 37.6 | 84.9 | 0.036 | 0.0208 | 2000 |
| 40 | 39.181 / 39.409 | -0.70 | ja | 43.2 | 69.8 | 0.045 | 0.0184 | 2000 |
| 45 | 43.422 / 44.116 | -1.23 | ja | 50.2 | 62.4 | 0.050 | 0.0169 | 2000 |
| 50 | 51.297 / 50.599 | +0.95 | ja | 55.6 | 53.7 | 0.060 | 0.0159 | 2000 |
| 55 | 55.334 / 55.374 | +0.35 | ja | 61.6 | 49.5 | 0.064 | 0.0146 | 2000 |
| 60 | 61.699 / 61.923 | +1.81 | ja | 67.7 | 44.2 | 0.075 | 0.0137 | 2000 |
| 65 | 66.795 / 67.117 | +1.96 | ja | 74.7 | 40.8 | 0.079 | 0.0150 | 2000 |
| 70 | 73.719 / 73.702 | +3.71 | nein | 80.4 | 37.0 | 0.092 | 0.0125 | 2000 |
| 75 | 77.28 / 77.23 | +2.25 | ja | 83.9 | 35.5 | 0.096 | 0.0114 | 2000 |
| 80 | 80.793 / 80.692 | +0.74 | ja | 87.7 | 34.0 | 0.100 | 0.0118 | 2000 |
| 85 | 85.165 / 84.555 | -0.14 | ja | 92.1 | 32.1 | 0.109 | 0.0109 | 2000 |
| 90 | 90.322 / 90.115 | +0.22 | ja | 98.2 | 30.4 | 0.115 | 0.0108 | 2000 |
| 95 | 94.96 / 94.6 | -0.22 | ja | 104.0 | 28.9 | 0.121 | 0.0097 | 2000 |
| 100 | 101.615 / 101.387 | +1.50 | ja | 109.7 | 27.1 | 0.132 | 0.0084 | 2000 |
| 105 | 104.967 / 104.516 | -0.26 | ja | 113.9 | 26.4 | 0.134 | 0.0087 | 2000 |
| 110 | 109.54 / 111.41 | +0.47 | ja | 119.2 | 24.8 | 0.148 | 0.0080 | 2000 |

## Grenzen und ehrliche Einordnung
- Die Kalibrierung der Stufen (CALIBRATION in bot.js) ist nur für 501 gemessen. Für 301, 701 und 901 gibt es keine eigene Kalibrierung. Deshalb weichen diese Modi systematisch ab (siehe Zusammenfassung). Das ist ein Befund, keine Korrektur.
- Bei Ziel 20 liegt der Durchschnitt bei rund 15–16 und damit unter dem Zielband. Das ist die Untergrenze der bestehenden Stufe 1 und wird gemeldet, nicht vertuscht.
- Die Simulation misst Computer gegen Computer auf demselben Ziel. Direktduelle gleichauf/+5/+10 und Starterwechsel als getrennte Auswertung sind nicht ausgeführt.
- Nicht gemessen: Anteile Single/Double/Triple je Wurf, Double-Trefferquote je Ziel, Legdauer-Varianz. Die Felder sind nur für 501 vorhanden (checkoutDartRate, bustRate).
- Die Ergebnisse sind Modellwerte der Engine, keine Messungen realer Spielerinnen oder Spieler.
- Roh- und Summendaten: out/strength/run-501.jsonl, run-301/701/901.jsonl, SIMULATION-STRENGTH-ROWS.csv (mit Engine-Hash je Zeile).

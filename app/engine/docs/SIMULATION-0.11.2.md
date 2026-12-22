# Simulation 0.11.2 – Bot 3.0, alle 10 Persönlichkeiten

Lauf: 10 Persönlichkeiten × Stufen 1–10 × Seeds 12345 und 987654 × 1000 Legs = 200.000 Legs. Alle 200 Kombinationen vollständig, **0 Abbrüche**, 0 unvollständige Kombinationen.

Dateien: `out/v3-run/SIMULATION-0.11.2-v3.csv` (eine Zeile je Kombination, mit Zielband, Dartzahl-Median/P90, Checkout-Quote, Doppelquote, 180er/140er/100er, Bust-Quote), `out/v3-run/checkpoints-*.jsonl`, `out/v3-run/manifest-run2.json`.

Kennzeichnung: Die Ergebnisse stammen aus diesem Modell. Sie sind keine Kalibrierung gegen echte Spieler.

## Zielband und Monotonie je Persona und Seed
Das Zielband gilt für die Stufen laut Auftrag (Ziel-Average je Stufe). Eine Persona darf davon abweichen, das ist beabsichtigt. Abweichungen werden hier ausgewiesen, nicht wegkalibriert.

| Persona | Seed | im Zielband | monoton | außerhalb (Stufe:Ø) |
|---|---|---|---|---|
| balanced | 12345 | 10/10 | ja | – |
| scorer | 12345 | 10/10 | ja | – |
| doubles | 12345 | 9/10 | ja | 10:103.65 |
| consistent | 12345 | 10/10 | ja | – |
| streaky | 12345 | 7/10 | ja | 8:84.6, 9:94.5, 10:104.79 |
| tactician | 12345 | 7/10 | ja | 6:64.92, 9:93.35, 10:100.66 |
| finisher | 12345 | 10/10 | ja | – |
| safe | 12345 | 4/10 | ja | 5:54.25, 6:63.52, 7:72.02, 8:81.28, 9:89.51, 10:97.67 |
| pressure | 12345 | 10/10 | ja | – |
| fast | 12345 | 7/10 | ja | 8:84.48, 9:92.81, 10:101.16 |
| balanced | 987654 | 9/10 | ja | 9:94.56 |
| scorer | 987654 | 10/10 | ja | – |
| doubles | 987654 | 8/10 | ja | 9:94.98, 10:103.09 |
| consistent | 987654 | 10/10 | ja | – |
| streaky | 987654 | 8/10 | ja | 9:94.73, 10:104.4 |
| tactician | 987654 | 5/10 | ja | 6:64.87, 7:74.9, 8:84.99, 9:93.41, 10:100.87 |
| finisher | 987654 | 10/10 | ja | – |
| safe | 987654 | 4/10 | ja | 4:44.89, 6:62.97, 7:72.08, 8:81.3, 9:88.49, 10:98.31 |
| pressure | 987654 | 10/10 | ja | – |
| fast | 987654 | 7/10 | ja | 8:84.61, 9:94.3, 10:102.14 |

## Auffälligkeiten (offen)
- **safe** liegt in den meisten Stufen unter dem Band (bis zu ca. 10 Punkte in höheren Stufen). Die Persönlichkeit hat die geringste Aggression (0,2) und eine Triple-Quote von 0,94; das Modell erreicht die Zielbänder damit nicht. Ob das gewollt ist, ist eine Fachentscheidung.
- **tactician** und **fast** liegen in den oberen Stufen unter dem Band, teils deutlich (bis ca. 6 Punkte). Bei **fast** ist die geringere Sicherheit (0,2) mit niedrigeren Treffer-Quoten verbunden.
- **balanced**, **scorer**, **consistent**, **finisher**, **pressure** liegen überwiegend im Band; Abweichungen unter einem Punkt.
- Monotonie gilt für alle Personas über alle Stufen und beide Seeds.

## Modellannahmen
- Trefferwahrscheinlichkeiten je Feld, Persönlichkeitsfaktoren und Form sind Modellannahmen ohne Spielerdaten.
- Checkout-Quote: Aufnahmen mit Restpunkten ≤ 170 als Versuche; Erfolg, wenn die Aufnahme das Leg beendet.
- Doppelquote: Treffer auf angezielte Doppelfelder (ohne Bull).
- Die Ergebnisse wurden nicht nachträglich verändert.

## Nicht simuliert
- Head-to-head-Siegquoten (h2h) gegen den ausgewogenen Spieler wurden in diesem Lauf **nicht** erzeugt. Das alte Skript `tools/simulate-x01-personas.mjs` enthält sie, der neue Checkpoint-Lauf nicht.
- Speicherverbrauch und Trefferverteilung je Feld sind nicht gemessen.

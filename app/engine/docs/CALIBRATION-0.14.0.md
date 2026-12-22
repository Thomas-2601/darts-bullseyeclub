# Kalibrierung Stärke v2 (0.14.0-interim)

## Was kalibriert wird
Ein Stärkeziel (Ziel-Average, 20–110) wird in eine Mischung aus den Stufen 1–10 übersetzt. Diese Abbildung ist nur für die Stufenmittel gebaut. Gemessen wird, welche Average tatsächlich entsteht. Pro Modus (301, 501, 701, 901) ist deshalb eine Korrekturtabelle nötig.

## Verfahren
1. Entwicklungs-Seeds 101 und 102, je 1000 Legs pro Auswertung. Gemeinsame Zufallszahlen über alle Auswertungen (fester Match-Seed-Schlüssel), damit die Kurve glatt ist.
2. Je Modus und Ziel (20, 25, …, 110) sucht ein Sekantenverfahren den effektiven Mischwert e, bei dem die gemessene gewichtete 3-Dart-Average dem Ziel entspricht (höchstens 6 Iterationen, Restabweichung ≤ 0,3).
3. Ziele, deren e über 110,5 liegt, gelten als nicht erreichbar. Sie werden nicht in die Tabelle aufgenommen.
4. Die Tabelle wird als Modul geschrieben: src/engine/strength-calibration-table.js (generiert, nicht von Hand ändern).
5. Validierung auf getrennten Seeds 201 und 202, je 2000 Legs. Siehe docs/SIMULATION-STAERKE-0.14.0.md.

## Ergebnis
| Modus | Erreichbares Maximum | Anzahl Stützpunkte |
|---|---|---|
| 301 | 100 (105 und 110 nicht erreichbar, Bedarf e = 115 bzw. 117) | 17 |
| 501 | 110 | 19 |
| 701 | 110 | 19 |
| 901 | 110 | 19 |

Die Engine lehnt ein Match im Modus 301 mit Ziel über 100 ab. Das Limit ist also sichtbar und nicht still geklemmt.

## Grenzen
- Nur vier Modi (301, 501, 701, 901). Andere Modi haben keine Tabelle und bleiben unkalibriert (Identität, Höchstwert 110).
- Die Validierung zeigt die Simulation Computer gegen Computer. Sie sagt nichts über reale Spielerinnen und Spieler aus.
- Keine realen Profilmessungen verfügbar. Der Auftrag verlangt einen späteren Abgleich mit gemessenen Profilen; dieser ist offen.
- Die Tabelle gilt für Stärke v2. Stärke v1 (Legacy) bleibt unverändert und wird nicht kalibriert.
- Die Tabelle ist an die Engine-Quellen gebunden (Hash im Simulationsschlüssel). Eine Änderung an Bot- oder Stärkelogik erfordert eine neue Kalibrierung.

## Reproduzieren
```
MODES=301,501,701,901 LEGS=1000 node tools/strength-calibrate-014.mjs
node tools/strength-sim-014.mjs --design sim --mode 501 --seeds 201,202 --legs 2000 --calib on --out out/s014/val-sim-501.jsonl
python3 tools/build-report-014.py .
```

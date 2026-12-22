# Audit – Darts Tracker MegaUpdate 0.5.0
Stand 20.12.2026. Node 24.24.0, kein Browser-Rendering erfolgreich.

| Bereich | Ergebnis | Beleg |
|---|---|---|
| Gesamt-Tests | 397 grün, 0 Fehler/Skip (173 Engine + 224 weitere) | test-output.txt |
| Regression | 80 neue eigene Tests, 52 neue Engine-Tests gegenüber Paket 0.4.0; frühere 265 erhalten | tests/ und modules/tests/ |
| Datenimport | 4/4 bekannte Defektfälle abgelehnt | out/import-diagnosis-0.5.0.json |
| Training | 35 Modi, 875 synthetische Sessions abgeschlossen, 35.191 Darts | mega-training-benchmark.csv |
| Analyse X01 | 2.000 simulierte Legs, zwei Seeds, kein offenes Leg; Kennzahlen-Abgleich | mega-analytics-benchmark.csv |
| Claude-Modi | 12 Varianten × 10 Stufen × 1.000 Spiele × 2 Seeds = 240.000 beendet, 0 Abbruch; CSVs selbst bytegenau reproduziert | engine/out/modes-*.csv, out/modes-replay-comparison.log |
| Server | root redirect, UI/Module HTTP 200, package.json 404 | out/server-test-0.5.0.log |
| DOM-Verkabelung | Node-Ersatztest grün | test-output.txt |
| Browser | gestartet, aber Chromium-Binärdatei fehlt; keine Screenshots | out/browser-test-0.5.0.log |

Benchmark-Werte sind synthetisch, kein Nachweis echter Spielerentwicklung.
Bei X01-Analyse wurde Bot p0 ausdrücklich nur für den Benchmark als menschlicher
Analysegegenstand projiziert, nicht in der App oder in Benutzerdaten. Vier
Kennzahlen wurden mit der bisherigen Statistik abgeglichen. Kleine Stichproben
von je 100 Legs können ungleichmäßig sein, keine neue KI-Kalibrierung.
Die historischen 20.000 X01-Legs aus 0.4.0 werden nicht als neue Tests gezählt.

## Entscheidungen ohne individuelle Freigabe
- 35 Trainingsregeln, 121 Ladder und 170 Solo wie in MEGA-TRAINING-RULES.
- Skill-Einstufung und Coach-Schwellen sind konfigurationsbezogene Produktheuristiken.
- 9 Karriere-Ligen opt-in, drei fiktive Major-Turniere. Keine realen Turniernamen.
- Neue Erfolge werden aus Fakten abgeleitet; alter XP-Bestand bleibt erhalten.
- Anzeige fehlender Werte statt künstlicher Checkout-/Doppel-Zielangaben.
- Daten bleiben lokal; UI ist Integrationsvorschau, kein Produktivrelease.

## Einschränkungen
- Neue Claude-Modi sind beigefügt und getestet, noch nicht in der Vorschau
  verkabelt. Die KI der Varianten nutzt dieselbe Trefferquote; reproduzierbare
  Simulation ist kein Beweis für realistische Gegner. Undo nach Import der
  neuen Modi fehlt laut Engine-Design. Offene Claude-Punkte siehe
  engine/docs/OPEN-ISSUES.md.
- Keine biomechanische Wurfanalyse, keine punktgenaue Koordinaten-Heatmap ohne
  Koordinatendaten; Drucktraining ist kein Nachweis psychologischer Leistung.
- X01-Kennzahlen sind nicht alle aus alten Aufnahmen rekonstruierbar.
  86 Kennzahlen sind mögliche Ausgaben, nicht 86 immer verfügbare Messungen.
- Kein echter Browser-, Mobilgeräte-, Touch-, visueller oder Accessibility-Test.
- Kein Cloud-Sync, Online-Spiel, keine vollständige Wiederherstellung
  neuer Web-Backups oder Migration von Engine-Speicherformat 2.
- Keine Produktionsdaten verarbeitet, keine Artifact-Freigabe geändert.

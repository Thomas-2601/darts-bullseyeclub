# Offene Punkte 0.14.0-interim

## Engine
- **OI-14-01 Legacy Stärke v1:** Die Stufenfolge v1 hängt nur an Seed und Aufnahme. Sie ist in Simulationen wiederholbar und wurde deshalb in 0.13 als fehlerhaft gemessen. Sie bleibt unverändert, damit alte Replays identisch bleiben. Neue Spiele sollen v2 nutzen.
- **OI-14-02 Fünf Spielstile:** Nicht umgesetzt. Die Bot-Versionen 2 und 3 sind vorhanden, eine Stilzuordnung zur Stärkeskala fehlt.
- **OI-14-03 Reale Profile:** Keine gemessenen Profile verfügbar. Der Abgleich mit realen Spielen ist offen.
- **OI-14-04 Modi:** Kalibriert nur 301, 501, 701, 901. 301 nur bis 100.
- **OI-14-05 Checkout-Alternativen:** Fehlwurf-Routen, Nachbarsegmente und Risikoanalyse fehlen. Fixtures sind abgedeckt.
- **OI-14-06 AP04–AP06:** Wettbewerbskern, Modi ≥21 und Autodarts-Vertrag nicht begonnen.
- **OI-14-07 Benchmark:** p50/p95 für Checkout und Stärke nicht gemessen.

## Zur Auflösung früherer Befunde
- **0.13-Sitzbefund (aufgelöst):** Der vermutete Sitzvorteil von Spieler 0 war ein Fehler in den Werkzeugen. Zahlen als Anwurf wurden ignoriert, so dass Spieler 0 jedes Leg begann. Mit korrekter Konfiguration liegt der Sitzeffekt unter 0,004 (siehe SIMULATION-DUELL-0.14.0.md). Die Engine enthält keinen Sitzvorteil.
- **Stufenfolge über Legs (aufgelöst für v2):** Die v2-Folge hängt am Match-Anfangszustand und ist je Leg verschieden.

## Integration
- ChatGPT/Codex: Keine Änderung an modules/, web/, tests/ auf Root-Ebene, engine-compat/. Die App-Host-Sperre für Stärke v1 und botVersion 3 bleibt bestehen.

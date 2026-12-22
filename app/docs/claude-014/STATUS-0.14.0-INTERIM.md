# Status Engine 0.14.0-interim (Stand 21.12.2026)

Legende: fertig = mit Tests und Nachweis; teilweise = Kern umgesetzt, Rest offen; nicht begonnen = in dieser Runde nicht bearbeitet.

| AP | Thema | Status | Nachweis / Grenze |
|---|---|---|---|
| P0 AP01 | Anwurf, RNG, faire Simulation | fertig (Engine und Werkzeuge) | Zahl als starter wird abgelehnt; Werkzeuge nutzen {policy:'fixed', first}; Stärke v2 mit Stream aus Match-Anfangszustand, Seed, Spielerindex, Aufnahme; 2×2-Simulation mit Sitz und Anwurf (docs/SIMULATION-DUELL-0.14.0.md). Grenze: Legacy-Stärke v1 bleibt fehlerhaft (bewusst unverändert, siehe OPEN-ISSUES). |
| P0 AP02 | Persönlicher CPU-Gegner, Kalibrierung | teilweise | Kalibrierung für 301/501/701/901 mit Validierung auf getrennten Seeds: alle Mittel ±3 (größte Abweichung 1,16). Duelle gleich/+5/+10. Offen: fünf Spielstile, Profil-API für reale Messwerte, Modi außerhalb 301/501/701/901. |
| P1 AP03 | Checkout PRO | teilweise | Fixtures aller genannten Reste (61 … 170) mit Doppel-Route und höchstens 3 Darts getestet (tests/ap03-014-checkout-fixtures). Offen: Alternativrouten bei Fehlwurf, Risikoanalyse Single/Triple/Nachbar, Benchmark p50/p95, API-Beispiel für die UI. |
| P1 AP04 | Wettbewerbe und Teams | nicht begonnen | Die 0.13-Module (KO, Doppel-KO, Schweizer, Liga) bleiben unverändert. Keine Konsolidierung, keine Team-Erweiterung in dieser Runde. |
| P1 AP05 | Modi-Katalog (≥21) | nicht begonnen | Keine neuen Modi. |
| P1 AP06 | Autodarts-Engine-Vertrag | nicht begonnen | Keine Quellenprüfung auf autodarts.io in dieser Runde. Kein Adapter, keine Endpunkte erfunden. |
| P0/P1 AP07 | Speicher, Kompatibilität, Gate | teilweise | Golden-Hashes v1/v2/v3 durch Tests erhalten; Engine-Suite 542/542; RC11-Kandidat 1194/1194; Simulationsschlüssel mit Engine-Hash; Manifest mit SHA-256. Offen: Quality-Gate-Erweiterung um Schema-/Golden-Prüfung als eigenes Gate, Benchmark, vollständige Dokumentenüberarbeitung. |

## Was ausdrücklich NICHT aktiviert werden darf
- Stärke v2 in der App (Host-Gate unverändert, RC11 nutzt Stärke nicht).
- Kalibrierte Stärke als Spielangebot ohne Hinweis, dass sie nur in der Simulation geprüft ist.
- Modus 301 mit Zielen über 100.

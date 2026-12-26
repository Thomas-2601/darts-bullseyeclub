# BullseyeClub V2 · Status

Arbeitszweig `v2-entwicklung`, Basis `main` @ 7ced560 (Desktop 1.18.11). Backlog: `docs/V2-BACKLOG.md`.
Veröffentlicht wird nichts in dieser Phase: kein Push, kein Release, kein produktives Update.

## Etappe 0 · Bestand und Sicherung · teilweise

| Punkt | Stand | Nachweis |
|---|---|---|
| Repo-Stand und Arbeitszweig | fertig | `git branch --show-current` → `v2-entwicklung` |
| Wiederherstellbare Kopie | fertig | `D:\Darts\BullseyeClub-backup-7ced560.bundle`, `git bundle verify` ok |
| Baseline-Tests | fertig | `npm run test:app`: 1463 bestanden, 1 übersprungen, 0 fehlgeschlagen. `npm run test:camera`: 230 bestanden. `npm test` (Wurzel): 11 bestanden |
| Funktions- und Formatmatrix | offen | — |
| Referenzprofil und Sicherungsprüfung in leeren Profilen | offen | — |
| Schemawechsel mit Rückweg | offen | — |

## Etappe 1 · Autodarts hat Vorrang · begonnen

### 1.1 Reproduzierter Ausfall · behoben

**Befund (reproduziert):** Bei einem Abruffehler setzte `pollOnce` den letzten bestätigten Stand `prev` auf `null`. Der nächste erfolgreiche Abruf galt dann als Ausgangslage, und alle dazwischen gefallenen Würfe gingen verloren. Im Regressionstest kamen für T20, S5, D16 nur T20 und D16 an.

**Änderung** (`app/tools/autodarts-source.mjs`):
- Der letzte bestätigte Stand bleibt beim Fehler erhalten, eine Lücke wird vermerkt (`gap`).
- Passt der nächste Stand an den letzten bestätigten an, werden die fehlenden Würfe nachgetragen.
- Passt er nicht, wird nichts geraten: Der Vorgang wird als Klärung gezählt (`status().klaerung`).
- Der erste Stand nach dem Start bleibt Ausgangslage, steckende Darts werden nicht gebucht.

**Teständerung** (`app/tests/autodarts-formats.test.mjs`): Der Test „echter HTTP-Server … Wiederverbindung“ erwartete bisher, dass der erste Stand nach der Wiederverbindung nur Ausgangslage ist. Das war genau der Fehler. Die Erwartung ist jetzt D16, S3, T1 (S3 fiel während des Ausfalls).

**Tests:**
- neu: `app/tests/autodarts-luecke.test.mjs` (3 Tests: Abfolge mit Ausfall, Klärung bei fehlendem Anschluss, Start mit steckenden Darts)
- `npm run test:app` nach der Änderung: 1466 bestanden, 0 fehlgeschlagen, 1 übersprungen

**Offen in 1.1:** Die Pflichtfälle „Push und Poll gleichzeitig“, „drei identische Treffer“, „Korrektur S20 zu T20“, „Entnahme“, „Pufferüberlauf“, „Verlust der Antwort nach erfolgreichem Schreiben“ sind noch nicht alle automatisiert geprüft.

### 1.2 bis 1.3 · offen
Siehe Backlog. Am Board nötige Prüfungen sind als Hardware-Tests markiert, sie wurden nicht ausgeführt.

## Hardware-Tests (offen, nicht von mir ausführbar)
- Praxistest am echten Board (Etappe 1.3, Checkliste in der Auftragsbeschreibung)
- Verbindungsunterbrechung während einer laufenden Aufnahme
- 100 reale Würfe mit Referenzliste
- Vollsicherung auf einem leeren Testprofil am echten PC

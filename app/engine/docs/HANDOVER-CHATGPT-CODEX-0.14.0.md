# Übergabe an ChatGPT und Codex – Engine 0.14.0-interim

## Priorisierte Schnittstellen (neu)
1. **Stärke v2** – `createMatch({ mode, players, strength })`
   - Match-Ebene: `strength: { version: 2, target: 20–110, seed: 0…2^32−1 }` (nur botVersion 1).
   - Je Computer: `players[i].strength` mit denselben Feldern (überschreibt das Match-Ziel).
   - Ziele über dem Höchstwert des Modus werden abgelehnt (`maxTargetFor(mode)`: 301 → 100, sonst 110).
   - Version 1 bleibt gültig, aber fehlerhaft gemessen. Neue Spiele nur mit Version 2.
2. **Anwurf** – `createMatch({ starter: { policy: 'fixed', first: 0|1 } })`. Eine Zahl wird abgelehnt.
3. **Kalibrierung** – `effectiveTarget(target, mode)`, `maxTargetFor(mode)`, `setCalibrationTable(null)` nur für Tools.
4. **Profil** – unverändert aus 0.13 (`profileFromVisits`). Keine Umstellung.

## Integrationsreihenfolge (empfohlen)
1. Anwurf-Objekt in der App prüfen (Zahlen werden jetzt abgelehnt). Betrifft nur neue Aufrufe.
2. Stärke v2 hinter einer Einstellung aktivieren, nur für Computer-Gegner und nur auf Modi 301/501/701/901.
3. Anzeige des Höchstwerts (301: 100) und des Hinweises „Simulation, nicht gegen reale Spieler geprüft“.
4. Speicher: Stärke v2 im Spielstand (config.strength) wird vom Replay-Import akzeptiert.

## Freigabe-Blocker (nicht aktivieren, bevor geklärt)
- Stärke v2 in der App: Das Host-Gate (Sperre für v1/botVersion 3 bei alten Replay-Tags) ist nicht geändert. Ein Gate für Version 2 ist eine gemeinsame Entscheidung.
- Keine Behauptung „an reale Spielstärke kalibriert“. Es gibt keine gemessenen realen Profile.
- Checkout-Alternativrouten, Wettbewerbe, Modi ≥21 und Autodarts: nicht fertig.

## Verträge und Fixtures
- Die Simulationszeilen (out/s014/*.jsonl) enthalten Rohsummen und den Engine-Hash. Ein Ergebnis gilt nur für den Hash, mit dem es erzeugt wurde.
- tests/ap01-014-stream.test.js: Anwurf, Unabhängigkeit, Export/Import, Undo.
- tests/ap03-014-checkout-fixtures.test.js: genannte Reste (61 … 170).

## Was nicht verändert wurde
modules/, web/, tests/ (Root), engine-compat/, Kamera-Anbindung, Speicher-Backups, UI.

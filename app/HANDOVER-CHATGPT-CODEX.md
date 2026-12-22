# Übergabe 0.19.0 (Zwischenstand)

Kein Release-Kandidat. Keine Veröffentlichung.

## Neu seit 0.18.0
- `web/verified-backup.mjs`: Schweizer Turniere werden beim Backup-Import zusammengeführt (Schlüssel `swissTournaments`, Liste aus `{id, name, createdRound, t}`). Import über `SW.importSwiss` (Engine) mit Kanonik-Prüfung. Zusätzlicher Zusammenfassungsschlüssel `swissTournaments` im Bericht.
- `web/input-guard.mjs`: `createRepeatGuard(windowMs=40)`, `blocked(action, {x, y, t})`. Ersetzt die 0.17-Signatur (`windowMs=350`, ohne Position).
- `web/app.mjs`: Klick-Handler übergibt Position und Zeitstempel an den Schutz.

## Integrationshinweise
1. `web/verified-backup.mjs` und `web/app.mjs` sind gemeinsam genutzt. Änderungen nur an den genannten Stellen.
2. Kamera-Module unverändert.
3. Für ChatGPT: Die Backup-Datei enthält jetzt optional `swissTournaments`. Ältere Versionen ignorieren den Schlüssel.

## Neu: Computergegner-Profil
- `web/cpu-profile.mjs`: `cpuProfiles(legs, {playerId, asOf, mode, outRule})`, `periodProfile`, `opponentPresets(target)`, `reachability(target, style, mode)`, `adaptTarget(prev, measured, maxStep)`. Basis: `performancePeriods` aus `modules/src/performance.mjs` und `maxTargetForStyle` aus der Engine.
- `web/app.mjs`: `profileCardHtml()` im Sparringscenter.

## Offen (Release-Blocker)
- P1 bis P3 vollständig offen (Computergegner PRO, Checkout-Akademie, Wettbewerbe).
- Echtgerät-Test des Doppelklick-Schutzes.
- Browser- und Layouttests.

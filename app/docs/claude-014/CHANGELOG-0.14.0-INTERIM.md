# Changelog 0.14.0-interim

## Neu
- Stärke v2 (strength.js, version 2): Stufenfolge aus Match-Anfangszustand, Strength-Seed, Spielerindex und Aufnahmenummer. Wird in bot.js und im Replay-Import gleich berechnet.
- Kalibrierungstabelle für Stärke v2 (strength-calibration.js und strength-calibration-table.js) mit Höchstwert je Modus.
- createMatch lehnt Ziele über dem Höchstwert des Modus ab (z.B. 301 mit 105).
- Werkzeuge: tools/strength-sim-014.mjs, tools/lib/strength-run-014.mjs, tools/strength-calibrate-014.mjs, tools/strength-report-014.mjs, tools/build-report-014.py.

## Geändert
- createMatch lehnt eine Zahl als starter ab (TypeError). Erlaubt ist {policy, first}. Keine bestehenden Spiele betroffen, da Spielstände die Konfiguration als Objekt speichern.
- Alter Test ap01-st01-integration: Version 2 ist jetzt gültig, geprüft wird Version 3.

## Unverändert
- Bot v1, v2, v3 (Golden-Hashes), Stärke v1, Replay-Formate, Checkout-PRO-Schnittstellen, Liga, Schweizer System.

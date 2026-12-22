# Testbericht 0.19.0 (Zwischenstand)

- Volle Suite: `node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs` → 1281/1281, 0 Fehler. Log `out/test-full-019.log`.
- Vorher 1262. Neu: Backup Schweizer Turniere 7, Doppelklick-Schutz von 4 auf 6 Tests umgestellt (+2), Eingabe-Integration 3 neu. Der Replay-Test in `ap02-015-host` vergleicht jetzt echte Würfe statt zweier leerer Listen (kein Zählerzuwachs).
- Nicht ausgeführt: Browser-Tests, Echtgeräte-Test für Doppelklick, Layoutprüfung iPhone und Desktop.

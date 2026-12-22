# Architektur der Engine 0.3.0

## Schichten
- `src/engine/board.js`: Felder und Darts (Wert, Bezeichnung).
- `src/engine/rng.js`: deterministischer Zufallszustand (mulberry32), speicherbar.
- `src/engine/checkout.js`: Finish-Wege für X01 mit Cache-Grenze.
- `src/engine/x01.js`, `import.js`, `bot.js`, `bob27.js`, `state.js`: X01, Import mit Replay, Computergegner, Bob’s 27.
- `src/engine/modes/`: neue Modi, je eine Datei, plus `history.js` für den gemeinsamen Undo-Verlauf.
- `src/engine/validate.js`: gemeinsame Prüfungen.
- `src/engine/index.js`: Export aller Module.

## Prinzipien
1. Zustand ist reine Daten. Keine Klassen, keine Funktionen im Zustand.
2. Jede Änderung läuft über `throw…`, das zuerst prüft und dann einen neuen Zustand liefert.
3. Undo-Verlauf: `fork(s)` speichert einen Snapshot ohne Protokoll und merkt sich die Protokolllänge.
4. Speicherstand wird beim Laden durch erneutes Abspielen geprüft. Ein Unterschied führt zur Ablehnung.

## Abhängigkeiten
Keine externen Pakete. Node-Testrunner für Tests.

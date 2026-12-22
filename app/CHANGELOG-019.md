# Änderungen 0.19.0 (Zwischenstand) gegenüber 0.18.0
- Backup-Import übernimmt Schweizer Turniere, mit Engine-Prüfung und Konfliktschutz.
- Doppelklick-Schutz: nur dasselbe Ereignis (gleiche Aktion, Position, unter 40 ms) wird blockiert. Schnelle Würfe bleiben erhalten.
- Tests: 1262 → 1281.
- Computergegner-Profil (7/30/90 Tage) mit Mindeststichprobe, Voreinstellungen und Erreichbarkeitsprüfung im Sparringscenter.
- Eingabe-Integration (Store-Schicht): drei T20 = 180, Undo, Replay-Konsistenz.
- Korrektur: Replay-Test in ap02-015-host vergleicht jetzt tatsächliche Würfe.

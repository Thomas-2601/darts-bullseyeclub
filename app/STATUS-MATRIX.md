# Statusmatrix 0.19.0 (Zwischenstand, kein Release-Kandidat)

Legende: ✅ fertig mit Nachweis · 🟡 teilweise · ⬜ nicht begonnen · ⚠️ nicht geprüft

| Paket | Inhalt | Status | Nachweis |
|---|---|---|---|
| P0 Backup Schweizer Turniere | ✅ Import übernimmt Schweizer Turniere; Duplikate werden erkannt; ID-Konflikt abgelehnt; ungültige Ergebnisse abgelehnt | `tests/p0-019-schweiz-backup.test.mjs` 7/7 |
| P0 Mehrfachimport ohne Duplikate | ✅ für Schweizer Turniere; Doppel-K.o. und Matches bereits in 0.15 geprüft | dieselbe Datei, Test „Mehrfachimport“ |
| P0 Alle Wettbewerbe und Spielstände sichern | 🟡 Schweizer Turniere ✅; Teams, Gruppen und laufende Spiele im Backup nicht neu geprüft | — |
| P0 Doppelklick-Schutz | ✅ Drei schnelle T20 zählen als drei Würfe; blockiert nur identische Eingabe an gleicher Stelle innerhalb 40 ms. Echtgerät ⚠️ nicht geprüft | `tests/ap04-016-doppelklick.test.mjs` 6/6 (ersetzt die 0.17-Fassung, siehe AUDIT) |
| P0 Wiederherstellung, Korrektur, Undo, Abbruch umfassend | 🟡 Undo, Aufnahme-Korrektur und Replay über die Store-Schicht getestet (`tests/p0-019-eingabe.test.mjs` 3/3). Konfliktdialog und Rollback aus 0.16. Abbruchdialog und Wiederherstellung nach Absturz nicht gesondert getestet | `tests/p0-019-eingabe.test.mjs`, `tests/active-conflict.test.mjs` |
| P1 Computergegner PRO | 🟡 Profil 7/30/90 Tage mit Mindeststichprobe (3 Matches, 90 Darts, 2 Tage) ✅; Voreinstellungen gleich/+5/+10/leicht ✅ (angezeigt); Erreichbarkeit je Stil ✅; Anzeige im Sparringscenter ✅. Adaptive Anpassung zwischen Partien als Funktion ✅, aber noch nicht an den Startablauf angebunden. Voreinstellungen setzen das Ziel noch nicht automatisch. Konstanz und Form als Kennzahl angezeigt, nicht in das Ziel eingerechnet | `tests/p1-019-cpu-profil.test.mjs` 7/7 |
| P2 Checkout-Akademie (Trainer, Alternativen, Doppelfelder, Schwächenanalyse) | ⬜ nicht begonnen in 0.19; Checkout-Ansicht aus 0.17/0.18 vorhanden | — |
| P3 Wettbewerbe: Gruppen, Teams, Doppelspiele, Teilnehmerverwaltung | ⬜ nicht begonnen | — |
| P4 Release-Qualität | 🟡 Volle Suite 1281/1281. Browser- und Layoutprüfung ⚠️ nicht ausgeführt. Keine Veröffentlichung | `TEST-REPORT.md` |

Reservierte Kamera-Dateien: unverändert (siehe CHANGE-MANIFEST.json, `reservedCheck`).

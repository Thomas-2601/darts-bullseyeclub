# Audit 0.19.0 (Zwischenstand)

## Behoben in 0.19.0
1. **Backup-Import Schweizer Turniere (zuvor hoch):** Früher übernahm der Import Schweizer Turniere nicht. Jetzt werden sie über die Engine geprüft (`importSwiss`) und zusammengeführt. Gleiche ID mit gleichem Inhalt gilt als Duplikat, abweichender Inhalt als Konflikt. Manipulierte Partien (z. B. Unentschieden) werden abgelehnt.

2. **Doppelklick-Schutz (zuvor mittel):** Die 0.17-Fassung blockierte jede identische Wurfaktion innerhalb von 350 ms. Drei schnelle T20 wurden dadurch zu einem Wurf. Das war falsch und ist ersetzt: Jetzt wird nur dasselbe Ereignis (gleiche Aktion, gleiche Position, Abstand unter 40 ms) blockiert.
   - Hinweis zur Testhistorie: `tests/ap04-016-doppelklick.test.mjs` aus 0.17 wurde ersetzt, nicht entfernt. Die alten Erwartungen (Blockade bei 100 ms) widersprachen der neuen Anforderung. Die neuen Tests prüfen das Gegenteil und den Duplikatfall.

## Offen
- Doppelklick-Schutz nicht auf einem echten Gerät getestet. 40 ms ist eine Annahme und muss am Touchscreen geprüft werden.
- Backup: Teams, Gruppen und laufende Spiele sind im Merge nicht umfassend geprüft.
- Undo und Aufnahme-Korrektur: über die Store-Schicht getestet. Abbruchdialog nach Absturz und Wiederherstellung nach Neustart nicht gesondert getestet.
- P1 teilweise: Voreinstellungen werden angezeigt, setzen aber das Ziel nicht automatisch. Die adaptive Anpassung ist als Funktion getestet, aber nicht im Ablauf zwischen Partien verdrahtet. Form und Konstanz fließen nicht in das Ziel ein.
- P2 Checkout-Akademie und P3 Wettbewerbserweiterung nicht begonnen.
- Kein Browser- und Layouttest.

## Geprüft ohne Befund
- Bestehende Backup-Tests (`tests/verified-backup.test.mjs`) bleiben grün.
- Konfliktdialog und Stärke-Host-Gate aus 0.16 unverändert.

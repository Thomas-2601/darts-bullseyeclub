# Stand 0.23.0 (Zwischenstand, 21.12.2026)

## Erledigt
- AP01 Karriere-Ligen (`competitions`, Typ Liga): werden beim Backup-Import übernommen, wenn jedes Ergebnis durch erneutes Anwenden der Engine-Regeln (`commitFixtureResult`) den gespeicherten Stand bestätigt. Manipulierte Ergebnisse werden abgelehnt, gleiche ID mit anderem Stand ist ein Konflikt, zweiter Import zählt als Duplikat. Tests: `tests/p7-023-ligen-backup.test.mjs` (4).
- Teamspiele und Modus-Partien: bereits in 0.22.0.

## Weiterhin offen
- Pokal-Wettbewerbe (Typ Pokal) in `competitions`: nicht getestet. Die Prüfung könnte an der Fortschreibung der Runden scheitern und lehnt dann sicher ab.
- Gruppenturniere (`groupCups`), Freunde, Trainingsprogramme, Saison-Missionen, Kamera-Datensätze: nur gezählt, nicht wiederhergestellt.
- Laufende Spiele aus der Sicherung: nicht übernommen.
- Absturz-, Neustart-, Speicher-voll- und Gerätetests: nicht ausgeführt.
- `db.cpuAdaptive` wird nicht gesichert. AP02 Form und Konstanz fließen nicht in das Ziel ein.
- AP03 bis AP08: nicht begonnen beziehungsweise nicht ausgeführt.

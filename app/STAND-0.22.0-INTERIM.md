# Stand 0.22.0 (Zwischenstand, 21.12.2026)

## Erledigt
- AP01 Teamspiele (`teamMatches`) und Modus-Partien (`modeMatches`) werden im Backup-Import wiederhergestellt. Eindeutige ID, Datum muss gültig sein, gleiche ID mit gleichem Inhalt zählt als Duplikat, gleiche ID mit anderem Inhalt ist ein Konflikt. Höchstens 2000 Einträge je Liste. Tests: `tests/p6-022-teams-modi-backup.test.mjs` (5).
- Vorherige Pakete 0.19.0 bis 0.21.0 bleiben unverändert erhalten.

## Weiterhin offen (nicht wiederhergestellt, nur gezählt)
- Ligen und Gruppen (`competitions`): enthalten Ergebnisse mit Spielen, die erst gegen die Engine geprüft werden müssen. Keine Prüfung umgesetzt.
- Freunde (`friends`), Trainingsprogramme (`trainingPrograms`), Saison-Missionen (`seasonMissions`), Kamera-Datensätze (`cameraRecords`): nur gezählt.
- Laufende Spiele aus dem Backup (`active`) werden nicht aus der Sicherung übernommen. Nur der bestehende laufende Stand bleibt erhalten.
- Absturz-, Neustart-, Speicher-voll- und Gerätetests: nicht ausgeführt.
- `db.cpuAdaptive` (Glättung) wird nicht gesichert.
- AP02 Form und Konstanz fließen nicht in das Ziel ein.
- AP03 bis AP08 nicht begonnen beziehungsweise nicht ausgeführt.

## Tests
- Gesamtsuite 1299/1299 grün.

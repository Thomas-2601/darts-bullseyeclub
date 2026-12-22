# Stand 0.21.0 (Zwischenstand, 21.12.2026)

Dieses Paket schließt AP01 (Teil) und AP02 (Rest) ab. Die übrigen Arbeitspakete sind unverändert offen.

## Erledigt
- AP02 Voreinstellungen: wählbar im Sparringstart, Ziel aus dem 30-Tage-Profil (0.20.0).
- AP02 adaptive Anpassung zwischen Partien: `nextCpuTarget` in `web/cpu-profile.mjs`. Erste Partie übernimmt das Ziel direkt, danach höchstens ±5 je Partie. Der letzte Wert wird als `db.cpuAdaptive` gespeichert und beim nächsten Start einer Voreinstellung verwendet. Tests: `tests/p4-021-glaettung.test.mjs` (4).
- AP01 Grenzen: beschädigte Listen, übergroße Listen (>10000), fehlende oder doppelte IDs werden abgelehnt. Der aktuelle Stand bleibt dabei unverändert. Tests: `tests/p5-021-backup-grenzen.test.mjs` (4).
- AP01 Mehrfachimporte: bereits durch die vorhandenen Tests in `tests/verified-backup.test.mjs` abgedeckt (Matches, Turniere, Kamera-Journale werden beim zweiten Import als Duplikate gezählt, nicht doppelt übernommen).

## Bekannte Lücken (ausdrücklich offen)
- `db.cpuAdaptive` wird nicht im Backup gesichert und nicht wiederhergestellt. Nach einer Wiederherstellung startet die Glättung neu. Das ist beabsichtigt, aber nicht getestet.
- Teams, Ligen (`competitions`), Gruppen, Teamspiele (`teamMatches`), Modus-Partien (`modeMatches`), Saison-Missionen, Freunde und Trainingsprogramme werden beim Import nur gezählt und übersprungen (`skipped`). Sie werden NICHT wiederhergestellt. Für jede dieser Gruppen ist eine eigene Prüflogik nötig.
- Absturz- und Neustarttest, Speicher-voll-Test am Gerät und Doppelklick-Schwelle auf echter Hardware: nicht ausgeführt.
- AP02 Form und Konstanz fließen nicht in das Ziel ein.
- AP03 bis AP08: unverändert nicht begonnen beziehungsweise nicht ausgeführt (siehe STAND-0.20.0-INTERIM.md und UEBERGABE-GROSS-0.19.0.md).

## Tests
- Gesamtsuite 1294/1294 grün, auch im frisch entpackten ZIP.

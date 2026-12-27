# Arbeitsstand Masterauftrag vom 27.12.2026

Auftragstext: `D:\Darts\Uebergabe\BullseyeClub-2.0_2026-12-27\01-URSPRUENGLICHER-AUFTRAG.md`. Zweig `v2-entwicklung`, nur lokal. Kein Push, kein Merge, kein Release, kein Tag.

## Ausgangszustand

- Commit `2aeef2b`, Version 1.18.13, Arbeitsordner sauber, 1.920 Prüfungen bestanden, 1 übersprungen, 60 s.
- Sicherung: `D:\Darts\BullseyeClub-Sicherung-2aeef2b-vor-Masterauftrag.bundle` (geprüft mit `git bundle verify`) und Zweig `sicherung/vor-masterauftrag`. Die ältere Sicherung `BullseyeClub-backup-7ced560.bundle` bleibt unberührt.
- Zurück zum Ausgangszustand: `git switch -c zurueck sicherung/vor-masterauftrag`. Ohne das Projekt: `git clone "D:\Darts\BullseyeClub-Sicherung-2aeef2b-vor-Masterauftrag.bundle" BullseyeClub-alt`, dort `git switch sicherung/vor-masterauftrag` oder `git checkout 2aeef2b`.

## Pakete

| Paket | Status |
|---|---|
| 1 Wurfzuordnung nach Ausfällen | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN |
| 2 Direkte Wurfkorrektur | IN BEARBEITUNG |
| 3 Verlässliche Statistik | OFFEN |
| 4 Spielvorbereitung | OFFEN |
| 5 Trainingscoach aus dem Trefferbild | OFFEN |
| Gesamtprüfung, Benutzerwege, Bilder, Leistung | OFFEN |
| Handbuch, Testversion, Selbstkontrolle, Prüfpaket | OFFEN |

## Paket 1

Beide Vermutungen wurden am alten Code nachgestellt und bestätigt. Beim Nachstellen fielen zwei weitere Fehler auf.

1. Gleiche Felder galten als dieselben Darts. Warf Ben nach einem Ausfall dieselbe Aufnahme wie Anna, fiel sie ohne Frage weg. Das galt auch nach einem Neustart von BullseyeClub.
2. In Übungen gab es keinen Abgleich mit der Handeingabe. Ein im Ausfall eingetragener Dart zählte nach der Meldung doppelt.
3. Ein von Hand eingetragener Fehlwurf verdrängte den gemeldeten Treffer ohne Frage.
4. Korrekturen in Autodarts an Darts, die per Klärung nachgetragen wurden, gingen verloren.

Lösung in `app/web/wurf-eingang.mjs`: Als schon gewertet gilt ein Dart nur mit Beleg, also gleiche Stelle am Board (höchstens 3 mm) oder Handeingabe seit Beginn dieses Ausfalls. Sonst wird gefragt. Neu gespeichert werden `brett` (letzte gemeldete Darts) und `alias` (zweite Kennungen), beide optional. Ältere Stände bleiben lesbar.

Prüfungen: `app/tests/wurf-ausfall.test.mjs` (AD01 bis AD24, alle Spielarten, 150 zufällige Abende mit bekannter Wahrheit), Oberfläche „Gleiche Aufnahme von Anna und Ben“.

Grenzen der Schnittstelle: Autodarts zeigt nur, was gerade steckt. Aufnahmen, die im Ausfall geworfen und gezogen wurden, meldet es nicht nach. Trägt jemand im Ausfall eine ganze Aufnahme von Hand ein und steckt danach eine gleiche, nicht eingetragene Aufnahme des Gegners, hält die App sie für die eingetragene.

## Entscheidungen

- Der Prüfstand `Stand` liegt jetzt in `app/tests/wurf-stand.mjs`, damit beide Testdateien ihn nutzen. Kein bestehender Fall wurde geändert.
- Das simulierte Board der Oberflächenprüfung meldet zu jedem Feld eine Position, wie das echte.

## Nächster Schritt

Paket 2.

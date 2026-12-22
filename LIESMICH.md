# BullseyeClub

Darts-Tracker als Windows-Programm, mit Autodarts-Anbindung und eigener Kameraerkennung.

## Benutzen
- Installieren: `desktop\dist\BullseyeClub-Setup-<Version>.exe` doppelklicken. Update: neue Setup-Datei darüber installieren, die Daten bleiben erhalten.
- Anleitung: `desktop\INSTALLATION.md` und das Handbuch in der App (Hilfe & Version).

## Ordner
| Ordner | Inhalt |
|---|---|
| `desktop` | Programmhülle, Installer-Bau (`npm run dist`) |
| `app` | die Darts-App (Oberfläche, Spiel-Engine, Module) |
| `camera` | eigene Kameraerkennung (Kamera-Labor) |
| `tools`, `tests` | gemeinsame Hilfsprogramme und Tests |

## Prüfen
`npm run test:geraet` führt alle Tests und Prüfungen aus (Bericht in `geraete-bericht.txt`).

Die älteren Berichte (`CHANGELOG-*`, `AUDIT-*`, `STAND-*`, `HANDOVER-*`) sind Verlauf und werden fürs Programm nicht gebraucht.

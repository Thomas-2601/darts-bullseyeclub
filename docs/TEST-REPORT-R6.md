# Testbericht R6 · 21.12.2026
Linux, Node 24.24.0. Tatsächlich ausgeführt:
| Suite | Tests bestanden | Fehlgeschlagen |
|---|---:|---:|
| Unveränderte R5-App | 1320 | 0 |
| Camera Lab 0.13.0-alpha | 186 | 0 |
| Lokale Integration | 11 | 0 |
| Gesamt | 1517 | 0 |

12 neue Tests gegenüber R5, davon 11 Kamera und 1 Integration. Abgedeckt: feste lokale Adresse, gefilterte Daten, Verbindungsfehler, Ablauf, ungültige neue Snapshots, HTTP-Zugriffsbeschränkung, echter WebSocket gegen kontrollierten Server, manuelle Feldkorrekturen/MISS, Entnahmegate, wiederholte identische Aufnahmen, Sitzungsformat und Duplikatimport. Simulierter DOM-Ablauf mit Download-Bytes und identischer erneuter Sicherung.
Reproduzierbar mit npm run test:app, npm run test:camera, npm test. Logs test-r6-*.log. Die App wurde rekursiv gegen R5 verglichen: keine Änderungen. Die Suite wurde vor reiner Dokumentations-/Versionsanpassung ausgeführt; Kamera nach letzten neuen Tests wiederholt, Wurzel nach Starteranpassung erneut ausgeführt.

Optionaler Test mit Playwright in camera/tools/autodarts-browser-test.mjs: versucht, Chromium fehlt unter /usr/lib/chromium/chromium. Kein Browser-Ergebnis; kein Windows-, iPhone-, Kamera- oder Autodarts-Hardwaretest. Die Testdaten zeigen die hypothetische Snapshot-Struktur, nicht ein gemessenes Autodarts-Protokoll. Kein automatischer Live-Scorer und keine geometrischen Trefferpositionen von Autodarts. R5-eigene Live-Kamera-Funktion bleibt unverändert. Kein native Installer, keine Veröffentlichung.

## Freigabe
R6 ist ein separates Windows-Testpaket, kein Release 1.0. Claudes R5-Delta nicht übernommen (Profilimport akzeptiert Kollision mit eigenem Spieler sowie fehlende Namen), in eigener Integrationskopie aufbewahrt. Neue Claude-Version nach Fix integrieren. Vor Update Backup.

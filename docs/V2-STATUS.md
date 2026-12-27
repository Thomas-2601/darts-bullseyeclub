# BullseyeClub 2.0: Status

Stand 27.12.2026. Zweig `v2-entwicklung`, Basis `main` bei `7ced560` (Programm 1.18.11). Nur lokal: kein Push, kein Merge, kein Release, kein Tag.

**Nachtrag:** Vorbereitung und Veröffentlichung laufen jetzt automatisch, siehe `RELEASE.md` und `RELEASE-MESSUNG.md`. 2.0.0 bleibt bis zum Praxistest gesperrt.

**Kurz:** Etappen 0 bis 5 sind umgesetzt und automatisch geprüft. Der Praxistest am echten Board fehlt. Deshalb ist nichts für den Spielabend freigegeben.

Dieses Dokument nennt den Stand. Arbeitspakete: `V2-BACKLOG.md`. Prüfungen und Checkliste: `V2-ABNAHME.md`. Technik, Formate und Befehle: `V2-TECHNIK.md`. Eigene Erkennung: `V2-ENTSCHEIDUNG-AUTODARTS.md`. Computer: `bots4/BERICHT.md`.

## Etappen

| Etappe | Stand | Commit | Bild (App-Ordner `app/web/handbuch/`) |
|---|---|---|---|
| 0 Bestand und Sicherung | umgesetzt und geprüft | `7639e8d`, Abschluss-Commit | – |
| 1 Autodarts | umgesetzt und geprüft (simuliert), Board offen | `7639e8d`, `53c24b9`, `98c034f` | `klaerung.png`, `settings.png` |
| 2 Menü und Startseite | umgesetzt und geprüft | `156b11e` | `home.png` |
| 3 Training und Plan | umgesetzt und geprüft | `7d80f07` | `training.png`, `plan.png` |
| 4 Ansichten und Analyse | umgesetzt und geprüft | `302b8bf` | `spiel.png`, `tv.png`, `matchende.png`, `analyse.png` |
| 5 Computergegner | umgesetzt und geprüft (simuliert) | `14bf005` | `play.png` |
| Handbuch und Unterlagen | umgesetzt und geprüft | Abschluss-Commit | alle |
| Eigenes Erkennungssystem | nur Entscheidungsvorlage, wie beauftragt | Abschluss-Commit | – |

Alle Bilder sind echte Aufnahmen der laufenden App mit erfundenen Testprofilen.

## Letzter vollständiger Testlauf

| Gruppe | Art | Befehl | bestanden | fehlgeschlagen | übersprungen |
|---|---|---|---|---|---|
| App | Node | `npm run test:app` | 497 | 0 | 1 |
| Engine | Node | `npm run test:app` | 575 | 0 | 0 |
| Module | Node | `npm run test:app` | 519 | 0 | 0 |
| Kamera | Node, künstliche Bilder | `npm run test:camera` | 230 | 0 | 0 |
| Projektstamm | Node | `npm test` | 11 | 0 | 0 |
| Programmstart | Desktop, ohne Fenster | `npm --prefix desktop test` | 3 | 0 | 0 |
| Oberfläche | gerendert in Chrome | `npm --prefix desktop run test:ui` | 18 | 0 | 0 |
| **Summe** | | | **1.853** | **0** | **1** |
| Echte Hardware | Board, Kameras | Checkliste | nicht ausgeführt | | |

Die Gruppen liefen mit denselben Testdateien gleichzeitig, zusammen 49 Sekunden.

- Im Lauf davor scheiterte `autodarts-push` einmal. Ursache war eine feste Wartezeit im Test, nicht die Anbindung. Nach der Korrektur lief alles erneut.
- Übersprungen: ein Kameratest mit symbolischen Links, dafür fehlt unter Windows das Recht.
- Nicht ausführbar: `npm --prefix app run test:browser` bricht ab, weil Playwright fehlt. Das alte Skript ist für Linux gebaut und kennt die neuen Seiten nicht. Die Prüfung in Chrome (`test:ui`) deckt die Abläufe ab.
- Einmalig von Hand gestartet: Programm aus dem Quellcode mit eigenem Datenordner und Ports 18086/18091, während die installierte App lief. Startete, zeigte den echten Autodarts-Zustand und beendete sich sauber.
- Einmalig geprüft: Der abgelegte Stand vor 2.0 wird vom Code der Version 1.18.11 identisch eingelesen.
- Einmalig geprüft: sechs Seiten in 1920×1080, 4K und je mit 150 % Skalierung, ohne Querscrollen und abgeschnittene Knöpfe.

## Computergegner

1.085.000 von 1.085.000 Partien gespielt, keine Abbrüche, 92 von 92 Sollwerten erreicht, 3.822 Wiedergaben ohne Abweichung. Seeds 12345 und 987654. Ob die Computer wie Menschen wirken, ist eine Annahme des Modells.

## Bekannte Grenzen

- Nichts wurde mit echten Würfen geprüft. Die Laufzeit (Median 135 ms) stammt aus der Simulation.
- Die Ursache früherer echter Abbrüche von Autodarts ist nicht belegt. Die Diagnose zeichnet sie jetzt auf.
- Teamspiele bleiben ohne Computer, wie bisher.
- 1.18.11 liest Vollsicherungen nur bis 16 MB. Wer mit 2.0 sehr viele Partien sammelt, kann sie dort nicht mehr vollständig einlesen.
- Eine Vollsicherung enthält höchstens die neuesten 60.000 Würfe. Das ganze Archiv gibt es als eigene Datei.
- 1.18.11 kann Partien gegen die neuen Computer nicht wiedergeben.
- Auf einem 4K-Bildschirm ohne Windows-Skalierung ist die Standardansicht klein. Dafür gibt es die TV-Ansicht.
- Der Installer von 2.0 ist gebaut und in der Probefassung installiert, aber nie über die echte App in „Programme“. `SHA256SUMS.txt` gehört noch zu 1.18.11 und wird beim Release neu geschrieben.

## Nächster konkreter Arbeitsschritt

- **Offener Test:** Praxistest am Board, Punkt 1 bis 5 in `V2-ABNAHME.md`.
- **Letzter geprüfter Code:** Abschluss-Commit dieses Zweigs (`git log -1`). Davor `14bf005`.
- **Uncommittete Änderungen:** keine.
- **Betroffene Dateien bei Abweichungen:** `app/tools/autodarts-source.mjs`, `app/web/wurf-eingang.mjs`.
- **Nächster Befehl:** installierte App schließen, dann `npm --prefix desktop start`.

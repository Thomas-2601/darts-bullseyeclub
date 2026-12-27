# BullseyeClub 2.0: Status

Stand 27.12.2026. Zweig `v2-entwicklung`, enthält `main` bei `d528b4d` (Programm 1.18.12, veröffentlicht am 27.12.2026). 2.0 liegt nur lokal: kein Push, kein Merge nach main, kein Release, kein Tag.

**Schon mit 1.18.12 ausgeliefert:** Partienlager ohne Obergrenze, keine Bremse für verdeckte Fenster, schnellere Statistik, Vollsicherung bis 64 MB. Mit 1.18.13 dazu: Spielstand übersteht Absturz und Stromausfall. Alles andere aus 2.0 wartet auf den Praxistest.

**Testversion:** `D:\Darts\BullseyeClub Testversion\BullseyeClub Testversion.exe`, Start per Doppelklick, eigene Daten, eigene Ports, keine Updates. Neu bauen: `npm run release:testversion`.

**Release:** Vorbereitung und Veröffentlichung laufen automatisch, siehe `RELEASE.md` und `RELEASE-MESSUNG.md`. 2.0.0 bleibt bis zum Praxistest gesperrt.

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
| App | Node | `npm run test:app` | 518 | 0 | 1 |
| Engine | Node | `npm run test:app` | 575 | 0 | 0 |
| Module | Node | `npm run test:app` | 519 | 0 | 0 |
| Kamera | Node, künstliche Bilder | `npm run test:camera` | 230 | 0 | 0 |
| Projektstamm | Node | `npm test` | 36 | 0 | 0 |
| Programmstart | Desktop, ohne Fenster | `npm --prefix desktop test` | 11 | 0 | 0 |
| Oberfläche | gerendert in Chrome | `npm --prefix desktop run test:ui` | 22 | 0 | 0 |
| **Summe** | | | **1.911** | **0** | **1** |
| Echte Hardware | Board, Kameras | Checkliste | nicht ausgeführt | | |

Gelaufen am 27.12.2026 auf Commit `fec89ee`, einmal in `npm run release:testversion` und einmal in `npm run release:probe` (ganzer Probelauf bestanden in 3:44 min).

- Im Probelauf davor scheiterte „Zweites Fenster schreibt nicht mit“ einmal, während nebenbei ein weiterer Browsertest lief. Naheliegende Ursache: Der Browser bremst verdeckte Fenster. Diese Bremse betraf auch das Programm und ist jetzt aus. Danach lief die ganze Kette zweimal durch.
- Übersprungen: ein Kameratest mit symbolischen Links, dafür fehlt unter Windows das Recht.
- Einmalig von Hand gestartet: Programm aus dem Quellcode mit eigenem Datenordner und Ports 18086/18091, während die installierte App lief. Startete, zeigte den echten Autodarts-Zustand und beendete sich sauber.
- Update von 1.18.12 auf 2.0.0 und der Rückweg laufen in jedem Probelauf mit echten, signierten Installern.

## Computergegner

1.635.000 von 1.635.000 Partien gespielt, keine Abbrüche, 97 von 97 Sollwerten erreicht, 6.022 Wiedergaben ohne Abweichung. Seeds 12345 und 987654. Ob die Computer wie Menschen wirken, ist eine Annahme des Modells.

## Absturz und Stromausfall

Chromium schreibt den Spielstand von selbst nur etwa einmal je Minute auf die Platte. Gemessen in der fertigen EXE: 25 s nach der letzten Änderung fehlten nach einem harten Abschuss vier von sechs Änderungen. 2.0 schreibt jetzt alle 5 s, danach fehlte nichts mehr. `npm run release:testversion` prüft das bei jedem Bau. Seit 1.18.13 auch in der veröffentlichten App. Normales Schließen war nie betroffen.

## Bekannte Grenzen

- Nichts wurde mit echten Würfen geprüft. Die Laufzeit (Median 135 ms) stammt aus der Simulation.
- Die Ursache früherer echter Abbrüche von Autodarts ist nicht belegt. Die Diagnose zeichnet sie jetzt auf.
- Teamspiele bleiben ohne Computer, wie bisher.
- 1.18.11 liest Vollsicherungen nur bis 8 MB und zeigt nach einem Rückweg von 1.18.12 oder 2.0 nur die nicht ausgelagerten Partien (Test: 32 von 136). Mit 1.18.12 sind sie wieder da. Wer mit 2.0 sehr viele Partien sammelt, kann sie dort nicht mehr vollständig einlesen.
- Eine Vollsicherung enthält höchstens die neuesten 60.000 Würfe. Das ganze Archiv gibt es als eigene Datei.
- 1.18.11 kann Partien gegen die neuen Computer nicht wiedergeben.
- Auf einem 4K-Bildschirm ohne Windows-Skalierung ist die Standardansicht klein. Dafür gibt es die TV-Ansicht.
- Der Installer von 2.0 ist gebaut und in der Probefassung installiert, aber nie über die echte App in „Programme“. `SHA256SUMS.txt` gehört noch zu 1.18.12 und wird beim Release neu geschrieben.

## Nächster konkreter Arbeitsschritt

- **Update und Rückweg:** 1.18.12 → 2.0.0 → 1.18.12 am 27.12.2026 auf `59c9477` geprobt (`npm run release:probe`, 3:49 min), mit Testdaten: 9 Partien, 30 Einheiten und 180 Würfe blieben erhalten.
- **Testspiel in der EXE:** am 27.12.2026 in einer Kopie der fertigen Testversion mit simuliertem Board durchgespielt, mit Schließen mitten in der Aufnahme und Autodarts-Ausfall: bestanden.
- **Offener Test:** Praxistest am Board, geführtes Spiel in der Testversion (`V2-ABNAHME.md`).
- **Letzter geprüfter Code:** siehe `git log`, die Testversion nennt ihren Stand in `LIESMICH.txt`.
- **Uncommittete Änderungen:** keine.
- **Betroffene Dateien bei Abweichungen:** `app/tools/autodarts-source.mjs`, `app/web/wurf-eingang.mjs`.
- **Nächster Befehl:** installierte App schließen, dann Doppelklick auf die Testversion.

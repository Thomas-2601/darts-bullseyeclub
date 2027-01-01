# BullseyeClub 2.0: Status

Stand 27.12.2026. Zweig `v2-entwicklung`, nur lokal: kein Push, kein Merge nach main, kein Release, kein Tag. Veröffentlicht ist 1.18.13.

**Kurz:** Die Etappen 0 bis 5 und die zwölf Pakete des Masterauftrags sind umgesetzt und automatisch geprüft. Auf diesem Stand fehlt weiterhin ein bestandener Praxistest am echten Board. Thomas hat die Sperre am 27.12.2026 ausdrücklich ohne ihn aufgehoben und 2.0.0 freigegeben. Der Praxistest wird nachgeholt.

**Schon veröffentlicht:** mit 1.18.12 Partienlager ohne Obergrenze, keine Bremse für verdeckte Fenster, schnellere Statistik, Vollsicherung bis 64 MB. Mit 1.18.13: Der Spielstand übersteht Absturz und Stromausfall.

**Testversion:** `D:\Darts\BullseyeClub Testversion\BullseyeClub Testversion.exe`, Start per Doppelklick, eigene Daten, eigene Ports, keine Updates. Welcher Stand darin steckt, steht in `LIESMICH.txt`. Neu bauen: `npm run release:testversion`.

| Dokument | Inhalt |
|---|---|
| `V2-ARBEITSSTAND.md` | Pakete 1 bis 12, Befunde, Entscheidungen |
| `V2-ANFORDERUNGEN.md` | jedes Kriterium mit Status und Prüfung |
| `V2-ABNAHME.md` | Autodarts-Matrix, Praxistest, geänderte Tests |
| `V2-BACKLOG.md` | erledigt und offen |
| `V2-TECHNIK.md` | Aufbau, Formate, Befehle |
| `V2-LEISTUNG.md` | Messwerte vorher und nachher |
| `V2-RELEASE-NOTIZEN.md` | Entwurf der Versionshinweise |
| `RELEASE.md`, `RELEASE-MESSUNG.md` | Ablauf der Veröffentlichung |
| `V2-ENTSCHEIDUNG-AUTODARTS.md`, `bots4/BERICHT.md` | eigene Erkennung, Computer |

## Letzter vollständiger Testlauf

| Gruppe | Art | Befehl | bestanden | fehlgeschlagen | übersprungen | Ausgangszustand |
|---|---|---|---|---|---|---|
| App | Node | `npm run test:app` | 637 | 0 | 1 | 525 |
| Engine | Node | `npm run test:app` | 575 | 0 | 0 | 575 |
| Module | Node | `npm run test:app` | 570 | 0 | 0 | 519 |
| Kamera | Node, künstliche Bilder | `npm run test:camera` | 230 | 0 | 0 | 230 |
| Projektstamm | Node | `npm test` | 38 | 0 | 0 | 36 |
| Programmstart | Desktop, ohne Fenster | `npm --prefix desktop test` | 12 | 0 | 0 | 12 |
| Oberfläche | gerendert in Chrome | `npm --prefix desktop run test:ui` | 51 | 0 | 0 | 23 |
| **Summe** | | | **2.113** | **0** | **1** | **1.920** |
| Echte Hardware | Board, Kameras | Checkliste | nicht ausgeführt | | | |

Gelaufen am 27.12.2026 in 92 s. Übersprungen ist ein Kameratest mit symbolischen Links, dafür fehlt unter Windows das Recht. Im Lauf davor scheiterte „direct camera POST“ einmal unter Last. Die Ursache lag im Programm und ist behoben. „20 gegen 19“ scheiterte unter Last, weil die Prüfung nicht auf ihr eigenes simuliertes Board wartete. Das ist berichtigt. „Weg 03“ deckte dagegen einen Fehler im Programm auf: Traf zwischen Drücken und Loslassen ein Wurf ein, zeichnete die App neu und der Klick ging verloren. Das ist behoben und mit zwei eigenen Prüfungen abgesichert.

## Computergegner

1.635.000 von 1.635.000 Partien gespielt, keine Abbrüche, 97 von 97 Sollwerten erreicht, 6.022 Wiedergaben ohne Abweichung. Seeds 12345 und 987654. Ob die Computer wie Menschen wirken, ist eine Annahme des Modells.

## Absturz und Stromausfall

Chromium schreibt den Spielstand von selbst nur etwa einmal je Minute auf die Platte. Gemessen in der fertigen EXE: 25 s nach der letzten Änderung fehlten nach einem harten Abschuss vier von sechs Änderungen. 2.0 schreibt jetzt alle 5 s, danach fehlte nichts mehr. `npm run release:testversion` prüft das bei jedem Bau. Seit 1.18.13 auch in der veröffentlichten App. Normales Schließen war nie betroffen.

## Bekannte Grenzen

- **Echte Würfe:** Ein erster Lauf mit 75 Darts am 27.12.2026 galt einem älteren Stand und war auffällig. Der gefundene Fehler ist behoben, ein neuer Lauf fehlt.
- **Autodarts nennt nur, was gerade steckt.** Im Ausfall geworfene und gezogene Darts kommen nicht nach.
- **Außenwürfe:** Wie Autodarts sie benennt, ist am Board noch nicht belegt. Alle 15 echten Fehlwürfe hatten eine Position, daraus bestimmt die App den Sektor.
- **Schwellen** für Empfehlungen, Trainingsanteile und Scoringvergleich sind nur an künstlichen Spielern geprüft.
- Doppel zwei gegen zwei bleibt ohne Computer.
- Eine Vollsicherung enthält höchstens die neuesten 60.000 Würfe. Das ganze Archiv gibt es als eigene Datei.
- Version 1.18.11 und älter liest Vollsicherungen nur bis 8 MB und zeigt nach einem Rückweg nur die nicht ausgelagerten Partien und höchstens die neuesten 5.000 Würfe. Partien gegen die neuen Computer kann keine 1.18 wiedergeben.
- Auf einem 4K-Bildschirm ohne Windows-Skalierung ist die Standardansicht klein. Dafür gibt es die TV-Ansicht.
- Der Installer von 2.0 lief nur in der Probefassung, nie über die echte App in „Programme“.

## Wiederherstellen

- **Stand vor dem Masterauftrag:** Zweig `sicherung/vor-masterauftrag` (`2aeef2b`) oder `D:\Darts\BullseyeClub-Sicherung-2aeef2b-vor-Masterauftrag.bundle`. Befehle in `V2-ARBEITSSTAND.md`.
- **App:** 2.0 legt beim ersten Start den alten Spielstand beiseite. Update und Rückweg 1.18.12 → 2.0.0 → 1.18.12 wurden am 27.12.2026 auf `59c9477` mit Testdaten geprobt, vor dem Masterauftrag. Vor einem Release läuft `npm run release:probe` noch einmal.

## Nächster Schritt

1. Installierte App schließen, Testversion starten, „Praxistest öffnen“, alle Schritte machen, auch „In BullseyeClub korrigiert“ und „Drei Außenwürfe mit Sektor“.
2. Abweichungen führen nach `app/tools/autodarts-source.mjs` und `app/web/wurf-eingang.mjs`.
3. Abweichungen beheben und als 2.0.1 veröffentlichen, wenn Thomas das freigibt.

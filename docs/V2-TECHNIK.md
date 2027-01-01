# BullseyeClub 2.0: technische Beschreibung

Gilt für den Zweig `v2-entwicklung`. Bedienung: Handbuch in der App. Stand und Nachweise: `V2-STATUS.md`. Abnahme: `V2-ABNAHME.md`.

## Starten und prüfen

| Zweck | Befehl im Projektordner |
|---|---|
| Testversion als Programm, eigener Datenordner `desktop/testprofil`, Ports 18086 und 18091 | `npm --prefix desktop start` |
| Testdaten verwerfen | Testversion schließen, Ordner `desktop/testprofil` löschen |
| App, Engine und Module | `npm run test:app` |
| Kamera | `npm run test:camera` |
| Projektstamm | `npm test` |
| Programmstart | `npm --prefix desktop test` |
| Echte Oberfläche in Chrome ohne Fenster, simuliertes Autodarts | `npm --prefix desktop run test:ui` |
| Computergegner simulieren | in `app`: `node tools/bots4.mjs simulieren`, danach `node tools/bots4.mjs bericht` |

`npm --prefix app run test:browser` startet dieselbe Prüfung. Das frühere Skript `app/tools/browser-check.mjs` brauchte Playwright und Linux, seine Schritte stehen jetzt als „Rundgang“ in `test:ui`. Einen einzelnen Fall startet die Umgebungsvariable `NUR`, zum Beispiel `NUR=Rundgang`.

## Weg eines Wurfs

```mermaid
flowchart LR
  A[Autodarts Desktop<br>Port 3180, nur Lesen] --> B[autodarts-source.mjs<br>Journal mit Nummern]
  B --> C[wurf-eingang.mjs<br>zuordnen oder klären]
  C --> D[Spielstand<br>localStorage]
  D --> E[wurf-archiv.mjs<br>IndexedDB]
  D --> F[Ansichten, Statistik, Coach]
  E --> F
```

- **Quelle:** vergleicht jeden Boardstand mit dem letzten bestätigten und schreibt Ereignisse: Wurf, Korrektur, Entnahme, Klärung, Ausfall. Kennung `epoch:nr`. Jeder Neustart der Quelle beginnt eine neue `epoch`.
- **Eingang:** Lesestand, Wertung, offene Klärung und Archivauftrag stehen im selben Datensatz wie der Spielstand. Ein Schreibvorgang sichert alles oder nichts. Dadurch zählt ein Wurf nach einem Absturz genau einmal.
- **Archiv:** Aufträge bleiben im Spielstand, bis sie in IndexedDB liegen. Mehrfach ausgeführt ergibt dasselbe.
- **Fenster:** Nur ein Fenster schreibt. `?zuschauer` liest nur.

## Speicherformate

| Ort | Inhalt | Neu in 2.0 |
|---|---|---|
| localStorage `darts-tracker-next-v1` | Profile, Spiele, Training, Plan, laufende Einheit, `version: 1` | `wurfEingang` (Fassung 1), `uebungsziele`, `vorgemerkt`, `trainingsauftraege`, `dartwechsel`, `trainingsgewichte`, `scoringziel`, Planfelder `dynamisch`, `replanHistory`, `pause` |
| localStorage `bullseyeclub.autodartsWuerfe.v1` | bisherige Wurfliste | wird einmal übernommen und nicht mehr geändert |
| IndexedDB `bullseyeclub-wuerfe` | Wurfarchiv: Kennung, Zeit, Feld, Position, Spieler, Sitzung, Ziel, Fassung, Rücknahme | ja |
| IndexedDB `bullseyeclub-partien` | ältere Partien und Einheiten, sobald der Spielstand über 2,5 Mio. Zeichen wächst. Im Spielstand steht dafür das Feld `lager` mit Verweisen | ja |
| IndexedDB `bullseyeclub-vorstand` | unveränderter Bestand vor dem ersten Start mit 2.0 | ja |
| localStorage `bullseyeclub.ansicht.<Profil>` | gewählte Spielansicht je Spiel | ja |

**Grenze:** Eine Vollsicherung enthält die neuesten 60.000 Würfe und meldet, wie viele ältere fehlen. Das ganze Archiv gibt es als eigene Datei.

**Lange Historie:** localStorage fasst 5.242.308 Zeichen, eine Partie 501 belegt 30.000 bis 44.000. Bis 1.18.11 war deshalb nach rund 140 Partien Schluss. Jetzt legt `app/web/partien-lager.mjs` die ältesten Einträge ab, liest sie zurück und streicht sie erst dann aus dem Spielstand. Fehlt ein Eintrag beim Laden, meldet die App das und behält den Verweis. Gemessen mit 1.000 Partien: Neustart 0,9 s, Statistik 1,1 s, Startseite 0,4 s, je Wurf rund 15 ms. Verweise auf überholte Fassungen räumt die App nicht auf, das kostet nur Plattenplatz.

**Umstellung:** Die alten Autodarts-Kennungen in `liveCameraConsumed` werden zu einer Höchstnummer je Quelle zusammengefasst. Zweimal ausgeführt ändert sich nichts (Test A16).

**Weg zurück zu 1.18.11:** Einstellungen → Vollständige Sicherung → „Stand vor Version 2.0“ speichern. `npm run release:probe` prüft beides mit der echten Version 1.18.11: darüber installieren und Bestand öffnen, dann die Datei in einem leeren Speicher einlesen. 1.18.11 liest höchstens 8 MB große Vollsicherungen. Ausgelagerte Partien sieht sie nicht, lässt sie aber stehen: Zurück in 2.0 sind sie wieder da. 1.18.11 öffnet auch einen neuen Datenbestand, eine laufende Partie gegen einen neuen Computer lehnt sie aber ab.

## Engine-Kennungen

Jede Partie speichert ihre Kennung. Wiedergabe und Sicherungsprüfung benutzen genau diese Fassung.

| Kennung | Verwendet für | Neue Partien |
|---|---|---|
| `0.2.2` | X01 ohne Computer, Computer 1 | nur ohne Computer |
| `0.10.0` | X01 mit Computer 2 | nein |
| Zielstärke 2 und 3 | frühere Ziel-CPU im Sparringscenter, nur 501 SI/DO | nein |
| `2.0.0-bots4-ziel-1` | feine Zielstärke im Sparringscenter auf Computer 4 (`bot4-ziel.js`), nur 501 SI/DO | ja |
| `2.0.0-bots4-raum-1` | X01 und alle 13 Spiele mit Computer 4 | ja |
| `0.3.0-interim`, `0.3.0-variant-bots`, `0.8.0-shootout` | ältere Partien der übrigen Spiele | nein |

Prüfsummen über zehn X01-Partien und 25 Partien der übrigen Spiele, erzeugt mit dem Stand vor dem Umbau, sichern die alten Fassungen ab (`app/tests/alte-computer.test.mjs`).

## Spiele, Eingabe und Computer

Alle Zeilen: Autodarts und Handeingabe, Korrektur, Undo, vier Ansichten, Wiedergabe, Vollsicherung. Computer mit zehn Stufen und fünf Stilen.

| Spiel | Wertung | Zielwahl des Computers 4 | Gespeichert als |
|---|---|---|---|
| X01 101 bis 901, In und Out Straight, Double, Master | Rest, Überwerfen, Sätze und Legs | Tabelle je Stufe, Stil und Out-Regel bis Rest 190, Lieblingsdoppel, mehr Risiko vor dem Finish des Gegners | `matches` |
| Around the Clock, Double, Triple | Feld 1 bis 20 | verlangtes Feld | `modeMatches` |
| Cricket, Tactics | Marken und Punkte | schließen, bei Rückstand punkten | `modeMatches` |
| Cricket No Score | nur Marken | wirft nie auf geschlossene Felder | `modeMatches` |
| Cricket Cut-Throat | Punkte beim Gegner | belastet den Führenden, schließt bedrohte Felder | `modeMatches` |
| Killer | Leben über Doppel | erst Killer werden, dann andere Killer | `modeMatches` |
| Count Up, High Score | Summe | höchster Erwartungswert | `modeMatches` |
| Halve It | Pflichtfeld oder Halbierung | bleibt beim Pflichtfeld, letzter Dart sicher | `modeMatches` |
| Shanghai | Zielfeld, Single, Double, Triple | ergänzt zum Shanghai, wenn möglich | `modeMatches` |
| 170 Shootout | Finish aus 170 | Finish im Dartbudget | `modeMatches` |
| Gotcha | auf genau 301, Rauswurf bei gleichem Stand | Erwartungswert aus Punkten, Rauswurf und Überwerfen | `modeMatches` |
| Golf 9 und 18 | wenigste Schläge, bester Dart zählt | geringste erwartete Schlagzahl | `modeMatches` |
| Baseball | Runs je Inning, Verlängerung | meiste erwartete Runs | `modeMatches` |
| Bermuda | 13 Ziele, Halbierung | Feldwert gegen Halbierung abgewogen | `modeMatches` |
| Team X01 | wie X01 | nur Menschen, wie bisher | `teamMatches` |
| Turniere, Karriere, WM | X01 | Computer 4 bei neuen Wettbewerben, begonnene behalten ihre Fassung | `doubleCups`, `competitions` |

## Computer 4

Vier getrennte Schritte: Ziel wählen, Wurfpunkt auf der Scheibe in Millimetern, Feld aus der Boardgeometrie, Wertung durch das Spiel.

- **Streuung:** seitlich und in der Höhe getrennt, mit persönlicher Tendenz, Tagesform, Serienform und seltenen Ausreißern. Je Wurf genau drei Zufallszahlen, dadurch gleicher Start gleich gleiche Partie.
- **Stile** ändern Genauigkeit auf Triple und Doppel, Lieblingsdoppel und Schwankung. Sie sind auf gleiche Stärke abgestimmt.
- **Keine Aufholhilfe:** Der Wurf hängt nicht vom Spielstand ab. Nur die Zielwahl kennt den Rest des Gegners, wie bei einem Menschen.
- **Abstimmung:** `bot4-kalibrierung.js`, erzeugt mit Seed 12345, geprüft mit Seed 987654. Eine neue Abstimmung braucht eine neue Kennung.
- **Simulation:** `docs/bots4/BERICHT.md` und `bots4.csv`. Beispiele: `node tools/bots4.mjs zeige 1` bis `zeige 6`.

Die Abstimmung trifft die vorhandenen Projektziele. Ob die Computer wie Menschen werfen, ist eine Annahme des Modells. Dafür fehlen Vergleichsdaten.

## Kennzahlen im Training

| Art der Übung | Gezählt | Geteilt durch |
|---|---|---|
| Festes Feld | Treffer auf das Feld | geworfene Darts |
| 100+ Challenge | Aufnahmen ab der Schwelle, 100 zählt | abgeschlossene Aufnahmen |
| Übungen mit Aufnahmeregel | erfolgreiche Aufnahmen | abgeschlossene Aufnahmen |
| Checkout | erfolgreiche Durchgänge | Durchgänge, nicht einzelne Doppelversuche |
| Punkteübungen | Punkte × 3 | geworfene Darts |
| Wechselnde Felder | Treffer auf das verlangte Feld | geworfene Darts |

Abgebrochene Übungen und Einwerfen zählen nie. Die Zuordnung je Übung steht in `MASS_BESCHREIBUNG` (`app/modules/src/training-evidence.mjs`), dieselben Texte zeigt die App unter „Rechnung und Ziel“.

- **Aussage ab** 30 Versuchen aus mindestens drei Einheiten. Unsicherheit der Quote: Wilson-Intervall 95 %.
- **Trend:** mindestens fünf Einheiten je Zeitraum, Schwelle 5 Prozentpunkte oder 10 % beim Radius, Unsicherheit über Bootstrap mit festem Startwert.
- **Streuung:** nur Würfe mit Position und gleicher Kalibrierung.
- **Schwerpunkt:** relative Lücke × Nutzung × Datenmenge, erst nach bestätigter Lücke.
- **Merkspeicher:** Der Streuungsvergleich wird je Ziel, Regeln und genauen Würfen gemerkt (300 Einträge, nur im Arbeitsspeicher). Eine geänderte Stelle ergibt einen neuen Schlüssel.

## Auswertung aus dem Wurfarchiv

```mermaid
flowchart LR
  A[Partien und Einheiten] --> C[analyse.mjs<br>wurfliste und loseWuerfe]
  B[Wurfarchiv mit Positionen] --> C
  C --> D[trefferkarte.mjs]
  C --> E[scoring, doppel-analyse,<br>spielphasen, entwicklung]
  E --> F[gewichtung.mjs<br>Trainingsanteile]
  C --> G[training-evidence.mjs] --> H[trefferbild-auftrag.mjs]
  F --> I[training-plan-dynamik.mjs]
  H --> I
```

Jeder Wurf steht genau einmal in der Liste. Die Partie oder Einheit liefert Feld, Ziel und Rest, das Archiv nur Position und Außensektor. Was keiner Partie oder Einheit gehört, erscheint als „Andere Spiele und freie Würfe“. `app/tests/gesamt-uebereinstimmung.test.mjs` prüft, dass alle Ansichten dieselben Zahlen zeigen.

**Außenwürfe:** Sektor aus der Meldung (`M20`), sonst aus dem Winkel der Position, 5 mm um die Sektorgrenze bleibt er offen. Widersprechen sich beide, gibt es keinen Sektor. Felder im Archiv: `sektor`, `abpraller`, `nr`.

**Kalibrierungshinweis:** drei von zehn Darts außerhalb der Scheibe. Geht der Dart auf ein Doppel, zählt nur ein gemeldetes Feld mit einer Stelle mehr als 10 mm neben der Scheibe.

## Dateien für den Einstieg

| Thema | Datei |
|---|---|
| Quelle, Eingang, Archiv, Vorstand | `app/tools/autodarts-source.mjs`, `app/web/wurf-eingang.mjs`, `app/web/wurf-archiv.mjs`, `app/web/vorstand.mjs` |
| Status und Laufzeit | `app/web/ad-status.mjs`, `app/web/ad-messung.mjs` |
| Kennzahlen, Plan, Analyse | `app/modules/src/training-evidence.mjs`, `training-plan-dynamik.mjs`, `analyse.mjs` |
| Persönlicher Auftrag | `app/modules/src/trefferbild-auftrag.mjs`, `app/web/coach-ansicht.mjs` |
| Trefferkarte und Außenwürfe | `app/modules/src/trefferkarte.mjs`, `aussenwurf.mjs`, `app/web/trefferkarte-ansicht.mjs` |
| Leistungscenter | `app/modules/src/scoring.mjs`, `doppel-analyse.mjs`, `spielphasen.mjs`, `gewichtung.mjs`, `entwicklung.mjs`, `app/web/leistung-daten.mjs`, `leistung-ansicht.mjs` |
| Spielvorbereitung und Korrektur | `app/web/vorbereitung.mjs`, `korrektur.mjs`, `zugfolge.mjs` |
| Bestenliste, Warteliste, früheres Leg, gemeinsame Filter | `app/web/spielabend.mjs` (rein), Warteliste in `localStorage` unter `bullseyeclub.warteliste.<Profil>`, früheres Leg nur in `active.geist`, nie im gespeicherten Match |
| Ansichten | `app/web/spiel-ansicht.mjs`, `bericht-ansicht.mjs`, `coach-ansicht.mjs`, `navigation.mjs` |
| Computer 4 | `app/engine/src/engine/bot4.js`, `bot4-kalibrierung.js`, `app/tools/bots4.mjs` |
| Echte Oberfläche prüfen | `desktop/test/ui/` |
| Testversion | `desktop/src/testversion.mjs`, `tools/release/lib/testfassung.mjs` |

## Getrennte Programme

| Programm | Daten | Ports (App, Kamera, Abgleich) | Updates |
|---|---|---|---|
| Installierte App | `%APPDATA%` | 8086, 8091, 8095 | ja |
| Testversion zum Doppelklicken | `Testdaten` neben dem Programm | 38086, 38091, 38095 | nein |
| Start aus dem Quellcode | `desktop/testprofil` | 18086, 18091, 18095 | nein |
| Probefassung im Release-Probelauf | `release/probe` | 28086, 28091, 28095 | nur vom Prüfserver |

Alle außer der Probefassung lesen Autodarts auf Port 3180, ohne dort etwas zu ändern. Ordner-Sicherungen der Testversion tragen einen eigenen Dateinamen. Ihr Aufräumen kann deshalb keine Sicherungen der installierten App löschen, auch nicht im selben Ordner.

## Versionsnummern

Programm 1.18.13 (veröffentlicht, 2.0 trägt bis zur Freigabe dieselbe Nummer), Projektstamm 0.8.0, App-Paket 1.0.0-rc.14, Datensatz `version: 1`, Wurfeingang 1, Engine-Kennungen siehe oben. Beim Release setzt `npm run release` alle Nummern und schreibt `SHA256SUMS.txt` neu, siehe `RELEASE.md`. Bis dahin passen die Prüfsummen dort absichtlich zu 1.18.11.

# BullseyeClub 2.0: Abnahme

Stand 27.12.2026, Zweig `v2-entwicklung`. **Nicht für den realen Spielabend freigegeben.** Dafür fehlt der Praxistest am Board, siehe unten.

Bedeutung der Ergebnisse: **bestanden** = automatisch geprüft, mit simuliertem Autodarts. **nicht ausgeführt** = Prüfung fehlt. **blockiert** = Prüfung hier nicht möglich. Kein Eintrag „bestanden“ stammt vom echten Board.

## Autodarts, Prüfmatrix A01 bis A18

Dateien: `app/tools/autodarts-source.mjs`, `app/web/wurf-eingang.mjs`. Tests: J = `app/tests/autodarts-journal.test.mjs`, E = `app/tests/wurf-eingang.test.mjs`, U = `desktop/test/ui/ui.test.mjs` (gerendert in Chrome).

| Nr. | Anforderung | Test | Ergebnis | Am Board offen |
|---|---|---|---|---|
| A01 | Steckende Darts beim Start zählen nicht | J, E | bestanden | ja, Punkt 1 |
| A02 | Kurzer Ausfall: drei Darts, 97 Punkte, 404 Rest | J, E | bestanden | ja, Punkt 3 |
| A03 | Push und Abruf gleichzeitig: ein Dart | J, E | bestanden | – |
| A04 | Drei gleiche T20: 180, Rest 321 | J, E | bestanden | ja, Punkt 1 |
| A05 | Korrektur S20 zu T20: Rest 441 | J, E, U | bestanden | ja, Punkt 2 |
| A06 | Entnahme, dann gleiches Feld | J, E | bestanden | ja, Punkt 1 |
| A07 | Unklarer Wechsel: Klärung, übersteht Neuladen | J, E, U | bestanden | ja, Punkt 3 |
| A08 | Autodarts neu gestartet, Nummern beginnen klein | E | bestanden | ja, Punkt 3 |
| A09 | Pufferüberlauf wird als Lücke erkannt | J, E | bestanden | – |
| A10 | Doppelklick und Neuladen: eine Entscheidung | E, U | bestanden | – |
| A11 | Schreiben scheitert oder Absturz: genau eine Wertung | E | bestanden | – |
| A12 | Handeingabe im Ausfall, dann derselbe Dart | E, U | bestanden | ja, Punkt 3 |
| A13 | Zwei Menschen und ein Computer: Eigentümer eindeutig | E | bestanden | ja, Punkt 2 |
| A14 | Überwerfen bei 40 Rest | E | bestanden | ja, Punkt 2 |
| A15 | Finish mit dem ersten Dart, später Wurf | E | bestanden | ja, Punkt 2 |
| A16 | 19.999, 20.000, 20.001 alte Kennungen | E, U | bestanden | – |
| A17 | Zuschauerfenster zeigt gleich, bucht nichts | U | bestanden | – |
| A18 | Undo nach Spielerwechsel | E | bestanden | ja, Punkt 2 |

## Weitere Anforderungen

| Anforderung | Dateien | Test | Ergebnis | Noch offen |
|---|---|---|---|---|
| Status nur bei belegtem Zustand, Hinweis nach 45 s | `ad-status.mjs` | `ad-status.test.mjs` | bestanden | Punkt 3 |
| Laufzeit vom Abruf bis zur Anzeige | `ad-messung.mjs` | U, 60 simulierte Würfe: Median 135 ms, 95 % unter 219 ms | bestanden | echte Laufzeit, Punkt 4 |
| Vollsicherung: leeres Profil, beschädigte Datei, falsches Passwort, belegtes Ziel, voller Speicher | `full-backup.mjs`, `crypto-backup.mjs` | `wurf-sicherung`, `wurfe-backup`, `crypto-backup` | bestanden | Punkt 5 |
| Rückweg zu 1.18.11 | `vorstand.mjs` | `vorstand.test.mjs`, U, einmaliger Lauf mit dem Code von `7ced560` | bestanden | – |
| Fünf Menügruppen, alle alten Ziele, Tastatur, Zustand je Profil | `navigation.mjs` | `navigation.test.mjs`, U | bestanden | – |
| Kennzahlen je Übung, Grenzen 29/30 und 99/100, Streuung und Versatz | `training-evidence.mjs` | `training-evidence.test.mjs`, U | bestanden | mit echten Positionen |
| Plan passt offene Termine an, Erledigtes und Angeheftetes bleibt | `training-plan-dynamik.mjs` | `training-evidence.test.mjs`, U | bestanden | – |
| Ansichten Standard, Fokus, TV, Analyse für alle Spielarten | `spiel-ansicht.mjs` | `spiel-ansicht.test.mjs`, U bei 1366×768 | bestanden | Lesbarkeit vom Wurfplatz |
| Größen 1920×1080, 4K, 4K und 1366×768 mit 150 % | `style.css` | sechs Seiten in vier Größen: kein Querscrollen, kein abgeschnittener Knopf | bestanden, einmaliger Lauf | – |
| 42 Rest: S10 → D16, nach S6 D18 | `spiel-ansicht.mjs` | U | bestanden | – |
| Analyse zeigt Fehlversuche auf D16, Average 75 aus vier Darts | `analyse.mjs` | `analyse.test.mjs`, U | bestanden | – |
| Computer in allen Spielen, zehn Stufen, fünf Stile | `bot4.js`, `modes.mjs`, `store.mjs` | `bot4.test.js`, `bots4-app.test.mjs`, 1.085.000 Partien | bestanden | wirken sie menschlich? |
| Alte Partien unverändert | `engine/` | `alte-computer.test.mjs` | bestanden | – |
| Programm startet getrennt von der installierten App | `desktop/src/main.mjs` | `entwicklungsstart.test.mjs`, einmal echt gestartet | bestanden | – |
| Fertiges Installationspaket von 2.0 | `desktop/build/` | – | nicht ausgeführt | vor einem Release |
| `npm --prefix app run test:browser` | `app/tools/browser-check.mjs` | bricht ab: Playwright fehlt, Skript für Linux | blockiert | ersetzt durch U |

## Praxistest an einem Abend

Voraussetzung: BullseyeClub normal schließen, Testversion mit `npm --prefix desktop start` öffnen. Sie hat einen eigenen, leeren Datenordner. Jemand schreibt die Würfe unabhängig mit.

- [ ] **1 Verbindung:** leeres Board verbinden. Zwei Darts stecken lassen und neu starten, sie dürfen nicht zählen. Dreimal dasselbe Feld werfen, dann ziehen.
- [ ] **2 Spiel:** zwei Menschen und ein Computer. Mit Fehlwurf, Überwerfen, einer Korrektur in Autodarts und Finish. Danach das Trefferbild jedes Spielers getrennt ansehen.
- [ ] **3 Ausfall:** Autodarts mitten in einer Aufnahme beenden und neu starten. Nachgetragene Würfe und Rückfragen prüfen. 45 Sekunden warten. Einmal von Hand eingeben. Diagnose speichern.
- [ ] **4 Mindestens 100 Würfe** mit der Liste vergleichen und in die Tabelle eintragen.
- [ ] **5 Sicherung:** vollständiges Backup speichern. Testversion schließen, `desktop/testprofil` umbenennen, neu starten, Backup einlesen. Spiele, laufendes Spiel, Positionen und Plan vergleichen. Die echte App bleibt unberührt.

| Würfe gesamt | fehlend | doppelt | falscher Spieler | falsches Feld (Autodarts selbst) | falsches Feld (nur BullseyeClub) | von Hand geklärt |
|---|---|---|---|---|---|---|
| | | | | | | |

Bei jeder Abweichung Uhrzeit notieren und unter Einstellungen → Autodarts „Protokoll speichern“ drücken.

## Geänderte vorhandene Tests

| Test | Früher | Jetzt | Zweck |
|---|---|---|---|
| `autodarts-formats` | erster Stand nach Ausfall ist nur Ausgangslage | der im Ausfall gefallene Dart S3 kommt nach | alte Erwartung war der Fehler |
| `autodarts-journal` A03 | wartet 20 ms | wartet auf den Nachabruf, prüft dann, dass kein weiterer folgt | Zufallsfehler unter Last |
| `autodarts-push` | wartet 20 ms | wartet auf die geöffnete Verbindung und den Abruf, gleiche Prüfungen | derselbe Zufallsfehler, mit künstlichem Stau 5 von 5 Mal nachgestellt |
| `profile-ui-r2` | Menügruppe „Kamera“ | dieselben Ziele unter „System“ | neue Menügruppen |
| `wurfe-backup` | Grenze 20.000 Würfe | Grenze 60.000 | Archiv endet nicht mehr bei 5.000 |
| `checkout-pro-vollstaendig` | ein langer Test für Rest 181 bis 350 | neun Dateien mit gleichem Umfang | läuft gleichzeitig |
| `web-ui-smoke`, `bot-v2-integration`, `engine-013`, `engine-080`, `sparring-center` | neue Partien mit Computer 2, Referenz aus 2.000 Legs | Computer 4, Referenz aus 500.000 Legs, Computer 2 weiter geprüft | neue Computergegner |

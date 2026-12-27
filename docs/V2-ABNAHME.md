# BullseyeClub 2.0: Abnahme

Stand 27.12.2026, Zweig `v2-entwicklung`. **Am echten Board nicht abgenommen.** Der Praxistest fehlt noch, siehe unten. Thomas hat 2.0.0 am 27.12.2026 trotzdem zur Veröffentlichung freigegeben.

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

## Masterauftrag vom 27.12.2026

Pakete 1 bis 12 mit allen 143 Kriterien: `V2-ANFORDERUNGEN.md`.

## Weitere Anforderungen

| Anforderung | Dateien | Test | Ergebnis | Noch offen |
|---|---|---|---|---|
| Status nur bei belegtem Zustand, Hinweis nach 45 s | `ad-status.mjs` | `ad-status.test.mjs` | bestanden | Punkt 3 |
| Verdecktes Fenster zählt ohne Verzögerung | `desktop/src/main.mjs` | Messung in Electron: 9.258 ms mit Bremse, 623 ms ohne. `entwicklungsstart.test.mjs` hält die Einstellung fest | bestanden | ja, Punkt 4 |
| Laufzeit vom Abruf bis zur Anzeige | `ad-messung.mjs` | U, 60 simulierte Würfe: Median 135 ms, 95 % unter 219 ms | bestanden | echte Laufzeit, Punkt 4 |
| Vollsicherung: leeres Profil, beschädigte Datei, falsches Passwort, belegtes Ziel, voller Speicher | `full-backup.mjs`, `crypto-backup.mjs` | `wurf-sicherung`, `wurfe-backup`, `crypto-backup` | bestanden | Punkt 5 |
| Rückweg zu 1.18.11 | `vorstand.mjs` | `vorstand.test.mjs`, dazu `npm run release:probe` mit der echten Version 1.18.11 | bestanden | – |
| Fünf Menügruppen, alle alten Ziele, Tastatur, Zustand je Profil | `navigation.mjs` | `navigation.test.mjs`, U | bestanden | – |
| Kennzahlen je Übung, Grenzen 29/30 und 99/100, Streuung und Versatz | `training-evidence.mjs` | `training-evidence.test.mjs`, U | bestanden | mit echten Positionen |
| Plan passt offene Termine an, Erledigtes und Angeheftetes bleibt | `training-plan-dynamik.mjs` | `training-evidence.test.mjs`, U | bestanden | – |
| Ansichten Standard, Fokus, TV, Analyse für alle Spielarten | `spiel-ansicht.mjs` | `spiel-ansicht.test.mjs`, U bei 1366×768 | bestanden | Lesbarkeit vom Wurfplatz |
| Größen 1366×768, 1920×1080, 4K, dazu 1366×768 und 4K mit 150 % | `style.css` | U: jede Seite in fünf Größen, kein Querscrollen, kein abgeschnittener Knopf, mit Gegenprobe | bestanden | – |
| Matchbericht für ältere Partien, Übung und Match im Vergleich | `app.mjs`, `analyse.mjs` | `alter-bericht-ui.test.mjs` | bestanden | – |
| Lange Historie: 1.000 Partien, volle Platte, Absturz, beschädigter Eintrag, alte Version dazwischen | `partien-lager.mjs` | `partien-lager.test.mjs`, U mit 220 Partien | bestanden | – |
| Empfehlung mit Datum des Nachtests | `coach-ansicht.mjs` | `coach-nachtest.test.mjs` | bestanden | – |
| Feine Zielstärke 20 bis 110 auf Computer 4 | `bot4-ziel.js`, `store.mjs` | `bots4-zielstaerke.test.mjs`, 550.000 Partien, höchstens 0,6 neben dem Ziel | bestanden | wirkt sie passend? |
| Weniger Darts nach einem Ausfall: fragen statt raten | `autodarts-source.mjs` | J, E (A07c) | bestanden | ja, Punkt 3 |
| 42 Rest: S10 → D16, nach S6 D18 | `spiel-ansicht.mjs` | U | bestanden | – |
| Analyse zeigt Fehlversuche auf D16, Average 75 aus vier Darts | `analyse.mjs` | `analyse.test.mjs`, U | bestanden | – |
| Computer in allen Spielen, zehn Stufen, fünf Stile | `bot4.js`, `modes.mjs`, `store.mjs` | `bot4.test.js`, `bots4-app.test.mjs`, 1.635.000 Partien | bestanden | wirken sie menschlich? |
| Alte Partien unverändert | `engine/` | `alte-computer.test.mjs` | bestanden | – |
| Programm startet getrennt von der installierten App | `desktop/src/main.mjs` | `entwicklungsstart.test.mjs`, einmal echt gestartet | bestanden | – |
| Fertiges Installationspaket von 2.0 | `tools/release/` | `npm run release` und `npm run release:probe` | bestanden | Installation unter „Programme“ mit Windows-Rückfrage |
| Testversion zum Doppelklicken: eigene Daten, eigene Ports, keine Updates | `testversion.mjs`, `testfassung.mjs` | `testversion.test.mjs`, `release-testversion.test.mjs`, dazu ein echter Start bei jedem Bau | bestanden | dein erster Doppelklick |
| `npm --prefix app run test:browser` | `desktop/test/ui/` | startet jetzt U, die alten Schritte stehen dort als „Rundgang“ | bestanden | – |

## Praxistest an einem Abend

**Empfohlener Weg:** In der Testversion auf der Startseite „Praxistest öffnen“. Das geführte Spiel deckt die Punkte 1 bis 4 ab, prüft die Sicherung und schreibt `Testdaten\daten\praxistest\praxistest-<Zeit>.json`. Verglichen werden drei Quellen: Rohstände von Autodarts (`/api/autodarts-feed/roh`), gewerteter Spielstand und die Antwort des Menschen nach jeder Aufnahme. So steht fest, ob ein falsches Feld von Autodarts oder von BullseyeClub kommt. „bestanden“ gibt es nur mit 50 bestätigten Darts, ohne übersprungenen Schritt und ohne Abweichung von BullseyeClub. Code: `app/web/praxistest.mjs`, Tests: `praxistest.test.mjs` und U.

Nicht im geführten Spiel: der Hinweis nach 45 Sekunden, die Handeingabe und das Einlesen der Sicherung in eine leere App. Diese drei sind automatisch geprüft.

Die Liste darunter ist der Weg von Hand.

Voraussetzung: BullseyeClub normal schließen, dann im Ordner `BullseyeClub Testversion` doppelt auf `BullseyeClub Testversion.exe` klicken. Sie hat eigene, leere Testdaten. In der Kopfzeile steht „Testversion“. Jemand schreibt die Würfe unabhängig mit.

- [ ] **1 Verbindung:** leeres Board verbinden. Zwei Darts stecken lassen und neu starten, sie dürfen nicht zählen. Dreimal dasselbe Feld werfen, dann ziehen.
- [ ] **2 Spiel:** zwei Menschen und ein Computer. Mit Fehlwurf, Überwerfen, einer Korrektur in Autodarts und Finish. Danach das Trefferbild jedes Spielers getrennt ansehen.
- [ ] **3 Ausfall:** Autodarts mitten in einer Aufnahme beenden und neu starten. Nachgetragene Würfe und Rückfragen prüfen. 45 Sekunden warten. Einmal von Hand eingeben. Diagnose speichern.
- [ ] **4 Mindestens 100 Würfe** mit der Liste vergleichen und in die Tabelle eintragen.
- [ ] **Außenwürfe:** ein Dart über die 20, einer rechts neben die 6, einer unten neben die 3. In der App muss je ein Fehlwurf mit Sektor stehen (M20, M6, M3), im Trefferbild an der richtigen Stelle. Im geführten Spiel ist das der Schritt „Drei Außenwürfe mit Sektor“.
- [ ] **5 Sicherung:** vollständiges Backup speichern. Testversion schließen, den Unterordner `Testdaten` umbenennen, neu starten, Backup einlesen. Spiele, laufendes Spiel, Positionen und Plan vergleichen. Die echte App bleibt unberührt.

| Würfe gesamt | fehlend | doppelt | falscher Spieler | falsches Feld (Autodarts selbst) | falsches Feld (nur BullseyeClub) | von Hand geklärt |
|---|---|---|---|---|---|---|
| | | | | | | |

Bei jeder Abweichung Uhrzeit notieren und unter Einstellungen → Autodarts „Protokoll speichern“ drücken.

## Erster Lauf am echten Board

27.12.2026, 75 Darts, 27 Aufnahmen, Stand `53b4aa2` (vor dem Masterauftrag). Urteil „auffällig“. Zwei gemeldete fehlende Darts waren ein Fehlalarm. Ein echter Fehler wurde gefunden und behoben: Nach dem Neustart von Autodarts bot die App steckende Darts ein zweites Mal an. Kein Feld wich von Autodarts ab. Übersprungen wurde „In Autodarts korrigiert“. Der Lauf zählt nicht als bestanden und muss auf dem neuen Stand wiederholt werden.

## Geänderte vorhandene Tests

| Test | Früher | Jetzt | Zweck |
|---|---|---|---|
| `autodarts-formats` | erster Stand nach Ausfall ist nur Ausgangslage | der im Ausfall gefallene Dart S3 kommt nach | alte Erwartung war der Fehler |
| `autodarts-journal` A03 | wartet 20 ms | wartet auf den Nachabruf, prüft dann, dass kein weiterer folgt | Zufallsfehler unter Last |
| `autodarts-push` | wartet 20 ms | wartet auf die geöffnete Verbindung und den Abruf, gleiche Prüfungen | derselbe Zufallsfehler, mit künstlichem Stau 5 von 5 Mal nachgestellt |
| `profile-ui-r2` | Menügruppe „Kamera“ | dieselben Ziele unter „System“ | neue Menügruppen |
| `wurfe-backup` | Grenze 20.000 Würfe | Grenze 60.000 | Archiv endet nicht mehr bei 5.000 |
| `checkout-pro-vollstaendig` | ein langer Test für Rest 181 bis 350 | neun Dateien mit gleichem Umfang | läuft gleichzeitig |
| `ap02-015-host` | Zielstärke 4 ist unbekannt | Zielstärke 5 ist unbekannt, 4 mit altem Computer wird abgelehnt | Fassung 4 gibt es jetzt |
| `r4-preset-ui`, `web-ui-smoke` | Sparring startet Zielstärke 2 oder 3 | startet Zielstärke 4 mit gewähltem Stil, 2 und 3 weiter in `ap02-015-host` und `r4-profile-adaptive` | neue Ziel-CPU |
| `entwicklungsstart` | prüft zwei Ports | prüft drei Ports, Datenordner und die Update-Sperre | Testversion |
| `web-ui-smoke`, `bot-v2-integration`, `engine-013`, `engine-080`, `sparring-center` | neue Partien mit Computer 2, Referenz aus 2.000 Legs | Computer 4, Referenz aus 500.000 Legs, Computer 2 weiter geprüft | neue Computergegner |
| `miss-analysis`, `alter-bericht-ui` | passender Rest gilt als Versuch auf das Doppel | nur Darts mit vorher bekanntem Ziel | Paket 3 verlangt es |
| `web-ui-smoke` | Computerfelder auch beim Spiel mit Freunden | dort nicht, gegen den Computer schon | Paket 4 verlangt es |
| `leistung-daten` „Großer Bestand“ | Grenze 4 s | Grenze 12 s | Grenze galt nur bei freiem Rechner, neu in diesem Auftrag |
| Oberfläche „Altbestand“ | erwartet alle Würfe in der Vorauswahl | wählt vorher den Zeitraum „Alles“ | neue Trefferkarte beginnt mit 30 Tagen |

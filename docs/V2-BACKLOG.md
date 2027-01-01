# BullseyeClub 2.0: Backlog

Arbeitspakete auf dem Zweig `v2-entwicklung`. Stand und Testzahlen: `V2-STATUS.md`. Nachweise je Anforderung: `V2-ABNAHME.md`.

- [x] umgesetzt und geprüft
- [~] umgesetzt, Prüfung offen
- [ ] noch offen
- [H] wartet auf das echte Board
- [B] blockiert (derzeit nichts)

Fehlgeschlagene Punkte gibt es derzeit keine.

## Etappe 0 · Bestand und Sicherung
- [x] Stand geprüft, Zweig angelegt, Sicherung `D:\Darts\BullseyeClub-backup-7ced560.bundle`
- [x] Matrix der Spiele, Eingaben, Computer und Formate (`V2-TECHNIK.md`)
- [x] Testprofile mit zwei Menschen, Computer, laufendem Spiel, Plan und alten Würfen
- [x] Vollsicherung und verschlüsselte Sicherung in leeren Profilen, Fehlerfälle ohne Teilimport
- [x] Umstellung zweimal mit gleichem Ergebnis, Stand vor 2.0 abgelegt, Rückweg zu 1.18.11 geprüft
- [x] Neue Logik in eigenen Modulen statt in `app.mjs`
- [x] Speichergrenze nach rund 140 Partien 501 behoben, Vollsicherung bis 64 MB, Seiten mit vielen Partien beschleunigt
- [x] Start aus dem Quellcode mit eigenem Datenordner und eigenen Ports, ohne Updates
- [x] Testversion zum Doppelklicken (`npm run release:testversion`)
- [x] Geführter Praxistest mit Ergebnisdatei in der Testversion

## Etappe 1 · Autodarts
- [x] Würfe gehen bei Ausfällen nicht verloren, unklare Fälle werden gefragt
- [x] Journal mit Nummern, ein gemeinsamer Eingang für alle Spielarten, Wertung und Lesestand in einem Schritt
- [x] Korrektur, Undo, Handeingabe und verspätete Würfe treffen denselben Dart
- [x] Wurfarchiv ohne Sperre bei 20.000
- [x] Verdecktes Programmfenster wird nicht mehr gebremst
- [x] Spielstand übersteht Absturz und Stromausfall bis auf höchstens 5 s
- [x] Ehrliche Statuszeile, Hinweis bei Stille, Diagnose, Laufzeitmessung
- [H] Praxistest am Board mit mindestens 100 Würfen
- [H] Ursache echter Abbrüche aus der Diagnose ableiten

## Etappe 2 · Menü
- [x] Fünf Bereiche, Zustand je Profil, alle alten Ziele, Tastatur, F11 und Esc
- [x] Startseite mit Fortsetzen und eigenem Schnellzugriff

## Etappe 3 · Training
- [x] Trefferquote, Streuung, Versatz und Trend je Übung, mit Mindestmengen
- [x] Schwerpunkt nur nach bestätigter Lücke, mit sichtbarer Rechnung
- [x] Plan mit 4, 8, 12 Wochen und 15 bis 60 Minuten, passt offene Termine an
- [x] Anheften, Tauschen, Verschieben, Pausieren
- [x] Empfehlung nennt Übung, Umfang und Tag des Nachtests
- [x] Übungsleistung und Match für ein gewähltes Ziel nebeneinander

## Etappe 4 · Ansichten und Auswertung
- [x] Standard, Fokus, TV und Analyse für alle Spielarten, Zuschauerfenster
- [x] Matchbericht mit Restverlauf, Wiedergabe, Vergleich und vorgemerkter Übung
- [x] Analyse mit Zielwürfen, Doppelmatrix, Situationen, Spielabend und Elo
- [x] Matchbericht auch für ältere gespeicherte Partien, freie Spiele, Liga und Pokal
- [H] Lesbarkeit der TV-Ansicht vom Wurfplatz

## Etappe 5 · Computergegner
- [x] Räumliches Wurfmodell, zehn Stufen, fünf Stile, Taktik für alle Spiele
- [x] 1.635.000 Partien, zwei Seeds, Bericht und CSV
- [x] Alte Partien unverändert
- [x] Ziel-CPU im Sparringscenter auf dem neuen Modell, Ziele 20 bis 110 höchstens 0,6 daneben
- [~] Wirken die Computer menschlich? Dafür fehlen Vergleichsdaten

## Masterauftrag und Ergänzung vom 27.12.2026
- [x] Paket 1 Wurfzuordnung nach Ausfällen
- [x] Paket 2 Direkte Wurfkorrektur mit Vorschau
- [x] Paket 3 Zielversuche, Finishchancen und Feldtreffer getrennt
- [x] Paket 4 Spielvorbereitung mit einem Startknopf
- [x] Paket 5 Persönlicher Trainingsauftrag aus dem Trefferbild
- [x] Paket 6 Außenwürfe mit Sektor, ohne Verlust
- [x] Paket 7 Trefferkarte mit sieben Ansichten
- [x] Paket 8 Scoring und Vergleich der Ziele
- [x] Paket 9 Doppel im Einzelnen
- [x] Paket 10 Verlorene Darts im 501
- [x] Paket 11 Trainingsanteile, die sich mit Belegen verschieben
- [x] Paket 12 Leistungscenter
- [H] Pakete 1, 2, 5 und 6 am echten Board

## Offen, nächste Vorhaben

| Nr. | Vorhaben | Nutzen | Priorität | Aufwand | Hängt ab von | Betroffene Dateien | Fertig, wenn |
|---|---|---|---|---|---|---|---|
| B1 | **Praxistest auf dem neuen Stand** mit „In BullseyeClub korrigiert“ (seit 01.01.2027 statt „In Autodarts korrigiert“, das ging dort nicht) und drei Außenwürfen | einzige Prüfung mit echten Würfen, wird nach 2.0 nachgeholt | hoch | ein Abend am Board | Board, Testversion | `app/web/praxistest.mjs` | Ergebnisdatei ohne Abweichung oder jede Abweichung erklärt |
| B2 | **Einheitliche Statistikfilter:** Statistik, Trefferbild und Leistungscenter haben je eigene Filter für Zeitraum und Quelle | gleiche Auswahl beim Wechsel der Seite | hoch | mittel | – | `app.mjs`, `leistung-daten.mjs`, `trefferkarte-ansicht.mjs`, `analyse.mjs` | Zeitraum, Spieler und Quelle bleiben beim Seitenwechsel erhalten, Zahlen aller drei Seiten stimmen überein |
| B3 | **Verbleibende Trainingszeit heute** auf der Startseite. Vorhanden ist nur die Dauer der nächsten Übung | bessere Planung am Abend | mittel | klein | Trainingsprogramm | `app.mjs` (Startseite), `coach-ansicht.mjs` | Startseite nennt die restlichen Minuten aller offenen Übungen des Tages |
| B4 | **Matchende klarer:** Ergebnis, bester Moment und nächste Aktion ohne Scrollen, auch vom Oche lesbar | schneller zum nächsten Spiel | mittel | klein bis mittel | – | `spiel-ansicht.mjs`, `bericht-ansicht.mjs`, `style.css` | Sieger, Legs, Average und Revanche stehen bei 1366×768 vollständig im Bild |
| B5 | **Trendaussagen überall gleich absichern:** Die neuen Bereiche verlangen fünf Einheiten und eine Zufallsprüfung. „Formcheck PRO“ nutzt noch die ältere Regel mit drei Spieltagen | keine widersprüchlichen Aussagen auf einer Seite | mittel | mittel | – | `app.mjs`, `player-history.mjs`, `training-evidence.mjs` | alle Trends nutzen dieselbe Regel und denselben Wortlaut |
| B6 | **Gegen das eigene frühere Leg spielen** | Motivation, direkter Vergleich | mittel | mittel | gespeicherte Partien | `store.mjs`, `spiel-ansicht.mjs`, `vorbereitung.mjs` | ein altes Leg läuft als Gegner mit, zählt nie als neue Partie |
| B7 | **Automatischer Spielerwechsel am offenen Abend** (Warteliste) | mehr als vier Leute ohne Zettel | niedrig | mittel | Spielvorbereitung | `vorbereitung.mjs`, `club`-Seite | nach dem Match schlägt die App die nächste Paarung vor |
| B8 | **Bezeichnung von Außenwürfen bei Autodarts** nach B1 festhalten und die Erkennung daran anpassen | sichere Sektoren | mittel | klein | B1 | `aussenwurf.mjs`, `autodarts-source.mjs` | die echte Bezeichnung steht als Prüfung im Projekt |
| B9 | **Schwellen mit echten Trainingsdaten prüfen:** 30 Positionen, 90 Darts je Ziel, 5 Punkte je 14 Tage | passende Empfehlungen | mittel | klein, nach einigen Wochen Training | echte Daten auf dem Rechner von Thomas | `training-evidence.mjs`, `scoring.mjs`, `gewichtung.mjs` | Schwellen bestätigt oder begründet geändert |
| B10 | **Große Bestände weiter beschleunigen:** erster Aufruf des Leistungscenters 0,7 s bei 7.500 Würfen | flüssigere Bedienung | niedrig | mittel | – | `leistung-daten.mjs`, `entwicklung.mjs` | unter 0,3 s bei 7.500 Würfen |
| B11 | **Bestenliste für Spiele außer X01:** Cricket, Killer und Partyspiele stehen nur in der Liste der letzten Spiele, ohne Siege und Bestwerte je Person | Anreiz für Runden mit Freunden | mittel | mittel | – | `app.mjs`, `modes.mjs` | Siege, Spiele und Bestwert je Spiel und Person, nur aus gespeicherten Spielen |
| B12 | **Partyspiele am echten Board** einmal durchspielen, vor allem Golf (Doppel beendet das Loch) und Gotcha (Überwerfen) | bisher nur simuliertes Autodarts | mittel | ein Abend am Board | Board | – | je eine Partie ohne falschen oder fehlenden Dart |

## Ideen aus anderen Autodarts-Projekten (gesichtet am 01.01.2027)
Nur Ideen und öffentliche Spielregeln, kein fremder Code. HomeDarts steht unter AGPL-3.0, Tools for Autodarts unter CC BY-NC 4.0, mehrere andere nennen keine Lizenz.
- [x] Zielkarte „Wohin zielen“ aus der eigenen Streuung (Idee: HomeDarts, Grundlage: Tibshirani, Price, Taylor 2011), eigene Umsetzung in `wohin-zielen.mjs`
- [x] Format von Autodarts 2.1 gegengeprüft: wird gelesen. Ergänzt: nicht zugeordnete Darts ohne Position, Zustand „Stopped“ in beiden Schreibweisen
- [x] Übungen JDC Challenge (57 Darts, höchstens 3.380 Punkte) und Catch 40 (61 bis 100 auschecken, höchstens 120 Punkte), Ergebnis mit Bestwert in `punkte-uebung.mjs`
- [x] Count Up und High Score zusammengelegt, Auswertung auch für Doppel und gespeicherte Spiele außer X01
- [x] Partyspiele Gotcha, Golf (9 und 18 Löcher), Baseball und Bermuda, Regeln in `app/engine/docs/GAME-RULES.md`
- [ ] Ansage mit eigenen Tonaufnahmen, Einlaufmusik je Spieler
- Bewusst nicht: WLED und Hausautomation, Online-Spiele, alles mit Autodarts-Anmeldung, Kamera-Firmware
- Offen: Das ioBroker-Projekt meldet, dass die lokale Schnittstelle ab Autodarts 2 keine Würfe mehr liefert. HomeDarts meldet das Gegenteil bis 3.0.2. Auf diesem Rechner nicht geprüft.

## Vor einem Release
- [H] Praxistest dokumentiert bestanden
- [x] Installationspaket baut und prüft `npm run release`, Update von 1.18.11 mit `npm run release:probe` geprobt (Anleitung: `RELEASE.md`)
- [x] Versionsnummer und `SHA256SUMS.txt` setzt `npm run release`
- [x] Freigabe am 27.12.2026 durch Thomas, ohne bestandenen Praxistest, siehe `tools/release/sperren.json`
- [x] `npm --prefix app run test:browser` startet jetzt `test:ui`. Die Schritte des alten Skripts stehen dort als „Rundgang“
- [x] Rückweg zu 1.18.11 ist Teil von `npm run release:probe`

## Eigene Vorhaben, nicht Teil von 2.0
- [x] Entscheidungsvorlage „Eigenes Autodarts-System“ (Empfehlung: Weg A)
- Eigene Kameraerkennung, Online-Mehrspieler, Abgleich zwischen Geräten, Android

## Bekannte Grenze der Wurfzählung

- Fällt Autodarts länger als 2,5 s aus und stecken danach weniger Darts am selben Platz, fragt die App. Vorher hat sie den neuen Wurf für den alten gehalten.
- Es bleibt ein Restfall: Alle Darts werden im Ausfall gezogen und danach gleich viele wieder höchstens 3 mm neben die alten geworfen. Das ist vom alten Stand nicht zu unterscheiden und sehr unwahrscheinlich.

## Bekannte Grenze beim Zurückgehen
- Versionen vor 2.3.0 kennen die Partyspiele nicht. Geprüft am 01.01.2027: 2.2.0 lehnt ein gespeichertes Partyspiel beim Einlesen einer Sicherung ab.

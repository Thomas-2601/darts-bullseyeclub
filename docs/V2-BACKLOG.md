# BullseyeClub 2.0: Backlog

Arbeitspakete auf dem Zweig `v2-entwicklung`. Stand und Testzahlen: `V2-STATUS.md`. Nachweise je Anforderung: `V2-ABNAHME.md`.

- [x] umgesetzt und geprüft
- [~] umgesetzt, Prüfung offen
- [ ] noch offen
- [H] wartet auf das echte Board
- [B] blockiert

Fehlgeschlagene Punkte gibt es derzeit keine.

## Etappe 0 · Bestand und Sicherung
- [x] Stand geprüft, Zweig angelegt, Sicherung `D:\Darts\BullseyeClub-backup-7ced560.bundle`
- [x] Matrix der Spiele, Eingaben, Computer und Formate (`V2-TECHNIK.md`)
- [x] Testprofile mit zwei Menschen, Computer, laufendem Spiel, Plan und alten Würfen
- [x] Vollsicherung und verschlüsselte Sicherung in leeren Profilen, Fehlerfälle ohne Teilimport
- [x] Umstellung zweimal mit gleichem Ergebnis, Stand vor 2.0 abgelegt, Rückweg zu 1.18.11 geprüft
- [x] Neue Logik in eigenen Modulen statt in `app.mjs`
- [x] Start aus dem Quellcode mit eigenem Datenordner und eigenen Ports

## Etappe 1 · Autodarts
- [x] Würfe gehen bei Ausfällen nicht verloren, unklare Fälle werden gefragt
- [x] Journal mit Nummern, ein gemeinsamer Eingang für alle Spielarten, Wertung und Lesestand in einem Schritt
- [x] Korrektur, Undo, Handeingabe und verspätete Würfe treffen denselben Dart
- [x] Wurfarchiv ohne Sperre bei 20.000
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
- [ ] Übungsleistung und Match direkt nebeneinander zeigen (heute über den Filter „Quelle“)

## Etappe 4 · Ansichten und Auswertung
- [x] Standard, Fokus, TV und Analyse für alle Spielarten, Zuschauerfenster
- [x] Matchbericht mit Restverlauf, Wiedergabe, Vergleich und vorgemerkter Übung
- [x] Analyse mit Zielwürfen, Doppelmatrix, Situationen, Spielabend und Elo
- [ ] Matchbericht auch für ältere gespeicherte Spiele öffnen
- [H] Lesbarkeit der TV-Ansicht vom Wurfplatz

## Etappe 5 · Computergegner
- [x] Räumliches Wurfmodell, zehn Stufen, fünf Stile, Taktik für alle Spiele
- [x] 1.085.000 Partien, zwei Seeds, Bericht und CSV
- [x] Alte Partien unverändert
- [ ] Ziel-CPU im Sparringscenter auf das neue Modell umstellen
- [~] Wirken die Computer menschlich? Dafür fehlen Vergleichsdaten

## Vor einem Release
- [H] Praxistest dokumentiert bestanden
- [x] Installationspaket baut und prüft `npm run release`, Update von 1.18.11 mit `npm run release:probe` geprobt (Anleitung: `RELEASE.md`)
- [x] Versionsnummer und `SHA256SUMS.txt` setzt `npm run release`
- [ ] Freigabe: erst nach dem Praxistest, siehe `tools/release/sperren.json`
- [B] `npm --prefix app run test:browser`: Playwright fehlt. Skript entfernen oder auf `test:ui` umstellen

## Eigene Vorhaben, nicht Teil von 2.0
- [x] Entscheidungsvorlage „Eigenes Autodarts-System“ (Empfehlung: Weg A)
- Eigene Kameraerkennung, Online-Mehrspieler, Abgleich zwischen Geräten, Android

## Bekannte Grenze der Wurfzählung

- Fällt Autodarts zwischen 2,5 und 8 s genau während der Entnahme aus und steckt der erste neue Pfeil höchstens 3 mm neben dem alten ersten Pfeil im selben Feld, hält die App ihn für den alten. Der neue Wurf fehlt dann. Im Praxistest beobachten.

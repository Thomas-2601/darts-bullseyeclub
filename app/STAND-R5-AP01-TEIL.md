# R5 Zwischenstand: AP01 (Teil) – 21.12.2026

## Umgesetzt
- Teilimport übernimmt jetzt additiv: Freunde/Profile (`friends`), Trainingsprogramme (`trainingPrograms`), Saison-Missionen (`seasonMissions`, eindeutig je `seasonId`). Gleicher Inhalt = Duplikat, anderer Inhalt = ID-Konflikt, Eintrag ohne ID = Ablehnung mit Grund. Der aktuelle Stand bleibt bei jedem Fehler unverändert.
- Vorschau-Anzeige: alle Schlüssel der Vorschau haben jetzt einen lesbaren Namen (vorher brach die Anzeige bei neuen Schlüsseln ab).
- Tests: `app/tests/p8-024-profile-programme.test.mjs` (6 neue Tests).

## Nicht umgesetzt (offen, ausgewiesen)
- Gruppenturniere (`groupCups`): weiterhin nur gezählt. Eine Übernahme braucht eine Engine-Prüfung der Gruppenergebnisse.
- Pokal-Prüfung und unabhängige Ligen-Spielplan-Rekonstruktion (Auftrag AP01 Punkt 4): nicht umgesetzt.
- Konfliktdialog-Erweiterung (Pausieren, mehrere Spielstände), Absturz-, Neustart-, Speicher-voll- und Doppelklick-Tests am Gerät: nicht ausgeführt.
- AP02 bis AP08: nicht begonnen.

## Tests
- App `npm run test:app`: 1326 bestanden, 0 fehlgeschlagen (Baseline 1320).
- Kamera `npm run test:camera`: 155 bestanden (unverändert).
- Wurzel `npm test`: 10 bestanden (unverändert).

# Integrationsbacklog (Codex)

## P0 – Schnittstellen und Datenverlust verhindern
1. Module unter src/statistics und src/training oder unter gemeinsames Modul-Paket importieren; keine Funktionen in HTML kopieren. Prüfe Claudes aktuellsten Schnittstellenvertrag gegen docs/API.md. Erstelle dünnen Übersetzungsadapter, keine zweite Game Engine.
2. Persistiere stabile Spieler-, Match-, Set-, Leg-IDs. Liefere tatsächliche Dartanzahl, gutgeschriebene Punkte, Wurflabel, Ziel und explizite Checkout-Absicht; fehlende Werte null. Aktuelle Engine bleibt Autorität über Bust/In/Out.
3. Behalte db.matches, db.training und alle übrigen Schlüssel. Legacy-Adapter read-only; opt-in Migration mit Backup und Versionsprüfung. Fehler je Record anzeigen, niemals original löschen. Speichere trainingSessionsV1 atomar; Import-Schema, Field-Limits, ID-Konflikte und Größenlimits vor persistentem Write prüfen.
4. Ersetze in statX01, renderGame2, statVerlauf, statWoche, statVergleich, statComputer und statStaerke die alten Kennzahlen. Bei Live-Statistik den aktuellen Leg-State separat adaptieren. Labels: 3-Dart-Average, First 9, Checkout pro gezieltem Dart, Treffer auf gezieltes Doppel, Finishbare Aufnahmen. Nie fehlende Quote als 0 zeigen. Teilstichprobe kenntlich machen.
5. Tests: ursprüngliche Regression unverändert auf Original, neue npm tests, Smoke-Test; nach Integration neue UI-Tests für 501/14 Darts, Bust nach einem Wurf, frühes Finish, Undo, Import, Reload, identische ID, unvollständiges Legacy-Label.

## P1 – Trainingscenter
6. Erstelle Training Hub mit 14 Mode-IDs, Regelbeschreibung und Setup. Nutze createSession, recordDart, undoDart, evaluate statt eigene Punkteberechnung. Ziel auf Dartboard hervorheben.
7. Entwurfsspeicherung mit separatem versionierten Schlüssel; Wiederherstellung nur nach Validierung. Abschluss über appendTraining. Abbruch nicht automatisch als vollständigen Rekord zählen. Historie via trainingHistory; Rekorde via personalBest.
8. Alte Trainingsmodi und Bob-Statistiken zugänglich halten; unterschiedliche Regeln als alte Variante kennzeichnen. Tageseinheit 20 Versuche und Streak separat beheben.
9. Statistik/Dashboard: Filter Zeit/Spieler/Modus, Trefferverteilung je Segment (keine exakten Koordinaten), Verlauf, Trainingsgruppen, Zieltrefferquoten. UTC-Tagesgrenze bei Bedarf durch Benutzersicht in Europe/Berlin ersetzen.
10. Coaching-Kachel: recommendTraining, Stichproben zeigen; bei wenig Daten Basisübungen. Keine künstlichen Schwächen.

## P2 – Ausbau
11. Browser-E2E auf Mobil (390x844), Desktop (1280x800), Light/Dark, Keyboard, Touch, Offline, Reload, große Datenstände. Kein horizontal scrollender Spielscreen.
12. Erweiterung mit Match-/Set-Gewinnen, echten Matchdart-Drucksituationen, individuellem Wochenplan, Zielprogression, weiteren Trainingstypen, CSV-Export. Keine direkte Änderung an Claudes KI-Modulen ohne Abstimmung.

## Definition of done
- Bestehende Daten vor/nach Import bytegleich soweit keine explizite Migration gewünscht.
- Bestehende Features und alte Historie erreichbar.
- Statistikwerte gegen unabhängige Handrechnungen belegt.
- Neue Modultests und integrierte E2E laufen grün.
- Kein doppeltes Scoring in UI und Engine.
- Testergebnisse und Versionsstand nachvollziehbar.

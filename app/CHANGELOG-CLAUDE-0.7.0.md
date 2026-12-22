# Changelog 0.7.0

## Neu
- `src/engine/entry.js` (AP 02): Schnellwahl 26–180 über `enterVisitTotal` (liefert nur Kombinationen, erfindet keine Würfe),
  `commitVisit` (Aufnahme aus Darts, Bust und Finish wie bei Einzelwürfen), `correctVisit` (Korrektur vergangener Aufnahmen durch
  Neuaufbau und Prüfung; nur menschliche Spiele), Checkout-Versuche in eigenem Speicher (`addCheckoutAttempt`, `checkoutSummary`).
- `src/engine/tuning.js` (AP 03 Rest): `throwDelayMs` (Wurfdauer je Stufe und Spielertyp, Modellwerte), `suggestLevel` (Leistungsanpassung
  um höchstens eine Stufe, ab 5 Aufnahmen), `checkMonotonic` (Kalibrierungsprüfung über die Simulations-CSV).
- `src/engine/competition.js` (AP 07): K.o.-Baum für 4–64 Teilnehmer mit Freilosen, Jeder-gegen-jeden (Kreisverfahren, 2–8),
  Gruppenphase im Schlangenverfahren mit Qualifikation, first-to-Prüfung, Tabelle mit Punkten/Legdifferenz, Direktvergleich,
  Handicap, ewige Tabelle, Teams und Doppel-Wurfreihenfolge.
- `src/engine/lesson.js` (AP 06 Logik): Bogey-Zahlen (aus der Engine abgeleitet: 159, 162, 163, 165, 166, 168, 169), Checkout-Fragen
  je Niveau, Sitzung mit Wiederholung falscher Antworten, Meisterschaft nach zwei richtigen Antworten in Folge, Prüfung ab 80 %,
  Niveauempfehlung ab 20 Fragen.

## Unverändert
- X01-Protokoll (Format 3, Record 2), Computer-Gegner in X01, Modi aus 0.3.0, Import und Undo.
- ChatGPT-Module (Statistik, Training, Akademie, Coach, Karriere) wurden in diesem Stand nicht verändert.

## Tests
- `npm test` im Engine-Ordner: 232 Tests, alle bestanden (Stand der Ausführung im Übergabe-Dokument).

## Offen
- AP 01 Design, AP 02 Oberfläche (Dartboard-Tippen, Schnellwahltasten), AP 04/05 Karriere 2.0 und Leistungscenter,
  AP 08 Online-Modus, AP 09 native App, AP 10 Gerätetests und Handbuch.
- 170 Shootout (Regel noch offen), Bull-Wurf-Start, Pausieren/Fortsetzen, Doppel-Turniere mit Doppel-Teams.
- Korrektur vergangener Aufnahmen bei Computer-Spielen.
- Leistungsanpassung und Wurfdauer sind Modellwerte ohne Messung an echten Spielern.

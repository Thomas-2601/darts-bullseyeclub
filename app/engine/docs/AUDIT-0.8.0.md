# Audit 0.8.0 (ehrlicher Stand)

## Geprüft und belegt
- Alle Tests laufen über `npm test` im Engine-Ordner (291 bestanden, 0 fehlgeschlagen) und über das Gesamtpaket (571 bestanden).
  Zahlen aus dem tatsächlichen Lauf, siehe TEST-REPORT-0.8.0.md.
- ATC-Import (C07) reproduziert: vorher abgelehnt, jetzt akzeptiert; über alle Varianten und mehrere Seeds getestet.
- Persistenz (C01): jeder Speicherstand wird über Eingaben neu berechnet. Manipulierte Ergebnisse und abgeleitete Daten werden abgelehnt.
- 170 Shootout (C02): Regel aus AUDIT-0.6.0 umgesetzt; Bust, Gleichstand, Wiedergabe und Manipulation getestet.
- Team-X01 (C03): Rotation, Einzelstatistik, Import und Manipulation getestet.
- Ausbullen, Pause, Taktik, Checkout-Plan, Dart-Eingabe: getestet (siehe Testdateien `c03`–`c10`).
- Korrektur (C06): bei Computer-Spielen wird der Stand mit deterministischen Computerwürfen neu aufgebaut und verifiziert.
- Vier bekannte Import-Defekte werden weiterhin abgelehnt (`tools/reproduce-open-issues.mjs`).

## Fehler während der Entwicklung (gefunden und behoben)
- Korrektur: die erste Fassung hat Computer-Aufnahmen nicht korrigiert, sondern abgelehnt. Die zweite Fassung baut den Verlauf neu auf.
  Dabei zeigte sich: die Test-Erwartung nach einem Bust war falsch (der Stand springt auf den Beginn der Aufnahme, nicht auf den Vorwert).
- Gleichstand beim Ausbullen: mit Zehntel-mm-Werten war Gleichstand nahezu unmöglich. Auf ganze mm umgestellt.
- Dart-Eingabe: Korrektur einer bereits ersetzten Aufnahme wurde als "unbekannte id" gemeldet. Jetzt "bereits korrigiert".
- Shootout: Der Bot-Aim bekam 9 Darts pro Versuch übergeben, die Taktik erwartet 1–3. Der Wert wird begrenzt.

## Bekannte Grenzen (nicht behoben, bewusst dokumentiert)
- Bot-Trefferwahrscheinlichkeiten sind Annahmen (keine Messung an echten Spielern). Gilt für alle Modi.
- Der X01-Bot benutzt die Taktik nicht. Er bleibt unverändert, damit gespeicherte Spiele weiter verifizierbar sind.
- Leistungsanpassung (`suggestLevel`) ist nicht in den Spielfluss eingebunden. Die Oberfläche muss sie aufrufen.
- Wurfdauer (`throwDelayMs`) ist ein Modellwert, keine Messung.
- Dart-Eingabe: Die Duplikaterkennung nutzt Quelle, Zeitstempel und Feld. Zwei echte gleiche Würfe in derselben Millisekunde
  derselben Quelle würden als Duplikat gelten.
- Koordinaten-Abbildung nutzt Standardmaße des Boards. Keine Kalibrierung gegen eine echte Kamera.
- Ausbullen modelliert die Entfernung über eine feste Verteilung. Das ist kein Abbild realer Würfe.
- Turniere: keine Doppel-K.o.-Runde (Double Elimination), keine Gruppen-Doppel.
- 170 Shootout: keine Teamvariante. Der Gewinner wird über Erfolge und Darts bestimmt; das ist eine Produktregel.
- Korrektur bei Computer-Spielen: Die Computer-Aufnahmen nach der Korrektur ändern sich möglicherweise. Das ist beabsichtigt,
  aber für Nutzer sichtbar zu machen.
- Browser- und Gerätetests sind nicht in dieser Engine enthalten.

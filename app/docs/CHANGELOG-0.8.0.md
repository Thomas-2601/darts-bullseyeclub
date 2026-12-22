# Changelog 0.8.0 (Engine)

Ausgangspunkt: Engine 0.7.0 aus dem gemeinsamen Paket (drei identische Uploads, MD5 4e2429d6…).

## Behoben
- C07 ATC-Import: `importAtc` übernahm den Spielertyp nicht, deshalb wurden gültige Speicherstände mit ungleichen Bottypen abgelehnt
  (`tools/diagnose-variant-atc.mjs` meldete "ATC-Speicherstand nicht verifiziert"). Jetzt wird `type` durchgereicht.
  Regressionstests: `tests/c07-atc-import.test.js` (alle drei Varianten, mehrere Seeds, Manipulation wird abgelehnt).

## Neu
- C01 Persistenz (`competition-store.js`): Ligen (auch Teamligen mit Mitgliedschaft), K.o.-Turniere, Gruppenturniere mit K.o.-Runde.
  Import wendet alle Eingaben erneut an und vergleicht den neu berechneten Stand. Abweichungen werden abgelehnt.
- C02 170 Shootout (`modes/shootout170.js`): 10 Versuche je Spieler, Slots 3/6/9, Start 170, Double-Out, Bust-Regel
  (Stand zurück auf den Beginn der Aufnahme, Darts zählen weiter), Gewinnerermittlung mit Gleichstandsregel, Computer-Gegner,
  Speicherstand mit Wiedergabe.
- C03 Team- und Doppelspiele (`teams-x01.js`): Teams als Partei im X01-Match, Wurfrotation je Aufnahme aus dem Protokoll abgeleitet,
  Einzelstatistik je Spieler (Darts, Punkte, Aufnahmen, Average), Speicherstand mit Prüfung.
- C04 Ausbullen und Anwurf (`bullin.js`): Bull-Wurf mit Stechen bei Gleichstand, Anwurfoption für `createMatch`.
- C05 Pause und Fortsetzen (`session.js`): Pausenformat mit Zeitstempel und Spielart (X01, ATC, 170 Shootout, Team-X01),
  Fortsetzen prüft denselben Stand wie der Import.
- C06 Korrektur historischer Aufnahmen (`entry.js`, `correctVisit`): jetzt auch in Spielen mit Computer-Gegnern. Der Verlauf wird neu
  aufgebaut; Computer-Aufnahmen werden mit demselben Zufallszustand neu berechnet, damit der Stand deterministisch bleibt.
  Computer-Aufnahmen selbst lassen sich nicht korrigieren.
- C08 Taktik (`tactics.js`, `tuning.js`): Taktischer Aim für Computer-Gegner (Finish-Weg oder Vorlage auf bevorzugtes Doppel),
  Leistungsanpassung (`suggestLevel`) aus 0.7.0. Der X01-Bot bleibt unverändert, damit gespeicherte Spiele weiter verifizierbar bleiben.
- C09 Checkout (`checkout-plan.js`): Rangfolge aller gültigen Finishes (wenige Darts, bevorzugtes Doppel, höhere Punkte),
  Vorlagen für Reste ohne direkten Weg, Empfehlung mit Alternativen.
- C10 Externe Dart-Eingabe (`dart-input.js`): Normalform mit id, source, ts, num/mult oder x/y in mm, Korrektur über `corrects`,
  Duplikaterkennung, Konflikterkennung, Begründung für jede Ablehnung. Koordinaten werden über eine Geometrie-Annahme abgebildet.

## Unverändert
- X01-Protokoll (Format 3, Record 2), Computer-Gegner in X01, Modi 0.3.0 außer dem ATC-Import, Bob's 27, Import und Undo.
- ChatGPT-Module (Statistik, Training, Akademie, Coach, Karriere, Kamera, Web) nicht verändert.

## Tests
Siehe `TEST-REPORT-0.8.0.md` mit den tatsächlich ausgeführten Zahlen.

# Audit 0.10.0 – Engine

Befunde aus AUDIT-0.9.2 und Ergebnisse.

| ID | Befund | Status | Nachweis |
|---|---|---|---|
| C091-01 | Shootout: Computer-Aufruf läuft bei Einzelspieler über die Aufnahmegrenze hinaus | behoben | tests/c04-fehlerkorrektur.test.js (Auditsequenz, Aufruf 40 Seeds) |
| C091-02 | createDoubleElim akzeptiert order ohne Prüfung gegen players | behoben | tests/c04-fehlerkorrektur.test.js, ap02-doppel-ko.test.js |
| Platzierungen 3+ | Reihenfolge nach Abschluss, kein gemeinsamer Rang | unverändert, dokumentiert | docs/API-0.10.0.md |

Zusätzlich geprüft (ohne Befund): Zufallstests über X01-Partien (60 Seeds, zwei Versionen), Doppel-K.o. für alle Größen
4–64, Shootout-Aufrufe. Undo einer Computeraufnahme und Import-Manipulation wurden getestet.

Grenzen des Audits: Keine Prüfung von Web-Oberflächen in dieser Engine. Die Integrationssuite (730 Tests) lief mit der neuen
Engine ohne Fehler, aber das ist kein Browser- oder iPhone-Test. Die Bot-Werte sind Modellannahmen.

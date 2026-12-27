# Eigenes Autodarts-System: Entscheidungsvorlage

Stand 27.12.2026. Nur Vergleich, es wurde nichts gebaut und keine Kamera eingeschaltet.

## Empfehlung

**Weg A: bei der Erkennung von Autodarts bleiben und die eigene Schnittstellenschicht weiter festigen.** Der wichtigste Teil davon ist mit Etappe 1 gebaut. Weg B lohnt sich erst, wenn der Praxistest zeigt, dass Autodarts selbst zu oft falsch erkennt. Ein Ausfall der Verbindung ist kein Grund für Weg B, den fängt Weg A ab.

## Die zwei Wege

| | A · Schnittstellenschicht | B · eigene Erkennung |
|---|---|---|
| Was es ist | Autodarts erkennt, BullseyeClub liest lokal mit, prüft die Reihenfolge und klärt Lücken | Eigene Kalibrierung, Dartspitze finden, Verdeckung auflösen, Wurf und Entnahme erkennen |
| Schon vorhanden | Journal mit Nummern, Wurfeingang, Klärung, Archiv, Diagnose (`app/tools/autodarts-source.mjs`, `app/web/wurf-eingang.mjs`) | `camera/`: Kalibrierung, Boardsuche, Linienerkennung, Zusammenführung mehrerer Kameras, Vergleichsprotokoll. 230 Tests, alle mit künstlichen Bildern |
| Nötige Angaben zur Hardware | keine neuen. Hilfreich: Autodarts-Version und Diagnosedatei | Kameramodelle, Auflösung und Bildrate gleichzeitig am USB-Hub, Brennweite, Abstand, Winkel, Licht, Darts mit Flight und Schaft |
| Entwicklungsaufwand | klein: nur Anpassungen nach dem Praxistest | groß: Erkennung für schräge Darts, Verdeckung und Entnahme, dazu Hunderte beschriftete echte Würfe |
| Wartung | mittel: Autodarts kann seine lokale Schnittstelle jederzeit ändern. Sie ist nicht offiziell zugesagt | hoch: jede Änderung an Licht, Kamera oder Darts kann neu abgestimmt werden müssen |
| Größtes Risiko | Autodarts ändert das Format. Das zeigt die Diagnose sofort, die Handeingabe bleibt möglich | Falsche Felder an den Drähten und verdeckte Darts. Solche Fehler fallen im Spiel oft nicht auf |
| Datenhaltung | lokal, nur Lesen | lokal möglich. Kamerabilder sind persönlicher als Wurfdaten und brauchen eigene Löschregeln |
| Gleichzeitiger Betrieb | normal | Autodarts und eigene Erkennung können dieselben Kameras nicht gleichzeitig nutzen |

## Was der vorhandene Stand zu Weg B sagt

- Eine echte Aufnahme vom 23.12.2026 mit drei Kameras liegt vor. Auf ihr findet die Linienerkennung keine brauchbare Achse: Flight und Schaft verschmelzen zu einem runden Fleck oder zerfallen in Teilstücke. Die Abweichung zwischen den Kameras lag oft bei 25 bis 300 Bildpunkten.
- Der nächste Schritt wäre ein Verfahren, das Flight und Schaft gemeinsam auswertet und die Spitze daraus ableitet, mit dieser Aufnahme als festem Test.
- Der Import von Messdaten in das Performance Lab funktioniert und bleibt getrennt von den Autodarts-Würfen. Er taugt als Vergleichswerkzeug, nicht als laufende Quelle.
- Es gibt keine gemessene Genauigkeit. Die 0,2 mm aus früheren Berichten gelten nur für künstliche Bilder.

## Kleiner Praxistest vor der Entscheidung

1. **Autodarts messen:** 100 Würfe unabhängig mitschreiben, siehe Checkliste in `docs/V2-ABNAHME.md`. Zählen: fehlend, doppelt, falsches Feld.
2. **Trennen:** Fehler der Erkennung (Autodarts zeigt selbst das falsche Feld) von Fehlern der Übertragung (Autodarts zeigt es richtig, BullseyeClub nicht).
3. **Entscheiden:** Unter 2 % falsche Felder bei Autodarts: Weg A. Darüber zuerst Kalibrierung und Licht verbessern und noch einmal messen. Erst wenn es dann noch hakt, lohnt ein Versuch mit Weg B: 60 steckende Darts und 5 Fehlwürfe nach `camera/docs/ERKENNUNGSVERGLEICH-R8.md`, nacheinander mit beiden Systemen.

Die Grenze von 2 % ist ein Vorschlag, kein Messwert. Sie bedeutet zwei falsche Felder auf 100 Darts.

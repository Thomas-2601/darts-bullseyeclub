# BullseyeClub 2.0: Leistungsvergleich

Gemessen am 27.12.2026 auf dem Entwicklungsrechner von Thomas, Windows 11, Node v26.13.1, Chrome ohne Fenster in 1366×768, echter App-Server, simuliertes Autodarts. Beide Stände nacheinander mit denselben erfundenen Daten: 7.491 Würfe, 180 Trainingseinheiten, 24 Partien 501. Während der Messung lief keine andere Prüfung, die üblichen Programme des Rechners schon.

Vorher ist der Ausgangsstand `2aeef2b`, nachher der Entwicklungsstand nach allen Paketen.

| Vorgang | Vorher | Nachher | Bemerkung |
|---|---|---|---|
| App benutzbar nach dem Laden (Median aus 5) | 280,9 ms | 298,9 ms |  |
| Spielauswahl öffnen (Median aus 5) | 23,7 ms | 16,5 ms |  |
| Training öffnen (Median aus 5) | 48,4 ms | 41,2 ms |  |
| Trainingsprogramm öffnen (Median aus 5) | 93,6 ms | 92,7 ms |  |
| Statistik öffnen (Median aus 5) | 226,3 ms | 242,4 ms |  |
| Trefferbild öffnen (Median aus 5) | 471,3 ms | 353,4 ms |  |
| Leistungscenter öffnen (Median aus 5) | 33,6 ms | 33,6 ms |  |
| Training zum ersten Mal öffnen | 1203 ms | 69 ms | Streuungsvergleich beschleunigt |
| Leistungscenter zum ersten Mal öffnen | 70 ms | 729 ms | zeigt jetzt Scoring, Phasen, Entwicklung und Anteile, danach gemerkt |
| 501 starten | 50 ms | 52 ms |  |
| Wurf vom Board bis zur Anzeige (Median aus 24) | 207,4 ms | 221,1 ms | enthält bis zu 150 ms Abfragetakt des Prüfstands |
| Langsamster dieser Würfe | 602 ms | 740 ms | Einzelwert, schwankt von Lauf zu Lauf |
| Handeingabe (Median aus 9) | 24,7 ms | 21,8 ms |  |
| Korrektur öffnen | nicht vorhanden | 11 ms | vorher eine Auswahlliste ohne Dialog |
| Korrektur bestätigen | nicht vorhanden | 11 ms | mit neuer Berechnung des Spiels |
| Einheit mit 30 Darts beenden | 2393 ms | 796 ms | mit Auftrag, Trainingsanteilen und Plan |
| Trainingsplan über acht Wochen berechnen | 25,3 ms | 25,6 ms |  |
| Vollsicherung erstellen | 13 ms | 13,8 ms |  |
| Vollsicherung prüfen und einlesen | 132,8 ms | 116,7 ms |  |

- **Kennzahlen aller Übungen neu berechnen:** vorher rund 1.100 bis 1.360 ms, jetzt rund 620 ms beim ersten Mal und 13 ms bei unveränderten Würfen (Node, dieselben Daten).
- **Sehr großer Bestand:** alle zehn Bereiche des Leistungscenters mit 32.238 Würfen in rund 2 s (Node, einmal gerechnet).
- **Einordnung:** Ein Wurf braucht im Prüfstand etwa gleich lang wie vorher. Der Unterschied liegt in der Streuung durch den Abfragetakt.
- **Offen:** Startzeit des Programmfensters, Laufzeit mit echtem Autodarts und Verhalten auf schwächeren Rechnern. Am echten Board gab es im Praxistest vom 27.12.2026 im Median 92 ms und höchstens 100 ms, aber nur aus vier Würfen und auf einem früheren Stand.

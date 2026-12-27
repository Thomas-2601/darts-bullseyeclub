# Masterauftrag und Ergänzung: jedes Kriterium einzeln

Stand 27.12.2026. **143 Kriterien:** 13 AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN, 127 AUTOMATISCH GEPRÜFT, 2 UMGESETZT, 1 MANUELLE HARDWAREPRÜFUNG OFFEN.

„bestanden“ heißt automatisch geprüft. „simuliert“ heißt: mit nachgebildetem Autodarts, nicht am echten Board.

Abkürzungen der Prüfungen:

- **AUS:** `app/tests/wurf-ausfall.test.mjs`
- **J:** `app/tests/autodarts-journal.test.mjs`
- **KO:** `app/tests/korrektur.test.mjs`
- **STAT:** `app/tests/statistik-grundlagen.test.mjs`
- **VO:** `app/tests/vorbereitung.test.mjs`
- **TB:** `app/modules/tests/trefferbild-auftrag.test.mjs`
- **AW:** `app/tests/aussenwurf.test.mjs`
- **KA:** `app/modules/tests/trefferkarte.test.mjs`
- **LE:** `app/modules/tests/leistung.test.mjs`
- **LD:** `app/tests/leistung-daten.test.mjs`
- **UEB:** `app/tests/gesamt-uebereinstimmung.test.mjs`
- **UI:** `desktop/test/ui/ui.test.mjs`
- **UI Karte:** `desktop/test/ui/karte.test.mjs`
- **UI Leistung:** `desktop/test/ui/leistung.test.mjs`
- **UI Benutzerwege:** `desktop/test/ui/wege.test.mjs`

### Paket 1 Wurfzuordnung nach Ausfällen

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K1.1 | Spieler A wirft T20, S5, D16 bei 501 und steht auf 404 | 404 Rest, drei Darts | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/wurf-eingang.mjs | AUS AD01 | bestanden (simuliert) | gering |
| K1.2 | Ausfall beim Ziehen, Spieler B wirft dieselbe Aufnahme: bei eindeutiger Zuordnung übernommen | Belegen Board-Leerung oder andere Stellen neue Darts, zählen sie ohne Frage für B | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/wurf-eingang.mjs | AUS AD01, AD06; UI „Gleiche Aufnahme von Anna und Ben“ | bestanden (simuliert) | mittel, echtes Verhalten beim Ziehen ungeprüft |
| K1.3 | Unklare Zuordnung führt zu einer verständlichen Rückfrage | Dialog nennt Spieler, Leg, Aufnahme, gewertete und gemeldete Würfe, Rest vorher und nachher und wer dann wirft | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/wurf-eingang.mjs, app/web/app.mjs (Klärung) | AUS AD01, AD07b, AD09; UI | bestanden (simuliert) | gering |
| K1.4 | Nach Bestätigung haben beide 404, genau sechs Darts | Beide 404, sechs Darts | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/wurf-eingang.mjs | AUS AD01; UI | bestanden (simuliert) | gering |
| K1.5 | Dieselben Ereignisse erneut: keine Änderung | Spielstand, Archiv und Statistik bleiben gleich | AUTOMATISCH GEPRÜFT | app/web/wurf-eingang.mjs | AUS AD16, AD17; J A03 | bestanden | gering |
| K1.6 | D16 im Ausfall von Hand, später von Autodarts: zählt einmal | Einmal gewertet, im Match und in der Übung | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/wurf-eingang.mjs | AUS AD08, AD10c; UI „Handeingabe im Ausfall“ | bestanden (simuliert) | mittel |
| K1.7 | Echter zweiter Dart auf D16 zählt als zweiter Versuch | Zwei Versuche | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/wurf-eingang.mjs | AUS AD08, AD02 | bestanden (simuliert) | gering |
| K1.8 | Hand und Kamera weichen ab: der Spieler entscheidet | Rückfrage mit beiden Feldern, auch bei „Fehlwurf“ von Hand | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/wurf-eingang.mjs, app/web/app.mjs (Klärung) | AUS AD09, AD09b | bestanden (simuliert) | gering |
| K1.9 | Darts stecken schon vor dem Start: nicht ungefragt werten | Nur Ausgangslage, nichts gewertet | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/wurf-eingang.mjs | AUS AD18; am Board am 27.12. auf altem Stand bestätigt | bestanden (simuliert) | gering |
| K1.10 | Nach der Klärung stimmen Spielstand, Archiv, Profil, Trefferbild und Statistik überein | Alle Stellen lesen dieselbe Partie, das Archiv folgt über die Kennung des Darts | AUTOMATISCH GEPRÜFT | app/web/wurf-eingang.mjs, app/web/wurf-archiv.mjs | AUS AD24, zufällige Abende; UEB | bestanden | gering |
| K1.11 | Ist der Abgleich nicht sicher, werden keine Treffer erfunden | Die App fragt oder meldet eine Lücke | AUTOMATISCH GEPRÜFT | app/web/wurf-eingang.mjs | AUS AD21, zufällige Abende | bestanden | gering |
| K1.12 | Prüffälle AD01 bis AD24 | alle vorhanden, dazu Varianten b und c und 150 zufällige Abende | AUTOMATISCH GEPRÜFT | app/web/wurf-eingang.mjs | AUS AD01 bis AD24 | bestanden | gering |
| K1.13 | Neue Würfe während offener Klärung gehen nicht verloren | Sie warten in der Reihe und werden danach gewertet | AUTOMATISCH GEPRÜFT | app/web/wurf-eingang.mjs | AUS AD15; UI „Unklarer Ausfall“ | bestanden | gering |
| K1.14 | Neustart löscht die offene Klärung nicht | Frage steht nach dem Neustart wieder da | AUTOMATISCH GEPRÜFT | app/web/wurf-eingang.mjs | AUS AD15; UI | bestanden | gering |
| K1.15 | Grenzen der Schnittstelle dokumentiert | Arbeitsstand Paket 1 und Bekannte Probleme | UMGESETZT | docs/ | – | vorhanden | – |

### Paket 2 Direkte Wurfkorrektur

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K2.1 | S20 bei 501: 481 Rest | 481 | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO „S20 zu T20“; UI | bestanden | gering |
| K2.2 | Vorschau für T20 zeigt 441 | 441 in der Vorschau, vor dem Bestätigen | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO; UI | bestanden | gering |
| K2.3 | Bestätigen: genau ein Dart, 441 | ein Dart, 441 | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO; UI | bestanden | gering |
| K2.4 | Abbrechen lässt alles unverändert | unverändert | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO; UI | bestanden | gering |
| K2.5 | Zweiten Dart ändern, erster und dritter bleiben | bleiben, soweit die Regeln es zulassen | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO „Zweiter Dart geändert“ | bestanden | gering |
| K2.6 | Vorherige Aufnahme: Spieler eindeutig erkennbar | Name, Nummer der Aufnahme und des Darts im Dialog | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO; UI | bestanden | gering |
| K2.7 | Folgen für die Zugfolge werden erklärt | eigener Abschnitt mit Überwurf, Finish, Spielerwechsel | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO; UI „Korrektur mit Folgen“ | bestanden | gering |
| K2.8 | Spätere Würfe gehen nicht unbemerkt verloren oder zum falschen Spieler | gestrichene Würfe werden einzeln genannt, jede Aufnahme behält ihren Werfer | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO, 400 zufällige Partien | bestanden | gering |
| K2.9 | Korrektur ergibt ein Finish: Leg endet | endet nach den Regeln | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO „Nachträgliches Finish“ | bestanden | gering |
| K2.10 | Korrektur ergibt einen Überwurf: wird berücksichtigt | Rest springt zurück, spätere Darts der Aufnahme zählen nicht | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | KO „Nachträgliches Überwerfen“ | bestanden | gering |
| K2.11 | Unplausible Kameraposition wird kein Messwert | Stelle mehr als 5 mm neben dem neuen Feld zählt nirgends | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs, app/web/wurf-archiv.mjs | KO „Unpassende Stelle“ | bestanden | gering |
| K2.12 | Matchbericht, Trefferbild und Statistik zeigen dieselbe Fassung | gleiche Fassung überall | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs, app/web/wurf-archiv.mjs | UEB „Eine Korrektur wirkt überall“ | bestanden | gering |
| K2.13 | Vollständig mit der Tastatur | Tab, Enter und Pfeile reichen | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs | UI „Korrektur nur mit der Tastatur“ | bestanden | gering |
| K2.14 | Zuschauerfenster kann nicht korrigieren | dort gibt es keine Knöpfe | AUTOMATISCH GEPRÜFT | app/web/spiel-ansicht.mjs | KO; UI „Zuschauerfenster“ | bestanden | gering |
| K2.15 | Erreichbar in Standard, Fokus, TV und Analyse | in allen vier Ansichten | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs, app/web/spiel-ansicht.mjs | UI „Korrektur am angezeigten Dart“ | bestanden | gering |
| K2.16 | Zeitgleiche Korrektur in Autodarts | bleibt eindeutig, kein zweiter Dart | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/korrektur.mjs, zugfolge.mjs, app/web/wurf-eingang.mjs | KO; UI | bestanden (simuliert) | mittel, am Board übersprungen |

### Paket 3 Verlässliche Statistik

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K3.1 | 32 Rest ohne Ziel, S16: Finishchance, kein Zielversuch | so gezählt | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT | bestanden | gering |
| K3.2 | Ziel D16 festgelegt, S16: bestätigter Fehlversuch | so gezählt, im Spiel über „Ich ziele auf D16“ | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT | bestanden | gering |
| K3.3 | D16 ohne Ziel: Feldtreffer, kein Zielversuch | so gezählt | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT | bestanden | gering |
| K3.4 | Kein Zielversuch: keine Quote von 0 % | Anzeige „–“ oder ein Hinweis | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT; UI Leeres Profil | bestanden | gering |
| K3.5 | 12 von 60 sind 20 % | 20 % | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT | bestanden | gering |
| K3.6 | 29 Versuche und eine Chance ohne Ziel: kein belastbarer Unterschied | Hinweis „ab je 30 Versuchen“ | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT | bestanden | gering |
| K3.7 | 3 von 30 sind 10 % | 10 % | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT | bestanden | gering |
| K3.8 | Unterschied in Prozentpunkten | 10 Prozentpunkte im Beispiel, 20 Chancen getrennt | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT | bestanden | gering |
| K3.9 | Korrektur und Rücknahme aktualisieren alle Kennzahlen | werden neu gerechnet | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | UEB; KO | bestanden | gering |
| K3.10 | Doppelmatrix, Zielauswertung und Trainingsvergleich sind nachvollziehbar | gleiche Auswahl, gleiche Summen | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT; UEB | bestanden | gering |
| K3.11 | Keine unbelegte Ursache wie „mentale Schwäche“ | Texte nennen nur Zahlen | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | STAT; TB „Alle Texte“ | bestanden | gering |
| K3.12 | Alte Spiele und Trainingsdaten bleiben lesbar | lesbar, ohne Ziel nur Chancen und Feldtreffer | AUTOMATISCH GEPRÜFT | app/modules/src/analyse.mjs, miss-analysis.mjs | UEB „Alte Einheiten“; alter-bericht-ui | bestanden | gering |
| K3.13 | Änderungen der Berechnung dokumentiert | Tabelle im Arbeitsstand, hier in `08` | UMGESETZT | docs/ | – | vorhanden | – |

### Paket 4 Spielvorbereitung

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K4.1 | 501 gegen einen Freund: keine Computerfelder | keine sichtbar | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO; UI | bestanden | gering |
| K4.2 | Computer gewählt: Einstellungen übersichtlich | Stufe, Stil, Grundlage und Einschätzung | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO; UI | bestanden | gering |
| K4.3 | Bei 1366×768 ohne Scrollen startbar | Auswahl und Startknopf im Bild | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | UI „Vorbereitung bei 1366×768“ | bestanden | gering |
| K4.4 | Around the Clock zeigt nichts von 170 Shootout | nur passende Felder | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO | bestanden | gering |
| K4.5 | Hauptknopf startet nur das gewählte Spiel | ein Knopf, trägt den Namen des Spiels | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO; UI | bestanden | gering |
| K4.6 | Unpassende Regel für Sparring steht vor dem Start da | Hinweis mit einem Knopf, der es behebt | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO; UI | bestanden | gering |
| K4.7 | Fehlende persönliche Daten werden erklärt | Einstiegsschätzung ist als solche benannt | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO | bestanden | gering |
| K4.8 | Gemischte Partie aus Freunden und Computern | bleibt möglich, höchstens vier | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO | bestanden | gering |
| K4.9 | Laufende Partie geht beim Öffnen der Auswahl nicht verloren | bleibt, Startseite bietet Fortsetzen | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | UI „laufende Einheit bleibt“ | bestanden | gering |
| K4.10 | Gültige Eingaben bleiben bei Änderungen | bleiben | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO „Wechsel zwischen Spielen“ | bestanden | gering |
| K4.11 | Nur mit der Tastatur vorbereiten und starten | geht | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | UI | bestanden | gering |
| K4.12 | Gespeicherte Spielvorgaben bleiben nutzbar | gelten weiter | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | VO | bestanden | gering |
| K4.13 | Alle Spielvarianten erreichbar | alle starten und zeigen den Wurf | AUTOMATISCH GEPRÜFT | app/web/vorbereitung.mjs | UI „Alle Spielarten“; web-ui-smoke | bestanden | gering |

### Paket 5 Trainingscoach aus dem Trefferbild

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K5.1 | Zwei Spieler mit je 12 von 60 und anderem Trefferbild bekommen verschiedene Aufträge | Gruppenmitte beim einen, Streuung beim anderen | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB | bestanden | mittel, Schwellen mit echten Daten ungeprüft |
| K5.2 | Eng neben dem Ziel: Abstand der Gruppenmitte als Kriterium | so gewählt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB T04 bis T07 | bestanden | mittel |
| K5.3 | Breit verteilt: Streuung als Kriterium | so gewählt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB T08 | bestanden | mittel |
| K5.4 | 29 Positionen: keine räumliche Empfehlung | nennt die fehlende Zahl | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB | bestanden | gering |
| K5.5 | Nur eine Einheit: keine wiederkehrende Schwäche | braucht drei verschiedene Tage | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB T23 | bestanden | gering |
| K5.6 | Geänderte Kalibrierung wird nicht still verglichen | Vergleich gesperrt, Grund steht da | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB T15 | bestanden | gering |
| K5.7 | Unbekanntes Ziel wird nicht erfunden | bleibt unbekannt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB | bestanden | gering |
| K5.8 | Ohne Positionen bleibt das Trainingsprogramm nutzbar | unverändert | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs, app/modules/src/training-plan-dynamik.mjs | TB T03, T19 | bestanden | gering |
| K5.9 | Beim Start erkennbar: Ziel, Umfang, Erfolgskriterium | steht im Auftrag und in der Übung | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs, app/web/coach-ansicht.mjs | UI „Trainingsauftrag“ | bestanden | gering |
| K5.10 | Nach dem Ende: Ergebnis und nächster Schritt | Karte „Einheit beendet“ | AUTOMATISCH GEPRÜFT | app/web/coach-ansicht.mjs | UI | bestanden | gering |
| K5.11 | Auftrag mit Vergleichswert übersteht Schließen | bleibt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB; UI | bestanden | gering |
| K5.12 | Spätere Messung zeigt Ausgangswert und jetzigen Wert derselben Kennzahl | Tabelle Start und Jetzt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB | bestanden | gering |
| K5.13 | Widersprüchliche Kennzahlen verständlich | eigener Satz im Ergebnis | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB T13 | bestanden | gering |
| K5.14 | Zu wenige Daten klar angezeigt | „Zwischenstand“ mit fehlender Menge | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB T12 | bestanden | gering |
| K5.15 | Angeheftete, laufende und erledigte Aufgaben bleiben | bleiben | AUTOMATISCH GEPRÜFT | app/modules/src/training-plan-dynamik.mjs | TB T18; LE | bestanden | gering |
| K5.16 | Korrigierter Wurf hält Kennzahl und Empfehlung richtig | auch der Ausgangswert wird neu gerechnet | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB T21 | bestanden | gering |
| K5.17 | Zwei Profile vollständig getrennt | getrennt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB T20; UI; UEB | bestanden | gering |
| K5.18 | Vollsicherung in leeres Profil erhält Aufträge und Vergleichswerte | erhalten | AUTOMATISCH GEPRÜFT | app/web/full-backup.mjs | UI „Trainingsauftrag“; TB | bestanden | gering |
| K5.19 | Testprofile T01 bis T24 | alle vorhanden | AUTOMATISCH GEPRÜFT | app/modules/src/trefferbild-auftrag.mjs | TB | bestanden | gering |

### Paket 6 Außenwürfe

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K6.1 | M20 von Autodarts: ein Fehlwurf, 0 Punkte, Sektor 20 | so gespeichert | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/modules/src/aussenwurf.mjs, app/tools/autodarts-source.mjs | AW „Alle 20“, „M20 und M5“ | bestanden (simuliert) | mittel, echte Bezeichnung unbekannt |
| K6.2 | M5 von Autodarts: ebenso mit Sektor 5 | so gespeichert | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/modules/src/aussenwurf.mjs, app/tools/autodarts-source.mjs | AW; UI Karte | bestanden (simuliert) | mittel |
| K6.3 | D20-Training, M20: ein Versuch, kein Treffer | so gezählt | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/modules/src/aussenwurf.mjs | AW; UI Karte | bestanden (simuliert) | gering |
| K6.4 | D20-Training, T20: ein Versuch, kein Treffer auf D20 | so gezählt | AUTOMATISCH GEPRÜFT | app/modules/src/aussenwurf.mjs | LE „D20 im Einzelnen“ | bestanden | gering |
| K6.5 | T20, T20, M20 sind 120 Punkte mit drei Darts | 120, drei Darts | AUTOMATISCH GEPRÜFT | app/modules/src/aussenwurf.mjs | AW | bestanden | gering |
| K6.6 | MISS ohne Position zählt, erscheint nicht auf der Scheibe | zählt, Hinweis unter der Karte | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | AW; UI Karte | bestanden | gering |
| K6.7 | 100 Darts, 97 Positionen: 100 zählen, 97 nachvollziehbar | so angezeigt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | AW | bestanden | gering |
| K6.8 | Sicherung erhält Sektoren und Positionen | erhalten | AUTOMATISCH GEPRÜFT | app/web/full-backup.mjs | AW | bestanden | gering |
| K6.9 | Korrektur eines Außenwurfs aktualisiert alle Auswertungen | Sektor und unpassende Stelle fallen weg | AUTOMATISCH GEPRÜFT | app/web/korrektur.mjs, zugfolge.mjs, app/modules/src/aussenwurf.mjs | AW; UEB | bestanden | gering |
| K6.10 | Sektoren M1 bis M20 vollständig | alle 20 in drei Meldeformen geprüft | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN | app/modules/src/aussenwurf.mjs | AW „Alle 20“ | bestanden (simuliert) | mittel |
| K6.11 | Herkunft des Sektors nachvollziehbar | „gemeldet“ oder „aus der Position“ am Wurf | AUTOMATISCH GEPRÜFT | app/modules/src/aussenwurf.mjs, app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | AW | bestanden | gering |
| K6.12 | Widerspruch zwischen Feld und Position: keine Sicherheit vortäuschen | kein Sektor, beides sichtbar | AUTOMATISCH GEPRÜFT | app/modules/src/aussenwurf.mjs | AW | bestanden | gering |
| K6.13 | Bouncer und Handeingabe ohne erfundene Position | keine Position | AUTOMATISCH GEPRÜFT | app/modules/src/aussenwurf.mjs | AW | bestanden | gering |
| K6.14 | Bisherige Autodarts-Formate weiter unterstützt | unverändert lesbar | AUTOMATISCH GEPRÜFT | app/tools/autodarts-source.mjs | autodarts-formats, J | bestanden | gering |
| K6.15 | Datenschutzgerechte Diagnose für den Praxistest | Meldung, Position und Ableitung ohne Namen | AUTOMATISCH GEPRÜFT | app/tools/autodarts-source.mjs, app/web/praxistest.mjs | AW „Diagnose“ | bestanden | gering |
| K6.16 | Vollständigkeit je Einheit mit allen zehn Angaben | aufklappbar unter Übung und Karte | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | AW; UI Karte | bestanden | gering |
| K6.17 | Ausschnitt ist als solcher erkennbar | „x von y Positionen sichtbar“ | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | KA; UI Karte | bestanden | gering |

### Paket 7 Trefferkarte

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K7.1 | Sieben Ansichten | Trefferkarte, Heatmap, Zielgenauigkeit, Gruppierung, Fehlwürfe, Verlauf, Vergleich | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | KA; UI Karte | bestanden | gering |
| K7.2 | Alle genannten Filter | Umfang, Dart, Ziel, Feld, Ergebnis, Spieler, Quelle, Zeitraum, Setup, Kalibrierung | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | KA „Filter wirken gemeinsam“; UI Karte | bestanden | gering |
| K7.3 | Filter wirken auf Zahlen, Listen und Grafiken gleich | eine gemeinsame Auswahl | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | KA „Summen stimmen“; UEB | bestanden | gering |
| K7.4 | Außerhalb des Doppelrings vollständig, automatischer Ausschnitt | passt sich an, extreme Darts getrennt gezählt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | KA „Ausschnitt“ | bestanden | gering |
| K7.5 | Bildexport ohne abgeschnittene Punkte | Export enthält jeden Punkt | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | UI Karte „vollständiger Bildexport“ | bestanden | gering |
| K7.6 | Zoom auf Ziel, ganze Scheibe, Wurfnummern, Einzelwurf, Abspielen, letzter Dart, Gruppenmitte, Zielbereich, Legende, Vollbild | vorhanden | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | UI Karte | bestanden | gering |
| K7.7 | Räumliche Kennzahlen laut Liste | alle 14 vorhanden, erst mit genügend Positionen | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | KA | bestanden | gering |
| K7.8 | Abstand zum Mittelpunkt und zum Feld getrennt | zwei Werte | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | KA | bestanden | gering |
| K7.9 | Treffer bekommt keinen erfundenen Fehlabstand | kein Wert für Treffer | AUTOMATISCH GEPRÜFT | app/modules/src/trefferkarte.mjs, app/web/trefferkarte-ansicht.mjs | KA | bestanden | gering |
| K7.10 | Begriffe im Handbuch erklärt | Kapitel Trefferbild | AUTOMATISCH GEPRÜFT | app/web/handbuch-inhalt.mjs | handbuch | bestanden | gering |

### Paket 8 Highscoring

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K8.1 | Alle 22 Scoring-Kennzahlen | vorhanden, First 12 neu im Leistungscenter | AUTOMATISCH GEPRÜFT | app/modules/src/scoring.mjs | LE „Scoring-Kennzahlen von Hand“ | bestanden | gering |
| K8.2 | Zielkennzahlen nur aus bekannten Zielen | ja | AUTOMATISCH GEPRÜFT | app/modules/src/scoring.mjs | LE | bestanden | gering |
| K8.3 | High Score zählt nicht als T20-Training | zählt als freie Übung | AUTOMATISCH GEPRÜFT | app/modules/src/scoring.mjs | LE | bestanden | gering |
| K8.4 | Zehn Trainingsformen ohne doppelte Übungen | acht gab es schon, neu ist „20 gegen 19“ mit zwei Wechselarten | AUTOMATISCH GEPRÜFT | app/modules/src/scoring.mjs | LE; LD „Übungen aus der Ansicht“; UI Leistung | bestanden | gering |
| K8.5 | Vergleich T20, T19, T18, 20er- und 19er-Sektor | getrennt nach Zielvorgabe | AUTOMATISCH GEPRÜFT | app/modules/src/scoring.mjs | LE; LD | bestanden | gering |
| K8.6 | Beispiel 43,8 gegen 48,6 aus je 100 Darts: Unterschied zeigen, nicht empfehlen | so angezeigt, dazu ein weiterer Test | AUTOMATISCH GEPRÜFT | app/modules/src/scoring.mjs | UEB „T20 gegen T19“ | bestanden | mittel, Schwellen ungeprüft |
| K8.7 | Eigene Ziele und Anteile je Profil | je Profil gespeichert | AUTOMATISCH GEPRÜFT | app/modules/src/gewichtung.mjs | LD „Anteile und Scoringziel“ | bestanden | gering |

### Paket 9 Doppeltraining

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K9.1 | D1 bis D20 und Bull einzeln auswertbar | 21 Felder | AUTOMATISCH GEPRÜFT | app/modules/src/doppel-analyse.mjs | LE; LD | bestanden | gering |
| K9.2 | Schwerpunkt D20, D16, D10, D8, D5, D4 | stehen vorn und sind hervorgehoben | AUTOMATISCH GEPRÜFT | app/modules/src/doppel-analyse.mjs | LE | bestanden | gering |
| K9.3 | Alle 17 Auswertungen je Doppel | vorhanden | AUTOMATISCH GEPRÜFT | app/modules/src/doppel-analyse.mjs | LE „D20 im Einzelnen“ | bestanden | gering |
| K9.4 | Keine doppelte Zählung in einer Verteilung | jeder Versuch in genau einer Klasse, Text erklärt die zweite Sicht | AUTOMATISCH GEPRÜFT | app/modules/src/doppel-analyse.mjs | LE | bestanden | gering |
| K9.5 | 2 mm daneben anders bewertet als weit daneben, Quote bleibt | Abstand getrennt, beide sind Fehlversuche | AUTOMATISCH GEPRÜFT | app/modules/src/doppel-analyse.mjs | LE „Zwei Millimeter“ | bestanden | gering |

### Paket 10 Verlorene Darts im 501

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K10.1 | Fünf Spielphasen getrennt | ja | AUTOMATISCH GEPRÜFT | app/modules/src/spielphasen.mjs | LE | bestanden | gering |
| K10.2 | Alle zehn Kennzahlen | vorhanden | AUTOMATISCH GEPRÜFT | app/modules/src/spielphasen.mjs | LE „Spielphasen eines Legs von Hand“ | bestanden | gering |
| K10.3 | Finishbereich nach echten Checkoutwegen | 169, 168, 166, 165, 163, 162, 159 gehören nicht dazu | AUTOMATISCH GEPRÜFT | app/modules/src/spielphasen.mjs | LE | bestanden | gering |
| K10.4 | Verlorenes Leg ohne erfundene Werte | nicht erreichte Phase bleibt leer | AUTOMATISCH GEPRÜFT | app/modules/src/spielphasen.mjs | LE | bestanden | gering |
| K10.5 | Größter Verbesserungsbedarf oder „Zusätzliche Messung“ | erst ab genug Legs und klarem Abstand | AUTOMATISCH GEPRÜFT | app/modules/src/spielphasen.mjs | LE „Empfehlung zu verlorenen Darts“ | bestanden | mittel, Schwellen ungeprüft |
| K10.6 | Schätzung eindeutig gekennzeichnet | Überschrift „Was wäre wenn? (Schätzung)“, kein Versprechen | AUTOMATISCH GEPRÜFT | app/modules/src/spielphasen.mjs | LD | bestanden | gering |

### Paket 11 Lernender Trainingsplan

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K11.1 | Prüfung nach jeder Einheit und jedem Match | ja | AUTOMATISCH GEPRÜFT | app/modules/src/gewichtung.mjs, app/modules/src/training-plan-dynamik.mjs | UI Leistung; LE | bestanden | gering |
| K11.2 | Keine Kursänderung nach einzelnen Aufnahmen | höchstens 5 Punkte je 14 Tage, nur bei belegter Änderung | AUTOMATISCH GEPRÜFT | app/modules/src/gewichtung.mjs | LE „Gewichtung“ | bestanden | gering |
| K11.3 | Die zwölf Entwicklungsfragen | zehn Fragen in der Tabelle, dazu Übertrag ins Match und Übungen mit Verbesserungen | AUTOMATISCH GEPRÜFT | app/modules/src/entwicklung.mjs | LD | bestanden | gering |
| K11.4 | Keine Ursache behaupten | Text sagt, dass es eine Beobachtung ist | AUTOMATISCH GEPRÜFT | app/modules/src/entwicklung.mjs | LD | bestanden | gering |
| K11.5 | Start 60/25/15, Verschiebung in beide Richtungen | so umgesetzt | AUTOMATISCH GEPRÜFT | app/modules/src/gewichtung.mjs | LE | bestanden | gering |
| K11.6 | Angeheftete, laufende und erledigte Aufgaben bleiben | bleiben | AUTOMATISCH GEPRÜFT | app/modules/src/training-plan-dynamik.mjs | LE „Neue Anteile“ | bestanden | gering |
| K11.7 | Gewichtung, Begründung und Daten jederzeit einsehbar, selbst festlegbar | Bereich „Trainingsanteile“ | AUTOMATISCH GEPRÜFT | app/modules/src/gewichtung.mjs | UI Leistung „Anteile ändern“ | bestanden | gering |

### Paket 12 Leistungscenter

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K12.1 | Elf Angaben auf der Hauptübersicht | sieben Kacheln, Schwerpunkt, nächste Aufgabe, Entwicklung, Datenlage | AUTOMATISCH GEPRÜFT | app/web/leistung-ansicht.mjs, leistung-daten.mjs | LD; UI Leistung | bestanden | gering |
| K12.2 | Zehn Detailansichten | zehn Bereiche. Trefferbild ist verlinkt, Konstanz steht unter Scoring | AUTOMATISCH GEPRÜFT | app/web/leistung-ansicht.mjs, leistung-daten.mjs | LD; UI Leistung | bestanden | gering |
| K12.3 | Sechs Zeiträume, gleich lange Vergleiche, Datenmenge sichtbar | ja | AUTOMATISCH GEPRÜFT | app/web/leistung-ansicht.mjs, leistung-daten.mjs | LD „Zeiträume“ | bestanden | gering |
| K12.4 | Zu wenige Daten: Hinweis statt Bewertung | ja | AUTOMATISCH GEPRÜFT | app/web/leistung-ansicht.mjs, leistung-daten.mjs | LD „Leerer Bestand“; UI Leistung | bestanden | gering |
| K12.5 | Von der Kennzahl zu den Würfen | „Ansehen“, darunter Einheiten mit „Würfe ansehen“ | AUTOMATISCH GEPRÜFT | app/web/leistung-ansicht.mjs, leistung-daten.mjs | UI Leistung | bestanden | gering |
| K12.6 | Kein unnötiger Menüpunkt | bestehende Seite erweitert | AUTOMATISCH GEPRÜFT | app/web/leistung-ansicht.mjs, leistung-daten.mjs | navigation | bestanden | gering |

### Gesamtauftrag

| Nr. | Anforderung | Tatsächliches Verhalten | Status | Dateien | Prüfung | Ergebnis | Risiko |
|---|---|---|---|---|---|---|---|
| K13.1 | Ausgangszustand geprüft und gesichert | Bundle und Zweig bei `2aeef2b` | AUTOMATISCH GEPRÜFT | docs/ | `git bundle verify` | bestanden | gering |
| K13.2 | Bestehende Prüfungen erhalten | keine entfernt, geänderte sind in `V2-ABNAHME.md` begründet | AUTOMATISCH GEPRÜFT | docs/ | Mindestzahlen in `pruefstand.json` | bestanden | gering |
| K13.3 | Vollständige Benutzerwege in der echten Oberfläche | durchgespielt, in Chrome mit echtem App-Server | AUTOMATISCH GEPRÜFT | – | UI Benutzerwege | bestanden | mittel, nicht an echten Monitoren |
| K13.4 | Visuelle Prüfung in mehreren Größen | 23 Ansichten in sechs Größen, simuliert | AUTOMATISCH GEPRÜFT | app/web/style.css | UI „Alle Seiten in fünf Größen“ | bestanden | mittel |
| K13.5 | Geschwindigkeit verglichen | Messung vorher und nachher | AUTOMATISCH GEPRÜFT | docs/ | `15-LEISTUNGSBERICHT.md` | bestanden | gering |
| K13.6 | Handbuch vollständig aktualisiert | 21 Kapitel, 18 Bilder | AUTOMATISCH GEPRÜFT | app/web/handbuch-inhalt.mjs | handbuch | bestanden | gering |
| K13.7 | Lokale Testversion gebaut und gestartet | siehe Testbericht | AUTOMATISCH GEPRÜFT | tools/release/lib/testfassung.mjs, desktop/src/testversion.mjs | echter Start beim Bau | bestanden | gering |
| K13.8 | Echte Installation und Daten unberührt | eigene Ports, eigener Datenordner | AUTOMATISCH GEPRÜFT | tools/release/lib/testfassung.mjs, desktop/src/testversion.mjs | testversion, entwicklungsstart | bestanden | gering |
| K13.9 | Praxistest am Board | nicht ausgeführt auf diesem Stand | MANUELLE HARDWAREPRÜFUNG OFFEN | app/web/praxistest.mjs | Checkliste | nicht ausgeführt | **hoch** |

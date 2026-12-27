# Arbeitsstand Masterauftrag vom 27.12.2026

Auftragstext: `D:\Darts\Uebergabe\BullseyeClub-2.0_2026-12-27\01-URSPRUENGLICHER-AUFTRAG.md`. Zweig `v2-entwicklung`, nur lokal. Kein Push, kein Merge, kein Release, kein Tag.

## Ausgangszustand

- Commit `2aeef2b`, Version 1.18.13, Arbeitsordner sauber, 1.920 Prüfungen bestanden, 1 übersprungen, 60 s.
- Sicherung: `D:\Darts\BullseyeClub-Sicherung-2aeef2b-vor-Masterauftrag.bundle` (geprüft mit `git bundle verify`) und Zweig `sicherung/vor-masterauftrag`. Die ältere Sicherung `BullseyeClub-backup-7ced560.bundle` bleibt unberührt.
- Zurück zum Ausgangszustand: `git switch -c zurueck sicherung/vor-masterauftrag`. Ohne das Projekt: `git clone "D:\Darts\BullseyeClub-Sicherung-2aeef2b-vor-Masterauftrag.bundle" BullseyeClub-alt`, dort `git switch sicherung/vor-masterauftrag` oder `git checkout 2aeef2b`.

## Pakete

| Paket | Status |
|---|---|
| 1 Wurfzuordnung nach Ausfällen | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN |
| 2 Direkte Wurfkorrektur | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN |
| 3 Verlässliche Statistik | AUTOMATISCH GEPRÜFT |
| 4 Spielvorbereitung | AUTOMATISCH GEPRÜFT |
| 5 Trainingscoach aus dem Trefferbild | AUTOMATISCH GEPRÜFT |
| Benutzerwege in der echten Oberfläche | AUTOMATISCH GEPRÜFT |
| 6 Außenwürfe vollständig | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN |
| 7 Trefferkarte und räumliche Analyse | AUTOMATISCH GEPRÜFT |
| 8 Highscoring | AUTOMATISCH GEPRÜFT |
| 9 Doppeltraining | AUTOMATISCH GEPRÜFT |
| 10 Verlorene Darts im 501 | AUTOMATISCH GEPRÜFT |
| 11 Lernender Trainingsplan | AUTOMATISCH GEPRÜFT |
| 12 Leistungsdashboard | AUTOMATISCH GEPRÜFT |
| Gesamtprüfung, Bilder, Leistung | AUTOMATISCH GEPRÜFT, MANUELLE HARDWAREPRÜFUNG OFFEN |
| Handbuch und Unterlagen | UMGESETZT |
| Testversion und Prüfpaket | siehe `V2-STATUS.md` und Ordner `D:\Darts\Uebergabe` |

## Paket 1

Beide Vermutungen wurden am alten Code nachgestellt und bestätigt. Beim Nachstellen fielen zwei weitere Fehler auf.

1. Gleiche Felder galten als dieselben Darts. Warf Ben nach einem Ausfall dieselbe Aufnahme wie Anna, fiel sie ohne Frage weg. Das galt auch nach einem Neustart von BullseyeClub.
2. In Übungen gab es keinen Abgleich mit der Handeingabe. Ein im Ausfall eingetragener Dart zählte nach der Meldung doppelt.
3. Ein von Hand eingetragener Fehlwurf verdrängte den gemeldeten Treffer ohne Frage.
4. Korrekturen in Autodarts an Darts, die per Klärung nachgetragen wurden, gingen verloren.

Lösung in `app/web/wurf-eingang.mjs`: Als schon gewertet gilt ein Dart nur mit Beleg, also gleiche Stelle am Board (höchstens 3 mm) oder Handeingabe seit Beginn dieses Ausfalls. Sonst wird gefragt. Neu gespeichert werden `brett` (letzte gemeldete Darts) und `alias` (zweite Kennungen), beide optional. Ältere Stände bleiben lesbar.

Prüfungen: `app/tests/wurf-ausfall.test.mjs` (AD01 bis AD24, alle Spielarten, 150 zufällige Abende mit bekannter Wahrheit), Oberfläche „Gleiche Aufnahme von Anna und Ben“.

Grenzen der Schnittstelle: Autodarts zeigt nur, was gerade steckt. Aufnahmen, die im Ausfall geworfen und gezogen wurden, meldet es nicht nach. Trägt jemand im Ausfall eine ganze Aufnahme von Hand ein und steckt danach eine gleiche, nicht eingetragene Aufnahme des Gegners, hält die App sie für die eingetragene.

## Paket 2

Neu: `app/web/zugfolge.mjs` (rechnet eine Änderung so nach, dass jede Aufnahme ihren Werfer behält), `app/web/korrektur.mjs` (Vorschau und Folgen), Dialog `#korrektur` in `app.mjs`. Beim Prüfen gefunden: Die alte Liste änderte sofort und spielte einfach neu ab. Wurde dadurch der zweite Dart zum Überwurf, bekam der Gegner den dritten. Das ist behoben, auch für Korrekturen, die Autodarts meldet.

- Eine Änderung, die ein schon begonnenes nächstes Leg ungültig macht, wird abgelehnt.
- Passt die gemessene Stelle nicht zum neuen Feld (mehr als 5 mm daneben), bleibt sie als „unpassend“ in der Partie, zählt aber in keiner Auswertung. Im Wurfarchiv wird sie entfernt.
- Prüfungen: `app/tests/korrektur.test.mjs` (15 Fälle, davon 400 zufällige Partien), drei Fälle in der Oberfläche.

## Paket 3

Geänderte Berechnungsgrundlagen gegenüber 1.18.13:

| Stelle | Früher | Jetzt |
|---|---|---|
| Übung und Match (`uebungGegenMatch`) | Match zählte auch Darts bei passendem Rest ohne Ziel | nur Darts mit vorher bekanntem Ziel, Finishchancen getrennt unter `chancen` |
| Fehlwurf-Analyse, Doppel-Diagramm, nächster Schritt, Wochenziele (`analyzeMisses`) | passender Rest galt als Versuch auf das Doppel | nur bestätigte Zielversuche, Finishchancen unter `chancen` und `nurChancen` |
| Doppelmatrix | Finishchancen nur mit Double-Out | auch mit Master-Out, wenn das Doppel beendet. Straight-Out bleibt außen vor, dort führen mehrere Felder zum Ende |

Folge: Wer im Match nie ein Ziel erfasst hat, sieht dort „Keine bestätigten Zielversuche“ statt einer Quote. Alte Partien bleiben lesbar und liefern Finishchancen und Feldtreffer. Neu im Spiel: „Ich ziele auf D16“ legt das Ziel für den nächsten Dart fest. Zwei Prüfungen, die die alte Regel festschrieben (`miss-analysis`, `alter-bericht-ui`), prüfen jetzt die neue.

## Paket 4

Neu: `app/web/vorbereitung.mjs` (Auswahl, Prüfung, Zusammenfassung, Seite). Die drei Formulare der alten Seite (X01, weitere Spiele, Doppel) standen gleichzeitig da, jedes mit eigenem Startknopf und allen Feldern. Jetzt gibt es eine Auswahl, eine Zusammenfassung und einen Startknopf. Die Startlogik in `app.mjs` und die Feldnamen sind geblieben.

- Die Auswahl liegt je Profil im Speicher der App. Neue Spielvorgaben (`matchDefaults`) ersetzen die Regeln, nicht die Mitspieler.
- Neu möglich: wer das erste Leg beginnt. Die Anwurfregel für weitere Legs steht unter „Weitere Einstellungen“.
- Beim Prüfen gefunden und behoben: Profile dürfen 80 Zeichen lange Namen haben, X01 und Doppel brachen ab 41 Zeichen mit einer Fehlermeldung ab. Der Name wird im Spiel jetzt gekürzt.
- Computer spielen im Doppel weiterhin nicht mit (Abschnitt 24).
- Prüfungen: `app/tests/vorbereitung.test.mjs` (12), zwei Fälle in der Oberfläche, einer davon nur mit der Tastatur. Der Rundgang `web-ui-smoke` erwartete die Computerfelder auch beim Spiel mit Freunden. Das widerspricht dem Auftrag, er prüft jetzt beides.

## Paket 5: Trainingscoach aus dem Trefferbild

Neu: `app/modules/src/trefferbild-auftrag.mjs` (reine Rechnung), Anbindung in `app.mjs`, Anzeige in `coach-ansicht.mjs`, Speicher `trainingsauftraege` und `dartwechsel` je Profil in der normalen Datenbank und damit in jeder Vollsicherung.

- Befund je Ziel: eng und versetzt (Kennzahl Abstand der Gruppenmitte), weit verteilt (Kennzahl Streuung), beides ohne klaren Vorrang (Zusatzmessung), widersprüchlich, unauffällig, zu wenig Daten mit genauer Zahl der fehlenden Würfe und Tage.
- Grenzen: 30 Positionen, drei verschiedene Kalendertage mit je mindestens 9 Darts, bekannte und gleiche Kalibrierung, gleiches Dart-Setup, bestätigter Schwerpunkt nach den bestehenden Regeln. Ohne eigenes Ziel oder belegten Rückgang entsteht wie bisher kein Schwerpunkt; die Übungskarte sagt das.
- Ein Auftrag läuft je Spieler. Er speichert Beobachtung, Ausgangswerte, Einheiten, Kalibrierung, Setup und Kontrolltermin (14 Tage, am nächsten Trainingstag). „Verbessert“ steht nur da, wenn die bestehende Trendregel erfüllt ist (je fünf Trainingstage vorher und nachher).
- Kontrolle ohne belegten Fortschritt zweimal hintereinander: Der Plan nimmt die vorhandene andere Übung zum selben Ziel. Angeheftete, laufende und erledigte Aufgaben bleiben.
- Korrigierte Würfe ändern auch den Ausgangswert, solange die ursprünglichen Einheiten vorhanden sind.
- Entscheidung zum Dart-Setup: Würfe tragen kein Setup. Unter „Dart-Setups“ gibt es deshalb „Damit werfe ich jetzt“. Ohne diese Angabe kann die App einen Wechsel nicht erkennen.
- Entfernt: Hinweise der Fehlwurf-Analyse auf Stand, Griff, Kraft und Ablauf. Dafür gibt es keine Messung.
- Mitbehoben: riesiger Text unter der Trefferkarte im Training, Beschriftung „MISS“ über der 3, Trefferkarte und Coach ohne die letzte Aufnahme direkt nach dem Speichern, „1 Tage“.
- Prüfungen: 24 neue Modultests (Testprofile T01 bis T24 und Abnahmekriterien), ein Ablauf in der echten Oberfläche mit 30 simulierten Darts, Neustart, zweitem Profil und Rücksicherung. Alle Gruppen zusammen 2.028 bestanden, 1 übersprungen.
- Offen: Verhalten mit echten Würfen über mehrere Wochen (MANUELLE HARDWAREPRÜFUNG OFFEN).

## Praxistest vom 27.12.2026 (echtes Board, Stand 53b4aa2)

75 Darts, 27 Aufnahmen, urteil „auffällig“. Gemeldet waren 2 fehlende Darts.

- **Fehlalarm:** Spieler 1 hatte 9 Rest und überwarf mit S17. Zwei weitere Darts dieser Aufnahme zählen nach den Regeln nicht. Die Auswertung erkennt das jetzt.
- **Echter Fehler, vom Test nicht gemeldet:** Nach dem Neustart sieht Autodarts die noch steckenden Darts nicht mehr. BullseyeClub schlug vor, die „fehlenden“ Darts einzutragen, und verschwieg, dass Autodarts S15 und S14 schon gemeldet hatte. Beide stehen im Spiel zweimal, für Spieler 1 und danach für Spieler 2. Dass es dieselben Darts waren, ist aus Reihenfolge und Zeit geschlossen, nicht bewiesen. Jetzt steht „Aufnahme geht weiter“ oben, die gemeldeten Darts sind sichtbar, und vor dem Doppelzählen wird gewarnt.
- **Bestätigt:** steckende Darts, dreimal dasselbe Feld, daneben, überworfen, gewonnen, Neustart der App mitten in der Aufnahme, Ausfall von Autodarts. Kein Feld wich von Autodarts ab. Autodarts meldet vor fast jedem Wurf kurz „takeoutInProgress“; das beendet keine Aufnahme.
- **Offen:** Der Schritt „In Autodarts korrigiert“ wurde übersprungen. Der Test lief auf dem Stand vor Paket 1. Beides braucht einen neuen Lauf.
- Prüfungen: `app/tests/praxistest-board.test.mjs`, ein Fall in der Oberfläche.

## Entscheidungen

- Der Prüfstand `Stand` liegt jetzt in `app/tests/wurf-stand.mjs`, damit beide Testdateien ihn nutzen. Kein bestehender Fall wurde geändert.
- Das simulierte Board der Oberflächenprüfung meldet zu jedem Feld eine Position, wie das echte.

## Paket 6

Vorher ging der Außensektor verloren: Aus „M20“ mit eigenem Außenbereich wurde nur MISS, der reine Name „M20“ galt als unlesbar. Weitere bestätigte Fehler: Stellen weiter als das Doppelte des Boardradius landeten nahe am Bull. Darts nach einem Überwerfen führten dazu, dass eine ganze Partie in der Statistik ihre Positionen verlor. Trefferkarte und Bildexport schnitten Darts ab 205 mm ab. Die Karte im Training zeigte 30 Punkte, nannte aber alle.

- `app/modules/src/aussenwurf.mjs`: Sektor von Autodarts, sonst aus der Position. Bei Widerspruch gibt es keinen Sektor, der Dart zählt trotzdem. Toleranz an der Sektorgrenze 5 mm.
- Quelle, Wurfeingang und Archiv führen `sektor`, `abpraller` und `nr` (Nummer des Darts in der Einheit). Alte Zeilen ohne diese Felder bleiben lesbar.
- Im Spiel steht M20 statt MISS, sobald der Sektor bekannt ist. Übung und Trefferkarte zeigen die Vollständigkeit.
- Praxistest: neuer Schritt „Drei Außenwürfe mit Sektor“. Die Ergebnisdatei nennt je Außenwurf Meldung, Position, abgeleiteten Sektor, Anzeige und ob er gespeichert ist.
- Offen: Wie Autodarts Desktop einen Außenwurf benennt, ist am echten Board noch nicht belegt. Belegt ist nur, dass 15 echte Fehlwürfe alle eine Position hatten.

## Paket 7

- `app/modules/src/trefferkarte.mjs` rechnet, `app/web/trefferkarte-ansicht.mjs` zeichnet. Seite „Trefferbild“ mit sieben Ansichten.
- Alle Zahlen gelten für dieselbe Auswahl wie das Bild. Gezeichnet werden höchstens 1.500 Punkte, der Export enthält jeden.
- Künstlicher Spieler für Tests, Bilder und Prüfpaket: `app/tests/kuenstlich.mjs`.
- Prüfungen: `modules/tests/trefferkarte.test.mjs`, `tests/aussenwurf.test.mjs`, `desktop/test/ui/karte.test.mjs`.

## Pakete 8 bis 12

Vorhanden und weiterverwendet: High Score, 100 Darts auf 20 und 19, Zielfeld-Training, Konstanz, Mindestpunkte, Trainingsprogramm mit automatischer Anpassung, Finish-Zählung, Trefferkarte. Acht der zehn gewünschten Übungsformen gab es schon. Neu ist nur „20 gegen 19“ mit Wechsel je Aufnahme oder je Dart.

- **Scoring** (`scoring.mjs`): Kennzahlen je Aufnahme, getrennt nach Match vor dem Finishbereich und freien Übungen. Quoten auf eine Zahl nur mit bekanntem Ziel. Der Zielvergleich braucht je Ziel 5 Einheiten und 90 Darts aus 56 Tagen mit demselben Dart-Setup, 3 Punkte Abstand und eine Zufallsprüfung über ganze Einheiten. Sonst schlägt die App einen weiteren Test vor.
- **Doppel** (`doppel-analyse.mjs`): Jeder Versuch steht in genau einer Klasse. Links und rechts gelten so, wie man vor der Scheibe steht. Der Abstand in Millimetern ändert die Trefferquote nie.
- **Spielphasen** (`spielphasen.mjs`): nur 501 mit Double-Out. Der Finishbereich folgt den echten Checkoutwegen, 169, 168, 166, 165, 163, 162 und 159 gehören nicht dazu. Eine nicht erreichte Phase bekommt keinen Wert.
- **Trainingsanteile** (`gewichtung.mjs`): Start 60/25/15 für das Profil, das beim ersten Start aktiv ist. Weitere Profile legen eigene Anteile fest oder trainieren wie bisher. Verschiebung höchstens 5 Punkte je 14 Tage, nur bei belegter Änderung, höchstens 20 Punkte vom Startwert, jeder Bereich mindestens 10 %. Geprüft wird nach jeder Einheit und jedem Match. Angeheftete, laufende und erledigte Aufgaben bleiben.
- **Entwicklung** (`entwicklung.mjs`): zehn feste Fragen, gleich lange Zeiträume, mindestens fünf Einheiten je Zeitraum. Dazu Übertrag vom Training ins Match und welche Übungen mit Verbesserungen einhergingen. Nie als Ursache formuliert.
- **Leistungscenter** (`leistung-ansicht.mjs`, `leistung-daten.mjs`): kein neuer Menüpunkt. Zehn Bereiche, sechs Zeiträume. Die bisherigen Inhalte der Seite stehen darunter im aufklappbaren Teil.
- **Speicher:** neue Felder `trainingsgewichte` und `scoringziel` je Profil. Alte Stände ohne diese Felder bleiben gültig, die Vollsicherung prüft beide.
- Prüfungen: `modules/tests/leistung.test.mjs`, `tests/leistung-daten.test.mjs`, `tests/gesamt-uebereinstimmung.test.mjs`, `desktop/test/ui/leistung.test.mjs`.
- Offen: Alle Zahlen stammen von einem künstlichen Spieler. Ob die Schwellen zu echten Trainingsdaten passen, zeigt erst der Alltag.

## Gesamtprüfung und Selbstkontrolle

Gefunden und behoben, jeweils mit Prüfung:

- **Trefferbild:** Würfe aus Cricket, anderen Spielen und alten Beständen ohne Einheit fehlten. Eigene Quelle „Andere Spiele und freie Würfe“. Die Ansicht blieb nach dem Laden des Archivs stehen, wenn ein Auswahlfeld den Fokus hatte.
- **Speichern einer Einheit:** 4,6 s bei 7.491 Würfen, vor dem Auftrag 2,4 s. Ursache war der Zufallsvergleich der Streuung, der für jede Auswertung neu lief. Jetzt schneller gerechnet und für gleiche Würfe gemerkt: 0,8 s, Ergebnisse identisch.
- **Folgeauftrag:** Nach einer belegten Verbesserung entstand sofort ein neuer Auftrag aus alten Würfen („7 mm links“, obwohl die letzten fünf Tage 2,7 mm zeigten). Jetzt zählt nur, was seit dem letzten Auftrag geworfen wurde.
- **Kalibrierungshinweis:** Beim Zielen auf Doppel meldete die App schon nach drei Darts außen ein Kalibrierungsproblem. Dort sind solche Fehlwürfe normal. Auffällig bleibt ein gemeldetes Feld mit einer Stelle deutlich neben der Scheibe.
- **Vergleich zweier Einheiten:** Vorausgewählt war mitunter eine Einheit mit einem Dart. Jetzt die letzten beiden gleicher Art mit mindestens neun Darts.
- **Kamera-Übergabe:** Lief im Hintergrund schon ein Einlesen, bekam der Aufrufer den Stand von vorher. Deshalb scheiterte eine Prüfung unter Last einmal.
- **Darstellung:** doppelte letzte Aufnahme im Zuschauerfenster, winzige Beschriftungen in Diagrammen, überdeckte Abstandskreise, zu breite Tabellen auf großen Bildschirmen, Termine in der Vergangenheit als „Nächste Einheit“.

Sichtprüfung: 23 Ansichten in 1366×768, 1920×1080, 2560×1440, 3840×2160, dazu 1366×768 mit 125 % und 1920×1080 mit 150 %. Alle Größen sind in Chrome simuliert, nicht an echten Monitoren gesehen. Kein Querscrollen. Sehr lange Namen werden bei vier Spielern gekürzt und stehen als Hinweis am Namen.

Leistung gegenüber `2aeef2b`: `V2-LEISTUNG.md`.

## Nächster Schritt

Praxistest von Thomas auf der neuen Testversion, danach Entscheidung über eine Freigabe.

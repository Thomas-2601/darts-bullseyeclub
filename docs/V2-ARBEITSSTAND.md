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
| 8 Highscoring | OFFEN |
| 9 Doppeltraining | OFFEN |
| 10 Verlorene Darts im 501 | OFFEN |
| 11 Lernender Trainingsplan | OFFEN |
| 12 Leistungsdashboard | OFFEN |
| Gesamtprüfung, Bilder, Leistung | OFFEN |
| Handbuch, Testversion, Selbstkontrolle, Prüfpaket | OFFEN |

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

## Nächster Schritt

Paket 8.

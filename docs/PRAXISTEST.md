# Abnahme nach Montage – Thomas
Kein Echtzeit-Auto-Score freigeben, bevor Fehlerverhalten gemessen ist. Diese Testliste ist ein Vorschlag, kein bereits gemessener Nachweis.

## Hardware / Umgebung
Datum, Windows-Version, Browser, Node-Version, Kamera-Modell x3, Auflösung/FPS pro Kamera, Board, Licht, Darts, Kameraabstände und Softwareversion notieren. Rig-Diagnose sichern. Autodarts und eigenes Lab nacheinander (nicht gleichzeitig) testen.

## Kontrollreihe
20 tatsächliche Würfe mit sichtbarer Kontrolle. Z. B. sichere Singles, Double, Triple, Bull, Drahtbereiche, außerhalb des Doppelrings, mindestens ein echter Rückpraller **wenn er natürlich vorkommt**. Nicht absichtlich auf ungeschützte Wand werfen. Nach jedem Dart tatsächliches Feld unabhängig vom Vorschlag feststellen. Tabelle PRAXISTEST-WUERFE.csv nutzen. Eine ungeworfene Bewegung/Entnahme separat als Ereignis erfassen; niemals dafür einen MISS buchen.
- 60 weitere Darts aufs gleiche Ziel erst nach stabilem ersten Check. Gerätedaten und Kalibrierung getrennt dokumentieren.
- Danach identische Vorgehensweise in Autodarts, möglichst gleiche Board-/Kamera-/Lichtbedingungen. Nicht behaupten, es seien dieselben Würfe oder ein synchronisierter Test.

## Kennzahlen pro Reihe
Alle tatsächlichen Würfe als Nenner: korrekter Vorschlag vor Korrektur / tatsächliche Würfe; falscher Vorschlag / tatsächliche Würfe; kein Vorschlag / tatsächliche Würfe. Separate Anzahl unerwünschter Duplikate und Phantomwürfe bei Entnahme; nach Korrektur korrekte Buchungen. Koordinatenabdeckung = brauchbare Positionsmessung / echte Würfe, Position nicht aus Score erraten. Position-Genauigkeit in mm nur mit unabhängiger physischer Referenz bewerten. Median Latenz optional anhand Messzeit, kein geschätzter Wert.
- Rückpraller: kein automatisches MISS aus unverändertem Bild; manuell bestätigen.
- Entnahme: 0 neue Darts, neue leere Referenz erst bestätigt.
- Korrektur: alte strittige Koordinate wird entfernt.
- Unterbrechung: Kamera trennen, aktuelle Daten erhalten, keine Weiterbuchung ohne Neukalibrierung.
- Transfer: gleiche Datei zweimal, kein doppelter Import. Thomas/zweites Profil kontrollieren. Bestehende Matches bleiben unverändert.

## App- und Video-Freigabe
Profilwechsel Thomas/zweiter Spieler, Match gegeneinander speichern, eigene Trainingsdaten, Karriere und Standardregeln getrennt kontrollieren.
Video ab 100 (oder 101), gültige Datei im Zielordner, manuelle Speicherung, verweigerte Ordnerfreigabe, Neustart, Wiedergeben und Vergleich. 
Erst nach echten Ergebnissen Entscheidung treffen, welche Daten noch fehlen und welches System die bessere Erkennung liefert.

## R3 – Live-X01 / Vollbackup
- [ ] App → Eigene Kamera → freies 501 → Einzeldart. Freigabe Dart 1, koppeln, T20 bestätigen: Rest 441.
- [ ] Derselbe Wurf wird nicht erneut gebucht. Bei Undo korrekt manuell ersetzen, alte Event-ID darf nicht wiederverwendet werden.
- [ ] Vor Bestätigung manuell einen anderen Dart buchen / Spiel verlassen / Undo: verspätete Meldung darf den Spielstand nicht verändern.
- [ ] Echter MISS nach Rückpraller: Rest unverändert, Dartanzahl +1.
- [ ] Bust und Finish: korrekte ganze Aufnahme / Leg-Regeln. Beim CPU-Zug darf keine Live-Freigabe erscheinen.
- [ ] App- oder Kamera-Tab schließen oder Server neu starten; bereits gespeicherte Punkte bleiben, offene Anfrage läuft ab. Browser-Kamera-Sitzung vor Schließen separat sichern.
- [ ] Vollbackup in unbenutztem Browser prüfen und wiederherstellen (Profile, Einstellungen, X01, Trainings, Kamera-Sitzungen, aktive Einheit). Bei bestehenden Daten Wiederherstellung ablehnen. Original und Datei behalten.

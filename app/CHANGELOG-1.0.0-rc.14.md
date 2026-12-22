# 1.0.0-rc.14 – Langzeit-Messlabor und CPU-Zielstärke
- Engine 0.14.0-interim unverändert integriert, App auf RC13/14 weitergeführt.
- Separater Replay-Tag für experimentelle fein kalibrierte 501-Zielstärke, alte Tags weiterhin geprüft.
- Langzeit-Messlabor: 4/8/12 Wochen, gleiche Hälften, gleiche Setups, 3-Dart-Reihenfolge, Übergänge und gemeinsame gemessene Trefferwolke.
- 1225 Gesamttests bestanden; unabhängige 10.000-Leg-Stichprobe bestanden.
- Keine Veröffentlichung; kein echter Kameratest; Browser fehlt.

## Umbenennung zu BullseyeClub und Farbthemen (Version bleibt 1.0.0-rc.14)
- App-Name in Tab-Titel, Seitenleiste, Hilfe, Web-App-Manifest, Handbuch und README: BullseyeClub. Wortmarke BULLSEYE (Textfarbe) und CLUB (Akzentfarbe), Versionszeile unverändert.
- Neues Logo (Inline-SVG aus Ringen, Bull und Dart) und Favicon. Die Icons sind aus dem Favicon neu erzeugt.
- Fünf Farbthemen: Clubhouse Grün (Standard), Pub Rot, Navy Blau, Holz & Gold, Clean Hell. Auswahl unter Einstellungen > Darstellung, gespeichert im Browser (localStorage, Schlüssel bullseyeclub.palette), ohne Neuladen umschaltbar.
- Alle Farben der Oberfläche kommen aus Themenvariablen (--bg, --surface, --accent, --on-accent, --text, --muted, --line). Feste Farben stehen nur noch in den Themendefinitionen.
- Das alte Hell-Design (Umschalter) setzt jetzt das Thema Clean Hell.
- Die internen Kennungen (Speicherschlüssel, Paketname) sind unverändert, damit bestehende Daten erhalten bleiben. Der Download der Vollsicherung heißt jetzt bullseyeclub-vollbackup.json; das Einlesen ist vom Dateinamen unabhängig.

## AP01/AP07: Doppelte Kennungen und Speicher-voll (Paket 0.27.1)
- Beim Start wird geprüft, ob Matches, Wettbewerbe, Trainingssitzungen oder Akademie-Antworten doppelte Kennungen haben. Dann erscheint eine schließbare Warnung. Die Daten werden nicht verändert und der Start nicht blockiert.
- Im echten Browser geprüft: Ist der Speicher voll, erscheint der Hinweis „Speicher voll“, und nach dem Neuladen bleibt der alte Stand erhalten.

## AP05: Startkacheln für alle Trainingsübungen (Paket 0.27.1)
- Jede der 35 Übungen ist über das Trainingscenter startbar. Übungen ohne Gruppe stehen unter „Weitere Übungen“.

## AP04–AP07: Liga, Plan-Schritt, zweiter Tab, Responsive (Paket 0.27.1)
- Eigenständige Liga im Turniere-Bereich: Spielplan, Ergebnis-Eintrag, Tabelle. Doppelte Paarungen werden abgelehnt.
- Beim Start einer Übung, die im Trainingsplan offen ist, wird der Plan-Schritt angeboten und verknüpft.
- Änderung in einem zweiten Tab wird gemeldet und nicht überschrieben (Test).
- Handy-Breite (390 px): keine Seite mit waagerechtem Überlauf.

## AP04/AP06: Teamliga und Referenzvergleich (Paket 0.27.1)
- Liga kann als Teamliga angelegt werden (Teams mit 1 bis 4 Spielern).
- Leistungscenter zeigt den Vergleich mit den 90 Tagen davor: 3-Dart-Average ±3, First 9 ±3, Checkout-Quote ±5 Punkte. Zu kleine Stichproben (unter 30 Darts) erhalten kein Urteil.

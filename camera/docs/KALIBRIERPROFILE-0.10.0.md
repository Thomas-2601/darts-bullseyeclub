# Camera Lab 0.10.0-alpha – Wiederverwendbare Einrichtung
Stand: 21.12.2026.

## Kalibrierung einmal speichern
1. Windows-Starter, Gerätecheck, Camera Lab. Board-ID vor der Kalibrierung im Abschnitt 2 festlegen, z. B. „home-board“. Unterschiedliche Boards getrennt benennen.
2. Pro Kamera volle Kalibrierung (7 Punkte) und „Innengeometrie prüfen“ (4 unabhängige Punkte) erfolgreich durchführen.
3. Pro Kamera „Kalibrierung merken“ drücken. Dasselbe Gerät/Board ersetzt dieses Profil ausdrücklich. Maximal 24 Profile, begrenzte lokale Speicherung. Keine Bilder, keine serverseitige Speicherung, kein Profilupload.
4. Nach Neuverbindung oder Neustart: Kamera auswählen, verbinden, gleiche Board-ID eingeben, „Profil laden & prüfen“. Nicht automatisch wechseln. Die ursprünglichen 7 Klicks werden verwendet, um Modell neu zu berechnen; alte Prüfung wird ebenfalls nachgerechnet. Kein Vertrauen in gespeicherte fertige Matrix.
5. Nun vier tatsächliche Triple-Außenring-Kanten mittig T20/T6/T3/T11 auf frischem leerem Kamerabild anklicken. Keine Kontur eingeblendet. Abweichung maximal 3 mm je Punkt. Bei Fehler Kalibrierung deaktiviert und alter Punktbestand im aktuellen UI verworfen. Profil bleibt gespeichert; vollständige Neukalibrierung oder erneute tatsächliche Prüfung erforderlich.
6. Bei jeder Kamera müssen die Prüfungen passen. Nach Bewegung von Kamera, Board, Zoom oder mechanischer Veränderung neue vollständige Kalibrierung. Die vier Klicks sind keine automatische Bewegungsdetektion, keine Linsenverzeichnungskorrektur und kein unabhängiger Genauigkeitsnachweis.
7. „Profil vergessen“ löscht gespeicherten Eintrag der verbundenen Kamera und gewählten Board-ID. „Alle lokalen Kalibrierprofile löschen“ löscht nur diese Lab-Profile; aktuelle im Arbeitsspeicher gültige Kalibrierungen bleiben bis Trennung erhalten. Nicht während laufender Sitzung.

## Datenschutz und Speichergrenzen
- Browser-localStorage enthält Geräte-ID als lokalen Zuordnungsschlüssel, Board-ID, Datum, Bildgröße und Koordinaten der 7+4 Klicks. Keine Bilddaten; Geräte-ID nicht im Standarddiagnose-/Messsitzungs-/Lernbild-/Videoexport.
- Profile sind je Browser und lokaler Origin (Port 8091 bzw. 8092 getrennt), kein geräteübergreifender Sync. Wenn Browser Geräte-ID ändert oder Speicher löscht: Profil nicht wiederverwendbar. Bei beschädigtem Speicher wird nicht still überschrieben; gezielt „Alle lokalen Kalibrierprofile löschen“ nutzen, wenn keine Profile mehr benötigt werden.
- Speichergrenzen, ungültige Daten und Quota-Fehler werden abgelehnt. Keine kryptografische Manipulationsresistenz, keine sichere Identifizierung physischer Geräte über Browser-ID hinaus.
- Kalibrier-ID bleibt pro Einrichtung neu, um alte und neue Messsessions nicht fälschlich als identische Kalibrierung zu behandeln.

## Videoordner nach Neustart
Im Videoabschnitt Ordner auswählen und ausdrücklich „Ordner dauerhaft merken“. Browser speichert den erhaltenen DirectoryHandle in IndexedDB. Beim Neustart wird allein dieser Handle geladen – kein Permission-Prompt, keine automatische Aufzeichnung und kein Schreibzugriff. „Gemerkten Ordner freigeben“ führt aus einem Benutzerclick die readwrite-Berechtigungsanfrage aus. Nur Ergebnis granted aktiviert den Ordner. Bei Ablehnung erneut wählen oder manuell herunter laden. „Ordner lösen / vergessen“ verwirft aktive und gespeicherte Referenz, löscht keine Videodateien, widerruft nicht die Browser-Site-Berechtigungen. Bei Fehler wird die Unsicherheit sichtbar.
- Native Ordnerhandle-Persistenz ist vom Browser abhängig. Browser ohne Unterstützung: bisheriger manueller Download / Zielordnerwahl, soweit unterstützt.
- Kategorie-Ordner, Videothek, Score-Overlay, automatische Videoaufzeichnung beim Appstart sind nicht Bestandteil dieses Pakets.

## Testbericht
139/139 Node-Tests (128 vorher, 11 neu: 7 Kalibrierprofil, 3 Ordner-/Transaktions-/Berechtigungsfälle, 1 Video-UI-Ordnerwiederherstellung). Bestehender simulierter UI-Test erweitert: 2 Profile sichern, Streams stoppen, wiederverbinden, neue Bildqualität messen, Profil laden, falsche Klicks abweisen, mit richtigen Klicks freigeben, geänderte Board-ID blockiert. Der erste erweiterte UI-Test erwartete irrtümlich die alte Qualitätsmessung nach einer erneuten Verbindung; geändert auf tatsächlich erneute Qualitätsmessung vor Wiederverwendung. Keine Tests entfernt.
- IndexedDB und Media APIs simuliert. Kein physischer Kamera-, echter Browser-, Windows- oder Native DirectoryHandle-Test. Keine Veröffentlichung und keine Änderung an Claude.

# Freiwillige Lerndaten und lokale Auswertung – 0.6.0-alpha (21.12.2026)

Ziel: Nach realer Montage verständliche Fehlerfälle sammeln. Kein trainiertes KI-Modell, keine automatische Wertung.

## Ablauf nach Montage
1. Windows-Starter öffnen, Kameras kalibrieren, Innengeometrie prüfen.
2. Entscheide ausdrücklich vor Start, ob die Sitzung Lernbilder anbieten darf.
3. Je Dart Erkennung starten und tatsächliches Feld kontrollieren. Für interessante Fälle (korrekt, falsch, kein Vorschlag, Schatten/Überlagerung) „Diesen Scan als Bildbeispiel merken“ auswählen.
4. Bestätigen mit kontrolliertem Trefferfeld oder verwerfen ohne tatsächliches Label. Veraltete Scans, die aufgrund einer späteren Boardänderung nicht bestätigt werden, bleiben ebenfalls ohne Label, falls markiert.
5. Sammlung separat lokal exportieren. Diagnose und Messsitzung bleiben bildfrei. Beispiele auch mit Unklarheiten sammeln, nicht bloß gute Ergebnisse. Falls Datensatz voll, sichern, dann ausdrücklich leeren.
6. Nur Dateien weitergeben, die du selbst geprüft hast. Der rechteckige Board-Ausschnitt kann Umgebung, Personen/Bildteile oder private Inhalte zeigen. Es gibt keine automatische Verpixelung. Keine Kamera-Zugangsdaten oder Bildschirm-/Audioaufzeichnung im Paket.
7. Keine automatisch gesendete Datei. Laden erfolgt nur über Browser-Download. Bereits gespeicherte Dateien kann das Lab nicht löschen; selbst im Downloadordner verwalten.

## Datenvertrag
schema darts-tracker.learning-evidence.v1
- rawBytes (Summe der tatsächlichen 8-Bit-Pixel, nicht Base64-Zeichen)
- examples: sessionId (interne zufällige Sitzungskennung), scanId, at, mode, disposition, actual (nur akzeptierte, bestätigte Felder), eventId, source (operator-camera / synthetic-fixture), original (nur Status/Feld/Grund), labelHistory, cameras.
- cameras: Ordinal-ID, kopierte Kalibrierung, crop x/y/width/height in ursprünglichem Bild, frames empty/before/after/settled als Base64 kodierte Zeilen-major-Graustufenbytes (kein JPEG). Keine Geräteserials oder Gerätenamen, keine Zielpositionen erfunden.
- Limit 20 Beispiele und 24 MiB Rohbilddaten über Sammlung; kein stilles Überschreiben. Keine dauerhafte Browser-Speicherung der Bilder. Opt-in vor Sitzung und explizite Markierung je Beispiel. Im laufenden Arbeitsspeicher verknüpfte Korrekturen aktualisieren vorhandene Labels mit Historie; bereits exportierte Kopien unverändert.

## Wiederanalyse
node tools/evidence-replay.mjs DATEI.json --compare

CLI vergleicht dieselben zugeschnittenen Bilder in bisherigem und experimentellem Modus und enthält zusätzlich den Modus der Aufnahme. Das ist eine Ausschnitt-Reanalyse, kein exakter Replay des Vollbilds (der Ausschnitt verändert Bildflächenverhältnisse und möglicherweise Schaftlängen). Referenzlabel ist manuell bestätigt, keine unabhängige physische Messung. Unlabelled/discarded/stale Fälle werden nicht als falsch oder richtig gezählt; keine Trefferquote aus selektiver Datensammlung als allgemeine Modellgenauigkeit ausgeben. Operator- und synthetische Daten getrennt ausweisen. Keine Ausführung von Code aus JSON. Rekonstruktion des Kalibriermodells auf verschobenen Pixelkoordinaten, keine künstliche Ergänzung außerhalb des Ausschnitts.

## Gemessene Softwaretests
94/94 automatisierte Tests mit Node. Neun neue Modul-Tests, erweiterter simulierter UI-/Medientest mit Opt-in, Speichern, Export, Löschen. CLI-Vergleich tatsächlich auf vier synthetischen Beispielen (drei bekannte Labels, ein unlabelled) ausgeführt, Ergebnis out/evidence-replay-fixture-0.6.0.json:
- Standard: 1 richtiger Vorschlag aus 3 gelabelten Fällen; 2 ohne eindeutigen Vorschlag.
- Experimentell: 2 richtige Vorschläge aus 3 gelabelten Fällen; 1 ohne eindeutigen Vorschlag.
- Null operator-camera-Fälle. Kein Test mit realen Bildern.
- Kein echter Browser-, Windows- oder Kameratest. Erkennungsmodelle unverändert 0.4; keine Änderung an Claude/RC14; keine Autodarts-Verbindung umgesetzt.

Lokale Vorschau: Beispiel-Nr., Kamera-Nr. und Bildrolle auswählen und „Bild lokal ansehen“. Jede gespeicherte Bildrolle lässt sich vor der Weitergabe einzeln prüfen. Das Löschen der Sammlung entfernt auch die aktuelle Vorschau.

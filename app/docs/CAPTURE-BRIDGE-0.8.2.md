# Kamera-Brücke – Integration und Protokoll

## Architektur
Autodarts/anderer Sensor → **noch zu implementierender lokaler Herstelleradapter** → neutrales Journal → Vorschau/Validierung → versionierte Performance-Lab-Sitzungen. Der Tracker verbindet sich in diesem Release nicht mit Autodarts. Die Struktur unten ist ein eigenes Format, nicht das offizielle Autodarts-Protokoll. Kein erfundener API-Endpunkt.

## Journalvertrag (darts-tracker.capture-journal.v1)
Eine Sitzung pro Datei. Benötigt: schema, source (measurement/autodarts; demo nur für Preview-Funktion), boardId, calibrationId, equipmentId, sessionId, coordinates (=board-mm-x-right-y-down), startedAt (ISO mit Zeitzone), events.
Jede Meldung: seq (streng monoton, ab 1 und max. 5000), eventId (eindeutig pro Journal), at (monotoner ISO-Zeitpunkt), type.
- throw: dart mit id (stabile Wurf-ID), visitId, dartNo (1–3), capturedAt, hit (S1–S20/D1–D20/T1–T20/SB/DB/MISS), target (optional), position und targetPosition (optional, tatsächliche kalibrierte mm).
- correct: dart mit bestehenden id/visitId/dartNo/capturedAt, vollständigen neuen Feldwerten und Koordinaten; Zeit des Korrekturereignisses ist at.
- retract: dartId des letzten aktiven Darts. Keine komplette Leerung einer bereits abgeschlossenen Sitzung. IDs dürfen nicht wiederverwendet werden.
- checkpoint: bestätigt aktuellen Stand, schreibt eine neue unveränderliche Revision. Mindestens ein Dart und mindestens eine Änderung seit letzter Revision. Offene Darts sind separat als Journal sichtbar, noch nicht in der Lab-Statistik.

## Wiederaufnahme und Korrekturen
mergeCaptureJournal(existing,batch,{playerId,allowDemo=false}) ist rein. Gibt journal, cursor (= größte bestätigte Sequenz), added, duplicates, snapshots, darts, dirty, corrections, retractions und lastAt zurück.
Bei Wiederaufnahme übermittelt der Herstelleradapter vollständiges Journal oder aufsteigenden Ausschnitt ab cursor+1 (auch überlappender Ausschnitt möglich). Exakt gleiche normalisierte Meldung ist idempotent. Abweichung bei gleicher Sequenz, doppelte Meldungs-ID, Lücken oder fehlende Wurfidentität führen zum Abbruch. Fehlende Meldungen erneut liefern; kein automatischer Netzwerk-Reconnect implementiert.
Die Checkpoint-Snapshots werden aus dem Journal rekonstruiert. Historie enthält alte und neue Revisionen; Auswertungen benutzen nur die neueste Revision. Geometry mismatch wird gespeichert und für räumliche Kennzahlen ausgefiltert. Unbekannte Ziel-/Trefferpositionen sind null; niemals Mittelpunkt eines Segments erfinden.
previewBridgeImport(db,batch,{playerId}) validiert vor Übernahme, führt labHistory zusammen, gibt neues db-Objekt sowie addedSnapshots zurück. Bestehende Spiele, Profile und sonstige Felder bleiben unverändert. Journal wird lokal unter captureJournals gehalten. max. 100 Journale, 10.000 Ereignisse insgesamt und 2 Mio. serialisierte Zeichen; 3000 aktive Darts je Sitzung, insgesamt max. 10.000 Darts inkl. Lab-Revisionen. UI akzeptiert Journaldateien bis 2 MiB. Speicherquota des Browsers kann früher greifen. Vollständiger Export enthält Journal; selektive Wiederherstellung importiert dieses Journal derzeit nicht.
CLI: node tools/bridge-replay.mjs journal.json [prior-canonical-journal.json]. Ausgabe JSON mit cursor, Journal und v2-Snapshots (je einzeln importierbar); exit code 1 bei Fehler. Keine Dateischreiboperation ohne explizite Ausgabeumleitung.

## Nächster Schritt am echten Board
1. Autodarts-Version und verfügbare, erlaubte lokale Schnittstelle anhand offizieller Dokumentation und Gerät bestimmen. Keine privaten Tokens oder Passwörter teilen.
2. Anonymisierte Beispielereignisse von drei Darts, Korrektur, Entfernen, neuer Aufnahme, Verbindungsabbruch und Wiederanmeldung erfassen. Keine Video-/Accountdaten nötig.
3. Stabilen Wurf- und Aufnahmebezug verifizieren; gegebenenfalls Senderadapter braucht dauerhaften Journal-Cursor.
4. Dimension, Einheiten, Winkel, Orientierung und Kalibrierung prüfen. Falls keine realen Koordinaten geliefert werden, ausschließlich Feldtreffer verwenden.
5. Adapter lokal neben dem Kamerarechner starten. Er darf keine unvalidierten Veränderungen an X01 oder Turnieren vornehmen. Erst nach echter Geräteprüfung Live-Transport und Nutzerbestätigung für die Spielintegration ergänzen.

## Langzeittrend
labTrendSeries(history,{playerId,source,boardId,calibrationId,equipmentId,target,limit=20}) liefert points und comparison. Neueste Revision einer Sitzung, nach Startzeit sortiert. Max. 2–100 Sitzungen; Demo ausgeschlossen. Fenster: letzte drei Sitzungen gegen vorherige drei (je min. 20 Zielwürfe und ohne zeitliche Überschneidung). Quoten aus Summen, nicht aus ungewichteten Sitzungsprozenten. Abstand nur bei je min. 20 validen Zielpunktmessungen und identischem expliziten Zielpunkt über alle sechs Sitzungen. Wilson-Intervalle in Prozent je Sitzung im Modul; in UI nicht angezeigt. Keine statistische Signifikanz oder Ursache behauptet.

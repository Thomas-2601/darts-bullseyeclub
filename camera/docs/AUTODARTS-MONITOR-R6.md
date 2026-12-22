# Autodarts-Monitor R6 – experimentell
Stand 21.12.2026

## Quellen und Grenzen
- Offiziell: https://docs.autodarts.com/getting-started/detection/autodarts-desktop/ — Board Manager auf localhost:3180, keine in dieser Anleitung vertraglich dokumentierte Wurf-API.
- Community: https://github.com/Dennis-Otto/homedarts-for-autodarts/blob/main/docs/how-it-works.md — berichtet /api/events für Boardzustand und Darts; 2.1 nennt auch /api/events/system.
- Gegenläufiger Community-Bericht: https://www.iobroker.com/adapters/autodarts — lokale Schnittstelle der Version 2 kann keine Wurfdaten liefern.
Die unterstützten Pfade und Feldnamen sind bewusst **hypothetische Formate**, keine behauptete native Autodarts-Spezifikation. Erst reale Daten der installierten Version bestätigen oder widerlegen diese Hypothesen.

## Ablauf
1. Autodarts auf Board-PC starten (eigene Kamera-Streams vorher stoppen). Browser http://127.0.0.1:8091/autodarts öffnen.
2. Monitor ausdrücklich starten. Maximal 15 Minuten / 10.000 Nachrichten, kein automatisches Wiederverbinden. Aktuelle Kandidaten verfallen nach 30 Sekunden. Keine Rohmeldungen speichern.
3. Zuerst einen Probewurf außerhalb der Messsitzung machen und den Pfad auswählen, der laut eigener Sicht die vollständige aktuelle Aufnahme darstellt. Probewurf entfernen. Start nur bei empfangener leerer Feldliste, selbst prüfen. Board-ID, Setup-ID und optional echtes Trainingsziel bestimmen.
4. Eine Aufnahme werfen. Vor der Entnahme zur Prüfung laden, gegebenenfalls Feld korrigieren oder tatsächlich geworfene MISS ergänzen. Keine kürzere Liste als erkannt zulässig; max. drei Darts. Mindestens ein erkennbarer Dart erforderlich; reine Miss-Aufnahmen derzeit nur separat im manuellen Scorer erfassen. Bei geändertem Snapshot neu laden. Keine Korrektur nach verbindlicher Aufnahmebestätigung; bei Irrtum Sitzung nicht importieren.
5. Leere Liste nach Entnahme ausdrücklich bestätigen. Wiederholte vollständige Aufnahme ohne Leerschritt wird nicht erneut übernommen. Fällt Verbindung aus, keine neue Sitzung über alte Daten hinweg beginnen. Erst bisherige bestätigte Sitzung exportieren, dann neu starten. Kein Recovery über Reload.
6. Sitzung abschließen und JSON im Downloadordner kontrollieren. Erneuter Download ist bytegleich bei gleicher Sitzung. In App Performance Lab gewünschtes Spielerprofil aktivieren und Datei ausdrücklich importieren. Schreibvorgang in laufende Matches ausgeschlossen. Export enthält keine Koordinaten; Treffergenauigkeit in mm bleibt unbekannt. Außerhalb des Monitor-Workflows bewusst keine native Autodarts-Importbehauptung.
7. Keine Wurfmeldungen? Struktur-Diagnose herunterladen. Installierte Version notieren, zusammen mit Diagnose für Anpassung bereitstellen. Keine Anmeldedaten oder Rohmitschnitte teilen.

## Schnittstelle und Sicherheitsgrenzen
- Browser same-origin HTTP nur Loopback; Start/Stop POST mit explizitem Header und Origin/Sec-Fetch-Site, kein Request-Body. Kein konfigurierbarer beliebiger Netzwerkpfad.
- Node-WebSocket fest ws://127.0.0.1:3180/api/events. Keine Anwendungsnachrichten gesendet (Protokoll-Handshakes/Close ausgenommen).
- Erlaubte Feldnamen MISS/SB/DB/S1–20/D1–20/T1–20, case-insensitive. Keine nackten Scores in Feldnamen umdeuten. Nur 0–3 Einträge pro Snapshot, siehe src/autodarts-review.mjs. Kandidaten werden verworfen bei erkennbarer ungültiger Ersatzliste; unbekannte sonstige Meldungen dürfen nicht buchen. Kein belegter Event-Timestamp vom SDK: Zeit des Empfangs und der Bestätigung lokal.
- max. 64 KiB pro verarbeiteter Nachricht; transportseitig keine harte RAM-Grenze für riesige WebSocket-Frames. Nur vertrauenswürdiger lokaler Board-Dienst. Strukturpfade begrenzt, im Monitor-Arbeitsspeicher nur aktuelle erlaubte Feldlisten, Diagnosestruktur und Zähler. Mehrere Tabs teilen einen Monitor; nur ein Tab für Sitzungen verwenden.
- Export darts-tracker.capture-session.v2, source autodarts, calibrationId external-field-only (keine geometrische Kalibrierung behauptet), position/targetPosition null, explizit bestätigte Zielangabe optional. UUIDs lokal, Revision 1; App vergibt Spieler-ID erst bei Import. Keine Live-Scorer-Buchung und kein externer automatischer Video-Trigger.
- Tests: kontrollierte Zustandsdaten, Fake-WebSocket und echter Node-WebSocket gegen lokalen Testserver, tatsächliche HTTP-Routen, simulierte DOM-Ereignisse, Import über produktive App-Normalisierung. Keine echten Autodarts- oder Kameradaten. Chromium-Versuch wegen fehlender Binary nicht ausgeführt (siehe Log); optionale Testdatei vorhanden, benötigt Playwright + Chromium.

## Entscheidung zur Integration
R6 basiert auf ChatGPT Windows R5, App unverändert. Claudes R5-Delta ist nicht in diesem Testpaket enthalten: Kollision von importierten Freunden mit eigenem Profil und fehlende Profilfelder wurden reproduziert. Claude ist mit Korrektur und Release-Paket beauftragt. R6 ersetzt keine vorhandenen Browserdaten; Backup vor Test, in neuen Ordner entpacken.

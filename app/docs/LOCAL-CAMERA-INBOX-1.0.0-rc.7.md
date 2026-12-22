# Lokale Kamera-Brücke RC7 – Anleitung, API und Audit

## Windows
1. Datensicherung in der bestehenden App exportieren. ZIP in neuen Ordner entpacken; Node.js >=20 installieren.
2. Einen eventuell laufenden lokalen Darts-Server auf Port 8080 beenden.
3. START-KAMERA-LOKAL-WINDOWS.bat starten, ggf. http://127.0.0.1:8080/web/ erneut öffnen.
4. Vollständig geschriebene normalisierte CSV-Dateien (docs/lab-session-template.csv) oder Journale gemäß bisherigem Capture-Bridge-Format in %LOCALAPPDATA%\DartsTracker\camera\inbox legen. Empfohlen: zunächst temporäre Datei schreiben, anschließend umbenennen.
5. Performance Lab → Lokale Kamera-Brücke → Jetzt aktualisieren (oder Status-Automatik). Journal auswählen, Vorschau kontrollieren und ausdrücklich übernehmen. Erst Checkpoints werden zu statistischen Sitzungsrevisionen.
6. Bei Neustart bleiben Inbox, Journale und Browserdaten getrennt erhalten. Alte Quelldateien dürfen nach Kontrolle archiviert werden; Journale sichern. Keine Löschautomatik.

## Schnittstelle
- DARTS_CAMERA_DIR aktiviert den Scanner; Standard ohne Variable bleibt deaktiviert. Alle drei Sekunden ein Scan.
- GET /api/local-camera/status: enabled, scanning, lastScan, error, files (name/state/reason), journals (id, version, cursor, revision, dirty und weitere Metadaten). 
- GET /api/local-camera/journal/<sha256>?version=<sha256>: validiertes vollständiges Journal, HTTP 409 bei geänderter Version. Browser akzeptiert nur lokalen HTTP-Ursprung; Quelle liefert keine Steuerungsbefehle.
- Scanner akzeptiert höchstens 100 Quelldateien und 100 Journale, je maximal 2 MiB. Alte identische CSV-Snapshots werden übersprungen; Lücken müssen durch fehlende Revisionen geschlossen werden. Korrekturen und Rücknahmen bleiben im Journal. Unbestätigte Daten zählen noch nicht zur Statistik. Kanonische Journale werden per temporärer Datei und rename ersetzt.
- Keine externen URLs, Zugangsdaten, LAN-Freigabe oder CORS. Kein Live-Score-Eingriff. Dateinamen sind keine Journalidentitäten. Bei Absturz kann .scan.lock zurückbleiben; nur nach Beenden aller Scanner und Sicherung manuell entfernen.
- Der lokale Dateisystemschutz ist für einen vertrauenswürdigen Windows-Benutzer gedacht, nicht gegen einen böswilligen lokalen Prozess. Die erneute Prüfung aller Dateien ist absichtlich begrenzt, kein unbegrenzter Event-Stream.

## Autodarts und Grenzen
Autodarts Desktop: https://docs.autodarts.com/getting-started/detection/autodarts-desktop/ (offizielle Produktdokumentation). Das hier verwendete Austauschformat ist unser eigenes, keine bestätigte Autodarts-API. Echter Adapter erfordert Prüfung der installierten Version und tatsächlich zugänglicher Wurf-/Korrekturereignisse. Keine erfundenen Endpunkte, kein Kamera-Zugriff, keine eigene Bilderkennung implementiert. Die iPhone-Web-App kann weiter Dateien importieren; der lokale Dienst ist absichtlich nur auf dem Windows-PC erreichbar. Keine Änderungen an der veröffentlichten App.

## QA
Automatisierte Node-Tests prüfen Dateiverarbeitung, Revisionen, Neustart, Fehlerfälle, HTTP-API und simulierte DOM-Eingabe. Windows-Starter, Safari und reale Kameras nicht auf Hardware getestet. Die Engine-Verzeichnisse bleiben gegenüber RC5 unverändert. Persönliche Checkout-Modelle aus RC6 sind enthalten; Modellwerte sind keine nachgewiesenen realen Erfolgswahrscheinlichkeiten.

Testergebnis: Node 24.24.0, npm test: 959/959 bestanden, 0 fehlgeschlagen (20.12.2026).

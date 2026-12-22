# Camera Lab 0.8.0-alpha – Vorbereitung des Windows-PCs
Stand 21.12.2026. Eigenständiges Testlabor, keine Änderung an Claude 0.18.0 oder der veröffentlichten App.

## Schnellstart
1. ZIP in eigenen Ordner entpacken (nicht über eine bestehende Autodarts-Installation).
2. Node.js >=20 vorausgesetzt. Falls nicht vorhanden, unterstützte LTS-Version von https://nodejs.org/ beziehen. Kein zusätzlicher Paketdownload.
3. Autodarts regulär schließen, sofern gerade aktiv; vorher Spiel sichern. START-KAMERA-ERKENNUNG-WINDOWS.bat doppelklicken.
4. Gerätecheck öffnet im Standardbrowser (vorgesehen). Falls nicht, http://127.0.0.1:8091/rig manuell aufrufen. Serverfenster offen lassen.
5. Kameras freigeben und 2–3 unterschiedliche Kameras wählen. Ein Einzeltest ist ebenfalls möglich. Prüfen, ob die Vorschauen tatsächlich unterschiedliche Blickwinkel zeigen. Der Browser liefert Gerätenamen lokal, die nicht im Export landen.
6. Fünf Sekunden gleichzeitig prüfen. Tab im Vordergrund lassen. Danach werden Streams gestoppt. Bericht sichern. Zur Kalibrierung dem Link zum Camera Lab folgen.
7. Wenn Autodarts wieder verwendet werden soll, Lab schließen und lokalen Server mittels Strg+C beenden.

## Fehlerbehandlung
- Port bereits belegt: Existierende eigene Instanz verwenden oder START-KAMERA-ALTERNATIV-WINDOWS.bat für Port 8092. Unterschiedliche Ports sind unterschiedliche Browser-Origins, ggf. erneute Kamerafreigabe. Nicht pauschal einen Prozess beenden.
- Zugriff verweigert: Browser-Site-Berechtigungen und Windows-Kameradatenschutz prüfen. Keine Sicherheitsrichtlinien umgehen.
- Gerät fehlt: Kabel und Anschluss prüfen, Auswahl neu laden. Keine automatische Treiberinstallation.
- Gerät nicht lesbar: Autodarts und andere Videoanwendungen regulär schließen, USB/Treiber prüfen. Fehlermeldung beweist nicht, dass die Kamera von einer anderen Anwendung belegt ist.
- Bei langsamem Stream: einzeln prüfen, dann gleichzeitig; USB-Anschlüsse und Hub testen. Keine automatische USB- oder Treiberkonfiguration.
- Fehlende Frame-Methode: FPS bleiben unbekannt. Das ist kein gemessener FPS-Wert von null.
- 15 Sekunden pro Kamera bei Verbindungs-/Freigabewartezeit, 5 Sekunden für Wiedergabe; Stop beendet Streams und auch verspätet eintreffende Freigaben. Der Browser kann einen offenen Berechtigungsdialog selbst weiter anzeigen.
- Vorschau während Messung, keine Standbilder im Export. Die Seite bleibt bis zur Navigation sichtbar. Kein automatischer Upload.

## Bericht
Schema darts-tracker.rig-diagnostics.v1: Anzahl gefundener und ausgewählter Geräte, Kameranummern, Auflösung, gemeldete Bildrate (falls vorhanden), gemessene Browser-Callback-Rate, maximale Lücke zwischen tatsächlich beobachteten Frames und standardisierte Hinweise. Keine Rohbilder, Hardware-ID, Gerätenamen, exception.message, Zugangsdaten. Die Messung belegt weder Sensor-FPS noch zeitliche Synchronisierung, USB-Bandbreite, echte Erkennungsleistung oder millimetergenaue Treffer. Die Grenzwerte 640×480, 15 FPS und 500 ms sind Diagnosehinweise, nicht Vorgaben der Kamerahersteller.
 
## Testnachweis
- Vorversion 104 Tests erhalten, 14 neue: 9 Metrik/Datenschutz, 4 Start/Server, 1 simulierter UI-Ablauf mit parallelen Streams, eindeutiger Auswahl und verspäteter Freigabe nach Stop.
- Startprozess unter Linux auf 127.0.0.1:18091 mit HTTP-GET geprüft. Zweite Instanz auf identischem Port mit Exit 1; vorhandene Instanz nicht beendet. Strg+C/SIGTERM-Handler enthalten; SIGTERM im Test ausgeführt.
- Kein Windows-System, keine physischen Kameras und kein lauffähiger Chromium-Binary in dieser Umgebung. Batch, explorer.exe-Browserstart und reale Streamqualität sind vor Ort zu testen.
- Autodarts-Probe und Messdatenformat v2 unverändert. Keine echte Autodarts-Anbindung, keine Live-Veröffentlichung.

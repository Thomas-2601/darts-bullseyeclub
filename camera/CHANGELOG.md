# 0.14.0-alpha – 21.12.2026
- Lokaler Erkennungsvergleich; Fehlwürfe, Mehrfachvorschläge, Leerlauf, Entnahme getrennt.
- Video-Speicherung: Zielordner und tatsächlicher Dateiname sichtbar, kontrollierte Kopien.

# 0.1.0-alpha
- Unabhängiges Camera Lab mit manueller USB-Kamera-Auswahl im lokalen Browser (Hardware noch ungetestet).
- Homografie, zweistufige Bildprüfung, PCA-Linien, Perspektivfusion, Drahtschutz und ausdrückliche manuelle Bestätigung.
- Synthetische Szenarien, 28 automatisierte Tests, 500 idealisierte Erkennungsfälle, lokaler Server und Windows-Starter.
- Sicherer Draft-Vertrag für spätere RC14-Anbindung; keine Änderung am bestehenden Spiel oder Autodarts.

# 0.2.0-alpha
- Sitzungs- und Aufnahmenablauf (max drei Darts, explizite Leeres-Board-Prüfung, Teilaufnahme).
- Optionale periodische Vorschläge, keine automatische Wertung.
- Echte Feldbestätigung, frühere Dartkorrekturen mit Audit, keine erfundenen Messkoordinaten.
- Finalisierter RC14-kompatibler v2-Sitzungsexport + separater Diagnoseexport.
- 49/49 Tests, inklusive synthetischer 3-Dart-Bildfolge und simuliertem UI/Media-Export. RC14-Importvertrag separat geprüft.
- Alte passive Autodarts-Diagnose unverändert mitgeliefert, keine native Verbindung behauptet; Gerätecheckliste 23.12.2026.

# 0.3.0-alpha
- Bildqualitätsdiagnose je Kamera: Clipping, Helligkeit, Kontrast, Detailgrad und Bewegung, tatsächliche Bildgröße.
- Kalibrierungsdiagnose mit Einzelpunktfehlern und konservativer Empfehlung zum erneuten Klicken; Punkt-Undo im eingefrorenen Bild.
- Geräte-Checkliste mit manuell bestätigten Prüfstatus, getrennt von Feldvorschlagsmetriken.
- Diagnose JSON v2 einschließlich Sitzungskontext und Rig-Report; Importformat der Treffer unverändert.
- 58 Tests grün. Keine reale Messung, keine automatische Spielfreigabe, unveränderter Erkennungskern und keine Änderung an Claude/RC14.

# 0.4.0-alpha
- Experimentelle kleine Belichtungskorrektur, Polaritäts-/Clipping-/Drift-Vetos.
- Vorsichtige Wiederherstellung zweier kollinearer Schaftfragmente (ausschließlich manueller Review).
- Bestehende Erkennung standardmäßig aktiv; Moduswahl vor Sitzungsstart.
- Scan-Journal mit Bestätigung/Verwerfen/Abbruch/veraltet, Diagnose v3; Treffer-Export v2 erhalten.
- 74/74 Tests; 960 synthetische Szenen je Algorithmus, 1.920 Auswertungen, Details im Stresstestbericht. Kein echter Gerätetest.

# 0.5.0-alpha
- Lokale optische Kantenvorschläge für vier manuelle Lernpunkte (explizite Übernahme).
- Inverse Projektion, Boardkontur und Sichtbarkeitsprüfung, Schutz vor instabiler Projektion.
- Unabhängige Vier-Punkte-Innenkontrolle auf frischem Bild; fehlgeschlagener Check blockiert Start.
- Diagnose v4, Treffer-Export v2 erhalten.
- 85/85 Tests, 800 synthetische Kantenszenen. Keine echte Kalibrierungs- oder Hardwaremessung.

# 0.6.0-alpha
- Zweistufige freiwillige Erfassung von ausgewählten Bildbeispielen.
- Begrenzter, separater, lokaler Graustufen-Ausschnitt-Export, keine Hardware-IDs.
- Unbekannte Labels bei verworfenen/veralteten Scans; manuelle Korrekturhistorie.
- CLI-Reanalyse auf Ausschnitten und Modusvergleich; Quellen getrennt.
- 94 Tests, 4 synthetische CLI-Fälle; kein echtes Hardware-/KI-Training. Normale Diagnose und Trefferimport bleiben bildfrei.

# 0.7.0-alpha
- Live-Trefferbild, Schwerpunkt, RMS-/R80-Gruppierungsradien, Zielabweichung, Aufnahme-Streuung.
- Separater Messabdeckungs-/Zielfeldquoten-Nenner, keine erfundenen Koordinaten.
- Lokaler Zwei-Sitzungs-Vergleich (UI/CLI) und JSON-Exporte.
- 104/104 Tests; künstlicher CLI-Handrechnungsvergleich. Kein echter Gerätetest oder App-Merge.

## 0.8.0-alpha
- Windows-Launcher mit explizitem Ausweichport und Loopback-Bindung.
- Neue getrennte Gerätecheck-Seite, parallele Videostream-Messung und lokale Diagnose ohne Hardware-IDs.
- 118 Tests (14 neu); CLI-Start und Portkonflikt unter Linux geprüft. Kein realer Windows-/Hardwaretest.
- Erkennungs-, Kalibrier-, Autodarts-Probe- und Messsession-v2-Logik unverändert.

## 0.9.0-alpha
- Freiwillige Video-Highlights eines gewählten stummen Kamerastreams mit Scoregrenze und automatischem lokalem Ordner-Speichern.
- Manuelle Clip-Sicherung unabhängig vom Score, Vorschau, sichere Namensbildung, begrenzter temporärer Videospeicher und nachvollziehbare Fehler.
- 128 automatisierte Tests, zehn neu. Recorder, Ordnerzugriff und UI simuliert; keine realen Videotests.
- Keine Änderung am bestätigten Dart-Protokoll oder an Claudes Engine. Persistente Kalibrierung bleibt offen.

## 0.10.0-alpha
- Lokale Kalibrierprofile, rekonstruiertes Modell mit zwingender frischer Vierpunktprüfung, Geräte-/Board-/Auflösungs-Matching, Löschfunktionen.
- Freiwilliges Merken eines Browser-DirectoryHandles in IndexedDB; ausdrückliche Schreibfreigabe nach Neustart, keine automatische Aufnahme.
- 139 Tests, 11 neu; vorhandenen simulierten Haupt-UI-Test um Neustartpfad erweitert. Kein Hardware-/Browser-Test.
- Keine Änderung am Erkennungsmodell, bisherigen Exporten, Autodarts-Probe oder Claudes App.

## 0.11.0-alpha
- Unabhängiges Video Center mit lokalem Lesezugriff, Filtern, Favoriten, manuellen Checkout-Markierungen, Vergleich, Zeitlupe und Scoreanzeige als Player-Overlay.
- Optionale vierte Kamera für Wurftechnik ohne Einfluss auf Scoring.
- Getesteter vorgeschlagener Checkout-Highlight-Vertrag, nicht integriert.
- 155 Tests (16 neu); Hardware, echte Videowiedergabe, Dateifreigabe und Match-Integration ausstehend.

## 0.12.0-alpha · R5
- Automatische Vorschlagssuche bleibt nach drei bestätigten Darts aktiv und erkennt stabile vollständige Entnahme aller aktiven Kameras; manuelle Bestätigung und erneuter Leercheck erforderlich.
- Optionaler strenger 3-Kamera-Modus für Baseline und experimentellen Detektor. Fehlende dritte Sichtlinie führt zu manuellem Review. Drei Kameras bleiben keine garantierte Präzision.
- Lokaler Sitzungscheckpoint vor jeder bestätigten Änderung; nach Neustart bestätigte Würfe wiederherstellen und abschließen/exportieren. Keine Rohbilder, Videos, unbestätigten Vorschläge oder Live-Tickets gespeichert; neue Kalibrierung und neue Sitzung für weitere Würfe.
- Speicherfehler blockieren Buchung; alte Kopie bleibt. Veralteter Tab wird nach Speicherkonflikt blockiert. Kein transaktionaler Multi-Tab-Speicher.

## 0.13.0-alpha · R6
- Separater Autodarts-Monitor mit lokalen HTTP-Kontrollen und lesendem Node-WebSocket.
- Konservative, nicht bestätigte Wire-Format-Hypothesen, explizite Pfadwahl, Aufnahmeprüfung, Entnahmegate, ohne Koordinaten; normalisierter Sessionexport für bestehendes Performance Lab.
- Keine automatische Scorer-Integration, keine echte Autodarts-Version getestet. Der optionale Chromium-Test ist vorbereitet, in der Umgebung fehlte das Browserbinary; simulierte UI und HTTP-/WebSocket-Tests ausgeführt.

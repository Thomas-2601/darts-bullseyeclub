# Integrationsaudit 0.7.0
Basis: Darts_Tracker_MegaUpdate_0.7.0_Uebergabe.zip und eigene 0.6.0-Arbeitskopie.
Upload enthält ältere ChatGPT 0.5.0-Module und Web-Oberfläche. Ein einfaches
Überschreiben würde Kamera, Mobile und Aufnahme-Erweiterungen verlieren.
Daher nur engine/ und Claude-Berichte aus Upload importiert. diff -qr
gegen übergebene engine/ ohne Unterschiede. Tests: Node 24.24.0, 493 vor
eigenen neuen Modulen; 512 nach Erweiterung, 0 Fehler. 19 neue Tests,
bestehender Simulations-DOM-Smoke zusätzlich erweitert. Vier bekannte
Import-Manipulationen werden abgelehnt (tools/reproduce-open-issues.mjs).
Kein echter iPhone-Test, Browser-DOM-Smoke ist kein Browser-E2E.
Die 0.6.0 Desktop-Stichprobe ist historisch.

## Simulation
Beide Claude-CSVs haben jetzt jeweils 650 Datenzeilen und 650 eindeutige
Kombinationen, 650.000 Spiele beendet, 0 Abbrüche je Seed. Hier nur CSV
strukturell und arithmetisch geprüft, nicht neu vollständig simuliert.

## Offene Engine-Punkte für Claude
- tools/diagnose-variant-atc.mjs reproduziert weiterhin: gültige ATC
  Speicherung nicht ausgewogener Bottypen abgelehnt. importAtc bewahrt Typ
  beim Replay nicht. Nicht verändert; Regression bitte auf Engine-Seite ergänzen.
- entry.js commitVisit/correctVisit nur Logik; vergangene Aufnahmen (ohne Bots)
  noch nicht in Web-Oberfläche angebunden. Einzeldart/Draft bleiben maßgeblich.
- lesson.js: checkAnswer akzeptiert nur den empfohlenen Weg. Alternative gültige
  Wege könnten abgelehnt werden; bestehende Akademie nicht ersetzt.
- competition.js: keine Speicherung, keine geprüfte Web-Anbindung; Teamregeln nur
  organisatorisch, nicht als echte X01-Teamengine nachgewiesen.
- Empfehlung: zuerst deterministische Turnier-/Ligapersistenz, IDs/Migration,
  Importvalidierung und Undo. Danach 170 Shootout nach Produktregel im
  AUDIT-0.6.0, Bull-Anwurf und echte Team-/Doppelspiele.
- Neue Bot-Kennwerte bleiben Modellannahmen. Keine echte Kamera, kein
  Autodarts-API-Test. Kein Online-Multiplayer oder Cloud-Sync.

## Entscheidungen
- Gleich lange Kalenderfenster; ausschließlich dokumentierte In-Regel im
  vergleichbaren 501-Kollektiv. Keine Addition von Training zu Match-Average.
- Mindeststichproben 5 Legs+90 Darts, 20 Checkout-Versuche, 10 Kamera-Darts.
  Fachliche Arbeitswerte, nicht empirisch kalibriert.
- Persönliche Ziele sind lokale Profilwerte, kein versionsübergreifender Cloud-Sync.
- Kamera-Trends setzen gleiche Kalibrierung und Ziel voraus; Millimetertrend
  zusätzlich gleiche Zielposition. Ohne Daten bleibt der Wert unbekannt.
- Karriereübersicht ist Ausbau der alten virtuellen Karriere, kein voll
  umgesetzter AP04-Karriere-2.0-Umfang. Turnier- und Liga-UI aus Claude fehlt.

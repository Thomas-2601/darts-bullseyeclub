# Release-Gate R1
Basis: Claude 0.19.0 (vollständiges unverändertes Paket) und Camera Lab 0.11.0-alpha (unverändert). Neue Start- und Transfer-Schicht separat. Keine Veröffentlichung.

| Funktion | Stand |
|---|---|
| 501/andere App-Modi, CPU, Checkout, Training, Auswertung | Bestand aus 0.19.0; Node-Suite, kein neuer realer UI-Nachweis |
| Start beider lokaler HTTP-Dienste, Portkonflikt | automatisiert auf Linux geprüft |
| Camera Lab, Kalibrierung, Video Center | vorhandene Tests synthetisch / simuliert |
| Session-Export → Journal → App-Inbox → Importvorschau | tatsächlich mit synthetischer Fixture getestet |
| Windows BAT, realer Browser, Berechtigungen, USB, Video-Dateien | offen |
| Autodarts live | offen; separate Diagnose, kein bestätigter nativer Anschluss |
| iPhone/Netzwerkzugriff | offen (Loopback absichtlich isoliert) |

## Vor einer produktiven Freigabe
P0: Bestehende Daten durch echten Backup-/Restore-Test schützen; insbesondere Teams, Gruppen und aktive Spiele, Absturz/Neustart. Konfliktdialog und Touch-Eingabe mit realen Geräten prüfen. Nachweisen, dass keine doppelten oder verlorenen Darts entstehen.
P0: Kamerazugriff und kalibrierte Geometrie, falsche Vorschläge, Entnahme, Überlagerungen, Misses und manuelle Korrektur mit realen Darts messen. Erst nach ausreichender Genauigkeit und getesteter Recovery über Live-Scoring entscheiden.
P0: reale Videodateien, Ordnerfreigabe, Schreibfehler, Aufbewahrung und Korrekturen prüfen.
P1: CPU-Profil erwartete Stärke und Voreinstellungen im realen Spiel verifizieren; adaptive Anpassung, Form und Konstanz sind laut 0.19-Audit noch nicht vollständig verbunden.
P1: Checkout-Akademie, Wettbewerbe, mobile UI, Autodarts-Ereignisvertrag, automatische Liveübernahme, iPhone-Anbindung im getrennten sicheren Deployment.
Die offene App-Liste in app/UEBERGABE-GROSS-0.19.0.md bleibt maßgeblich; die vorliegende Startschicht löst diese Produktanforderungen nicht.

## Ergänzung R2
- App 0.19.0 ist die fachliche Basis. R2 ändert App-Web, App-Server, Camera-Web und Camera-Server; Engine und Fachmodule sind unverändert. Historische R1-Nachweise und Claude-Originaldokumentation bleiben als solche erhalten.
- Profilwechsel nutzt die bisherige lokale Spieler-ID und tauscht die aktive Rolle mit einer vorhandenen Freundes-ID. Gemeinsame Matchdaten werden nicht kopiert. Kein Login oder Rechtekonzept. Gleichzeitige App-Tabs nicht als unabhängige Spielerinstanzen verwenden. Alte Wettbewerbs-/Modusauswertungen und vollständige Backups sind weiterhin nicht vollständig personenbezogen bzw. wiederherstellbar.
- Kamera-Direkttransfer ist expliziter Upload einer abgeschlossenen Messsitzung zum lokalen Inbox-Verzeichnis, keine Fernübertragung. Nur lokale Origin und bestätigter Header; Browser ohne benötigte Fetch-Metadata muss Datei-Fallback verwenden. Kein Autodarts-Adapter, keine automatische Live-Matchbuchung.
- Echte PC- und Hardware-Abnahme nach docs/PRAXISTEST.md; keine Veröffentlichung oder mobile Freigabe.

## R3
- Vollständige App-Snapshot-Sicherung und Restore ausschließlich in unbenutzten App-Speicher. SHA-256 prüft Datenintegrität, keine Signatur. Prüfung ausgewählter bekannter Bereiche; nicht sämtliche historischen/fremden Daten fachlich replay-validiert. Kein Merge, keine Wiederherstellung in bestehenden Speicher und kein Backup der separaten Camera-Origin.
- Live-Testfreigabe nur freies X01, menschlicher aktiver Spieler, Einzeldartmodus, ohne Fixtures. Vor jedem Wurf neue Freigabe/Kopplung; 90 Sekunden, ein Ticket gleichzeitig, bestätigtes Feld, vollständiger Match-Fingerprint, Event-Deduplikation auch nach Undo. Kein autonomes Scoring, keine Positionsübernahme ins X01-Protokoll. Server-Ticket rein im Arbeitsspeicher; Neustart cancelt Ticket, bereits gespeicherter Dart bleibt. Bei unbekanntem Netzwerkstatus Scorer prüfen, nicht blind erneut senden.
- Hardware- und Windows-Tests, echte Browser-Ereignisse und Autodarts-native Verbindung weiterhin offen. Kamera-Sitzungs-Recovery nach Browser-Neustart nicht umgesetzt.

## R4 · kumulative Integration
- App-Basis Claude 0.23 plus R3; neuer Teilimport für Teams/Modi und Karriere-Ligen, Wiederherstellung des adaptiven CPU-Ziels im Vollbackup. Keine automatische Datenmigration. Gruppenturniere, laufende Spiele und weitere nicht unterstützte Bereiche bleiben im Teilimport außen vor; Vollbackup arbeitet nur in unbenutztem Speicher. Vollständige fachliche Prüfung aller Bereiche nicht zugesichert.
- Profil-Vorgaben erst bei ausreichender 30-Tage-Stichprobe; Zielmodell nicht gegen echte Spieler gemessen, Form/Konstanz weiterhin nicht im Algorithmus. Kein dauerhafter automatischer Kamera-Scoring-Modus.
- Windows, iPhone, echter Browser, drei USB-Kameras und Autodarts bleiben offene Praxis-Gates.

## R5 · Kamera-Fortschritt
Optionale drei gültige Sichtlinien, bestätigungspflichtige automatische Vorschläge über Aufnahmegrenzen, automatische Leerboard-Beobachtung; neuer lokaler Checkpoint der bestätigten Sitzung. Ein Wurf wird bei Speicherfehler nicht gebucht. Nach Neustart bestätigte Sitzung abschließen/exportieren, dann neue kalibrierte Sitzung. Keine alte Referenz wiederverwenden. Keine Bilder, Videos, Diagnoseverlauf und offenen Tickets im Checkpoint. Kein Windows-/USB-/iPhone-/Autodarts-Nachweis. Lokale App-Dateien bleiben exakt auf R4.

## R8 · Vergleichslabor und Video
- Kamera-Benchmark getrennt vom Scoring, manuelle physische Referenz, auch ohne Vorschlag; Fehlalarme bei leerem Board und Entnahme separat. Mindestumfang und gleiche tatsächliche Feldverteilung für einen beschreibenden Vergleich. Kein Hardware-Nachweis und keine automatische Freigabe.
- Videos: gespeicherten Dateinamen und Zielordner anzeigen; weitere Kopie nur mit Bestätigung; nach Korrektur alten Dateiscore sichtbar markieren. Kein automatisches Umbenennen oder Löschen von Dateien. Reale Browser-Schreibfreigabe bleibt Testpflicht.
- App-Ordner unverändert gegenüber R7. Keine Veröffentlichung. Claude arbeitet parallel an P0 und App-Funktionen; neuer Delta weiterhin relativ zu 0.25 + R7-Integrationspatch.

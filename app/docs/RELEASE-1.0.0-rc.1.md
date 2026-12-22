# Darts Tracker PRO – private Erstlieferung
Stand 20.12.2026 · Release Candidate 1.0.0-rc.1

## Schnellstart
Privat: https://darts-tracker-clubhouse-test.spicy-cloud-4665.chatgpt.site/
iPhone: Seite in Safari öffnen, ggf. anmelden, Teilen → Zum Home-Bildschirm (falls angeboten). Im gleichen Browser und Ursprung bleiben. Kein App-Store-Produkt.
PC: ZIP vollständig entpacken; Node.js 20 oder neuer; START-WINDOWS.bat oder im Terminal im Ordner `npm start`; http://127.0.0.1:8080/ öffnen. Die App selbst braucht keine npm-Installation. Der lokale Server lauscht nur auf Loopback. Nicht direkt per file:// öffnen. Für macOS/Linux: `sh START-MAC-LINUX.sh`.

## Verwendung
1. Einstellungen: Profil, Freunde, Theme. Spiele auf demselben Gerät.
2. Spielen: Solo, Computer (zehn Stufen, fünf Spielstile), Freunde, X01, Regeln, Legs/Sets; weitere Spielvarianten; Doppel und Turnier.
3. Aufnahme: Single/Double/Triple wählen; Zahlen oder Dartboard, 25/50/Miss; korrigieren. X01-Aufnahmemodus prüft Kombinationen statt erfundener Einzeldarts. Am Ende Ergebnis speichern.
4. Eine andere Einheit starten: Fortsetzen, Verwerfen und weiter, Abbrechen; bei fertigen ungespeicherten Einheiten auch Speichern und weiter.
5. Training: 35 Übungen im bisherigen Katalog, Coach, Tagesplan, Standardtests, Wochen-/Langzeitfortschritt, Akademie mit Checkout-Prüfung.
6. Statistik: abgeschlossene Matches, tatsächliche Darts und nachvollziehbare Checkout-Metriken; unvollständige historische Daten haben Einschränkungen. Karriere: Saison/Liga, Saisonziele, Aufstiegsrechner und Restprogramm.
7. Trefferbild/Performance Lab: importierte Messdaten, keine Live-Kamera-Verbindung. Demo ist separat und zählt nicht als echte Messung.
8. Daten: JSON-Datei unter Einstellungen regelmäßig sichern; Download prüfen. Import zuerst als Vorschau. Älteres Archiv bleibt separat.

## Datenerhalt
- Die lokale Datenbank und Schlüssel bleiben unverändert. Browserprofile, Ursprünge und Geräte haben getrennte Speicher. Kein Cloud-Sync.
- Export enthält die lokale Datenbank und ggf. Altarchiv. Die geprüfte Wiederherstellung ist selektiv; nicht alle Inhalte (u. a. Karriere, aktive Einheit, Profil, Einstellungen) werden restauriert. Kein Versprechen eines vollständigen Disaster Recovery.
- Offline-Start ist nicht garantiert; bewusst kein Service Worker für private authentifizierte Inhalte. Private Web-App-Zugriff kann Anmeldung benötigen.
- Ein Tab empfohlen. Der optimistische Vergleich vor Schreiben verhindert bekannte veraltete Schreibvorgänge; kein atomarer Cross-Tab-Lock. Beim Speicherfehler nichts löschen, Rohdaten sichern und erneut laden.
- Keine automatische Migration auf Claudes 0.11.0 Interim. Engine/Replay-Format bleiben wie in 0.10.9. Keine Daten aus Nutzerprofilen im ZIP.

## Abnahme auf echtem Gerät
[ ] Safari iPhone: Anmeldung, Übersicht, Home-Bildschirm-Start (falls angeboten), Layout/Tastatur.
[ ] 101 Solo: T20, S1, D20 → 101,0 Average; Ergebnis speichern.
[ ] 501: Bust, Undo, Pause, App erneut öffnen, Fortsetzen.
[ ] Computer und Cricket je eine Partie; lokales Spiel mit Freunden.
[ ] Angefangene Einheit → neuer Start → Fortsetzen bzw. Abbrechen; Daten bleiben.
[ ] Training beenden, Statistik und Karriere kontrollieren, Sicherungsdatei herunterladen und Vorschau prüfen.
[ ] Wechsel zu zweitem Tab: Änderung, Warnung im alten Tab, neu laden.
[ ] Echte Autodarts-Datei später mit dokumentiertem Format, Koordinaten und Korrekturen prüfen.

## Release-Gates
Private Pilotnutzung: automatisierte Qualität und Browser-Stichprobe bestanden. Freigabe als endgültige 1.0.0 erst nach realem Geräte-/Download-/Restore-Praxistest und Entscheidung zu vollständiger Sicherung.
Kein öffentlicher Store, kein Online-Multiplayer, kein Cloud-Sync, keine Live-Autodarts-Verbindung; nicht als fertige Funktionen bewerben. Bot-Wahrscheinlichkeiten sind Modellannahmen.

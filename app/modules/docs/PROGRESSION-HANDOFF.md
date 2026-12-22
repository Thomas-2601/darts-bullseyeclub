# Codex Hand-off — 0.3.0

## P0: Merge
1. Nur modules/ aus diesem Paket integrieren. Engine-Änderungen von Claude und bereits vorhandene UI-Dateien nicht überschreiben. Vor lokalem Merge diff prüfen.
2. npm test (Module: 91); gemeinsames Root-Paket mit Bridge-Tests erneut ausführen. 145 Tests wurden mit Engine 0.2.0 reproduziert, neuere Engine separat prüfen.
3. Alte Speicherfelder beibehalten, academyAnswersV1 optional ergänzen, trainingSessionsV1 unverändert. Import/Export und Datenschutz/Löschung müssen den neuen Namespace berücksichtigen. Keine XP-Werte in alten Datensätzen nachtragen.
4. Eine zentrale Service-Schicht über modules/src/index.mjs, keine parallele Berechnung in UI. Bei ungültigen Importrecords Warnung und Quarantäne statt Datenverlust.

## P1: Coach und Lerncenter
5. Coach-Setup: 5/10/15/20/30/45/60 Minuten + Ziel. Blöcke mit Dauer (Schätzung), Aufgabe, Erklärung, Stichprobe. Start block mit Training-Engine und zeige abgeschlossene Blöcke. Nach Abschluss neue Empfehlung generieren, bestehenden Plan nicht ohne Hinweis ändern.
6. Wochenplan: Wochentage wählen; nächste sieben Tage; Fortschritt aus tatsächlichen Einheiten. Keine Termine ohne Zustimmung erstellen. Unzureichende Datengrundlage als solche zeigen.
7. Lerncenter mit 8 Lektionstiles, Fortschritt, Lesetext, Quiz, Finish-Rechner-Eingabefeld für 1–3 Darts, unmittelbares Feedback plus Alternativwege aus Claudes Checkout-Engine. Fällige Aufgaben markieren. Nicht correctChoice als Teil der Fragenliste rendern.
8. Neue Trainingsmodi in Hub einordnen, Setup und Spielansicht: Doppel-Elimination Liste verbliebener Ziele, Zielwechsel Board-Hervorhebung, Konstanzband mit Visit-Verlauf. Ergebnisse mit passender Einheit statt generischem Punktelabel.

## P1: Dashboard und Motivation
9. XP-Fortschritt/Level, Achievements, Serie, Tages-/Wochenziele, 7/30-Tage-Auswertung und 30-Tage-Kalender. Rang ist nur Motivation, nicht tatsächliche Spielstärke. Keine XP-Scheinbuchung oder Reward-Claim nötig; Modell ist berechnet.
10. Rekordkarten gruppiert nach Config, separate Lern-/Trainingsdaten, tatsächliche Datenbasis anzeigen. Keine falschen 0-Werte für unbekannte Quote. Kein externer KI-Dienst notwendig.

## P0/P1 E2E-Akzeptanz
- Laufender Plan, Session abschließen, neu laden, Session exakt einmal angerechnet.
- Akademie falsche Antwort -> sofort fällig; korrekt -> spätere Wiederholung; alternative Route gültig; doppelte ID ohne Duplikat.
- Uhrzeit 23:30 UTC im Dezember bei Europe/Berlin zählt zum nächsten Tag, DST berücksichtigen.
- Test Mehrspieler-Isolation, Import/Export, alte Daten unverändert, Datenreset mit Bestätigung und vollständiger Namespace-Löschung.
- Navigation + mobile Viewport 390x844, Light/Dark, Touch, Tastatur; leere Historie mit null, keine Demo-Daten in echten Statistiken.

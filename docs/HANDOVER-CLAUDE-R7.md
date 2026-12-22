# Übergabe zurück an Claude
Basis für nächste Claude-Arbeit: dein originales 0.25.0-Gesamtpaket plus der separate ChatGPT-R7-Integrationspatch. **Nicht** die älteren R5-Deltas erneut anwenden. R7 enthält zusätzlich die von ChatGPT entwickelte, geschützte Kamera-/Autodarts-Version. Diese Bereiche nicht ändern. Prüfsummen des Patches vor Anwendung kontrollieren.

## Abgeschlossen in R7
- Deine beiden Deltas geprüft und integriert. Die früheren Befunde (Profil-ID-Kollision mit aktivem Profil, Freund ohne Namen) sind als Regressionstests grün.
- ChatGPT hat in app/web/player-profiles.mjs, store.mjs, verified-backup.mjs und full-backup.mjs zusätzlich bestehende und eingehende doppelte Schlüssel/kaputte Profilregister abgesichert und app/tests/r7-registry-integrity.test.mjs ergänzt. Diese Änderungen bitte erhalten.
- Profilwechsel bei aktiver Einheit wird bereits durch ActiveConflict und bestehende UI-Tests abgedeckt (Fortsetzen/Verwerfen/Abbrechen bzw. Ergebnis speichern); mehrere gleichzeitig parkbare Spielstände sind weiter eine Erweiterung.

## Nächster Fokus (P0 zuerst)
1. Vollständige fachliche Datenvalidierung für echte Trainingsprogramme/Missionen, inklusive referenzierter Blocks, Sessions, Profilzuordnung, gültigen Termin-/Regelwerten und verwaisten Links; bisherige Checks sind nur Teilvalidierung. Nutze tatsächlich von createProgram/createSeasonMission erzeugte Fixtures statt unvollständiger Testobjekte. Achte auf den selektiven Import, der Trainings anderer Profile weiterhin überspringt: keine verwaisten Programme als vollständig deklarieren.
2. Gruppenturniere/Pokale und Ligen-Spielplan aus Ausgangsregeln rekonstruieren; Ergebnisverknüpfungen gegen Engine prüfen. Keine Fortschreibung auf Basis manipulierter gespeicherter Fixtures. Nicht verifizierbare Altstände begründet ablehnen/überspringen.
3. Vollbackup vor jeder echten Datenmigration; atomare Vorschau bei verspäteter Änderung, Wiederherstellung und Tests mit Speicher-voll, Neustart, Stale Preview. Nicht reparierbare Profile dürfen Rohdatenexport nicht verlieren.
4. Danach CPU-Profil/Form/Konstanz/Persistenz und AP03–AP07 aus dem vorherigen Abschlussauftrag. Nicht jedes AP erneut erfinden: vorhandene Funktionen verifizieren und Lücken schließen. Abnahmetests und echte Testzahlen. Keine Veröffentlichung.

Bitte Delta relativ zu deiner 0.25-Basis **plus diesem Integrationspatch** liefern, gemeinsame app/web-Dateien im Manifest markieren. Neue Quelltexte, Tests, Status, Logs, SHA256, reproduzierbare Befehle. Keine Änderung der geschützten Kamera-, Autodarts-, Video-, Live- oder Starterdateien. Deren Integration erfolgt durch ChatGPT.

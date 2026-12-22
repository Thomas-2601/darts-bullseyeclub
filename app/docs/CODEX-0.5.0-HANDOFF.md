# Übergabe an Codex
## Datei-Eigentum / Versionsschutz
- Claude: engine/ (Spielregeln, KI, Engine-Import/Export, Eventprotokoll).
- ChatGPT: modules/ (Auswertung, Training, Lernen, Coach, Karriere-Auswertung,
  Integrationsadapter), web/ lokale Vorschau, Host-Tests, Benchmark, Dokumente.
- Codex: produktives UI/Projektarchitektur, Hosting, Speicher-/Synchronisations-
  und Eingabeintegration; Konflikte mit neuen Engine-APIs explizit lösen.
Kein blindes Überschreiben des aktiven Projekts oder einer neueren Engine.
Engine 0.3.0 **Zwischenrelease** in diesem ZIP byteidentisch mit Claude.
Der X01-Replay-Tag 0.2.2 ist absichtlich unverändert: die X01-Implementierung
ist identisch; beim Wechsel einer echten X01-Version muss Replay geprüft werden.

## Merge-Plan
1. Bestehende App und JSON-Daten sichern, Branch anlegen. Bestand versionieren.
2. modules/src, zugehörige tests und API-Dokumente übernehmen. Event-Adapter
   gegen neueste Claude-Engine prüfen (nicht zwei X01-Kerne parallel aktivieren).
3. `npm test` im gelieferten Paket, danach im Zielprojekt und
   `node tools/reproduce-open-issues.mjs`. Abweichungen vor Merge klären.
4. App-UI: die Vorschau als Referenz für Trainings- und Statistik-Verkabelung,
   nicht als unveränderliche Designspezifikation verwenden.
5. Alte historische Daten als Archiv behalten, exakte Zuordnung zu Profil-IDs
   vom Nutzer bestätigen; unbekannte Ziel- und Dartinformation nicht ergänzen.
6. Neue Spielmodi über jeweilige create/play/undo/export/import-API verbinden,
   Protokolle nicht als X01-Ergebnisse behandeln. Unterschiede bei Solo,
   Teams und Spielregeln berücksichtigen. Neue Mode-Speicherstände separat isolieren.
7. Browser-E2E durchführen inkl. iPhone Safari / Android Chrome / Desktop,
   Touchfelder, Checkout, dynamische Solospiele, reale Navigation, Scroll,
   Tastatur, Export, Undo, Laden, Fehlerbehandlung. Screenshots nachholen.
8. Vor Veröffentlichung Datenbackup und Wiederherstellung der neuen App
   implementieren; daraus Roundtrip-Integrationstest.

## Offene Prioritäten
P0: Browser-/Gerätetest, Backup-Rückimport, klare Migrations-/Replay-Strategie,
    fehlende Datenabdeckung anzeigen, keine ungeprüfte Produktivschaltung.
P1: neue Claude-Modi in UI, variantenspezifische KI, eindeutige Tactics-Regel,
    Teams/Doppel, 121/170 Multiplayer, flexible Eingabe.
P2: soziale Funktionen/Ligen/Turniere für echte Freunde, native Eingabeoptionen,
    Synchronisation mit Konten, fortgeschrittene Visualisierungen.
Karriere-Modul ist virtuelle Solo-Karriere, kein reales Freunde-Turnier.

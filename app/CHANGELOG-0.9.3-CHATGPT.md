# 0.9.3 – Wettbewerbscenter und geprüfte Sicherungswiederherstellung
* Basis 0.9.2, Engine und Engine-Kompatibilitätsordner unverändert.
* Neues web/verified-backup.mjs: additive Wiederherstellung verifizierter abgeschlossener X01-Matches, Doppel-K.o.-Turniere und Kamera-Journale. Vorhandene Datensätze bleiben unverändert; ID-Konflikte, manipulierte Replays, fehlerhafte Zuordnungen und doppelte Links werden abgewiesen.
* Neue reguläre X01-Matches (auch Turnierpartien) behalten replayProof: versionierte Engine, Startoptionen mit Seed und eingegebene Aktionen. Statistik erhält weiterhin Record v2, keine Doppelzählung.
* Alte nichtzufällig gestartete Mensch-gegen-Mensch-Matches sind über vollständiges Dartprotokoll reproduzierbar; alte Bot-/Zufallsstarter-Matches ohne Startnachweis bleiben beim Restore unberührt.
* Kamera-Journale werden anhand ihrer vollständigen Ereignisfolge zusammengeführt. Identische Pakete erzeugen keine zweite Messung; Korrekturen bleiben als Revisionen nachvollziehbar.
* Neues Turniercenter: aktive/abgeschlossene Turniere, nächste Begegnungen, Teilnehmerstatistik, Ergebnisliste und JSON-Bericht. Keine Änderung an der Gewinner-/Verliererbaum-Engine.
* 18 neue automatisierte Tests; bestehender UI-Smoke-Test um Turnierbericht und Sicherungswiederherstellung erweitert.

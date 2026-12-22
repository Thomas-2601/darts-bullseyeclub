# 0.8.2 – Kamera-Brücke & Langzeittrend (20.12.2026)
Basis 0.8.1, Engine und Engine-Kompatibilität unverändert.
- Transportneutrales Erfassungsjournal für Einzelwürfe, Korrekturen, Rücknahmen und Checkpoints.
- Inkrementelle Wiederaufnahme nach Unterbrechung, strenge Sequenzprüfung, idempotente Wiederholung, Konfliktprüfung.
- Browserlokaler Dateiimport im Performance Lab mit Vorschau und expliziter Übernahme; Demo separat, nicht speicherbar.
- CLI zur Offline-Prüfung von Journaldateien und Umwandlung in bestehende Lab-Sitzungsformate.
- Langzeittrend nach Board, Kalibrierung, Materialsetup und Ziel: neueste Revision jeder Sitzung, gewichtete Quoten, 3-gegen-3-Sitzungsvergleich.
- 23 neue automatisierte Tests, einschließlich 1000-Dart-Wiederaufnahmetest, erweiterter UI-Smoke-Test.
- Weiterhin keine direkte, getestete Autodarts-Schnittstelle. Keine Tokens, Netzverbindungen oder Zugangsdaten verarbeitet.

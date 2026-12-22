# 0.8.0 – ChatGPT-Teilrelease (20.12.2026)
Basis: gemeinsames 0.7.0. Claudes 0.8.0 steht noch aus. Engine und
engine-compat unverändert; keine Konkurrenzänderungen.
- Kamera Performance Lab: strikte kanonische Sitzungsimporte v2, explizite
  Aufnahmen, Dartnummern, Material-ID, Quell- und Kalibriertrennung.
- Append-only Revisionen für Korrekturen; konfliktfreie idempotente Wiederholung;
  eindeutige Wurf-ID pro Sitzungskontext. Alte Versionen bleiben erhalten.
- Sitzungsanalyse: 3-Dart-Gruppierungsdurchmesser, Paarabstand, Ziel-/Nachbar-
  und Ringfehler, Zielpunktdistanz und Streuung, erstes/letztes Drittel,
  Vergleich von Material-Setups (mit Mindeststichprobe). Keine Kausaldiagnose.
- 4/8/12-Wochen-Trainingsprogramme mit gespeichertem Kalender, expliziter
  Zuordnung abgeschlossener Übungen, Eingangstest und Wiederholungstest,
  Fortschritt, überfällige Blöcke, Programmhistorie.
- Lokale Rangliste für direkte menschliche 501 Straight-In/Double-Out Zweierlegs,
  persönliche Rekorde, Prüfungsmodus mit 10 Checkout-Fragen, drei Stufen,
  80% Grenze, alternative gültige Finishwege.
- Web-Ansichten in vorhandener mobiler Navigation, keine Änderung des
  LocalStorage-Schlüssels; optionale neue Namespaces.
- 26 zusätzliche Node-Tests plus erweiterter DOM-Smoke, Gesamt 538/538.

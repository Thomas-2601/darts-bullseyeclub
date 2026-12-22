# 0.5.0 – MegaUpdate (20.12.2026)
## Neu
- 18 zusätzliche Trainingsmodi, insgesamt 35; deterministische Aufgaben, Undo,
  korrekte Bust-Slots vs. tatsächlich geworfene Darts, Ziel- und Einheiten-Metadaten.
- 10 zusätzliche Akademie-Lektionen, 20 kuratierte Fragen und 100 generierte
  Rechenübungen. Gesamt 18 Lektionen, 926 Fragen.
- Performance Center: 86 Kennzahlen, Abdeckungsquoten, Vergleich gleicher
  Zeitfenster, Heatmap nach Trefferfeld, H2H, gewichtete Zeitreihe.
- Matchausgänge getrennt von Leg-Ergebnissen, echte Wettkampf-Siege getrennt von Solo.
- Adaptive Trainingspläne, Diagnose, standardisierte Wiederholung, Wochenplan.
- 128 gestufte neue Erfolge, Monatsziele, unveränderte Legacy-XP.
- Karriere-Ladder-Version 2 mit neun Ligen, Majors, Kalender, Historie.
- Web-Vorschau für diese Module inkl. Trainingseingabe, Berichte als JSON.
## Korrekturen
- Master-Out: Rest 1 muss Bust sein; vorher war nur Double-Out geprüft.
- Neue 3-Slot-Checkout-Trainings in Coach-Evidenz berücksichtigt, längere
  Checkout-Budgets nicht mit 3-Dart-Quote vermischt.
- Punkterennen: Bestleistung ist schnellstes erfolgreiches Ergebnis,
  nicht ein hoher Score ohne Erreichen des Ziels.
## Engine / Kompatibilität
- Original Claude-Zwischenrelease 0.3.0 unmodifiziert übernommen.
- X01/Computer/Checkout/Import unverändert gegenüber 0.2.2 (Dateivergleich).
- X01-Wiederholungskennung 0.2.2 bewusst beibehalten; Paketversion 0.3.0 separat.
- Alte Trainings-IDs und Schema, Akademie-Core-API, fünf Karriere-Ligen
  im bestehenden Zustand, Speicher-Key, alte HTML-Datei erhalten.
## Qualität
- 397 Node-Tests, 0 Fehler; 80 neue Tests auf unserer Seite, 52 Engine-Tests
  aus Claudes Zwischenrelease. Vier bekannte defekte Importfälle abgelehnt.
- 2.000 X01-Analyselegs + 875 synthetische Trainings (35.191 Darts).
- 240.000 Spiele der neuen Engine-Modi selbst erneut simuliert,
  keine Abbrüche, beide CSVs byteidentisch zu Claude.
- Live-Browser-Test fehlgeschlagen: Chromium-Binärdatei fehlt.

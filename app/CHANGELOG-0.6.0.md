# Darts Tracker Mobile + Kamera-Basis 0.6.0 (20.12.2026)
- Untere iPhone-Navigation, Mehr-Menü, Safe-Area, helles/dunkles Design,
  kompaktes Scoreboard, Live-Average, echter 501-DO-Average-Verlauf.
- X01-Aufnahme-Modus optional; drei exakte Feldwerte als korrigierbarer,
  persistierter Entwurf. Bestätigung atomar, tatsächliche Darts und Ziel
  bleiben korrekt, Bust/Finish greifen sofort in der Vorschau. Exakte
  Schnellkombinationen (3× S20/T20/MISS). Keine unbestätigten Schätzungen
  von Darts aus einem Aufnahme-Gesamtwert.
- Trefferbild mit kanonischem Kamera-Import, Vorschau, Deduplikation,
  Board-/Kalibrier-/Zielfilter, Positionsdarstellung und Zielpunkt-Fehleranalyse.
  Demo explizit künstlich und nicht speicherbar, keine Live-Autodarts-Verbindung.
- Claude-Engine-Zwischenstand (neue Variantenbots, fünf Spielstile, 121 Ladder)
  vollständig unverändert übernommen. X01 bleibt unverändert. 121-Training
  in der UI weiterhin über vorhandenes unabhängiges Trainingsmodul; Claude-API
  ergänzend enthalten. Neue Bot-Typen in den 12 anderen Spielvarianten wählbar.
- Alte Mode-Engine nur für alte Replay-Verläufe separat beigefügt; keine
  nachträgliche Neuberechnung alter Botwürfe mit neuem Modell. Neuer Replay-Tag
  0.3.0-variant-bots. Legacy-Key und alte X01-Daten unverändert.
- 455 Node-Tests grün (412 aus 0.5.1 + 21 Claude + 22 neue eigene Tests).
  Lokale Browser-Stichprobe auf real gerenderter Desktop-Weboberfläche grün:
  Dashboard, Kamerademo, X01-Entwurf, Bestätigung, Reload, Anzeige der Chips.
  Kein echter iPhone-/Safari-Test.
- Neue private Beta unter bestehendem Site-Link veröffentlicht.
- Neue Claude-Auditbefunde: ATC-Import mit Typ scorer lehnt gültigen Export ab;
  zweites geliefertes CSV hat altes Schema ohne type. Details im Audit.

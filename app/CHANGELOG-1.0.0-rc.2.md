# 1.0.0-rc.2 – Sparring, Checkout und Kamera-Brücke
Basis: private RC1 mit unveränderter Engine 0.10.0. Kein Wechsel auf Claude 0.11.3.
- Persönliches 501-Sparring (gleichauf / +5 / +10), tatsächlicher punktgewichteter 3-Dart-Average aus maximal zehn eigenen abgeschlossenen 501 Straight-In/Double-Out-Matches, einschließlich Solo und Freunde. Einstiegsschätzung bis mindestens drei Matches und 90 Darts; Level wird vor Spielbeginn gewählt und bleibt fest. Zehn vorhandene Bot-Stufen, kein exakt kontinuierlicher CPU-Average.
- Taktischer Checkout für 1–3 Darts, drei Out-Regeln. Übliche Wege für 41–101 und ausgewählte hohe Reste; Varianten bei Ring- und Nachbarfeldtreffern, Bust-/No-Finish-Status; live neu berechnet. Heuristik, keine echten Trefferwahrscheinlichkeiten.
- Windows-Brücke für bereits normalisierte Kamera-Journale: validieren, wiederholt importieren, Korrekturen und Checkpoints prüfen, atomare Datei, Dublettenerkennung, Single-Writer-Lock. Keine Autodarts-Native-API oder Live-Kameraerkennung.
- 10 neue Tests, zusätzlich bisherige RC1-Tests.

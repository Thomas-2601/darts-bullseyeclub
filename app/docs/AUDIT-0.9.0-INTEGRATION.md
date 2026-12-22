# Integrationsaudit 0.9.0

## Basis
ChatGPT 0.8.2 (575 Tests), Claude-Engine 0.8.0 (beide übergebenen src-Verzeichnisse per diff identisch). Gesamtes Engine-Verzeichnis aus Claude-Gesamtpaket übernommen, nicht verändert. engine-compat unverändert.
Nach Merge ohne UI-Änderungen 634 Tests grün. Nach UI und zusätzlichen Regressionen 643/643. Engine-eigener npm test 291/291, Node v24.24.0. Simulierter DOM-Test umfasst 170 Shootout und lokales Doppel mitsamt Abschluss/Speicherung; kein echter Browser oder Gerät.
Vergleich gegen 0.8.2: 20 X01-Aktionslogs (zwei Seeds x zehn Bot-Stufen, bis 30 Aktionen) und 240 Varianten-Aktionslogs (2 Seeds x 10 Stufen x 12 Modi, bis 15 Aktionen; Bottyp Scorer) rekonstruiert, alle identisch. Stichprobe, keine universelle Garantie für echte Nutzerstände.
Keine erneute Massensimulation; die gelieferten CSVs sind übernommen, nicht unabhängig neu gerechnet.

## Entscheidungen
170 Shootout übernimmt Claudes Produktregel: zehn Versuche; je 3/6/9 Darts; Bust setzt nur die Aufnahme zurück, tatsächlich geworfene Darts zählen. Rang erst Trefferzahl, dann Darts erfolgreicher Versuche; bei Gleichstand geteilter Platz. Dies ist eine Produktregel und noch nicht vom Nutzer ausdrücklich bestätigt.
Doppel zunächst 2 menschliche Spieler je Team, lokale Freunde. Straight-In/Double-Out, konfigurierbare X01-Startpunkte und Legs. Teamspiel und 170-Ergebnisse getrennt archiviert, damit Einzelspiel-Averages/XP nicht verfälscht werden. Kein neues Team-Karrieremodell. Pausieren/Fortsetzen über dasselbe lokale active-Aktionsmodell, nicht Claudes separates Pausenformat.
Neue Formate haben eigene Tags; alter X01-Tag 0.2.2 und Varianten-Tags bleiben unverändert, weil produktiver X01-Wurfcode gleich ist und ATC-Importkorrektur nicht den Wurf-Replay verändert.

## Unabhängig reproduzierte Upstream-Probleme
- ENGINE-080-01: playBotShootoutVisit mit Solo-Bot, Seed 123, Stufe 3, 9 Slots wirft 4 Darts. UI-Adapter ruft throwShootout höchstens dreimal auf und bricht beim Aufnahmeende ab.
- ENGINE-080-02: importTeamMatch akzeptiert geändertes teams[0].bot=5 bei menschlichem match.players[0].bot=null. UI erlaubt nur menschliche Doppel und validiert über Replay, nicht über diesen direkten Import.
- ENGINE-080-03: correctVisit verwirft Zielfelder (aim) der unveränderten Aufnahmen. Das verfälscht Zielstatistik. Aus diesem Grund ist die neue Aufnahmekorrektur noch nicht an UI gebunden. Letztes-Dart-Undo bleibt.
- Zusatzprüfung empfohlen: ownership/visit boundaries nach Korrektur, preferredDoubles-Einheit und Out-Regeln in checkout-plan, exakte Bot-Aufnahmeslots im Shootout. Keine vollständige Prüfung dieser Punkte.

## Offen
Turnier-/Liga-Persistenz, Ausbullen und Korrekturfunktion noch nicht UI-integriert; bestehende Karriere unverändert. Keine echte Autodarts-Verbindung, keine Geräte-/Browser-QA, kein vollständiger Rückimport (Team-/Mode-Spiele bleiben im Voll-Export). Kein Online-Multiplayer, Team-Bots, Doppel-K.o.

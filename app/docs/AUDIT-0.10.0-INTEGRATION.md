# Integrationsaudit 0.10.0
## Basis
Engine aus Darts_Engine_MegaUpdate_0.10.0.zip, keinerlei Änderungen an Engine-Quellcode. Bestehende UI-/Moduldaten aus 0.9.4.
## Prüfungen
- Vor eigenen Änderungen: 763 Tests bestanden. 44 zusätzliche Engine-Tests gegenüber 0.9.4.
- Neue Regressionen: sechs Tests für v2-Konfiguration, Tags, Undo/Replay, Backup/Manipulation, Stufenempfehlung, gemischtes Doppel-K.o. Der simulierte DOM-Smoke-Test wurde erweitert.
- Vollständige Suite: siehe test-output.txt. Referenzsimulationen stammen aus Claude-ZIP; keine eigene erneute 1000-Leg-Massensimulation in diesem Integrationsschritt.
## Entscheidungen
- Botversion 2 nur freie neue Partien und neue Turniere mit Computer. Karriere, Team-X01, bisherige Turnierstände unverändert.
- Adaptive Funktion ist bewusst eine optionale Empfehlung, keine zwangsläufige Anpassung. Claude gewichtet Match-Average nach Aufnahmen, nicht Darts. App-Average wird aus tatsächlichen gutgeschriebenen Punkten und tatsächlichen Darts berechnet. Empfehlung ist keine exakte Leistungsprognose. Keine Aufnahme aus fremden Spielern, Bot-only, anderen Regeln oder Turnieren.
- Bestehende Doppel-K.o.-Oberfläche hat einen eigenen validierten Bracket- und Matchnachweis; neuer Engine-Competition-Store bleibt separat verfügbar. Kein zweiter paralleler Speicher für das gleiche Turnier.
- Keine reale Autodarts-Verbindung und kein iPhone-Gerätetest. UI-Smoke-Test nutzt simulierten DOM. Botquoten sind Modellannahmen.
- Desktop-Browser: Startseite, X01-Konfiguration mit allen fünf Spielstilen und Stufenempfehlung, Turnierauswahl mit zehn Computerstufen erfolgreich sichtbar. Laufende ältere Testeinheit nicht verworfen; neues Match im Browser nicht vollständig gespielt. Siehe automatisierte Replay- und UI-Tests.
- Vollständige Suite: 769 bestanden, 0 fehlgeschlagen (Node 24).

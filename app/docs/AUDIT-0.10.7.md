# Audit 0.10.7 – 20.12.2026
Basis: ChatGPT-Release 0.10.6. Engine-Verzeichnis per diff -qr identisch. Keine Migration oder Datenlöschung vorgesehen.
- 9 neue Langzeit- und 6 neue Zielfeld-Tests; gesamte npm-Suite: 863 bestanden, 0 fehlgeschlagen (inkl. simuliertem DOM).
- Browser in verwalteter Vorschau: Trainingscenter geöffnet, Monatsfilter 6 Monate geprüft, sechs Monatszeilen inkl. laufendem Monat, sechs Standardtests mit leeren Werten, Triple-Filter und 20 Feldzeilen geprüft. Teststart bei laufendem High Score zeigt Auswahl Fortsetzen/Verwerfen und weiter/Abbrechen; Abbrechen ließ die laufende Einheit bestehen.
- Bei fehlenden Daten werden Quoten/Veränderungen als unbekannt angezeigt. Mindeststichproben und Zeitfenster sind Produktentscheidungen; kein statistischer Wirksamkeitsnachweis. Zielfeldanalyse unterscheidet nur erfasste Feldtreffer, nicht anatomische Ursachen oder präzise Koordinaten.
- Keine native Autodarts-Verbindung, keine realen Kameradaten, kein echtes iPhone-Gerät geprüft. JSON-Exporte in der UI vorhanden; Download im Browser nicht ausgeführt.
- Aktuelle Claude-Neuentwicklung bleibt separat; keine Änderungen an der Game-Engine.

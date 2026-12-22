# Audit 0.10.8
- Ausgang 0.10.7. Engine und engine-compat unverändert (diff -qr ohne Befund).
- npm test tatsächlich durchgeführt: 874 bestanden, 0 fehlgeschlagen; 11 neue Modulprüfungen, inklusive Abgleich aller Treffer über deterministisches 3-mm-Raster, Winkelprojektion, Bulls, Datenlücken und Zoom.
- Browser: eigenes Lab ohne Sitzungen zeigt Leerzustand, Demo geöffnet (36 künstliche Darts), 6 Fehlwürfe, 7,6 mm mittlerer Zielfeldabstand bei Fehlwürfen; alle 6 in >5–10 mm. Zoom von ±40 auf ±20 gewechselt und gerenderte Grafik visuell geprüft. Keine echten Daten angelegt, Demo nicht gespeichert.
- Abstände entsprechen nominalen Modellflächen, nicht realen Drahtabständen; keine reale Kalibrierung, Messfehlertoleranz oder Kausaldiagnose. Sich überlagernde Punkte erscheinen grafisch übereinander. Kein echtes iPhone, keine live Autodarts-Anbindung, JSON-Download im Browser nicht ausgeführt.

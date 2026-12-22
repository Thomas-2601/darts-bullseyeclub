# R8 Übergabe
App-Basis und Claude-Auftrag sind unverändert gegenüber R7. Kein Anpassungsbedarf für Claude. Sein kommendes Delta auf der App-Basis wird separat geprüft und übernommen. R8 erweitert ausschließlich Camera Lab, lokalen Starter, Tests und Dokumentation; geschützte Dateien nicht in Claudes Arbeit übernehmen.

Neue Schnittstelle (keine Netzwerk-API): camera/src/recognition-benchmark.mjs
- normalizeTrial, normalizeLedger, emptyLedger: Schema darts-camera-benchmark/1.
- mergeLedgers: validierte Übernahme, identische IDs dedupliziert, Konflikte werfen Fehler.
- summarize: Wurfgenauigkeit, steckende Darts, Vorschläge, falsche/fehlende/mehrfache Vorschläge, Feldstatistik, Fehlalarmrate, gemessene Zeiten.
- compare: getrennt nach System, Setup und Version; beschreibende Differenz nur bei Mindestumfang und gleicher Feldverteilung.
- Keine Verbindung zum Match-Protokoll, keine automatisch ermittelten Treffer oder Sensorwerte, keine Einwilligung in Bildaufnahmen.

Praxistest: siehe START-HERE und camera/docs/ERKENNUNGSVERGLEICH-R8.md. Bei nächster Rückmeldung Gerätebericht, Messsitzungen und Vergleichs-JSON gemeinsam auswerten. Lernbilder nur freiwillig und einzeln auswählen. Niemals Rohvideos automatisch übertragen.

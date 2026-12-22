# Audit 0.10.1
Basis 0.10.0, Claude-Engine und engine-compat bytegleich (rekursiver Vergleich). Nur eigene Module, UI und Tests ergänzt.
- Node 24.24.0: 787 Tests bestanden, 0 fehlgeschlagen (18 neue Modul-Regressionen; bestehender UI-Smoke-Test erweitert).
- Browser-Preview: Startseite, Performance Lab, beide Formatvorlagen als Schaltflächen, Demo mit 36 Darts, Messdaten-Qualität, R50 2,0 mm, R90 14,4 mm, 12 vollständige Aufnahmen und häufiger Fehlwurf S20. Prozentraten der einzelnen Dartnummern bleiben bei nur 12 Aufnahmen bewusst leer.
- CSV-Import mit simuliertem File-Change einschließlich Vorschau und Verwerfen getestet. Keine realen CSV-Dateien über Gerätebrowser importiert.
- Keine direkte Autodarts-Verbindung; CSV und JSON sind neutrale eigene Formate, nicht native Herstellerexports. Keine Kameradaten gemessen. Keine native iPhone-/Safari-Geräteprüfung.
- Kennzahlen beschreibend, nicht kausal. Für räumliche Kennzahlen vollständige Zielmessung und einheitlicher Zielpunkt zwingend, für Reihenfolge mindestens 20 vollständige Drei-Dart-Aufnahmen. Schwellen sind Designentscheidungen.
- Kein neuer Datenspeicher und keine Migration, da normalisierte Sitzungen in bisherigem Format bleiben. Revisionen append-only, Demodaten nicht speicherbar.

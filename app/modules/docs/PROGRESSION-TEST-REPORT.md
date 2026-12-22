# Testbericht 0.3.0
Stand 20.12.2026, Node v24.24.0, kein Browser. 38 neue Tests.

| Lauf | Ergebnis |
|---|---|
| Bestehende Statistik-/Trainingsmodule + Progression | 91/91 |
| Gesamtlauf mit unveränderter Claude 0.2.0, Bridge und neuen Modulen | 145/145 |
| Progressions-Demo | ausgeführt, JSON-Ausgabe validiert |
| Bekannte Engine-Fehlerdiagnose | nicht Teil der grünen Suite; siehe vorheriges 0.2.0 Audit |
| Produktive UI, Speicherung und Browser | offen |
 
Nachweise: test-output.txt, docs/combined-test-output.txt, docs/progression-demo-output.json. Neue Tests decken DST/Mitternacht, Streak, Duplikate, Datenisolation, Future-Date-Filter, Trainingsplan-Budgets und alle Ziele, Checkout-Brackets, Academy-Routen und unabhängige Enumeration aller generierten Finishbarkeitsfragen, Wiederholungsintervalle, XP-Caps, Idempotenz, Rekorde und Dashboard ab. 3 neue Trainingsmodi getestet. Originale Engine-Sourcen im Testverzeichnis unverändert (diff geprüft).

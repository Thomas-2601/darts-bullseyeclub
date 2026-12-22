# Testbericht R1 · 21.12.2026
Node v24.24.0, Linux. Alle drei Suiten im kombinierten Arbeitsstand tatsächlich ausgeführt, Exitcode 0.
- App: 1281 bestanden, 0 fehlgeschlagen (docs/test-app.log).
- Camera Lab: 155 bestanden, 0 fehlgeschlagen (docs/test-camera.log).
- Integration: 5 bestanden, 0 fehlgeschlagen (docs/test-integration.log).
- Summe: 1441 bestandene Testfälle über drei Suiten. Kein Hardware-/Browser-/Windows-Test; vorhandene UI-/Medientests sind simuliert.
- Dateivergleich: alle 667 App-Dateien byte-identisch zum gelieferten ZIP; alle 108 Camera-Lab-Dateien byte-identisch zum lokalen Stand 0.11.0-alpha; keine zusätzlichen Dateien in beiden Unterordnern.

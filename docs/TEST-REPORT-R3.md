# Testbericht Windows Test R3 · 21.12.2026
Node v24.24.0 unter Linux. App-Suite, Camera-Suite und Integration getrennt ausgeführt. Zusätzliche fokussierte Wiederholung nach Änderungen. Details in docs/test-app.log, test-camera.log, test-integration.log, test-r3-final-focused.log.
Kein tatsächlicher Windows-/iPhone-/Chromium-/USB-/Video-Gerätetest. UI ist simuliert, die zwei lokalen HTTP-Dienste wurden tatsächlich gestartet. Die Live-Funktion ist ausdrücklich ein Testmodus und keine bestätigte Hardware-Funktion.
Beim Vollbackup-Test zeigte sich zunächst ein Unterschied lediglich in JS-Objekt-Prototypen (null-Prototype vs. normale JSON-Objekte). Der Vergleich wurde auf den tatsächlich gespeicherten JSON-Datenbankstand korrigiert. Der ursprüngliche JSON-Inhalt blieb identisch.

| Suite | Bestanden | Fehlgeschlagen |
|---|---:|---:|
| App (inkl. Engine) | 1291 | 0 |
| Camera Lab | 155 | 0 |
| Integration | 10 | 0 |
| Gesamt | 1456 | 0 |

Zusätzlicher fokussierter Lauf: 9/9 (bereits in Gesamt enthalten). Engine, engine-compat und modules gegenüber R2 unverändert (rekursiver Dateivergleich).

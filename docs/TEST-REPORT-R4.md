# Testbericht R4 · 21.12.2026
Tatsächlich ausgeführt unter Linux / Node v24.24.0:
| Suite | Bestanden | Fehlgeschlagen |
|---|---:|---:|
| Vollständige App-Suite (inkl. Engine) | 1319 | 0 |
| Danach ergänzter UI-Test (simul DOM) | 1 | 0 |
| Camera Lab | 155 | 0 |
| Integration (echte lokale HTTP-Server; DOM simuliert) | 10 | 0 |
| Gesamt | 1485 | 0 |

Zusätzlicher fokussierter Lauf nach Abschluss der Änderungen: 44/44 (bereits oben gezählt). Protokolle test-app.log, test-camera.log, test-integration.log, test-r4-final-focused.log.
Engine, engine-compat, modules und Camera Lab rekursiv gegen R3 verglichen: keine Änderungen. Claudes 0.23-App-Stand ist kumulativ integriert; die von Claude gelieferten Protokolle bleiben in app/out/test-full-02*.log historische Nachweise.
Die 0.22-Testdaten waren Attrappen, nicht produktive Archive. Daher fünf Tests mit echten Engine-Archivdaten statt Attrappen, ursprüngliche Datei separat erhalten. Drei Regressionen zusätzlich. 
Nicht ausgeführt: echte Windows-Geräte, iPhone, Chromium/Safari, reale Kamera- und Videotests, reale Migration von Nutzerdaten. 

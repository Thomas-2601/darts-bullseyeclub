# Testbericht R8 · 21.12.2026
Linux, Node 24.24.0, wirklich ausgeführt.

| Suite | Bestanden | Fehlgeschlagen |
|---|---:|---:|
| App (unverändert R7) | 1344 | 0 |
| Kamera | 195 | 0 |
| Lokale Integration | 11 | 0 |
| Gesamt | 1550 | 0 |

R7: 1541; 9 neue Kameratests und zusätzliche Regressionen in bestehenden Video-/HTTP-Tests. Kamera-Suite nach letzter UI-Änderung erneut ausgeführt. Logs test-r8-*.log. App-Vergleich rekursiv bytegleich. Tests: npm run test:app; npm run test:camera; npm test.

Geprüft: falscher Wurf, fehlende Erkennung, mehrfacher Vorschlag, expliziter MISS, Leerlauf- und Entnahme-Fehlalarme, Importvalidierung und konfliktfreier Wiederholungsimport, Wilson-Intervalle, Latenz, Mindestumfang und identische Feldverteilung, leeres Protokoll, simulierte UI mit Speicherfehler, Importfehler und Änderung in anderem Tab, lokale HTTP-Freigabe, Video-Kopie mit Bestätigung und sichtbarer Korrekturwarnung.

Nicht geprüft: echte USB-Kameras, Autodarts, Windows, iPhone, echte Browser-Ereignisse und reale Videodateien. chromium --version scheitert mit fehlender /usr/lib/chromium/chromium Binary; DOM-Tests sind kein Browsertest. Messprotokoll manuell und noch ohne echte Würfe, keine Aussage über Erkennungsqualität oder Überlegenheit. Keine Freigabe und keine Veröffentlichung. Daten weiterhin getrennt von der App; kein Umbau der Engine.

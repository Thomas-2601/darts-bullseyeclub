# Testbericht R5 · 21.12.2026
Linux, Node 24.24.0. Tatsächlich ausgeführt:
| Suite | Bestanden | Fehlgeschlagen |
|---|---:|---:|
| Unveränderte R4-App inkl. Engine | 1320 | 0 |
| Camera Lab 0.12.0-alpha | 175 | 0 |
| Lokale Integration inkl. Live-Tickets | 10 | 0 |
| Gesamt | 1505 | 0 |

20 neue Kamera-Fälle über R4: 14 Checkpoint-/Validierungsfälle, 1 simulierter 3-Kamera-UI-Ablauf, 4 strenge Fusionsfälle und 1 tatsächlicher HTTP-Dependency-Test. Überprüft: T20/T3/T6 in erster Aufnahme, nur 2 von 3 Kameras leer blockiert, bestätigter Leercheck, T20 in zweiter Aufnahme, Speicherfehler beim nächsten Wurf, Wiederherstellung vier Darts nach simulierter Neuladung und Abschluss. Alle Testbilder synthetisch, kein echter Videostream. Die Testregex für eine Fehlermeldung wurde von „anderem“ auf „anderen“ korrigiert, keine Produktlogik abgeschwächt.
Ein synthetischer 1000-Dart-Checkpoint (Misses, ohne Bilddaten) war 413532 Zeichen groß; Einmallauf encode 12,76 ms, decode 10,84 ms unter Node 24.24.0, kein Browserbenchmark.
App-Verzeichnis rekursiv gegen R4 geprüft: unverändert. Kamera- und Integrationssuiten nach Änderungen ausgeführt. Startschicht-Branding und Paketnamen wurden außerhalb der App angepasst. 
Nicht geprüft: echte Windows-/iPhone-Geräte, echte USB-Kameras, reale Genauigkeit, tatsächliche Videospeicherung, native Autodarts-Anbindung, Mehrtab-Atomarität bei gleichzeitigem Zugriff. Wiederherstellung von Bildern, Videos und offenen Live-Tickets nicht umgesetzt. Neue Messsession nach Restart und Kalibrierung erforderlich; keine automatische Fortsetzung derselben Messsession. Standard-Backups der Darts-App umfassen nicht diesen separaten Kamera-Browserspeicher.

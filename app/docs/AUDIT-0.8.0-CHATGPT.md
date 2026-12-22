# Audit ChatGPT-Teilrelease 0.8.0
- Arbeitsbasis release 0.7.0, Tests vorher 512/512.
- Tests nach Erweiterung 538/538, 0 Fehler, Node 24.24.0, 26 zusätzliche
  Modul-Tests plus erweiterter UI-Smoke (simulierte DOM-Ereignisse).
- Engine und engine-compat per diff -qr identisch zu 0.7.0.
- Bekannte vier X01-Importdefekte unverändert abgelehnt; kein neuer
  Engine-/Bot-Simulationslauf (keine Engine-Modifikation).
- Bekannter nativer ATC-Importfehler bleibt Aufgabe von Claude.
- Performance Lab: synthetisches Demobeispiel, keine echte Kamera oder
  Autodarts-native Daten oder Netzwerkverbindung geprüft. Canonical v2 ist
  eigenes Importformat; spätere Brücke benötigt echte Gerätedaten bzw.
  verifizierte Schnittstelle. Keine automatische Übernahme in X01.
- Trainingsplan: aktuelle Evidenz am Start, kein dynamischer Wochen-Replanner.
  Retest an späterem Kalendertag, nicht zwingend erst nach Ablauf der Wochen.
- Freunde-Rangliste lokal, keine Turnier-/Team-/Online-Logik von Claude übernommen.
- Persönliche Rekorde für 501 SI/DO, kein neues vollständiges Karriere-2.0-System.
- Exam ist lokaler Selbsttest, keine offizielle Zertifizierung.
- Mindeststichproben (5 Legs, 90 Darts; 10/20 Kamera-Darts) sind
  transparente Produktentscheidungen und keine statistische Signifikanz.
- Neue Features wurden im Node-Test und DOM-Smoke geprüft, nicht auf echtem
  iPhone oder Autodarts-Gerät. 0.7.0-Simulationsergebnisse historisch.
- Offene AP: echter Autodarts-Collector nach Prüfung des Systems, flexible
  Reparatur alter Backups, fortgeschrittene Visualisierungen und adaptive
  Programm-Aktualisierung, Karriere-2.0- und Liga-UI nach Claude-Handoff, Online.

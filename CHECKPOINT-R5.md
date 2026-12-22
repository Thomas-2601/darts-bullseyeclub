# Checkpoint R5 (Darts Tracker PRO 1.0 RC) – Stand 21.12.2026

Dies ist KEIN fertiger Release Candidate. Es ist der reproduzierbare Ausgangszustand nach Prüfung der Arbeitsbasis, mit Wiederaufnahmeplan.

## 1. Arbeitsbasis geprüft
- Archiv Darts_Tracker_PRO_Windows_Test_R4.zip entpackt in /home/claude/r4-work/Darts_Tracker_PRO_Windows_Test_R4.
- SHA-256 des Archivs: be4e850dea219aa3a78b3ddec3a2f2a90ab16a775a157bc26f1ce1c9174b5d54 (64 Zeichen). Der Wert im Auftrag hat nur 63 Zeichen und passt deshalb nicht. Der Auftrag-Wert ist vermutlich ein Tippfehler; bitte bestätigen.
- R4-SHA256.json: 836 von 836 Einträgen stimmen überein.

## 2. Baseline (ungeänderte Basis)
- npm run test:app: 1320 bestanden, 0 fehlgeschlagen (Log: r4-logs/baseline-app.log)
- npm run test:camera: 155 bestanden, 0 fehlgeschlagen (Log: r4-logs/baseline-camera.log)
- npm test: 10 bestanden, 0 fehlgeschlagen (Log: r4-logs/baseline-root.log)
- Gesamt: 1485, keine Fehler. Stimmt mit dem Auftrag überein.
- Node-Version der Sandbox: v22.23.5 (Auftrag nennt 24.24.0). Abweichung dokumentiert.

## 3. Geschützte Bereiche
- Bisher keine Änderung. Die Hashes aller Dateien stimmen mit R4-SHA256.json überein, also auch für camera/, tools/, START-WINDOWS-TEST*.bat, TRANSFER-KAMERA-WINDOWS.bat, app/web/live-camera.mjs, camera-view.mjs, local-camera-client.mjs, app/tools/serve.mjs.

## 4. Status der Arbeitspakete
- AP01 Datenintegrität: noch nicht begonnen (Code-Änderungen stehen aus).
- AP02 CPU-Profil: nicht begonnen in R4-Basis. Der Stand aus Claude 0.21/0.23 ist in R4 enthalten.
- AP03 Checkout-Akademie: nicht begonnen.
- AP04 Wettbewerbe: nicht begonnen.
- AP05 Spielkatalog (≥21 Varianten): nicht begonnen. Bob's 27 und 121 Checkout sind laut Auftrag zu prüfen.
- AP06 Leistungscenter und Karriere: nicht begonnen.
- AP07 Oberfläche, Einstellungen, Handbuch: nicht begonnen.
- AP08 Release-Gate: Baseline erfasst. Gate noch nicht erfüllt.

## 5. Wiederaufnahme (Reihenfolge)
1. Arbeitskopie aus dem entpackten R4-Ordner erneut anlegen. Nicht auf älteren ZIPs beginnen.
2. Baseline erneut ausführen: npm run test:app, npm run test:camera, npm test. Erwartet 1320 / 155 / 10.
3. AP01 vollständig: Datenmodell und Konfliktdialog prüfen, additiver Teilimport für Gruppenturniere, Pokale, Profile, Programme, Saison-Missionen und Einstellungen, Liga- und Pokal-Replays, Speicher- und Konflikttests.
4. Danach AP02 bis AP07 in dieser Reihenfolge.
5. AP08: Testmatrix, Changelog, Audit, Handover, Delta-Paket mit Vorher-/Nachher-Hashes, frisch entpacken und alle drei Suiten erneut ausführen.
6. Vor jedem Abschluss: geschützte Dateien erneut gegen R4-SHA256.json prüfen.

## 6. Nicht ausführbar in dieser Umgebung
- Windows-Start, Kameras, iPhone-Safari, echte Browser-Tests, native Autodarts. Diese bleiben Vorbedingung für eine produktive Freigabe.

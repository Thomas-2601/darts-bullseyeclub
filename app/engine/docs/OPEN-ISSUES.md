# Offene Punkte nach 0.8.0 (ehrlich)

## Status der Arbeitspakete C01–C12
| Paket | Stand | Was fehlt |
|---|---|---|
| C01 Persistenz | Logik fertig und getestet | Keine Speicherung auf dem Gerät; keine Migration aus Datenbanken; Oberfläche fehlt |
| C02 170 Shootout | Logik fertig, Regel nach AUDIT-0.6.0 | Teamvariante; Oberfläche; Bust-Regel ist eine Produktentscheidung, nicht geprüft |
| C03 Team- und Doppelspiele | Logik fertig für X01 | Teams im 170 Shootout und Doppel-Turniere fehlen |
| C04 Ausbullen, Anwurf | Logik fertig | Realistische Wurfverteilung fehlt; kein Abbild echter Würfe |
| C05 Pause/Fortsetzen | Logik fertig | Keine Zeitquelle in der Engine; Oberfläche fehlt |
| C06 Korrektur | Logik fertig, auch mit Computer | Nutzerhinweis, dass Computerwürfe nach Korrektur neu entstehen |
| C07 ATC-Import | Behoben und getestet | keine |
| C08 Taktik, adaptive Schwierigkeit | Taktik nur im 170 Shootout; Leistungsanpassung als Funktion | X01-Bot nutzt keine Taktik; Leistungsanpassung nicht im Spielfluss |
| C09 Checkout | Logik fertig | Kein Ranking nach echten Trefferquoten der Spieler |
| C10 Dart-Eingabe | Schnittstelle und Regeln fertig | Autodarts-Anbindung fehlt; Kalibrierung der Koordinaten fehlt |
| C11 Kompatibilität | Bestehende Formate und Importe unverändert (X01 Format 3, ATC Version 1) | Nicht gegen alte gespeicherte Dateien aus Produktion geprüft |
| C12 Qualitätssicherung | Tests und Simulationen laufen | Browser-Tests und Gerätetests fehlen |

## Technische Lücken
- Doppel-K.o.-Turnier (Double Elimination) ist nicht umgesetzt.
- Pause hat keine Uhr in der Engine; der Zeitstempel kommt von außen.
- Speicherung von Turnieren und Ligen ist nur als Datenformat vorhanden; kein Ablageort.
- Die Duplikaterkennung der Dart-Eingabe kann zwei echte identische Würfe in derselben Millisekunde zusammenfassen.

## Modelle ohne Messung
- Trefferwahrscheinlichkeiten der Computer-Gegner (alle Modi).
- Wurfdauer, Leistungsanpassung, Ausbull-Verteilung, Koordinaten-Geometrie.

## Nicht in dieser Engine
- Benutzerkonten, Cloud, Online-Spiel, native App, Gerätetests, Benutzerhandbuch mit Screenshots.
- Karriere 2.0 und Leistungscenter (AP 04/05). Diese gehören ChatGPT bzw. Codex.

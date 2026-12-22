# Spielbare Testversion 0.27.1 – Hinweise für morgen

Status: spielbar, NICHT freigegeben (keine Version 1.0). Automatisierte Tests grün (App 1396, Kamera 195, Wurzel 11). Nicht geprüft: realer Kameratest, Windows- und iPhone-Test, Browser-Test.

## Vor dem Spielen
1. Im Menü „Datensicherung“ einen Export machen und die Datei aufbewahren.
2. Start über START-WINDOWS-TEST.bat (Windows) bzw. START-WINDOWS-TEST-ALTERNATIV.bat.

## Was zuverlässig funktioniert (automatisiert getestet)
- X01-Partien (501, 301 u. a.), Doppel-Partien, Checkout-Berechnung
- Computergegner mit Stärkeprofil; Ziel aus dem Spielerprofil
- Turniere, Ligen, Gruppen, Wettbewerbe mit Ergebnisprüfung
- Datensicherung: Import wird vor dem Übernehmen geprüft; fehlerhafte Daten werden mit Grund abgelehnt
- Voller Speicher: die Änderung wird abgelehnt, der alte Stand bleibt erhalten

## Bekannte Einschränkungen
- Kameraerkennung: noch nicht im Realbetrieb mit den drei Kameras geprüft (Aufgabe ChatGPT).
- Doppelte IDs im bereits gespeicherten Datenbestand werden beim Laden nicht geprüft (nur beim Import).
- Formanpassung des CPU-Ziels ist heuristisch, nicht kalibriert.
- Gruppenergebnisse sind manuell eingetragene Legs ohne Spielprotokoll.
- Checkout-Akademie (AP03), vollständige Wettbewerbs-Oberfläche (AP04), Karriere-Audit (AP06) und Release-Gate (AP08) sind nicht abgeschlossen.

## Bitte morgen melden
- Absturz, Fehlermeldung oder falsche Zahl: kurze Beschreibung und Zeitpunkt
- Ob der Export aus dem Menü funktioniert hat

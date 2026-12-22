# Protokoll Engine 0.14.0-interim (21.12.2026)

## Ausgangslage
Gesamtpaket RC11 mit Engine 0.13.0-interim. Integrationsaudit von ChatGPT: starter-Fehler in den Werkzeugen, Wiederverwendung des Misch-Seeds je Leg. Auftrag: AP01–AP07 nach Priorität.

## Durchgeführt
1. Befund des Audits reproduziert: Zahlen-Starter wurden ignoriert, Legs begannen bei Spieler 0. Die 0.13-Starter- und Sitzbefunde sind damit Artefakte. Gelöst durch Ablehnung und Werkzeugkorrektur.
2. Stärke v2 eingeführt. Stufenfolge je Spieler und Leg aus Match-Anfangszustand, Seed, Spielerindex und Aufnahme. Undo, Export, Import und Replay getestet.
3. Simulationswerkzeug neu (Pläne sim und duel, Rohsummen, Engine-Hash im Schlüssel). Konfidenzintervalle über die Delta-Methode.
4. Kalibrierung für 301/501/701/901 auf Entwicklungs-Seeds 101/102 (Sekantenverfahren, gemeinsame Zufallszahlen). Zwei Ziele im Modus 301 nicht erreichbar; Höchstwert 100 wird erzwungen.
5. Validierung auf unabhängigen Seeds 201/202, je 2000 Legs. Alle 74 Zeilen innerhalb ±3.
6. Duelle mit 2×2-Schichtung über Sitz und Anwurf: gleiche Ziele 0,50; +5 bei 0,59–0,61; +10 bei 0,67–0,73. Sitz- und Anwurfeffekt unter 0,004.
7. Checkout-Fixtures für alle genannten Reste.
8. Engine-Suite 542/542, RC11-Kandidat 1189/1189 nach Entfernen der fehlerhaft benannten Duplikatdatei (5 Tests). Siehe Testbericht.

## Entscheidungen
- Stärke v2 ist neu, nicht Ersatz. v1 bleibt replaybar, aber als fehlerhaft gekennzeichnet.
- Zahlen als Anwurf werden hart abgelehnt. Kein stiller Fallback.
- Ziele, die im Modus nicht erreichbar sind, werden abgelehnt statt gekürzt.
- Die Kalibrierung ist eine Tabelle im Code, kein Laufzeitfit, damit Spiele reproduzierbar bleiben.
- Keine Aktivierung in der App.

## Fehler während der Arbeit (ehrlich)
- Die Sekantenverfahren-Kalibrierung konvergierte zunächst nicht (Restabweichung 1,8 bei Ziel 55). Ursache: Match-Seeds hingen vom Ziel ab. Gelöst durch gemeinsame Zufallszahlen.
- Ein Test prüfte Ziel 60 als variabel; bei 60 ist das Mischgewicht 0. Test auf 65 geändert.
- Ein Test erwartete einen Fehler für Restwert 0; das Verhalten („Leg beendet“) ist richtig. Test angepasst.
- Eine Zusicherung in ap01-st01-integration prüfte Version 2 als ungültig. Jetzt Version 3. Das ist eine bewusste Schnittstellenänderung.
- Löschbefehl für einen Arbeitsordner wurde von der Sicherheitsprüfung gestoppt; nicht umgangen. Neue Ordner verwendet.
- Beim ersten Paketieren fehlte out/ im Engine-Paket; drei Tests scheiterten frisch entpackt. Behoben.

## Nicht erledigt
Siehe docs/STATUS-0.14.0-INTERIM.md und docs/OPEN-ISSUES-0.14.0-INTERIM.md. Insbesondere AP04, AP05, AP06 nicht begonnen; fünf Spielstile, reale Profile, Benchmark offen.

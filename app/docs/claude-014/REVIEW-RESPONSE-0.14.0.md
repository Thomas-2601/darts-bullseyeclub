# Antwort auf das Integrationsaudit RC11 (21.12.2026)

## P0 Starter-Konfiguration (bestätigt, behoben)
- Befund: strength-sim und strength-duel übergaben den Anwurf als Zahl. createMatch ignorierte sie durch Object-Spread. Alle Legs begannen damit bei Spieler 0.
- Korrektur: Werkzeuge nutzen {policy:'fixed', first}. createMatch lehnt Zahlen ausdrücklich ab (TypeError).
- Nachweis: tests/ap01-014-stream.test.js prüft Anwurf je Leg; die Diagnose (out/rc11-strength-seat-diagnosis.json) ist durch die Simulation 0.14 ersetzt.
- Konsequenz: Der 0.13-Sitzbefund und die 0.13-Starter-Befunde waren Artefakte. Mit korrektem Anwurf beträgt der Sitzeffekt unter 0,004, der Anwurfvorteil unter 0,004 (docs/SIMULATION-DUELL-0.14.0.md).

## Wiederverwendung des Misch-Seeds je Leg (bestätigt, behoben für v2)
- Befund: Die Stufenfolge hing nur an Seed und globaler Aufnahmenummer und war deshalb in jedem Leg identisch.
- Korrektur: Stärke v2 leitet die Folge zusätzlich aus dem Anfangszustand des Match-RNG (initRng) und dem Spielerindex ab. Legs haben unterschiedliche Anfangszustände.
- Nachweis: Tests „anderer Match-Anfangszustand ergibt andere Folge“ und „Spieler 0 und 1 unabhängig“; Mischanteil im 4σ-Band.
- Version 1 bleibt unverändert (Legacy).

## Kalibrierung und Metriken
- Keine Freigabe der Rohzahlen aus 0.13. Neue Kalibrierung auf getrennten Seeds, Validierung auf 201/202 mit je 2000 Legs: alle Ziele innerhalb ±3 (größte Abweichung 1,16 bei 301/90).
- First9: nur vollständige Neun-Dart-Teile, unvollständige separat gezählt (Feld f9Partial).
- Checkout: Doppelversuche gemäß Aim-Mult 2 bei Rest ≤ 170, nicht jeder Dart mit Rest ≤ 170.
- Konfidenzintervalle nach Delta-Methode; die Zahlen aus 0.13 sind nicht mehr Grundlage.

## Nicht übernommen
- App-Host-Gate unverändert. Stärke v2 wird nicht aktiviert.
- Keine UI-Änderung. Keine Änderung an modules/, web/, tests/ (Root), engine-compat/.

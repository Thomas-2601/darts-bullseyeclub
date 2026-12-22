# RC9: Formcheck PRO und Persönlicher Coach 2.0
Stand 21.12.2026

## Bedienung
Leistungscenter → 7/30/90 Tage → Formcheck PRO. Vergleich mit gleich langem unmittelbar vorherigen Zeitraum. Detailansicht zeigt Stichproben, Abdeckung und typische Tageswerte. Die persönlichen Ziele unten bearbeiten. Der Coach ist auch im Trainingscenter verfügbar; die Zeitraumwahl aus dem Leistungscenter gilt für beide Ansichten. Empfohlene Einheit starten führt in die bestehende Trainings-Engine (aktive Einheit bleibt über bisherigen Konfliktdialog geschützt). Formbericht kann als JSON gesichert werden. Die Empfehlung wird aus dem aktuellen Bestand neu berechnet, nicht als neues dauerhaftes Trainingsprogramm gespeichert.

## Schnittstellen
modules/src/form-coach.mjs exportiert:
- formReport(data,{playerId,asOf,timeZone='Europe/Berlin',days=30,goals=DEFAULT_GOALS}): current/previous mit Zeitfenster, Legs, aktiven Tagen, metrikspezifischen Tagesstichproben; metrics.average/first9/checkout mit Wert, Stichprobe, Abdeckung, Tagesmedian, adequacy, delta, dayDelta, status, unit, threshold und Zielwert.
- coachNext(data,options): focus, kind (baseline/practice/retest), mode, options, completedToday, nextDay, reason, evidence, optional targetEvidence, report, notice. data.legs sind adaptierte Legs, data.training sind vollständige replaybare Trainingsdatensätze. Keine Speicherung durch Module, kein DOM, keine X01-Änderung.

## Formregeln
Nur eigene 501 Straight-In / Double-Out Legs bis asOf; unbekannte In-Regeln ausgeschlossen. Lokale Kalendertage in Europe/Berlin. Aktueller Zeitraum enthält heutigen möglicherweise noch laufenden Tag. Alte Lücken bleiben unbekannt. Alle geeigneten Legs gehen gepoolt ein; der typische Spieltag ist Median der ausreichend gemessenen Tageswerte.

| Messwert | Mindeststichprobe pro Zeitraum | Mindeststichprobe pro Tag | Abdeckung | Mindeständerung |
|---|---|---|---|---|
| 3-Dart-Average | 90 echte Darts / 5 Legs | 15 Darts | 100 % | 3 Punkte |
| First 9 | 10 auswertbare Legs | 2 auswertbare Legs | 80 % | 3 Punkte |
| Checkout-Dart-Quote | 20 bekannte Versuche | 5 bekannte Versuche | 80 % Klassifikationsabdeckung | 5 PP |

Mindestens 3 hinreichend erfasste Spieltage in jedem Zeitraum. Verbesserung/Rückgang nur, wenn gepoolter und typischer Tageswert jeweils den Schwellenwert in derselben Richtung erreichen. Stabil = beide unterhalb; sonst uneinheitlich. Bei unzureichenden Daten kein Delta-Urteil. Kein Signifikanztest, kein kausaler Nachweis und keine Korrektur für Gegnerstärken oder Spielkontext. Die Schwellen sind als Produktheuristik gewählt.

## Coach
Größte relative Lücke zu ausreichend gemessenem persönlichem Average-/Checkout-Ziel bestimmt den Schwerpunkt. Der Coach verwendet getrennte tatsächliche Zielübungen (exakte Segmentübungen mit jeweils 30 Darts, letzte pro lokalem Tag, letzte 6 Tage innerhalb 90 Tagen, mindestens 2 Tage), um Triple-/Doppel-Ziele zu wählen. Keine Mischung von Match- und Trainingsquoten. Bei fehlender zielbezogener Messung zunächst High Score (10 Aufnahmen) oder fester Rest 40 (10 Versuche / 3 Darts). Ohne belegte Ziellücke rotiert der Coach die Referenzen High Score, D20 (30 Darts) und Rest 40 nach frühestem letztem Testdatum; fehlende zuerst. Bereits heute absolvierte identische Empfehlung wird nicht erneut als Start angeboten. Das ist keine Sperre anderer Übungen und kein garantierter Trainingserfolg. Kein gespeicherter A/B-Plan; vorhandene Programme und Match-Nachtraining bleiben unabhängig.

## Audit / Integration
Engine und Engine-compat unverändert. Kein neues Speicherfeld, keine Datenmigration. Tests prüfen leere/kleine Stichproben, Spielerisolation, verschiedene Regeln, Zukunft, Abdeckung, Richtung, gemischte Signale, Triple-/Doppelübungen, Tageswiederholung, Rotation und simulierten Trainingsstart. Browser-/iPhone-/Autodarts-Hardwaretest nicht durchgeführt. Keine Änderung der veröffentlichten Web-App.

Testergebnis Node 24.24.0: 986/986 bestanden (21.12.2026).

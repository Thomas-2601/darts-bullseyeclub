# ChatGPT PRO – Integrationsvertrag
ESM via modules/src/index.mjs; keine Abhängigkeiten und keine Engine-Änderung.

## Performance Lab (performance-lab.mjs)
normalizeLabSession(input,{playerId,allowDemo=false}) prüft das eigene,
nicht offizielle Autodarts-Schema darts-tracker.capture-session.v2.
Eingabe-Felder:
- schema, source ("autodarts" oder "measurement"; "demo" nur ausdrücklich).
- boardId, calibrationId, sessionId, equipmentId: nichtleere Strings <=100.
- revision: 1..1000. startedAt, endedAt: ISO Zeitstempel mit expliziter Zone,
  Sekunden, gültiges Kalenderdatum. coordinates: board-mm-x-right-y-down.
- darts: 1..3000 Objekte mit id, visitId, dartNo, capturedAt, hit, target,
  position, targetPosition. id und visitId stabil vergeben, dartNo
  lückenlos 1..3 pro zusammenhängender Aufnahme. Chronologisch.
  hit = MISS/S1–S20/D1–D20/T1–T20/SB/DB, target optional, kein MISS.
  position und targetPosition optional mit x,y in realen mm, x rechts, y unten,
  0/0 = Bull-Mitte. Nicht aus Feldlabel rekonstruieren. Zielpunkt muss zu
  Ziel-Feld passen. Treffer-/Koordinatenkonflikt bleibt sichtbar und räumlich ausgeschlossen.
normalizeLabSession gibt kanonischen Snapshot inkl. lokaler playerId aus.
labHistory(history,incoming) revalidiert Snapshot und liefert {history,added}.
Revisionen müssen lückenlos sein. Identität = Quelle + Board + Session-ID;
Player, Kalibrierung, Setup, Startzeit bleiben fest. Gleiche Revision und Daten
sind idempotent, anderer Inhalt Konflikt. Wurf-ID darf nicht in anderer
Sitzung derselben Quelle/Board vorkommen. Eine neue vollständige Revision
darf Darts entfernen/korrigieren, alte Snapshot-Version bleibt im Verlauf.
Limit 10.000 Darts über alle Snapshots; Browser-Speicher kann vorher voll sein.
latestLabSessions(history,playerId): nur neueste Revision je Sitzung.
labTargetReport(session,target): Treffer, Feldverteilung, Nachbar-/Ringabweichungen,
3-Dart-Gruppierung nur vollständige Aufnahme mit gültigen Koordinaten und gleicher
expliziter Zielposition; Mittelwert maximaler paarweiser Entfernung,
mittlerer Paarabstand. Erstes/letztes Drittel in Dartanzahl, mindestens 10 je Abschnitt.
Distanzvergleich nur bei >=10 räumlich nutzbaren Zielpunkten pro Abschnitt
und einem einzigen expliziten Zielpunkt. Kein Beweis für Ermüdung.
equipmentComparison(sessions,target): separate Quelle/Board/Kalibrierung/Setup,
mind. 20 Darts für Quote bzw. 20 räumlich nutzbare Zielpunkte für Abstand.
Nur gleiche Bedingungen vergleichen; Zielposition wird separat ausgegeben.
labRecommendations(session): bis zu 3 schwächste exakt erfasste Ziele
nach geglätteter Quote, mind. 20 Würfe, Vorschlag 30-Dart Segmenttraining.
Keine Übernahme in X01, keine Verknüpfung zu v1 Kamera-Statistik, keine Doppelzählung.
labDemo: bewusst synthetische, nicht speicherbare Testdaten.

## Trainingsprogramm (training-program.mjs)
createProgram(data,{programId,playerId,asOf,timeZone,weeks,days,minutes,goal}):
4/8/12 Wochen, 2..7 eindeutige ISO-Wochentage, 20/30/45/60 Minuten.
Erste und letzte Sitzung standardisiert: 10 High-Score-Aufnahmen, 30 D20,
30 D16; Entwicklungsblöcke basieren auf dem Coach zum Erstellzeitpunkt.
Zeiten sind Schätzungen; der Plan passt sich nicht automatisch nach jeder
Einheit an. programBlock(p,blockId) löst eindeutige Block-ID auf.
linkProgramTraining(p,blockId,session): nur valide, abgeschlossene passende
Session desselben Players und derselben Konfiguration, ID darf nicht erneut
im Programm verwendet werden. programProgress(p,records,{asOf}): wiederholt
Auswertung aus Records, kein Vertrauen in gespeicherte Score-Werte; Status
done/overdue/today/upcoming, verwaiste Links nicht gewertet.
Eingangs-/Retest-Differenz nur bei späterem Kalendertag, nicht automatisch
Nachweis einer 4/8/12-Wochen-Wirkung, Termine sind Vorschläge.
Web speichert Übung und Verknüpfung atomar im selben lokalen Objekt.

## Clubhouse (clubhouse.mjs)
friendLeaderboard(legs,people,{asOf,days,timeZone}): nur genau zwei bekannte
menschliche Spieler, 501 Straight-In Double-Out, Fenster 7/30/90/365 Tage,
Average-Rang ab 5 Legs und 90 bekannten Darts, exakte Gleichstände gleicher
Rang. Keine Bots, keine Trainingsdaten. Checkout-Quote nur bekannte Versuche.
personalRecords(legs,opts): alle eigenen 501 SI/DO Legs; höchste Aufnahme,
höchstes Finish, kürzestes gewonnenes Leg und 180er.
createCheckoutExam({examId,playerId,seed,startedAt,level}), checkoutExamState,
answerCheckoutExam(exam,route): 10 deterministisch ausgewählte unterschiedliche
gültige Frage-IDs, gespeicherte Antworten erneut geprüft, erst bei 10 Antworten
bestanden ab 8 korrekten. 2–40/41–100/101–170; max. 3 Darts, Double-Out,
mehrere gültige Wege akzeptiert. Kein beaufsichtigter oder offizieller Test.
Keine Änderung an der bisherigen Akademie-Historie.

## Persistenz / Integrationsgrenzen
Optional neue Namespaces labHistory, trainingPrograms, checkoutExams im
bestehenden darts-tracker-next-v1 Objekt. Keine Migration alter Einträge nötig.
Bestehender JSON-Backup exportiert neue Felder; vollständiger Backup-Rückimport,
Cloud-Sync, Online-Freunde und native Autodarts-Verbindung sind nicht enthalten.
Claude: bei neuer Engine prüfen, ob externe Ereignisidentitäten zum eigenen
Sitzungsformat passen; Adapter getrennt implementieren.

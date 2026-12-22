# Persönliches Match-Nachtraining RC5
Stand 2026-12-20. Grundlage RC4, stabile Engine 0.10.0 und engine-compat unverändert.
## Ablauf
Statistik → Matchanalyse → Vier Einheiten planen. Unter Training den Plan auswählen. Ausgangstest, zweimal identische Übung, Wiederholungstest. Maximal eine Einheit je Kalendertag in Europe/Berlin; wenn eine Übung über Mitternacht dauert, zählt der Abschlusstag. Alle Termine sind frühestmögliche Termine, keine Zwangsfrist. Es gibt je Ursprungsmatch einen Plan. Der konkrete Fokus wird bei Anlegen eingefroren und aus dem Ursprungsmatch nachvollziehbar abgeleitet (RC4-Regeln).
- Scoring: High Score 10 Aufnahmen, 3-Dart-Average auf tatsächliche Trainingsdarts.
- Doppel: 30 Darts auf ausgewähltes Feld, Trefferquote.
- Checkout: 10 Versuche mit drei Darts ab demselben Rest, Erfolgsquote je Versuch (nicht Doppelversuchsquote).
Baseline/Rücktest zeigen absolute Differenz in Punkten bzw. Prozentpunkten. Keine Ziele automatisch erfunden. Übertrag auf reale Matches separat: bis zu fünf letzte Partien bis Planerstellung und die ersten fünf nach dem Wiederholungstest; gleicher X01-Modus, In-Regel, Out-Regel; je mindestens drei Matches und 90 Darts mit vollständiger Dartzahl für Average, 10 finishbare Aufnahmen je Gruppe für Aufnahmen-Checkout-Quote. Zeitpunkt ist Matchabschluss, nicht Matchstart. Vergleich ist deskriptiv, keine kausale Aussage. Bei späterem Import älterer Partien kann sich die Vergleichsstichprobe ändern.
## API
modules/src/match-followup.mjs: createFollowup(adaptedMatches,{matchId,playerId,createdAt}), followupProgress(plan,matches,records,{asOf,playerId}), linkFollowup(...,{sessionId,asOf,playerId}), followupPortfolio(plans,matches,records,{asOf,playerId,claimed}). Pure Funktionen. Fortschritt und Transfer werden aus tatsächlichen Trainingsevents und Matchdaten neu berechnet. Nur eine Übung pro Tag; Linkreihenfolge, Profil, Config, Zeit und Indizes werden validiert. Kein Vertrauen in gespeicherte Ergebniswerte.
## Persistenz
Optionale additive DB-Eigenschaft matchFollowups: [{schemaVersion:1,matchId,playerId,createdAt,mode,options,config,reason,links:[sessionId,...]}]. Max. 100 Pläne. Kein Migrationserfordernis. Active.followupLink:{matchId,phase}. Abschluss schreibt Session und Link gemeinsam; Undo, Pause, Verwerfen über bisherigen Flow. Keine Trainings-Mehrfachzuordnung mit anderen Nachtrainingsplänen oder vorhandenen Trainingsprogrammen.
Verifizierter Backup-Import: Pläne nur bei vorhandenem Ursprungsmatch und replay-validierten Sessions; kompatible Fortschrittserweiterung, ältere Präfixe bleiben unverändert, divergierende Links/Definitionen abgelehnt. Fehlendes Ursprungsmatch (z. B. nicht importierter Karriere-Spielplan) überspringt Plan, Training bleibt erhalten. Keine Löschung. JSON-Bericht pro Plan.
## Abgrenzung
Vier Einheiten wiederholen dieselbe Übung; keine automatische Schwierigkeitsänderung. Ein natürlicher Ausreißer kann die beobachtete Differenz beeinflussen. Wiederholung nach Kalendertag (nicht 24 Stunden). Trainingsziel ist eine Empfehlung, kein diagnostizierter Defekt. Kein echter Gerätetest, keine Live-Kamera.
## Tests
9 neue Modul- plus 5 Integrationsfälle, erweiterter simulierter DOM-Smoke. Vollsuite 934/934 bestanden. Vergleichskopie mit Claude 0.12.0 (strength.js) 1067/1067, Engine nicht übernommen. Siehe REVIEW-ENGINE-0.12.0-STRENGTH.md.

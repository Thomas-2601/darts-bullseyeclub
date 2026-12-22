# Neue Schnittstellen 0.3.0
Alle Exports kommen aus src/index.mjs oder den jeweiligen neuen Modulen. Kein externer Dienst; Zeit/Spieler-ID werden vom Host bereitgestellt. Standard-Zeitzone Europe/Berlin. asOf ist ein ISO-Zeitpunkt; keine Nutzung einer versteckten Systemuhr.

## 1. Coach: coach.mjs
Beispiel:
    const opts={playerId:'p1',asOf:'2026-12-20T12:00:00Z',timeZone:'Europe/Berlin'};
    const evidence=coachAssessment(trainingRecords,opts);
    const plan=createTrainingPlan(trainingRecords,{...opts,minutes:20,goal:'balanced'});
    const weekly=createWeeklyPlan(trainingRecords,{...opts,days:[1,3,5],minutes:20});

- Eingabe: ausschließlich abgeschlossene Trainingsrecords aus trainingSessionsV1. Records aus Events neu berechnen, andere Spieler und zukünftige Trainings ausschließen. Entwürfe ohne endedAt bleiben außen vor; ungültige Records/duplizierte IDs führen zu Fehler statt falschen Raten.
- coachAssessment: windowDays 1–365, Standard30; minAttempts Standard10. Trefferquote pro explizitem D/T-Ziel. Glättung (hits+2)/(attempts+4), niedrigste Quote zuerst; Rohquote und Anzahl sichtbar. Keine Schätzung bei zu wenigen Würfen. Checkout-Gruppen 2–40,41–80,81–120,121–170; nur 3-Slot-Aufgaben, keine Vermischung von 1-/9-Dart-Formaten. Erfolge / Aufgaben, nicht Doppelquote.
- createTrainingPlan: minutes ganzzahlig 5–60; goal balanced/scoring/doubles/checkout/precision; dartsPerMinute Standard6, 4–12. Jede block enthält id, goal, mode, options, estimatedMinutes, reason, evidence. Blockoptionen gegen bestehende createSession validiert. Blockdauer aus Dartbudget geschätzt (inkl. einer Minute Overhead), kein realer Timer. Bei 80%+ in ausreichend belegtem Checkout-Bereich nächste höhere Gruppe; bei niedrigeren Quoten gezielte Wiederholung, keine künstliche Einstufung. Ist kaum Datenmaterial vorhanden, Grundlagenübungen.
- createWeeklyPlan: days ISO-Wochentage Montag=1 bis Sonntag=7, jeweils nächstes Auftreten innerhalb kommender 7 Kalendertage inkl. heute; gleicher aktueller Evidenzstand für alle Blöcke. Dauer und Termine geschätzt, keine automatische Terminplanung oder Benachrichtigung.
- Aufrufer startet je Block Session mit createSession(block.mode,{id,playerId,seed,startedAt,options:block.options}). Fortschritt über recordDart, evaluate, undo und appendTraining. Plan wird nach neuen Daten neu erzeugt; laufende Blöcke nicht nachträglich ändern.

## 2. Academy: academy.mjs
8 Lektionen: Board, X01, Doppel, Restrechnen, Finish, Setup/Bogey, Druck, Statistik. 806 Fragen, davon 285 konkrete Checkout-Wege, 507 generierte Ja/Nein-Fragen zur mathematischen Finishbarkeit und 14 kuratierte Multiple-Choice-Fragen. Die generierten Aufgaben sind Kombinationen von Restwert und Dartanzahl, keine 806 handgeschriebenen Unterrichtstexte.

- LESSONS: id,title,text,practice (Mode-ID).
- questions({lesson?,kind?}): öffentliche Fragen ohne Lösung. kind choice oder route. Choice options enthalten id und Text. Route rest,darts,rule.
- checkAnswer(questionId,answer): choice-ID als String, Route als Array kanonischer Field-Labels z.B. ['T10','D16']. Alle mathematisch gültigen Double-Out-Wege mit höchstens vorgegebener Dartanzahl akzeptiert. Keine Aussage, welcher Weg taktisch optimal ist; das bleibt Claudes Checkout-Engine. MISS ist kein Bestandteil einer geplanten Finishroute.
- recordAnswer({id,playerId,questionId,answer,answeredAt}): versioniertes Event mit berechnetem correct. Ergebnis aus Event neu rechnen, nicht importiertem correct vertrauen.
- appendAcademyAnswer(db,entry): additive academyAnswersV1-Liste, idempotent bei identischer ID/Eintrag, Konflikte werfen Fehler. Keine direkten Writes. Bestehende Daten unverändert.
- academyProgress(records,opts): Versuche/Richtig/uniqueCorrect, Lektionen mit bestanden/required, due, per-question Statistik. Lektionen zählen als bestanden, wenn alle zugeordneten kuratierten Grundlagenfragen zuletzt richtig beantwortet wurden. Generierte Varianten separat üben. Falsch → sofort fällig; korrekt → 1/3/7/14/30 Tage nach Serie richtiger Wiederholungen, mehrfach richtig am gleichen Kalendertag beschleunigt das Intervall nicht.
- reviewQueue(records,{...opts,limit:10,lesson?}): fällige Fragen zuerst, dann neue, keine Doppelung. Lokale Lernlogik, kein Prüfungs-/Manipulationsschutz.

## 3. Fortschritt/Dashboard: progress.mjs
    const model=dashboardModel({training:db.trainingSessionsV1??[],academy:db.academyAnswersV1??[],legs:canonicalLegs},opts);

- playerProgress: vollständige Neuberechnung aus Trainings-/Lern-Events und abgeschlossenen kanonischen X01-Legs; keine zusätzliche XP-Datenbank nötig.
- XP: 1 pro tatsächlichem Trainingsdart, je abgeschlossener Session max60, pro lokalem Tag max200; erstmals richtige Academy-Frage +5 (max50/Tag). Wiederholung derselben Frage bringt keine weiteren XP. X01-Statistiken vergeben keine XP; sie steuern Achievements. Level = floor(sqrt(XP/100))+1, nächste Schwelle = 100*level². Rangbezeichnungen sind Motivationslabels, keine sportliche Leistungsbewertung.
- 15 Achievements mit actual,target,unlocked; aus Daten abgeleitet, keine persistenten unlock Flags.
- Streak: mindestens 5 Trainingsdarts insgesamt pro lokalem Tag; gestern zählt als laufende Serie, solange heute noch nicht trainiert wurde. longest historische Serie. Quiz allein zählt nicht als Darttraining.
- challenges: Tagesziele 30 Darts und 15 explizite Doppelwürfe; Wochenziele 150 Darts und mindestens 5 Darts an 3 Tagen, Woche Montag–Sonntag. Ziele bewusst fest gewählt; keine Belohnungsbuchungen, kein mehrfacher XP-Claim.
- records: je Modus + normalisierte Konfiguration; Clock-Minimaldartzahl nur bei komplettem Clock, andere höchste Scores. Nachträgliche Löschung/Korrektur der Quelle aktualisiert Rekorde.
- dashboardModel: progress, periods[7,30], 30-Tage-Kalender, challenges, 5 letzte Trainingseinheiten. Average/Checkout basieren auf dem vorherigen Statistikmodul; null bei unbekannten Daten, echte 0 bei bekannter Nullleistung. Keine UI.
- player-history.mjs: calendarDay, shiftDay, streak, completedTraining, configKey. Kalenderrechentage unabhängig von Sommerzeit.

## 4. Neue Trainingsmodi
Die bisherigen 14 Mode-IDs und gespeicherten Session-Configs sind unverändert. Neu:
- double-elimination: alle D1–D20 (+DB optional), ein Wurf pro Zielwechsel; Treffer entfernt Feld, Fehlwurf stellt es hinten an. Score = entfernte Ziele; Ende alle entfernt oder limit (Standard90, 1..1000).
- target-switch: seed-basierter Wechsel, kein direkt wiederholtes Ziel; pool all/single/double/triple, limit Standard30. Score = exakte Zieltreffer.
- scoring-consistency: rounds Standard10, targetScore Standard60, tolerance Standard15. Je Visit 3 Darts, je Visit 1 Punkt, wenn absolute Abweichung <= tolerance. history enthält tatsächlichen Score und Abweichung. Zielbereich wird bei UI angezeigt. Score ist Anzahl konstanter Aufnahmen, kein durchschnittlicher Punktewert.

## 5. Grenzen
Keine automatische Wurftechnik-Diagnose, keine KI-API, keine Live-Speicherung, kein Online-Konto, keine Kamera, keine Browserintegration, kein externer Kalender. Match-Engine bleibt unverändert. Coach-Parameter, Rangstufen, XP und Challenges sind zunächst bewusst gewählte Produktregeln und sollen nach Nutzungserfahrung abgestimmt werden.

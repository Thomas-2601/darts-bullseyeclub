# API 0.5.0 – unabhängig von DOM und Speicherung
Import aus `modules/src/index.mjs`. Bestehende Signaturen bleiben erhalten.
Dateien sind ES-Module, keine Laufzeitbibliotheken nötig.

## Grundlagen
- Stabiler playerId (nicht Anzeigename); Datum als ISO-Zeit, asOf explizit,
  timeZone standardmäßig Europe/Berlin. Leg-IDs müssen eindeutig sein.
- Kanonische Treffer: S1…S20, D1…D20, T1…T20, SB, DB, MISS.
- `null` für Unbekanntes; 0 nur bei bekanntem Nullwert. Keine erfundenen
  Zielangaben oder Dartzahlen aus Altaufnahmen. Ursprungsdaten erhalten.
- Eingaben und Scores an der API-Grenze validieren, Fehler zur UI weitergeben.

## Training
```js
import {createSession, recordDart, undoDart, evaluate, completeSession,
  MODES, ADVANCED_INFO, trainingReport} from './modules/src/index.mjs';
let s = createSession('d16-marathon', {
  id: 'session-001', playerId: 'player-1', seed: 123,
  startedAt: '2026-12-20T08:00:00Z', options: {limit: 3}
});
s = recordDart(s, 'D16'); // jeweils neuen Zustand übernehmen
s = recordDart(s, 'S16');
s = recordDart(s, 'MISS');
const result = evaluate(s);
const final = completeSession(s, '2026-12-20T08:01:00Z');
const report = trainingReport(final);
```
`evaluate` liefert u.a. done, reason, score, darts, target/rest, attempts,
successes, history, targets, hitCounts; zusätzliche Felder modusabhängig.
`ADVANCED_INFO[mode]` enthält name/category/rules/unit. Neue Konfigurationen
stehen in MEGA-TRAINING-RULES.md; bestehende Modul-Dokumente für Core-Modi.

## Statistik und Berichte
`performanceCenter(legs,{playerId,asOf,timeZone,mode,outRule,fromDay,toDay})`
liefert metrics (je Kennzahl Kennung, Label, Wert, Einheit, Stichprobe,
Abdeckung), heatmap, checkoutBrackets, ausgewählte Leg-IDs. Kein Pixel-Heatmap:
Trefferfeld-Verteilung und bekannte Zielquote pro Feld.
`performancePeriods(legs,options,[7,30,90,365])` aktuelle/vorherige gleiche
Kalenderfenster und Differenz (Prozentpunkte bei Quoten).
`performanceTimeline(legs,{...options,bucket:'day'|'week'|'month'})`.
`headToHead(legs,{...options,opponentId})`: direkte Zweispieler-Legs.
`matchOutcomes(adaptedMatches,options)`: nur explizite Match-Ausgänge.
`trainingPerformance(records,options)`: Trainingsdaten separat, Checkout
nach Dartbudget; Scoring-Average nur bei echten Scoring-Darts.
`playerReport({legs,matches,training},{...options,days:7})` (7/30/90/365),
`matchReport(legs,{...options,matchId})`, `trainingReport(session)`,
`seasonReport(competitions,options)`. Ergebnisse JSON-serialisierbar.

Average = 3 × gutgeschriebene Punkte / tatsächlich geworfene bekannte Darts
(nur Aufnahmen mit bekanntem Nenner). Bust zählt 0 Punkte, seine tatsächlich
geworfenen Darts zählen. First-9 exakt bis Dart 9, nur vollständige
nachvollziehbare Werte; keine ungenauen Teilaufnahmen. Checkout-Dart-Quote
= erfolgreiche explizit bekannte Abschlussversuche / bekannte Abschlussversuche;
nicht jeder Dart auf Rest <=170 gilt automatisch als Abschlussversuch.
Finishbare-Aufnahmen-Quote ist eine andere Metrik. Doppelziel-Quote =
genaue Treffer / bekannte Doppelzielversuche, nicht Anteil geworfener Doppel.
Altdaten können Teilabdeckung haben: in UI sichtbar machen.

## Coach
`diagnosePlayer({legs,training},options)`, `adaptivePlan(data,{...options,
minutes:20,goal:'auto',phase:'development'})`. Phasen development, warmup,
matchprep, retest. Ziele auto/balanced/scoring/doubles/checkout/precision.
`fourWeekPlan(data,{...options,days:[1,3,5],minutes:20})` ISO-Wochentage.
`diagnosticProtocol()` sowie `diagnosticComparison(records,options)`.
Die Einstufung nutzt 501 Double-Out der letzten 30 Tage, Mindestmenge 5 Legs,
150 Darts mit bekannter Anzahl. Keine medizinische/biomechanische Analyse.
Zeitbedarf ist geschätzt, keine automatische Terminplanung.

## Akademie
`LESSONS`/ `questions()` entsprechen der alten Core-API (8/806).
`ACADEMY_LESSONS` + `questions({scope:'all'})` (18/926).
`academyProgress(records,{...options,scope:'all'})`,
`reviewQueue(records,{...options,scope:'all'})`.
Antworten über bisherige recordAnswer/appendAcademyAnswer erfassen.

## Karriere und Motivation
`createSeason({...config,ladderVersion:2})` aktiviert 9 Ligen; fehlendes
Versionsfeld bleibt bei 5. `divisionNames(season)`, `MAJORS`,
`majorEligibility(season)`, `createCareerMajor(season,majorId,{legsToWin:3})`,
`careerCalendar(season,{firstDay,intervalDays:7})`,
`careerHistory(competitions,options)`.
Match-Ergebnisse ausschließlich über tatsächliche Engine-Matches/Resultate.
`motivationModel({training,academy,legs,competitions},options)` liefert
128 neue gestufte Erfolge, Legacy-Erfolge und XP, tägliche/wöchentliche sowie
monatliche Ziele. Keine XP-Inflation durch mehrfaches Ableiten desselben Events.

## Engine
X01-Adapter und alter Datenvertrag unverändert; Quelle
`engine/src/engine/index.js`. Die neuen Mode-APIs separat in
engine/docs/ENGINE-API.md. Andere Modi nicht als X01-Legs adaptieren.

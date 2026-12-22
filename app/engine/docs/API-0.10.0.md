# Engine-API 0.10.0 (Ergänzung zu 0.9.x)

## X01-Match
- createMatch({ ..., botVersion }) : 1 (Standard, bot.js) oder 2 (bot2.js). Version 2 speichert config.botVersion = 2
  und je Spieler type und form (Menschen: type null, form 1). Keine anderen Optionen geändert.
- playBotVisit(m): dispatcht nach config.botVersion.
- importMatch(data): akzeptiert optional config.botVersion = 2 und Spielerfelder type und form (form 0,8–1,2).
  Version 2 wird über chooseAimV2 und throwV2 neu berechnet und verglichen.

## Computergegner 2.0 (src/engine/bot2.js)
- levelParamsV2(id, type), accuracyV2(player, aim), throwV2(rng, player, aim) → { dart, rng }.
- chooseAimV2(state, dartsLeft, player) → Ziel { num, mult }. Keine Zufallszahlen.
- assignFormsV2(players, rng, types) → neuer Zufallszustand.
- playBotVisitV2(m, { throwDart, currentPlayer }, limit).
- CALIBRATION_V2 = { base0, step }: Kalibrierung. Änderungen wirken auf neue Berechnungen; gespeicherte Matches
  werden beim Import mit demselben Wert geprüft.

## Adaptive Schwierigkeit (src/engine/adaptive.js)
- adaptLevel({ current, history, matchInProgress, manual }) → { level, changed, reason, samples, skillAverage, target }.
- history: Liste von { average, visits, botLevel } der letzten Matches des Menschen.
- levelMidpoint(level), nearestLevel(average).

## Doppel-K.o. (src/engine/double-elim.js)
- createDoubleElim({ players, seed } | { players, order } , gfReset }). seed und order nicht zusammen. order muss genau die
  Teilnehmer aus players enthalten. 4–64 Teilnehmer, eindeutige Namen.
- recordDoubleElimResult(state, matchId, winner); placements(state); serializeDoubleElim; importDoubleElim.
- Platzierungen 3 und folgende: Reihenfolge der Ausscheidung. Wer zuletzt ausscheidet, steht höher.

## Turnier-Speicher (src/engine/competition-store.js)
- createDoubleCup({ name, players, seed | order, gfReset, legsToWin, bots: { Name: Stufe } }).
- recordDoubleCupResult(c, matchId, winner); playDoubleCupBotMatch(c, matchId, { seed }) → { match, winner, state }.
- doubleCupProgress(c) → { total, played, open, finished, champion, runnerUp, placements }.
- serializeCompetition / importCompetition: neue Turnierart kind 'doubleElim'. Ältere Engines lehnen sie ab.

## Ereignisse (src/engine/dart-input.js)
- Felder: id, source, ts, num, mult, x, y, corrects, target { num, mult }, player (0–7), externalId.
- Doppelte Ereignisse: gleiche id oder gleicher Wurf (source, ts, num, mult) oder gleiche externalId (source | externalId).
- Korrektur: corrects verweist auf die id eines vorhandenen Darts, nur einmal.

## Shootout (src/engine/modes/shootout170.js)
- playBotShootoutVisit(s): endet an der Aufnahmegrenze (C091-01 behoben).

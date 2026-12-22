# Übergabe an ChatGPT / Codex (0.13.0-interim)

## Was neu ist (Dateipfade in engine/)
- src/engine/checkout-pro.js: finishRoutes(rem, rule, maxDarts), afterDart(rem, dart, rule), recommend({remaining, dartsLeft, rule, profile, preferred}), isFinisher(dart, rule), MAX_FINISH, RULES.
  Beispiel: recommend({remaining: 82, dartsLeft: 3, rule: 'double'}) → kind 'finish', route ['DB','D16'].
  Beispiel: recommend({remaining: 350, dartsLeft: 3, rule: 'double'}) → kind 'setup', setup ['T20','T20','T20'], left 170, nextVisit true.
  Ausgabe ist heuristisch (Trefferquoten nicht gemessen). Keine DOM-, Profil- oder Datenbankabhängigkeit außer dem Parameter profile.
- src/engine/league.js: createLeague, recordLeagueResult, postponeGame, rescheduleGame, leagueTable, createPlayoffs, recordPlayoffResult, closeSeason, newSeason, eternalTable, validateLeague, importLeague, exportLeague. Format 'darts-league' Version 1.
- src/engine/strength.js (opt-in, Version 1): mixFor, levelForVisit(target, seed, visit), hash01, targetFromProfile, adjustTarget, describeStrength. Noch nicht in die Spielengine eingebunden (siehe OPEN-ISSUES ST-01).
- src/engine/swiss.js: Schweizer System mit Replay-Prüfung (Format 'darts-swiss' Version 1).

## Stärkemodus (ST-01) – API-Beispiel
```js
import { createMatch, exportMatch } from './src/engine/x01.js';
import { playBotMatch } from './src/engine/bot.js';
const m = createMatch({
  mode: 501, start: 'straight', end: 'double',
  players: [{ name: 'CPU A', bot: 5 }, { name: 'CPU B', bot: 5 }],
  strength: { version: 1, target: 45, seed: 7 },   // opt-in, nur mit botVersion 1
});
playBotMatch(m, 5000);
const save = exportMatch(m);                        // save.config.strength bleibt erhalten
```
Die Stufe je Aufnahme ist levelFromConfig(config.strength, visitNo). Sie wird nicht gespeichert, sondern beim Replay neu abgeleitet. Ein geändertes target oder seed wird beim Import abgelehnt.

## Profil aus Aufnahmen (ST-03)
profileFromVisits(points) → unter 30 Aufnahmen: measured false, target 45 (Fallback), mit Begründung. Ab 30: Mittelwert, Standardfehler, measured true.

## Simulation
node tools/strength-sim.mjs --out out/strength/run-501.jsonl --seed 1 --legs 1000 --targets 20,25,...,110 (Resume überspringt vorhandene Zeilen). Auswertung: python3 tools/strength-report.py.

## Integrationsreihenfolge
1. Engine-Ordner austauschen (engine/ mit src, tests, tools, docs, out).
2. Checkout-Empfehlungen aus recommend() über die bestehende Wurf-UI anbinden. Vorher die Heuristik-Kennzeichnung in der Oberfläche anzeigen.
3. strength nur mit Kalibrierung je Modus ausliefern. Für 501 ist die Kalibrierung gemessen, für 301/701/901 nicht (siehe OPEN-ISSUES).
4. Liga über createLeague/recordLeagueResult in die Oberfläche bringen.

## Migration
Alte Saves bleiben gültig. Bot-Versionen 1, 2, 3 und ihre Golden-Hashes sind unverändert (siehe Suite). Neue Formate (darts-league, darts-swiss, strength) tragen eigene Versionsfelder und werden bei unbekannter Version abgelehnt.

## Nicht übernehmen
Keine Simulationsergebnisse aus dieser Version verwenden. Es wurde nichts simuliert.

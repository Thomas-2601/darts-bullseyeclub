# API-Ergänzung 0.8.0

Alle neuen Funktionen sind rein. Sie verändern nichts, sondern liefern neue Zustände zurück (außer `correctVisit`, das ein neues Match liefert).

## `competition-store.js`
- `createLeague({name, players | teams, legsToWin=3, pointsWin=2, pointsDraw=1, handicap={}})` → Liga-Objekt.
- `recordLeagueResult(l, {a, b, legsA, legsB})` → neues Liga-Objekt. Paarung muss im Spielplan stehen; Ergebnis muss first-to erfüllen.
- `leagueTable(l)` → Tabelle (Punkte, Legdifferenz, Legs, Handicap).
- `createCup({name, players, legsToWin})`, `recordCupResult(c, matchId, winner)`.
- `createGroupCup({name, players, groupCount, perGroup, legsToWin})`, `recordGroupResult(g, groupName, {a,b,legsA,legsB})`,
  `groupTables(g)`, `startGroupKnockout(g)`, `recordGroupKoResult(g, matchId, winner)`.
- `serializeCompetition(c)` → `{format, version, competition}`. `importCompetition(data)` → Objekt, wirft bei Abweichung.
- `checkTeamList(teams)` prüft Teams (1–4 Spieler je Team, jeder Spieler nur in einem Team).

## `modes/shootout170.js`
- `createShootout({players:[{name, bot?, type?}], slots: 3|6|9, seed})`.
- `throwShootout(s, {num, mult})` für Menschen; `throwShootout(s, null)` für Computer (oder `playBotShootoutVisit`).
- `standings(s)` → `{rows, winners}`. `winners` ist ein Array der Indizes; bei Gleichstand mehrere.
- `exportShootout(s)`, `importShootout(data)`.

## `teams-x01.js`
- `createTeamMatch({teams:[{name, players, bot?}], mode, start, end, legs, sets, seed})`.
- `currentThrower(tm)` → Name des Werfers der laufenden Aufnahme.
- `throwTeamDart(tm, {num, mult})`, `endTeamVisit(tm)`, `playTeamBotVisit(tm)`.
- `playerStats(tm)` → Zeilen je Spieler: `visits`, `darts`, `points`, `average`.
- `exportTeamMatch(tm)`, `importTeamMatch(data)`.

## `bullin.js`
- `bullOff({players, seed, maxRounds=20})` → `{starter, starterName, rounds, tie}`.
- `starterOptionFromBullOff(result)` → Option für `createMatch({starter})`.

## `session.js`
- `pauseGame(kind, game, isoTime)` mit `kind` ∈ {`x01`, `atc`, `shootout170`, `team-x01`}.
- `resumeGame(pause)` → `{kind, pausedAt, game}`.

## `entry.js`
- `correctVisit(m, visitNo, darts)` → neues Match. Nur abgeschlossene Aufnahmen. Computer-Aufnahmen nicht korrigierbar.

## `checkout-plan.js`
- `rankedFinishes(rem, {end, maxDarts, preferredDoubles})`, `setupSuggestion(rem, {dartsLeft, preferredDoubles})`,
  `recommend(rem, options)` → `{mode: 'finish'|'setup', best, alternatives}`.

## `tactics.js`
- `tacticalAim(rem, {dartsLeft, preferredDoubles, end})` → `{num, mult, why}`.

## `dart-input.js`
- `coordsToDart(x, y)` (mm, Mitte 0/0, oben = 20), `normalizeEvent(raw)`, `ingest(events)` → `{darts, accepted, duplicates, rejected}`.
- Ereignisfelder: `id`, `source`, `ts`, `num`, `mult`, `x`, `y`, `corrects`.

## `modes/around-the-clock.js`
- `importAtc(data)` übernimmt jetzt den Spielertyp (C07).

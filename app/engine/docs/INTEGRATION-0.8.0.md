# Integrationsanleitung 0.8.0 (für ChatGPT und Codex)

## Was sich für die Oberfläche ändert
Keine bestehende Funktion wird entfernt. Neue Einstiegspunkte stehen in `src/engine/`. Die Oberfläche kann sie übernehmen,
muss aber nicht. Jede neue Funktion ist eine reine Funktion ohne DOM und ohne localStorage.

## Module und Einstiegspunkte
| Aufgabe | Import | Wichtigste Funktionen |
|---|---|---|
| Ligen, K.o., Gruppen, Teamligen speichern | `competition-store.js` | `createLeague`, `recordLeagueResult`, `leagueTable`, `createCup`, `recordCupResult`, `createGroupCup`, `recordGroupResult`, `startGroupKnockout`, `recordGroupKoResult`, `serializeCompetition`, `importCompetition` |
| 170 Shootout | `modes/shootout170.js` | `createShootout`, `throwShootout`, `playBotShootoutVisit`, `standings`, `exportShootout`, `importShootout` |
| Team-X01 | `teams-x01.js` | `createTeamMatch`, `throwTeamDart`, `endTeamVisit`, `currentThrower`, `playTeamBotVisit`, `playerStats`, `exportTeamMatch`, `importTeamMatch` |
| Ausbullen | `bullin.js` | `bullOff`, `starterOptionFromBullOff` |
| Pause | `session.js` | `pauseGame(kind, game, isoTime)`, `resumeGame(pause)` |
| Korrektur | `entry.js` | `correctVisit(m, visitNo, darts)` (auch mit Computer-Gegnern, Computer-Aufnahmen nicht korrigierbar) |
| Checkout-Empfehlung | `checkout-plan.js` | `rankedFinishes`, `setupSuggestion`, `recommend` |
| Taktik-Gegner | `tactics.js` | `tacticalAim(rem, {dartsLeft, preferredDoubles})` |
| Externe Darts | `dart-input.js` | `normalizeEvent`, `ingest`, `coordsToDart` |

## Datenformate (neu)
- Turniere und Ligen: `{format:'darts-competition', version:1, competition:{kind, ...}}`.
- 170 Shootout: `format: 'shootout-170'`.
- Team-X01: `format: 'team-x01'`, enthält Teams und den X01-Speicherstand.
- Pause: `{format:'darts-pause', version:1, kind, pausedAt, state}`. `kind` ist `x01`, `atc`, `shootout170` oder `team-x01`.
- Dart-Eingabe: Ereignisse wie in `dart-input.js`, Feld `corrects` für Korrekturen.

Bestehende Formate bleiben: X01 Format 3 mit Record 2, ATC mit Version 1 (nur der Import wurde korrigiert).

## Was die Oberfläche beachten muss
1. `correctVisit` nur mit abgeschlossenen Aufnahmen aufrufen. Eine laufende Aufnahme lehnt die Engine ab.
2. Teamspiel: Der Name des Werfers kommt von `currentThrower`, nicht aus der Oberfläche. Die Rotation ist eine Regel, keine Auswahl.
3. Pausenzeit kommt von außen (ISO-Zeitstempel). Die Engine liest keine Uhr.
4. Dart-Eingabe: Die Engine speichert keine Ereignisse von selbst. Das Ergebnis von `ingest` (`darts`) ist die Grundlage für `throwDart`.
   Duplikate werden gemeldet und nicht gezählt. Das Ausfiltern gleicher Würfe erfolgt über Quelle, Zeitstempel und Feld; zwei echte
   identische Würfe aus derselben Quelle in derselben Millisekunde würden als Duplikat gezählt (bekannte Grenze).
5. Koordinaten-zu-Feld (`coordsToDart`) nutzt Standardmaße des Boards als Annahme. Vor dem Einsatz mit einer echten Kamera kalibrieren.

## Nicht in dieser Version
Siehe `OPEN-ISSUES.md`. Insbesondere: keine Doppel-K.o.-Turniere, kein 170-Shootout als Teamspiel, keine Speicherung auf dem Gerät,
keine Autodarts-Verbindung, keine Oberfläche.

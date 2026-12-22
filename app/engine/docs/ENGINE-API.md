# Schnittstellen-Dokumentation: Spiel-Engine (Version 0.2.1)

Änderungen gegenüber 0.2.0 stehen in CHANGELOG-0.2.1.md. Die wichtigsten Punkte:
- Undo nimmt pro Aufruf einen Dart zurück (Bot-Aufnahme: bis zu drei Aufrufe).
- `creditedPoints` ist die gutgeschriebene Punktzahl, `attemptedPoints` der Wert des Treffers. `points` ist identisch mit `creditedPoints`.
- Bei Bust sind alle Darts der Aufnahme `voided`, ihre `creditedPoints` sind 0.
- `outs()` liefert eingefrorene Arrays. Der Cache lässt sich mit `clearCheckoutCache()` leeren.
- `toRecord(m)` liefert den Adapter-Record (ohne Undo-Verlauf).
- `exportMatch`/`importMatch` bzw. `exportJSON`/`importJSON` speichern den vollständigen Zustand inkl. Zufallszustand und Undo-Verlauf.
- `playBotMatch(m, maxDarts)` stoppt bei genau `maxDarts` Darts. Der Lauf lässt sich fortsetzen.

Die Engine liegt in `src/engine/` als ES-Module. Sie kennt weder DOM noch localStorage noch Zeit. Alle Zufallsentscheidungen laufen über einen Zufallsgenerator, den man übergibt oder über `seed` festlegt. Gleicher Seed = gleicher Verlauf.

Import:
```js
import { createMatch, throwDart, endVisit, undo, playBotVisit, playBotMatch, createBob, bobThrow, LEVELS, dart } from './src/engine/index.js';
```

## Dart-Werte (`board.js`)

| Funktion | Beschreibung |
|---|---|
| `dart(num, mult=1)` | Erzeugt `{num, mult, points}`. `dart(0)` = Fehlwurf. Bull: `dart(25,1)` = 25, `dart(25,2)` = 50. Ungültige Werte werfen `RangeError`. |
| `label(d)` | Anzeige: `S20`, `D16`, `T19`, `SB`, `DB`, `Fehl`. |
| `allDarts()` | Alle 62 treffbaren Felder. |
| `BOARD` | Felder im Uhrzeigersinn (für Streuung). |

## Checkout (`checkout.js`)

| Funktion | Beschreibung |
|---|---|
| `outs(rem, end='double', maxDarts=3)` | Alle Finish-Wege mit höchstens `maxDarts` Darts. Sortiert: wenige Darts zuerst, dann hohe Punkte zuerst. Gecacht. |
| `bestRoute(rem, end, dartsLeft)` | Bester Weg oder `null`. |
| `isFinish(d, end)` | Ist `d` als letzter Dart zulässig? `straight`: immer. `double`: Double. `master`: Double oder Triple. |
| `routeLabel(route)` | Wegtext, z. B. `T20 → T20 → DB`. |

## X01 (`x01.js`)

### `createMatch(options)`

| Option | Werte | Standard |
|---|---|---|
| `mode` | `101, 170, 201, 301, 501, 701, 901` | `501` |
| `start` | `straight`, `double`, `master` | `straight` |
| `end` | `straight`, `double`, `master` | `double` |
| `players` | `[{name, bot}]`; `bot` = Stufe 1–10 oder `null` (Mensch) | zwei Menschen |
| `legs` | `{type:'firstTo', n}` oder `{type:'bestOf', n}` (n ungerade). Legs pro Set. | `firstTo 1` |
| `sets` | wie `legs`. Sets pro Match. | `firstTo 1` |
| `starter` | `{policy, first}`; `policy`: `fixed`, `random`, `alternate`, `loser`, `winner` | `alternate`, `first 0` |
| `seed` | ganze Zahl; erzeugt den Zufallsgenerator | – |
| `rng` | Funktion, die Zahlen in [0,1) liefert | `Math.random` |
| `keepHistory` | `false` schaltet Undo ab (für Simulationen) | `true` |

Rückgabe: Match-Objekt `m` mit `players`, `order`, `turn`, `setNo`, `legNo`, `log`, `visits`, `legResults`, `finished`, `winner`.

### Funktionen

| Funktion | Beschreibung |
|---|---|
| `throwDart(m, dart, aim=null)` | Ein Dart für den aktuellen Spieler. `aim` ist das angezielte Feld. Rückgabe: Protokollzeile (siehe unten). |
| `endVisit(m)` | Aufnahme vorzeitig beenden. Mindestens ein Dart nötig. |
| `undo(m)` | Letzten Dart zurücknehmen (nur mit `keepHistory`). |
| `currentPlayer(m)`, `currentIndex(m)` | Aktueller Spieler. |
| `winsNeeded(fmt)` | Gewinne für den Sieg. |
| `opensWith(d, start)` | Öffnet der Dart das Scoring? |
| `toRecord(m)` | Kopie aller Daten als JSON-Objekt. |

### Regeln, wie sie implementiert sind

- **Start:** Ein Dart, der die In-Regel nicht erfüllt, zählt als Dart (`legDart`) und Aufnahme-Dart (`dartNo`), bringt aber 0 Punkte (`counted: false`).
- **Bust:** Rest unter 0; Rest 0 ohne zulässiges Finish; Rest 1 bei Double- oder Master-Out. Bei Bust wird die **ganze Aufnahme** zurückgesetzt (Rest und Öffnung), die Darts der Aufnahme werden mit `voided: true` markiert. Die Darts zählen weiter als tatsächlich geworfen.
- **Checkout:** Rest 0 mit zulässigem Finish beendet das Leg. Der Sieger bekommt ein Leg, bei Erreichen der Legs je Set auch ein Set.
- **Aufnahme:** Eine Aufnahme endet nach drei Darts, nach Bust, nach Checkout oder per `endVisit`.
- **Legs und Sets:** Nach einem Set beginnt ein neues Set, die Legs zählen je Set neu. Das Match endet, wenn die nötigen Sets erreicht sind.
- **Anwurf:** `alternate` wechselt den Starter von Leg zu Leg; `loser` startet der Verlierer (nächster Spieler nach dem Sieger), `winner` der Sieger, `fixed` immer derselbe Spieler, `random` zufällig (nur über den Seed reproduzierbar).

### Protokollzeile eines Darts (`m.log[i]`)

| Feld | Bedeutung |
|---|---|
| `seq` | laufende Nummer |
| `set`, `leg`, `visit` | Set-, Leg- und Aufnahmenummer (`visit` zählt über das ganze Match) |
| `player` | Index des Spielers |
| `dartNo` | Dart in dieser Aufnahme (1–3) |
| `legDart` | Dart dieses Spielers im Leg (fortlaufend) |
| `aim` | Ziel `{num, mult, label}` oder `null` |
| `hit` | Treffer `{num, mult, label, points}` |
| `counted` | Zählt der Dart überhaupt (Scoring bereits offen)? |
| `points` | Gutgeschriebene Punkte (0 bei Bust) |
| `remainingBefore`, `remainingAfter` | Rest vor und nach dem Dart |
| `aimHit` | Traf der Dart das angezielte Feld? (`null` ohne Ziel) |
| `bust`, `checkout` | Bust bzw. Leg-Ende durch diesen Dart |
| `voided` | Teil einer Aufnahme, die später per Bust verfällt |

### `m.visits[i]`

`{set, leg, visit, player, darts, points, bust, reason}` mit `reason` ∈ `three`, `bust`, `checkout`, `early`. `darts` sind die tatsächlich geworfenen Darts der Aufnahme.

## Computergegner (`bot.js`)

| Funktion | Beschreibung |
|---|---|
| `LEVELS` | Zehn Stufen `{id, name, strength}`, Namen und Stärken: Rookie (0) bis Weltklasse (100). |
| `LEVEL_TARGETS` | Zielbereich Ø 3 Darts je Stufe (Kalibrierung). |
| `levelParams(id)` | Wurfparameter `{acc, miss, spread, tryOut}` für Stufe 1–10. |
| `chooseAim(state, dartsLeft, params, rng)` | Ziel für den nächsten Dart. `state = {remaining, opened, start, end}`. Wird vor **jedem** Dart neu berechnet. |
| `throwAt(aim, params, rng)` | Wurf auf das Ziel: Treffer, Fehlwurf oder Streuung. |
| `playBotVisit(m)` | Spielt eine Aufnahme des Computers am Zug. |
| `playBotMatch(m, maxDarts=5000)` | Spielt ein Match zu Ende (nur Computer). Gibt `false` bei Abbruch durch die Dart-Grenze zurück. |

Die Zielwahl:
1. Ist ein Finish mit den verbleibenden Darts möglich, wird der erste Dart des besten Weges gezielt, mit Wahrscheinlichkeit `tryOut`.
2. Sonst wird das Feld gewählt, das einen Rest mit noch möglichem Finish lässt. Gibt es keinen solchen Rest, wird das höchste zulässige Feld gewählt.
3. Ist das Scoring noch nicht offen, zielt der Computer auf D20 (Double-In) oder T20 (sonst).

Wurfmodell: Mit `acc` trifft er das Ziel. Sonst fällt er mit `miss` daneben. Sonst streut er um `spread` Felder auf ein Nachbarfeld. Die Parameter stammen aus der Kalibrierung mit den Stufen 1–10.

## Bob’s 27 (`bob27.js`)

| Funktion | Beschreibung |
|---|---|
| `createBob(names)` | Startet ein Spiel mit 27 Punkten je Spieler. |
| `bobThrow(m, dart)` | Ein Dart. Jede Aufnahme hat drei Darts pro Ziel. |
| `BOB_TARGETS` | 1, 2, … 20, 25 (Bull). |

Regel: Double-Treffer des Ziels N bringt +2N (Double-Bull +50). Jeder andere Dart zieht 2N ab (Bull: 50). Scheiden nach einer Aufnahme Spieler mit negativem Stand aus. Nach dem Bull gewinnt der höchste verbliebene Stand.

Hinweis: Varianten von Bob’s 27 unterscheiden sich in Details. Diese Festlegung ist dokumentiert und getestet. Die Auftragsunterlagen nennen keine Quelle, deshalb ist sie als Festlegung zu lesen.


## Zufall (`rng.js`)

| Funktion | Beschreibung |
|---|---|
| `createRng(seed)` | Neuer Zustand `{algo:'mulberry32', state}`. Seed: ganze Zahl 0 bis 2^32−1. |
| `validateRng(r)` | Prüft einen gespeicherten Zustand. |
| `nextRandom(r)` | Nächste Zahl in [0,1). Verändert `r.state`. |
| `rngFunction(r)` | Funktionsform für `chooseAim`/`throwAt`. |

Der Zustand liegt in `m.rng` und wird mit dem Spiel gespeichert. Undo setzt ihn zurück. Computer-Züge übergeben den Zustand vor den Zufallszügen (`opts.rngBefore` in `throwDart`), sonst würde Undo die Folge nicht exakt zurücksetzen.

## Ergänzungen X01

| Funktion | Beschreibung |
|---|---|
| `throwDart(m, dart, aim, opts)` | `opts.rngBefore`: Zufallszustand vor den Zügen des Aufrufers. |
| `toRecord(m)` | Adapter-Record: Spieler, Visits, Protokoll, Leg-Ergebnisse, Konfiguration, Zustand. |
| `exportMatch(m)` / `importMatch(data)` | Vollständiger Zustand als Objekt. `importMatch` prüft die Struktur. |
| `exportJSON(m)` / `importJSON(text)` | Wie oben, als JSON-Text. |
| `parseDart(input)` / `parseAim(aim)` | Eingaben prüfen, wie `throwDart` es tut. |
| `CALIBRATION.acc` | Trefferquoten-Faktor je Stufe (Standard: 1 bis Stufe 6, dann 0,9336–0,9523). |

Protokollfelder je Dart: `seq`, `set`, `leg`, `visit`, `player`, `dartNo`, `legDart`, `aim`, `hit` (inkl. `points`), `attemptedPoints`, `creditedPoints`, `points`, `counted`, `remainingBefore`, `remainingAfter`, `aimHit`, `bust`, `checkout`, `voided`.

## Bob’s 27 (0.2.1)

- Start 27. Ziele 1–20, dann Bull. Drei Darts je Ziel und Spieler.
- Double-Treffer des Ziels: +2N (Bull: +50).
- Aufnahme ohne Double-Treffer: einmal −2N (Bull: −50).
- Ausscheiden, wenn der Stand nach der Aufnahme unter 0 liegt.
- Solo: alle Ziele. Mehrspieler: endet, wenn nur noch ein Spieler übrig ist, oder nach dem Bull.
- Maximum 1437 (`BOB_MAX`).

## Ergänzungen 0.2.2

### Speicherformat und Protokollformat
- `exportMatch(m)` / `exportJSON(m)` schreiben `version: 3`. Der Speicherstand enthält zusätzlich `initRng` (Zufallszustand bei Matchbeginn) und den vollständigen Undo-Verlauf.
- Format 2 (Engine 0.2.1) wird von `importMatch` abgelehnt, weil ihm der Startzustand fehlt und die Wiedergabe nicht geprüft werden kann.
- `toRecord(m)` liefert weiter `version: 2` ohne `initRng` und ohne `rngBefore`. Das Protokoll ist unverändert zu 0.2.1. Der Adapter im Integrationspaket prüft Punkte nur für Version 2.

### `importMatch(data)` / `importJSON(text)` (`import.js`)
1. Schema-Prüfung: Version, Schlüssel (strikte Whitelist), Typen, Wertebereiche, Permutation von `order`, Konsistenz von `finished`/`winner`, Protokoll-, Visit- und Verlaufseinträge.
2. Wiedergabe: Das Match wird aus `config`, `players` und `initRng` neu erzeugt. Jeder Dart wird erneut ausgeführt. Computerdarts werden mit `chooseAim` und `throwAt` aus dem gespeicherten `rngBefore` neu berechnet und mit Ziel und Treffer verglichen. Menschliche Darts werden aus dem Protokoll übernommen.
3. Vergleich: Konfiguration, Spieler, Zustand, Protokoll, Visits, Leg-Ergebnisse, Zufallszustand und jeder Verlaufseintrag werden verglichen. Die Länge des Verlaufs muss übereinstimmen.
Bei Abweichung wird ein Fehler mit „Speicherstand nicht verifiziert“ geworfen. Ungültige JSON-Texte ergeben einen `SyntaxError`.

### Undo
- Jeder Verlaufseintrag ist ein Lean-Snapshot: Spieler, Visit-Zustand, Längen von Log, Visits und Leg-Ergebnissen, die Darts der laufenden Aufnahme und der Zufallszustand. Er enthält nicht das gesamte Match.
- Für Computerdarts wird der Zufallszustand vor den Zufallsziehungen des Aufrufs gespeichert (`opts.rngBefore`). Damit stellt Undo den Zufall korrekt wieder her.
- `undo(m)` nimmt einen Einzeldart zurück.
- `undoVisit(m)` nimmt die laufende Aufnahme zurück. Ist sie leer, wird die letzte abgeschlossene Aufnahme vollständig zurückgenommen, auch wenn dabei ein Leg oder Set endete. Gibt `false` zurück, wenn es nichts zurückzunehmen gibt.

### Grenzen
- `MAX_DARTS` = 20000 Darts pro Match. `MAX_NAME` = 40 Zeichen pro Name.
- Wege für Restpunkte über 180 werden nicht gesucht (`outs` gibt `[]` zurück).

### Bob’s 27 Import (`state.js`)
- `importBob(data)` prüft Schlüssel, Punktestände im Bereich ±1437, Zielindex 0–20 und Ausscheidungen mit Punkten ≥ 0. Danach werden alle Darts neu ausgeführt und mit dem Speicherstand verglichen. Fehler lauten „Bob-Speicherstand nicht verifiziert“.

## Ergänzungen 0.3.0: neue Modi
Modi liegen in `src/engine/modes/`. Gemeinsame Form: `create…`, `throw…`, `playBot…Visit`, `undo…`, `export…`, `import…`. Regeln und Entscheidungen stehen in docs/GAME-RULES.md. Ein Dart ist `{num, mult}`, Fehlwurf `{num: 0, mult: 0}`, Bull `num: 25` mit `mult` 1 oder 2.

- `createAtc({variant, players, seed})`, `throwAtc`, `playBotAtcVisit`, `undoAtc`, `exportAtc`, `importAtc`
- `createCricket({variant, players, seed})`, `throwCricket`, `playBotCricketVisit`, `undoCricket`, `exportCricket`, `importCricket`
- `createKiller({players, seed})`, `throwKiller`, `playBotKillerVisit`, `undoKiller`, `exportKiller`, `importKiller`
- `createRounds({game, players, seed})` mit game in countup, highscore, halveit, shanghai; `throwRounds`, `playBotRoundsVisit`, `undoRounds`, `exportRounds`, `importRounds`
- Alle Modi: Format 1, Fehler werfen vor jeder Änderung. `import…` gibt den Verlauf (`history`) leer zurück.

### 121-Training (`ladder121.js`)
- `createLadder121({rounds, bot, seed})`, `throwLadder`, `playBotLadderVisit`, `undoLadder`, `exportLadder`, `importLadder`, `suggestRoute`
- `FINISHABLE`: alle finishbaren Restzahlen (Doppel-Out, höchstens 3 Darts), aufsteigend.
- Felder: `target` (Ziel der Runde), `rem` (Restzahl im Versuch), `results` (Liste mit round, target, ok, darts).

### Computergegner-Profil (`bot-profile.js`)
- `baseChance(level)`, `hitChance(level, mult)`, `MULT_FACTOR` (1: 1, 2: 0,6, 3: 0,5). Nicht kalibriert.

# Integrationsleitfaden für Codex

Ziel: die neuen Modi in die Oberfläche einbinden, ohne den Engine-Kern zu verändern.

## Grundregeln
- Die Engine ist reines JavaScript ohne DOM und ohne localStorage. Ein Aufruf liefert immer einen neuen Zustand.
- Jeder Modus hat dieselbe Form: `create…`, `throw…`, `playBot…Visit`, `undo…`, `export…`, `import…`.
- Ungültige Eingaben werfen einen Fehler, bevor sich etwas ändert. Die Oberfläche soll den Fehler anzeigen und den alten Zustand behalten.
- Speicherstände werden über `export…` erzeugt und über `import…` geladen. `import…` prüft durch erneutes Abspielen und lehnt manipulierte Stände ab.

## Modi und Funktionen

| Modus | create | throw | Bot | undo | export | import |
|---|---|---|---|---|---|---|
| Around the Clock | `createAtc({variant, players, seed})` | `throwAtc(s, {num, mult})` | `playBotAtcVisit(s)` | `undoAtc(s)` | `exportAtc(s)` | `importAtc(data)` |
| Cricket | `createCricket({variant, players, seed})` | `throwCricket(s, dart)` | `playBotCricketVisit(s)` | `undoCricket(s)` | `exportCricket(s)` | `importCricket(data)` |
| Killer | `createKiller({players, seed})` | `throwKiller(s, dart)` | `playBotKillerVisit(s)` | `undoKiller(s)` | `exportKiller(s)` | `importKiller(data)` |
| Punkte-Spiele | `createRounds({game, players, seed})` | `throwRounds(s, dart)` | `playBotRoundsVisit(s)` | `undoRounds(s)` | `exportRounds(s)` | `importRounds(data)` |
| 121-Training | `createLadder121({rounds, bot, seed})` | `throwLadder(s, dart)` | `playBotLadderVisit(s)` | `undoLadder(s)` | `exportLadder(s)` | `importLadder(data)` |

Für das 121-Training gibt `suggestRoute(s)` den empfohlenen Finish-Weg für die aktuelle Restzahl zurück. Der Trainingszustand (`target`, `rem`, `results`) gehört der Engine, die Oberfläche zeigt ihn nur an.

`dart` ist `{num, mult}`. Ein Fehlwurf ist `{num: 0, mult: 0}`. Bull ist `num: 25` mit `mult` 1 oder 2.

## Schritte für die Oberfläche
1. Modus und Variante auswählen. Spieler mit `{name, bot}` übergeben. `bot` ist `null` für Menschen oder eine Stufe 1 bis 10.
2. Nach jedem menschlichen Dart `throw…` aufrufen. Bei einem Computerspieler am Zug `playBot…Visit(s)` aufrufen und das Ergebnis anzeigen.
3. Undo mit `undo…` anbieten. Der Rückgabewert `null` bedeutet: nichts zurückzunehmen.
4. Speichern mit `export…`, laden mit `import…`. Fehler aus `import…` als „Speicherstand nicht verifiziert“ anzeigen, nicht still ignorieren.

## Was Codex nicht tun soll
- Keine Punkte, Marks oder Leben in der Oberfläche berechnen. Die Engine ist die einzige Quelle dafür.
- Keine Zufallswerte selbst erzeugen. Computergegner nutzen den gespeicherten Zustands-RNG.
- Keine Veränderung der Module des ChatGPT-Pakets (Statistik, Training, Coach, Akademie, Karriere).

## Bekannte Einschränkungen
- Die Undo-Verläufe speichern vollständige Zustände ohne Protokoll. Bei sehr langen Spielen wächst der Speicher linear, das ist nicht gemessen.
- Der Verlauf geht beim Laden verloren (`importRounds`, `importCricket` usw. geben `history: []` zurück). Undo ist nach dem Laden also nicht verfügbar.
- Die Modi sind nicht im Adapter des ChatGPT-Pakets verdrahtet. Das ist Aufgabe der Integration.

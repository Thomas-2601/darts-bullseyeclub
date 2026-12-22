# API und Datenvertrag

Alle Funktionen importierbar aus `src/index.mjs`. JavaScript ES modules, JSON-kompatible Ein-/Ausgaben (außer intern verwendeten Sets und Maps), keine globalen Spielzustände. Exceptions bei offensichtlich inkonsistenten oder ungültigen Werten. UI muss diese abfangen. Ergebnisse sind nicht auf Rundung ausgelegt; UI rundet zur Anzeige.

## 1. Felder
MISS (0), S1–S20, D1–D20, T1–T20, SB (25), DB (50). Bull ist nicht als kanonisches Label zulässig. `field(hit)` liefert field, points, segment, multiplier. `outAllowed(hit,rule)` prüft Abschlussfeld; rule = straight / double / master. `canFinish(rest,darts,rule)` ermittelt exakte arithmetische Finish-Möglichkeit mit bis zu 1–3 Darts, keine Empfehlungen. Maximal 170 Double-Out, 180 Straight/Master-Out; Bogey Numbers werden ausgeschlossen.

## 2. Statistik – kanonische Eingabe
```js
const legs = [{
  legId: 'unique-leg-1', matchId: 'match-1', setId: 'set-1',
  date: '2026-12-20T14:00:00Z', mode: 501,
  players: [{
    playerId: 'stable-user-id', name: 'Thomas', isBot: false, won: true,
    visits: [{
      scoredPoints: 40, restBefore: 40, bust: false, finish: true,
      dartsThrown: 1, outRule: 'double',
      darts: [{hit: 'D20', target: 'D20', checkoutAttempt: true}]
    }]
  }]
}];
```
Das Beispiel zeigt eine einzelne letzte Aufnahme, keinen vollständigen Leg-Verlauf. Für korrekte Leg- und Match-Kennzahlen alle abgeschlossenen Aufnahmen chronologisch liefern. Bei laufenden Legs zunächst nur eine ausdrücklich als live gekennzeichnete separate Anzeige. IDs müssen stabil und legId global eindeutig sein. Alle Spieler eines Legs erhalten eigene Visit-Listen. Match und Set sind Gruppierungsschlüssel; won bedeutet Leg-Gewinn, nicht Match-Gewinn.

- scoredPoints = gutgeschriebene Punkte (Bust 0; Double-In nicht zählende Würfe ausgeschlossen).
- dartsThrown = tatsächliche Anzahl 1..3 oder null. Falls vollständig aufgezeichnete darts vorhanden sind, kann die Länge verwendet werden.
- darts = kompletter Array von 1..3 Würfen in Reihenfolge oder null. Keine künstlichen Misses für vorzeitiges Ende.
- target = exaktes anvisiertes Feld oder null; hit = tatsächliches Feld. target darf nicht aus Treffer rekonstruiert werden.
- checkoutAttempt = true nur wenn ein gezielter Versuch, das Leg mit diesem Dart zu beenden, ausdrücklich bekannt ist; false wenn sicher kein Versuch, null wenn unbekannt. Bei Gesamtpunkteingabe kann weder die Zahl noch Art dieser Versuche ohne Zusatzangabe ermittelt werden. Treffer am finalen Dart wird für checkoutDartPct nur gezählt, wenn checkoutAttempt explizit true war.
- outRule = straight, double, master. Kein Rückschluss auf In-Rule; Punkte liefert Claudes Engine.
- bust und finish sind obligatorische Booleans. Ein Bust beendet die Aufnahme, gezählte Darts bleiben erhalten.
- normalizeVisit(v) prüft Basis-Invarianten. Vollständige Spielregeln bleiben Verantwortung der Game Engine.

## 3. Legacy
`adaptLegacyMatches(db) => {legs,issues}` liest db.matches aus dem bereitgestellten Release. Ein altes X01-Match entspricht einem Leg. s=credited score, sr=restBefore, b/bool bust, f/finish, d=Labels. Kein Schreiben an db.
- d.length 1–3 wird als tatsächliche Dartzahl genutzt. [] bzw. fehlend bleibt unbekannt.
- S/D/T-Labels werden umgesetzt. Bull bedeutet in dartOf() 25; D-Bull 50. Bei alter Route-Notation mit unauflösbarer Bull-Mehrdeutigkeit oder Punktwiderspruch bleiben Treffer unbekannt, die bekannte Labelzahl kann weiterhin verwendet werden.
- Keine Zielinformationen für alte Matchdaten.
- Spieler-ID: legacy:Name; Bots anhand des Namenspräfixes "Computer " heuristisch. Gleichnamige Spieler innerhalb eines Matches werden als mehrdeutig gemeldet. Codex soll vorhandene stabile IDs zuordnen und Namen nicht als langfristigen Schlüssel nutzen.
- Unlesbare Matches werden mit Index, ID, Fehler gemeldet und nicht teilweise eingerechnet. Originaldaten bleiben erhalten. Bei issues Warnung samt Datenabdeckung anzeigen.

## 4. Statistikmetriken
`summarizeLegs(legs, options?) => PlayerSummary[]`. Optionen playerId, mode, from (inklusiv), to (exklusiv), matchId, setId, legId, excludeBots. Zeitfilter: ISO-Zeitpunkte. Doppelte legId wird abgelehnt. `timeline(legs,options)` gruppiert nach UTC-Kalendertag (Codex kann für lokale Tage eigene Buckets bilden).

| Feld | Definition |
|---|---|
| average3 | 3 × Summe gutgeschriebener Punkte / tatsächliche Dartanzahl; null bei unbekannter Dartzahl in irgendeiner Aufnahme |
| average3KnownSubset | gleiche Formel nur über Aufnahmen mit bekannter Dartzahl, ausdrücklich als Teilstichprobe |
| dartCountVisitCoverage | Anteil der Aufnahmen mit Dartzahl |
| first9Average | Summe gutgeschriebener Punkte der ersten exakt neun Darts / (3 × Anzahl auswertbarer Legs); kurze oder nicht exakt auswertbare Legs ausgeschlossen |
| first9Coverage | Anteil der Legs mit exakt berechenbarem First 9 |
| checkoutDartPct | erfolgreiche ausdrücklich erfasste Abschlussversuche / erfasste Abschlussversuche × 100 |
| doubleTargetPct | exakte Treffer auf beabsichtigtem Doppel inkl. DB / bekannte Doppelfeld-Zielversuche × 100; falsches Doppel zählt nicht |
| checkoutVisitPct | gewonnene finishbare Aufnahmen / Aufnahmen, deren Startrest mit bis zu drei Darts mathematisch finishbar war × 100; keine PDC-Doppelquote |
| checkoutClassificationCoverage | Anteil der tatsächlichen Darts mit bekannter Checkout-Absicht; null wenn Gesamtdartzahl unbekannt |
| targetCoverage / hitCoverage | Anteil der tatsächlichen Darts mit bekanntem Ziel / Treffer; bei unbekannter Gesamtzahl null |
| checkoutClassificationObservedCoverage / targetObservedCoverage | Anteil unter beobachteten Einzeldarts |
| hitCounts | Häufigkeiten pro kanonischem Trefferfeld, inklusive MISS; keine realen Koordinaten |
| targetCounts | pro tatsächlich bekanntem Ziel: attempts und hits |
| n180, n140, n100 | gutgeschriebene 180 / >=140 / >=100; kumulativ, keine exklusiven Klassen |
| highVisit, highFinish | höchste gutgeschriebene Aufnahme / höchstes Finish (null fehlend) |
| shortestWonLeg / averageWonLegDarts | nur gewonnene Legs mit vollständiger Dartzahl; wonLegDartCoverage ist Anteil 0..1 |
| matches, legs, wins, legWinPct | eindeutige Match-IDs, Legs, Leg-Siege und Leg-Siegquote |
| bustPct | Bust-Aufnahmen / Aufnahmen × 100 |

Prozentwerte sind 0..100 oder null, nicht 0..1 (außer wonLegDartCoverage). null bedeutet nicht verfügbar. Teilstichprobenquoten immer mit Zählwert und Abdeckung anzeigen. First9 bei einer quer zur 9-Dart-Grenze liegenden Aufnahme nur bei unzweideutig aufteilbaren Punkten; sonst null. Bei Bust wird die gesamte Aufnahme mit 0 gewertet. Match-Siegquote und echte Double-In-Ereignisdetails sind noch nicht Bestandteil des Vertrags; Claude/Codex ergänzen sie separat.

## 5. Trainingssession
```js
let s = createSession('segment', {
  id: 'uuid', playerId: 'p1', seed: 42,
  startedAt: new Date().toISOString(),
  options: {target:'D20',limit:30}
});
s = recordDart(s,'D20');
const uiModel = evaluate(s);
s = undoDart(s);
```
Immutable, deterministisches Replay: Session enthält schemaVersion, id, playerId, mode, seed, startedAt, config und events:[{hit}]. Seed ist uint32. Caller erzeugt ID/Zeit, persistiert optional laufenden Entwurf. UI-Modell umfasst target/rest/round, score, darts, attempts/successes, hitCounts, targets, history, done/reason. roundDarts ist Slot-Zähler: im Checkout-Modus überspringt Bust die ungenutzten Slots des Visits; darts zählt nur tatsächliche Darts. Reine Modulfunktionen ohne Zeit- oder Zufallsabhängigkeit. Bei langen Sessions Replay-Kosten beachten (max. konfigurierte Limits).

`completeSession(session, endedAt)` verlangt done und gültigen Endzeitpunkt; liefert Kopie mit result. `trainingHistory(records,playerId,mode)` berechnet Ergebnisse aus Events neu. `personalBest(records,session)` filtert identische Konfiguration, bei Clock nur abgeschlossene Zielkette und minimale Darts; bei anderen Modi höchste Punktzahl, Checkout höchste Erfolgszahl. Shanghai-Sofortgewinn wird separat über reason dargestellt, nicht höher als ein Punktrekord gewichtet.

## 6. Speicherung und Coach
`appendTraining(db,session,endedAt)` gibt neues db-Objekt mit zusätzlicher trainingSessionsV1-Liste zurück, alte Felder bleiben unverändert. Identischer Datensatz mit gleicher ID ist idempotent, abweichender Inhalt löst Konflikt aus. Aufrufer muss das Ergebnis erst nach erfolgreichem Speichern als aktuellen db-State übernehmen. `inspectTraining(db)` berechnet gespeicherte Ergebnisse aus Events neu und meldet nicht auswertbare Records. Keine automatische Migration von db.training; alte Treffer/kein Treffer sind andere Messdaten und bleiben getrennt.

`summarizeTraining(records,{playerId,mode,from,to})` gruppiert je Spieler/Modus/Config und liefert Historie, Raten und Zählwerte. `recommendTraining(records,{playerId,minAttempts:10})` ist eine einfache regelbasierte Empfehlung: niedrigste beobachtete Trefferquote pro explizitem D/T-Ziel bei Mindestzahl, ansonsten Basisübungen D20/T20. Keine Diagnose der Wurftechnik, keine KI-Prognose, keine Vermischung von Checkout-Aufgaben mit Einzelwürfen.

## 7. Ergänzung 0.2.0: Claude-Bridge
`adaptEngineMatch(record, {matchId, playerIds, date, legDates?})` erwartet den in Claudes 0.2.0 dokumentierten Record (toRecord). Protokolle werden in abgeschlossene Legs und Visits übersetzt; offene Visits werden als Anzahl gemeldet und nicht historisch gewertet. Stable IDs und Uhrzeit kommen vom Host. Optional legDates pro globaler Legnummer. `summarizeEngineMatches(adapted[])` ergänzt finishedMatches, matchWins, matchWinPct auf Basis expliziter Match-Gewinner. Keine Versuche werden aus unbekannten Zielinformationen geschätzt. Bei bekanntem Ziel wird CheckoutAbsicht aus dem Zielwert und zulässigem Out-Feld abgeleitet.

Kanonischer Dart erlaubt zusätzlich creditedPoints (null oder gutgeschriebener Wert 0..Trefferwert). Wenn alle Dart-Credits vorhanden sind, muss ihre Summe dem Visit entsprechen. Bei Bust setzt der Adapter alle Credits nullwertig (0) und bewahrt die Treffer. Bei First9-Split werden diese Credits verwendet.

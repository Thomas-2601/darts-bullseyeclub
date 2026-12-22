# Karriere – erste virtuelle Liga und Pokal
Eigenständiges Modul modules/src/career.mjs, Re-export über modules/src/index.mjs. Verwendet Claude X01 für alle Spiele, kein zweiter Scoring-Algorithmus. Reale Vereine/Spieler werden nicht abgebildet; sieben frei benannte virtuelle Gegner.

## Liga
    import * as engine from './engine/src/engine/index.js';
    import {createSeason,nextHumanFixture,createFixtureMatch,commitFixtureResult,simulateRoundBots,standings,seasonSummary,nextSeason} from './modules/src/index.mjs';
    let season=createSeason({careerId:'c1',playerId:'Thomas-id',playerName:'Thomas',division:1,seed:42,legsToWin:3,doubleRound:false});
    const f=nextHumanFixture(season);
    const m=createFixtureMatch(season,f.id,engine);
    // App führt Mensch/Bot-Würfe aus. Nach match.finished:
    // season=commitFixtureResult(season,f.id,engine.toRecord(m),endedAt);
    // season=simulateRoundBots(season,engine,{endedAt,maxDarts:10000}).competition;

- 5 Divisionen (je 2 Bot-Level, 1..10); 8 Teilnehmer (Mensch + 7 Bots), Hinrunde 7 Spieltage, 28 Begegnungen; optional Rückrunde 14 Spieltage, 56. Deterministische Fixtures und Bot-Level. Bot-IDs je Karriere stabil, Schwierigkeitsstufe passt sich Division/Saison an. Bestehende Engine-Botprofile, keine individuellen psychologischen Stile.
- 501 Straight-In/Double-Out, 1–5 Gewinnlegs konfigurierbar, 1 Set. Anwurf Heimspieler, dann wechselnd. Bei einfacher Runde nur ein Treffen pro Paar, optionale Rückrunde kehrt Heim/Auswärts um.
- currentRound/nextHumanFixture: erst aktuellen Spieltag abschließen. simulateRoundBots simuliert nur reine Bot-Paarungen; menschliche Partie nie automatisch. Nicht fertige Bot-Partien bleiben offen. Dartgrenze konfigurierbar.
- commitFixtureResult: erwartet fertigen echten Engine-Record mit korrekten Spielern und Regeln, überprüft Leg-Gewinner und Gutschriften per Adapter. Immutable Ergebnis, identische Wiederholung idempotent, abweichendes Ergebnis derselben Fixture-ID wird abgelehnt. Regelvalidierung ist kein Manipulations-/Online-Anti-Cheat-System.
- standings: 2 Punkte pro Sieg, keine Remis; Punkte, Legdifferenz, gewonnene Legs, ID als deterministischer letzter Tie-Break. Noch keine direkte Duellwertung.
- seasonSummary: vollständige Saison nötig. Platz 1/2 steigt auf; Platz 7/8 steigt ab, Grenzen Division 1/5. nextSeason erstellt neue Saison mit neuem Seed, Host muss alte Saison archivieren.
- careerRecords([competitions]): fertige Fixtures in vorhandene Statistik-Engine übersetzen; doppelte Fixture-IDs abgelehnt. Kein zusätzlicher Statistikcode oder doppelter Scoring-Write. Erfasst Daten/Zeit pro fertigem Match.

## Pokal
    let cup=createCup({season,cupId:'cup1',legsToWin:3});
    // dieselben createFixtureMatch, commitFixtureResult, simulateRoundBots usw.
- Acht Teilnehmer, deterministisch gesetztes Viertelfinale, Halbfinale, Finale. Folge-Runde erst nach Abschluss aller Paarungen. Champion nach Finale. Spieler kann nach Ausscheiden verbleibende Bot-Paarungen simulieren.
- Der Pokal beeinflusst Liga-Aufstieg nicht.

## Speichern
Reine JSON-kompatible Zustände; App verwaltet separate additive Karriere-Namespace, z. B. careerSeasonsV1 und careerCupsV1, UUID/ID-Zuordnung, atomaren Write, laufende Fixtures und Historie. Kein Import bereits fremdmanipulierter Zustände ohne Schema-Validierung. App muss aktive Einzelmatches durch sichere Engine-Speicherfunktion erhalten. Bei Speicherung keine Snapshot-Duplikation jedes Replays; Match-Record ohne Undo zur Statistik. Bestehende Legacy-Daten unverändert.

## Produktentscheidungen und Grenzen
Divisionen, Punktevergabe, Tie-Break, 8 Teilnehmer, 1–5 Gewinnlegs und Auf/Abstieg sind frei definierte erste Produktregeln. Keine echten Ligen, Online-Turniere, Preisgelder, Karriere-Transfermarkt, saisonübergreifende Gegner-KI oder Benutzeroberfläche. Nur lokaler virtueller Spielbetrieb. 14 neue Tests gegen echte X01-Engine, siehe tests/career.test.mjs.

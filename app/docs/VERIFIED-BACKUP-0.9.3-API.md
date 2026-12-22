# API 0.9.3
## Backup
web/verified-backup.mjs:
- verifyArchivedMatch(item) -> {supported:true, match, options, adapted} oder {supported:false,reason}; wirft bei nicht konsistenten unterstützten Daten. item = {id,playerIds,date,record,replayProof?}. replayProof = {engineVersion,options,actions}; options entspricht newMatch, mit ganzzahligem Seed und keepHistory:false. Die Engineversion ist zwingend eine von S.replay unterstützte Version (aktuell 0.2.2 für X01).
- verifyCupArchive(cup,recordMap,cache?) -> reproduzierter Cup. Rekonstruiert aus den gespeicherten Spielresultaten die Reihenfolge der Turnierpartien; prüft 501 SI/DO, Gewinner, Teilnehmer-ID und historische Namen, Format und Links.
- previewVerifiedBackup(current,{next,...}) -> {db,summary,skipped,sourceName,...}. Reine Vorschau ohne Schreibzugriff. Bestehende selective-backup-Funktion bleibt erhalten und wird zuerst ausgeführt. Gleiche IDs und Inhalte dedupliziert, unterschiedliche Inhalte abgewiesen. Bei nicht unterstützter regulärer Partie übersprungen; fehlt dadurch eine erforderliche Turnierpartie, wird die ganze Vorschau abgelehnt. Kamera-Journal-Präfixe dürfen wachsen; keine Abweichung früherer Events.
- UI bestätigt nach Vorschau und schreibt erst dann einmalig in localStorage. Keine Wiederherstellung von Freunden, Karriere, Team-/Alternativmodi, aktiven Einheiten, Profil oder Legacy-Archiv.
## Turnier
web/cup-performance.mjs:
- tournamentReport(cup,matchRecords) -> version=1, participants, matchesPlayed, ready, rows, results, finished, champion. row: id,name,rank,matches,wins,losses,legs,legWins,average,first9,checkout,checkoutAttempts,highFinish,n180,darts. Werte ausschließlich aus zugehörigen reproduzierten X01-Partien; keine künstlichen Checkout-Quoten bei unbekannter Absicht. Platz erst nach Turnierende; unterjährige Reihenfolge ist Leistungsübersicht, kein offizielles Bracket-Ranking.
- tournamentHistory(cups) -> active / complete mit Datum, Teilnehmerzahl, absolvierten und spielbereiten Partien.
## Versionierung für Claude/Codex
replayProof muss mit zukünftiger Engine-Versionen-Routinglogik kompatibel bleiben. Keine Neuinterpretation historischer Seeds mit neuer Botlogik. Record v2 für globale Statistik beibehalten, bis neue Adapter mit eigener Version bereitstehen.

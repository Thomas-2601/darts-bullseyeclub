# API 0.9.4
## Materialversuche – modules/src/equipment-trials.mjs
- createEquipmentTrial(options,setups): Optionen id, playerId, setupA, setupB, target (standard T20), dartsPerBlock (30 oder 60), first (A oder B), startedAt. Zwei unterschiedliche aktive Setups des Spielers. Dauer 14 Tage, vier Blöcke ABBA bzw. BAAB.
- addEquipmentTrial(trials,trial): neue Versuchsliste, verhindert ID-Kollisionen.
- trialCandidates(trial,trials,history,opts): passende noch nicht verwendete Messsitzungen für den nächsten Block. opts: playerId, asOf.
- linkEquipmentTrial(trials,trialId,sessionKey,history,opts): neue Liste mit verknüpfter Revision. Nur chronologisch, ohne Überlappung, gleicher Spieler, Quelle, Board, Kalibrierung, Ziel und Dartanzahl. Historische Sitzungen dürfen nachträglich verknüpft werden, wenn sie im Versuchszeitfenster lagen.
- removeLastTrialLink(trials,trialId,opts): nur die letzte Zuordnung zurücknehmen; Originalmessungen bleiben.
- equipmentTrialReport(trial,history,opts): Status, Blockübersicht und deskriptive A/B-Auswertung. Änderungen an Messdaten können die Auswertung ungültig machen. Abstand nur bei vollständig gültigen Koordinaten und identischem explizitem Zielpunkt. Wilson-Intervalle sind deskriptiv und setzen unabhängige Würfe voraus.
- restoreEquipmentTrial(trials,trial,setups,history): Wiederherstellung nur mit gültigen Originalreferenzen, keine Überschreibung.
## Karriere – modules/src/career-form.mjs
- careerForm(competition,{playerId,asOf}): Formübersicht aus abgeschlossenen eigenen Karrierepartien des aktuellen Wettbewerbs. Gegner-Vergleich, Serie, letzte zehn Matches und tatsächliche Average-/First-9-/Checkout-Werte. Trendvergleich zweier Gruppen mit je fünf Matches, mindestens 90 Darts pro Gruppe; Checkout-Trend mindestens 20 bekannte Versuche pro Gruppe. Keine Vorhersage.
## Integration
Siehe web/app.mjs und web/verified-backup.mjs; bestehende Speicherung und Routen bleiben erhalten. Keine direkte Autodarts-Netzwerkanbindung.

# Schnittstellen 0.9.1
Alle Funktionen aus modules/src/index.mjs exportiert, ohne DOM und localStorage. UI ruft sie auf und speichert additiv unter demselben lokalen Speicherkey.

## Entwicklungszyklen
createDevelopmentCycle({cycleId,playerId,startedAt,days,goals}): 7/28/56 volle 24h-Einheiten, ISO-Start und Ende, ganzzahlige Ziele gemäß normalizeGoals. Keine Sommerzeit-Kalendertag-Regel; Laufzeit ist exakt. appendDevelopmentCycle(existing,cycle): max. 100, keine doppelte ID oder Überschneidung desselben Spielers. Kein nachträgliches Ändern der Ziele.
developmentCycleReport(c,data,{playerId,asOf}): tatsächliche Abschlüsse im halb offenen Zeitraum [Start, Ende), bei laufendem Zyklus bis einschließlich asOf. Vorperiode entspricht verstrichener Laufzeit. 501 straight-in/double-out; fehlende In-Regel ausgeschlossen. Matches haben nur Abschlusszeit (nicht Startzeit); Trainings sowohl Start als Ende im Zeitraum. Bekannte Abschlussversuche, keine geratenen Zielwürfe. Min. 5 Legs/90 tatsächliche Darts für Average, 20 bekannte Versuche für Checkout. Delta nur bei ausreichenden Daten in beiden Zeiträumen. Vor Ende status on-target/in-progress/collecting; nach Ende achieved/missed/insufficient. Trainingsdarts werden aus den Ereignissen neu gerechnet. Keine XP-Vergabe, keine Prognose.

## Saisonmission
createSeasonMission(season,{createdAt,targetRank,targetWins,average,checkout}): Liga muss vor erstem beliebigen Ergebnis stehen. Standard Rangziel 4, Siege Hälfte aufgerundet, Average 50, Checkout 20. Benutzer wählt in UI frei. seasonMissionReport(season,mission,{asOf,playerId}): validiert unveränderliche Definition, isoliert die tatsächlichen menschlichen Fixtures, blendet künftige Ergebnisse aus, nutzt echte Engine-Records. Rang vor Ende vorläufig; Werte der laufenden Saison sind kein endgültiger Erfolg. Karriereformat, Fixtures und Tabellen bleiben unverändert. Kein nachträgliches Setzen für bereits begonnene Saison.
Speicher: seasonMissions, Referenz seasonId. Kein Import dieser Missionen solange Wettbewerbe nicht vollständig validiert importiert werden.

## Dart-Setups
createEquipment({...}): eindeutige ID, playerId, Name, optional Gewicht 5–50 g, Barrel, Shaft, Flight, Spitze und Notiz; ISO-Zeit, archivedAt null. addEquipment(list,e): max. 100, keine ID-Duplikate; archiveEquipment(list,id,{playerId,at}): keine Löschung, Messdaten bleiben zugeordnet. Neue physische Konfiguration = neue ID, keine rückwirkende Änderung. equipmentUsage(setups,latestSessions,{playerId}): neueste Lab-Sitzungen vom selben Spieler pro ID; unregistrierte externe ID wird angezeigt, nicht umbenannt. UI zeigt Setup-ID zur Verwendung im neutralen Kamera-Journal. Keine automatische Hardware-Erkennung.

## Kamera-Coach
labCoach(history,{playerId,asOf,source,boardId,calibrationId,equipmentId,days=30})
Nur aktuelle Revisionen, dieselbe Quelle, Board/Kalibrierung, Setup, vollständige Sitzung im Zeitraum, keine Demo. Überlappende Sitzungen werden nicht zusammengefasst. Ziel muss explizit bekannt sein. Min. 30 Zielwürfe und 2 Sitzungen, bis zu 3 Ziele nach geglätteter Quote (hits+2)/(attempts+4), tie breaks Versuchszahl und Target. Fokus bei häufigeren falschen Ringen bzw. Nachbarfeldern; kein Schluss auf Wurfmechanik. 30-Dart-Übung mit realer manueller Eingabe; keine aus Kameradaten simulierten Trainingsereignisse. Trend nur unter den strengeren Bedingungen der bestehenden labTrendSeries.

## Backup
previewSelectiveBackup zusätzlich developmentCycles und equipmentSetups; kanonische Rekonstruktion inklusive Archivierungszeit, Duplikate exakt, ID-Konflikte und überlappende Zyklen atomar ablehnen. Saisonmissionen und Spiel-/Wettbewerbsdaten weiter vom selektiven Import ausgeschlossen. Vollständiger JSON-Export behält alles.

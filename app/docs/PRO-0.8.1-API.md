# Schnittstellen 0.8.1

Alle neuen Funktionen sind rein, ohne DOM und localStorage, exportiert durch modules/src/index.mjs.

## previewProgramReplan(program,data,options)
options: playerId, asOf (ISO), goal (auto, balanced, scoring, doubles, checkout, precision), activeBlockId (optional).
data: {training,legs}. Liefert {program,changedDays,reason}. Eine Vorschau schreibt nichts. Nur vollständig ungebundene Entwicklungstage nach dem lokalen heutigen Tag sind veränderbar. Eingangs-/Wiederholungstest bleiben identisch. Bei Änderung erhält der Plan revision und replanHistory (neue Felder, alte Pläne bleiben kompatibel). Neue Block-IDs sind revisionsspezifisch. Der Fokus bezeichnet den letzten gewählten Entwicklungsfokus, nicht rückwirkend alle Tage. Automatik nutzt belegte Ziele aus der bisherigen Diagnose; minimale Stichproben und Schwellen sind Heuristiken, keine sportwissenschaftliche Einstufung. UI zeigt Vorschau und verlangt Übernahme; keine automatische Speicherung.

## spatialDensity(session,target,{binMm=10})
Raster 5/10/20 mm, links/oben gerundetes Bin-Koordinatenpaar, Zähler und Maximum. Ausschließlich gültige gemessene Treffer, inklusive Positionen außerhalb des sichtbaren Bereiches (outsidePlot). Karte blendet außerhalb des Ausschnitts aus. Keine Interpolation oder Zielableitung.

## spatialSpread(session,target)
Ab 10 geometrisch plausiblen Koordinaten mit identischem expliziten Zielfeld und Zielpunkt. RMS der Haupt-/Nebenachse = Quadratwurzel der Eigenwerte der Populations-Kovarianz um Treffer-Schwerpunkt. AngleDeg relativ zur rechts gerichteten x-Achse, y nach unten; bei isotroper Streuung null. Bias = Mittelabstand als Vektor zum Zielpunkt. Kein biomechanischer Rückschluss.

## compareLabSessions(previous,current,target)
Gleicher Spieler, Quelle, Board/Kalibrierung, Materialsetup; chronologisch nicht überlappend und unterschiedliche sessionIds. Trefferquote-Delta in Prozentpunkten ab 20 Zielwürfen pro Sitzung; Distanzdelta ab je 20 gemessenen Treffern mit identischem Zielpunkt; Gruppierungsdelta zusätzlich ab je 5 vollständigen Aufnahmen. Kein Kausalitätsnachweis. Wilson-Intervalle (95 %) in Prozent durch wilsonInterval(hits,n); rein deskriptiv unter unabhängigen Bernoulli-Annahmen, bei korrelierten Darts potenziell zu eng. UI nutzt den jüngsten kompatiblen Vorgänger; Intervalle sind im Modul, nicht in der UI.

## previewSelectiveBackup(current,backup)
Akzeptiert JSON aus der bestehenden Exportfunktion {next,legacy}. Version 1 und gleiches profile.id vorausgesetzt. Die Standard-ID local-player ist kein Identitätsnachweis; UI zeigt Namen und fordert die Bestätigung der eigenen Sicherung. Erzeugt neues db-Objekt, summary je ausgewählter Liste und skipped-Zähler. Keine Speicheroperation. Training aus kanonischer Konfiguration und realen Ereignissen neu ausgewertet, Antworten und abgeschlossene Prüfungen rekonstruiert, Lab-Daten kanonisch geprüft und revisionsweise zusammengeführt. Abweichende Inhalte bei gleicher ID oder nicht-kanonische Ergebnisse führen zum Abbruch. Duplikate bleiben unverändert. Kein kryptografischer Echtheitsnachweis. Grenzen: max. 15 MiB in UI, 10.000 Einträge je unterstützter Liste, 1.000 Trainingsereignisse je Sitzung, Lab-Limit 10.000 Darts inkl. Revisionen. Fremde Profil-IDs und unfertige Prüfungen übersprungen.
Nicht importiert: Profile, Freunde, X01-/andere Spielhistorie, aktive Spiele, Turniere, Karriere, Programme, alte Kamera-v1-Sammlung, Ziele, Einstellungen, Altarchiv. Originalexport enthält weiterhin diese Daten; deshalb Sicherung aufbewahren. Vollständige Migration benötigt abgesicherte Replay-/Import-Schnittstellen. UI: Dateiauswahl, asynchrone Vorschau, erneute Prüfung bei Übernahme, ein lokaler Speichervorgang.

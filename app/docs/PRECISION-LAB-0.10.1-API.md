# Präzisionsprofil und CSV-Schnittstelle
modules/src/lab-precision.mjs:
- sessionQuality(session): getrennte Abdeckung von bekannten Zielfeldern, vorhandenen und konsistenten Koordinaten, expliziten Zielpunkten.
- precisionReport(history,{reference,target,asOf,days=30,allowDemo=false}): letzte Revision pro Sitzung, gleicher Spieler, Quelle, Board, Kalibrierung, Material. Nur vollständig im Zeitfenster liegende Sitzungen. Bei Überlappung oder doppelter Wurf-ID keine Aggregation. UI setzt Stichtag auf Ende der ausgewählten Sitzung. Vergleich 7/30/90 Tage.
- Räumliche Werte nur bei mindestens 20 Zielwürfen mit vollständig gültiger Position und identischer expliziter Zielkoordinate; R50/R80/R90 sind empirische Nearest-Rank-Quantile der radialen Zielabstände, keine Vorhersagen. Fehlervektor in mm; x rechts, y unten. Within10/20 einschließlich Grenzwert.
- Darteinfolge ausschließlich vollständige Aufnahmen mit drei Darts auf dasselbe Zielfeld; Prozentwerte ab 20 solchen Aufnahmen. Differenz ab 15 Prozentpunkten führt zu optionalem Wiederholungshinweis, nicht zu einer kausalen Diagnose.
- Wilson-Intervalle für beschreibende Quoten (Annahme unabhängiger Würfe; tatsächliche Abhängigkeit kann Intervalle verzerren).
modules/src/lab-csv.mjs:
- labCsvTemplate(): exakte Headerzeile für eigene neutrale Austauschdateien.
- importLabCsv(raw,{playerId}): CSV mit Komma, Dezimalpunkt, UTF-8 optional BOM, CRLF oder LF, Standard-CSV-Anführungszeichen. Max. 2 Mio. Zeichen und 3000 Darts. Ein Session-Metadatensatz (wiederholt in jeder Zeile).
- Position und Zielposition jeweils beide Koordinaten oder beide leer. x/y in mm vom Boardmittelpunkt; rechts/unten positiv. Ziel optional. Unbekannte Werte leer lassen; niemals schätzen.
- Header-Vorlage siehe docs/lab-session-template.csv; keine Beispieldaten enthalten.
- Die Funktion liefert kanonische Session v2; Schreibvalidierung über labHistory. Revisionen bleiben append-only. CSV ist KEIN natives Autodarts-Format. Keine Anmeldung, Netzwerkverbindung oder Liveübernahme.

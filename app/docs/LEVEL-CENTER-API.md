# Leistungscenter / Karriere-Portfolio (0.7.0)
ESM, keine Browser-Abhängigkeiten: modules/src/level-center.mjs.
Aufrufer über modules/src/index.mjs.

- normalizeGoals({average,checkout,trainingDarts}): ganzzahlige Ziele, Grenzen
  1–180 Punkte, 1–100 Prozent und 1–100000 Darts. DEFAULT_GOALS = 50/20/300.
- levelCenter({legs,training},{playerId,asOf,timeZone='Europe/Berlin',days=30,goals}):
  7/30/90 Kalendertage inkl. Stichtag und direkt vorheriges gleich langes Fenster.
  Nur eigene abgeschlossene 501 Legs mit inRule='straight', Double-Out;
  andere oder unbekannte In-Regeln werden ausgeschlossen, nicht geschätzt.
  Adapter gibt inRule additiv aus record.config.start aus; gespeicherte Rohrecords bleiben gleich.
  Der Average ist dartgewichtet; Median und Range der einzeln auswertbaren Leg-Averages
  sind separat. Trainingsdarts aus validierten abgeschlossenen Sessions, keine X01-Vermischung.
  Zielstatus Average erst mit >=5 Legs und >=90 Darts, Checkout erst
  mit >=20 explizit bekannten Versuchen; Schwellen sind Produktheuristik, keine Signifikanz.
  Trend nur wenn beide Stichproben ausreichend; null = nicht auswertbar.
  Trainingsziel bewertet immer den gewählten Zeitraum; Ziele bleiben beim Wechsel gleich.
- cameraProgress(records,{playerId,asOf,timeZone,days}): kanonische Daten aus camera-analysis,
  Demo ausgeschlossen, getrennte Quelle/Board/Kalibrierung/Ziel. >=10 bekannte Zielwürfe
  je Zeitfenster für Quote, >=10 räumlich nutzbare Zielpunkte je Fenster und
  identische explizite Zielposition für Millimetervergleich. Positive Trefferquote-Differenz
  ist besser; negative Fehler-/Streuungsdifferenz ist besser. Keine Statistik über Ermüdung.
- careerCenter(competitions,{playerId,asOf}): eigenes Karriere-Portfolio, aktueller
  Saisonplan, abgeschlossene Ergebnisse bis Stichtag, maximal mögliche Punkte anhand
  verbleibender eigener Begegnungen. Kein historischer Turnierbaum-Replay; nicht auf
  fremde Liga-/Turnierlogik von Claude anwenden.
- Web: /web/quick-entry.mjs quickSuggestions(active,total) nutzt Claudes entry.js
  direkt. Bis zu 12 Vorschläge aus 48 Kandidaten, geprüft mit bestehender Draft-Replay-Logik.
  Keine Vollständigkeitsgarantie (Reihenfolge, kurze Visits). Manuelle Eingabe bleibt möglich.

LocalStorage: optional performanceGoals im alten darts-tracker-next-v1 Objekt;
kein Write beim Laden und keine Änderungen an alten Einträgen. Kamera-Speicher
wie 0.6.0, kein Autodarts-Netzwerkzugriff.

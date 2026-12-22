# Integrationsaudit 0.6.0
- 455 automatisierte Tests in Node 24, 0 Fehler; frühere 412 Tests erhalten.
- Neu: 20 Tests für Kameraformat/Geometrie/Import und Aufnahmeeingabe,
  2 Tests für Engine-Version und Replay. UI-Smoke zusätzlich erweitert.
- 4/4 bekannte X01-Import-Defekte weiterhin abgelehnt.
- Quellvergleich: neue Claude-Engine unverändert in engine/, altes
  engine-compat/src nur für frühere Modus-Replays. X01-Dateien unverändert.
- Reale Desktop-Browser-Vorschau: Dashboard, getrenntes Demo-Trefferbild,
  501 → 321 nach 180, Reload 321, 60 als drei S20 mit Entwurf-Chips,
  Bestätigung 261, Live-Average 120 nach sechs Darts.
  Nur gezielte Stichprobe, keine umfassende visuelle oder mobile QA.
- Kamera-Demo zeigte 10/10 nutzbare Punkte, 60 % Treffer auf selbst
  gesetztes T20-Ziel, 6,7 mm mittleren Abstand. Ausschließlich künstliche
  Testdaten, keine echte Kamera verbunden.
- Neue Engine-Simulation: beide Seeds unabhängig mit 20 Spielen je
  650 Kombinationen wiederholt, 26.000 beendet, 0 Abbrüche.
  Eingehende CSV 12345: 650 Zeilen, 650.000 Spiele, 0 Abbrüche; zweite
  eingehende CSV 987654: 130 Zeilen und altes Schema ohne Spielertyp.
  Deshalb das zweite vollständige Ergebnis nicht aus dem Upload ableiten.
- Neue Diagnose: createAtc({variant:'double', players:[{name:'a',bot:5,type:'scorer'},
  {name:'b',bot:3,type:'doubles'}],seed:123}), playBotAtcVisit, exportAtc,
  importAtc → "ATC-Speicherstand nicht verifiziert". importAtc rekonstruiert
  nur name und bot, nicht type. Bitte Claude korrigieren, nicht unseren
  unveränderten Engine-Ordner patchen. Andere 3 getestete Modi akzeptierten
  dieselbe Typkombination. Unser Web-Replay benutzt gespeicherte Spieleroptionen,
  nicht den nativen importAtc. Kein allgemeiner Nachweis aller Importe.
- Kein Cloud-Sync, Online-Spiel, Backup-Rückimport, native App oder
  Autodarts-Live-Anbindung. Keine echten personenbezogenen Kamera-Daten übertragen.
- Autodarts-Normalform ist eigene Entscheidung, kein offizielles API-Schema.
- 170 Multiplayer-Regelvorschlag: 10 Versuche je Spieler, pro Versuch 170 neu,
  Double-Out, konfigurierbar 3/6/9 Slots (Standard 9 im Multiplayer, 3 Solo).
  Bust je Aufnahme. Gleiche Anzahl Versuche für jeden. Meiste Finishes gewinnt,
  bei gleicher Zahl weniger tatsächliche Darts für erfolgreiche Versuche,
  bei weiterem Gleichstand unentschieden. Produktregel, keine Norm.

- Der unabhängige vollständige Lauf mit Seed 987654 (1.000 je Kombination)
  war bei der Freigabe noch nicht abgeschlossen. Er ist nicht Teil des
  bestätigten Testergebnisses.

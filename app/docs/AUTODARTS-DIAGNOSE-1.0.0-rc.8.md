# RC8 – Autodarts-Kompatibilitätsdiagnose & Zielpunkt-Experiment
Stand 21.12.2026

## Quellen und Grenzen
- Offizielle Autodarts-Desktop-Anleitung: https://docs.autodarts.com/getting-started/detection/autodarts-desktop/ — Board Manager im Browser am Board-PC unter localhost:3180.
- Community-Projekt HomeDarts: https://github.com/Dennis-Otto/homedarts-for-autodarts/blob/main/docs/how-it-works.md — berichtet lokale WebSocket-Ereignisse unter /api/events, je nach Version weitere Schnittstellen.
- Kompatibilitätsberichte: https://github.com/Dennis-Otto/homedarts-for-autodarts/blob/main/docs/README.md — Schnittstellen der Version 2/2.1 können abweichen; keine offizielle Stabilitätsgarantie.

Die Diagnose testet ausschließlich ws://127.0.0.1:3180/api/events. Der Pfad ist ein Community-Hinweis, keine offiziell zugesicherte API. Wir nutzen keinen Cloud-Login, keine Tokens, keine Schreiboperationen und keine fremden Server. Keine Aussage über die installierte Version oder die tatsächliche Nachrichtenstruktur bei Thomas, bis ein Hardware-Test vorliegt. Die Diagnose ist **kein Wurfadapter**. Sie bildet keine Scores, Ziele oder Koordinaten ab. Die bestehende normalisierte RC7-Dateibrücke bleibt unverändert nutzbar.

## Hardware-Test Windows
1. Autodarts wie gewohnt starten.
2. ZIP vollständig entpacken; Node.js 24 wird für dieses Hilfsprogramm empfohlen (WebSocket verfügbar).
3. AUTODARTS-DIAGNOSE-WINDOWS.bat doppelklicken.
4. Binnen 30 Sekunden einige Darts werfen und entfernen; wenn möglich auch eine Erkennung korrigieren.
5. Die Datei autodarts-diagnose-*.json auf dem Desktop prüfen und weitergeben. Bei geänderten Desktop-Pfaden kann der Starter nicht schreiben; alternativ im entpackten Ordner ausführen: node tools/autodarts-probe.mjs diagnose.json.
6. Bei opened=false oder 0 Meldungen die Autodarts-Version mitliefern. Keine Logins, Tokens oder kompletten Netzwerk-Mitschnitte senden. Ein positives Ergebnis beweist Erreichbarkeit, nicht korrekte Wurferkennung.

Ausgabe: endpoint, opened, reason, messages, formats, shapes (allowlist-gefilterte Pfade, Datentyp und Anzahl), valuesStored=false. Keine Nachrichtenwerte, keine beliebigen Feldnamen. Maximal 100 Nachrichten, 30 Sekunden im Starter, 64 KiB pro verarbeiteter Nachricht; JSON-Tiefe 8, 20 Arrayelemente und 40 Objektschlüssel je Knoten, max. 2000 Pfadkombinationen. Größere oder binäre Nachrichten werden nur gezählt. Der WebSocket-Client selbst ist keine harte Netzwerk-Speichergrenze für sehr große Frames. Nur auf dem eigenen PC mit vertrauenswürdigem lokalen Dienst einsetzen.

## Zielpunkt-Experiment: API
modules/src/aim-lab.mjs: aimExperiment(history,{reference,target,asOf,days=90})
- Ein Spieler, dieselbe Quelle, Board-ID, Kalibrierung, Materialsetup; nur neueste Sitzungsrevision und ausgewählter Zeitraum.
- Mindestens 3 nicht überlappende Sitzungen, 60 ältere Zielwürfe und 30 Würfe in der letzten Sitzung. Identische explizite Zielkoordinaten, vollständige gültige Ist-Positionen. Keine Demo, keine fehlenden Positionen oder Geometriekonflikte. Doppelte Wurf-IDs sperren die Analyse.
- Kandidaten: 2-mm-Raster, maximal 6 mm Versatz, Zielpunkt bleibt im gleichen Feld. Für Triple-Ziele: Punkte pro drei Würfe; für übrige Felder: Zielfeldquote. Bei Gleichstand geringster Versatz, dann deterministische Reihenfolge.
- Kandidat ausschließlich aus den älteren Sitzungen; letzte Sitzung bleibt für unabhängige rechnerische Prüfstichprobe unberührt. Keine Optimierung auf der Prüfstichprobe. Rückgabe: eligible/reason, objective, trainingDarts, holdoutDarts, anchor, offset, training/holdout baseline und shifted, candidateCount, suggestRetest.
- Koordinaten rechts/unten positiv. Alle Verschiebungen sind rechnerisch auf beobachtete Treffer angewandt. Annahme gleichbleibender Streuung bei versetztem Ziel ist unbewiesen. Keine Aussage über kausale Effekte, kein automatisches Umstellen des Ziels. Auch ein positiver Test kann zufällig sein, tatsächlicher A/B-Vergleich notwendig.

UI: Performance Lab → eigene Sitzung → Zielfeld → Zielpunkt-Experiment. Bei fehlender Datenbasis bleibt die Begründung sichtbar. Kein Speicherschema geändert.

## Audit
Engine und Engine-Kompatibilitätsverzeichnis unverändert. Kein Eingriff in Spielstände. Neue Tests prüfen reale lokale WebSocket-Verbindung gegen eine kontrollierte Teststelle, Datenschutzfilter, Grenzen, Stichprobentrennung, negative/positive Prüfergebnisse, Datenqualität und bestehende simulierte UI-Ereignisse. Windows, Safari, echtes Board und tatsächlicher Autodarts-Ereignisstrom wurden nicht getestet. Native Anbindung erst nach tatsächlichem Versions-/Payload-Nachweis.

Testergebnis Node 24.24.0: 973/973 grün, keine Fehlschläge (21.12.2026).

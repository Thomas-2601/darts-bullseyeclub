# Unabhängiger Audit – 20.12.2026

Quelle: bereitgestellte darts-tracker-release.zip, SHA-256 8ab1953ee8b8cdd31d2b34daea9a80bbb855214cb631a27153d25775a76dbbc8. Geprüfte aktualisierte HTML: c43a5e1971d9463c345b1607dc0b0a0da59b2af4326d3d2a5076a853f7aeef47.

Die Originaldateien wurden unverändert entpackt und nicht in dieses Integrationspaket kopiert. Kein Eingriff in das öffentliche Artifact. Prüfung bestand aus Quelltextinspektion, vorhandenen Regressionstests und einem neuen VM-Integrationstest. Kein Browser, keine echten Benutzerprofile.

| ID | Befund im Release | Priorität | Ergebnis im separaten Paket |
|---|---|---|---|
| STAT-01 | agg(), renderGame2(), statVerlauf(), statWoche() verwenden Punkte/Visits, obwohl Visits vorzeitig enden | P0 | durchschnitt pro tatsächlicher Dartanzahl implementiert; UI-Umstellung offen |
| STAT-02 | agg() deklariert jeden Visit mit Startrest <=170 als Checkout-Versuch, inkl. Bogey Numbers | P0 | getrennte Metriken für mathematisch finishbare Visits, Checkout-Darts und Ziel-Doppel |
| STAT-03 | First-9-Average nimmt drei Visits, auch wenn weniger als neun Darts geworfen wurden | P0 | erste neun tatsächliche Darts, exaktes Splitten bei verfügbarer Information |
| STAT-04 | matchRecord() speichert Summen und Labels, keine Dart-Intention | P0 | Legacy-Adapter erhält Labels/Dartzahl, lässt Ziel und Checkout-Absicht unbekannt |
| STAT-05 | Gruppierung per Name, Bot-Heuristik via Namensanfang | P1 | stabile IDs im neuen Vertrag; Legacy-IDs heuristisch; Zuordnung offen |
| STAT-06 | statComputer() mischt Varianten und berechnet agg() wiederholt | P2 | Filter X01/Leg/Match/Set/Zeit/Spieler; nicht-X01-Statistiken bleiben unverändert |
| STAT-07 | simulation harness nutzt tatsächliche Dartanzahl; Doppel-Hook prüft d.d, auch falsches Doppel zählt; Bull-Hook fasst 25/50 zusammen; CO% basiert auf Rest <=170 | P1 | neue explizite Zielmetrik im Vertrag, alte CSV nicht umgedeutet; Claude muss eigene Simulations-Hooks anpassen |
| TR-01 | alte Trainingsdaten sind boolesche Aufgaben ohne Einzeldarts | P0 | alte Einträge bleiben unverändert; neue additive Sessions |
| TR-02 | trainAnswer()/startDaily() zählen ohne hartes Ende, Tagesfortsetzung setzt Schritt zurück | P1 | nicht verändert; neues Training mit definierten Abschlussbedingungen, alte Tageseinheit separat offene Aufgabe |
| TR-03 | bobDart() zieht bei jedem Fehlwurf halben Doppelwert ab | P1 | eigener Bob-Modus mit Rundenauswertung; Altstatistik nicht vermischen |
| TR-04 | wenige Trainingsmodi, kein universeller Session-Vertrag | P1 | 14 Modi und pure Replay-Logik |
| CORE-01 | aiX01b() kann alte Route nach Fehlwurf weiterverfolgen | P1 | nicht im Scope, Übergabe Claude |
| CORE-02 | outs() deckelt auch Straight-Out auf 170; UI prüft Startrest statt Rest nach aktuellem Dart | P1 | canFinish() berücksichtigt Out-Regeln; kein Ersatz für Route-Engine |
| CORE-03 | laufender Spielstand nicht im localStorage | P1 | Codex/Claude offen; keine Game-Engine-Änderung |
| QA-01 | 34 Tests beinhalten einen CSV-In-Target-Check; Dieser checkt vorhandene Datei, führt Simulation nicht aus; zwei alte Statistiktests prüfen die alte Visit-Formel | P0 | 53 neue Tests plus produktiver Legacy-Smoke-Test; alte Tests unverändert |

## Abgrenzung
Das neue Modul korrigiert Berechnungsmethoden, nicht die schon laufende UI. Legacy-Daten werden nicht nachträglich erfunden, verändert oder gelöscht. Nicht-X01-Auswertungen, Match-Siegquote über mehrere Legs, genaue Trefferkoordinaten, Online-Spiele, Karriere, tägliche Ziele und mehrsprachiges UI sind nicht geliefert. Coach ist eine kleine evidenzbasierte Empfehlung, kein kompletter adaptiver Trainingsplan. Keine unabhängige Neusimulation der Bots durchgeführt.

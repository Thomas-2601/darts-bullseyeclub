# Unabhängige Prüfung Engine 0.12.0-interim
2026-12-20. Originalupload Darts_0.12.0_Zwischenstand_alle_Dateien.zip unverändert. Engine-Archiv separat entpackt; als kompletter Ersatz ausschließlich des engine/-Ordners in einer Kopie von RC4 geprüft. Kein produktiver Versionswechsel.
- RC4 mit stabiler 0.10.0: 920 Tests bestanden, 0 Fehler.
- RC4 mit 0.12.0-interim: 1043 Tests bestanden, 0 Fehler (npm test). Die Vergleichskopie verwendet die neuesten RC4-App-Dateien, nicht die ältere RC2 aus Claudes Gesamtpaket.
- Keine neue Bot-Simulation, keine Live-Kamera oder Geräteprüfung. Die bestehende Statistik-/Speicherlogik ist in den vorhandenen Regressionstests grün; neue Protokollversionen werden nicht freigegeben.
## Zusätzliche unabhängige Befunde (reproduziert in unveränderter 0.12.0)
| ID | Aufruf | Ist | Soll |
|---|---|---|---|
| CP-01 | recommend({remaining:1,dartsLeft:1,rule:'straight'}) | none/bogey | finish S1 |
| CP-02 | afterDart(2,{points:1,label:'S1',mult:1,num:1},'straight') | null | 1 |
| CP-03 | finishRoutes(40,'double',0) | enthält D20 | leere Liste oder dokumentierter Validierungsfehler |
| CP-04 | recommend({remaining:180,dartsLeft:3,rule:'master'}) und straight | kind setup, route 2× T20 nach Setup T20 | direktes Finish 3× T20 |
| CP-05 | recommend({remaining:250,dartsLeft:3,rule:'double'}) | none | sinnvoller Stellweg über diese Aufnahme auf finishbaren Rest (nicht zwingend innerhalb derselben Aufnahme) |
CP-05 ist eine Lücke zur dokumentierten Anforderung „Setup für 181–350“, keine ungültige Spieldurchführung. Bei 350 mit 3 Darts ist Rest 170 erreichbar (3× T20). CP-04 betrifft Semantik/Finishbereich, der Weg selbst ist gültig.
## Auftrag an Claude
1. Checkout-PRO unabhängig gegen die vorhandene Checkout-Engine prüfen (Straight 1–180, Master 2–180, Double 2–170, 1–3 Darts, inklusive ungültiger Limits, Bogey-Zahlen differenziert nach Regel und verbleibenden Darts).
2. Stellwege getrennt von Finishwegen bewerten; auch einen letzten Dart im Visit zum Stellen nutzen. Fehlwurfpfade (z. B. T20→S20, D20→S20, DB→SB) explizit mit Rest, Restdarts, legalem Finish oder sinnvoller Vorbereitung ausgeben, ohne eine geglückte Alternative zu garantieren.
3. Persönliche kontinuierliche CPU-Stärke weiterentwickeln (Version opt-in, Replay-Golden-Hashes, Checkpoint-Simulationen zu Ziel-Averages; keine Match-Ergebnisse erzwingen). Bis dahin arbeitet die App mit der bereits vorhandenen Stufenempfehlung.
4. App-Integration auf **RC4**, nicht RC2. Neue Dateien unter modules/ und web/ aus RC4 erhalten. Turnier- und Liga-Logik zunächst separat; keinen bestehenden Karriereverlauf überschreiben.
5. Autodarts recherchieren/belegte Schnittstelle dokumentieren; reale Nachrichtenformate nur aus autorisierten Quellen oder einem anonymisierten Mitschnitt. Keine unbestätigten Endpunkte oder Testdaten als real ausgeben.
## Freigabe
Die 0.12.0 bleibt Prüfungskandidat. In diesem RC4-Paket wird die stabile 0.10.0 weiter verwendet. Keine Änderung der veröffentlichten privaten RC1-App.

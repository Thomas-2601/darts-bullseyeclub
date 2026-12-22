# Audit 0.4.0 – 20.12.2026
## Ergebnis
Lokale Integrationsvorschau, keine Produktionsfreigabe. Claude Engine 0.2.2 wurde während der Entwicklung geliefert, bytegleich übernommen (diff -qr gegen entpackten Upload ohne Ausgabe). Fachmodule aus 0.3.1 und alte HTML-Arbeitskopie wurden ebenfalls bytegleich erhalten. Historische Berichte aus 0.3.1 beschreiben den damaligen Stand; dieser Audit ist für das neue Paket maßgeblich.

| Prüfung | Ergebnis |
|---|---|
| Node 24.24.0, npm test | 265 bestanden, 0 fehlgeschlagen: 121 Engine, 125 bisherige Modul-/Bridge-/Karrieretests, 19 neue Host-/Board-/UI-Ersatztests |
| Vier 0.2.1-Importdiagnosen | alle abgelehnt, docs/import-diagnosis-0.2.2.json |
| Bot-Simulation über Adapter, je Seed/Stufe 1000 Legs | 20.000 abgeschlossen, 0 offen |
| Zielbereich je Stufe | in beiden Seeds alle 10 Stufen für beide Spieler und Gesamtmittel im Ziel |
| Statistik-CSVs | neu erzeugt und bytegleich zu 0.3.1; Dateinamen mit 0.2.1 aus altem Tool beibehalten, Inhalt neu mit 0.2.2 berechnet |
| HTTP-Server | Root 302, UI/JS/Engine/Module/Legacy 200, package.json 404 |
| UI-Ereignisse ohne Browser | Profil, vier Spieler, solo X01, Touch-Board-Mapping, Checkout, Training, Undo, Coach, Akademie, Karriere und Fortsetzung im DOM-Ersatz geprüft |
| Playwright mit echtem Browser | blockiert: /usr/bin/chromium hat kein Zielbinary unter /usr/lib/chromium/chromium, auch kein Playwright-Browser vorhanden. Skript und Fehlerprotokoll enthalten; keine Screenshots erzeugt. |

## Fachlicher Umfang
- X01: 7 Modi, In/Out, Legs/Sets, Anwurf, zehn Computerstufen, lokal 1–4 Spieler mit gespeicherten Freunden. Einzelwürfe, Bull 25/50, optional explizites Ziel, Treffer am Canvas-Dartboard, Bust und Checkout über echte Claude-Engine. Aufnahme vorzeitig beenden und Undo. Bot-Turn automatisch, bei Navigation pausiert. Match-Records erst nach expliziter Bestätigung.
- 17 Trainingstypen, konfigurierbare Ziele/Dartlimit/Runden je nach Modus. Coach mit Minuten/Schwerpunkt, 8 Akademie-Lektionen und generierten Checkout-Fragen, XP/Erfolge und Tagesziele aus echten Daten.
- Statistik: bekannte genaue Dartzahl, First9, explizite Checkout- und Doppelversuche mit Datenabdeckung, Trefferhäufigkeiten, 7/30 Tage, Altbestand getrennt.
- Karriere: Saison und Pokal, echte Botresultate, Tabellen, menschliches Match, Auf/Abstieg, Saisonwahl. Archiv wird nicht doppelt in Statistik eingerechnet.
- Speicherung: Version-tagged action log für gestartete Matches, lokale Wiederaufnahme; unabhängiger Key, alte HTML bleibt intakt, optionales Altarchiv ohne automatische Zusammenführung. Backup Export.

## Offene Punkte und Risiken
P0: Echte Chromium-/Safari-/iOS-Tests samt visueller Kontrolle auf realem Smartphone; insbesondere Board-Hit-Zonen am Touchscreen, kleine Bildschirme, Persistenz/Quota und Dateidownload. Playwright ist vorbereitet, nicht bestanden oder als bestanden behauptet.
P1: Vollständige Wiederherstellung neuer Backups mit Schema-/Versions-/Record-Prüfung; alter Datenexport muss aus ursprünglichem Artifact stammen (Origin-Grenze). Neue App liest historische X01-Daten nur separat, kein Mapping alter Namen auf neue IDs und keine Anzeige aller alten Trainings im Dashboard. Original-App bleibt nutzbar.
P1: Mehrtab-Speicher-Konflikte und Quota; keine atomare Transaktion über mehrere Geräte. Replay ist linear pro Eingabe, daher Gesamtaufwand bei sehr langen Partien quadratisch. Aktive Replays sind an Engine 0.2.2 gebunden, künftige Migration muss gezielt erstellt werden. Keine fremden aktiven Matches werden importiert.
P1: Cricket, Killer, ATC weiterhin in der alten HTML, nicht in der neuen Oberfläche integriert. X01-UI maximal vier Spieler (Engine acht). Master/Double-Regeln, Set-Undo etc. sind in Engine-Tests abgedeckt, nicht vollständig in UI-E2E.
P2: Bot-Simulation in Worker, neuer Backup-Import, schnellere Summentastatur, Favoriten, monatlicher Bericht/Heatmap, Sound/Haptik/PWA. Online und Sync erst später. UI-Farbwahl Clubhouse-Dunkelgrün mit Limettenakzent ist neuer eigener Entwurf, keine freigegebene Markenentscheidung. Nur Dark-Design in neuer Vorschau, Alt-App behält ihre Modi.
P2: Engine-Verifikation hat dokumentierte Grenzen (Init-RNG-Manipulation nicht immer erkennbar, wenige Set-/Bob-Importfälle, Node18 nicht geprüft). Keine Anti-Cheat-Zusage.

## Reproduktion
npm test; npm start; npm run test:browser (Playwright installieren und Chromium-Pfad bereitstellen). out/ enthält tatsächliche Logs; test-output.txt enthält letzten Testlauf. Die Original-Engine wird nicht nachgebaut und nicht verändert.

# Audit 0.9.1 (20.12.2026)
## Testnachweis
- Node v24.24.0, npm test: 660 bestanden, 0 fehlgeschlagen (vorher 643); 17 neue Tests. Siehe test-output.txt.
- Neue Tests prüfen Zyklusgrenzen (inkl. Ende exakt), Ausschlüsse, Werte/Sample-Gates, Missionssperre, echte menschliche Fixtures inkl. abgeschlossener virtueller Liga, Equipment, Kamera-Coach und selektiven Import.
- Simulierter DOM-Test umfasst Saison-Ziele vor Spieltag, neuen Entwicklungszyklus, Setup anlegen/archivieren. Bestehende UI-Flows weiterhin grün. Kein echter Browsertest oder Kameratest.
- diff -qr gegen 0.9.0: engine/ und engine-compat/ identisch. Keine neue Bot-Simulation. Engine-Probleme aus 0.9.0 unverändert upstream offen.
- Lab-Testdaten synthetisch, keine gemessenen Kamerawürfe aus einem echten Board.
## Entscheidungen
- Feste Ziele sind bewusst nicht nachträglich editierbar, keine XP/Belohnungsduplikate. 7/28/56 × 24h, nicht lokale Kalendertage.
- Vergleich der bekannten Daten; Sample-Schwellen und Coach-Rangfolge sind Produktheuristik, keine statistische Signifikanz oder biomechanische Diagnose.
- Datum eines X01-Legs ergibt sich aus dem gespeicherten Match-Abschluss, deshalb können vor Zyklusbeginn gestartete Spiele mitzählen, sofern sie währenddessen beendet werden.
- Setup-ID manuell im Journal verwenden; Archivierung erhält Messungen. Kein Rückwirkendes Zuordnen alter IDs.
## Backlog
P0 Claude nächste Engine integrieren, Import und Korrekturen prüfen, echtes iPhone testen.
P0 echte Autodarts-Schnittstelle mit Beispieldaten, Kamera-Kalibrierung und Netzwerkverbindung.
P1 Wettbewerb-/Match-Replay-Backup und Missionsimport, mehrere Geräte und Synchronisierung.
P1 Turniere UI, Ausbullen und historische Aufnahmekorrektur nach Upstream-Fix.

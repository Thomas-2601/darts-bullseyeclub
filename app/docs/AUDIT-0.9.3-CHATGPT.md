# Audit – 0.9.3, 20.12.2026
Basis: Darts_Tracker_Integration_0.9.2.zip. Engine + engine-compat per diff unverändert. Kein Eingriff in Claudes bestehende X01-, Bot- oder Turnierlogik.
## Tests
704/704 Node-Tests bestanden, davon 313 Engine-Tests. 18 neue Tests (14 Backup, 4 Turnierstatistik), bereits existierender simulierter DOM-Test erweitert. Prüfungen: alte/neue Menschen-Matches, neue echte Botwürfe, Seed-Fehlen, Manipulation von Dartwert/Checkout/Gewinner/Replay, atomare Ablehnung, verknüpfte Cup-Partien, fehlende Links, Mehrfachlinks, Deduplikation, Kamera-Präfix/Korrekturen, Turnierbericht und tatsächliche 501-Metriken. Engine-Massensimulationen nicht erneut ausgeführt, da Engine unverändert.
## Einschränkungen
- Der Restore ist selektiv, nicht vollständiger Gerätesync. Alte Bot- und zufällig gestartete Matches ohne Seed sind nicht unabhängig reproduzierbar; bei zukünftiger Engine-Version ohne Replay-Support wird übersprungen. Alte nichtzufällig gestartete reine Menschenmatches verwenden ihren unveränderten Zufallszustand für die Replay-Prüfung.
- Abgeleitete Daten werden überprüft, aber echte Spieleridentität, physische Würfe und Zeitstempel sind nicht kryptografisch nachgewiesen. Lokale Profil-ID ist kein Identitätsnachweis. Ein selbst erzeugter konsistenter Datensatz ist technisch möglich.
- Bei Cup-ID-Konflikt (auch legitimer neuer Stand gegenüber älterem bestehenden Stand) wird bewusst nicht zusammengeführt; kein Überschreiben des lokalen Fortschritts. Keine Wiederherstellung eines laufenden aktiven Spiels aus einem Backup.
- Kamera-Journal-Restore verarbeitet nur das vorhandene normalisierte Austauschformat, keine direkte Autodarts-Verbindung; kein reales Kamerasystem verfügbar. Herkunftsangaben müssen vom Nutzer/Adapter korrekt geliefert werden.
- Proof speichert Aktionen zusätzlich zum Record, verbraucht mehr lokalen Speicher. Browser-Speicherlimit bleibt geräteabhängig; Export regelmäßig nutzen. Keine Migration von älteren Bot-Matches ohne gespeicherte Seeds.
- Turnierberichte zählen nur belegte Matchdaten; Checkout-Quote ohne explizite Zielinformationen bleibt unbekannt. Platzierung der Engine bei gleicher Ausscheidungsrunde bleibt unverändert.
- Echter Browser/iPhone-Test und Hardware-Test ausstehend; UI nur per simulierter DOM-Ereigniskette geprüft.
- Claude arbeitet unabhängig an 0.10.0; seine nächste Lieferung ist noch nicht integriert.

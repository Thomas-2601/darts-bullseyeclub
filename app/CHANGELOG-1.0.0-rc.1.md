# 1.0.0-rc.1 · 20.12.2026
Basis: 0.10.9, stabile Engine 0.10.0, kompatible Replay-Engine und unveränderte Speicherformate.
- Optimistischer Abgleich des lokalen Speicherstands unmittelbar vor jedem Schreibvorgang. Veraltete Tabs werden gesperrt, statt neuere Daten zu überschreiben.
- Bei beschädigten/inkompatiblen Daten: Neu laden und unveränderte Rohdaten als Text sichern. Kein automatischer Reset.
- Hilfe & Version im Menü (auch mobil über Mehr), Bedienung, Installation als Home-Bildschirm-Symbol und klare Grenzen.
- Download-Meldung verspricht keinen erfolgreichen Dateisystem-Download.
- Start- und Abnahmehandbuch für private Auslieferung, Linux/macOS-Startanleitung.
- Neun neue automatisierte Tests. Kein Eingriff in Spielregeln/Engine/Statistikalgorithmen.

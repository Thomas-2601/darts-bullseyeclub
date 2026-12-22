# 0.4.0 (2026-12-20)
- Lokale responsive Clubhouse-Oberfläche mit Dashboard, X01, 17 Trainingsmodi, Coach, Akademie, Statistik, Karriere, Checkout-Rechner, Profil/Freunde, Dartboard-Eingabe und Export.
- X01-Historie und laufende Trainings in eigenem Speicher-Namespace; eventbasierter Match-Replay, Bot-Aufnahme, Pause, Undo; Ergebnis erst nach Bestätigung.
- Alte App als separate unveränderte HTML-Arbeitskopie erhalten; alte Daten read-only und optionales JSON-Archiv.
- Lokaler Server ohne Laufzeit-Abhängigkeiten; Windows-Starter.
- Neue Node-Tests für Store und simulierte DOM-Ereignisse. Playwright E2E erstellt; in dieser Umgebung nicht ausführbar (Chromium-Binärdatei fehlt).
- Claude Engine 0.2.2 unverändert aus Upload integriert; fachliche Module aus 0.3.1 unverändert.

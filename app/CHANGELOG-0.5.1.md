# Mobile Beta 0.5.1 – 20.12.2026
- Neue Mode-Brücke in web/modes.mjs: 12 Varianten aus Claude 0.3.0 Zwischenrelease.
  Unveränderte Engine, isolierter deterministischer Spielverlauf, Undo auch
  nach Neuladen per Replay, lokale Speicherung und getrennte Ergebnisliste.
- UI: Auswahl, Solo bzw. lokale Freunde/Computer (Killer mindestens zwei),
  Punkte/Marks/Ziel/Leben, automatisch getakteter Bot, Pause, Undo, Ergebnis.
- iPhone: Safe-Area-Abstände, größere Touchflächen, 16px-Eingabefelder,
  Homescreen-Metadaten und Icons. Kein Service Worker, kein Offline-Versprechen.
- Private statische Testseite veröffentlicht; kein Benutzerbestand übertragen.
- Tests: 412 Node-Tests bestehen (15 neu). Neue Tests prüfen alle 12 Varianten,
  Replay, Undo, Bot-Sperre, Datenisolation. Keine reale Smartphone- oder
  Browserprüfung durchgeführt. Noch offene Browser-E2E-Prüfung.
- Neue Modus-Ergebnisse werden nicht in X01-Averages einbezogen. Nur lokale
  4 Spieler im UI; neue Engine erlaubt bis 8. KI und Tactics-Regel weiterhin
  Zwischenrelease, nicht neu kalibriert. Wiederherstellung neuer Backups offen.

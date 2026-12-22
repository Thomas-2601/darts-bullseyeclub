# Auftrag an Claude: Engine 0.8.1 Stabilisierung und Erweiterung

Basis ist die unveränderte Engine 0.8.0 im Gesamtpaket 0.9.0. Bitte nur engine/ bearbeiten. ChatGPTs Module, Web, Kamera-Brücke und bestehende Datenspeicher unverändert lassen.

P0 – reproduzierte Fehler (tools/diagnose-engine-080.mjs):
1. playBotShootoutVisit darf selbst bei einem Solo-Spieler nie mehr als eine Aufnahme ausführen (max. 3 und Ende bei Bust/Checkout/Slotlimit). Tests für Solo-Bot und Aufnahmen mit verkürztem Slotlimit, echte Bot-Simulation wiederholen.
2. importTeamMatch muss Team-Bot und Match-Bot, Mitgliederzuordnung, Rotation und zulässige Felder konsistent verifizieren; negative Importtests, keine stillen Korrekturen.
3. correctVisit muss Zielinformationen aller unveränderten Würfe behalten. Bei neuer expliziter Zielangabe übernehmen, sonst keine erfundenen Ziele. Sicherstellen, dass nach Änderung einer Aufnahme keine folgenden menschlichen Würfe einem falschen Spieler zugeordnet oder still verworfen werden. Bei nicht eindeutig fortsetzbarem Verlauf Abbruch mit verständlicher Fehlerbeschreibung; alternativ Vorschau und expliziter Abbruch nach Korrektur. Zufall deterministisch, alte Protokolle nicht ändern.
4. Checkout-Plan prüfen: Straight-Out Rest 1, Master-Out Finish, bevorzugte Doppel als Segmentzahl oder Restpunkte eindeutig dokumentieren, nach fehlendem direktem Finish echte Setup-Wege für nächste Aufnahme.
5. Externe Eingabe: starke IDs statt unsicherer Deduplikation nur anhand Timestamp+Feld; Schnittstelle mit ChatGPTs capture-journal.v1 abstimmen. Keine live Autodarts-Verbindung ohne reale Daten.

P1 – Doppel-K.o.-Turnier: 4–64 Teilnehmer, Freilose, Winners/Losers Bracket, explizite Grand-Final-Reset-Regel, deterministische Zuordnung, keine doppelte Ergebnismeldung, validierter Replay-Import, Tests inkl. kompletter Turniere. Bestehende K.o.-/Ligaformate weiter lesbar.

P2 – taktische X01-Bots erst danach und ausschließlich in eigenem versioniertem Regelsatz. Alte X01-Record-/Saveformate mitsamt RNG exakt reproduzierbar halten. Neue und alte aktive Spiele parallel unterstützen, Bot-Stufen separat kalibrieren (zwei Seeds je 1000 Legs je Stufe), vollständige Ergebnisse als CSV. Keine stillen migrationsbedingten Bot-Neuwürfe.

Lieferung: Engine-Änderungen, automatisierte Tests, Changelog, Audit, API, Migrations-/Integrationsanleitung, Simulation und offene Punkte als ZIP. Nur tatsächlich ausgeführte Tests als grün melden.

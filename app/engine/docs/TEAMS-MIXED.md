# Gemischte Teams (AP 03)

Teams bestehen aus 1 bis 4 Mitgliedern. Ein Mitglied ist Mensch (Textname) oder Computer (Objekt `{ name, bot: 1–10, type: Persönlichkeit, form: 0,8–1,2 }`).

## Entscheidungen
| Nr. | Entscheidung |
|---|---|
| T1 | Ein Team ist entweder Computerteam (`team.bot`, altes Verhalten) oder gemischt (Mitgliederobjekte); beides zugleich wird abgelehnt. |
| T2 | Rotation: Aufnahme k gehört Mitglied `k mod n`, wie bisher. Die Zuordnung wird aus dem Protokoll abgeleitet, kein zusätzlicher Zustand. |
| T3 | Gemischte Teams laufen mit Bot-Version 3. Version 1 und 2 bleiben für Computerteams. |
| T4 | Der Akteur einer Computer-Aufnahme ist das Mitglied laut Rotation. Stand und Restpunkte kommen vom Team. |
| T5 | Die Form eines Computer-Mitglieds wird beim Anlegen deterministisch aus dem Seed bestimmt und im Speicherstand gespeichert. Beim Import ist sie Pflicht. |
| T6 | Import: Jeder Computerwurf wird mit dem Akteur der Rotation neu berechnet und verglichen. Menschliche Würfe dürfen keinen Zufallszustand tragen. |
| T7 | Statistik je Mitglied: Aufnahmen, Darts, Punkte, Average, zusätzlich Stufe und Persönlichkeit. |

## Umgesetzt und getestet
`tests/ap03-teams-gemischt.test.js`: 14 Tests. 2v2, 3v3 und 4v4 mit Mensch und Computer bis zum Ende; Rotation; Export/Import deterministisch; Manipulation von Treffer, Stufe, Persönlichkeit, Form und menschlichem Zufallszustand abgelehnt; Undo einer Computer-Aufnahme; Menschen und Computer werfen nicht im falschen Zug; ungültige Konfigurationen; Leg-Grenze; altes Format bleibt gültig.

## Offen
- Keine Teamstatistik über mehrere Matches (nur je Match).
- Keine Teamturnier-Logik (AP 05).
- Ausbullen und Anwurfregeln sind unverändert vom Standard-X01 übernommen und nicht gesondert für Teams geprüft.
- Ein Spiel mit Computer-Mitgliedern dauert je Aufnahme etwas länger, es gibt keine Messung dazu (AP 11).

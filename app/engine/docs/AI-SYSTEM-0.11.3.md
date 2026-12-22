# Computer-Persönlichkeiten: Zuordnung zur Spezifikation (AP 02 PRO)

Die Engine kennt zehn Persönlichkeiten (Version 3). Die Spezifikation nennt acht Typen. Die Zuordnung ist eine Entscheidung, keine exakte Entsprechung.

| Spezifikation | Engine-ID | Begründung |
|---|---|---|
| Ausgewogener Spieler | balanced | direkt |
| Aggressiver Scorer | scorer | direkt |
| Checkout-Spezialist | finisher | Bevorzugt Checkout-Felder, höherer Checkout-Faktor |
| Doppel-Spezialist | doubles | direkt |
| Konstanter Spieler | consistent | geringe Streuung |
| Risikospieler | fast | Aggression 0,8, Sicherheit 0,2. Annäherung, keine eigene Persönlichkeit. |
| Taktischer Spieler | tactician | direkt |
| Unkonstanter Spieler | streaky | Tagesform-Schwankung |

Zusätzlich in der Engine: `safe` (Sicherheitsorientierter Spieler) und `pressure` (unter Druck). Sie sind nicht in der Spezifikation genannt.

## Eigenschaften gemäß Spezifikation
- Zehn Stufen: umgesetzt. Für balanced liegen 9 bzw. 10 von 10 Stufen im Zielband (je Seed, siehe SIMULATION-0.11.2). Keine Kalibrierung gegen echte Spieler.
- Trefferwahrscheinlichkeiten je Feldart und Persönlichkeit: umgesetzt.
- Bevorzugte Doppelfelder: umgesetzt (`prefer`).
- Schwankungen der Tagesform und innerhalb eines Matches: umgesetzt (Form, Druck).
- Anpassung an gegnerische Restpunkte: umgesetzt (`opponentRemaining`, Druck bei ≤ 170).
- Unterschiedliche Wurfgeschwindigkeiten: umgesetzt (`delay`), nur als Modellwert, nicht als Zeitausgabe gemessen.
- Entscheidungslegs (Spezifikation: unterschiedliches Verhalten): **nicht umgesetzt**.
- Realistische Fehlentscheidungen abhängig von Spielstärke: nur über die Stufenkurve, keine gesonderte Fehlentscheidungslogik.

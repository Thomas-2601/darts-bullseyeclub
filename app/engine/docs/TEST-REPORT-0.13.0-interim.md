# Testbericht 0.13.0-interim (tatsächlich ausgeführt)

Node: v22.23.5. Bestätigt durch frisches Entpacken von Darts_Engine_0.13.0-interim_Uebergabe.zip (beide Suiten, Exit-Code 0). Befehl: `npm test` (Engine) bzw. `node --test engine/tests/*.test.js modules/tests/*.test.mjs tests/*.test.mjs` (App-Kopie).

| Lauf | Ergebnis |
|---|---|
| Engine 0.13.0-interim allein, frisch entpackt | 510/510 |
| RC5 unverändert (Basis) | 934/934 |
| RC5 mit neuem engine/-Ordner | 1087/1087 |

Laufzeiten: Engine-Suite rund 60–90 s. Checkout-Vollständigkeitstest (Enumerator über 62³ Folgen, drei Regeln) rund 30–60 s.
Die Setup-Suche für Reste 181–350 braucht beim ersten Aufruf rund 22 s für 170 Reste (ca. 130 ms je Aufruf); danach wird gecacht (unter 1 ms).

Neue Testdateien: tests/checkout-pro.test.js, tests/checkout-pro-vollstaendig.test.js, tests/ap02-liga.test.js, tests/ap03-strength-continuous.test.js, tests/strength-zufall-validierung.test.js, tests/ap05-regression-0.12.test.js.

Nicht ausgeführt: Simulationen (501, 301/701/901, Duelle, Team-Simulation), Browser- und Hardwaretests, Autodarts-Vertragstests.

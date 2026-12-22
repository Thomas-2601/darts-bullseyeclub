# Audit 0.18.0 (Zwischenstand)

## Gefunden und offen
1. **Hoch – Sicherung/Import:** `web/verified-backup.mjs` führt Doppel-K.o. und Matches beim Zusammenführen, nicht aber `swissTournaments`. Ein Import eines Backups mit Schweizer Turnieren übernimmt diese nicht. Bis zur Behebung keine Import-Empfehlung für diese Daten.
2. **Mittel – Doppelklick-Schutz:** Greift nur bei echten Klicks (`isTrusted`) und blockiert identische Wurfaktion innerhalb von 350 ms. Zwei gleiche Darts in dieser Zeit von Hand werden deshalb verschluckt. Abwägung dokumentiert, kein Test mit echter Hardware.
3. **Mittel – Doppelte Checkout-Engines:** `checkout-pro.js` und die taktische Engine (`tactical-checkout.mjs`) bestehen parallel. Die Ansicht bündelt beide; eine Zusammenführung ist offen.
4. **Niedrig – Live-Scorer:** Kein Browser-Test. Layout auf iPhone und Desktop nicht geprüft.
5. **Niedrig – Bogey:** Die Bogey-Erklärung gilt nur für Double-Out mit 3 Darts.

## Geprüft ohne Befund
- Konfliktdialog: Fortsetzen, Speichern, Verwerfen, Abbrechen, vollständiger Speicher, veralteter Stand (`tests/active-conflict.test.mjs`).
- Host-Gate Stärke v3: nur kalibriertes 501-Sparring, Stil Pflicht, Ablehnung unbekannter Versionen.
- Keine Trefferwahrscheinlichkeiten in den neuen Anzeigen.

# Testbericht 0.14.0-interim

Node: v22.23.5. Alle Läufe gemessen am 21.12.2026.

| Prüfung | Ergebnis |
|---|---|
| Engine-Suite `node --test tests/*.test.js` (eng014) | 542 bestanden, 0 Fehler, 0 Skip, 0 Todo |
| RC11-Kandidat, Gesamtsuite `engine/tests + modules/tests + tests` (nach Entfernen der fehlerhaft benannten Duplikatdatei, 5 Tests) | 1189 bestanden, 0 Fehler |
| Neue Tests 0.14 | ap01-014-stream (10), ap02-014-kalibrierung (4), ap03-014-checkout-fixtures (3), geändert: ap01-st01-integration (eine Zusicherung: Version 2 ist jetzt gültig, Version 3 wird abgelehnt) |
| Golden-Hashes v1/v2/v3 | in der Suite enthalten, bestanden |
| Simulation Validierung (Seeds 201/202, 2000 Legs je Ziel) | 74 Zeilen, Abbrüche 0 |
| Simulation Duelle Validierung | 4 Modi × 3 Abstände × 17 Basen (301 nur 7 Basen), Abbrüche 0 |
| Kalibrierung (Seeds 101/102, 1000 Legs je Auswertung) | 4 Modi × 19 Ziele, 2 nicht erreichbar (301: 105, 110) |

Hinweis: Die Testzahl im Auftrag (1171 bzw. 986 aus einem Screenshot) ist nicht reproduzierbar. Maßgeblich sind die oben gemessenen Zahlen.

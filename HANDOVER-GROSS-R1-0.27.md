# Große Übergabe – Darts Tracker PRO Release 1.0 (Interim 0.27.0, NICHT freigegeben)

Stand: 21.12.2026. Basis: R8-Windows-Testpaket (ChatGPT, 889 Dateien, Prüfsummen geprüft) mit Claude-Overlay 0.25.0 → 0.26.0 → 0.27.0.

## 1. Freigabestatus
- **Nicht freigegeben.** Die Software-Gates sind nicht erfüllt: mehrere P0-/P1-Arbeitspakete offen, keine Browser-, Geräte- oder Windows-/iPhone-Tests.
- Keine Veröffentlichung. Kein Internet-Hosting. Keine Native-App.

## 2. Tests (tatsächlich ausgeführt in dieser Umgebung)
Umgebung: Linux, Node 22.23.5 (Auftrag nennt 24.24.0 – Abweichung dokumentiert).
| Suite | Befehl | Ergebnis |
|---|---|---|
| App | `npm run test:app` | 1382 / 1382 bestanden |
| Kamera | `npm run test:camera` | 195 / 195 bestanden |
| Wurzel | `npm test` | 11 / 11 bestanden |
Gesamt: 1588 Tests, alle bestanden. Die Zahlen beziehen sich auf die R8-Basis plus Claude-Overlay.

## 3. Änderungen seit R8 (Claude-Overlay)
- **UI-Politur (0.27.1):** `web/style.css` (gemeinsame Datei): Rückmeldung beim Drücken, sichtbarer Fokus, ruhigere Übergänge, Abschaltung bei reduzierter Bewegung, einheitliche Seitenleiste, Abstand Kleintext/Knopf, dunkle Textfelder. Keine Funktionsänderung.
- **Prüfung im echten Browser (headless Chrome):** 22 von 23 Navigationsseiten ohne Seitenfehler; „Mehr“ nur auf dem Handy sichtbar, dort nicht geprüft.
- **BullseyeClub (0.27.1):** Name in Seitenleiste, Tab-Titel, Hilfe, Manifest, Handbuch und README geändert; neues Logo und Favicon. Version bleibt „1.0.0-rc.14“. Interne Kennungen (Speicherschlüssel `darts-tracker…`, Paketname) bleiben unverändert, damit bestehende Daten erhalten bleiben.
- **Farbthemen:** Clubhouse Grün (Standard), Pub Rot, Navy Blau, Holz & Gold, Clean Hell. Auswahl unter Einstellungen > Darstellung, gespeichert im Browser (`bullseyeclub.palette`). Alle Oberflächenfarben kommen aus Themenvariablen; feste Farben stehen nur in den Themendefinitionen. Kontrast für Text, Knopftext und Gedämpft-Text mindestens 4,5:1 (Clean Hell: Gedämpft-Text dunkler gesetzt). Der separate Hell-Umschalter ist entfernt; die Auswahl zeigt jedes Thema mit Vorschau. Eine alte Einstellung „helles Design“ wird als Clean Hell übernommen.
- **Halten zum Verwerfen (0.27.1):** „Verwerfen (halten)“ verwirft eine laufende Einheit erst nach 900 ms Halten, ohne Rückfrage. Kurzer Klick und Tastatur fragen weiter nach (Test `p20-027-halten`).
- **Noch offen aus der Bildidee-Liste:** magnetischer Knopf, gleitende Reiter-Markierung, Skeleton-Ladeanzeige, Knopf zu Fortschritt, herkunftsabhängiges Menü, aufklappende Suche, neigende Karten, flüssiges Herz.
- **AP05 (0.27.1):** Gegencheck aller Trainingsmodi auf Engine-Ebene, Test `tests/p19-027-trainingsmodi.test.mjs` (2). Keine Produktänderung.
- **AP04 (0.27.1):** Gruppenturnier-Oberfläche in `web/app.mjs` (gemeinsame Datei; Abschnitt „Gruppenturnier“ vor `cups()`, Aktionen und Formulare). Engine unverändert. Test `tests/p17-027-gruppen-ui.test.mjs` (1). Einfaches K.o.-Turnier (`knockoutCups`, Engine-Typ knockout) mit Oberfläche und Import-Prüfung in `full-backup.mjs`, Test `tests/p18-027-ko-ui.test.mjs` (2).
- **AP03 (0.27.1):** Fehlwurf-Übung. Modul `modules/src/checkout-drill.mjs`, Tests `tests/p15-027-checkout-drill.test.mjs` (6), Akademie-Karte in `web/app.mjs` (gemeinsame Datei, Änderung klein: Import, Karte, Aktion, Formular), Test `tests/p16-027-fehlwurf-ui.test.mjs` (1).
- **AP01 (0.27.x):** Karrierenligen werden beim Import aus ihren Saison-Parametern neu ausgelost und der Spielplan verglichen (`sameSchedule`, zusätzliche App-Felder wie `plannedStartDay` bleiben erlaubt). Pokale werden über ihre Saison neu ausgelost und Runde für Runde über `CM.commitFixtureResult` nachgespielt; ohne Saison abgelehnt. Vorhandene IDs mit abweichendem Stand melden weiterhin „ID-Konflikt“. Tests: `tests/p13-027-spielplan.test.mjs` (7).
- **AP01 (0.27.1, Fortsetzung):** Voller Speicher (`QuotaExceededError`) wird mit Hinweis abgelehnt, der alte Stand bleibt erhalten. Neustart liest den Stand zurück. Unbekannte Speicherversion wird nicht überschrieben. Saison-Missionen brauchen eine vorhandene Liga-Saison. Tests: `tests/p14-027-speicher.test.mjs` (5). Zwei ältere Missions-Tests (`p8-024`) nutzen jetzt eine echte Saison; Erwartungen unverändert, nur die ID-Regex kürzer.
- Preset-Test `tests/r4-preset-ui.test.mjs`: erwartetes Ziel von 49,2 auf 48,2 angepasst, weil die Konstanz-Anpassung (−1) im Ziel enthalten ist. Begründung im Testkommentar.
- Eigene Dateien: `web/verified-backup.mjs`, `web/cpu-profile.mjs`, Tests p11-026, p12-026, p8/p10/p5-7 angepasst.

## 3a. Frühere Änderungen seit R5 (Übersicht)
- **0.25.0:** Profil-ID-Kollision, Freunde ohne Namen, Schema für Freunde/Programme/Missionen; Teamspiele, Modus-Partien, Ligen und Gruppenturniere im Teilimport mit Engine-Prüfung; Ziel-Glättung je Partie.
- **R7-Patch (ChatGPT):** Profilregister und doppelte Schlüssel, Rohdatenexport bei kaputter Registrierung, Vollbackup-Prüfung.
- **0.26.0:** Trainingsprogramme mit echtem Schema, jede Verknüpfung über `linkProgramTraining` neu geprüft, verwaiste/fremde Verknüpfungen abgelehnt.
- **0.27.0:** Defensive Anpassung des CPU-Ziels um Form und Konstanz (−2 bis +1 Punkte, nur mit ausreichender Stichprobe, mit Begründung). Datei `web/cpu-profile.mjs`, Tests `tests/p12-026-form-konstanz.test.mjs` (6).

## 4. Arbeitspakete – Status
| AP | Status | Was fehlt |
|---|---|---|
| AP01 Datenintegrität | teilweise | Neu: doppelte Kennungen in Matches, Wettbewerben, Trainingssitzungen und Akademie-Antworten werden beim Start gemeldet (Warnung, schließbar, Daten unverändert; Test `p22-027-doppelte-ids`). Offen: Profil-Doppelte blockieren den Start bereits (bestehendes Verhalten, Originaldaten bleiben); kein Migrationspfad |
| AP02 CPU-Gegner | überwiegend | Neu-Simulationen mit Seeds und 1000 Legs je Kombination nicht ausgeführt; Form/Konstanz nur heuristisch, nicht kalibriert |
| AP03 Checkout-Akademie | teilweise | Vorhanden: Lektionen, Quiz, Wiederholung, Lernfortschritt, Checkout-Prüfung (10 Fragen). Neu (0.27.1): Fehlwurf-Übung auf Basis der Engine (`missAlternatives`), Modul `modules/src/checkout-drill.mjs` (7 Tests), Karte auf der Akademie-Seite (Test `p16-027`). Fehlwurf-Ergebnisse werden in `drillResultsV1` gespeichert (in der Datensicherung erhalten, beim Import geprüft). Offen: Prüfung mit Engine-Restwegen; Fehlwurf-Ergebnisse noch nicht im Lernfortschritt-Bericht |
| AP04 Wettbewerbe | erledigt (Umfang 0.27.1) | Eigenständige Liga mit Spielplan, Ergebnis-Eintrag, Tabelle und Sperre gegen doppelte Paarungen (`p26-027-liga`, 3). Teamliga: Teams mit 1 bis 4 Spielern in der Oberfläche (`p28-027-referenz-teams`). |
| AP05 Trainingscenter | teilweise | Alle 35 Übungen haben eine Startkachel (`p23-027`). Neu: Offener Plan-Schritt wird beim Start der Übung angeboten und verknüpft (`p24-027`, 1). Offen: automatische Zuordnung ohne Klick |
| AP06 Karriere/Leistung | teilweise (Abweichungsbericht im Export) | Zeitfenster und Vorperiode getestet (`mega-analysis`). Neu: Vergleich mit den 90 Tagen davor, feste Regeln: 3-Dart-Average ±3, First 9 ±3, Checkout-Quote ±5 Punkte, mindestens 30 Darts je Zeitraum, sonst „zu wenig Daten“ (`p28-027`). Der Abweichungsbericht ist im Berichts-Export enthalten (Test `p28-027`, letzter Eintrag). Offen: echte Datenprüfung der Schwellen |
| AP07 Stabilität/Bedienung | teilweise | Im echten Browser: 22 Seiten ohne Fehler; Handy-Breite 390 px: keine Seite mit waagerechtem Überlauf. Zweiter Tab: Änderung wird gemeldet, Überschreiben verhindert (`p25-027`). Offen: Gerätetests auf echten Geräten |
| AP08 Release-Gate | Interim | Testmatrix, Browser- und Gerätetests fehlen |

## 5. Bekannte Einschränkungen
- Kein Browser- und kein Gerätetest. Keine echte Hardware, kein Windows, kein iPhone.
- Form- und Konstanzanpassung ist heuristisch und nicht durch Simulation kalibriert.
- Gruppenergebnisse sind manuell eingetragene Legs ohne Spielprotokoll.
- Trainingsprogramm-Verknüpfungen werden nur für Trainings des eigenen Profils verifiziert.

## 6. Wiederaufnahme (Reihenfolge)
1. Arbeitsbasis: das Gesamtpaket Release_1.0_0.27 (oder 0.26 Gesamtpaket + Delta 0.27).
2. Tests: `npm run test:app`, `npm run test:camera`, `npm test`.
3. AP01 abschließen: Pokale und Ligen-Spielplan mit Engine rekonstruieren; Vollbackup vor Migration; Speicher-voll und Neustart testen.
4. AP02: Simulation mit unabhängigen Seeds (≥1000 Legs je Kombination), Konfidenzintervalle, dann Kalibrierung der Form-Gewichte oder ihre Streichung.
5. AP03 bis AP07 in dieser Reihenfolge; AP08 erst danach.
6. Vor jedem Abschluss geschützte Dateien gegen R4-SHA256.json und den R7-Stand prüfen.

## 7. Geschützte Bereiche
Keine Änderung an camera/, tools/ (Wurzel), START-*.bat, TRANSFER-*.bat, app/web/live-camera.mjs, camera-view.mjs, local-camera-client.mjs, app/tools/serve.mjs. Das Manifest weist `protectedTouched: []` aus. R8 selbst ist unverändert in den geschützten Bereichen.

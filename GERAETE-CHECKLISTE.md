# Geräte-Checkliste BullseyeClub 0.27.1

Ziel: morgen alles prüfen, was ich nicht selbst prüfen kann. Danach entscheiden wir über eine Version 1.0.
Jeder Punkt hat ein Ergebnis: OK oder Fehler (mit Beschreibung). Bezeichnungen in Anführungszeichen stehen so in der App.

## A. Vorbereitung (5 Minuten)
- [ ] Paket entpacken, nicht in einen Ordner mit Leerzeichen am Desktop-Rand (z. B. `C:\Darts\BullseyeClub`).
- [ ] Node.js 20 oder neuer installiert (`node -v` im Terminal).
- [ ] Im Paketordner ausführen: `npm run test:geraet`
      Das prüft automatisch: Prüfsummen aller 917 Dateien, alle Testsuiten, Name, Icons, Farben.
      Ergebnis steht in `geraete-bericht.txt`. Bei „Ergebnis: Vorprüfung bestanden“ weiter mit B.
- [ ] Bei „FEHLER“: `geraete-bericht.txt` schicken und nicht weitermachen.

## B. Automatisch geprüft (nur Kontrolle, Zahlen aus dem Bericht)
- [ ] `npm run test:app`: 1396 bestanden, 0 fehlgeschlagen
- [ ] `npm run test:camera`: 195 bestanden, 0 fehlgeschlagen
- [ ] `npm test`: 11 bestanden, 0 fehlgeschlagen

## C. Windows-Start und Kamera (echte Hardware, nur von Hand prüfbar)
Die Kameradateien gehören zu ChatGPT und bleiben unverändert. Hier wird nur das Verhalten beobachtet.
Die Live-Kamera arbeitet nur im freien X01-Einzelspiel (nicht im Aufnahme-Modus, nicht bei Turnier- oder Sparringsspielen).
- [ ] `START-WINDOWS-TEST.bat` starten. Der Browser öffnet die App. Seitenleiste zeigt „BullseyeClub“.
- [ ] Seite „Kamera-Verbindung“ öffnen (Gruppe „Kamera & Hilfe“). Status je Kamera notieren, alle drei sichtbar?
- [ ] Seite „Trefferbild“ öffnen: Das Board wird gezeigt, Treffer erscheinen darauf.
- [ ] Neues Spiel „Spielen“ → X01 501, ein Spieler, Einzel-Eingabe (nicht Aufnahme) starten.
- [ ] **Triple-20-Test:** Stecke einen Dart in das Triple 20. Die App zeigt den erkannten Treffer und fragt nach Bestätigung.
      - Notieren: welches Feld die App erkannt hat, ob sie den Dart nach Bestätigung einträgt, Uhrzeit.
      - Bestätigen erst, wenn das Feld stimmt. Falsch erkannt: nicht bestätigen, sondern notieren.
- [ ] Wiederhole mit **Single 20**, **Double 20**, **Bull** und **Miss** (Dart außerhalb des Boards).
- [ ] Ausfall-Test: Kamera vom Strom nehmen oder Verbindung trennen. Erwartet: Hinweis „Kamera nicht erreichbar.“, kein Absturz, Spiel läuft manuell weiter.
- [ ] Datensicherung: „Einstellungen“ → Bereich Datensicherung → „JSON sichern“. Datei speichern und mir für den Test schicken, wenn du sie teilen willst.

## D. Spiele und Funktionen (Windows-Browser)
- [ ] X01 501 gegen den Computergegner bis zum Ende. Checkout-Vorschläge stimmen.
- [ ] Training: eine Übung aus „Weitere Übungen“ starten und beenden.
- [ ] Trainingsplan: Plan anlegen, eine offene Übung starten. Hinweis „Als Plan-Schritt starten“ prüfen.
- [ ] Turniere: Liga mit 3 Spielern anlegen, 3 Ergebnisse eintragen, Tabelle prüfen.
- [ ] Teamliga: zwei Teams mit je zwei Spielern anlegen (Zeile „Name: Spieler1, Spieler2“).
- [ ] Akademie: „Fehlwurf-Übung“ einmal richtig, einmal falsch beantworten.
- [ ] Verwerfen: laufende Einheit mit dem Knopf „Verwerfen (halten)“ halten, bis der Balken voll ist. Kurzer Klick muss nachfragen.
- [ ] Farbthema: alle fünf Themen durchklicken (Clubhouse Grün, Pub Rot, Navy Blau, Holz & Gold, Clean Hell). Text muss lesbar sein.
- [ ] Zweiter Tab: Seite in zwei Tabs öffnen, im ersten Tab etwas ändern und speichern. Im zweiten Tab erscheint „Daten wurden in einem anderen Tab geändert. Bitte neu laden.“ Nichts darf überschrieben werden.

## E. iPhone (Safari)
- [ ] Adresse des Rechners im Heimnetz öffnen. Die Adresse steht im Startfenster von `START-WINDOWS-TEST.bat`; wird keine angezeigt, melden.
- [ ] Handy-Ansicht: kein waagerechtes Scrollen, Navigation erreichbar.
- [ ] Zum Home-Bildschirm hinzufügen: Symbol „BullseyeClub“ erscheint.
- [ ] Eine X01-Partie spielen, App in den Hintergrund legen, zurückholen: Partie ist noch da.
- [ ] Farbthema wechseln und zurück.

## F. Melden
1. `geraete-bericht.txt`
2. Für jeden Fehler: Abschnitt und Punkt, was du gemacht hast, was passiert ist, Uhrzeit
3. Camera-Ergebnisse je Wurf: Triple 20, Single 20, Double 20, Bull, Miss (erkanntes Feld, bestätigt ja/nein)
4. Screenshots der Fehler, falls vorhanden

Aus deinen Meldungen entscheiden wir dann: Release-Kandidat, weitere Korrekturen oder offene Punkte.

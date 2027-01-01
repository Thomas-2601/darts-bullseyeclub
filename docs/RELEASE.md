# Neue Version veröffentlichen

Du brauchst zwei Schritte: vorbereiten und freigeben. Sag Claude „Bereite eine neue Version vor“ oder starte die Befehle selbst im Projektordner.

| Zweck | Befehl |
|---|---|
| Alles vorbereiten, nichts veröffentlichen | `npm run release` |
| Dasselbe mit fester Nummer | `npm run release -- 2.0.1` |
| Testversion zum Doppelklicken anlegen oder erneuern | `npm run release:testversion` |
| Was käme in die nächste Version? | `npm run release:status` |
| Nach dem Lesen der Vorschau veröffentlichen | `npm run release:freigeben -- <Freigabecode>` |
| Alles gefahrlos durchspielen, mit simuliertem Release und Update | `npm run release:probe` |
| Alte Installer und Testreste löschen (läuft nach jeder Veröffentlichung von selbst) | `npm run release:aufraeumen` |
| Vorbereitung wegwerfen | `npm run release:verwerfen -- 2.0.1` |

## Was die Vorbereitung macht

1. Sie prüft, ob alles eingecheckt ist und kein Stand von GitHub fehlt.
2. Sie bestimmt Nummer und Notizen und trägt sie überall ein.
3. Sie nimmt die Handbuchbilder neu auf. Ersetzt wird ein Bild nur, wenn es sich sichtbar geändert hat.
4. Sie lässt alle Testgruppen laufen und baut gleichzeitig Installer, Web-App und Handbuchdatei.
5. Sie packt den fertigen Installer aus, vergleicht jede Datei mit dem Quellstand, startet das Programm daraus und öffnet jede Seite.
6. Sie schreibt die Vorschau mit Notizen, Dateien, Testzahlen, Bildern vorher und nachher und dem Freigabecode.

Alles entsteht in `release/<Version>/` in einem eigenen Arbeitsbaum. Dein Projektordner und GitHub ändern sich nicht. Nach einem Abbruch setzt derselbe Befehl fort, `-- --neu` beginnt von vorn.

## Notizen und Versionsnummer

Grundlage ist der oberste Abschnitt in `CHANGELOG.md`:

```
# Unveröffentlicht
- Neue Karte auf der Startseite zeigt die letzte Einheit.
- Fehler beim Speichern behoben.
```

- Steht dort eine Nummer wie `# 2.1 – in Entwicklung`, gilt sie. Sonst: Beginnt ein Punkt mit „Neu“, steigt die mittlere Zahl, andernfalls die letzte.
- Ein Commit kann mit einer Zeile `Notiz: …` einen Punkt liefern. `Notiz: keine` nimmt ihn heraus.
- Fehlt der Abschnitt, werden Commit-Titel vorgeschlagen und in der Vorschau als solche gekennzeichnet.
- Programmänderungen ohne Notiz meldet die Vorschau.

## Freigabe und Schutz

- Der Freigabecode gilt nur für genau die geprüften Dateien, Notizen und den geprüften Stand. Jede Änderung danach macht ihn ungültig.
- `tools/release/sperren.json` hält Bedingungen fest, die nur ein Mensch erfüllen kann. Offene Sperren verhindern die Veröffentlichung. Erledigt: bei `erledigt` Datum und Nachweis eintragen, zum Beispiel `"05.01.2027, 120 Würfe, siehe V2-ABNAHME.md"`.
- Reihenfolge bei der Freigabe: unsichtbarer Entwurf, Prüfsummen vergleichen, Stand nach `main`, Tests auf GitHub abwarten, sichtbar schalten, Tag und Download nachprüfen. Bis „sichtbar schalten“ bietet keine App das Update an. Die Web-App auf GitHub Pages aktualisiert sich schon mit `main`, sobald dort die Tests bestanden sind.
- Bricht etwas ab, setzt derselbe Befehl fort. Es entsteht kein doppeltes Release.
- Signaturschlüssel und Passwort bleiben in `.bullseyeclub-signing` im Benutzerordner. Das Bauprotokoll wird auf das Passwort durchsucht.

**Fehlerhafte Version schon draußen?** Am einfachsten den Fehler beheben und eine neue Version freigeben. Damit sie bis dahin niemand mehr angeboten bekommt: auf GitHub die vorige Version bearbeiten und „Set as the latest release“ wählen. Wer schon aktualisiert hat, bleibt auf der neuen Version, bis die nächste erscheint.

## Testversion

`npm run release:testversion` bereitet vor (Fertiges wird übernommen), packt genau diesen Installer aus und legt den Ordner `BullseyeClub Testversion` neben den Projektordner. Ein anderer Ort geht mit `-- "D:\Ziel\BullseyeClub Testversion"`. Gestartet wird sie per Doppelklick auf `BullseyeClub Testversion.exe`, ohne Installation.

- Eigene Testdaten im Unterordner `Testdaten`, eigene Ports, keine Updates, Kennzeichnung in Titel und Kopfzeile.
- Beim Erneuern bleiben die Testdaten erhalten. Ein Ordner mit anderem Inhalt wird nie ersetzt.
- Vor dem Ablegen startet das Werkzeug sie einmal unsichtbar, öffnet jede Seite und prüft die Trennung.

## Probelauf

`npm run release:probe` spielt alles in `release/probe` durch: Kopie des Projekts, Vorbereitung, Veröffentlichung in ein nachgebautes GitHub, dann ein echtes Update. Dafür wird die letzte veröffentlichte Version als „BullseyeClub Probe“ installiert, mit eigener Kennung, eigenem Datenordner und eigenen Ports, ohne sichtbares Fenster. Sie findet das Update, lädt es, prüft die Signatur, installiert still und startet neu. Danach werden die Daten verglichen. Dann kommt der Rückweg: die alte Version darüber, Bestand öffnen und eine Vollsicherung einlesen (beim Wechsel von 1.18 den „Stand vor Version 2.0“). Zum Schluss wird die Probefassung entfernt.

**Grenzen des Probelaufs**
- Das echte GitHub ist nicht beteiligt. Rechte, Netzausfälle und Laufzeiten dort zeigt erst das erste echte Release.
- Die Probe installiert ohne Administratorrechte nur für dein Benutzerkonto. Liegt die echte App in „Programme“, fragt Windows beim Update nach Erlaubnis. Das kommt im Probelauf nicht vor.
- Android ist nicht enthalten. Die APK baut wie bisher GitHub nach dem Tag.

## Aufbau

| Datei in `tools/release/` | Aufgabe |
|---|---|
| `release.mjs` | Befehle |
| `lib/vorbereiten.mjs`, `lib/veroeffentlichen.mjs` | die beiden Abläufe |
| `lib/notizen.mjs`, `lib/handbuch.mjs`, `lib/pruefen.mjs`, `lib/bauen.mjs`, `lib/vorschau.mjs` | einzelne Bausteine |
| `lib/probefassung.mjs`, `desktop/src/probe.mjs` | abgeschotteter Programmstart |
| `lib/testfassung.mjs`, `desktop/src/testversion.mjs` | Testversion zum Doppelklicken |
| `bilder.mjs`, `szenen.mjs` | Handbuchbilder mit festen Beispieldaten |
| `pruefstand.json` | Mindestzahl der Tests je Gruppe. Weniger Tests als beim letzten Release sind ein Fehler |
| `sperren.json` | offene Bedingungen |
| `probe/` | nachgebautes GitHub und Probelauf |

Neues Handbuchbild: Szene in `szenen.mjs` ergänzen und in `app/web/handbuch-inhalt.mjs` als `img` eintragen. Der Abschnitt „Alle Seiten auf einen Blick“ entsteht aus dem Menü.

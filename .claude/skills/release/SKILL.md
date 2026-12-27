---
name: release
description: Neue BullseyeClub-Version vorbereiten, Vorschau zeigen und nach ausdrücklicher Freigabe veröffentlichen. Benutzen, wenn Thomas eine neue Version, ein Release, ein Update oder eine Veröffentlichung möchte.
---

# BullseyeClub-Release

Anleitung und Grenzen: `docs/RELEASE.md`. Alle Befehle im Projektordner.

1. `git status` ansehen. Eigene fertige Arbeit einchecken, fremde Änderungen nie einfach mitnehmen, sondern nachfragen.
2. `npm run release:status`. Lies die Notizen wie ein Spieler. Fehlt etwas oder klingt es technisch, verbessere den offenen Abschnitt oben in `CHANGELOG.md` und checke ihn ein.
3. `npm run release` im Hintergrund starten, Dauer rund zwei Minuten. Bei einem Fehler die Ursache beheben, nie Tests oder Prüfungen lockern. Derselbe Befehl setzt fort.
4. Vorschau `release/<Version>/vorschau.html` an Thomas geben. Dazu kurz: Notizen, Testzahlen, geänderte Bilder, Hinweise, offene Sperren.
5. Auf die ausdrückliche Freigabe von Thomas im Chat für genau diese Version warten. Vorbereiten ist keine Freigabe. Eine Sperre in `tools/release/sperren.json` trägst du nur als erledigt ein, wenn Thomas den Nachweis nennt.
6. `npm run release:freigeben -- <Code>`. Danach Adresse, Version und Hinweise melden. Bei Abbruch denselben Befehl wiederholen, nichts von Hand auf GitHub nachbauen.

Möchte Thomas nur testen: `npm run release:testversion`. Das veröffentlicht nichts und lässt seine Testdaten stehen. Vorher muss die Testversion geschlossen sein, schließen darf nur Thomas.

Nach Änderungen an den Release-Werkzeugen, am Installer oder am Update-Weg zuerst `npm run release:probe`.

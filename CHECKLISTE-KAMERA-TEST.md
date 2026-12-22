# Checkliste: erster Test mit echten Kameras und Autodarts (23.12.2026)

Ziel: herausfinden, ob Würfe und Positionen richtig ankommen. Dauer etwa 30 Minuten. Notiere unterwegs, was nicht passt.

## Vorbereitung
1. BullseyeClub auf die neueste Version bringen (Hinweis oben in der App, „Jetzt aktualisieren“).
2. Unter Einstellungen → „Jetzt sichern“ eine Sicherung anlegen.
3. Autodarts Desktop starten, Kameras anschließen und kalibrieren, bis Autodarts selbst Darts erkennt.

> Einfacher geht es in der App selbst: Einstellungen → Autodarts-Diagnose → **Kameratest öffnen**. Dort kannst du die Schritte abhaken, die ankommenden Würfe live sehen, jeden mit „stimmt“ oder „falsch“ bewerten und am Ende den **Testbericht** speichern (Datei `bullseyeclub-kameratest.json`). Diese Datei und die Diagnose-Datei an Claude geben.

## 1. Verbindung
- [ ] Menü Werkzeuge → „Autodarts-Verbindung prüfen“: sagt „erreichbar“?
- [ ] Einstellungen → Karte „Autodarts-Diagnose“: „Autodarts erreichbar: ja“?

## 2. Würfe
- [ ] Match starten (zum Beispiel 501, solo). Oben im Spiel sollte „Autodarts · Würfe übernehmen“ erscheinen.
- [ ] 10 Darts werfen, nach jeder Aufnahme entfernen. Stimmt jedes Feld mit dem, was du geworfen hast? (Single/Double/Triple, Bull, Fehlwurf)
- [ ] Ein Dart absichtlich neben das Board: kommt „Fehlwurf“?
- [ ] Zwei Darts im gleichen Feld hintereinander: werden beide gezählt?
- [ ] Falsch erkannter Dart: mit „Würfe korrigieren“ im Spiel ersetzen. Klappt das?

## 3. Positionen (Streuung)
- [ ] Statistik → Streuung: Erscheinen Punkte auf dem Board?
- [ ] 10 Darts auf T20: liegt die Punktwolke bei der 20 oben? (Wenn sie gespiegelt liegt: in den Einstellungen die Höhenachse umkehren.)
- [ ] Ein Dart ins Bull: liegt der Punkt in der Mitte?

## 4. Ausbullen
- [ ] Neues Match mit „Ausbullen“: wird die Entfernung zum Bull automatisch gemessen?

## 5. Diagnose weitergeben (wichtig)
Wirf zum Schluss etwa 15 Darts (verschiedene Felder, ein Fehlwurf). Dann:
1. Einstellungen → Autodarts-Diagnose → **Diagnose speichern**.
2. Die Datei `bullseyeclub-autodarts-diagnose.json` aus dem Download-Ordner an Claude geben.
   Sie enthält nur den Aufbau der Daten und die Wurfwerte, keine Namen, IDs oder Schlüssel.
3. Dazu kurz schreiben, was falsch war (zum Beispiel „T20 kam als S20“).

## Danach, wenn Zeit ist
- [ ] Ansagen einschalten („Ansage“ im Spiel): liest die App Punkte und Rest vor?
- [ ] Windows-Firewall: Wenn beim Aktivieren des Handy-Abgleichs eine Abfrage kommt, „Privates Netzwerk“ zulassen.
- [ ] Handy-App (APK) installieren und mit dem PC abgleichen.

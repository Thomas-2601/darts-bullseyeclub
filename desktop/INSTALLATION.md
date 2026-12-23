# BullseyeClub als Windows-Programm

## Installieren
1. `dist\BullseyeClub-Setup-1.17.13.exe` doppelklicken. Der Assistent fragt den Ordner ab (Standard: im Benutzerprofil, kein Administrator nÃ¶tig) und legt VerknÃ¼pfungen auf Desktop und im StartmenÃ¼ an.
2. â€žBullseyeClubâ€œ starten. Das Programm Ã¶ffnet ein eigenes Fenster, kein Browser nÃ¶tig.
3. Ohne Installation geht auch `dist\win-unpacked\BullseyeClub.exe` (Ordner komplett kopieren).

Windows meldet beim ersten Start evtl. â€žUnbekannter Herausgeberâ€œ (Programm ist nicht signiert): â€žWeitere Informationenâ€œ, dann â€žTrotzdem ausfÃ¼hrenâ€œ.

## Autodarts als Datenquelle
1. Autodarts Desktop starten (Board Manager, Port 3180).
2. In BullseyeClub ein freies X01-Einzelspiel starten, im Spielbildschirm â€žAutodarts einschaltenâ€œ. Jeder Wurf aus Autodarts wird gebucht. Fehler: â€žKorrigierenâ€œ in der App.
3. MenÃ¼ â€žWerkzeuge â†’ Autodarts-Verbindung prÃ¼fenâ€œ zeigt, ob Autodarts erreichbar ist.

## Eigene Kamera
MenÃ¼ â€žWerkzeuge â†’ Eigene Kamera (Kamera-Labor)â€œ. Nicht gleichzeitig mit Autodarts, weil beide die USB-Kameras brauchen.

## Daten
SpielstÃ¤nde liegen im Programm-Profil (MenÃ¼ â€žWerkzeuge â†’ Datenordner Ã¶ffnenâ€œ). Vor Updates in der App einen Export machen. Deinstallation lÃ¶scht die Daten nicht.
Die Ports 8086 und 8091 mÃ¼ssen frei sein (alte Test-Version vorher schlieÃŸen).

## Neu bauen
```
cd desktop
npm install
npm run dist
```


## Signierung (eigenes Zertifikat)
Der Installer wird mit einem selbst erstellten Zertifikat „BullseyeClub“ signiert. Windows kennt dieses Zertifikat nicht, SmartScreen warnt deshalb weiterhin, bis du es auf deinem PC als vertrauenswürdig einträgst (Datei BullseyeClub.cer, einmalig). Für andere PCs braucht es ein gekauftes Zertifikat einer anerkannten Stelle. Der private Schlüssel liegt nur in deinem Benutzerordner (.bullseyeclub-signing) und gehört nie ins Projekt.

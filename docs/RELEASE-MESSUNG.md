# Release vorher und nachher

Gemessen am 27.12.2026 auf Thomas' PC (16 Rechenkerne). „Vorher“ sind die echten Zeitstempel der Releases 1.18.5 bis 1.18.11 vom 26.12.2026.

| | Vorher, von Hand | Nachher |
|---|---|---|
| Einzelne Arbeitsschritte je Release | 6 bis 17, meist 7 oder 8 | 2: vorbereiten, freigeben |
| Von der Versionsnummer bis online | 3:20 bis 10:47 min, Mittelwert 5:36 min (sechs Releases, ohne 1.18.10 mit Wartezeit auf die Freigabe) | Vorbereitung 1:44 min gemessen. Veröffentlichung noch nie echt gelaufen, erwartet 2 bis 3,5 min |
| Vorprüfung wiederholt wegen Prüfsummen oder Changelog | kam vor, bei 1.18.11 lief sie dreimal | entfällt, die Reihenfolge ist fest |
| Handbuchbilder | einzeln mit eigenem Skript, nicht in jedem Release | 11 Bilder in 10 s, in jedem Release |
| Tests der echten Oberfläche | nicht Teil des Releases | 18, in jedem Release |
| Fertiger Installer geprüft | nur Signatur | Signatur, jede Datei, Programmstart, alle Seiten |
| Update von der vorigen Version geprobt | nicht je Release | mit einem Befehl, 3:22 min einschließlich Vorbereitung |
| Sichtbar, bevor die Tests auf GitHub fertig sind | ja | nein |

## Gleicher Umfang, nur Rechenzeit

Einzeln nacheinander: Bilder 10 s, Vorprüfung 54 s, Programmstart 1 s, Oberfläche 29 s, Installer 53 s (Median vom 26.12.), Web-App 4 s, Installerprüfung 8 s. Zusammen rund 2:40 min. Gleichzeitig: 1:44 min, also etwa ein Drittel weniger.

Den Rest bestimmt der Installer. Er braucht neben den Tests 81 bis 83 s, fast alles davon für das Packen. Eine niedrigere Packstufe war im Versuch nicht schneller und machte die Datei größer.

## Einordnung

- Die reine Zeit bis „online“ ist gegenüber den schnellsten Handläufen (3:20 min) **nicht kürzer**. Die Automatik prüft mehr und wartet die Tests auf GitHub ab. Der Gewinn: Niemand muss dabeisitzen, nichts wird vergessen und nichts zweimal gemacht.
- Die erwartete Dauer der Veröffentlichung setzt sich aus alten Messwerten zusammen: Hochladen 24 bis 43 s, Tests auf GitHub 79 bis 142 s.
- Schreiben der Notizen ist auf beiden Seiten nicht enthalten.

## Letzter Probelauf vom 27.12.2026

Commit `fec89ee`, zusammen 3:44 min. Vorbereitung 1:52 min, 1.911 Tests bestanden, 1 übersprungen. Neu dabei ist der Rückweg: 1.18.11 darüber installiert, Bestand geöffnet, „Stand vor Version 2.0“ eingelesen, Daten und 180 Würfe identisch. Installierte App unverändert.

## Erster Probelauf vom 27.12.2026

| Schritt | Dauer |
|---|---|
| Abgeschottete Kopie | 4 s |
| Version 2.0.0 vorbereiten, 1.879 Tests bestanden, 1 übersprungen | 1:45 min |
| Veröffentlichung in ein nachgebautes GitHub, mit falschem Code und absichtlich roten Tests | 6 s |
| Probefassungen von 1.18.11 und 2.0.0 bauen | 39 s |
| Update von 1.18.11 auf 2.0.0 über den Knopf in der App | 44 s |
| Installierte App verglichen, unverändert | 1 s |

Das Update lief mit dem ausgelieferten Update-Code von 1.18.11 und echter Signaturprüfung. 9 Partien, 30 Trainingseinheiten, ein laufendes Spiel und 180 Würfe waren danach unverändert da. Alles Beispieldaten.

Im ersten Probelauf fand die Prüfung das neu gestartete Programm nicht wieder. Ursache war der Prüfanschluss, den der Installer vom alten Programm erbt, nicht die App. Behoben mit einem zweiten Anschluss.

## Abbruch und Fortsetzen, ungeplant erlebt

Beim Vorbereiten des Endstands fiel ein Test der Oberfläche durch, die Vorbereitung brach ab. Der zweite Aufruf übernahm alles bereits Geprüfte und war nach 30 s fertig.

Ursache war der Test: Er zog die simulierten Pfeile für nur 200 ms, unter Last las die Quelle die leere Scheibe dann nicht. Er wartet jetzt auf diese Abfrage. Geprüft wird unverändert, dass alle 60 Würfe ankommen und 95 % davon in unter einer Sekunde angezeigt werden.

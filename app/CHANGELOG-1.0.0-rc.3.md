# RC3 – Kamera-Wurfprofil und Trainingscockpit
Basis RC2; Engine und Replay unverändert.
- Neues Wurfprofil: nur letzte Revision, eigenes Profil, identische Quelle/Board/Kalibrierung/Setup, wählbares Zeitfenster; Doppelzählung und überlappende Sitzungen werden blockiert.
- Zielbezogene Trefferquote, tatsächliche Punkte pro drei Trainingswürfe, Ringfehler, Nachbarsegment im/gegen Uhrzeigersinn, andere Felder, Miss. Ohne bekanntes Ziel keine Trefferquote. Räumliche Abweichung nur bei vollständiger, konsistenter Stichprobe.
- T20/T19/T18-Scoringvergleich mit Mindeststichprobe (60 Würfe je Feld und zwei Sitzungen). Trainingsbeobachtung, kein X01-Average / kein Nachweis einer optimalen Match-Taktik.
- Drei mögliche Trainingsblöcke zu 30 Darts: getrennt Scoring/Doppel, weitere Referenz oder Bull/Single. Ohne Daten explizit Referenztest; keine erfundene Schwäche. Manueller Trainingsstart getrennt von Kamera-Messdaten.
- Sichtbarer lokaler Kamera-Journalstatus: letzte Sequenz, Checkpoints, Korrekturen, Rücknahmen und offene Meldungen; **kein** Live-Verbindungsstatus.
- JSON-Export des Wurfprofils; acht neue Modultests, erweiterter simulierter DOM-Smoke.

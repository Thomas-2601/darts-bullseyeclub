# Diagnose: abgebrochener Persona-Lauf (0.11.0-Interim)
Beobachtung: Die Läufe mit Seed 12345 und 987654 brachen nach „balanced L8“ ab. Protokolle enden um 17:19:16 bzw. 17:19:18. Es gibt keine CSV und keine Endemeldung.
Befund:
- Der Prozess war beendet, ohne Ausnahme im Protokoll. Ein Exit-Code wurde nicht gespeichert. Der Lauf hatte keine Checkpoints, deshalb war jede Kombination nur im Speicher.
- Zum Abbruchzeitpunkt lief die Shell-Sitzung zu Ende; Hintergrundprozesse werden danach beendet. Das ist die wahrscheinlichste Ursache. Die Ursache ist aber nicht belegt, weil kein Exit-Code vorliegt.
- Speicher und Dartlimit: Der Lauf brach nicht an einem Dartlimit ab, sondern an einem Prozessende. Die Abbruchzählung im alten Skript hätte Dartlimits gezählt.
Konsequenz (umgesetzt): tools/simulate-personas-checkpoint.mjs schreibt je Kombination einen atomar angehängten Checkpoint, überspringt abgeschlossene Kombinationen beim Neustart und kennzeichnet unvollständige Kombinationen.
Die Ursache der Beendigung ist damit nicht behoben, nur die Folge (Datenverlust) ist beseitigt.

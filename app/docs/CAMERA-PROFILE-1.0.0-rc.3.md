# Kamera-Wurfprofil – 1.0.0-rc.3
## Nutzung
Trefferbild → Performance Lab → eigene normalisierte Kamera-Sitzung importieren (JSON/CSV oder Windows-Journal). Unter Wurfprofil den ausgewählten Zeitraum nutzen; Auswahl 7/30/90 Tage im darunterliegenden Präzisionsprofil. Wurfprofil bezieht sich auf den Zeitpunkt der ausgewählten Sitzung, nicht die Zukunft. Für ein Vergleichsprofil T20/T19/T18 je zwei echte Trainingssitzungen und mindestens 60 Würfe pro Ziel erfassen. 
Das Feld muss beim Wurf als Ziel deklariert sein. Nicht aus dem Treffer erschließen. Koordinaten optional; Bias wird nur bei vollständiger Geometrie, mindestens 20 Würfen und identischem Zielpunkt ausgewiesen. Messabdeckung bezieht sich auf verwendbare Trefferposition MIT explizitem Zielpunkt.
Punkte je drei Würfe sind keine Match-Average-Metrik. Fehlwürfe bleiben im Nenner. Vergleich von unterschiedlichen Zielfeldern ist deskriptiv; Reihenfolge, Druck und Bedingungen sind nicht kontrolliert.
Empfohlene Blöcke: 30 Darts auf ausgewählte Ziele. Mindestens 30 Versuche in zwei nicht überlappenden Sitzungen für Schwächenempfehlung; innerhalb derselben Feldgruppe Rang nach geglätteter Trefferquote. Bei fehlender Evidenz Referenztest statt Schwächenbehauptung. Die manuell eingegebenen Würfe werden nicht als Kamerakoordinaten gespeichert.
Übersicht des Kamera-Journals: nur letzter importierter Stand, nicht Verbindung zur Kamera. Meldungen nach Checkpoint erscheinen noch nicht im Lab-Profil.

## Schnittstelle
`cameraProfile(history,{reference,asOf,days=30,allowDemo=false})` gibt rows, scoring, scoringComparison, blocks und Qualitätsinformationen zurück. Erlaubt nur 7/30/90 Tage; Auswahl nach source/boardId/calibrationId/equipmentId und playerId; latestLabSessions dedupliziert Revisionen; blockiert überlappende Sitzungen oder doppelte Wurf-IDs. Demo funktioniert nur bei expliziter Freigabe und bleibt ohne Start-/Exportaktionen.
`cameraJournalStatus(journals,playerId)` zeigt nur eigene Nicht-Demo-Journale.

## Einschränkungen
Keine direkte Autodarts-Verbindung, keine Hardware-Trefferdetektion. Kein echtes iPhone, keine reale Hardware getestet. Keine statistische Signifikanz oder Vorhersage des Matches aus zielbezogenem Training. Keine Änderung der Engine oder Datenmigration. Private Website weiterhin RC1 bis zur Release-Abnahme.

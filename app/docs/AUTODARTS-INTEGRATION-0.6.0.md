# Autodarts-Zielarchitektur und aktueller Importvertrag
Stand 20.12.2026. **Noch keine Live-Verbindung zu einem Autodarts-Konto, Board oder Kameras.**
Der Board Manager ist laut Autodarts-Dokumentation im lokalen Netz am Board
erreichbar (Autodarts Desktop, Port 3180). Das ist kein offiziell dokumentierter
Dart-Datenstream. Die konkreten Versionen und verfügbaren Datenfelder auf Thomas'
Rechner müssen geprüft werden. Keine erfundenen API-Endpunkte, kein Token-Scraping,
kein Öffnen des Boards ins Internet.

Quellen:
- https://docs.autodarts.com/getting-started/detection/autodarts-desktop/
- https://dennis-otto.github.io/homedarts-for-autodarts/decisions/0025-no-cloud-link.html
  (Community-Projekt, nicht offizieller API-Vertrag; dort wird der lokale Weg
  empfohlen, nachdem Cloud-Client-ID nicht bereitgestellt wurde).

## Zielbild
Kameras / Autodarts Desktop → autorisierter lokaler, versionsspezifischer Collector →
normalisierte Dart-Events → Darts Tracker (Training, Match oder getrennte Analyse).
Keine Rohbilder oder Konto-Zugangsdaten erforderlich für die hier gezeigte
Auswertung. Collector erst mit realen Daten/Vertrag implementieren. Nutzer
muss Profil und Board explizit verknüpfen. Kein autonomes Auslesen fremder Boards.

## Implementiert
`modules/src/camera-analysis.mjs`: datensparsame, unabhängige Normalisierung,
Idempotenz, Konflikterkennung, Board-/Kalibriergruppen, Ziel-/Trefferquoten,
gemessene Positionen, Abstände und Streuung. Keine DOM- oder Netzwerkabhängigkeit.
`web/camera-view.mjs`: positionsgenaue Punkte aus Messdaten auf nomineller
Board-Geometrie. Eigene Ansicht "Trefferbild" mit Importvorschau und Bestätigung;
Demo mit 10 künstlichen Treffern, nicht persistierbar. Der neue Speicherzweig
`cameraRecords` ist optional und additiv, Bestandsdaten bleiben unverändert.

### Kanonisches Importformat (nur unser Schema, NICHT Autodarts-native JSON)
```json
{
  "schema": "darts-tracker.camera.v1",
  "source": "autodarts",
  "boardId": "my-board",
  "calibrationId": "2026-12-20-cal-1",
  "coordinates": "board-mm-x-right-y-down",
  "darts": [
    {
      "id": "board-event-42",
      "capturedAt": "2026-12-20T08:00:00Z",
      "hit": "T20",
      "target": "T20",
      "position": {"x": 2.4, "y": -103.8},
      "targetPosition": {"x": 0, "y": -103}
    }
  ]
}
```
Das Beispiel ist synthetisch und keine tatsächlich erkannte Aufnahme.
Quelle muss autodarts oder measurement sein; demo nur für UI-Demo erlaubt.
Quelle ist eine Deklaration, kein kryptografischer Nachweis ihrer Herkunft.
Wurf-ID muss je Quelle + Board stabil und eindeutig sein, auch nach Neustart.
Bei Korrekturen nicht dieselbe ID mit still veränderten Daten überschreiben:
aktuell Konfliktmeldung, explizite Korrektur-API muss folgen.
Profil wird beim Import lokal zugeordnet, nie aus einem fremden Export übernommen.
Koordinaten in Millimetern: Ursprung Bullmitte, x nach rechts, y nach unten,
20 oben, nomineller Doppel-Außenradius 170. Rohpixel oder normalisierte
Einheiten erst durch verifizierte Transformation konvertieren. Position
und Zielpunkt dürfen null sein. Zielpunkt muss zur Ziel-Feldangabe passen;
ein Zielfeld allein ist kein geometrischer Zielpunkt. Trefferwert und
geometrische Klassifikation müssen übereinstimmen, andernfalls wird Konflikt
angezeigt und Position nicht für räumliche Statistik benutzt; mögliche
Drähte/Kalibrierfehler bleiben zur späteren Überprüfung sichtbar.
Importdateien max. 2 MB, lokaler Bestand max. 10.000 Darts. Keine Vermischung
verschiedener Board-Kalibrierungen in einem räumlichen Bericht. Kein
automatisches Übernehmen in X01, keine Verfälschung der Checkout-Statistik.

### Kennzahlen
- Exakte Trefferquote = reported hit == known target / bekannte Ziele.
  Die Feldangaben stammen aus dem Import, keine eigene Kameraverifizierung.
- Koordinatenabdeckung = brauchbare, geometrisch konsistente Positionen / Darts.
- Mittlere Distanz zum expliziten Zielpunkt: Mittel der euklidischen Abstände.
- Bias X/Y: mittlere gerichtete Abweichung vom jeweiligen expliziten Zielpunkt.
- RMS-Streuung: quadratischer Mittelabstand der Fehlervektoren von deren
  Mittelwert; ein Dart ergibt rechnerisch 0, keine verlässliche Aussage.
- Keine geografische/biomechanische Analyse. Treffer auf Drähten können
  zwischen nomineller Karte und realer Scheibe abweichen.

## Nächste technische Schritte
1. Autodarts-Version, Board-Host-OS, lokale Board-Manager-Verfügbarkeit klären.
2. Nutzerfreigegebene repräsentative Dart-Event-Muster (ohne Geheimnisse)
   erfassen, einschließlich Korrekturen, Takeout, Bounce-outs und Replay.
3. Konvention Skalierung, Achsen, Orientierung, Kalibrierung empirisch
   prüfen (Bull, 20, 6, 3, 11; mehrere Ringpositionen); Messwerte in mm erst
   nach validierter Transformation. Bilddaten nicht erforderlich.
4. Lokalen Connector mit eindeutiger Zuordnung, Reconnect, Event-Reihenfolge,
   Duplicate-Handling und expliziter Korrektur bauen. Lokales HTTPS/gesicherte
   Vermittlung statt öffentlichem Port oder ungesicherter Cloud-LAN-Verbindung.
5. Modi "Nur Analyse", "Bestätigte automatische Eingabe" getrennt halten;
   Engine-Aktion nur nach korrekter Zuordnung zum aktiven Spieler und Besuch.
6. Reale Testwürfe gegen manuelle Referenz: Treffer, Punktwert, Ziel,
   Zeitstempel, Abweichung; Ausfälle und Verbindungsabbruch.

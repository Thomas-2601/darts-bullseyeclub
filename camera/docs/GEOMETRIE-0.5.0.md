# Geometrie und Kalibrierung 0.5.0-alpha (21.12.2026)
 
Das bestehende Homografiemodell bleibt unverändert. Neu: analytische inverse Projektion, visuelle Ring-/Sektorüberlagerung, lokale Kantenvorschläge und unabhängige Innenprüfung.

## Nachweise
- npm test: 85/85 Tests. 11 neue Modultests. Simulierter DOM/Media-Test um Kontur, bewusst fehlerhaften und erfolgreichen Innencheck erweitert. Kein echter Browsertest.
- Kalibriermodell aus synthetischer radialer Verzerrung (12 % Faktor bei r=170 mm, frei gewählt) erfüllt am Außenring die Grenzwerte nahezu exakt (4e-14 mm). Innenprüfung bei r=107 mm liefert maximal 6,92 mm Fehler und sperrt den Sitzungsstart. Beispiel zeigt, warum zusätzliche Innenpunkte nützlich sind, nicht wie stark die realen Kameras verzerren.
- tools/geometry-benchmark.mjs: 2 Seeds, 100 zufällige grobe Klicks je Seed und Profil, jeweils Radiusabweichung bis ±6 Pixel, exakter synthetischer Bull. Vier Profilbilder, 800 Fälle.

| Profil | Fälle | Vorschlag | Innerhalb 2 px der äußeren Kante | Kein Vorschlag |
|---|---:|---:|---:|---:|
| Heller Ring innen | 200 | 200 | 200 | 0 |
| Dunkler Ring innen | 200 | 200 | 200 | 0 |
| Wenig Kontrast | 200 | 0 | 0 | 200 |
| Zwei konkurrierende Kanten | 200 | 49 | 49 | 151 |

Die Zahlen sind nur für idealisierte kreisförmige Graustufenbilder aussagekräftig. Keine Linsenkorrektur, keine automatisch erkannte Boardorientierung, kein autonom bestimmter Bull, keine Garantie für korrekte Ringkante auf einem realen Draht. Bei einem realen Board können Ringdrähte, Lichtreflexe, Beschriftungen, dunkle Bereiche oder Schräglagen falsche Vorschläge erzeugen. Jeder Vorschlag ist ausdrücklich zu prüfen, sonst beim Rohklick bleiben. Die letzten zwei Prädiktions-Prüfpunkte und vier Innenpunkte sind ausschließlich manuell, keine vorher sichtbaren projizierten Marker.

## Schnittstellen
src/board-geometry.mjs:
- boardToPixel(cal,{x,y}): inverse Homografie; mm -> Pixel.
- boardOverlay(cal): ausschließlich bestandene Kalibrierung, Pol-Prüfung, sechs Ringpfade, 20 Strahlen, Sichtbarkeitsindikator anhand dichter Randabtastung. Kein Bildzugriff.
- suggestOuterEdge(frame,bull,rough): lokale radial gerichtete Suche, bilineare Helligkeitsproben über fünf tangential versetzte Linien. Peak-Schwellen heuristisch; starke konkurrierende Kanten führen zu keiner Empfehlung. Keine Veränderung der Bilddaten.
- inspectGeometry(cal,points): vier vorgegebene unabhängige reale Klicks, Fehlervektoren mm, Grenzwert 3 mm max. Keine Modellanpassung. Fehler können aus Klickungenauigkeit, Montage, Perspektive oder Optik stammen.

## Vorgehen beim Gerätetest
1. Leeres Board, Kamera fest, stabile Beleuchtung. Bestehende 7 Punkte wie gehabt klicken.
2. Kandidaten nur bei klar sichtbar korrekter Kante übernehmen.
3. Kontur einblenden und Übereinstimmung beurteilen.
4. Innenprüfung auf frischem Bild durchführen. Alle vier Triple-Außenkanten tatsächlich anklicken.
5. Bei Fehler Montage, Auflösung und Klickgenauigkeit prüfen, neu kalibrieren; nicht über eine schlecht passende Projektion hinweggehen.
6. Erst dann kontrollierte Würfe. Diagnose v4 sichern, für App nur unveränderten Messsession-v2-Export nutzen.

Keine Änderungen an Claude/RC14, keine Änderung der Erkennungsalgorithmen 0.4, keine native Autodarts-Verbindung, keine automatische Wertung.

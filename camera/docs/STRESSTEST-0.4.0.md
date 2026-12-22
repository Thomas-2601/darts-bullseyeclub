# Stresstest – 0.4.0-alpha
Datum 21.12.2026. Node-Testlabor. Zwei deterministische Seeds 12345/987654, jeweils 40 Punkte im Radius 25–160 mm pro Szenario, 12 Szenarien = 960 Szenen; beide Algorithmen auf identischen Eingaben (1.920 Auswertungen). Benchmark über vollständigen Szenenzustand, nicht nur Detektor: node tools/stress-benchmark.mjs. Rohdaten in out/stress-results-0.4.0.json. Laufzeiten variieren. Keine realen Bilder.
 
| Szenario | Standard richtige Vorschläge / 80 | Experiment richtig / 80 | Experiment Review mit Feld (richtig) |
|---|---:|---:|---:|
| Unverändert ideal | 59 | 59 | 21 (18) |
| Schwacher Schaft, Belichtung -10 | 0 | 60 | 20 (17) |
| Belichtung +10 | 59 | 59 | 21 (18) |
| Schaftlücke | 0 | 0 | 78 (75) |
| Kreuzung mit vorhandenem Schaft | 0 | 0 | 78 (75) |
| Breiter Schatten | 0 | 0 | 0 |
| Bewegter Schaft | 0 | 0 | 0 |
| Wechselnde Polarität | 0 | 0 | 0 |
| Leeres Bild bei +10 | 0 | 0 | 0 |
| Zwei getrennte Komponenten | 0 | 0 | 0 |
| Starke Belichtungsänderung | 0 | 0 | 0 |
| Leeres Bild, vereinzelte Störpixel | 0 | 0 | 0 |

118 richtige eindeutige Vorschläge Standard, 178 experimentell. Null falsche/unsichere eindeutige Vorschläge in beiden Verfahren NUR in diesem synthetischen Test. Review-Feldwerte sind bewusst unsicher (z.B. je 3 falsche unter 78 Schaftfragment-/Kreuzungshinweisen), dürfen nicht als bestätigte Messkoordinaten gespeichert werden. Selbst eindeutiger Vorschlag muss im Labor manuell bestätigt werden. In leeren Bildern mit +10 erkannte der experimentelle Workflow 80/80 als unverändert, Standard 0/80. Bei Bewegung/Entnahme bleiben alte Schutzmechanismen aktiv.

## Einschränkungen
- Affine, ideale synthetische Kameramodelle, keine echte Optik, Linsenverzeichnung, Schatten-/Flight-Physik oder Bildrauschen-Verteilung aus Hardware.
- Nur kleine, annähernd uniforme Belichtungsverschiebungen. Schmale stabile Schatten können theoretisch wie Darts wirken. Zwei collineare reale Objekte sind nicht anhand der Teilstückgeometrie sicher voneinander zu unterscheiden.
- Fehlende oder schwache Darts können als unverändert interpretiert werden. Kein automatischer MISS oder Spielpunkt.
- Kein realer Windows-/Browser-/iPhone-Test. Simulierte Medien-/DOM-Verknüpfung bestanden. Kein Vergleich mit Autodarts-Hardware oder OpenCV.
- Parameter sind vorsichtige Ingenieurannahmen. Erst echte kontrollierte Daten entscheiden über Standardumschaltung.
- Kein automatischer App-Merge und keine Änderung am RC14/Claude-Stand.

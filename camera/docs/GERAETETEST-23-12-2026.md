# Erste Geräteabnahme – geplanter Termin 23.12.2026
Thomas: Sobald Kameras angebracht und Autodarts eingerichtet sind, teste bitte in dieser Reihenfolge. Nicht beide Erkennungen gleichzeitig laufen lassen.

| Test | Vorgehen | Soll | Ergebnis |
|---|---|---|---|
| A1 | Autodarts normal starten, einige Würfe + Entnahme | Autodarts funktioniert selbstständig | offen |
| A2 | Autodarts-DIAGNOSE 30 s bei laufendem Autodarts | Datei mit Struktur/Anzahl, keine Login-Daten | offen |
| C1 | Autodarts beenden, Camera Lab simulierte Demo | T20, kein echter Wurf | offen |
| C2 | Zwei/drei Kameras einzeln verbinden | verschiedene Blickwinkel sichtbar | offen |
| C3 | 7 Referenzpunkte je Kamera | <=3 mm maximaler Prüffehler | offen |
| C4 | 20 ruhige/leere Abtastungen, Handbewegungen | kein unbestätigter Wurf gebucht | offen |
| C5 | 5×3 Darts einzeln, manuell bestätigen | Aufnahmegrenze drei und Entnahme | offen |
| C6 | 20 einzelne Darts auf ausgewählte Singles/Doubles/Triples/Bull; tatsächliches Feld kontrollieren | dokumentiere richtige/falsche/fehlende Vorschläge | offen |
| C7 | 5 Entnahmen (auch teilweise), 5 Korrekturen und Rückpraller | kein Phantomscore, strittige Messwerte null | offen |
| C8 | Sitzung abschließen, zwei Dateien exportieren | gültiger JSON-Export | offen |
| C9 | Camera Lab schließen, Autodarts neu starten | beide Werkzeuge separat operabel | offen |

Bitte zusätzlich Kameramodell falls auf Packung angegeben, Auflösung falls bekannt, Autodarts-Version und Windows-Version nennen. Keine Zugangsdaten/kompletten Netzwerkmitschnitte. Wenn die Probe scheitert, Fehlermeldung und nur den Diagnosebericht weitergeben. Bei falschem Vorschlag tatsächliches Trefferfeld im Lab auswählen und bestätigen; so lernen wir, welche Fehler vorkommen. Für belastbare Feldgenauigkeit später mindestens 100–300 kontrollierte echte Würfe, bekannte Wurfbedingungen und keine kosmetische Auswahl nur guter Daten. mm-Genauigkeit erfordert zusätzlich unabhängig gemessene reale Spitze, nicht bloß Feldlabels.

## Ergänzung 0.3
Vor C3 pro Kamera „Bildqualität prüfen“ (leeres Board, niemand im Bild). Warnungen prüfen, Beleuchtung/Kamera gegebenenfalls anpassen, danach kalibrieren. Die Werte sind über das ganze Bild gemessen; schwarzer Board-Hintergrund kann Clipping erhöhen. Bei einem falschen Kalibrierpunkt rückgängig machen, Diagnose nennt mögliche Fehlerquelle, nicht automatisch korrigieren.
Für die neue Checkliste C4, C5–C6 und C7 auf **20 leere Prüfungen, 60 bestätigte Darts und 20 Entnahmen** ausweiten. Jede Prüfung erst danach manuell bewerten. Alle Darts inklusive Fehlvorschläge erfassen, nicht nur schöne Treffer. Verwerfungen in eigenen Notizen protokollieren (nicht in der automatischen Quote). Bei Hardwarefehlern vor Stop/Neustart Diagnose-JSON sichern. Bei Neustart neue Sitzung anlegen; Status nicht als bestanden behaupten, wenn dieser Test noch nicht durchgeführt wurde.

## Ergänzung 0.4
Erst mit Standard-Erkennung testen, dann neue separate Sitzung mit experimenteller Checkbox. Bei Überlagerung/Schaftlücken bleibt ein Prüffeld unsicher und ungemessen. Jeden tatsächlich geworfenen Dart kontrollieren. Verworfen, veraltet, akzeptiert und abgebrochen werden nun in Diagnose v3 protokolliert. Das Scan-Journal ist kein Wurfzähler und ersetzt die manuelle Referenz nicht. Vor Wechsel die Diagnose und Messsitzung sichern; wenn das Gerät nicht verfügbar ist, nicht als bestanden markieren.

## Ergänzung 0.5
Pro Kamera nach den sieben Punkten „Boardkontur ein/aus“ zur visuellen Prüfung nutzen. Vor dem ersten Wurf zusätzlich „Innengeometrie prüfen“, vier tatsächliche Triple-Außenkanten (20, 6, 3, 11) anklicken. Ein begonnener/fehlgeschlagener Innencheck blockiert die Sitzung. Der Abweichungswert dient als Diagnose, nicht als zuverlässig gemessene Linsenkorrektur. Diagnose v4 vor Neustart sichern. Keine Bilder oder Zugangsdaten im Standardexport.

## Ergänzung 0.6
Optional in einer separaten Testsitzung Lerndaten erlauben. Vor jedem gewünschten Beispiel die Scan-Checkbox aktivieren; bestätigte und verworfene Fälle sammeln. Standardexporte bleiben bildfrei. Maximal 20 Beispiele/24 MiB Bilddaten, danach Lernbilder lokal sichern und erst dann löschen, wenn gewünscht. Vor Weitergabe den Inhalt auf private Bildteile prüfen. Die CLI kann die Beispielbilder später vergleichen, trainiert aber noch kein Modell.

## Ergänzung 0.7
Trefferbild mit einem festen Ziel, z. B. T20, testen. Mindestens 30 tatsächlich bestätigte Darts anstreben. Nach Abschluss Messsitzungsdatei speichern und getrennte zweite Sitzung mit gleichem Setup durchführen. Beide v2-Dateien im Vergleich wählen. Messabdeckung und mögliche Fehler berücksichtigen. Keine Positionen für korrigierte oder unklare Würfe erfinden. Analysewerte sind noch keine unabhängig gemessene Gerätegenauigkeit.

## Ergänzung 0.8
Vor C1 den neuen Gerätecheck durchführen. Je Kamera einzeln und anschließend alle ausgewählten Kameras gleichzeitig messen; Ergebnisberichte getrennt speichern. Blickwinkel und Auflösung visuell kontrollieren. Falls ein Gerät fehlt oder nicht lesbar ist, Diagnose vor erneutem Versuch sichern. Fehlende Hardware-FPS oder eine geringe Callback-Rate nicht als tatsächliche Kameradefekte interpretieren. Die folgenden Tests C1–C9 bleiben erforderlich.

## Ergänzung 0.9 – echte Video-Highlights
Vor dem ersten Dart freiwillig Video aktivieren und Zielordner wählen. Drei Darts mit Summe 100 oder mehr bestätigen, tatsächliche Datei im Ordner öffnen (Anfang vor erstem Dart bis dritter Bestätigung). Eine niedrigere Aufnahme manuell sichern. Testweise Grenze 101 einstellen; 100 zählt dann nicht für Autosave. Browser-Berechtigung entziehen bzw. auf ungefährlichen Testordner beschränken, bei Fehler Clip erhalten. Korrektur eines Scores prüfen: alter Dateiname unverändert, Clip-Anzeige korrigiert. Aus längerer Aufnahme einen Teilclip prüfen. Keine echten Personen ohne Absprache filmen. Alle Tests stehen bis zur Installation offen.

## Ergänzung 0.10
Nach erster erfolgreicher Kalibrierung+Innenprüfung je Kamera Profil merken. Lab schließen und erneut starten, Kamera verbinden und Board-ID prüfen, Profil laden. Start muss gesperrt sein, bis vier frische korrekte Klicks je Kamera vorliegen. Falsche Klicks testen und Ablehnung prüfen; danach korrekt neu prüfen. Geänderte Board-ID bzw. Auflösung muss abgelehnt werden. Bei physisch veränderter Montage volle Neukalibrierung. Videoordner zusätzlich dauerhaft merken; Browser/Tab neu starten, gespeicherten Ordner freigeben und einen Testclip speichern. Keine automatische Aufzeichnung beim Neustart. Bei verweigerter Freigabe darf kein automatischer Schreibzugriff stattfinden. Geräteprüfung weiterhin offen.

## Ergänzung 0.11
Gespeicherten Videoordner im Video Center öffnen; 100+ / 140+ / 180er, Favorit und manuell markierten Checkout prüfen, nach Tab-Neustart Favorit wiederfinden. Zwei echte gespeicherte Clips A/B öffnen, 0,5× und Zeitschritt bei bekannter Dauer prüfen. Optional eine freie Zusatzkamera für Wurftechnik verbinden und als Videoquelle wählen; überprüfen, dass Boarderkennung unverändert bleibt und keine Mikrofonfreigabe erfolgt. Zusatzkamera trennen und laufende Erkennung prüfen. Die Anzeige des Endscore ist nur Player-Overlay. Ein Checkout-Test aus der Spiel-Engine ist noch nicht möglich.

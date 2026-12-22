# Darts Tracker PRO – Windows Test R8 (integrierte Vorabversion)
Stand 21.12.2026 · Vorabversion für Thomas

## Schnellstart am Windows-PC
1. Falls du schon eine Darts-Tracker-App nutzt: dort zuerst einen Backup-Export sichern. Das ZIP vollständig in einen **neuen lokalen Ordner** entpacken (nicht im ZIP starten und nicht über die alte App kopieren).
2. Node.js 20 oder neuer installieren, empfohlen Node 24. Kein npm install erforderlich. 
3. `START-WINDOWS-TEST.bat` doppelklicken. Das Konsolenfenster offen lassen. Im Browser öffnen sich App und Kamera-Gerätecheck. Falls nicht, die Adressen manuell eingeben:
   - App: http://127.0.0.1:8086/web/
   - Camera Lab: http://127.0.0.1:8091/rig
4. Bei belegtem Port: eigene bereits laufende Testinstanz normal beenden oder `START-WINDOWS-TEST-ALTERNATIV.bat` nutzen (8087 und 8092). Keine fremden Prozesse beenden.
5. Strg+C im Konsolenfenster beendet beide Server. Vorher Messsitzung, Videos und App-Backup sichern.

Die App auf 8086 ist absichtlich vom üblichen Port 8080 getrennt. Browser-Speicher ist je Origin getrennt, d. h. deine alten Daten erscheinen nicht automatisch. Auch der alternative Port hat eigenen Browser-Speicher. Wenn du bereits Daten auf genau 8086 hast, bleiben sie dort; vorher sichern. Beide Dienste sind nur am PC erreichbar; kein LAN, keine Veröffentlichung, kein iPhone-Zugriff über diese Adressen.

## Neu R8 – Vergleich der Erkennung
- http://127.0.0.1:8091/benchmark öffnen. Beide Systeme nacheinander unter identischen Bedingungen prüfen, pro physischem Dart genau einen Versuch notieren (auch wenn nichts erkannt wird).
- Je System mindestens 60 steckende Darts, 5 tatsächliche Fehlwürfe, 20 Leerlauf- und 20 Entnahmetests. Mindestens 5 Treffer je Single, Double, Triple und Bull. Gleiche tatsächliche Feldverteilung anstreben.
- Mit der Auswertung und dem JSON können wir Fehler gezielt untersuchen. Nicht mit in den App-Spielstand importieren.
- Details: camera/docs/ERKENNUNGSVERGLEICH-R8.md. Highlights zeigen den gespeicherten Dateinamen und verlangen Bestätigung vor einer Kopie.

## Seit R6: Autodarts experimentell prüfen
- Windows: Node.js 24 empfohlen (WebSocket global erforderlich). Autodarts normal starten, eigene USB-Kamera-Streams stoppen. Gemeinsamen Starter öffnen und auf http://127.0.0.1:8091/autodarts wechseln (alternativ 8092). Link auch im Gerätecheck und Camera Lab.
- Monitor starten. Board Manager ist separat unter http://localhost:3180/ erreichbar. Der Monitor liest nur den Community-gemeldeten lokalen WebSocket-Pfad /api/events. Keine offizielle Wurf-API bestätigt.
- Erst einen Probewurf außerhalb der Messsitzung durchführen, passenden Nachrichtenpfad ausdrücklich auswählen; Probewurf entfernen und auf leeres Board achten, Board-ID und Setup-ID festlegen, ggf. Trainingsziel wählen. Nur bei empfangener leerer Liste Sitzung beginnen.
- Eine Aufnahme werfen, vor Entnahme erkannte Felder laden und prüfen. Korrektur oder echte Fehlwürfe manuell ergänzen, Aufnahme bestätigen. Erst nach leerer Meldung und manueller Entnahmebestätigung nächste Aufnahme. Wenn die Felder fehlen, keine Übernahme erzwingen; Struktur-Diagnose sichern.
- Sitzung abschließen, JSON herunterladen. In der App unter Performance Lab das richtige Profil aktivieren und Datei prüfen/importieren. Doppelte Datei desselben Profils darf keinen zweiten Satz Würfe erzeugen. Das laufende Spiel wird nicht verändert. Keine Positionen geschätzt; nur Feldstatistik.
- Sitzungsdaten bleiben bis zur Sicherung im Arbeitsspeicher. Abbruch/Reload verliert Daten; nach Download Datei kontrollieren. Bei Verbindungsabbruch Sitzung abschließen/sichern und neue Sitzung auf leerem Board beginnen.
- R7 enthält Claudes R5- und 0.25-Delta inklusive Korrektur des Profilimports und zusätzliche ID-Prüfungen. Beschädigtes Spielerregister wird beim Laden gesperrt; Rohdaten können über die Fehleransicht exportiert werden. Keine automatische Reparatur, keine Datenlöschung. Vor Start Backup erstellen. Kein 1.0-Release.
- Mehr Details: camera/docs/AUTODARTS-MONITOR-R6.md.

## Test 1 – App ohne Kameras (heute möglich)
- Einstellungen → Dein Profil: Thomas eintragen (vorhandene ID bleibt). Unter Weiteres Spielerprofil weitere Namen anlegen. Über Aktivieren zwischen Profilen wechseln; ein gemeinsames Match wird mit beiden ursprünglichen Spieler-IDs gespeichert.
- Einstellungen → Standardregeln: Modus, In/Out, Legs/Sets und Anwurf pro aktivem Spieler festlegen. Kamera & Eingabe zeigt die gemeinsame Verbindung; Verbindung prüfen, Kameras einrichten, Erkennung oder Video Center öffnen.
- Das ausführliche Handbuch findest du zusätzlich in app/web/handbuch.html; im Browser öffnen oder drucken.
- Ein lokales 501-Spiel starten und Ende, Bust, Undo, schnelle Folge identischer Treffer testen.
- Ein laufendes Spiel verlassen und Konfliktdialog (Fortsetzen, Speichern und weiter, Verwerfen, Abbrechen) prüfen.
- 501 Sparring: Gegner nach Profil auswählen, Empfehlungen aktualisieren und die Karte „Gewählte Profil-Vorgabe“ nutzen. Ziel und nächster Match-Wert stehen dort. Mindeststichprobe 3 Matches, 90 Darts, 2 Tage in 30 Tagen. Stärke bleibt im Match fest; nach abgeschlossenen Partien wird je Profil/Vorgabe/Stil um höchstens 5 Punkte angepasst. Ohne Messdaten bleibt manuelles Sparring verfügbar.
- Checkout-Rechner, Live-Scorer, Training, Statistiken und Schweizer Turnier öffnen.
- Testprofil verwenden, Backup exportieren, Browser schließen und erneut öffnen. Keine echte Datenmigration auf Verdacht. Teilimport für Teams, Modusspiele und Karriere-Ligen wurde ergänzt. Gruppen und laufende Spiele nicht per Teilimport übernehmen; für vollständige Wiederherstellung in unbenutztem Speicher das Vollbackup verwenden.
- Notiere Fehler inklusive Spielmodus, Schritte, erwartetem/tatsächlichem Ergebnis.

## Test 2 – Kameras nach Montage
Autodarts und unser Camera Lab nicht gleichzeitig auf denselben USB-Kameras betreiben. Autodarts zuerst separat normal testen, dann regulär beenden. Im eigenen Gerätecheck Kameras freigeben, bis zu drei unterschiedliche auswählen, fünf Sekunden gleichzeitig prüfen, Diagnose JSON speichern.
Im Camera Lab:
1. Synthetischen Test ausprobieren; er ist keine echte Messung.
2. Zwei oder drei unterschiedliche Boardkameras verbinden. Bildqualität prüfen, Board leer halten.
3. Je Kamera nach eingeblendeter Anleitung kalibrieren (Bull-Mitte, äußere Doppelringkante D20/D6/D3/D11, unabhängige Prüfpunkte D18/D16). Innengeometrie zusätzlich prüfen und erst dann Kalibrierung merken. Nach Positions-, Auflösungs- oder Boardänderung immer neu kalibrieren.
4. Eine feste Board-ID wählen und bei Bedarf ein einziges tatsächlich anvisiertes Ziel angeben. Ansonsten Ziel offen lassen. Leeres Board bestätigen, Sitzung starten.
5. Jeweils **einen** Dart werfen, Bewegung abwarten, erkennen, tatsächliches Feld kontrollieren, Vorschlag bestätigen oder korrigieren. Erst dann nächsten Dart werfen. Kein automatischer Score. Nach drei bestätigten Darts entfernen und leeres Board bestätigen. Details in `camera/README.md`.
6. Erste Messreihe: 20 bewusst kontrollierte Würfe über verschiedene Felder und Fehlwürfe; anschließend optional 60 Würfe auf ein festes Ziel (z. B. T20), wenn der erste Test stabil läuft. Diagnose und Messsitzung als JSON exportieren. Keine Rohbilder werden im Standardexport gespeichert.
7. Keine Messkoordinate für korrigierte oder unklare Würfe erfinden. Das Trefferbild basiert ausschließlich auf bestätigten, behaltenen Koordinaten.

## Neuer Test – Kamera-Automatik R5
1. Alle drei Kameras verbinden, Kalibrierung pro Kamera prüfen. Optional „Strenger 3-Kamera-Modus“ aktivieren. Dann sind drei übereinstimmende gültige Sichtlinien für einen Feldvorschlag erforderlich; 2-Kamera-Fallback bleibt nur in normalem Modus erlaubt.
2. Sitzung auf nach eigener Sicht leerem Board starten und automatische Vorschläge aktivieren. Je einen Dart werfen und vorgeschlagenes Feld kontrollieren. Fehlwurf ohne bleibenden Dart muss nach manuellem Scan ausdrücklich als MISS bestätigt werden; keine Zeitüberschreitung erzeugt einen Wurf.
3. Nach drei bestätigten Darts sucht die Automatik weiter nach der Entnahme. Sie wartet auf ein ruhiges, leeres Bild sämtlicher aktiver Kameras. „Board leer“ ausdrücklich bestätigen; erst dann sucht sie den nächsten Dart für die nächste Aufnahme.
4. Zum Wiederherstellungstest Browser schließen, wieder dieselbe Kamera-Adresse (8091) öffnen. Bestätigte Würfe/Änderungen werden lokal wiederhergestellt. Abgeschlossene Sitzung sofort exportieren; unterbrochene Sitzung erst abschließen, sichern und dann **eine neue kalibrierte Sitzung** starten. Keine automatische Wiederaufnahme mit alten Referenzbildern; keine gespeicherten Live-Tickets.
5. Bei Speicherfehler wird der neue Dart nicht gebucht oder an die App übertragen. Original sichern, Speicher prüfen. Bei beschädigter Sicherung zuerst Rohdatei herunterladen. Nur einen Camera-Lab-Tab verwenden.
6. Video/noch aktive Lernbilder und Scan-Diagnose sind nicht im Sitzungscheckpoint enthalten. Eigene Videos und Lernbilder separat sichern; auch Kalibrierprofile bleiben separat. Browserdaten löschen oder anderen Port nutzen entfernt/isoliert die lokale Wiederherstellung.

## Neuer Test – Live-X01 (vorläufige Einzeldart-Freigabe)
1. In der App Kamera-Verbindung → Eigene Kamera als Eingabepräferenz speichern. Freies X01 starten, menschlicher Spieler, Einzeldartmodus (kein Turnier/kein Aufnahmemodus).
2. Im Camera Lab eine kalibrierte Sitzung für den tatsächlichen Werfer starten und leeres Board bestätigen.
3. Im Scorer „Nächsten Kameradart freigeben“. Im Camera Lab vor dem Wurf „Nächsten Live-Dart koppeln“, Namen/Rest/Dartnummer bestätigen.
4. Einen Dart werfen, Erkennung prüfen, tatsächliches Feld bestätigen. Der Scorer übernimmt diesen Dart automatisch, wenn Match, aktiver Spieler, Rest und vollständiger Aktionszustand noch exakt passen. Kein manueller zweiter Eintrag. Scorer kontrollieren und erst danach den nächsten Dart freigeben.
5. Die Freigabe läuft nach 90 Sekunden ab. Bei Verbindungsfehler, Neustart oder Korrektur immer tatsächlichen Scorer-Stand prüfen. Undo im Scorer korrigiert die Punkte; dieselbe Kamera-Event-ID bleibt verbraucht. Nachträgliche Korrektur im Camera Lab ändert den Scorer nicht. MISS nur nach einem tatsächlichen Wurf bestätigen.
6. Bei anderem menschlichen Werfer Camera Lab Sitzung abschließen/sichern und neue Sitzung für diesen Werfer beginnen. CPU, Turniere, Team-/andere Modi und Aufnahmemodus sind nicht live gekoppelt. Die Kameramesskoordinaten separat als Sitzung ins Performance Lab importieren; nur Trefferfeld wird an X01 übermittelt.
7. Keine Messfreigabe in der App, wenn du lieber manuell spielst. Die App speichert die Quelle als Präferenz, nicht als Dauerfreigabe.

## Vollbackup aller Profile
Einstellungen → Vollständige Sicherung · alle Profile → Vollständiges Backup erstellen. Das Format speichert den kompletten App-Datenbankstring mit SHA-256, einschließlich laufender Spiele, Kamera-Importen, Einstellungen und gemeinsam gespeicherten Wettbewerben. Kamera-Lab-Kalibrierprofile, laufende Kamera-Sitzungen, Videos und alte Legacy-App sind getrennt und nicht enthalten. Sicherung auf einem neuen/unbenutzten App-Origin oder Browser über „Vollständige Sicherung prüfen“ laden und anschließend bestätigen. Bestehende Daten werden nicht überschrieben; alter selektiver Import bleibt. Prüfsumme ist kein Echtheitsnachweis; verwende nur deine eigene Sicherung. Bei beschädigter Datei oder Speicherlimit wird abgelehnt. 

## Test 3 – deine Highlight-Videos
Vor Sitzungsstart im Camera Lab Abschnitt Video die Aufnahme ausdrücklich aktivieren. Vorzugsweise eine zusätzliche freie Wurftechnik-Kamera auswählen (ohne Ton); alternativ Boardkamera. Einen eigenen bestehenden Ordner wählen, z. B. D:\Darts\Highlights (oder C:\Darts\Highlights). Ordner anlegen, falls nötig, und im Browser freigeben.
- Mindestscore standardmäßig **100 inklusive**. Für strikt über 100: 101 wählen.
- Automatisches Speichern nur aktivieren, wenn gewünscht. Vollständige erkannte 3-Dart-Aufnahmen ab der Grenze werden bei Schreibfreigabe gespeichert. Jeden verfügbaren Clip kannst du unabhängig vom Score manuell speichern.
- Ordner auf Wunsch merken. Freigabe bei erneutem Start bestätigen. Fallback: Datei herunterladen.
- Video Center auf derselben Kamera-Origin öffnen: gespeicherte Clips, 100+/140+/180, Favoriten, Einzelbild-Schritte und Vergleich zweier Clips. Checkout-Markierungen dort manuell.
- Tatsächlich im Zielordner prüfen, dass Datei abspielbar ist. Keine garantierte Recorder-/Browser-Kompatibilität. Bereits gespeicherte Dateinamen werden bei Korrektur nicht verändert. Aktuell kein automatischer matchbezogener Checkout-Clip, keine gleichzeitige Mehrspuraufnahme oder automatische Körperanalyse.
- Nie Videos oder Lernbilder ungeprüft weitergeben.

## Test 4 – Messsitzung in die App übernehmen
1. Im Camera Lab die echte Sitzung abschließen und die **Messsitzung-JSON** herunterladen (nicht Diagnose, Analyse, Video oder Lernbilder).
2. Im Camera Lab **Messsitzung an App senden** klicken. Alternativ die JSON-Datei auf `TRANSFER-KAMERA-WINDOWS.bat` ziehen. Beide Wege schreiben nur validierte Daten in den lokalen Eingang `test-data/camera/inbox/`. Die Quelldatei bleibt erhalten.
3. In der App zuerst das gewünschte Profil aktivieren, z. B. Thomas. Dann: Performance Lab → Lokale Kamera-Brücke → Aktualisieren → Vorschau → Übernehmen. Profil und Messwerte vorher kontrollieren. Kein laufendes X01-Spiel wird automatisch geändert.
4. Gleiche Datei erneut übertragen: identische Datei bleibt unverändert. Schon übernommene Messsitzung soll nicht erneut gezählt werden.
5. Alternativ die Messsitzung direkt über den bestehenden JSON-Import des Performance Labs einlesen. Nur einen Importweg pro Sitzung verwenden. Falls Dateisystem keine Hardlinks unterstützt, direkte JSON-Variante nutzen.
6. App-Backup und Original-Messdatei erhalten. Daten im Browser und Dateien im Testordner getrennt sichern.

## Was du mir nach dem Test geben kannst
- Gerätecheck-/Diagnose-JSON (keine Bilder im Standardexport).
- Eine abgeschlossene Messsitzungs-JSON, sofern du diese Daten teilen möchtest.
- Windows/Browser-Version und Kameramodell, Anzahl Kameras, Auflösung sowie ob Autodarts parallel geöffnet war.
- Anzahl korrekter/falscher/fehlender Vorschläge, Kalibrierfehler und ob Videos abspielbar sind; ggf. Fehlertext.
- Autodarts separat: installierte Version, optional die lokale Diagnose über `camera/AUTODARTS-DIAGNOSE-WINDOWS.bat` (erst Camera Lab stoppen, siehe dessen README). Keine Zugangsdaten oder privaten Kameraaufnahmen senden.

## Grenzen
Dies ist ein **Testpaket**, kein freigegebener Produktivstand. Keine native Autodarts-Anbindung, keine Live-Fernsteuerung, keine garantierte eigene Kamera-Erkennung, Live-Einzeldart-Test ohne Hardwarefreigabe, kein Gerätetest, keine veröffentlichte mobile Version. App und Camera Lab sind eigenständige Oberflächen. Weitergehendes siehe docs/RELEASE-GATE.md und docs/INTEGRATION.md.

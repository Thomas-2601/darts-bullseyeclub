# Spielregeln der neuen Modi

Alle Regeln sind im Code als Kommentar am Dateianfang festgehalten. Diese Datei fasst sie zusammen. Stellen, die eine eigene Entscheidung sind, stehen am Ende.

## Around the Clock
- Ziele: 1 bis 20, danach Bull (25).
- Ein Treffer rückt einen Schritt vor, Fehlwürfe nicht.
- Standard: jeder Treffer auf das Zielfeld zählt (Single, Double oder Triple).
- Double: nur Doppel zählen. Der Bull zählt als Bull (50).
- Triple: nur Dreifache zählen. Es gibt kein Triple-Bull, daher zählt der Bull (50) für das letzte Ziel.
- Eine Aufnahme hat höchstens 3 Darts. Wer zuerst den Bull trifft, gewinnt.

## Cricket
- Ziele: 15, 16, 17, 18, 19, 20, Bull.
- Marks: Single 1, Double 2, Triple 3. Der einfache Bull zählt 1, der Bull (50) 2 Marks.
- Ein Ziel ist mit 3 Marks geschlossen.
- Standard: Marks über 3 auf einem Ziel, das mindestens ein Gegner noch offen hat, bringen dem Werfer Punkte (Feldwert, Bull 25). Auch der schließende Dart darf Überschuss punkten.
- Tactics: wie Standard, aber der schließende Dart punktet nie.
- Cut-Throat: Punkte gehen an jeden Gegner, der das Ziel noch offen hat. Niedrigste Punktzahl gewinnt.
- No Score: keine Punkte. Wer zuerst alle Ziele geschlossen hat, gewinnt.
- Sieg bei Standard, Tactics und Cut-Throat: wer alle Ziele geschlossen hat und die beste Punktzahl hat. Liegt der Schließer nicht vorn, läuft das Spiel weiter. Wenn alle Ziele bei allen geschlossen sind und es keinen eindeutigen Besten gibt, endet das Spiel ohne Gewinner.

## Killer
- Jeder Spieler bekommt ein eindeutiges Feld 1 bis 20, zufällig über den Zustands-RNG.
- Start mit 5 Leben.
- Wer das eigene Doppel trifft, wird Killer. Das gilt einmal.
- Killer kostet dem Gegner ein Leben, wenn er dessen Doppel trifft.
- Das eigene Doppel als Killer hat keine Wirkung. Single und Triple zählen nie.
- Bei 0 Leben scheidet ein Spieler aus. Der letzte verbleibende Spieler gewinnt.

## Punkte-Spiele
- Count Up: 8 Runden. Jeder Dart zählt seinen Feldwert, Bull 25, Bull-Double 50. Höchste Summe gewinnt.
- High Score: wie Count Up, aber 20 Runden.
- Halve It: 7 Runden mit den Zielen 15, 16, 17, 18, 19, 20, Bull. Trifft ein Spieler das Ziel seiner Aufnahme nicht, halbiert sich seine Gesamtpunktzahl (abgerundet). Treffer auf das Ziel zählen den Feldwert.
- Shanghai: 20 Runden, Ziel = Rundenzahl. Feldwert = Ziel × Multiplikator. Single, Double und Triple des Ziels in einer Aufnahme ergeben Shanghai: sofortiger Sieg.
- Gleichstand am Ende: kein Gewinner.

## Partyspiele
- Gotcha (2 bis 8 Spieler): von 0 auf genau 301, jedes Feld darf beenden. Über 301 endet die Aufnahme und zählt nicht. Steht der Werfer nach einem Dart genau auf dem Stand eines Gegners (nicht 0), fällt dieser auf 0. Das gilt für alle Gegner mit diesem Stand und bleibt, auch wenn sich der Werfer danach überwirft.
- Golf, 9 oder 18 Löcher: Loch = Zahl. Doppel 1 Schlag, Triple 2, Single 4, daneben 5. Der beste Dart der Aufnahme zählt, ein Doppel beendet das Loch. Wenigste Schläge gewinnen.
- Baseball: Inning = Zahl, neun Innings. Single 1 Run, Doppel 2, Triple 3. Bei Gleichstand an der Spitze folgen 10, 11 und so weiter, höchstens bis 20.
- Bermuda: 13 Runden mit 12, 13, 14, jedem Doppel, 15, 16, 17, jedem Triple, 18, 19, 20, Bull (beide Ringe 25), Bull 50. Treffer zählen den Feldwert, eine Runde ohne Treffer halbiert die Punkte (abgerundet).
- Der Computer wählt das Feld mit dem besten Erwartungswert aus seiner Streuung. Bei Gotcha zählt ein Rauswurf so viel wie der halbe Stand des Gegners, das ist eine Setzung und keine berechnete Gewinnchance.

## 121-Training (Ladder-Regel)
- Start: Restzahl 121. Eine Runde hat 9 Darts.
- Erfolg: Die Restzahl fällt mit einem Doppel genau auf 0.
- Erfolg: die nächste Runde startet bei der nächsthöheren finishbaren Restzahl.
- Fehlschlag: 9 Darts ohne Finish, oder Bust (unter 0, Rest 1, oder 0 ohne Doppel). Die nächste Runde startet bei der nächstniedrigeren finishbaren Restzahl.
- Finishbar: mit höchstens 3 Darts und Doppel-Out (Checkout-Engine `outs`). Die Liste der Restzahlen ist in `FINISHABLE` gespeichert.
- Der Bust beendet die Runde sofort. Ein Erfolg in der Runde zählt nur, wenn die Restzahl genau mit einem Doppel fällt.
- Trainingsende nach der festen Rundenzahl (Standard 10). Es gibt keinen Gewinner, nur die Ergebnisliste.

## Computergegner je Variante
- Grundtrefferquote je Stufe: 0,25 + 0,07 × Stufe, höchstens 0,95.
- Faktor je Feldtyp: Single 1,0, Double 0,6, Triple 0,5. Die Faktoren sind Annahmen und NICHT kalibriert.
- Around the Clock: der Bot zielt auf das Feld der Variante (Single bei Standard, Double bei Double, Triple bei Triple).
- Cricket Standard, Tactics, No Score: der Bot zielt auf das niedrigste offene Ziel mit dem nötigen Multiplikator.
- Cricket Cut-Throat: der Bot zielt zuerst auf Ziele, die die meisten Gegner noch offen haben. Dort gibt es Punkte bis zum Schließen, also wird zuerst geschlossen.
- Bekannte Lücke: Bei Cricket Tactics ist die Zielwahl wie bei Standard, und der Bot erzeugt keine überlaufenden Schließer. Die Tactics-Regel greift dadurch bei Bots nie.

## Entscheidungen (zu prüfen)
1. Cricket Tactics: die Definition ist eine Interpretation. Sie unterscheidet sich von Standard nur dadurch, dass der schließende Dart nicht punktet.
2. Around the Clock Triple: der Bull zählt mit dem Doppel-Bull, weil es kein Triple-Bull gibt.
3. Killer: das eigene Doppel als Killer hat keine Wirkung. Eine Variante, bei der es Leben kostet, ist nicht umgesetzt.
4. Halve It: die Halbierung wird am Ende der Aufnahme angewandt, nicht nach jedem Dart.
5. Cricket: die Wertung „Überschuss“ betrifft nur Ziele, die ein Gegner noch offen hat.
6. 121-Training: der Bust zählt als Fehlschlag und beendet die Runde sofort. Der Bust ändert die Ladder wie ein Fehlschlag.
7. Cut-Throat-Bots: die Zielwahl ist eine Heuristik, nicht optimiert.
8. Golf: Verbreitet ist, dass der letzte geworfene Dart zählt und man vorher aufhören darf. Hier zählt der beste, weil eine automatische Erkennung nicht weiß, ob jemand freiwillig aufhört. Beim Triple nennen Quellen 2 oder 3 Schläge, innere Singles teils 3. Die App unterscheidet innere und äußere Singles nicht.

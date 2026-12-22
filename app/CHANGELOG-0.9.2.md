# 0.9.2 – Integration und lokales Doppel-K.o.
* Claude 0.9.1-Zwischenstand übernommen: vier geänderte Module, double-elim.js und 22 neue Engine-Tests. Der X01-Kern, die X01-Bots und der Kompatibilitätsordner wurden nicht verändert.
* Neues unabhängiges Web-Modul double-cup.mjs mit stabilen Teilnehmer-IDs, fester 501 SI/DO-Konfiguration, gesetzter/zufälliger Auslosung, optionalem Grand-Final-Reset und Replay-Prüfung.
* Spiele aus dem Turnierbaum direkt starten, wie gewohnt eingeben und fortsetzen. Ergebnis und regulärer X01-Datensatz werden gemeinsam lokal gespeichert; Karriere-Wettbewerbe bleiben getrennt.
* Turnierübersicht unter Spielen und Mehr, sichtbare Gewinner-/Verliererrunden und Platzierungen.
* Vollsicherung enthält Turniere; selektiver Import meldet deren Ausschluss. Keine automatische Migration, kein Überschreiben alter Daten.

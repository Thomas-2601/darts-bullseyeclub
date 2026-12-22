# Migration auf Engine 0.10.0

1. Bestehende Daten bleiben gültig. Matches ohne botVersion (Version 1) werden unverändert von bot.js gespielt und importiert.
   Der Kompatibilitätsnachweis liegt in tests/golden/x01-v1-from-0.9.0.json (byte-identische Exporte).
2. Neue Computer-Logik ist opt-in: createMatch({ botVersion: 2 }). Gespeicherte v2-Matches enthalten config.botVersion = 2.
   Ältere Engines (0.9.x) lehnen diese Matches ab; das ist beabsichtigt, weil sie nicht reproduzierbar wären.
3. Doppel-K.o.-Turniere, die mit Engine 0.9.x (double-elim.js, Format darts-double-elim, Version 1) gespeichert wurden,
   lassen sich weiterhin importieren. Die Prüfung nutzt jetzt die strengeren Regeln aus C091-02: ein gespeicherter
   Stand mit abweichender order oder ohne passende Teilnehmer wird abgelehnt.
4. Turniere mit der neuen Turnierart kind 'doubleElim' (darts-competition Version 1) sind für Engine 0.9.x nicht lesbar
   („Turnierart unbekannt“). Vor dem Umstieg auf 0.10.0 bitte keine solchen Turniere in alten Installationen erwarten.
5. Ereignisse: Die Felder target, player und externalId sind optional. Bestehende Ereignisse bleiben gültig.
6. Keine automatische Migration. Die Integrationsschicht entscheidet, ob ein Match mit v2 gestartet wird.
   Empfehlung: nur neue Matches mit botVersion 2 anlegen; laufende Matches zu Ende spielen lassen.

Rückweg: Ein v2-Match lässt sich mit 0.10.0 jederzeit importieren. Eine Umwandlung nach Version 1 ist nicht vorgesehen,
weil Zufallsverlauf und Ziele unterschiedlich sind.

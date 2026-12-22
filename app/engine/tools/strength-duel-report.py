# Auswertung der Direktduelle (out/strength/duel-501.jsonl) -> docs/SIMULATION-DUELL-0.13.0-interim.md
import json,statistics as st
rows=[json.loads(l) for l in open('out/strength/duel-501.jsonl',encoding='utf8') if l.strip()]
out=["# Direktduelle 501 (AP02), 0.13.0-interim","",
"Setup: Computer A auf Ziel t, Computer B auf Ziel t+d. d = 0 (gleichauf), 5, 10. Ziele t = 20…100 in 5er-Schritten. Je Paarung 1000 Legs je Seed, Seeds 1 und 2. Sitz des stärkeren Spielers wechselt pro Leg, Starter unabhängig davon. Angegeben ist die Siegquote des stärkeren Spielers (Sitz wechselt, siehe Methode).",
"Starter-Wirkung: Siegquote des stärkeren Spielers getrennt nach Starter.",""]
out.append("## Zusammenfassung je Abstand")
out.append("| Abstand d | Paarungen | Ø Siegquote stärkerer Spieler | Spanne | Ø wenn er beginnt | Ø wenn er nicht beginnt |")
out.append("|---|---|---|---|---|---|")
for d in [0,5,10]:
    rs=[r for r in rows if r['offset']==d]
    sh=[r['strongerWinShare'] for r in rs]
    sb=[r['strongerWinShareWhenStarting'] for r in rs]; sn=[r['strongerWinShareWhenNotStarting'] for r in rs]
    out.append(f"| {d} | {len(rs)} | {st.mean(sh):.3f} | {min(sh):.3f} bis {max(sh):.3f} | {st.mean(sb):.3f} | {st.mean(sn):.3f} |")
out.append("")
out.append("## Je Paarung (Mittel über beide Seeds)")
out.append("| Ziel A (schwächer) | Ziel B (stärker) bei d=0 / 5 / 10 | Siegquote stärker d=0 | d=5 | d=10 |")
out.append("|---|---|---|---|---|")
for b in range(20,105,5):
    rr={r['offset']:[] for r in rows if r['base']==b}
    cells=[]
    for d in [0,5,10]:
        x=[r['strongerWinShare'] for r in rows if r['base']==b and r['offset']==d]
        cells.append(f"{st.mean(x):.3f}" if x else '–')
    if any(c!='–' for c in cells):
        out.append(f"| {b} | {b} / {b+5} / {b+10} | {cells[0]} | {cells[1]} | {cells[2]} |")
out.append("")
out.append("## Methode und Befunde")
out.append("- Sitzausgleich: Der stärkere Spieler wechselt pro Leg den Sitz (leg % 2). Starter ist davon unabhängig (floor(leg/2) % 2).")
out.append("- Befund Sitzeffekt: Vor dem Sitzausgleich lag die Siegquote bei gleichen Zielen für Sitz B bei etwa 0,43 (gleicher Seed, fester Starter). Die Engine bevorzugt also Sitz A. Der Ausgleich hebt diesen Effekt auf (d=0: 0,503). Ursache noch nicht geklärt, vermutlich Reihenfolge der Zufallsziehungen im geteilten RNG. Offener Punkt.")
out.append("- Befund Starter: Siegquote des stärkeren Spielers ist beim Starten und beim Nicht-Starten praktisch gleich (Abweichung unter 0,01).")
out.append("- Gemessen wird nur die Engine-Simulation (Computer gegen Computer). Keine Aussage über reale Spielerinnen oder Spieler.")
open('docs/SIMULATION-DUELL-0.13.0-interim.md','w',encoding='utf8').write("\n".join(out)+"\n")
print("\n".join(out[:12]))

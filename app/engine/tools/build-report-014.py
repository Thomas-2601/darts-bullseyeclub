# Erzeugt docs/SIMULATION-STAERKE-0.14.0.md und docs/SIMULATION-DUELL-0.14.0.md aus den Rohzeilen (JSONL).
import json, math, collections, sys
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'

def load(files):
    out = []
    for f in files:
        for l in open(f, encoding='utf8'):
            if l.strip(): out.append(json.loads(l))
    return out

def pool(rows, keyf):
    g = collections.OrderedDict()
    for r in rows:
        k = keyf(r)
        a = g.setdefault(k, dict(completed=0, darts=0, pl=0, sP=0, sD=0, sP2=0, sD2=0, sPD=0, f9=0, f9n=0, cos=0, coa=0, busts=0, visits=0, legdarts=0, seeds=set(), strata=collections.defaultdict(lambda: [0, 0]), strongerWins=0, aborted=0))
        for f in ['completed', 'pl', 'sP', 'sD', 'sP2', 'sD2', 'sPD', 'busts', 'visits', 'legdarts', 'strongerWins', 'aborted']:
            a[f] += r.get(f, r.get({'legdarts': 'legDartsSum', 'busts': 'busts'}.get(f, f), 0)) if f not in ('legdarts',) else r['legDartsSum']
        a['f9'] += r['f9Pts']; a['f9n'] += r['f9N']; a['cos'] += r['checkouts']; a['coa'] += r['coAttempts']
        a['seeds'].add(r['seed'])
        for s, v in r['strata'].items(): a['strata'][s][0] += v[0]; a['strata'][s][1] += v[1]
    return g

def ci(a):
    R = 3 * a['sP'] / a['sD']; k = R / 3; n = a['pl']
    ss = a['sP2'] - 2 * k * a['sPD'] + k * k * a['sD2']
    se = 3 * math.sqrt(ss / (n - 1) / n) / (a['sD'] / n)
    return R, R - 1.96 * se, R + 1.96 * se

# ---- Simulation (gleiche Ziele) auf Validierungs-Seeds
val = load([f'{ROOT}/out/s014/val-sim-{m}.jsonl' for m in (301, 501, 701, 901)])
g = pool(val, lambda r: (r['mode'], r['target']))
lines = ['# Simulation Stärke v2 – Validierung (0.14.0-interim)', '',
 'Seeds 201 und 202 (unabhängig von der Kalibrierung, Entwicklungs-Seeds 101 und 102), je 2000 Legs pro Ziel und Modus.',
 'Ø 3-Dart = 3 × gutgeschriebene Punkte / tatsächliche Darts (beide Spieler, Bust-Darts eingeschlossen). 95-%-KI nach Delta-Methode auf Spieler-Legs.',
 'Kalibrierung aktiv (strength-calibration-table.js). Anwurf fest je Leg: leg % 2 (Objekt {policy:"fixed", first}).', '',
 '| Modus | Ziel | Ø 3-Dart | 95-%-KI | Abweichung | Legs |', '|---|---|---|---|---|---|']
worst = []
for (m, t), a in g.items():
    R, lo, hi = ci(a)
    lines.append(f'| {m} | {t} | {R:.3f} | {lo:.2f} – {hi:.2f} | {R - t:+.2f} | {a["completed"]} |')
    worst.append((abs(R - t), m, t))
worst.sort(reverse=True)
lines += ['', f'Größte Abweichung: {worst[0][1]} / Ziel {worst[0][2]} mit {worst[0][0]:.2f} Punkten. Grenze ±3: ' + ('eingehalten in allen Zeilen.' if worst[0][0] <= 3 else 'NICHT eingehalten.'), '']
lines += ['## Rohsicht (Entwicklungs-Seeds, ohne Kalibrierung)', '', 'Datei: out/s014/dev-raw-<modus>.jsonl (Seeds 101, 102, je 1000 Legs). Die Kalibrierung ist daraus abgeleitet (tools/out-calibration-014.json).', '']
open(f'{ROOT}/docs/SIMULATION-STAERKE-0.14.0.md', 'w', encoding='utf8').write('\n'.join(lines) + '\n')

# ---- Duelle (2×2-Schichtung)
du = load([f'{ROOT}/out/s014/val-duel-{m}.jsonl' for m in (301, 501, 701, 901)])
gd = pool(du, lambda r: (r['mode'], r['offset']))
L = ['# Direktduelle – 2×2-Schichtung (0.14.0-interim)', '',
 'Stärkerer Computer auf Ziel t+d gegen t. Sitz des Stärkeren wechselt je Leg, Anwurf unabhängig davon. Validierungs-Seeds 201 und 202, 2000 Legs je Basis und Modus.',
 'Anwurfvorteil: Siegquote des stärkeren Spielers, wenn er beginnt, gegenüber wenn nicht. Sitzeffekt: Siegquote auf Sitz 0 gegenüber Sitz 1 (je Plan).', '',
 '| Modus | Abstand | Stärkerer gewinnt | Sitz 0 / Sitz 1 | Beginnt / beginnt nicht | Legs gesamt (alle Basen) |', '|---|---|---|---|---|---|']
for (m, d), a in gd.items():
    s = a['strata']
    n = a['completed']
    share = a['strongerWins'] / n
    seat0 = (s['0-0'][1] + s['0-1'][1]) / (s['0-0'][0] + s['0-1'][0])
    seat1 = (s['1-0'][1] + s['1-1'][1]) / (s['1-0'][0] + s['1-1'][0])
    st_on = (s['0-1'][1] + s['1-1'][1]) / (s['0-1'][0] + s['1-1'][0])
    st_off = (s['0-0'][1] + s['1-0'][1]) / (s['0-0'][0] + s['1-0'][0])
    L.append(f'| {m} | +{d} | {share:.3f} | {seat0:.3f} / {seat1:.3f} | {st_on:.3f} / {st_off:.3f} | {n} |')
open(f'{ROOT}/docs/SIMULATION-DUELL-0.14.0.md', 'w', encoding='utf8').write('\n'.join(L) + '\n')
print('ok', len(lines), len(L))

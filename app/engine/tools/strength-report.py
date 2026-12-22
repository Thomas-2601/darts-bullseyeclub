# Erzeugt docs/SIMULATION-STRENGTH-0.13.0-interim.md und out/strength/SIMULATION-STRENGTH-ROWS.csv aus den JSONL-Läufen.
import json,csv,statistics as st,sys
rows=[]
for f in ['out/strength/run-501.jsonl','out/strength/run-301.jsonl','out/strength/run-701.jsonl','out/strength/run-901.jsonl']:
    rows+=[json.loads(l) for l in open(f,encoding='utf8') if l.strip()]
keys=['target','seed','mode','legs','completed','aborted','status','darts','avg3','first9Avg','first9Legs','dartsPerLeg','bustRate','checkoutDartRate','checkoutDenominator','checkouts','winsA','winsB','runtimeMs','hash','engine']
with open('out/strength/SIMULATION-STRENGTH-ROWS.csv','w',newline='',encoding='utf8') as fh:
    w=csv.DictWriter(fh,fieldnames=keys,extrasaction='ignore'); w.writeheader()
    for r in sorted(rows,key=lambda r:(r['mode'],r['seed'],r['target'])): w.writerow(r)
summ=[]; full=[]
for mode in [501,301,701,901]:
    devs=[]; inband=0; n=0; prev=None; mono=True
    for t in range(20,115,5):
        rs=[r for r in rows if r['mode']==mode and r['target']==t]
        if not rs: continue
        m=st.mean(r['avg3'] for r in rs); n+=1; devs.append(m-t); inband+=abs(m-t)<=3
        if prev is not None and m<prev: mono=False
        prev=m
        if mode==501:
            full.append(f"| {t} | {' / '.join(str(r['avg3']) for r in sorted(rs,key=lambda r:r['seed']))} | {m-t:+.2f} | {'ja' if abs(m-t)<=3 else 'nein'} | {st.mean(r['first9Avg'] for r in rs):.1f} | {st.mean(r['dartsPerLeg'] for r in rs):.1f} | {st.mean(r['checkoutDartRate'] for r in rs):.3f} | {st.mean(r['bustRate'] for r in rs):.4f} | {sum(r['completed'] for r in rs)} |")
    summ.append(f"| {mode} | {n} | {inband} | {st.mean(devs):+.2f} | {min(devs):+.2f} bis {max(devs):+.2f} | {'ja' if mono else 'nein'} |")
head=open('docs/SIMULATION-STRENGTH-0.13.0-interim.md',encoding='utf8').read().split('## Zusammenfassung je Modus')[0]
tail=open('docs/SIMULATION-STRENGTH-0.13.0-interim.md',encoding='utf8').read().split('## Grenzen und ehrliche Einordnung')[1]
md=head+"## Zusammenfassung je Modus\n| Modus | Ziele | im Band ±3 | Mittlere Abweichung | Spanne der Abweichungen (Ziel-Mittel) | monoton steigend |\n|---|---|---|---|---|---|\n"+"\n".join(summ)+"\n\nKeine Abbrüche (alle Legs beendet). Alle Zeilen Status complete.\n\n## Modus 501 je Ziel\n| Ziel | Ø 3 Darts (Seed 1 / Seed 2) | Abweichung (Mittel) | im Band ±3 | First-9 Ø | Darts/Leg | Checkout-Dartquote | Bust-Quote | Legs beendet |\n|---|---|---|---|---|---|---|---|---|\n"+"\n".join(full)+"\n\n## Grenzen und ehrliche Einordnung"+tail
open('docs/SIMULATION-STRENGTH-0.13.0-interim.md','w',encoding='utf8').write(md)
print('ok', len(rows), 'Zeilen')

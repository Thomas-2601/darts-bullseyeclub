# Reproduzieren (0.14.0-interim)

Voraussetzung: Node 22, Python 3. Im Engine-Ordner ausführen.

```
npm test                                                         # Engine-Suite, erwartet 542/542
MODES=301,501,701,901 LEGS=1000 node tools/strength-calibrate-014.mjs
node tools/strength-sim-014.mjs --design sim  --mode 501 --seeds 201,202 --legs 2000 --targets 20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100,105,110 --calib on --out out/s014/val-sim-501.jsonl
node tools/strength-sim-014.mjs --design duel --mode 501 --seeds 201,202 --legs 2000 --targets 20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100 --offsets 0,5,10 --calib on --out out/s014/val-duel-501.jsonl
python3 tools/build-report-014.py .                              # schreibt docs/SIMULATION-*-0.14.0.md
```

Ergebnisse sind nur mit dem Engine-Hash im Schlüssel vergleichbar.

// Gemeinsame Simulationsroutine (0.14.0). Eine Zeile = eine Konfiguration (design, mode, target, offset, seed, legs).
// Rohsummen je Spieler-Leg (Punkte P, Darts D, P², D², P·D) erlauben Konfidenzintervalle des gewichteten Verhältnisses
// 3·ΣP/ΣD über die Delta-Methode. Anwurf: {policy:'fixed', first} (keine Zahlen).
import { createMatch } from '../../src/engine/x01.js';
import { playBotMatch } from '../../src/engine/bot.js';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const SRC = new URL('../../src/engine/', import.meta.url).pathname;
export function engineHash() {
  const h = createHash('sha256');
  for (const f of readdirSync(SRC).filter((f) => f.endsWith('.js')).sort()) h.update(f + readFileSync(join(SRC, f)));
  return h.digest('hex').slice(0, 16);
}
export const ENGINE = 'engine 0.14.0-dev / strength v2';

export function runRow({ design, mode, target, offset = 0, seed, legs, maxDarts = 5000, calib = 'on', eHash = null, seedKey = null, style = null }) {
  // seedKey: Schlüssel für die Match-Seeds. Standard: Ziel. Kalibrierung nutzt einen festen Schlüssel (gemeinsame Zufallszahlen).
  const st = {
    completed: 0, aborted: 0, darts: 0, points: 0, seatWins: [0, 0], seatDarts: [0, 0], seatPoints: [0, 0],
    pl: 0, sP: 0, sD: 0, sP2: 0, sD2: 0, sPD: 0,
    f9Pts: 0, f9N: 0, f9Partial: 0, visits: 0, busts: 0, finishOpp: 0, coAttempts: 0, checkouts: 0,
    hits: { S: 0, D: 0, T: 0, SB: 0, DB: 0, Miss: 0 }, legDartsSum: 0,
    strata: { '0-0': [0, 0], '0-1': [0, 0], '1-0': [0, 0], '1-1': [0, 0] }, strongerWins: 0,
  };
  for (let leg = 1; leg <= legs; leg++) {
    let strongerSeat = 0, starter, t = [target, target];
    if (design === 'sim') starter = leg % 2;
    else { strongerSeat = leg % 2; starter = Math.floor(leg / 2) % 2; t = [0, 1].map((s) => (s === strongerSeat ? target + offset : target)); }
    const m = createMatch({
      mode, start: 'straight', end: 'double',
      players: [0, 1].map((s) => ({ name: `CPU${s}`, bot: 5, strength: style ? { version: 3, target: t[s], seed, style } : { version: 2, target: t[s], seed } })),
      seed: (seed * 1000003 + leg * 7919 + Math.round((seedKey ?? target) * 31) + offset * 977) >>> 0,
      starter: { policy: 'fixed', first: starter },
      keepHistory: false,
    });
    if (!playBotMatch(m, maxDarts)) { st.aborted++; continue; }
    st.completed++;
    st.legDartsSum += m.log.length;
    const pD = [0, 0], pP = [0, 0];
    for (const d of m.log) {
      st.darts++; st.points += d.creditedPoints;
      st.seatDarts[d.player]++; st.seatPoints[d.player] += d.creditedPoints;
      pD[d.player]++; pP[d.player] += d.creditedPoints;
      if (d.dartNo === 1) { st.visits++; if (d.remainingBefore <= 170) st.finishOpp++; }
      if (d.bust) st.busts++;
      if (d.remainingBefore <= 170 && d.aim && d.aim.mult === 2) st.coAttempts++;
      if (d.checkout) st.checkouts++;
      const h = d.hit;
      if (h.num === 0) st.hits.Miss++;
      else if (h.num === 25) st.hits[h.mult === 2 ? 'DB' : 'SB']++;
      else st.hits[h.mult === 1 ? 'S' : h.mult === 2 ? 'D' : 'T']++;
    }
    for (let s = 0; s < 2; s++) {
      if (pD[s] === 0) continue;
      st.pl++; st.sP += pP[s]; st.sD += pD[s]; st.sP2 += pP[s] ** 2; st.sD2 += pD[s] ** 2; st.sPD += pP[s] * pD[s];
      if (pD[s] >= 9) {
        st.f9Pts += m.log.filter((d) => d.player === s).slice(0, 9).reduce((a, d) => a + d.creditedPoints, 0);
        st.f9N++;
      } else st.f9Partial++;
    }
    if (m.winner === 0 || m.winner === 1) st.seatWins[m.winner]++;
    if (design === 'duel') {
      const won = m.winner === strongerSeat ? 1 : 0;
      st.strongerWins += won;
      const sk = `${strongerSeat}-${starter}`;
      st.strata[sk][0]++; st.strata[sk][1] += won;
    }
  }
  return {
    design, mode, target, offset, seed, legs, calib, style: style ?? null, version: style ? 3 : 2, engine: ENGINE, engineHash: eHash ?? engineHash(),
    starterPolicy: design === 'sim' ? 'fixed: leg%2' : 'fixed: floor(leg/2)%2; Sitz des Stärkeren = leg%2',
    key: `${design}|${mode}|${target}|${offset}|${seed}|${legs}|calib=${calib}|${style ?? 'v2'}|${seedKey ?? 'T'}|${eHash ?? engineHash()}`,
    ...st, status: st.aborted ? 'partial' : 'complete',
  };
}

// Kennzahlen aus Rohsummen. Verhältnis R = 3ΣP/ΣD; Standardfehler über Delta-Methode.
export function metrics(r) {
  const R = r.sD ? (3 * r.sP) / r.sD : null;
  let ci = null;
  if (R !== null && r.pl > 1) {
    const dBar = r.sD / r.pl;
    // Σ(P − (R/3)·D)² = ΣP² − 2(R/3)ΣPD + (R/3)²ΣD², Varianz je Leg; Standardfehler von R = 3·sqrt(var/n)/D̄
    const k = R / 3;
    const ss = r.sP2 - 2 * k * r.sPD + k * k * r.sD2;
    const varLeg = ss / (r.pl - 1);
    const se = 3 * Math.sqrt(varLeg / r.pl) / dBar;
    ci = [R - 1.96 * se, R + 1.96 * se];
  }
  return {
    avg3: R,
    ci,
    first9: r.f9N ? r.f9Pts / (3 * r.f9N) : null,
    doubleQuote: r.coAttempts ? r.checkouts / r.coAttempts : null,
    bustRate: r.visits ? r.busts / r.visits : null,
    dartsPerLeg: r.completed ? r.legDartsSum / r.completed : null,
  };
}

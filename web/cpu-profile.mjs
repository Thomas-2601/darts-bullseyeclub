// 0.19.0 P1: Leistungsprofil für den Computergegner. Nutzt ausschließlich vorhandene Auswertung
// (modules/src/performance.mjs: performancePeriods) und die gemessene Stärke aus engine/src/engine/strength.js.
// Das Ziel entspricht dem 3-Dart-Average; alle Angaben sind gemessen, nichts wird geschätzt.
import { performancePeriods } from '../modules/src/performance.mjs';
import { maxTargetForStyle } from '../engine/src/engine/strength-calibration.js';

export const MIN_SAMPLE = Object.freeze({ matches: 3, darts: 90, days: 2 });
export const STRENGTH_RANGE = Object.freeze({ min: 20, max: 110 });
export const PERIODS = Object.freeze([7, 30, 90]);

const clamp = (v) => Math.min(STRENGTH_RANGE.max, Math.max(STRENGTH_RANGE.min, v));

// Eine Auswertungsperiode in ein Profil übersetzen. Ohne Mindeststichprobe kein Zielwert.
export function periodProfile(period) {
  const mt = period.current.metrics;
  const matches = mt.matches.value ?? 0;
  const darts = mt.knownDarts.value ?? 0;
  const activeDays = mt.activeDays.value ?? 0;
  const average = mt.average3.value;
  const enough = matches >= MIN_SAMPLE.matches && darts >= MIN_SAMPLE.darts && activeDays >= MIN_SAMPLE.days && average != null;
  return {
    days: period.days,
    matches, darts, activeDays,
    enough,
    average: enough ? average : null,
    first9: mt.first9.value ?? null,
    checkoutPct: mt.checkoutPct.value ?? null,
    consistency: mt.fullVisitSD.value ?? null,
    averageChange: period.delta.average3 ?? null,
    adjustment: goalAdjustment({ enough, consistency: mt.fullVisitSD.value ?? null, averageChange: period.delta.average3 ?? null }),
    target: enough ? Number(clamp(average + goalAdjustment({ enough, consistency: mt.fullVisitSD.value ?? null, averageChange: period.delta.average3 ?? null }).points).toFixed(1)) : null,
    reason: enough
      ? `Ø ${average.toFixed(1)} aus ${darts} Darts an ${activeDays} Tagen (${matches} Matches).`
      : `Zu wenige Daten: mindestens ${MIN_SAMPLE.matches} Matches, ${MIN_SAMPLE.darts} Darts und ${MIN_SAMPLE.days} Tage nötig (vorhanden: ${matches} Matches, ${darts} Darts, ${activeDays} Tage).`,
  };
}

// Profile für 7, 30 und 90 Tage aus den Leg-Daten des Spielers.
export function cpuProfiles(legs, { playerId, asOf, mode = 501, outRule = 'double' } = {}) {
  return performancePeriods(legs, { playerId, asOf, mode, outRule }, [...PERIODS]).map(periodProfile);
}

// 0.26.0 AP02: defensive Anpassung des Ziels um Form und Konstanz. Begrenzt auf −2 bis +1 Punkte.
// Nur mit ausreichender Stichprobe. Heuristisch, nicht kalibriert; die Gründe werden mitgeliefert.
export const ADJUST_LIMITS = Object.freeze({ min: -2, max: 1 });
export function goalAdjustment(p) {
  if (!p || !p.enough) return { points: 0, reasons: ['Keine Anpassung: zu wenig Daten.'] };
  let points = 0;
  const reasons = [];
  if (p.consistency != null && p.consistency > 40) { points -= 1; reasons.push('Starke Schwankung zwischen den Aufnahmen: −1.'); }
  if (p.averageChange != null && p.averageChange >= 3) { points += 1; reasons.push('Form steigend (+3 oder mehr): +1.'); }
  if (p.averageChange != null && p.averageChange <= -3) { points -= 1; reasons.push('Form fallend (−3 oder weniger): −1.'); }
  points = Math.min(ADJUST_LIMITS.max, Math.max(ADJUST_LIMITS.min, points));
  if (points === 0 && reasons.length === 0) reasons.push('Keine Anpassung: Form und Konstanz unauffällig.');
  return { points, reasons };
}

// Voreinstellungen zum eigenen Profil. Alle Werte innerhalb des Stärkebereichs.
export function opponentPresets(target) {
  if (target == null) return null;
  return {
    equal: clamp(target),
    plus5: clamp(target + 5),
    plus10: clamp(target + 10),
    training: clamp(target - 15),
  };
}

// Zielwert einer gewählten Voreinstellung. Ohne Vorgabe (null) bleibt die Empfehlung unverändert.
export function presetTarget(preset, target) {
  if (!preset) return null;
  const p = opponentPresets(target);
  if (!p || !Object.hasOwn(p,preset)) throw new Error('Voreinstellung unbekannt oder ohne Profil: ' + preset);
  return p[preset];
}

// Ist ein Ziel mit einem Stil im Modus erreichbar? Liefert eine verständliche Erklärung.
export function reachability(target, style, mode = 501) {
  const mx = maxTargetForStyle(mode, style);
  if (mx === null) return { ok: false, max: null, text: 'Dieser Stil ist für diesen Modus noch nicht kalibriert.' };
  if (target > mx) return { ok: false, max: mx, text: `Ziel ${target} ist mit diesem Stil nicht erreichbar. Höchstwert: ${mx}.` };
  return { ok: true, max: mx, text: `Ziel ${target} ist mit diesem Stil erreichbar (Höchstwert ${mx}).` };
}

// Glättung des Ziels über mehrere Partien hinweg. Ohne Vorgänger gilt das Ziel direkt, danach höchstens ±5 je Partie.
export function nextCpuTarget(previousTarget, goal) {
  if (goal == null) return previousTarget ?? null;
  if (previousTarget == null) return Number(clamp(goal).toFixed(1));
  return adaptTarget(previousTarget, goal, 5);
}

// Adaptive Anpassung nur zwischen Partien: aus dem letzten abgeschlossenen Stand einen neuen Zielwert ableiten.
// Begrenzt auf ±5 je Partie, damit sich das Ziel nicht sprunghaft verändert.
export function adaptTarget(previousTarget, measuredTarget, maxStep = 5) {
  if (measuredTarget == null) return previousTarget;
  const step = Math.max(-maxStep, Math.min(maxStep, measuredTarget - previousTarget));
  return Number(clamp(previousTarget + step).toFixed(1));
}

// R4: Scope smoothing to the stable profile, preset and calibration style.
// Old global smoothing data is deliberately ignored; it cannot safely be assigned.
export function adaptiveKey(playerId,preset,style=''){
 if(typeof playerId!=='string'||!playerId||!['equal','plus5','plus10','training'].includes(preset)||typeof style!=='string')throw Error('Ungültige CPU-Vorgabe');
 return JSON.stringify([playerId,preset,style]);
}
// modell 4: räumlicher Computergegner, in jedem Stil von 20 bis 110 abgestimmt.
export function profileTarget(db,profile,preset,style='',{modell=null}={}){
 const key=adaptiveKey(db.profile.id,preset,style);
 if(profile?.target==null)throw Error('Für diese Voreinstellung fehlen Messdaten (mindestens 3 Matches, 90 Darts, 2 Tage in 30 Tagen).');
 const goal=presetTarget(preset,profile.target),previous=db.cpuAdaptiveByProfile?.[key];
 const target=nextCpuTarget(Number.isFinite(previous)&&previous>=20&&previous<=110?previous:null,goal);
 const availability=modell===4?{ok:true,max:110,text:'Der Computer spielt auf Average '+target.toFixed(1).replace('.',',')+'.'}:style?reachability(target,style):{ok:true,max:110,text:'Ziel '+target+' ist mit klassischer Stärke erreichbar.'};
 return {key,goal,target,...availability};
}
export function rememberCompletedTarget(db,a){
 if(!a.cpuPreset)return db;
 const style=a.options.strength?.version===4?a.options.players[1].type:a.options.strength?.style??'',target=a.options.strength?.target;
 if(a.fixture||!Number.isFinite(target)||target<20||target>110||a.playerIds[0]!==db.profile.id||a.playerIds[1]!=='cpu-strength')throw Error('Ungültiges abgeschlossenes CPU-Sparring');
 const key=adaptiveKey(a.playerIds[0],a.cpuPreset,style);
 return {...db,cpuAdaptiveByProfile:{...db.cpuAdaptiveByProfile,[key]:target}};
}

// Math for cardiac arrest, shock, oxygen and anaphylaxis (domain rs). Pure, no React.
import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round((v + Number.EPSILON) * k) / k; };

/** Seeded random numbers in [0, 1). */
export function rand(seed: number) {
  let s = ((Math.imul((Math.floor(Math.abs(seed)) >>> 0) + 1, 2654435761) >>> 0) % 2147483646) + 1;
  return () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; };
}
export function shuffle(n: number, seed: number) {
  const a = Array.from({ length: n }, (_, i) => i); const r = rand(seed);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ───────────── doses */
/** Epinephrine IM for anaphylaxis: 0.01 mg/kg of 1 mg/mL, max 0.5 mg adult, 0.3 mg child. */
export function imEpi(kg: number, adult: boolean) {
  const raw = clamp(kg, 1, 300) * 0.01; const cap = adult ? 0.5 : 0.3; const mg = round(Math.min(raw, cap), 2);
  return { mg, ml: mg, capped: raw > cap };
}
/** Epinephrine IV/IO in arrest: 0.01 mg/kg, max 1 mg; adults 1 mg. Volume at 0.1 mg/mL. */
export function arrestEpi(kg: number, adult: boolean) {
  const mg = adult ? 1 : round(Math.min(clamp(kg, 0.5, 300) * 0.01, 1), 3);
  return { mg, ml: round(mg * 10, 2) };
}
/** Joules for shock number n (1, 2, 3...). Children 2, then 4 J/kg, later 4 to 10 J/kg, never above the adult dose. */
export function shockEnergy(kg: number, n: number, adultMax = 200) {
  const w = clamp(kg, 1, 300); const per = n <= 1 ? 2 : 4;
  return { per, joules: round(Math.min(w * per, adultMax)), top: round(Math.min(w * 10, adultMax)) };
}
export function amiodarone(kg: number, n: number, adult: boolean) {
  const cap = n <= 1 ? 300 : 150;
  return adult ? cap : round(Math.min(clamp(kg, 1, 300) * 5, cap));
}
/** Pump rate in mL/h. Dose in mcg/kg/min (kg given) or mcg/min (kg = 1); concentration in mcg/mL. */
export const dripRate = (dose: number, kg: number, mcgPerMl: number) => (clamp(dose, 0, 1e6) * clamp(kg, 0.5, 400) * 60) / clamp(mcgPerMl, 0.01, 1e6);
export const map = (sbp: number, dbp: number) => (sbp + 2 * dbp) / 3;
/** ROX index: (SpO2 / FiO2) / respiratory rate. SpO2 in percent, FiO2 as a fraction. */
export const rox = (spo2: number, fio2: number, rr: number) => clamp(spo2, 1, 100) / clamp(fio2, 0.21, 1) / clamp(rr, 4, 120);
/** Lowest acceptable systolic pressure by age in years (used by WAO and children's hospitals). */
export const lowSystolic = (years: number) => (years < 1 ? 70 : years < 10 ? 70 + 2 * Math.floor(years) : 90);
/** High-flow start for children (Queensland): L/min. */
export const childFlow = (kg: number) => (kg <= 15 ? Math.min(30, 2 * clamp(kg, 1, 15)) : kg <= 30 ? 35 : kg <= 50 ? 40 : 50);

/* ───────────── oxygen devices: a mixing model */
export type Device = 'nasal' | 'simple' | 'venturi' | 'reservoir' | 'hfnc';
export const EFFORT = [
  { name: 'Calm', rr: 14, vt: 500, peak: 25 },
  { name: 'Working hard', rr: 28, vt: 550, peak: 45 },
  { name: 'Severe distress', rr: 38, vt: 600, peak: 65 },
];
/** Liters of room air pulled in per liter of oxygen to reach a fraction F. */
export const airPerO2 = (F: number) => (1 - clamp(F, 0.22, 1)) / (clamp(F, 0.22, 1) - 0.21);
/** Delivered fraction for a device, flow (L/min), set fraction (Venturi, high flow) and effort 0..2.
 *  Peak flow the device cannot supply is made up with room air. The reservoir bag fills between breaths, so minute volume decides. */
export function delivered(dev: Device, flow: number, set: number, effort: number) {
  const e = EFFORT[clamp(Math.round(effort), 0, 2)]; const f = clamp(flow, 0, 80); const mv = (e.rr * e.vt) / 1000;
  let fio2 = 0.21; let supply = f;
  if (dev === 'nasal') fio2 = 0.21 + 0.79 * Math.min(1, f / e.peak);
  else if (dev === 'simple') { supply = f + 2; fio2 = Math.min(0.55, 0.21 + 0.79 * Math.min(1, supply / e.peak)); }
  else if (dev === 'reservoir') { supply = Math.min(e.peak, e.peak * 0.88 * Math.min(1, f / mv)); fio2 = 0.21 + (0.79 * supply) / e.peak; }
  else if (dev === 'venturi') { supply = f * (1 + airPerO2(set)); fio2 = 0.21 + (set - 0.21) * Math.min(1, supply / e.peak); }
  else { fio2 = 0.21 + (clamp(set, 0.21, 1) - 0.21) * Math.min(1, f / e.peak); }
  return { fio2: clamp(fio2, 0.21, 1), supply, air: Math.max(0, e.peak - supply), peak: e.peak, mv };
}

/* ───────────── bag and mask model */
export type Who = 'infant' | 'child' | 'adult';
export const BVM: Record<Who, { kg: number; angle: [number, number]; rate: [number, number]; name: string }> = {
  infant: { kg: 6, angle: [0, 12], rate: [20, 30], name: 'Infant, 6 kg' },
  child: { kg: 20, angle: [8, 25], rate: [20, 30], name: 'Child, 20 kg' },
  adult: { kg: 70, angle: [22, 42], rate: [10, 10], name: 'Adult, 70 kg' },
};
export function bagMask(i: { who: Who; angle: number; mlkg: number; time: number; rate: number; hands: 1 | 2; oral: boolean }) {
  const b = BVM[i.who]; const [lo, hi] = b.angle;
  const off = i.angle < lo ? lo - i.angle : i.angle > hi ? i.angle - hi : 0;
  const open = clamp(Math.exp(-((off / 14) ** 2)) * (i.oral ? 1 : 0.88), 0.08, 1);
  const seal = i.hands === 2 ? 0.95 : 0.7;
  const time = clamp(i.time, 0.3, 2);
  const pressure = clamp(i.mlkg * 1.35 + ((i.mlkg / time) * 0.75) / open, 1, 60);
  const lung = i.mlkg * seal * (0.25 + 0.75 * open);
  const stomach = clamp((pressure - 18) / 25, 0, 1);
  const good = lung * (1 - 0.5 * stomach);
  const need = i.who === 'adult' ? 60 : 125; // mL/kg/min of delivered breath that holds CO2 near 40 in this model
  const co2 = clamp((40 * need) / Math.max(5, good * clamp(i.rate, 1, 60)), 12, 90);
  return { open, seal, pressure, lung: good, stomach, co2, ml: round(good * b.kg), off };
}

/* ───────────── the circulation as tank, pump and pipes */
export interface Circ { vol: number; squeeze: number; hr: number; svr: number; block: number }
export function circulation(c: Circ) {
  const svr = clamp(c.svr, 200, 4000), sq = clamp(c.squeeze, 0.05, 2), hr = clamp(c.hr, 20, 260), block = clamp(c.block, 0, 0.95);
  const fill = clamp(c.vol - 0.12 * (1 - svr / 1100), 0.05, 2) * (1 - block);
  const stretch = (1.6 * fill ** 2.2) / (fill ** 2.2 + 0.6);
  const time = hr <= 120 ? 1 : clamp(1 - (hr - 120) * 0.0075, 0.12, 1);
  const sv = 70 * sq * stretch * time;
  const co = (hr * sv) / 1000;
  const cvp = clamp((5 * fill) / Math.max(0.35, sq) + 16 * block, 0, 30);
  const mapV = clamp((co * svr) / 80 + cvp, 5, 180);
  const pp = clamp(sv * 0.6 * (svr < 800 ? 1.15 : 1), 4, 90);
  return { sv, co, map: mapV, sbp: mapV + (2 * pp) / 3, dbp: mapV - pp / 3, cvp, fill };
}

/* ───────────── compressions: pressure that feeds the heart (percent of the best possible) */
export function cprPressure(i: { rate: number; depth: number; lean: number; pause: number }) {
  const d = i.depth <= 5.5 ? clamp((i.depth - 1.5) / 3.5, 0, 1) : clamp(1 - (i.depth - 6) * 0.12, 0.6, 1);
  const r = i.rate < 100 ? clamp(1 - (100 - i.rate) * 0.012, 0.2, 1) : i.rate <= 120 ? 1 : clamp(1 - (i.rate - 120) * 0.012, 0.35, 1);
  const top = 100 * d * r * (1 - 0.6 * clamp(i.lean, 0, 1));
  const p = clamp(i.pause, 0, 60); const pts: [number, number][] = []; let v = 0; let sum = 0;
  // two cycles of 120 s, a pause at the end of each
  for (let t = 0; t <= 240; t++) { const on = t % 120 < 120 - p; v += ((on ? top : 0) - v) / (on ? 9 : 2.5); if (t % 2 === 0) pts.push([t, v]); sum += v; }
  return { top, pts, mean: sum / 241, fraction: (120 - p) / 120 };
}

/* ───────────── a code, second by second */
export type Rhythm = 'vf' | 'pvt' | 'pea' | 'asystole' | 'rosc';
export interface CodeCase { id: string; title: string; who: 'adult' | 'child' | 'infant'; kg: number; story: string; first: Rhythm; need: number; cause: string; hint: string; breath: boolean }
export interface CodeEvent { t: number; what: string; kind: 'cpr' | 'pause' | 'shock' | 'drug' | 'cause' | 'rosc' | 'bad' }
export interface Code {
  t: number; on: boolean; onSince: number; offSince: number; handsOn: number; longest: number; press: number; fuel: number; rhythm: Rhythm;
  shocks: { t: number; j: number; ok: boolean }[]; epi: number[]; anti: number[]; swaps: number[]; breaths: number | null; fixed: number | null; airway: number | null; bad: number; log: CodeEvent[]; done: boolean;
}
export const newCode = (c: CodeCase): Code => ({ t: 0, on: false, onSince: 0, offSince: 0, handsOn: 0, longest: 0, press: 0, fuel: 0, rhythm: c.first, shocks: [], epi: [], anti: [], swaps: [], breaths: null, fixed: null, airway: null, bad: 0, log: [], done: false });
const tired = (s: Code) => { const last = Math.max(s.onSince, s.swaps[s.swaps.length - 1] ?? 0); return clamp(1 - Math.max(0, s.t - last - 120) / 400, 0.6, 1); };
export const shockable = (r: Rhythm) => r === 'vf' || r === 'pvt';
/** Advance to time t (seconds). */
export function codeTick(s0: Code, c: CodeCase, t: number): Code {
  if (s0.done || t <= s0.t) return s0;
  const s = { ...s0 }; let left = Math.min(60, t - s0.t);
  while (left > 0 && !s.done) {
    const dt = Math.min(1, left); left -= dt; s.t += dt;
    const lastEpi = s.epi[s.epi.length - 1]; const boost = lastEpi !== undefined && s.t - lastEpi < 240 && s.t - lastEpi > 20 ? 8 : 0;
    const air = c.breath && s.breaths === null ? 0.35 : 1;
    const goal = s.on ? (20 + boost) * tired(s) : 0;
    s.press += ((goal - s.press) * dt) / (s.on ? 8 : 2.5);
    if (s.on) s.handsOn += dt; else s.longest = Math.max(s.longest, s.t - s.offSince);
    s.fuel += (s.press / 20) * air * dt;
    if (!shockable(s.rhythm) && s.fixed !== null && s.epi.length > 0 && s.fuel > c.need && s.t - s.fixed > 30) {
      s.rhythm = 'rosc'; s.done = true; s.log = [...s.log, { t: s.t, what: 'Pulse back: ETCO2 jumps', kind: 'rosc' }];
    }
  }
  return s;
}
const fresh = (list: number[], t: number, gap: number) => !list.length || t - list[list.length - 1] >= gap;
export type CodeAct = { a: 'cpr' } | { a: 'pause' } | { a: 'swap' } | { a: 'shock'; j: number } | { a: 'epi' } | { a: 'anti' } | { a: 'breath' } | { a: 'airway' } | { a: 'cause'; id: string } | { a: 'stop' };
export function codeAct(s: Code, c: CodeCase, x: CodeAct): Code {
  if (s.done) return s;
  const add = (what: string, kind: CodeEvent['kind'], more: Partial<Code> = {}): Code => ({ ...s, ...more, log: [...s.log, { t: s.t, what, kind }] });
  switch (x.a) {
    case 'cpr': return s.on ? s : add('Compressions on', 'cpr', { on: true, onSince: s.t });
    case 'pause': return s.on ? add('Hands off: rhythm check', 'pause', { on: false, offSince: s.t }) : s;
    case 'swap': return add('New compressor', 'cpr', { swaps: [...s.swaps, s.t] });
    case 'breath': return s.breaths === null ? add('Bag and mask breaths with oxygen', 'cpr', { breaths: s.t }) : s;
    case 'airway': return s.airway === null ? add('Capnography on', 'cpr', { airway: s.t }) : s;
    case 'epi': return add(fresh(s.epi, s.t, 170) ? 'Epinephrine' : 'Epinephrine again too soon', fresh(s.epi, s.t, 170) ? 'drug' : 'bad', { epi: [...s.epi, s.t], bad: s.bad + (fresh(s.epi, s.t, 170) ? 0 : 1) });
    case 'anti': return shockable(s.rhythm) || s.shocks.length ? add('Amiodarone', 'drug', { anti: [...s.anti, s.t] }) : add('Amiodarone with no shockable rhythm', 'bad', { bad: s.bad + 1 });
    case 'cause': return x.id === c.cause ? (s.fixed === null ? add('Cause found and treated', 'cause', { fixed: s.t }) : s) : add('Treated a cause that was not there', 'bad', { bad: s.bad + 1 });
    case 'stop': return add('You stopped the run', 'bad', { done: true });
    default: {
      if (!shockable(s.rhythm)) return add('Shock into a rhythm that does not take shocks', 'bad', { shocks: [...s.shocks, { t: s.t, j: x.j, ok: false }], bad: s.bad + 1 });
      const n = s.shocks.length + 1; const per = x.j / c.kg; const enough = c.who === 'adult' ? x.j >= 120 : per >= (n === 1 ? 1.8 : 3.6) && per <= 10.2;
      const works = enough && s.fuel > c.need && n >= 3 && s.epi.length > 0;
      const base = { shocks: [...s.shocks, { t: s.t, j: x.j, ok: enough }], bad: s.bad + (enough ? 0 : 1) };
      if (works) return { ...s, ...base, rhythm: 'rosc', done: true, log: [...s.log, { t: s.t, what: `Shock ${n}: ${x.j} J`, kind: 'shock' }, { t: s.t, what: 'Organized rhythm with a pulse', kind: 'rosc' }] };
      return add(`Shock ${n}: ${x.j} J${enough ? '' : ' (wrong energy)'}`, enough ? 'shock' : 'bad', base);
    }
  }
}
export interface Mark { ok: boolean; what: string; why: string }
export function codeGrade(s: Code, c: CodeCase): Mark[] {
  const T = Math.max(1, s.t); const frac = s.handsOn / T; const kid = c.who !== 'adult'; const out: Mark[] = [];
  const mm = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  out.push({ ok: frac >= 0.6, what: `Hands on the chest ${Math.round(frac * 100)}% of the time`, why: 'AHA 2025 sets at least 60% for adults; strong teams pass 80%. No number is set for children.' });
  out.push({ ok: s.longest <= 10, what: `Longest pause ${Math.round(s.longest)} s`, why: 'Keep each pause within 10 seconds. The pressure that feeds the heart is lost in seconds and takes much longer to rebuild.' });
  if (shockable(c.first)) {
    const f = s.shocks[0]?.t; out.push({ ok: f !== undefined && f <= 90, what: f === undefined ? 'No shock given' : `First shock at ${mm(f)}`, why: 'A shockable rhythm gets the shock as soon as the pads are on.' });
    out.push({ ok: s.shocks.length > 0 && s.shocks.every((x) => x.ok), what: s.shocks.length ? `Energy: ${s.shocks.map((x) => x.j).join(', ')} J` : 'No energy to grade', why: kid ? 'Children: 2 J/kg, then 4 J/kg, later 4 J/kg or more, up to 10 J/kg or the adult dose.' : 'Biphasic: what the maker says, for example 120 to 200 J; the maximum if you do not know.' });
    const e = s.epi[0]; const second = s.shocks[1]?.t; const early = e !== undefined && (s.shocks.length === 0 || e < s.shocks[0].t);
    out.push({ ok: e !== undefined && !early && second !== undefined && e >= second - 1, what: e === undefined ? 'No epinephrine' : `First epinephrine at ${mm(e)}`, why: 'In a shockable rhythm it follows failed shocks: the algorithm places it after shock 2.' });
    if (s.shocks.length >= 3 || s.anti.length) { const third = s.shocks[2]?.t; out.push({ ok: s.anti.length > 0 ? third !== undefined && s.anti[0] >= third - 1 : s.rhythm === 'rosc', what: s.anti.length ? `Amiodarone at ${mm(s.anti[0])}` : 'No amiodarone', why: 'Amiodarone or lidocaine comes after shock 3 fails. It may raise survival a little; the evidence is weak (COR 2b).' }); }
  } else {
    const e = s.epi[0]; out.push({ ok: e !== undefined && e <= 180, what: e === undefined ? 'No epinephrine' : `First epinephrine at ${mm(e)}`, why: kid ? 'In children with a rhythm that does not take shocks, each minute of delay went with a 5% relative fall in survival.' : 'In asystole and PEA give it as soon as you can.' });
    out.push({ ok: s.shocks.length === 0, what: s.shocks.length ? 'A shock was given' : 'No needless shock', why: 'PEA and asystole have nothing for a shock to reset. It only costs hands-on time.' });
    out.push({ ok: s.fixed !== null, what: s.fixed === null ? 'Cause not treated' : `Cause treated at ${mm(s.fixed)}`, why: 'PEA rarely returns to a pulse until the cause is gone.' });
  }
  if (c.breath) out.push({ ok: s.breaths !== null && s.breaths <= 60, what: s.breaths === null ? 'No breaths given' : `First breaths at ${mm(s.breaths)}`, why: 'This arrest began with low oxygen. Compressions without breaths move blood that carries none.' });
  const gaps = s.epi.slice(1).map((x, i) => x - s.epi[i]); if (gaps.length) out.push({ ok: gaps.every((g) => g >= 170 && g <= 310), what: `Gap between epinephrine doses ${gaps.map((g) => mm(g)).join(', ')}`, why: 'Every 3 to 5 minutes.' });
  if (T > 150) { const pts = [0, ...s.swaps, T]; const long = Math.max(...pts.slice(1).map((x, i) => x - pts[i])); out.push({ ok: long <= 150, what: `Longest turn at compressions ${mm(long)}`, why: 'Change the compressor every 2 minutes, or sooner if tired. Depth fades before the person notices.' }); }
  return out;
}

/* ───────────── support ladder: one patient under each kind of support, minute by minute */
export type Support = 'nasal' | 'reservoir' | 'hfnc' | 'cpap' | 'bilevel';
export interface LadderState { rr: number; spo2: number; co2: number; work: number; fio2: number }
export interface LadderCase { id: string; start: LadderState; goal: Record<Support, LadderState>; tau: number; tires: number }
/** One minute step toward the state this support would reach. work above 70 for long tires the patient: rate falls and CO2 climbs. */
export function ladderStep(s: LadderState & { fatigue: number }, c: LadderCase, sup: Support, dt = 1) {
  const g = c.goal[sup]; const k = 1 - Math.exp(-dt / c.tau); const mix = (a: number, b: number) => a + (b - a) * k;
  const work = clamp(mix(s.work, g.work), 0, 100);
  const fatigue = clamp(s.fatigue + (work > 60 ? ((work - 60) / 40) * c.tires * dt : -0.6 * dt), 0, 100);
  const slump = Math.max(0, fatigue - 50) / 50;
  return { work, fatigue, fio2: g.fio2, rr: clamp(mix(s.rr, g.rr * (1 - 0.5 * slump)), 6, 90), spo2: clamp(mix(s.spo2, g.spo2 - 12 * slump), 50, 100), co2: clamp(mix(s.co2, g.co2 + 45 * slump), 20, 130) };
}
export const roxCut = (hours: number) => (hours < 6 ? 2.85 : hours < 12 ? 3.47 : 3.85);

/* ───────────── epinephrine after an IM dose: a rise over minutes, then a slow fall (teaching curve, peak at 8 min) */
export const imEffect = (min: number) => (min <= 0 ? 0 : min < 8 ? (min / 8) * Math.exp(1 - min / 8) : Math.exp(-(min - 8) / 25));
export interface AnaVital { hr: number; sbp: number; spo2: number; rr: number }
export function anaphylaxisAt(t: number, doses: number[], o: { hit: number; response: number; drip: number | null; fluid: number[]; flat: boolean; dripK?: number }) {
  const ill = o.hit * clamp(0.72 + t / 40, 0.72, 1.15);
  const im = doses.reduce((a, d) => a + imEffect(t - d), 0) * o.response;
  const inf = o.drip !== null && t > o.drip ? 0.95 * (o.dripK ?? 1) * (1 - Math.exp(-(t - o.drip) / 2.5)) : 0;
  const fl = o.fluid.reduce((a, d) => a + (t > d ? 0.09 * (1 - Math.exp(-(t - d) / 4)) : 0), 0);
  const bad = clamp(ill - im * 0.75 - inf - fl + (o.flat ? 0 : 0.18), 0, 1.2);
  return { bad, hr: 82 + 58 * clamp(bad, 0, 1), sbp: 122 - 66 * clamp(bad, 0, 1.1), spo2: 98 - 14 * clamp(bad, 0, 1), rr: 16 + 18 * clamp(bad, 0, 1) };
}

/* ───────────── hours to watch after anaphylaxis */
export interface StayIn { severe: boolean; doses: number; past: boolean; asthma: boolean; slow: boolean; night: boolean; remote: boolean; late: boolean; kit: boolean; adult: boolean }
export function stay(i: StayIn) {
  const us: string[] = []; if (i.severe) us.push('severe reaction'); if (i.doses > 1) us.push('more than one dose of epinephrine');
  const usHours = us.length ? 6 : 1;
  const u12: string[] = []; if (i.doses > 2) u12.push('more than 2 doses'); if (i.asthma) u12.push('severe asthma or severe breathing trouble'); if (i.slow) u12.push('allergen may still be absorbed'); if (i.night) u12.push('came at night or could not raise the alarm'); if (i.remote) u12.push('emergency care is hard to reach');
  const u6: string[] = []; if (i.doses === 2) u6.push('2 doses needed'); if (i.past) u6.push('biphasic reaction before');
  const no2: string[] = []; if (i.late) no2.push('epinephrine came more than 30 minutes after onset'); if (!i.kit) no2.push('no 2 devices with training'); if (!i.adult) no2.push('nobody to stay with them');
  const ukHours = u12.length ? 12 : u6.length || no2.length ? 6 : 2;
  return { usHours, usWhy: us, ukHours, ukWhy: u12.length ? u12 : u6.length ? u6 : no2 };
}

export const TESTS: SelfTest[] = [
  ['rs IM epinephrine 18 kg child mg', imEpi(18, false).mg, 0.18, 0.001],
  ['rs IM epinephrine 45 kg child capped', imEpi(45, false).mg, 0.3, 0.001],
  ['rs IM epinephrine 80 kg adult capped', imEpi(80, true).mg, 0.5, 0.001],
  ['rs arrest epinephrine 14 kg mL at 0.1 mg/mL', arrestEpi(14, false).ml, 1.4, 0.001],
  ['rs shock 1 at 22 kg', shockEnergy(22, 1).joules, 44, 0.01],
  ['rs shock 2 at 22 kg', shockEnergy(22, 2).joules, 88, 0.01],
  ['rs shock 3 at 70 kg capped', shockEnergy(70, 3).joules, 200, 0.01],
  ['rs amiodarone 18 kg', amiodarone(18, 1, false), 90, 0.01],
  ['rs drip 0.1 mcg/kg/min 80 kg 16 mcg/mL', dripRate(0.1, 80, 16), 30, 0.001],
  ['rs drip 10 mcg/min 16 mcg/mL', dripRate(10, 1, 16), 37.5, 0.001],
  ['rs MAP 90/60', map(90, 60), 70, 0.001],
  ['rs ROX 92% on 0.5 at 30', rox(92, 0.5, 30), 6.133, 0.01],
  ['rs air per L of oxygen at 40%', airPerO2(0.4), 3.158, 0.01],
  ['rs 24% Venturi at 2 L total flow', delivered('venturi', 2, 0.24, 0).supply, 52.67, 0.05],
  ['rs circulation at rest MAP', circulation({ vol: 1, squeeze: 1, hr: 75, svr: 1100, block: 0 }).map, 77.2, 0.3],
  ['rs low systolic age 4', lowSystolic(4), 78, 0.01],
];

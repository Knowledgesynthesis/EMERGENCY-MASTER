import type { SelfTest } from './types';

// Environment math. "Teaching model" marks curves drawn to follow published rates or rules between the points that were read.
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
export function stream(seed: number) { let a = Math.imul((Math.floor(Math.abs(seed)) + 1) | 0, 2654435761) | 0; return () => { a = (a + 1831565813) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pickFrom = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(r() * xs.length))];
export const between = (r: () => number, a: number, b: number) => Math.round(a + r() * (b - a));
export const toF = (c: number) => c * 1.8 + 32;

/* ───────── cooling (ACSM 2023, °C per minute) ───────── */
export type CoolId = 'tub' | 'tarp' | 'towels' | 'fan' | 'packs';
export interface Cool { id: CoolId; name: string; lo: number; hi: number; hue: number; why: string }
export const COOL: Cool[] = [
  { id: 'tub', name: 'Ice tub', lo: 0.13, hi: 0.35, hue: 205, why: 'Water touches all the skin and carries heat off about as fast as blood can bring it. Stir, or a warm layer forms.' },
  { id: 'tarp', name: 'Tarp', lo: 0.14, hi: 0.17, hue: 175, why: 'Six people lift the edges, ice water sloshes round the patient. Works with no tub.' },
  { id: 'towels', name: 'Wet towels', lo: 0.11, hi: 0.16, hue: 262, why: 'Soaked in ice water, over as much skin as possible, changed before they turn warm.' },
  { id: 'fan', name: 'Spray, fan', lo: 0.03, hi: 0.17, hue: 38, why: 'Evaporation does the work. Humid air stops it.' },
  { id: 'packs', name: 'Ice packs', lo: 0.02, hi: 0.05, hue: 350, why: 'Tiny contact area. The source gives no rate and says never alone; the line is drawn below the acceptable 0.08.' },
];
/** quality 0 (poor) to 100 (best); humid air keeps the fan at the low third of its range */
export const coolRate = (c: Cool, quality: number, humid: boolean) => c.lo + (c.hi - c.lo) * (clamp(quality, 0, 100) / 100) * (c.id === 'fan' && humid ? 0.33 : 1);
export const coolMinutes = (from: number, to: number, rate: number) => (from <= to || rate <= 0 ? 0 : (from - to) / rate);
export const coolTemp = (from: number, rate: number, t: number, delay: number, stop = 39) => Math.max(Math.min(from, stop), from - rate * Math.max(0, t - delay));

/* ───────── cold ───────── */
export type ColdStage = 'none' | 'mild' | 'moderate' | 'severe';
export const coldStage = (t: number): ColdStage => (t >= 35 ? 'none' : t >= 32 ? 'mild' : t >= 28 ? 'moderate' : 'severe');
type Pt = readonly [number, number];
export function lerp(pts: readonly Pt[], x: number) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + ((d - b) * (x - a)) / (c - a); }
  return pts[pts.length - 1][1];
}
/** Teaching model: pulse, pressure, breathing by core temperature. */
export const coldVitals = (t: number) => ({
  hr: Math.round(lerp([[20, 14], [24, 24], [28, 40], [32, 62], [34, 104], [35.5, 96], [37, 78]], t)),
  sbp: Math.round(lerp([[20, 48], [24, 62], [28, 82], [32, 106], [35, 142], [37, 124]], t)),
  rr: Math.round(lerp([[20, 3], [24, 5], [28, 8], [32, 13], [35, 22], [37, 15]], t)),
  shiver: lerp([[30, 0], [32, 0.4], [34, 1], [36, 0.7], [36.8, 0]], t),
  j: lerp([[20, 0.85], [28, 0.6], [32.2, 0.25], [33.5, 0]], t),
});
export interface ArrestRule { epi: string; shock: string; tone: 'stop' | 'warn' | 'ok' }
export const arrestRule = (t: number): ArrestRule => (t < 30
  ? { epi: 'None yet: hold until 30 °C', shock: 'UK: up to 3, then wait for 30 °C. Wilderness Society: 1, then wait', tone: 'stop' }
  : t < 35 ? { epi: 'Every 6 to 10 minutes', shock: 'As usual', tone: 'warn' } : { epi: 'Every 3 to 5 minutes', shock: 'As usual', tone: 'ok' });

/** HOPE: survival after bypass rewarming in hypothermic arrest. potassium in mmol/L, CPR in minutes. */
export function hope(p: { male: boolean; asphyxia: boolean; age: number; k: number; cpr: number; temp: number }) {
  const s = 2.44 - 1.55 * Number(p.male) - 1.95 * Number(p.asphyxia) - 0.0191 * p.age - 2.07 * Math.log2(Math.max(0.5, p.k)) - 0.573 * Math.log2(Math.max(1, p.cpr)) + 0.937 * p.temp - 0.0247 * p.temp ** 2;
  return 1 / (1 + Math.exp(-s));
}
export interface Rewarm { id: string; name: string; rate: number; hue: number; invasive: 0 | 1 | 2 }
/** °C per hour, middle of the published range. */
export const REWARM: Rewarm[] = [
  { id: 'air', name: 'Warm air, blankets', rate: 1, hue: 150, invasive: 0 },
  { id: 'oxygen', name: '+ warm wet oxygen', rate: 1.75, hue: 200, invasive: 0 },
  { id: 'peri', name: 'Peritoneal lavage', rate: 2, hue: 262, invasive: 1 },
  { id: 'chest', name: 'Open chest lavage', rate: 8, hue: 38, invasive: 2 },
  { id: 'ecls', name: 'Bypass machine', rate: 5, hue: 350, invasive: 2 },
];
export const warmHours = (from: number, to: number, rate: number) => (from >= to || rate <= 0 ? 0 : (to - from) / rate);

/* ───────── water ───────── */
export type Lungs = 'clear' | 'some' | 'edema';
export function drownGrade(p: { lungs: Lungs; low: boolean; breathing: boolean; pulse: boolean }): 1 | 2 | 3 | 4 | 5 | 6 {
  if (!p.breathing) return p.pulse ? 5 : 6;
  if (p.lungs === 'edema') return p.low ? 4 : 3;
  return p.lungs === 'some' ? 2 : 1;
}
/** Shenoi score: one point for each normal item; 4 or 5 suggests safe discharge at 8 hours. */
export const submersionScore = (p: { mind: boolean; rate: boolean; easy: boolean; noSupport: boolean; pressure: boolean }) => [p.mind, p.rate, p.easy, p.noSupport, p.pressure].filter(Boolean).length;
/** Absolute pressure in atmospheres at a depth of sea water (m). */
export const ata = (m: number) => 1 + clamp(m, 0, 300) / 10;
/** Boyle: volume at depth b of a gas that filled v at depth a. */
export const boyle = (v: number, a: number, b: number) => (v * ata(a)) / ata(b);
export const dcsBy = (h: number) => lerp([[0, 0], [1, 50], [6, 90], [24, 98], [48, 100]], clamp(h, 0, 48));
export type DiveKind = 'single' | 'repeat' | 'deco';
export const FLY: Record<DiveKind, { h: number; text: string }> = { single: { h: 12, text: '12 hours' }, repeat: { h: 18, text: '18 hours' }, deco: { h: 24, text: '24 to 48 hours' } };

/* ───────── altitude ───────── */
export interface NightFlag { jump: boolean; first: boolean; rest: boolean; gain: number }
/** nights[0] is home. Flags follow the CDC rules: first bed above 2,750 m from below 1,200 m; more than 500 m a night above 3,000 m; no extra night after 1,000 m of gain. */
export function climbFlags(nights: number[]): NightFlag[] {
  let since = 0;
  return nights.map((alt, i) => {
    if (i === 0) return { jump: false, first: false, rest: false, gain: 0 };
    const prev = nights[i - 1]; const gain = alt - prev;
    const above = Math.max(0, alt - Math.max(prev, 3000));
    if (gain <= 0) since = 0; else since += above;
    return { gain, first: prev < 1200 && alt > 2750, jump: above > 500, rest: gain > 0 && since > 1000 };
  });
}
export type Risk = 'low' | 'moderate' | 'high';
export function climbRisk(nights: number[], history: 'none' | 'ams' | 'edema'): Risk {
  const f = climbFlags(nights); const top = nights.length ? Math.max(...nights) : 0;
  const firstBed = nights[1] ?? 0;
  if (history === 'edema' && top > 2500) return 'high';
  if ((nights[0] ?? 0) < 1200 && firstBed > 3400) return 'high';
  const bad = f.filter((x) => x.jump || x.rest).length;
  if (bad >= 2 || (history === 'ams' && firstBed > 2750)) return 'high';
  if (bad === 1 || f.some((x) => x.first) || (history === 'ams' && top > 2750)) return 'moderate';
  return 'low';
}
export const acetPrevent = (kg: number, child: boolean) => (child ? Math.min(125, round(1.25 * kg, 0)) : kg > 100 ? 250 : 125);
export const acetTreat = (kg: number, child: boolean) => (child ? Math.min(250, round(2.5 * kg, 0)) : 250);
export const dexaChild = (kg: number) => Math.min(4, round(0.15 * kg, 1));

/* ───────── snake ───────── */
export type Bite = 'dry' | 'minimal' | 'moderate' | 'severe';
export type Product = 'fab' | 'fab2';
export const PRODUCT: Record<Product, { name: string; first: number; shock: number; repeat: number }> = { fab: { name: 'CroFab', first: 5, shock: 10, repeat: 5 }, fab2: { name: 'Anavip', first: 10, shock: 10, repeat: 10 } };
export interface Dose { t: number; vials: number }
export interface SnakePoint { t: number; edge: number; plt: number; fib: number; free: number }
const B: Record<Bite, { need: number; rate: number; plt: number; fib: number }> = { dry: { need: 0, rate: 0, plt: 0, fib: 0 }, minimal: { need: 0, rate: 2.2, plt: 0, fib: 0 }, moderate: { need: 5, rate: 5, plt: 14, fib: 22 }, severe: { need: 14, rate: 9, plt: 34, fib: 46 } };
/** Teaching model, step 0.1 h. Vials run in over one hour. Ten F(ab')2 vials count like five Fab vials. */
export function snakeSim(bite: Bite, product: Product, doses: Dose[], tEnd: number): SnakePoint[] {
  const b = B[bite]; const out: SnakePoint[] = []; let edge = bite === 'dry' ? 0 : 3, plt = 240, fib = 310, controlAt = -1;
  const w = product === 'fab' ? 1 : 0.5; const n = Math.round(clamp(tEnd, 0, 36) * 10);
  for (let i = 0; i <= n; i++) {
    const t = i / 10;
    const eff = doses.reduce((s, d) => s + d.vials * w * clamp(t - d.t, 0, 1), 0);
    let free = b.need === 0 ? (bite === 'minimal' && t < 3 ? 1 - t / 3 : 0) : clamp(1 - eff / b.need, 0, 1);
    if (b.need > 0 && free <= 0.001 && controlAt < 0) controlAt = t;
    if (controlAt >= 0) {
      const upkeep = doses.filter((d) => d.t > controlAt).length;
      if (product === 'fab' && b.need > 0 && t - controlAt > 9 && upkeep < 2) free = 0.3; else free = 0;
    }
    out.push({ t, edge: round(edge, 1), plt: Math.round(plt), fib: Math.round(fib), free: round(free, 2) });
    edge = Math.min(62, edge + b.rate * free * 0.1 * (edge > 40 ? 0.5 : 1) * (controlAt >= 0 ? 0.2 : 1));
    if (free > 0) { plt = Math.max(18, plt - b.plt * free * 0.1); fib = Math.max(45, fib - b.fib * free * 0.1); } else { plt = Math.min(245, plt + 0.9); fib = Math.min(320, fib + 1.4); }
  }
  return out;
}
export const vialTotal = (product: Product, rounds: number, shockFirst: boolean, upkeep: number) => {
  const p = PRODUCT[product]; if (rounds < 1) return 0;
  return (shockFirst ? p.shock : p.first) + (rounds - 1) * p.repeat + (product === 'fab' ? 2 : 4) * upkeep;
};

/* ───────── carbon monoxide ───────── */
export type O2Mode = 'air' | 'mask' | 'chamber';
export const HALF: Record<O2Mode, number> = { air: 300, mask: 85, chamber: 20 };
export const washout = (c0: number, minutes: number, half: number) => c0 * 0.5 ** (Math.max(0, minutes) / half);
export const minutesTo = (c0: number, target: number, half: number) => (c0 <= target || target <= 0 ? 0 : half * Math.log2(c0 / target));
/** Level at a time after leaving the source: room air until the mask, then the mask, then (if used) one 90-minute chamber session. */
export function coLevel(c0: number, t: number, maskAt: number, chamberAt: number | null) {
  let c = c0, at = 0; const run = (to: number, half: number) => { const e = Math.max(at, Math.min(t, to)); c = washout(c, e - at, half); at = e; };
  run(maskAt, HALF.air);
  if (chamberAt !== null) { const s = Math.max(maskAt, chamberAt); run(s, HALF.mask); run(s + 90, HALF.chamber); }
  run(1e6, HALF.mask);
  return c;
}
/** What the wall oximeter shows: carbon monoxide hemoglobin counts as oxygenated. */
export const shownSat = (cohb: number) => Math.round(clamp(98 + cohb * 0.02, 0, 99));
export const trueSat = (cohb: number) => Math.round(clamp(98 - cohb, 0, 100));

/* ───────── current ───────── */
export type CurrentPath = 'handhand' | 'handfoot' | 'footfoot' | 'mouth' | 'strike';
export interface CurrentIn { volts: number; path: CurrentPath; blackout: boolean; chest: boolean; ecg: boolean; urine: boolean; pregnant: boolean }
export interface CurrentOut { high: boolean; watch: boolean; center: boolean; home: boolean; why: string[] }
export function currentPlan(p: CurrentIn): CurrentOut {
  const strike = p.path === 'strike'; const high = !strike && p.volts >= 1000; const why: string[] = [];
  if (strike) why.push('Lightning: a burn center referral reason by itself');
  if (high) why.push('1,000 volts or more: deep burns along the path');
  if (p.blackout) why.push('Loss of consciousness');
  if (p.chest) why.push('Chest pain');
  if (p.ecg) why.push('Abnormal ECG');
  if (p.urine) why.push('Dark urine or a tight limb: muscle is dying');
  if (p.pregnant) why.push('Pregnant: the fetus needs its own check');
  if (p.path === 'mouth') why.push('Lip burn: the artery can bleed in 5 to 10 days');
  const watch = high || p.blackout || p.chest || p.ecg || p.urine;
  const center = high || strike || p.urine || p.path === 'mouth';
  return { high, watch, center, home: !watch && !strike && !p.pregnant, why };
}

export const TESTS: SelfTest[] = [
  ['ev: 32% falls to 8% on the mask in two half-lives', minutesTo(32, 8, 85), 170, 0.01],
  ['ev: 40% after 5 hours of room air', washout(40, 300, 300), 20, 0.001],
  ['ev: mask 85 min then chamber 20 min leaves a quarter', coLevel(40, 105, 0, 85), 10, 0.001],
  ['ev: lungs of 6 L at 10 m become 12 L at the surface', boyle(6, 10, 0), 12, 1e-9],
  ['ev: 41.5 to 39 at 0.2 a minute', coolMinutes(41.5, 39, 0.2), 12.5, 1e-9],
  ['ev: tub, best technique, 41 °C at 10 min', coolTemp(41, 0.1, 10, 0), 40, 1e-9],
  ['ev: Fab 5 + 5 + three upkeep doses of 2', vialTotal('fab', 2, false, 3), 16, 0],
  ['ev: F(ab)2 two rounds', vialTotal('fab2', 2, false, 0), 20, 0],
  ['ev: HOPE, woman 30, K 4, 60 min, 24 °C, no asphyxia', hope({ male: false, asphyxia: false, age: 30, k: 4, cpr: 60, temp: 24 }), 0.931, 0.002],
  ['ev: HOPE, man 60, asphyxia, K 8, 120 min, 20 °C', hope({ male: true, asphyxia: true, age: 60, k: 8, cpr: 120, temp: 20 }), 0.029, 0.002],
  ['ev: acetazolamide to prevent, child 20 kg', acetPrevent(20, true), 25, 0],
  ['ev: dexamethasone cap in a 40 kg child', dexaChild(40), 4, 0],
  ['ev: froth with low pressure is grade 4', drownGrade({ lungs: 'edema', low: true, breathing: true, pulse: true }), 4, 0],
  ['ev: 26 to 32 °C at 2 °C an hour', warmHours(26, 32, 2), 3, 0],
];

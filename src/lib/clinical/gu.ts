import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

const fin = (v: number, d = 0) => (Number.isFinite(v) ? v : d);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, fin(v, lo)));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(fin(v) * k) / k; };
const pickOf = <T,>(R: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];
const between = (R: () => number, lo: number, hi: number, d = 0) => round(lo + (hi - lo) * R(), d);

/* ───────────── stones ───────────── */
export type Place = 'upper' | 'mid' | 'lower' | 'uvj';
/** Jendeberg 2017: passage within 20 weeks by width; upper limit of each bin in mm. */
export const WIDTH_BINS = [{ to: 2.5, l: '<2.5', p: 98 }, { to: 3.5, l: '2.5-3.4', p: 98 }, { to: 4.5, l: '3.5-4.4', p: 81 }, { to: 5.5, l: '4.5-5.4', p: 65 }, { to: 6.5, l: '5.5-6.4', p: 33 }, { to: 99, l: '≥6.5', p: 9 }];
export const widthBin = (mm: number) => { const i = WIDTH_BINS.findIndex((b) => clamp(mm, 0, 50) < b.to); return i < 0 ? WIDTH_BINS.length - 1 : i; };
export const PLACE_PASS: Record<Place, { wk4: number; wk20: number }> = { upper: { wk4: 52, wk20: 55 }, mid: { wk4: 62, wk20: 78 }, lower: { wk4: 84, wk20: 92 }, uvj: { wk4: 91, wk20: 94 } };
export interface StoneIn { mm: number; place: Place; fever: boolean; single: boolean; pain: boolean; preg: boolean; child: boolean }
export type StonePlan = 'drain' | 'urology' | 'preg' | 'big' | 'met' | 'watch';
export function stonePlan(s: StoneIn): StonePlan {
  if (s.fever) return 'drain';
  if (s.single || s.pain) return 'urology';
  if (s.preg) return 'preg';
  if (s.mm > 10) return 'big';
  if (s.mm >= 5 && (s.place === 'lower' || s.place === 'uvj')) return 'met';
  return 'watch';
}
/** Drawing aid only: 0 none, 1 mild, 2 moderate, 3 marked. */
export const hydro = (mm: number, place: Place) => Math.round(clamp((mm - 1.5) / 2.6 + (place === 'upper' ? 0.3 : 0), 0, 3));

export interface StoneScoreIn { male: boolean; time: 'lt6' | '6to24' | 'gt24'; nonBlack: boolean; nausea: 'none' | 'nausea' | 'vomit'; blood: boolean }
export const stoneScore = (s: StoneScoreIn) => (s.male ? 2 : 0) + (s.time === 'lt6' ? 3 : s.time === '6to24' ? 1 : 0) + (s.nonBlack ? 3 : 0) + (s.nausea === 'vomit' ? 2 : s.nausea === 'nausea' ? 1 : 0) + (s.blood ? 3 : 0);
export const stoneBand = (n: number) => (n <= 5 ? { id: 'low', first: 9.2, wide: 13.5, other: 5.8 } : n <= 9 ? { id: 'moderate', first: 51.3, wide: 32.2, other: 7.6 } : { id: 'high', first: 88.6, wide: 72.7, other: 1.2 });

/* ───────────── urine infection in a febrile child ───────────── */
export interface UtiIn { months: number; girl: boolean; circ: boolean; temp: number; days: number; source: boolean; before: boolean; supra: boolean; kg: number; ill: boolean; bagPos: boolean | null }
/** Published rate in febrile children, percent. null = no rate for that group in the open text. */
export function utiBase(months: number, girl: boolean, circ: boolean): number | null {
  if (girl) return months < 3 ? 7.5 : months < 6 ? 5.7 : months < 12 ? 8.3 : 2.1;
  if (months < 3) return circ ? 2.4 : 20.1;
  if (months < 6) return 3.3;
  return months < 12 && !circ ? 7.3 : null;
}
/** One finding only, the strongest, because the findings overlap. */
export function utiLr(s: Pick<UtiIn, 'temp' | 'days' | 'source' | 'before' | 'supra'>): { lr: number; why: string } {
  const c: { lr: number; why: string }[] = [];
  if (s.supra) c.push({ lr: 4.4, why: 'suprapubic tenderness' });
  if (s.temp > 39 && s.days > 2 && !s.source) c.push({ lr: 4.0, why: 'over 39 °C for more than 48 hours with no source' });
  if (s.temp > 40) c.push({ lr: 3.2, why: 'over 40 °C' });
  if (s.before) c.push({ lr: 2.3, why: 'an earlier urine infection' });
  if (c.length) return c.sort((a, b) => b.lr - a.lr)[0];
  if (s.temp < 39 && s.source) return { lr: 0.37, why: 'under 39 °C with another clear source' };
  return { lr: 1, why: 'nothing that moves the odds' };
}
export const postTest = (pct: number, lr: number) => { const p = clamp(pct, 0, 99.9) / 100; const o = (p / (1 - p)) * Math.max(0, fin(lr, 1)); return round((o / (1 + o)) * 100, 1); };
/** Cephalexin: 100 mg/kg/day with fever, 50 without, in 4 doses, up to 4,000 mg a day. */
export function cephalexin(kg: number, fever: boolean) { const day = Math.min(4000, clamp(kg, 1, 150) * (fever ? 100 : 50)); return { day: round(day), dose: round(day / 4), ml: round(day / 4 / 50, 1) }; }
export const ceftriaxone = (kg: number) => Math.min(1000, round(clamp(kg, 1, 150) * 50));

/* ───────────── testicle ───────────── */
export const SALVAGE = [{ from: 0, to: 6, p: 97.2 }, { from: 6, to: 12, p: 79.3 }, { from: 12, to: 18, p: 61.3 }, { from: 18, to: 24, p: 42.5 }, { from: 24, to: 48, p: 24.4 }, { from: 48, to: 72, p: 7.4 }];
export const salvage = (h: number) => (SALVAGE.find((b) => clamp(h, 0, 400) <= b.to) ?? SALVAGE[SALVAGE.length - 1]).p;
/** Teaching model: veins close before the artery. Percent open at a twist in degrees (either way). */
export function cordFlow(deg: number) { const d = Math.abs(fin(deg)); return { vein: Math.round(100 * clamp(1 - (d - 60) / 240, 0, 1)), artery: Math.round(100 * clamp(1 - (d - 180) / 360, 0, 1)) }; }
export interface TwistIn { swelling: boolean; hard: boolean; noReflex: boolean; nausea: boolean; high: boolean }
export const twist = (s: TwistIn) => (s.swelling ? 2 : 0) + (s.hard ? 2 : 0) + (s.noReflex ? 1 : 0) + (s.nausea ? 1 : 0) + (s.high ? 1 : 0);
export const twistBand = (n: number): 'low' | 'mid' | 'high' => (n >= 5 ? 'high' : n >= 3 ? 'mid' : 'low');
/** A new torsion: positive = twisted toward the midline (two thirds), negative = outward. */
export function makeTwist(seed: number) { const R = rng(seed * 13 + 5); const medial = R() < 0.67; const deg = pickOf(R, [180, 360, 360, 540, 540, 720]); return { deg: medial ? deg : -deg, side: (R() < 0.52 ? 'left' : 'right') as 'left' | 'right', hours: between(R, 1, 20), age: Math.round(clamp(12 + R() * 7, 12, 18)) }; }

export const SCROT = ['torsion', 'appendix', 'epididymitis', 'hernia', 'fournier', 'newborn'] as const;
export type ScrotDx = (typeof SCROT)[number];
export interface ScrotCase { dx: ScrotDx; age: string; hours: string; pain: string; vomit: boolean; reflex: 'present' | 'absent' | 'cannot tell'; look: string; feel: string; temp: number; urine: string; flow: 'none' | 'low' | 'normal' | 'high' }
export function makeScrot(seed: number): ScrotCase {
  const R = rng(seed * 31 + 7); const dx = pickOf(R, SCROT); const y = (a: number, b: number) => `${between(R, a, b)} years`;
  if (dx === 'torsion') return { dx, age: y(11, 24), hours: `${between(R, 1, 14)} h`, pain: pickOf(R, ['sudden, woke him from sleep', 'sudden, during sports', 'sudden; a week ago the same pain went away by itself']), vomit: R() < 0.8, reflex: 'absent', look: pickOf(R, ['one side high, lying sideways', 'swollen and high']), feel: 'hard, tender all over', temp: 36.9, urine: 'clear', flow: R() < 0.75 ? 'none' : 'low' };
  if (dx === 'appendix') return { dx, age: y(6, 12), hours: `${between(R, 14, 60)} h`, pain: 'built up over a day', vomit: false, reflex: 'present', look: pickOf(R, ['a small dark dot through the skin at the top', 'mild swelling at the top']), feel: 'one sore pea at the upper pole, the rest soft', temp: 37, urine: 'clear', flow: 'high' };
  if (dx === 'epididymitis') return { dx, age: y(18, 58), hours: `${between(R, 2, 5)} days`, pain: 'crept up, burning when he passes urine', vomit: false, reflex: 'present', look: 'swollen, warm', feel: 'cord behind the testicle thick and tender', temp: between(R, 37.8, 38.8, 1), urine: 'white cells', flow: 'high' };
  if (dx === 'hernia') return { dx, age: `${between(R, 1, 9)} months`, hours: `${between(R, 2, 8)} h`, pain: 'cries when touched, will not feed', vomit: true, reflex: 'cannot tell', look: 'firm sausage from the groin down into the scrotum', feel: 'cannot get above the lump; testicle soft below it', temp: 37.2, urine: 'clear', flow: 'normal' };
  if (dx === 'fournier') return { dx, age: y(49, 74), hours: `${between(R, 1, 3)} days`, pain: 'far worse than the skin looks; diabetes', vomit: false, reflex: 'cannot tell', look: 'dusky patches, tight skin, foul smell', feel: 'crackles under the finger', temp: between(R, 38.4, 39.4, 1), urine: 'glucose', flow: 'normal' };
  return { dx, age: `${between(R, 1, 3)} days`, hours: 'since birth', pain: 'none; feeds well', vomit: false, reflex: 'absent', look: 'one side swollen and dark', feel: 'hard, fixed, not tender', temp: 36.9, urine: 'clear', flow: 'none' };
}

/* ───────────── early pregnancy ───────────── */
/** Slowest 1% of normal pregnancies: rise in 48 hours. */
export const minRise = (h0: number) => (h0 < 1500 ? 0.49 : h0 <= 3000 ? 0.4 : 0.33);
const FALL: [number, number][] = [[250, 0.35], [500, 0.38], [1000, 0.42], [2000, 0.46], [3000, 0.48], [5000, 0.5]];
/** Slowest 5% of resolving losses: fall in 48 hours. */
export function minFall(h0: number) {
  const x = clamp(h0, 250, 5000);
  for (let i = 1; i < FALL.length; i++) if (x <= FALL[i][0]) { const [a, fa] = FALL[i - 1], [b, fb] = FALL[i]; return fa + ((x - a) / (b - a)) * (fb - fa); }
  return 0.5;
}
/** Same speed carried to another interval (compound). */
export const scaleTo = (frac48: number, hours: number) => (1 + frac48) ** (clamp(hours, 1, 400) / 48) - 1;
export type Trend = 'rise' | 'slow' | 'flat' | 'fall';
export function hcgTrend(h0: number, h1: number, hours: number) {
  const a = Math.max(1, fin(h0, 1)), b = Math.max(0, fin(h1)); const change = b / a - 1; const up = scaleTo(minRise(a), hours), down = scaleTo(-minFall(a), hours);
  const trend: Trend = change >= up ? 'rise' : change <= down ? 'fall' : change > 0.1 ? 'slow' : 'flat';
  return { change, up, down, trend };
}
export const SCANS = ['iup', 'probable', 'empty', 'ectopic', 'ruptured', 'lossSure', 'lossMaybe', 'hetero'] as const;
export type ScanDx = (typeof SCANS)[number];
export interface ScanCase { dx: ScanDx; wk: number; hcg: number; hr: number; sbp: number; dbp: number; ivf: boolean; msd: number; crl: number; beat: boolean; side: 1 | -1; seed: number; age: number; story: string }
export function makeScan(seed: number): ScanCase {
  const R = rng(seed * 17 + 3); const dx = pickOf(R, SCANS); const side = R() < 0.5 ? 1 : -1; const age = between(R, 16, 41);
  const base = { dx, seed, age, side: side as 1 | -1, hr: between(R, 72, 94), sbp: between(R, 108, 126), dbp: between(R, 62, 78), ivf: false, msd: 0, crl: 0, beat: false };
  const light = pickOf(R, ['Light bleeding since yesterday', 'Cramps, no bleeding', 'Spotting and a dull ache']);
  if (dx === 'iup') return { ...base, wk: 7, hcg: between(R, 180, 620) * 100, msd: between(R, 20, 28), crl: between(R, 8, 13), beat: true, story: light };
  if (dx === 'probable') return { ...base, wk: 5, hcg: between(R, 14, 42) * 100, msd: between(R, 5, 9), story: light };
  if (dx === 'empty') return { ...base, wk: 5, hcg: between(R, 3, 30) * 100, story: light };
  if (dx === 'ectopic') return { ...base, wk: 6, hcg: between(R, 6, 52) * 100, story: 'Pain on one side, a little blood' };
  if (dx === 'ruptured') return { ...base, wk: 7, hcg: between(R, 4, 90) * 100, hr: between(R, 84, 132), sbp: between(R, 74, 90), dbp: between(R, 40, 52), story: 'Fainted; shoulder pain' };
  if (dx === 'lossSure') return { ...base, wk: 9, hcg: between(R, 90, 300) * 100, msd: between(R, 27, 33), crl: between(R, 8, 12), beat: false, story: 'Bleeding like a period' };
  if (dx === 'lossMaybe') return { ...base, wk: 7, hcg: between(R, 60, 200) * 100, msd: between(R, 16, 23), crl: between(R, 3, 6), beat: false, story: light };
  return { ...base, wk: 7, hcg: between(R, 300, 700) * 100, msd: between(R, 20, 26), crl: between(R, 8, 12), beat: true, ivf: true, story: 'IVF. New pain on one side' };
}

/** The ruptured ectopic: blood in the belly runs until the operating room. Teaching model. */
export type Order = 'test' | 'probe' | 'iv' | 'blood' | 'call' | 'warm' | 'saline' | 'hcg' | 'radiology' | 'mtx';
export const ORDERS: Record<Order, { l: string; min: number; good: boolean; why: string }> = {
  test: { l: 'Pregnancy test', min: 1, good: true, why: 'Two lines on a strip turn a faint into an ectopic.' },
  probe: { l: 'Probe on the right upper belly', min: 1, good: true, why: 'Black fluid between liver and kidney: blood.' },
  iv: { l: 'Two large IVs, crossmatch', min: 2, good: true, why: 'Lines before the veins collapse.' },
  call: { l: 'Call gynecology and the operating room', min: 1, good: true, why: 'The room needs 15 minutes to be ready, so the call comes early.' },
  blood: { l: 'O-negative blood, 1 unit', min: 3, good: true, why: 'Replaces what leaks and carries oxygen.' },
  warm: { l: 'Blankets, warm fluids', min: 1, good: true, why: 'Cold blood does not clot.' },
  saline: { l: 'Two liters of saline', min: 6, good: false, why: 'It thins the clotting factors, and it carries no oxygen.' },
  hcg: { l: 'Wait for the hCG number', min: 30, good: false, why: 'The number cannot exclude or stage an ectopic. She lost 30 minutes.' },
  radiology: { l: 'Formal scan in radiology', min: 25, good: false, why: 'A patient in shock does not leave the room for a picture you already have.' },
  mtx: { l: 'Methotrexate 50 mg/m²', min: 2, good: false, why: 'Barred in shock and rupture. It takes days to work.' },
};
export interface ShockState { t: number; lost: number; given: number; dilute: number; called: number | null; done: Order[]; log: { t: number; o: Order; ok: boolean; note: string }[] }
export const shockStart = (): ShockState => ({ t: 0, lost: 1300, given: 0, dilute: 0, called: null, done: [], log: [] });
export const THEATER_MIN = 15;
export function shockStep(s: ShockState, o: Order): ShockState {
  const d = ORDERS[o]; let ok = d.good; let note = d.why; let { given, dilute, called } = s;
  if (o === 'blood') { if (!s.done.includes('iv')) { ok = false; note = 'No line yet. Place the IVs first.'; } else given += 300; }
  if (o === 'call') { if (!s.done.includes('test')) { ok = false; note = 'They ask: “Is the test positive?” You do not know yet.'; } else called = called ?? s.t + d.min; }
  if (o === 'saline') dilute += 1;
  const t = s.t + d.min;
  return { t, lost: Math.min(3400, s.lost + d.min * 32), given, dilute, called, done: s.done.includes(o) || (!ok && o !== 'saline' && d.good) ? s.done : [...s.done, o], log: [...s.log, { t: s.t, o, ok, note }] };
}
export const shockWait = (s: ShockState, m: number): ShockState => ({ ...s, t: s.t + m, lost: Math.min(3400, s.lost + m * 32) });
export function shockVitals(s: ShockState) {
  const net = clamp((s.lost - s.given * 1 - s.dilute * 250) / 4000, 0, 0.8);
  const sbp = Math.round(clamp(122 - net * 118 - s.dilute * 2, 40, 122)); const hr = Math.round(clamp(74 + Math.max(0, net - 0.22) * 190, 74, 152));
  return { net, v: { hr, sbp, dbp: Math.round(sbp * 0.56), spo2: net > 0.55 ? 91 : 97, rr: Math.round(clamp(16 + net * 34, 16, 40)) }, dead: net >= 0.68 };
}
export const theaterReady = (s: ShockState) => s.called !== null && s.t >= s.called + THEATER_MIN;

/* ───────────── late pregnancy ───────────── */
export type BpDrug = 'labetalol' | 'hydralazine' | 'nifedipine';
export const BP_DRUG: Record<BpDrug, { l: string; route: string; steps: number[]; gap: number; max: number; peak: number; drop: number }> = {
  labetalol: { l: 'Labetalol', route: 'IV', steps: [20, 40, 80, 80, 80], gap: 10, max: 300, peak: 8, drop: 11 },
  hydralazine: { l: 'Hydralazine', route: 'IV', steps: [5, 10, 5], gap: 20, max: 20, peak: 18, drop: 14 },
  nifedipine: { l: 'Nifedipine IR', route: 'by mouth', steps: [10, 20, 20], gap: 20, max: 50, peak: 18, drop: 14 },
};
export interface Dose { drug: BpDrug; mg: number; t: number }
/** Teaching model of the pressure after doses: each step takes hold over its peak time. base = first pressure, resp = 0.7 to 1.2. */
export function bpAt(base: { s: number; d: number }, doses: Dose[], t: number, resp = 1) {
  let k = 0;
  for (const x of doses) { const b = BP_DRUG[x.drug]; if (t > x.t) { const i = b.steps.indexOf(x.mg); k += b.drop * (1 + 0.15 * Math.max(0, i)) * resp * clamp((t - x.t) / b.peak, 0, 1); } }
  const wob = 2 * Math.sin(t / 3.1);
  return { s: Math.round(clamp(base.s - k + wob, 96, 240)), d: Math.round(clamp(base.d - k * 0.58 + wob * 0.6, 56, 150)) };
}
export const severeBp = (s: number, d: number) => s >= 160 || d >= 110;
export type DoseIssue = 'ok' | 'early' | 'max' | 'barred' | 'noiv' | 'soft';
export function doseCheck(drug: BpDrug, doses: Dose[], t: number, o: { asthma: boolean; slow: boolean; iv: boolean }): DoseIssue {
  if (drug === 'labetalol' && (o.asthma || o.slow)) return 'barred';
  if (drug !== 'nifedipine' && !o.iv) return 'noiv';
  const mine = doses.filter((x) => x.drug === drug);
  if (mine.length >= BP_DRUG[drug].steps.length) return 'max';
  const last = doses[doses.length - 1];
  if (last && t - last.t < BP_DRUG[last.drug].gap) return 'early';
  return 'ok';
}
export const nextDose = (drug: BpDrug, doses: Dose[]) => { const n = doses.filter((x) => x.drug === drug).length; const st = BP_DRUG[drug].steps; return st[Math.min(n, st.length - 1)]; };
/** Volume of 50% magnesium sulfate (0.5 g/mL). */
export const mgVolume = (g: number) => round(clamp(g, 0, 10) / 0.5, 1);
export const mgRate = (g: number, min: number) => round(clamp(g, 0, 10) / clamp(min, 1, 120) * 1000);

export interface PreeIn { wk: number; post: boolean; sbp: number; dbp: number; protein: number; plt: number; creat: number; ast: number; ldh: number; head: boolean; eyes: boolean; ruq: boolean; lung: boolean; seizure: boolean }
export const AST_LIMIT = 40;
export type PreeDx = 'none' | 'early' | 'ghtn' | 'ghtnSevere' | 'pre' | 'preSevere' | 'hellp' | 'eclampsia';
export function preeclampsia(p: PreeIn) {
  const htn = p.sbp >= 140 || p.dbp >= 90, sev = severeBp(p.sbp, p.dbp); const organ: string[] = [];
  if (p.plt < 100) organ.push('platelets under 100,000');
  if (p.creat > 1.1) organ.push('creatinine over 1.1');
  if (p.ast > 2 * AST_LIMIT) organ.push('AST over twice the limit');
  if (p.ruq) organ.push('strong upper belly pain'); if (p.head) organ.push('new headache that stays'); if (p.eyes) organ.push('visual disturbance'); if (p.lung) organ.push('fluid in the lungs');
  const hellp = p.plt < 100 && p.ast > 2 * AST_LIMIT && p.ldh >= 600; const prot = p.protein >= 0.3;
  let dx: PreeDx = 'none';
  if (!p.post && p.wk < 20) dx = p.seizure || hellp || htn ? 'early' : 'none';
  else if (p.seizure) dx = 'eclampsia';
  else if (hellp) dx = 'hellp';
  else if (!htn) dx = 'none';
  else if (organ.length || (prot && sev)) dx = 'preSevere';
  else if (prot) dx = 'pre';
  else dx = sev ? 'ghtnSevere' : 'ghtn';
  return { htn, sev, organ, hellp, prot, dx };
}
export const obLoss = (wet: number, dry: number) => Math.max(0, round(fin(wet) - fin(dry)));
/** WHO 2025 trigger. */
export const pphAct = (ml: number, hr: number, sbp: number, dbp: number) => ml >= 500 || (ml >= 300 && (hr > 100 || hr / Math.max(1, sbp) > 1 || sbp < 100 || dbp < 60));
export type NeoAct = 'skin' | 'warm' | 'breaths' | 'fix' | 'compress' | 'epi';
export interface NeoCase { seed: number; stage: number; hr: number; breathing: boolean; tone: boolean; chest: boolean; sec: number; act: NeoAct }
/** A newborn seen at one moment. stage: 0 birth, 1 after drying, 2 after 30 s of breaths, 3 after 60 s of compressions. */
export function makeNeo(seed: number): NeoCase {
  const R = rng(seed * 29 + 11); const stage = pickOf(R, [0, 0, 1, 1, 2, 2, 3] as const);
  if (stage === 0) { const well = R() < 0.5; return { seed, stage, hr: well ? between(R, 120, 165) : between(R, 70, 130), breathing: well, tone: well, chest: well, sec: between(R, 5, 15), act: well ? 'skin' : 'warm' }; }
  if (stage === 1) { const ok = R() < 0.25; return { seed, stage, hr: ok ? between(R, 122, 160) : between(R, 64, 96), breathing: ok, tone: ok, chest: ok, sec: between(R, 40, 55), act: ok ? 'skin' : 'breaths' }; }
  if (stage === 2) { const chest = R() < 0.55; const hr = chest ? between(R, 38, 56) : between(R, 46, 84); return { seed, stage, hr, breathing: false, tone: false, chest, sec: between(R, 85, 100), act: chest ? 'compress' : 'fix' }; }
  return { seed, stage, hr: between(R, 34, 56), breathing: false, tone: false, chest: true, sec: between(R, 170, 200), act: 'epi' };
}
export const OBB = ['previa', 'abruption', 'vasa', 'rupture', 'atony', 'tear', 'retained', 'inversion'] as const;
export type ObDx = (typeof OBB)[number];
export interface ObCase { dx: ObDx; after: boolean; wk: number; hr: number; sbp: number; dbp: number; fhr: string; uterus: string; blood: string; story: string; wet: number; dry: number; asthma: boolean; htn: boolean }
export function makeOb(seed: number): ObCase {
  const R = rng(seed * 23 + 9); const dx = pickOf(R, OBB); const after = OBB.indexOf(dx) >= 4; const dry = between(R, 12, 30) * 10; const loss = between(R, 32, 120) * 10;
  const b = { dx, after, wk: after ? 39 : between(R, 26, 38), hr: between(R, 92, 128), sbp: between(R, 86, 118), dbp: between(R, 50, 74), wet: after ? dry + loss : 0, dry: after ? dry : 0, asthma: R() < 0.25, htn: R() < 0.25, fhr: '' };
  if (dx === 'previa') return { ...b, hr: between(R, 84, 108), fhr: '145, normal', uterus: 'soft, not tender', blood: 'bright, comes in waves', story: 'Woke in a wet bed. No pain.' };
  if (dx === 'abruption') return { ...b, fhr: '105 with late dips', uterus: 'hard as wood, tender', blood: pickOf(R, ['a little, dark', 'none seen']), story: pickOf(R, ['Constant pain after a car crash', 'Sudden constant pain; pressure was high last week', 'Constant pain after cocaine']) };
  if (dx === 'vasa') return { ...b, wk: between(R, 34, 38), hr: between(R, 78, 92), sbp: between(R, 112, 124), dbp: 70, fhr: '65 and falling', uterus: 'soft', blood: 'about 60 mL, exactly as the waters broke', story: 'Waters broke, then a small bleed. She feels well.' };
  if (dx === 'rupture') return { ...b, wk: between(R, 36, 38), hr: between(R, 118, 138), sbp: between(R, 72, 88), dbp: 44, fhr: '70', uterus: 'odd shape, fetal parts easy to feel', blood: 'some', story: 'In labor, one earlier cesarean. Tearing pain, then contractions stopped.' };
  if (dx === 'atony') return { ...b, uterus: 'soft, high above the navel', blood: 'steady, with clots', story: 'Birth 15 minutes ago after a long labor. Placenta complete.' };
  if (dx === 'tear') return { ...b, uterus: 'hard, at the navel', blood: 'bright, steady trickle', story: 'Very fast birth in the car. Placenta complete.' };
  if (dx === 'retained') return { ...b, uterus: 'fills again after each rub', blood: 'steady', story: pickOf(R, ['Birth 40 minutes ago. The placenta is not out.', 'Placenta out, but one edge is missing.']) };
  return { ...b, sbp: between(R, 70, 86), dbp: 42, hr: between(R, 52, 70), uterus: 'cannot be felt in the belly', blood: 'heavy; a red mass at the opening', story: 'The cord was pulled hard. Shock beyond the blood you see.' };
}

export const TESTS: SelfTest[] = [
  ['gu STONE maximum', stoneScore({ male: true, time: 'lt6', nonBlack: true, nausea: 'vomit', blood: true }), 13, 0],
  ['gu STONE woman, 8 h, Black, nausea, blood', stoneScore({ male: false, time: '6to24', nonBlack: false, nausea: 'nausea', blood: true }), 5, 0],
  ['gu TWIST all but hard', twist({ swelling: true, hard: false, noReflex: true, nausea: true, high: true }), 5, 0],
  ['gu hCG floor from 1,000 at 48 h', 1000 * (1 + scaleTo(minRise(1000), 48)), 1490, 0.01],
  ['gu hCG floor from 2,000 at 96 h', 2000 * (1 + scaleTo(minRise(2000), 96)), 3920, 0.01],
  ['gu hCG slowest fall from 1,500', minFall(1500), 0.44, 1e-9],
  ['gu magnesium 6 g of 50 percent, mL', mgVolume(6), 12, 0],
  ['gu magnesium 4 g over 20 min, mg/min', mgRate(4, 20), 200, 0],
  ['gu UTI 8.3 percent with LR 4', postTest(8.3, 4), 26.6, 0.05],
  ['gu cephalexin 8 kg febrile, mg per dose', cephalexin(8, true).dose, 200, 0],
  ['gu cephalexin cap 60 kg', cephalexin(60, true).day, 4000, 0],
  ['gu salvage at 9 h', salvage(9), 79.3, 0],
  ['gu pads 780 g wet, 230 g dry', obLoss(780, 230), 550, 0],
];

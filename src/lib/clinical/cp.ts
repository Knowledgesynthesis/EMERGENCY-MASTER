import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
/** Seeded generator (mulberry32). */
export function rnd(seed: number) {
  let a = (Math.floor(seed) >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ───────────── odds ───────────── */
/** Post-test probability (0 to 1) from a pre-test probability and a likelihood ratio. */
export function postTest(pre: number, lr: number) {
  const p = clamp(pre, 0.001, 0.999), o = (p / (1 - p)) * clamp(lr, 0.001, 1000);
  return o / (1 + o);
}
/** Findings overlap, so only the strongest finding on each side is used. */
export function strongest(lrs: number[]) {
  const up = Math.max(1, ...lrs), down = Math.min(1, ...lrs);
  return { up, down, lr: up * down };
}

export type Killer = 'acs' | 'pe' | 'aorta' | 'tension' | 'tamponade' | 'eso' | 'other';
export const KILLERS: Killer[] = ['acs', 'pe', 'aorta', 'tension', 'tamponade', 'eso', 'other'];
/** Teaching starting odds in a sick patient in the resuscitation room, not a measured frequency. */
export const START: Record<Killer, number> = { acs: 0.3, pe: 0.12, aorta: 0.08, tension: 0.08, tamponade: 0.06, eso: 0.04, other: 0.32 };
export type Weights = Partial<Record<Killer, number>>;
/** Shares of the seven causes after a list of clue weights (missing weight = 1). */
export function shares(clues: Weights[]): Record<Killer, number> {
  const raw = KILLERS.map((k) => clues.reduce((a, c) => a * clamp(c[k] ?? 1, 0.01, 100), START[k]));
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(KILLERS.map((k, i) => [k, raw[i] / sum])) as Record<Killer, number>;
}

/* ───────────── troponin ───────────── */
export type Assay = 'roche' | 'architect' | 'access' | 'siemens';
interface Cut { name: string; veryLow: number; h1: { low: number; dLow: number; high: number; dHigh: number }; h2: { low: number; dLow: number; high: number; dHigh: number } }
export const ASSAYS: Record<Assay, Cut> = {
  roche: { name: 'Roche hs-cTnT', veryLow: 5, h1: { low: 12, dLow: 3, high: 52, dHigh: 5 }, h2: { low: 14, dLow: 4, high: 52, dHigh: 10 } },
  architect: { name: 'Abbott Architect hs-cTnI', veryLow: 4, h1: { low: 5, dLow: 2, high: 64, dHigh: 6 }, h2: { low: 6, dLow: 2, high: 64, dHigh: 15 } },
  access: { name: 'Beckman Access hs-cTnI', veryLow: 4, h1: { low: 5, dLow: 4, high: 50, dHigh: 15 }, h2: { low: 5, dLow: 5, high: 50, dHigh: 20 } },
  siemens: { name: 'Siemens Centaur hs-cTnI', veryLow: 3, h1: { low: 6, dLow: 3, high: 120, dHigh: 12 }, h2: { low: 8, dLow: 7, high: 120, dHigh: 20 } },
};
export type Zone = 'out' | 'observe' | 'in';
export function tropZone(assay: Assay, hours: 1 | 2, t0: number, t1: number, onsetH: number): { zone: Zone; delta: number; why: string } {
  const a = ASSAYS[assay], k = hours === 1 ? a.h1 : a.h2, delta = Math.abs(t1 - t0);
  if (t0 >= k.high) return { zone: 'in', delta, why: `First value ${t0} is at or above ${k.high} ng/L.` };
  if (delta >= k.dHigh) return { zone: 'in', delta, why: `The change of ${delta} is at or above ${k.dHigh} ng/L.` };
  if (t0 < a.veryLow && onsetH >= 3) return { zone: 'out', delta, why: `First value ${t0} is under ${a.veryLow} ng/L and pain began at least 3 hours before.` };
  if (t0 < k.low && delta < k.dLow) return { zone: 'out', delta, why: `First value ${t0} is under ${k.low} and the change of ${delta} is under ${k.dLow} ng/L.` };
  return { zone: 'observe', delta, why: `Neither rule fits: first value ${t0}, change ${delta} ng/L.` };
}

/* ───────────── HEART ───────────── */
export interface HeartIn { h: number; e: number; age: number; r: number; t: number }
export const agePts = (age: number) => (age >= 65 ? 2 : age >= 45 ? 1 : 0);
export function heart(i: HeartIn) {
  const total = clamp(i.h, 0, 2) + clamp(i.e, 0, 2) + agePts(i.age) + clamp(i.r, 0, 2) + clamp(i.t, 0, 2);
  const band = total <= 3 ? 0 : total <= 6 ? 1 : 2;
  return { total, band, mace: [1.7, 16.6, 50.1][band] };
}

/* ───────────── reperfusion ───────────── */
/** Tenecteplase label tiers for STEMI, mg. */
export const tnk = (kg: number) => (kg < 60 ? 30 : kg < 70 ? 35 : kg < 80 ? 40 : kg < 90 ? 45 : 50);
export const ufhBolus = (kg: number) => Math.min(4000, Math.round(60 * kg));
export const ufhRate = (kg: number) => Math.min(1000, Math.round(12 * kg));
export type Plan = 'pci' | 'lysis' | 'pci-late' | 'pci-stop';
/** fmcToDevice in minutes; onset in hours before first contact. */
export function reperfuse(fmcToDevice: number, onsetH: number, stop: boolean): Plan {
  if (fmcToDevice <= 120) return 'pci';
  if (stop) return 'pci-stop';
  return onsetH < 12 ? 'lysis' : 'pci-late';
}

/* ───────────── aorta ───────────── */
export const addRs = (cond: boolean, pain: boolean, exam: boolean) => Number(cond) + Number(pain) + Number(exam);
/** Pump rate in mL/h for a mcg/kg/min infusion. */
export const pump = (mcgKgMin: number, kg: number, mgPerMl: number) => (mcgKgMin * kg * 60) / (Math.max(0.001, mgPerMl) * 1000);
export const esmoLoadMg = (kg: number) => 0.5 * kg;

export interface AorticState { t: number; hr: number; sbp: number }
export interface AorticRx { fent: boolean; esm: number; nic: number }
/** Where pulse and pressure settle on a given treatment. Teaching model. */
export function aorticGoal(rx: AorticRx, base: { hr: number; sbp: number }) {
  const pain = rx.fent ? 1 : 0, b = clamp(rx.esm, 0, 300) / 200, n = clamp(rx.nic, 0, 15) / 15;
  const beta = 1 - Math.exp(-2.2 * b);
  const reflex = 34 * n * (1 - 0.85 * beta);
  return { hr: clamp(base.hr - 10 * pain - 44 * beta + reflex, 44, 170), sbp: clamp(base.sbp - 14 * pain - 32 * beta - 58 * n, 62, 230) };
}
/** Move forward by min minutes: 1 - e^(-t/3) of the way to the goal. */
export function aorticStep(s: AorticState, rx: AorticRx, base: { hr: number; sbp: number }, min: number): AorticState {
  const g = aorticGoal(rx, base), k = 1 - Math.exp(-Math.max(0, min) / 3);
  return { t: s.t + min, hr: s.hr + (g.hr - s.hr) * k, sbp: s.sbp + (g.sbp - s.sbp) * k };
}
/** Pulse x pressure against the arrival value: a stand-in for stress on the wall. */
export const wallStress = (hr: number, sbp: number, base: { hr: number; sbp: number }) => (hr * sbp) / Math.max(1, base.hr * base.sbp);

export const TESTS: SelfTest[] = [
  ['HEART: story 1, ECG 0, age 49, two risk factors (1), troponin 0 = 3', heart({ h: 1, e: 0, age: 49, r: 1, t: 0 }).total, 3, 0],
  ['HEART 7 falls in the 50.1% band', heart({ h: 2, e: 2, age: 70, r: 1, t: 0 }).mace, 50.1, 0.001],
  ['Esmolol 100 mcg/kg/min, 70 kg, 10 mg/mL = 42 mL/h', pump(100, 70, 10), 42, 0.001],
  ['Esmolol 50 mcg/kg/min, 80 kg, 10 mg/mL = 24 mL/h', pump(50, 80, 10), 24, 0.001],
  ['Esmolol load for 80 kg = 40 mg', esmoLoadMg(80), 40, 0.001],
  ['Tenecteplase for 78 kg = 40 mg', tnk(78), 40, 0],
  ['Heparin bolus for 80 kg is capped at 4,000 units', ufhBolus(80), 4000, 0],
  ['Heparin rate for 70 kg = 840 units/h', ufhRate(70), 840, 0],
  ['ADD-RS with pain and exam features = 2', addRs(false, true, true), 2, 0],
  ['Pre-test 10% with LR 0.20 gives 2.17%', postTest(0.1, 0.2) * 100, 2.174, 0.01],
  ['Pre-test 10% with LR 13 gives 59.1%', postTest(0.1, 13) * 100, 59.09, 0.01],
  ['Roche 8 then 9 ng/L at 1 h rules out', tropZone('roche', 1, 8, 9, 2).zone === 'out' ? 1 : 0, 1, 0],
  ['Roche 4 ng/L with onset 1 h and change 4 is not ruled out', tropZone('roche', 1, 4, 8, 1).zone === 'observe' ? 1 : 0, 1, 0],
  ['Clue shares add up to 1', KILLERS.reduce((a, k) => a + shares([{ acs: 5 }, { pe: 0.2 }])[k], 0), 1, 1e-9],
];

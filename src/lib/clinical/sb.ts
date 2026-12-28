// Math and generators for the breathlessness domain. Pure functions, no React.
import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
export const pickOf = <T>(R: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];
export const between = (R: () => number, a: number, b: number) => a + (b - a) * R();
/** Straight-line interpolation through [x, y] knots. */
export function lerp(x: number, k: [number, number][]) {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return k[i - 1][1] + ((x - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
}
export function shuffle<T>(R: () => number, xs: readonly T[]) { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(R() * (i + 1))); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ───────── blood gas ───────── */
export const alveolarO2 = (fio2: number, paco2: number, pb = 760) => fio2 * (pb - 47) - paco2 / 0.8;
export const aaGradient = (fio2: number, paco2: number, pao2: number, pb = 760) => alveolarO2(fio2, paco2, pb) - pao2;
export const aaLimit = (age: number) => age / 4 + 4;
export const phOf = (hco3: number, pco2: number) => 6.1 + Math.log10(Math.max(0.5, hco3) / (0.0307 * Math.max(5, pco2)));
export const hco3At = (ph: number, pco2: number) => 0.0307 * pco2 * 10 ** (ph - 6.1);
export const winter = (hco3: number) => 1.5 * hco3 + 8;
export type GasKind = 'early-asthma' | 'tired-asthma' | 'chronic' | 'acute-on-chronic' | 'ketoacidosis' | 'panic' | 'weak' | 'clear-wide';
export const GAS_KINDS: GasKind[] = ['early-asthma', 'tired-asthma', 'chronic', 'acute-on-chronic', 'ketoacidosis', 'panic', 'weak', 'clear-wide'];
export interface Gas { kind: GasKind; age: number; fio2: number; ph: number; pco2: number; hco3: number; pao2: number; aa: number; limit: number; story: string }
export function makeGas(seed: number): Gas {
  const R = rng(seed + 11); R(); const kind = GAS_KINDS[(seed * 5 + 3) % GAS_KINDS.length]; // every pattern comes up once in eight
  let age = 30, fio2 = 0.21, pco2 = 40, hco3 = 24, g = 10, story = '';
  const pick = (xs: string[]) => pickOf(R, xs);
  if (kind === 'early-asthma') { age = Math.round(between(R, 6, 40)); pco2 = between(R, 26, 32); hco3 = 24 - 0.2 * (40 - pco2); g = between(R, 34, 46); story = pick(['wheeze on both sides for 3 hours, talks in phrases, breathing fast', 'known asthma, ran out of the inhaler, loud wheeze, sits upright']); }
  if (kind === 'tired-asthma') { age = Math.round(between(R, 7, 45)); pco2 = between(R, 47, 58); hco3 = 24 + 0.1 * (pco2 - 40); g = between(R, 28, 36); story = pick(['asthma attack since last night, now quiet chest and sleepy', 'asthma, breathing slower than an hour ago, single words only']); }
  if (kind === 'chronic') { age = Math.round(between(R, 62, 80)); pco2 = between(R, 53, 62); hco3 = 24 + 0.35 * (pco2 - 40); g = between(R, 22, 26); story = pick(['COPD, seen for an ankle sprain, breathing as usual', 'COPD with home oxygen, clinic check, no new complaint']); }
  if (kind === 'acute-on-chronic') { age = Math.round(between(R, 60, 82)); const base = between(R, 52, 58); const up = between(R, 16, 26); pco2 = base + up; hco3 = 24 + 0.35 * (base - 40) + 0.1 * up; fio2 = 0.28; g = between(R, 48, 60); story = pick(['COPD, 3 days of green sputum, drowsy, on 28% oxygen', 'COPD, worse since yesterday, pursed lips, on 28% oxygen']); }
  if (kind === 'ketoacidosis') { age = Math.round(between(R, 9, 35)); hco3 = between(R, 6, 12); pco2 = winter(hco3); g = between(R, 3, aaLimit(age) - 1); story = pick(['deep fast breaths, clear chest, thirsty for a week', 'vomiting, sighing breaths, clear chest, weight loss']); }
  if (kind === 'panic') { age = Math.round(between(R, 16, 40)); pco2 = between(R, 22, 29); hco3 = 24 - 0.2 * (40 - pco2); g = between(R, 4, aaLimit(age) - 1); story = pick(['tingling fingers and lips after an argument, clear chest', 'fast breaths before an exam, cramp in both hands, clear chest']); }
  if (kind === 'weak') { age = Math.round(between(R, 18, 60)); pco2 = between(R, 58, 72); hco3 = 24 + 0.1 * (pco2 - 40); g = between(R, 5, aaLimit(age) - 1); story = pick(['pinpoint pupils, 6 breaths a minute, clear chest', 'leg weakness climbing for 4 days, shallow breaths, clear chest']); }
  if (kind === 'clear-wide') { age = Math.round(between(R, 30, 75)); pco2 = between(R, 28, 33); hco3 = 24 - 0.2 * (40 - pco2); g = between(R, 45, 58); story = pick(['sudden breathlessness, clear chest, clear film', 'short of breath since this morning, no wheeze, normal film']); }
  pco2 = Math.round(pco2); hco3 = round(hco3, 1); const pao2 = Math.round(alveolarO2(fio2, pco2) - g);
  return { kind, age, fio2, pco2, hco3, pao2, ph: round(phOf(hco3, pco2), 2), aa: Math.round(aaGradient(fio2, pco2, pao2)), limit: Math.round(aaLimit(age)), story };
}
/** What the bicarbonate says about time, for a raised or low CO2. */
export function co2Time(pco2: number, hco3: number): 'acute' | 'chronic' | 'mixed' | 'neither' {
  const d = pco2 - 40; if (Math.abs(d) < 5) return 'neither';
  const a = d > 0 ? 24 + 0.1 * d : 24 + 0.2 * d, c = d > 0 ? 24 + 0.35 * d : 24 + 0.4 * d;
  const f = clamp((hco3 - a) / (c - a || 1), -1, 2);
  return f < 0.3 ? 'acute' : f > 0.8 ? 'chronic' : 'mixed';
}

/* ───────── PRAM ───────── */
export interface PramIn { supra: 0 | 2; scalene: 0 | 2; entry: 0 | 1 | 2 | 3; wheeze: 0 | 1 | 2 | 3; sat: 0 | 1 | 2 }
export const pram = (p: PramIn) => p.supra + p.scalene + p.entry + p.wheeze + p.sat;
export const satPoints = (s: number): 0 | 1 | 2 => (s >= 95 ? 0 : s >= 92 ? 1 : 2);
export type Band = 'mild' | 'moderate' | 'severe';
export const pramBand = (n: number): Band => (n <= 3 ? 'mild' : n <= 7 ? 'moderate' : 'severe');
export function pramKid(seed: number): PramIn & { spo2: number; age: number } {
  const R = rng(seed + 71); R(); const s = [0.15, 0.5, 0.85, 0.35, 0.7, 0.95][seed % 6] + between(R, -0.08, 0.08);
  const near = (hi: number) => clamp(Math.round(s * hi + between(R, -0.45, 0.45)), 0, hi);
  const spo2 = Math.round(clamp(99 - s * 10 + between(R, -1.5, 1.5), 84, 99));
  return { supra: s > 0.42 ? 2 : 0, scalene: s > 0.62 ? 2 : 0, entry: near(3) as 0, wheeze: Math.max(1, near(3)) as 1, spo2, sat: satPoints(spo2), age: 2 + Math.floor(R() * 12) };
}

/* ───────── asthma doses ───────── */
export const MG_CAP = 2000;
export const magnesium = (kg: number, perKg = 50) => Math.min(MG_CAP, kg * perKg);
export interface AsthmaDose { albMg: number; albPuffs: string; ipraMcg: number; dex: number; pred: number; predMax: number; mg: number; mgMl: number; epi: number; cont: [number, number] }
export function asthmaDose(kg: number, age: number): AsthmaDose {
  const adult = age >= 18;
  const predMax = adult ? 50 : age < 2 ? 20 : age < 6 ? 30 : 40;
  const mg = adult ? 2000 : magnesium(kg);
  return {
    albMg: adult ? 5 : clamp(0.15 * kg, 2.5, 5), albPuffs: adult ? '4 to 10' : kg < 20 ? '5' : '10', ipraMcg: adult || kg >= 30 ? 500 : 250,
    dex: adult ? 16 : Math.min(16, 0.6 * kg), pred: adult ? 50 : Math.min(predMax, 2 * kg), predMax, mg, mgMl: mg / 40,
    epi: adult ? 0.5 : Math.min(0.5, 0.01 * kg), cont: adult ? [10, 15] : [Math.min(0.5 * kg, 10), Math.min(0.5 * kg, 20)],
  };
}

/* ───────── asthma attack simulator (a teaching model, not patient data) ───────── */
export type Drug = 'saba' | 'ipra' | 'steroid' | 'mg' | 'epi' | 'oxygen';
export interface Dose { t: number; d: Drug }
export interface AsthmaCase { id: string; label: string; child: boolean; age: number; kg: number; spasm: number; swell: number; tired: number }
export const ASTHMA_CASES: AsthmaCase[] = [
  { id: 'mod', label: 'Girl, 6 years, 20 kg, moderate', child: true, age: 6, kg: 20, spasm: 0.36, swell: 0.25, tired: 0 },
  { id: 'sev', label: 'Boy, 9 years, 30 kg, severe', child: true, age: 9, kg: 30, spasm: 0.49, swell: 0.32, tired: 0 },
  { id: 'adult', label: 'Woman, 34 years, severe', child: false, age: 34, kg: 70, spasm: 0.48, swell: 0.32, tired: 0 },
  { id: 'near', label: 'Man, 27 years, silent chest', child: false, age: 27, kg: 80, spasm: 0.52, swell: 0.42, tired: 0.3 },
];
export interface AsthmaState { ob: number; spasm: number; swell: number; tired: number; pef: number; spo2: number; air: number; rr: number; hr: number; co2: number; pram: PramIn; onO2: boolean }
function block(c: AsthmaCase, t: number, doses: Dose[]) {
  let open = 1, swell = 1 + 0.0012 * t, ipraN = 0;
  for (const x of doses) {
    const dt = t - x.t; if (dt < 0) continue;
    const rise = (tau: number) => 1 - Math.exp(-dt / tau); const fade = (hold: number, tau: number) => Math.exp(-Math.max(0, dt - hold) / tau);
    if (x.d === 'saba') open *= 1 - 0.21 * rise(6) * fade(30, 90);
    if (x.d === 'ipra' && ipraN < 3) { ipraN++; open *= 1 - 0.07 * rise(18) * fade(120, 150); }
    if (x.d === 'mg') open *= 1 - 0.24 * rise(12) * fade(60, 110);
    if (x.d === 'epi') open *= 1 - 0.26 * rise(4) * fade(12, 30);
  }
  const st = doses.filter((x) => x.d === 'steroid' && x.t <= t).map((x) => x.t); if (st.length) { const dt = t - Math.min(...st); if (dt > 45) swell *= 1 - 0.75 * (1 - Math.exp(-(dt - 45) / 90)); }
  const sw = c.swell * swell; const sp = c.spasm * open * (0.6 + 0.4 * Math.min(1, swell));
  return { sp, sw, ob: clamp(sp + sw, 0, 1) };
}
export function asthmaAt(c: AsthmaCase, t: number, doses: Dose[]): AsthmaState {
  let tired = c.tired;
  for (let m = 0; m < Math.floor(t); m += 2) { const o = block(c, m, doses).ob; tired = clamp(tired + 2 * (o > 0.78 ? (o - 0.78) * 0.055 : -(0.78 - o) * 0.05), 0, 1); }
  const b = block(c, t, doses); const o = b.ob;
  const onO2 = doses.some((x) => x.d === 'oxygen' && x.t <= t);
  const air = clamp(lerp(o, [[0, 98], [0.4, 96], [0.6, 93], [0.8, 89], [1, 81]]) - 7 * tired, 70, 99);
  const recent = doses.filter((x) => (x.d === 'saba' || x.d === 'epi') && x.t <= t && t - x.t < 60).length;
  const ap = satPoints(Math.round(air));
  return {
    ob: o, spasm: b.sp, swell: b.sw, tired, air, onO2, spo2: onO2 ? Math.max(air, Math.min(95, air + 9)) : air,
    pef: clamp(100 - 72 * o, 15, 98), rr: clamp((c.child ? 20 : 14) + (c.child ? 30 : 22) * o - 22 * tired * tired, 6, 60), hr: clamp((c.child ? 88 : 74) + (c.child ? 58 : 48) * o + 5 * Math.min(4, recent) - 10 * tired, 50, 190),
    co2: clamp(lerp(o, [[0, 40], [0.35, 35], [0.6, 31], [0.8, 38], [0.95, 47], [1, 52]]) + 26 * tired, 25, 95),
    pram: { supra: o > 0.55 ? 2 : 0, scalene: o > 0.7 ? 2 : 0, entry: o > 0.88 ? 3 : o > 0.68 ? 2 : o > 0.45 ? 1 : 0, wheeze: o > 0.75 ? 3 : o > 0.5 ? 2 : o > 0.2 ? 1 : 0, sat: ap },
  };
}
export type Place = 'home' | 'ward' | 'icu';
export function asthmaPlace(c: AsthmaCase, t: number, doses: Dose[]): { place: Place; why: string } {
  const s = asthmaAt(c, t, doses); const p = pram(s.pram); const last = Math.max(-999, ...doses.filter((x) => x.d === 'saba').map((x) => x.t));
  const steroid = doses.some((x) => x.d === 'steroid');
  if (s.tired > 0.45 || s.co2 >= 42 || (p >= 8 && t >= 60) || (!c.child && s.pef < 50 && t >= 60)) return { place: 'icu', why: s.tired > 0.45 ? 'The patient is tiring.' : s.co2 >= 42 ? 'CO2 is no longer low.' : 'Still severe after an hour or more of treatment.' };
  if ((c.child ? p <= 3 : s.pef > 70) && s.air >= 92 && t - last >= 60 && steroid) return { place: 'home', why: 'Mild signs, at least 92% on air, and an hour or more since the last albuterol.' };
  return { place: 'ward', why: !steroid ? 'No steroid has been given yet.' : s.air < 92 ? 'Still below 92% on air.' : t - last < 60 ? 'Too soon after the last albuterol to judge.' : 'Signs are not yet mild.' };
}

/* ───────── pneumonia scores ───────── */
export interface CapIn { age: number; female: boolean; home: boolean; confused: boolean; rr: number; sbp: number; dbp: number; hr: number; temp: number; bun: number; spo2: number; cancer: boolean; liver: boolean; hf: boolean; stroke: boolean; renal: boolean; ph: number; na: number; glucose: number; hct: number; effusion: boolean; multilobar: boolean; lowCells: boolean; pressor: boolean; vent: boolean; pf: number; fluids: boolean }
export const CAP0: CapIn = { age: 72, female: false, home: false, confused: false, rr: 24, sbp: 124, dbp: 70, hr: 104, temp: 38.6, bun: 18, spo2: 93, cancer: false, liver: false, hf: false, stroke: false, renal: false, ph: 7.4, na: 137, glucose: 120, hct: 40, effusion: false, multilobar: false, lowCells: false, pressor: false, vent: false, pf: 330, fluids: false };
export const CURB_DEATH = [0.7, 2.1, 9.2, 14.5, 40, 57];
export const curbItems = (p: Pick<CapIn, 'confused' | 'bun' | 'rr' | 'sbp' | 'dbp' | 'age'>) => [p.confused, p.bun > 19, p.rr >= 30, p.sbp < 90 || p.dbp <= 60, p.age >= 65];
export const curb65 = (p: Pick<CapIn, 'confused' | 'bun' | 'rr' | 'sbp' | 'dbp' | 'age'>) => curbItems(p).filter(Boolean).length;
export function psi(p: CapIn): { points: number; cls: 1 | 2 | 3 | 4 | 5 } {
  const ill = p.cancer || p.liver || p.hf || p.stroke || p.renal; const vital = p.confused || p.rr >= 30 || p.sbp < 90 || p.temp < 35 || p.temp >= 40 || p.hr >= 125;
  const points = p.age - (p.female ? 10 : 0) + (p.home ? 10 : 0) + (p.cancer ? 30 : 0) + (p.liver ? 20 : 0) + (p.hf ? 10 : 0) + (p.stroke ? 10 : 0) + (p.renal ? 10 : 0)
    + (p.confused ? 20 : 0) + (p.rr >= 30 ? 20 : 0) + (p.sbp < 90 ? 20 : 0) + (p.temp < 35 || p.temp >= 40 ? 15 : 0) + (p.hr >= 125 ? 10 : 0)
    + (p.ph < 7.35 ? 30 : 0) + (p.bun >= 30 ? 20 : 0) + (p.na < 130 ? 20 : 0) + (p.glucose >= 250 ? 10 : 0) + (p.hct < 30 ? 10 : 0) + (p.spo2 < 90 ? 10 : 0) + (p.effusion ? 10 : 0);
  if (p.age <= 50 && !ill && !vital) return { points, cls: 1 };
  return { points, cls: points <= 70 ? 2 : points <= 90 ? 3 : points <= 130 ? 4 : 5 };
}
export const PSI_DEATH: Record<number, [number, number]> = { 1: [0.1, 0.4], 2: [0.6, 0.7], 3: [0.9, 2.8], 4: [8.2, 9.3], 5: [27, 31.1] };
export function severeCap(p: CapIn): { major: string[]; minor: string[]; severe: boolean } {
  const major = [p.pressor && 'vasopressor for shock', p.vent && 'mechanical ventilation'].filter(Boolean) as string[];
  const minor = [p.rr >= 30 && 'rate 30 or more', p.pf <= 250 && 'PaO2/FiO2 250 or less', p.multilobar && 'more than one lobe', p.confused && 'confusion', p.bun >= 20 && 'BUN 20 or more', p.lowCells && 'white cells under 4,000 or platelets under 100,000', p.temp < 36 && 'below 36 °C', p.fluids && 'low pressure needing much fluid'].filter(Boolean) as string[];
  return { major, minor, severe: major.length > 0 || minor.length >= 3 };
}

/* ───────── child pneumonia ───────── */
export const rrLimit = (mo: number) => (mo < 2 ? 60 : mo < 12 ? 50 : mo < 60 ? 40 : 20);
export const amoxChild = (kg: number) => Math.min(4000, 90 * kg);
export const ampDose = (kg: number) => Math.min(2000, 50 * kg);
export const kidKg = (mo: number) => round(mo < 12 ? 3.6 + mo * 0.55 : mo < 120 ? 7.8 + (mo / 12) * 2.35 : 31 + (mo / 12 - 10) * 4.2);
export const oseltamivir = (mo: number, kg: number) => (mo < 12 ? round(3 * kg) : kg <= 15 ? 30 : kg <= 23 ? 45 : kg <= 40 ? 60 : 75);

/* ───────── tension pneumothorax (teaching model) ───────── */
export type Act = 'needle-ok' | 'needle-miss' | 'finger' | 'tube' | 'film';
export interface Step { t: number; a: Act }
export function airAt(t: number, vent: boolean, steps: Step[], start = 0.35) {
  let a = start; const r = vent ? 0.16 : 0.075; const dt = 0.05;
  for (let m = 0; m < t; m += dt) {
    for (const s of steps) if (s.t >= m && s.t < m + dt) { if (s.a === 'needle-ok') a = Math.min(a, 0.3); if (s.a === 'finger') a = Math.min(a, 0.15); if (s.a === 'tube') a = Math.min(a, 0.08); }
    const sealed = steps.some((s) => (s.a === 'finger' || s.a === 'tube') && s.t <= m); const needle = steps.some((s) => s.a === 'needle-ok' && s.t <= m);
    a = clamp(a + dt * (sealed ? -0.01 : needle ? r * 0.35 : r), 0.03, 1);
  }
  for (const s of steps) if (Math.abs(s.t - t) < 1e-6) { if (s.a === 'needle-ok') a = Math.min(a, 0.3); if (s.a === 'finger') a = Math.min(a, 0.15); if (s.a === 'tube') a = Math.min(a, 0.08); }
  return a;
}
export function tensionVitals(a: number, vent: boolean) {
  const x = clamp(a, 0, 1);
  const sbp = vent ? lerp(x, [[0, 124], [0.4, 118], [0.7, 82], [0.9, 48], [1, 24]]) : lerp(x, [[0, 126], [0.7, 124], [0.85, 102], [1, 56]]);
  return { sbp: Math.round(sbp), dbp: Math.round(sbp * 0.62), hr: Math.round(sbp < 40 ? 48 : lerp(x, [[0, 88], [0.5, 116], [0.85, 142], [1, 150]])), spo2: Math.round(lerp(x, vent ? [[0, 98], [0.4, 92], [0.8, 78], [1, 58]] : [[0, 97], [0.5, 92], [0.85, 85], [1, 72]])), rr: Math.round(vent ? 16 : lerp(x, [[0, 18], [0.5, 28], [0.9, 40], [1, 20]])), arrest: sbp < 40 };
}
export type Site = 'mcl' | 'aal';
/** Wall at the side is about 1.3 cm thinner than in front (Inaba 2012), never drawn under 0.6 cm. */
export const wallAt = (front: number, site: Site) => (site === 'mcl' ? front : Math.max(0.6, front - Math.min(1.3, front * 0.3)));
export const reaches = (needle: number, wall: number) => needle >= wall + 0.3;

/* ───────── Light criteria ───────── */
export function light(fp: number, sp: number, fl: number, sl: number, uln: number) {
  const pr = fp / Math.max(0.1, sp), lr = fl / Math.max(1, sl);
  const items = [pr > 0.5, lr > 0.6, fl > (2 / 3) * uln]; return { pr, lr, items, exudate: items.some(Boolean) };
}

export const TESTS: SelfTest[] = [
  ['sb A-a gradient, room air, CO2 40, O2 90', aaGradient(0.21, 40, 90), 9.73, 0.01],
  ['sb A-a limit at 60 years', aaLimit(60), 19, 1e-9],
  ['sb pH at bicarbonate 24, CO2 40', phOf(24, 40), 7.39, 0.005],
  ['sb PRAM 2+2+2+3+1', pram({ supra: 2, scalene: 2, entry: 2, wheeze: 3, sat: 1 }), 10, 0],
  ['sb CURB-65, 80 y, confused, BUN 30, rate 32, 85/50', curb65({ confused: true, bun: 30, rr: 32, sbp: 85, dbp: 50, age: 80 }), 5, 0],
  ['sb CURB-65, diastolic exactly 60 counts', curb65({ confused: false, bun: 19, rr: 29, sbp: 110, dbp: 60, age: 64 }), 1, 0],
  ['sb PSI points, man 72, rate 32, BUN 34, pH 7.30', psi({ ...CAP0, rr: 32, bun: 34, ph: 7.3 }).points, 142, 0],
  ['sb PSI class, woman 60 with heart failure', psi({ ...CAP0, age: 60, female: true, hf: true }).cls, 2, 0],
  ['sb PSI class I, man 45', psi({ ...CAP0, age: 45 }).cls, 1, 0],
  ['sb magnesium 25 kg at 50 mg/kg', magnesium(25), 1250, 0],
  ['sb magnesium cap at 60 kg', magnesium(60), 2000, 0],
  ['sb magnesium 2 g premix volume, mL', asthmaDose(70, 40).mgMl, 50, 0],
  ['sb amoxicillin cap at 50 kg, mg a day', amoxChild(50), 4000, 0],
  ['sb severe CAP: three minor criteria', severeCap({ ...CAP0, rr: 32, bun: 24, confused: true }).minor.length, 3, 0],
  ['sb tension: finger opening at 3 min', airAt(3, true, [{ t: 3, a: 'finger' }]), 0.15, 0.001],
];

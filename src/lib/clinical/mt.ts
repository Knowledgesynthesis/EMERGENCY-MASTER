import type { SelfTest } from './types';

/* Metabolic emergencies: hyperglycemic crises, glucose and hormone crises, potassium, sodium
   and the acid gap. Pure functions only. US units first: glucose mg/dL, sodium mEq/L,
   urea nitrogen mg/dL, potassium mEq/L (= mmol/L). */

const fin = (v: number, d = 0) => (Number.isFinite(v) ? v : d);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, fin(v, lo)));
export const round = (v: number, dp = 0) => { const f = 10 ** dp; return Math.round(fin(v) * f) / f; };
/** mulberry32, so every generated patient is reproducible from its seed. */
export function rng(seed: number) {
  let a = (Math.floor(fin(seed, 1)) || 1) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = <T,>(arr: T[], r: number) => arr[clamp(Math.floor(r * arr.length), 0, arr.length - 1)];

/* ───────────── osmolality, sodium and the gap ───────────── */

/** Measured sodium corrected for the water glucose pulls in: + 1.6 mEq/L per 100 mg/dL above 100. */
export const correctedNa = (na: number, glucose: number) => fin(na) + 1.6 * ((clamp(glucose, 0, 3000) - 100) / 100);
/** The sodium the laboratory will report once glucose is back to 100. */
export const measuredFromCorrected = (cNa: number, glucose: number) => fin(cNa) - 1.6 * ((clamp(glucose, 0, 3000) - 100) / 100);
/** Effective (tonic) osmolality: 2Na + glucose/18. Urea crosses cells, so it is left out. */
export const effOsm = (na: number, glucose: number) => 2 * fin(na) + clamp(glucose, 0, 3000) / 18;
/** Total calculated osmolality: 2Na + glucose/18 + urea nitrogen/2.8 (+ ethanol/3.7 when measured). */
export const totalOsm = (na: number, glucose: number, bun: number, etoh = 0) => effOsm(na, glucose) + clamp(bun, 0, 300) / 2.8 + clamp(etoh, 0, 600) / 3.7;
export const osmolalGap = (measured: number, na: number, glucose: number, bun: number, etoh = 0) => fin(measured) - totalOsm(na, glucose, bun, etoh);
export const anionGap = (na: number, cl: number, hco3: number) => fin(na) - fin(cl) - fin(hco3);
/** Albumin-corrected gap: add 2.5 for every 1 g/dL of albumin below 4. */
export const agAlbumin = (ag: number, albumin: number) => fin(ag) + 2.5 * (4 - clamp(albumin, 0.5, 6));
/** Delta ratio = rise in gap / fall in bicarbonate. Guarded when bicarbonate is not low. */
export const deltaRatio = (ag: number, hco3: number) => (fin(hco3) >= 23.5 ? Infinity : (fin(ag) - 12) / (24 - fin(hco3)));
export function deltaBand(ag: number, hco3: number): { ratio: number; text: string } {
  const r = deltaRatio(ag, hco3);
  if (!Number.isFinite(r)) return { ratio: 0, text: 'Bicarbonate is not low: with a raised gap this is a gap acidosis sitting on top of an alkalosis or a high starting bicarbonate.' };
  if (r < 0.4) return { ratio: r, text: 'Under 0.4: the bicarbonate fell further than the gap rose, so a normal-gap (hyperchloraemic) acidosis dominates.' };
  if (r < 0.8) return { ratio: r, text: '0.4 to 0.8: a high-gap and a normal-gap acidosis together.' };
  if (r <= 2) return { ratio: r, text: '0.8 to 2.0: a pure high-gap acidosis.' };
  return { ratio: r, text: 'Over 2.0: a metabolic alkalosis as well, or a high bicarbonate to begin with (chronic CO2 retention).' };
}
/** Winter: expected pCO2 = 1.5 x bicarbonate + 8, plus or minus 2. */
export function winter(hco3: number) { const m = 1.5 * clamp(hco3, 1, 45) + 8; return { mid: m, lo: m - 2, hi: m + 2 }; }
export function winterRead(hco3: number, pco2: number) {
  const w = winter(hco3); const p = clamp(pco2, 5, 120);
  if (p > w.hi) return { tone: 'warn' as const, text: `pCO2 ${round(p)} is above the expected ${round(w.lo)} to ${round(w.hi)}: an added respiratory acidosis (tiring, a drug, lung disease).` };
  if (p < w.lo) return { tone: 'warn' as const, text: `pCO2 ${round(p)} is below the expected ${round(w.lo)} to ${round(w.hi)}: an added respiratory alkalosis (salicylate, sepsis, pain, pregnancy).` };
  return { tone: 'ok' as const, text: `pCO2 ${round(p)} sits inside the expected ${round(w.lo)} to ${round(w.hi)}: compensation is appropriate, not a second disorder.` };
}
/** Total body water in litres. Fractions: men 0.6, women 0.5, older men 0.5, older women 0.45, children 0.6. */
export type Who = 'man' | 'woman' | 'older-man' | 'older-woman' | 'child';
export const TBW_FRACTION: Record<Who, number> = { man: 0.6, woman: 0.5, 'older-man': 0.5, 'older-woman': 0.45, child: 0.6 };
export const tbw = (weightKg: number, who: Who = 'man') => clamp(weightKg, 2, 300) * TBW_FRACTION[who];
/** Adrogue-Madias: mEq/L the serum sodium moves per litre of this fluid. */
export const adrogueMadias = (infusateNa: number, infusateK: number, serumNa: number, bodyWater: number) => (fin(infusateNa) + fin(infusateK) - fin(serumNa)) / (clamp(bodyWater, 1, 200) + 1);
/** Free water deficit in litres: TBW x (Na/140 - 1). */
export const freeWaterDeficit = (weightKg: number, na: number, who: Who = 'man') => tbw(weightKg, who) * (clamp(na, 120, 200) / 140 - 1);
export const FLUID_NA: Record<string, { na: number; k: number; label: string }> = {
  '3%': { na: 513, k: 0, label: '3% saline, sodium 513 mEq/L' },
  '0.9%': { na: 154, k: 0, label: '0.9% saline, sodium 154 mEq/L' },
  lr: { na: 130, k: 4, label: "Ringer's lactate, 130 sodium and 4 potassium" },
  '0.45%': { na: 77, k: 0, label: '0.45% saline, sodium 77 mEq/L' },
  d5w: { na: 0, k: 0, label: '5% dextrose in water, sodium 0' },
};

/* ───────────── sodium limits and the 3% bolus ───────────── */

/** Safe band per 24 h. High demyelination risk: sodium 105 or below, low potassium,
 *  malnutrition, alcohol use disorder, advanced liver disease. */
export function naLimit(highRisk: boolean) { return highRisk ? { target: 6, cap24: 8, cap48: 14 } : { target: 8, cap24: 12, cap48: 18 }; }
export function odsRisk(i: { na: number; lowK: boolean; malnutrition: boolean; alcohol: boolean; liver: boolean }) {
  const hits: string[] = [];
  if (fin(i.na, 140) <= 105) hits.push('sodium 105 or below');
  if (i.lowK) hits.push('low potassium');
  if (i.malnutrition) hits.push('malnutrition');
  if (i.alcohol) hits.push('alcohol use disorder');
  if (i.liver) hits.push('advanced liver disease');
  return { high: hits.length > 0, hits };
}
/** 3% saline for severe symptoms. Adults 100 mL (US panel) or 150 mL (European), up to three.
 *  Children 3 mL/kg over 30 minutes; 2.5 to 5 mL/kg for brain injury in DKA. */
export function threePct(weightKg: number, who: 'adult' | 'child') {
  const w = clamp(weightKg, 2, 250);
  if (who === 'adult') return { bolusMl: 100, altMl: 150, perKg: round(100 / w, 2), note: 'Up to three 100 mL boluses 10 minutes apart, or 150 mL every 20 minutes, aiming for a 4 to 6 mEq/L rise.' };
  const ml = round(3 * w, 0);
  return { bolusMl: ml, altMl: round(5 * w, 0), perKg: 3, note: `3 mL/kg = ${ml} mL over 30 minutes, aiming for a 6 mEq/L rise; repeat once if still fitting and sodium is under 125.` };
}
export const hoursToCap = (risePerHour: number, cap: number, already: number) => (risePerHour <= 0 ? Infinity : Math.max(0, (cap - already) / risePerHour));

/* ───────────── hyperglycemic crises: the 2024 classification ───────────── */

export interface CrisisIn { glucose: number; bohb: number; ph: number; hco3: number; na: number; bun: number; knownDm: boolean }
export type CrisisLabel = 'dka' | 'hhs' | 'mixed' | 'euglycemic' | 'neither';
export interface CrisisOut { label: CrisisLabel; severity: 'mild' | 'moderate' | 'severe' | ''; name: string; dkaBits: boolean[]; hhsBits: boolean[]; effOsm: number; totalOsm: number; why: string[]; old2009: string }
/** The 2024 consensus rules, with what the 2009 statement would have said. */
export function classifyCrisis(i: CrisisIn): CrisisOut {
  const glucose = clamp(i.glucose, 20, 2500), bohb = clamp(i.bohb, 0, 15), ph = clamp(i.ph, 6.5, 7.8), hco3 = clamp(i.hco3, 1, 40);
  const eo = effOsm(i.na, glucose), to = totalOsm(i.na, glucose, i.bun);
  const dBit = glucose >= 200 || i.knownDm, kBit = bohb >= 3, aBit = ph < 7.3 || hco3 < 18;
  const hG = glucose >= 600, hO = eo > 300 || to > 320, hK = bohb < 3, hA = ph >= 7.3 && hco3 >= 15;
  const dka = dBit && kBit && aBit, hhs = hG && hO && hK && hA;
  const why: string[] = [];
  let label: CrisisLabel = 'neither';
  if (dka && hG && hO) label = 'mixed';
  else if (dka) label = glucose < 200 ? 'euglycemic' : 'dka';
  else if (hhs) label = 'hhs';
  let severity: CrisisOut['severity'] = '';
  if (label === 'dka' || label === 'mixed' || label === 'euglycemic') {
    severity = ph < 7 || hco3 < 10 || bohb > 6 ? 'severe' : ph <= 7.25 || hco3 < 15 ? 'moderate' : 'mild';
    why.push(`Ketones ${bohb.toFixed(1)} mmol/L (3.0 or more) with pH ${ph.toFixed(2)} and bicarbonate ${round(hco3)}: ketoacidosis.`);
    if (label === 'euglycemic') why.push('Glucose under 200 mg/dL: euglycemic ketoacidosis. Known diabetes satisfies the glucose criterion on its own, so the diagnosis never needs a high sugar.');
    if (severity === 'severe') why.push('Severe by pH, bicarbonate or ketone level: intensive care.');
  }
  if (label === 'hhs' || label === 'mixed') {
    why.push(`Glucose ${round(glucose)} mg/dL with effective osmolality ${round(eo)} (over 300) or total ${round(to)} (over 320): a hyperosmolar state.`);
    if (label === 'mixed') why.push('Both pictures at once, which happens in more than a third of crises: treat the ketoacidosis and respect the osmolality limits.');
  }
  if (label === 'neither') {
    if (!kBit && !hG) why.push('Neither ketones of 3.0 or more nor glucose of 600 or more: look for another cause of the acidosis or the confusion.');
    else if (!aBit && kBit) why.push('Ketones are up but pH and bicarbonate are normal: ketosis, not ketoacidosis (starvation, alcohol, a low-carbohydrate diet).');
    else if (hG && !hO) why.push('Glucose is 600 or more but osmolality is not raised: not HHS by the 2024 rules.');
    else if (hG && !hK) why.push('Glucose 600 or more with ketones of 3.0 or more: this is ketoacidosis, not pure HHS.');
  }
  const old2009 = glucose < 250 && kBit && aBit
    ? 'The 2009 statement needed a glucose over 250, so this presentation would have been missed.'
    : hG && eo > 300 && eo <= 320 && hK && hA
      ? 'The 2009 statement needed an effective osmolality over 320, so this would not have counted as HHS.'
      : label === 'hhs' && hco3 < 18
        ? 'The 2009 statement needed a bicarbonate over 18, so this would not have counted as HHS.'
        : 'The 2009 rules would have classed this the same way.';
  const name = label === 'dka' ? `DKA, ${severity}` : label === 'euglycemic' ? `Euglycemic DKA, ${severity}` : label === 'hhs' ? 'HHS' : label === 'mixed' ? `Mixed DKA and HHS, ketoacidosis ${severity}` : 'Neither DKA nor HHS';
  return { label, severity, name, dkaBits: [dBit, kBit, aBit], hhsBits: [hG, hO, hK, hA], effOsm: eo, totalOsm: to, why, old2009 };
}

/* ───────────── adult crisis orders ───────────── */

/** The potassium gate: insulin waits below 3.5. */
export function kGate(k: number): { act: 'hold' | 'add' | 'none'; mmolPerHour: number; mmolPerLitre: number; text: string } {
  const x = clamp(k, 1, 9);
  if (x < 3.5) return { act: 'hold', mmolPerHour: 10, mmolPerLitre: 0, text: 'Under 3.5: hold the insulin, run 10 to 20 mmol/h of potassium and start insulin once it is above 3.5. Insulin drives the last of it into the cells.' };
  if (x <= 5) return { act: 'add', mmolPerHour: 0, mmolPerLitre: 20, text: '3.5 to 5.0: add 10 to 20 mmol to each litre of fluid, aiming for 4 to 5.' };
  return { act: 'none', mmolPerHour: 0, mmolPerLitre: 0, text: 'Above 5.0: no potassium yet. Recheck in 2 hours; insulin and fluid bring it down fast.' };
}
export function insulinPlan(c: CrisisOut, weightKg: number) {
  const w = clamp(weightKg, 3, 250);
  const hhs = c.label === 'hhs';
  const rate = hhs ? 0.05 : 0.1;
  return {
    rate, unitsPerHour: round(rate * w, 1),
    sc: c.severity === 'severe' || hhs ? null : { q1: round(0.1 * w, 1), q2: round(0.2 * w, 1) },
    text: hhs ? 'HHS: 0.05 U/kg/h, or 0.1 U/kg/h if ketones are 3.0 or more, pH is under 7.30 or bicarbonate is under 18.' : 'Fixed rate 0.1 U/kg/h. No bolus unless the infusion is delayed, and then 0.1 U/kg once.',
  };
}
export const dextroseGate = (glucose: number) => (clamp(glucose, 20, 2500) < 250
  ? { add: true, text: 'Glucose under 250: add 5 to 10% dextrose and drop the insulin to 0.05 U/kg/h. The insulin is there to close the ketones, not to lower the sugar.' }
  : { add: false, text: 'Glucose 250 or above: no dextrose yet, keep the fixed-rate insulin running.' });
/** HHS rate limits, and whether this hour broke them. */
export function hhsLimits(glucoseFallPerHour: number, naFall24: number, osmFallPerHour: number) {
  const bad: string[] = [];
  if (glucoseFallPerHour > 120) bad.push(`Glucose fell ${round(glucoseFallPerHour)} mg/dL this hour; the ceiling is 90 to 120.`);
  if (naFall24 > 10) bad.push(`Sodium fell ${round(naFall24, 1)} mEq/L in 24 hours; the ceiling is 10.`);
  if (osmFallPerHour > 8) bad.push(`Effective osmolality fell ${round(osmFallPerHour, 1)} mOsm/kg this hour; the band is 3 to 8.`);
  return { ok: bad.length === 0, bad };
}

/* ───────────── children: fluids, the two-bag mix, brain injury ───────────── */

/** Holliday-Segar maintenance, mL per day and per hour. */
export function maintenance(weightKg: number) {
  const w = clamp(weightKg, 2, 150);
  const perDay = w <= 10 ? 100 * w : w <= 20 ? 1000 + 50 * (w - 10) : 1500 + 20 * (w - 20);
  return { perDay: round(perDay), perHour: round(perDay / 24, 1) };
}
/** Canadian Paediatric Society single rate: maintenance plus a 10% deficit over 36 hours. */
export function cpsRate(weightKg: number) {
  const w = clamp(weightKg, 3, 150);
  const perKg = w < 10 ? 6.5 : w < 20 ? 6 : w < 40 ? 5 : 4;
  return { perKg, perHour: Math.min(250, round(perKg * w, 1)), capped: perKg * w > 250 };
}
export interface ChildFluids { weight: number; deficitPct: number; bolusMl: number; deficitMl: number; maintPerHour: number; hours: number; hourly: number; cps: number; bagOne: number; bagTwo: number; dextrose: number; kMmolPerLitre: number; maxKPerHour: number }
/** Bolus, deficit and the two-bag split. hours = how long the deficit is spread over. */
export function childFluids(weightKg: number, deficitPct: number, hours: 24 | 36 | 48 = 48, bolusPerKg = 10, dextrose: 0 | 5 | 7.5 | 10 | 12.5 = 5): ChildFluids {
  const w = clamp(weightKg, 3, 150), pct = clamp(deficitPct, 3, 15);
  const bolusMl = round(bolusPerKg * w);
  const deficitMl = round((pct / 100) * w * 1000);
  const m = maintenance(w);
  const hourly = round(Math.max(0, deficitMl - bolusMl) / hours + m.perHour, 1);
  const frac = dextrose / 12.5;
  return {
    weight: w, deficitPct: pct, bolusMl, deficitMl, maintPerHour: m.perHour, hours, hourly,
    cps: cpsRate(w).perHour,
    bagTwo: round(hourly * frac, 1), bagOne: round(hourly * (1 - frac), 1), dextrose,
    kMmolPerLitre: 40, maxKPerHour: round(0.5 * w, 1),
  };
}
/** ISPAD brain-injury risk markers at presentation. */
export function brainRisk(i: { bun: number; ph: number; pco2: number; ageYears: number }) {
  const hits: string[] = [];
  if (fin(i.bun) > 20) hits.push('urea nitrogen above 20 mg/dL');
  if (fin(i.ph, 7.4) < 7.1) hits.push('pH under 7.1');
  if (fin(i.pco2, 40) < 21) hits.push('pCO2 under 21 mmHg');
  if (fin(i.ageYears, 30) < 5) hits.push('under 5 years old');
  return { n: hits.length, hits };
}
/** Bedside diagnosis of DKA brain injury: one diagnostic, two major, or one major and two minor. */
export function brainCriteria(diagnostic: number, major: number, minor: number) {
  const d = clamp(diagnostic, 0, 3), ma = clamp(major, 0, 3), mi = clamp(minor, 0, 5);
  const met = d >= 1 || ma >= 2 || (ma >= 1 && mi >= 2);
  return { met, text: met ? 'Criteria met: treat now and scan afterwards. Sensitivity 92% with 4% false positives.' : 'Not met yet. Keep watching for a headache or vomiting that starts during treatment, a heart rate that slows without sleep or extra volume, and a falling score.' };
}
export function osmoticDose(weightKg: number) {
  const w = clamp(weightKg, 3, 150);
  return {
    mannitolG: round(0.5 * w, 1), mannitolGHigh: round(1 * w, 1),
    salineMl: round(2.5 * w), salineMlHigh: Math.min(250, round(5 * w)),
    text: 'Mannitol 0.5 to 1 g/kg over 10 to 15 minutes, or 3% saline 2.5 to 5 mL/kg over 10 to 15 minutes (Canada: 5 mL/kg, maximum 250 mL). Raise the head of the bed and scan only after the drug is in.',
  };
}

/* ───────────── low glucose, steroid and thyroid crises ───────────── */

export type Dex = 10 | 25 | 50;
/** 0.25 to 0.5 g/kg of dextrose as mL of the chosen strength. */
export function dextroseDose(weightKg: number, strength: Dex) {
  const w = clamp(weightKg, 1, 150);
  const gPerMl = strength / 100;
  const lowG = 0.25 * w, highG = 0.5 * w;
  const cap = strength === 50 ? 50 : strength === 25 ? 100 : 250;
  return {
    strength, lowG: round(lowG, 1), highG: round(highG, 1),
    lowMl: round(Math.min(cap, lowG / gPerMl)), highMl: round(Math.min(cap, highG / gPerMl)),
    mlPerKgLow: round(0.25 / gPerMl, 1), mlPerKgHigh: round(0.5 / gPerMl, 1),
    vein: strength === 50 ? 'Sclerosing: a large vein or a central line, never an infant.' : strength === 25 ? 'Acceptable peripherally over 1 year, pushed slowly.' : 'Kind to veins: the first choice under 1 year and safe anywhere.',
  };
}
/** Glucose infusion rate in mg/kg/min from a dextrose drip. */
export const girExact = (mlPerHour: number, strength: number, weightKg: number) => (clamp(mlPerHour, 0, 1000) * (clamp(strength, 1, 70) / 100) * 1000) / (60 * clamp(weightKg, 1, 150));
export const glucagonDose = (weightKg: number) => (clamp(weightKg, 1, 200) < 20 ? { mg: 0.5, text: 'Under 20 kg: 0.5 mg intramuscularly.' } : { mg: 1, text: '20 kg or more: 1 mg intramuscularly. Nasal glucagon 3 mg is licensed from 1 year.' });
export const octreotide = (weightKg: number, adult: boolean) => (adult
  ? { mcg: 50, text: '50 mcg under the skin or by vein every 6 hours.' }
  : { mcg: Math.min(50, round(1 * clamp(weightKg, 2, 60))), text: '1 mcg/kg (maximum 50 mcg) every 6 hours.' });
/** Hydrocortisone for adrenal crisis by age, with the surface-area dose beside it. */
export function hydrocortisone(ageYears: number, bsaM2?: number) {
  const a = clamp(ageYears, 0, 90);
  const band = a < 0.115 ? { initial: 25, q6: '5 to 10 mg', label: 'birth to 6 weeks' }
    : a < 3 ? { initial: 25, q6: '10 mg', label: '6 weeks to 2 years' }
      : a < 7 ? { initial: 50, q6: '12.5 mg', label: '3 to 6 years' }
        : a < 13 ? { initial: 50, q6: '25 mg', label: '7 to 12 years' }
          : { initial: 100, q6: '25 mg, or 200 mg over 24 hours by infusion', label: 'over 12 years and adults' };
  const bsa = bsaM2 && bsaM2 > 0 ? clamp(bsaM2, 0.15, 2.5) : null;
  return { ...band, bsaLow: bsa ? round(50 * bsa) : null, bsaHigh: bsa ? round(100 * bsa) : null, salineMlPerKg: 10 };
}
export const bsaMosteller = (weightKg: number, heightCm: number) => Math.sqrt((clamp(weightKg, 2, 200) * clamp(heightCm, 40, 210)) / 3600);
/** Burch-Wartofsky point scale. */
export interface Bwps { tempF: number; cns: 0 | 10 | 20 | 30; gi: 0 | 10 | 20; hr: number; chf: 0 | 5 | 10 | 15; af: 0 | 10; trigger: 0 | 10 }
export function bwpsTemp(tempF: number) { const t = clamp(tempF, 90, 112); return t < 99 ? 0 : t < 100 ? 5 : t < 101 ? 10 : t < 102 ? 15 : t < 103 ? 20 : t < 104 ? 25 : 30; }
export function bwpsHr(hr: number) { const h = clamp(hr, 30, 260); return h < 90 ? 0 : h < 110 ? 5 : h < 120 ? 10 : h < 130 ? 15 : h < 140 ? 20 : 25; }
export function bwps(i: Bwps) {
  const score = bwpsTemp(i.tempF) + clamp(i.cns, 0, 30) + clamp(i.gi, 0, 20) + bwpsHr(i.hr) + clamp(i.chf, 0, 15) + clamp(i.af, 0, 10) + clamp(i.trigger, 0, 10);
  const band = score < 25 ? 'Storm unlikely' : score < 45 ? 'Impending storm' : score <= 60 ? 'Storm likely' : 'Storm highly likely';
  const tone: 'ok' | 'warn' | 'stop' = score < 25 ? 'ok' : score < 45 ? 'warn' : 'stop';
  return { score, band, tone, parts: { temp: bwpsTemp(i.tempF), cns: i.cns, gi: i.gi, hr: bwpsHr(i.hr), chf: i.chf, af: i.af, trigger: i.trigger } };
}

/* ───────────── potassium ───────────── */

export function kBand(k: number, neonate = false) {
  const x = clamp(k, 0.5, 10);
  const high = neonate ? 6 : 5.5;
  if (x < 2) return { band: 'Critical low', tone: 'stop' as const };
  if (x < 2.5) return { band: 'Severe low', tone: 'stop' as const };
  if (x < 3) return { band: 'Moderate low', tone: 'warn' as const };
  if (x < 3.5) return { band: 'Mild low', tone: 'warn' as const };
  if (x <= high) return { band: 'Normal', tone: 'ok' as const };
  if (x < 6) return { band: 'Mild high', tone: 'warn' as const };
  if (x < 6.5) return { band: 'Moderate high', tone: 'warn' as const };
  return { band: 'Severe high', tone: 'stop' as const };
}
export type KAgent = 'calcium' | 'insulin' | 'albuterol' | 'binder' | 'dialysis' | 'bicarb';
export interface AgentInfo { id: KAgent; name: string; dose: string; child: string; onsetMin: number; peakMin: number; durationMin: number; drop: number; note: string }
export const K_AGENTS: AgentInfo[] = [
  { id: 'calcium', name: 'Calcium', dose: '10% calcium gluconate 30 mL over 10 min, or 10% calcium chloride 10 mL over 5 min (both 6.8 mmol)', child: 'Gluconate 0.68 mL/kg (max 30 mL), or chloride 0.2 mL/kg (max 10 mL)', onsetMin: 2, peakMin: 5, durationMin: 45, drop: 0, note: 'Moves no potassium at all: it holds the membrane while the other drugs work. Repeat if the QRS stays wide.' },
  { id: 'insulin', name: 'Insulin with glucose', dose: '10 units soluble insulin with 25 g glucose; add 10% glucose at 50 mL/h for 5 h if the glucose is under 126 mg/dL', child: '0.1 unit/kg (max 10 units) with 5 mL/kg of 10% glucose, then an infusion', onsetMin: 15, peakMin: 60, durationMin: 150, drop: 0.85, note: 'The workhorse, and the commonest cause of hypoglycaemia we cause ourselves. Glucose at 0, 30, 60, 90, 120, 180, 240, 300 and 360 minutes.' },
  { id: 'albuterol', name: 'Nebulised salbutamol', dose: '10 to 20 mg nebulised, as an add-on and never alone', child: '2.5 mg at 25 kg or less, 5 mg above', onsetMin: 30, peakMin: 90, durationMin: 150, drop: 0.7, note: 'Ten times the asthma dose. It adds to insulin, and a quarter of patients barely respond.' },
  { id: 'binder', name: 'Sodium zirconium cyclosilicate', dose: '10 g three times a day for up to 72 h', child: 'Resonium 0.5 to 1 g/kg every 6 h (max 30 g)', onsetMin: 60, peakMin: 240, durationMin: 720, drop: 0.5, note: 'Takes potassium out of the body instead of hiding it in cells, but slowly: never the answer to a wide QRS.' },
  { id: 'dialysis', name: 'Haemodialysis', dose: 'Urgent for a dialysis patient with potassium 6.5 or more', child: 'Through the paediatric renal or intensive care team', onsetMin: 20, peakMin: 120, durationMin: 600, drop: 2.2, note: 'The only certain cure when potassium keeps being made (crush, tumour lysis, no kidneys). Give calcium first even when the machine is ready.' },
  { id: 'bicarb', name: 'Sodium bicarbonate', dose: 'Not used routinely in acute hyperkalaemia', child: '8.4% 1 to 3 mmol/kg over 5 min in severe hyperkalaemia with acidosis; never in the same line as calcium', onsetMin: 30, peakMin: 60, durationMin: 150, drop: 0.3, note: 'Only where a metabolic acidosis is driving the level. It does little alone and the sodium load is real.' },
];
export const K_AGENT_BY_ID = Object.fromEntries(K_AGENTS.map((a) => [a.id, a])) as Record<KAgent, AgentInfo>;
/** Potassium at time t (minutes) from the agents and when each was started. A teaching curve. */
export function kAt(k0: number, started: Partial<Record<KAgent, number>>, t: number) {
  let k = clamp(k0, 1.5, 9.5);
  for (const a of K_AGENTS) {
    const s = started[a.id];
    if (s === undefined || t < s || a.drop === 0) continue;
    const dt = t - s;
    const up = Math.min(1, dt / Math.max(1, a.peakMin - a.onsetMin + 10));
    const fade = dt > a.durationMin ? Math.max(0, 1 - (dt - a.durationMin) / 120) : 1;
    const back = a.id === 'dialysis' || a.id === 'binder' ? 1 : fade;
    k -= a.drop * up * back;
  }
  return clamp(k, 2, 9.5);
}
/** Where the glucose goes after insulin with 25 g of glucose, so the hypoglycaemia is visible. */
export function glucoseAfterInsulin(start: number, units: number, t: number, grams = 25) {
  const peakUp = (grams * 1000) / 180;
  const fall = units * 9 * Math.min(1, Math.max(0, (t - 20) / 100));
  const g = clamp(start, 40, 600) + peakUp * Math.max(0, 1 - Math.abs(t - 30) / 60) - fall;
  return clamp(g, 25, 700);
}
export interface KRepleteOut { deficitNote: string; mEq: number; ratePerHour: number; line: string; hours: number; monitor: string }
/** Potassium repletion. Adults 20 to 40 mmol a litre, up to 20 mmol/h; children 0.2 mmol/kg/h on a ward, 0.4 in critical care. */
export function kReplete(k: number, weightKg: number, adult: boolean, critical: boolean, oral: boolean): KRepleteOut {
  const x = clamp(k, 1.2, 3.6), w = clamp(weightKg, 3, 200);
  if (oral) {
    const dose = adult ? Math.min(40, 20 + (3.5 - x) * 10) : Math.min(20, round(1.5 * w, 1));
    return { deficitNote: adult ? 'Every 100 mEq of total body deficit shows as about 0.3 mEq/L in the serum, so a level of 3.0 means 150 to 200 mEq gone.' : 'Child: 1 to 2 mmol/kg a dose, maximum 20 mmol, up to 5 mmol/kg a day.', mEq: round(dose, 1), ratePerHour: 0, line: 'By mouth: the safe route whenever the patient can swallow and the ECG is normal.', hours: 0, monitor: 'Recheck in 2 to 4 hours, and check magnesium: low magnesium keeps potassium pouring into the urine.' };
  }
  const ratePerHour = adult ? (critical ? 20 : 10) : Math.min(critical ? 20 : 10, round((critical ? 0.4 : 0.2) * w, 2));
  const mEq = adult ? (x < 2.5 ? 40 : 20) : round(ratePerHour * 2, 1);
  return {
    deficitNote: adult ? '20 to 40 mmol in a litre of saline, and never in dextrose alone: the dextrose pushes a little more potassium into the cells first.' : 'Child: 0.2 mmol/kg/h on a ward for 3 hours, 0.4 mmol/kg/h in critical care.',
    mEq, ratePerHour,
    line: ratePerHour > 10 || (adult && x < 2.5) ? 'Above 10 mmol/h needs continuous cardiac monitoring. A peripheral line takes up to 40 mmol/L; above 60 mmol/L it is a central line only.' : 'A peripheral line takes up to 40 mmol/L. Burning at the site is the usual reason a drip gets slowed.',
    hours: round(mEq / Math.max(1, ratePerHour), 1),
    monitor: adult ? 'Recheck an hour after the infusion ends, and replace magnesium at the same time.' : 'Recheck an hour after it finishes, and in critical care an hour after starting as well.',
  };
}

/* ───────────── generated chemistry for the gap solver ───────────── */

export interface GasCase { id: string; name: string; story: string; na: number; cl: number; hco3: number; pco2: number; ph: number; albumin: number; glucose: number; bun: number; measuredOsm: number; lactate: number; bohb: number; answer: string[]; teach: string }
const GAS_SEEDS: Omit<GasCase, 'ph'>[] = [
  { id: 'dka', name: 'High-gap acidosis: ketoacidosis', story: '19-year-old with a week of thirst, vomiting since dawn, deep quiet breathing.', na: 132, cl: 94, hco3: 7, pco2: 19, albumin: 4.1, glucose: 528, bun: 26, measuredOsm: 296, lactate: 1.8, bohb: 6.4, answer: ['High-gap metabolic acidosis'], teach: 'Gap in the thirties with ketones of 6.4: the ketones name the acid. The osmolal gap is normal, so there is no second alcohol to chase.' },
  { id: 'lactate', name: 'High-gap acidosis: lactate', story: '71-year-old with cold mottled legs after an aortic repair, abdomen soft but tender.', na: 138, cl: 104, hco3: 12, pco2: 26, albumin: 2.4, glucose: 132, bun: 34, measuredOsm: 292, lactate: 8.6, bohb: 0.3, answer: ['High-gap metabolic acidosis'], teach: 'The raw gap looks borderline until albumin 2.4 adds 4 to it. Lactate 8.6 with a soft tender abdomen in an arteriopath is bowel until proven otherwise.' },
  { id: 'osmgap', name: 'High gap with a wide osmolal gap', story: '46-year-old found confused in a garage, breathing hard, vision blurred.', na: 140, cl: 101, hco3: 8, pco2: 22, albumin: 4, glucose: 104, bun: 14, measuredOsm: 344, lactate: 2.6, bohb: 0.2, answer: ['High-gap metabolic acidosis', 'Wide osmolal gap'], teach: 'A gap acidosis with an osmolal gap around 50: an unmeasured small molecule. Call the poison centre; a normal osmolal gap never excludes it, because the parent alcohol may already be metabolised.' },
  { id: 'diarrhoea', name: 'Normal-gap acidosis', story: '3-year-old, five days of watery stools, sunken eyes, drinking eagerly.', na: 134, cl: 112, hco3: 12, pco2: 26, albumin: 3.8, glucose: 86, bun: 18, measuredOsm: 282, lactate: 1.4, bohb: 0.6, answer: ['Normal-gap (hyperchloraemic) metabolic acidosis'], teach: 'Gap around 10 with a chloride of 112: bicarbonate left through the gut and chloride took its place. Fluid, not bicarbonate.' },
  { id: 'saline', name: 'Normal-gap acidosis from the drip', story: '58-year-old on the ward 14 hours after 6 litres of 0.9% saline for pancreatitis.', na: 141, cl: 118, hco3: 16, pco2: 32, albumin: 3.6, glucose: 148, bun: 16, measuredOsm: 296, lactate: 1.2, bohb: 0.2, answer: ['Normal-gap (hyperchloraemic) metabolic acidosis'], teach: 'A small gap with a chloride of 118: the saline did this. A balanced crystalloid avoids it, and in DKA it is linked to faster resolution.' },
  { id: 'mixed', name: 'Gap acidosis and a metabolic alkalosis', story: '63-year-old with ten days of vomiting from gastric outlet obstruction, now drowsy and passing little urine.', na: 136, cl: 82, hco3: 22, pco2: 44, albumin: 3.9, glucose: 180, bun: 62, measuredOsm: 306, lactate: 4.2, bohb: 0.4, answer: ['High-gap metabolic acidosis', 'Metabolic alkalosis'], teach: 'The bicarbonate looks almost normal, but the gap is in the thirties and the delta ratio is well over 2: the vomiting alkalosis is hiding a lactic acidosis.' },
  { id: 'resp', name: 'Gap acidosis with a respiratory alkalosis', story: '24-year-old with ringing ears, nausea and fast deep breathing after taking a handful of tablets.', na: 139, cl: 101, hco3: 14, pco2: 18, albumin: 4.2, glucose: 92, bun: 12, measuredOsm: 290, lactate: 2.4, bohb: 0.5, answer: ['High-gap metabolic acidosis', 'Respiratory alkalosis'], teach: 'A raised gap with a pCO2 well below what Winter expects: two primary disorders. Ringing ears with this pair is salicylate until the level says otherwise, and the Poisoned patient page carries the care.' },
  { id: 'chronic', name: 'Chronic CO2 retention', story: '70-year-old with emphysema, a little more breathless on home oxygen.', na: 140, cl: 94, hco3: 34, pco2: 62, albumin: 3.9, glucose: 110, bun: 20, measuredOsm: 294, lactate: 1.1, bohb: 0.2, answer: ['Respiratory acidosis', 'Metabolic alkalosis'], teach: 'The kidney has kept about 3.5 mmol of bicarbonate for every 10 mmHg of chronic CO2. Treat the breathing, not the number.' },
  { id: 'uraemia', name: 'High-gap acidosis of kidney failure', story: '55-year-old who missed two dialysis sessions, breathless and swollen.', na: 134, cl: 98, hco3: 13, pco2: 28, albumin: 3.2, glucose: 120, bun: 96, measuredOsm: 330, lactate: 1.3, bohb: 0.3, answer: ['High-gap metabolic acidosis'], teach: 'A gap acidosis with urea doing the osmolality: measured and calculated osmolality agree once urea is counted, so there is no osmolal gap.' },
  { id: 'eudka', name: 'Euglycemic ketoacidosis', story: '38-year-old on an SGLT2 inhibitor, three days of nausea after a dental abscess, glucose 174.', na: 137, cl: 99, hco3: 11, pco2: 25, albumin: 4, glucose: 174, bun: 18, measuredOsm: 294, lactate: 1.5, bohb: 5.2, answer: ['High-gap metabolic acidosis'], teach: 'A wide gap with ketones of 5.2 and a glucose of 174. The 2024 rules diagnose on the ketones and the pH, and known diabetes satisfies the glucose criterion by itself.' },
];
export function gasCase(seed: number): GasCase {
  const r = rng(seed);
  const base = pick(GAS_SEEDS, r());
  const j = (v: number, n: number, dp = 0) => round(v + (r() * 2 - 1) * n, dp);
  const na = j(base.na, 2), hco3 = clamp(j(base.hco3, 1), 3, 40), pco2 = clamp(j(base.pco2, 2), 10, 80);
  const ph = round(6.1 + Math.log10(hco3 / (0.03 * pco2)), 2);
  return { ...base, na, cl: j(base.cl, 2), hco3, pco2, ph, glucose: j(base.glucose, base.glucose > 300 ? 30 : 8), bun: j(base.bun, 3), measuredOsm: j(base.measuredOsm, 3), lactate: Math.max(0.4, j(base.lactate, 0.3, 1)), bohb: Math.max(0.1, j(base.bohb, 0.3, 1)), albumin: j(base.albumin, 0.2, 1) };
}
/** Read a gas in order: acidaemia, gap, delta, compensation, osmolal gap. */
export function readGas(c: { na: number; cl: number; hco3: number; pco2: number; ph: number; albumin: number; glucose: number; bun: number; measuredOsm: number }) {
  const ag = anionGap(c.na, c.cl, c.hco3), agc = agAlbumin(ag, c.albumin);
  const w = winterRead(c.hco3, c.pco2), d = deltaBand(agc, c.hco3), og = osmolalGap(c.measuredOsm, c.na, c.glucose, c.bun);
  const list: string[] = [];
  if (c.ph < 7.35) list.push('Acidaemia');
  else if (c.ph > 7.45) list.push('Alkalaemia');
  else list.push('pH inside the range, which with abnormal numbers means two disorders cancelling out');
  if (agc > 12) list.push(`High-gap metabolic acidosis (gap ${round(ag)}, albumin-corrected ${round(agc)})`);
  else if (c.hco3 < 22) list.push(`Normal-gap metabolic acidosis (gap ${round(ag)}, corrected ${round(agc)})`);
  if (c.hco3 > 26) list.push('Metabolic alkalosis');
  if (w.tone === 'warn') list.push(w.text.includes('above') ? 'Added respiratory acidosis' : 'Added respiratory alkalosis');
  if (og > 10) list.push(`Wide osmolal gap (${round(og)})`);
  return { ag, agc, winter: w, delta: d, osmGap: og, list };
}

/* ───────────── simulators: the DKA hour and the sodium run ───────────── */

export interface DkaState { t: number; glucose: number; k: number; hco3: number; bohb: number; cNa: number; bun: number; ph: number; deficitL: number; hr: number; sbp: number; rr: number; gcs: number; events: string[]; dead: boolean }
export interface DkaOrders { fluidMlPerHour: number; insulinPerKg: number; kMmolPerHour: number; dextrose: 0 | 5 | 10 }
export interface DkaSetup { weightKg: number; child: boolean }
export type DkaKind = 'adult-dka' | 'child-dka' | 'hhs' | 'euglycemic';
export function dkaStart(kind: DkaKind): { state: DkaState; setup: DkaSetup; label: string } {
  const s = (o: Partial<DkaState>): DkaState => ({ t: 0, glucose: 520, k: 5.4, hco3: 8, bohb: 6.1, cNa: 142, bun: 24, ph: 7.08, deficitL: 6, hr: 124, sbp: 96, rr: 30, gcs: 15, events: [], dead: false, ...o });
  if (kind === 'child-dka') return { state: s({ glucose: 466, k: 4.6, hco3: 7, bohb: 5.8, cNa: 141, bun: 22, ph: 7.05, deficitL: 2.4, hr: 142, sbp: 92, rr: 36 }), setup: { weightKg: 24, child: true }, label: '8-year-old, 24 kg, first presentation, severe DKA' };
  if (kind === 'hhs') return { state: s({ glucose: 1080, k: 4.9, hco3: 20, bohb: 1.2, cNa: 158, bun: 58, ph: 7.33, deficitL: 9, hr: 112, sbp: 88, rr: 20, gcs: 12 }), setup: { weightKg: 76, child: false }, label: '78-year-old from a care home, glucose 1080, drowsy: HHS' };
  if (kind === 'euglycemic') return { state: s({ glucose: 182, k: 4.2, hco3: 10, bohb: 5.4, cNa: 138, bun: 18, ph: 7.12, deficitL: 4 }), setup: { weightKg: 70, child: false }, label: '38-year-old on an SGLT2 inhibitor, glucose 182, ketones 5.4' };
  return { state: s({}), setup: { weightKg: 80, child: false }, label: '27-year-old whose pump failed yesterday, severe DKA' };
}
/** One hour of treatment. Pure: a state and the orders in, the next state out. */
export function dkaStep(st: DkaState, o: DkaOrders, setup: DkaSetup): DkaState {
  const w = clamp(setup.weightKg, 5, 200);
  const fluid = clamp(o.fluidMlPerHour, 0, 2000) / 1000;
  const ins = clamp(o.insulinPerKg, 0, 0.2);
  const ev: string[] = [];
  if (st.k < 3.5 && ins > 0) ev.push('Insulin with a potassium under 3.5: the level fell further and the T waves flattened. Hold insulin until potassium is above 3.5.');
  const dexGrams = o.dextrose * 10 * fluid;
  const glucoseDrop = ins * 600 + fluid * 18 - (dexGrams * 10) / (0.6 * w) * 1.4;
  const glucose = clamp(st.glucose - glucoseDrop, 30, 2000);
  const ketoneDrop = ins * 6;
  const bohb = clamp(st.bohb - Math.max(0, ketoneDrop), 0, 15);
  const hco3 = clamp(st.hco3 + Math.max(0, st.bohb - bohb) * 2.1 + fluid * 0.2, 2, 30);
  const ph = clamp(6.1 + Math.log10(hco3 / (0.03 * clamp(1.5 * hco3 + 8, 10, 60))), 6.6, 7.6);
  const kIn = clamp(o.kMmolPerHour, 0, 40) / (0.4 * w);
  const k = clamp(st.k - ins * 3.2 - fluid * 0.1 + kIn, 1.8, 8);
  const deficitL = Math.max(0, st.deficitL - fluid * 0.85);
  const cNa = clamp(st.cNa - fluid * 1.1, 120, 175);
  const na = measuredFromCorrected(cNa, glucose);
  const osmNow = effOsm(na, glucose), osmBefore = effOsm(measuredFromCorrected(st.cNa, st.glucose), st.glucose);
  const bun = clamp(st.bun - fluid * 1.6, 5, 90);
  const hr = clamp(st.hr - fluid * 6 + (k > 7 ? -20 : 0), 40, 180);
  const sbp = clamp(st.sbp + fluid * 7 - (deficitL > 4 ? 1 : 0), 60, 150);
  const rr = clamp(14 + (30 - hco3) * 0.75, 12, 44);
  let gcs = st.gcs;
  if (glucose < 70) { ev.push(`Glucose ${round(glucose)}: hypoglycaemia. A glucose under 40 during treatment carries about four times the odds of death. Dextrose now, and put it in the fluid.`); gcs = Math.min(gcs, 13); }
  if (k < 3) ev.push(`Potassium ${k.toFixed(1)}: a treatment potassium of 2.5 or less carries about five times the odds of death. Replace at 10 to 20 mmol/h and recheck in an hour.`);
  if (k > 6.5) ev.push(`Potassium ${k.toFixed(1)}: get a 12-lead ECG and give no more potassium.`);
  if (glucose < 250 && o.dextrose === 0 && ins > 0) ev.push('Glucose is under 250 with no dextrose running. The insulin has to keep going to close the ketones, so hang 5 to 10% dextrose and drop to 0.05 U/kg/h.');
  if (st.glucose - glucose > 120) ev.push(`Glucose fell ${round(st.glucose - glucose)} mg/dL in an hour. The ceiling is 90 to 120 in a hyperosmolar patient, and in a child a steep fall means dextrose sooner.`);
  if (osmBefore - osmNow > 8) ev.push(`Effective osmolality fell ${round(osmBefore - osmNow, 1)} mOsm/kg this hour; the band is 3 to 8. Slow the fluid and let the sodium rise as the sugar falls.`);
  if (setup.child && (osmBefore - osmNow > 8 || st.glucose - glucose > 120) && st.t >= 3) { ev.push('Headache and vomiting have started and the heart rate has dropped 24 beats without sleep: treat for brain injury. Mannitol 0.5 to 1 g/kg or 3% saline 2.5 to 5 mL/kg, raise the head, scan afterwards.'); gcs = Math.min(gcs, 12); }
  if (ins === 0 && st.t >= 2 && bohb > 3 && st.k >= 3.5) ev.push('No insulin this hour with ketones still above 3: fluid alone will not close the gap.');
  if (gcs < 15 && hco3 > 15 && glucose > 70 && k > 3.5) gcs = Math.min(15, gcs + 1);
  const dead = k > 7.8 || glucose < 35;
  return { t: st.t + 1, glucose, k, hco3, bohb, cNa, bun, ph, deficitL, hr, sbp, rr, gcs, events: ev, dead };
}
export const dkaResolved = (st: DkaState) => st.bohb < 0.6 && (st.ph >= 7.3 || st.hco3 >= 18);
export const hhsResolved = (st: DkaState) => effOsm(measuredFromCorrected(st.cNa, st.glucose), st.glucose) < 300 && st.glucose < 250 && st.gcs >= 14;

export interface NaState { t: number; na: number; rise: number; urineMlPerHour: number; symptoms: 'severe' | 'mild' | 'none'; events: string[] }
export interface NaOrders { bolus: boolean; infusionMlPerHour: number; d5w: number; desmopressin: boolean }
/** One hour of a hyponatraemia run. */
export function naStep(st: NaState, o: NaOrders, weightKg: number, highRisk: boolean, water: Who = 'man'): NaState {
  const body = tbw(clamp(weightKg, 10, 200), water);
  const ev: string[] = [];
  const perLitre3 = adrogueMadias(513, 0, st.na, body);
  const perLitreD5 = adrogueMadias(0, 0, st.na, body);
  let na = st.na;
  if (o.bolus) na += perLitre3 * 0.1;
  na += perLitre3 * (clamp(o.infusionMlPerHour, 0, 200) / 1000);
  na += perLitreD5 * (clamp(o.d5w, 0, 1500) / 1000);
  const diuresis = st.urineMlPerHour > 100 && !o.desmopressin ? (st.urineMlPerHour / 1000) * (st.na / body) * 0.55 : 0;
  na += diuresis;
  na = clamp(na, 100, 160);
  const urine = o.desmopressin ? 30 : clamp(st.urineMlPerHour + (st.na > 118 ? 60 : 10), 20, 600);
  const rise = round(na - (st.na - st.rise), 2);
  const lim = naLimit(highRisk);
  if (diuresis > 0.4) ev.push(`Urine ${round(st.urineMlPerHour)} mL/h: the kidney is doing the correcting now. Above 100 mL/h, recheck the sodium every 2 hours.`);
  if (rise > lim.cap24) ev.push(`Sodium is up ${rise} mEq/L in ${st.t + 1} hours, past the ${lim.cap24} mEq/L ceiling for 24 hours. Re-lower it: 5% dextrose at 3 mL/kg/h (the European guideline uses 10) with desmopressin 2 mcg every 6 to 8 hours.`);
  else if (rise > lim.target && st.symptoms === 'none') ev.push(`Up ${rise} mEq/L: past the ${lim.target} mEq/L target for the day. Stop the hypertonic saline.`);
  const symptoms: NaState['symptoms'] = rise >= 4 && st.symptoms === 'severe' ? 'mild' : rise >= 6 && st.symptoms === 'mild' ? 'none' : st.symptoms;
  if (symptoms !== st.symptoms) ev.push(`A ${round(rise, 1)} mEq/L rise has settled the symptoms, and that is the whole aim of the first boluses: 4 to 6 mEq/L, not a normal sodium.`);
  return { t: st.t + 1, na, rise, urineMlPerHour: urine, symptoms, events: ev };
}

/* ───────────── self-tests (hand-worked) ───────────── */

export const TESTS: SelfTest[] = [
  ['corrected sodium 128 at glucose 600', correctedNa(128, 600), 136, 0.01],
  ['effective osmolality, sodium 136 and glucose 600', effOsm(136, 600), 305.33, 0.02],
  ['total osmolality, sodium 140, glucose 180, urea nitrogen 28', totalOsm(140, 180, 28), 300, 0.02],
  ['anion gap 140 - 100 - 10', anionGap(140, 100, 10), 30, 0.001],
  ['albumin-corrected gap, 14 at albumin 2.0', agAlbumin(14, 2), 19, 0.001],
  ['delta ratio, gap 30 and bicarbonate 10', deltaRatio(30, 10), 1.2857, 0.001],
  ["Winter's expected pCO2 at bicarbonate 10", winter(10).mid, 23, 0.001],
  ['osmolal gap: measured 344, sodium 140, glucose 104, urea nitrogen 14', osmolalGap(344, 140, 104, 14), 53.22, 0.05],
  ['dextrose 0.25 g/kg as mL of 10% in a 20 kg child', dextroseDose(20, 10).lowMl, 50, 0.001],
  ['dextrose 0.5 g/kg as mL of 25% in a 20 kg child', dextroseDose(20, 25).highMl, 40, 0.001],
  ['Adrogue-Madias: 3% saline, sodium 110, body water 42 L', adrogueMadias(513, 0, 110, 42), 9.372, 0.005],
  ['free water deficit, 70 kg man at sodium 160', freeWaterDeficit(70, 160, 'man'), 6, 0.01],
  ['Holliday-Segar maintenance per hour at 20 kg', maintenance(20).perHour, 62.5, 0.01],
  ['Canadian hourly rate for a 30 kg child', cpsRate(30).perHour, 150, 0.01],
  ['child deficit volume, 24 kg at 10%', childFluids(24, 10).deficitMl, 2400, 0.001],
  ['two bags: 5% dextrose takes 0.4 of the rate from the 12.5% bag', childFluids(24, 10, 48, 10, 5).bagTwo / childFluids(24, 10, 48, 10, 5).hourly, 0.4, 0.002],
  ['Burch-Wartofsky: 103 F, delirium, vomiting, pulse 134, mild failure, fibrillation, trigger', bwps({ tempF: 103, cns: 20, gi: 10, hr: 134, chf: 5, af: 10, trigger: 10 }).score, 100, 0.001],
  ['child potassium repletion rate, 20 kg on a ward', kReplete(2.8, 20, false, false, false).ratePerHour, 4, 0.001],
  ['3% saline bolus for a 24 kg child', threePct(24, 'child').bolusMl, 72, 0.001],
  ['glucose infusion rate: 10% at 60 mL/h in a 10 kg child', girExact(60, 10, 10), 10, 0.01],
];

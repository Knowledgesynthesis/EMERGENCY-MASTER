import type { SelfTest } from './types';

// Ear, nose, throat, neck, teeth, jaw: doses, scores and the teaching models behind the drawings. No React.
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
export const r1 = (v: number) => Math.round(v * 10) / 10;

/* ── ear infection ── */
/** Amoxicillin for ear infection: 45 mg/kg per dose twice a day, max 2,000 mg a dose. mL at 400 mg per 5 mL. */
export const amoxEar = (kg: number) => { const mg = Math.min(45 * kg, 2000); return { mg: Math.round(mg), ml: r1((mg / 400) * 5) }; };
export interface AomIn { months: number; both: boolean; severe: boolean; pus: boolean }
export interface AomOut { act: 'treat' | 'choice'; days: string; why: string }
export function aomPlan({ months, both, severe, pus }: AomIn): AomOut {
  const days = months < 24 || severe ? '10 days' : months < 72 ? '7 days' : '5 to 7 days';
  if (months < 6) return { act: 'treat', days, why: 'Under 6 months: treat every time. A baby this young with fever also needs the fever work-up.' };
  if (severe) return { act: 'treat', days, why: 'Severe: strong pain, pain for 48 hours, or 39 °C (102.2 °F) or more.' };
  if (pus) return { act: 'treat', days, why: 'Pus runs from the ear: treat.' };
  if (months < 24 && both) return { act: 'treat', days, why: 'Both ears under 2 years: treat.' };
  return { act: 'choice', days, why: months < 24 ? 'One ear, 6 to 23 months, not severe: treat now or watch 48 to 72 hours with a sure way back.' : 'Two years or older and not severe: treat now or watch 48 to 72 hours with a sure way back.' };
}
export const ageM = (m: number) => (m < 24 ? `${m} months` : `${Math.floor(m / 12)} years`);
/** Rough middle weight for an age, only to move the weight slider to a sensible start. */
export const midWeight = (m: number) => Math.round(m <= 12 ? 3.5 + m * 0.52 : 10 + (m - 12) * 0.19);

/* ── eardrum pictures ── */
export type Drum = 'normal' | 'aom' | 'ome' | 'perf' | 'chol' | 'aoe';
export const DRUMS: Drum[] = ['normal', 'aom', 'ome', 'perf', 'chol', 'aoe'];

/* ── tuning fork ── */
export type Loss = 'none' | 'condR' | 'condL' | 'snR' | 'snL';
export const LOSSES: Loss[] = ['condR', 'snL', 'none', 'snR', 'condL'];
/** Loudness 0 to 1 in each ear for each place of the fork. A picture of the rule, not a measurement. */
export function hear(loss: Loss, place: 'mid' | 'boneR' | 'airR' | 'boneL' | 'airL'): { R: number; L: number } {
  const one = (side: 'R' | 'L') => {
    const cond = loss === (`cond${side}` as Loss), sn = loss === (`sn${side}` as Loss);
    if (place === 'mid') return cond ? 0.9 : sn ? 0.2 : 0.55;
    if (place === `bone${side}`) return cond ? 0.7 : sn ? 0.25 : 0.5;
    if (place === `air${side}`) return cond ? 0.25 : sn ? 0.4 : 0.9;
    return 0;
  };
  return { R: one('R'), L: one('L') };
}
export const weber = (loss: Loss): 'R' | 'L' | 'middle' => { const h = hear(loss, 'mid'); return Math.abs(h.R - h.L) < 0.01 ? 'middle' : h.R > h.L ? 'R' : 'L'; };
/** Rinne positive (normal) when air is louder than bone. */
export const rinne = (loss: Loss, side: 'R' | 'L') => hear(loss, side === 'R' ? 'airR' : 'airL')[side] > hear(loss, side === 'R' ? 'boneR' : 'boneL')[side];

/* ── nosebleed: a teaching model of flow (mL per minute) ── */
export type Pinch = 'none' | 'soft' | 'bone';
export type Pack = 'none' | 'resorb' | 'foam' | 'balloon';
export interface NoseCase { id: string; name: string; story: string; back: boolean; base: number; need: number; stay: number; thinner: boolean; kg: number; hr: number; sbp: number; dbp: number; mlkg: number }
export interface NoseCtl { pinch: Pinch; lean: 'forward' | 'back'; spray: boolean; txa: boolean; burn: boolean; pack: Pack }
export interface NoseSim { t: number; out: number; swallowed: number; clot: number; held: number }
export const NOSE_START: NoseSim = { t: 0, out: 0, swallowed: 0, clot: 0, held: 0 };
export const NOSE_CTL: NoseCtl = { pinch: 'none', lean: 'forward', spray: false, txa: false, burn: false, pack: 'none' };
export const NOSE_CASES: NoseCase[] = [
  { id: 'child', name: 'Girl, 6 years', story: 'Dry air, nose picking. Bleeding from the right nostril for 10 minutes. Father holds the bridge of the nose and has her head tipped back.', back: false, base: 3, need: 5, stay: 0, thinner: false, kg: 21, hr: 112, sbp: 98, dbp: 60, mlkg: 75 },
  { id: 'thin', name: 'Man, 68 years, on apixaban', story: 'Left nostril, one hour, on and off. BP 172/94. He keeps letting go to look at the tissue.', back: false, base: 6, need: 10, stay: 0.4, thinner: true, kg: 84, hr: 92, sbp: 172, dbp: 94, mlkg: 70 },
  { id: 'back', name: 'Woman, 74 years', story: 'Both nostrils, and she spits blood. You see it run down the back of the throat. No point seen in front.', back: true, base: 14, need: 10, stay: 1, thinner: false, kg: 66, hr: 98, sbp: 148, dbp: 82, mlkg: 65 },
];
export const packStops = (c: NoseCase, p: Pack) => (p === 'none' ? 1 : p === 'balloon' ? 0.03 : c.back ? 0.65 : 0.03);
export function noseFlow(c: NoseCase, k: NoseCtl, clot: number) {
  const press = k.pinch === 'soft' ? (c.back ? 0.9 : 0.12) : k.pinch === 'bone' ? 0.92 : 1;
  const held = 1 - clamp(clot, 0, 1) * (1 - c.stay * (k.spray && !c.back ? 0.4 : 1));
  const burned = k.burn && !c.back ? 0.02 : 1;
  return c.base * press * held * burned * (k.spray ? 0.6 : 1) * packStops(c, k.pack);
}
/** Cautery needs a dry, visible point in the front of the nose. */
export const canBurn = (c: NoseCase, k: NoseCtl, clot: number) => !c.back && noseFlow(c, { ...k, pinch: 'none', burn: false }, clot) <= c.base * 0.45;
export function noseStep(s: NoseSim, c: NoseCase, k: NoseCtl, dt: number): NoseSim {
  const f = noseFlow(c, k, s.clot) * dt;
  const good = k.pinch === 'soft' && !c.back;
  const held = good ? s.held + dt : 0;
  const clot = good ? Math.min(1, Math.max(s.clot, held / c.need)) : s.clot >= 1 ? 1 : s.clot * 0.6;
  const back = c.back ? 0.6 : k.lean === 'back' ? 0.7 : 0.05;
  return { t: s.t + dt, out: s.out + f * (1 - back), swallowed: s.swallowed + f * back, clot, held };
}
export function noseVitals(c: NoseCase, s: NoseSim) {
  const f = clamp((s.out + s.swallowed) / (c.kg * c.mlkg), 0, 0.4);
  return { hr: Math.round(c.hr + f * 160), sbp: Math.round(c.sbp - Math.max(0, f - 0.12) * 220), dbp: Math.round(c.dbp - Math.max(0, f - 0.12) * 120), spo2: 98, rr: Math.round((c.kg < 30 ? 22 : 16) + f * 30), frac: f };
}

/* ── strep ── */
export interface ThroatIn { age: number; fever: boolean; noCough: boolean; nodes: boolean; tonsil: boolean }
export const mcIsaac = (x: ThroatIn) => Math.max(0, Number(x.fever) + Number(x.noCough) + Number(x.nodes) + Number(x.tonsil) + (x.age < 15 ? 1 : x.age >= 45 ? -1 : 0));
export const STREP_BAND = [
  { label: '0 to 1', lo: 7.6, hi: 13.1 }, { label: '2 to 3', lo: 20.8, hi: 33.6 }, { label: '4 to 5', lo: 50.7, hi: 69.3 },
];
export const strepBand = (score: number) => (score <= 1 ? 0 : score <= 3 ? 1 : 2);
/** Once-a-day amoxicillin for strep: 50 mg/kg, max 1,000 mg. */
export const amoxStrep = (kg: number) => { const mg = Math.min(50 * kg, 1000); return { mg: Math.round(mg), ml: r1((mg / 400) * 5) }; };
export const benzathine = (kg: number) => (kg < 27 ? 600000 : 1200000);
export const cephalexin = (kg: number) => Math.round(Math.min(20 * kg, 500));
export const clinda = (kg: number) => Math.round(Math.min(7 * kg, 300));
export const azithro = (kg: number) => [Math.round(Math.min(12 * kg, 500)), Math.round(Math.min(6 * kg, 250))];
/** Dexamethasone once for sore throat pain: 0.6 mg/kg, max 10 mg. */
export const dexaThroat = (kg: number) => r1(Math.min(0.6 * kg, 10));
/** C1 inhibitor (Berinert) 20 IU/kg. */
export const c1inh = (kg: number) => Math.round(20 * kg);

/* ── neck film ── */
/** Upper limit in mm of the tissue in front of the spine on a side film. */
export const pvLimit = (age: number) => ({ c2: 7, c6: age < 15 ? 14 : 22 });
/** The same on CT, neck neutral, by age (Vermess 2012 for 0 to 15 years; Rojas 2009 for adults). */
export const pvLimitCt = (age: number) => (age < 3 ? { c2: 7.6, c6: 9 } : age < 7 ? { c2: 8.4, c6: 9.8 } : age < 11 ? { c2: 6.8, c6: 12.1 } : age < 16 ? { c2: 6.8, c6: 14.5 } : { c2: 6, c6: 18 });
export type Film = 'normal' | 'epi' | 'rpa' | 'croup' | 'trach' | 'coin' | 'bent';
export const FILMS: Film[] = ['epi', 'rpa', 'normal', 'croup', 'bent', 'coin', 'trach'];

/* ── teeth ── */
export type ToothName = 'incisor' | 'canine' | 'premolar' | 'molar1' | 'molar2' | 'molar3';
/** Permanent eruption windows in years (MSD table). */
export const ERUPT: Record<ToothName, [number, number]> = { molar1: [5, 7], incisor: [5, 11], premolar: [8, 12], canine: [9, 13], molar2: [10, 13], molar3: [17, 25] };
export const frontTooth = (age: number): 'baby' | 'either' | 'adult' => (age < ERUPT.incisor[0] ? 'baby' : age >= ERUPT.incisor[1] ? 'adult' : 'either');
export type Medium = 'milk' | 'hbss' | 'saliva' | 'saline' | 'water' | 'tissue';
export const MEDIA: { id: Medium; name: string; rank: number; slow: number }[] = [
  { id: 'milk', name: 'Cold milk', rank: 1, slow: 0.1 }, { id: 'hbss', name: 'Balanced salt solution', rank: 2, slow: 0.1 }, { id: 'saliva', name: 'Saliva (spit cup or cheek)', rank: 3, slow: 0.35 },
  { id: 'saline', name: 'Saline', rank: 4, slow: 0.4 }, { id: 'water', name: 'Water', rank: 5, slow: 0.75 }, { id: 'tissue', name: 'Dry tissue', rank: 6, slow: 1 },
];
const mediumOf = (m: Medium) => MEDIA.find((x) => x.id === m) ?? MEDIA[0];
/** Living root cells 0 to 1: a drawing aid fitted to the 15 and 60 minute marks, not measured data. */
export const rootAlive = (dry: number, wet: number, m: Medium) => { const eq = Math.max(0, dry + wet * mediumOf(m).slow); return clamp(eq <= 15 ? 1 - eq * 0.008 : 0.88 * (1 - (eq - 15) / 45), 0, 1); };
export type RootClass = 'likely' | 'maybe' | 'dead';
/** The three root states of the 2020 dental trauma guideline. A dry tissue counts as dry time. */
export function rootClass(dry: number, wet: number, m: Medium): RootClass {
  const d = m === 'tissue' ? dry + wet : dry;
  if (d > 60 || (m !== 'tissue' && d + wet * mediumOf(m).slow > 60)) return 'dead';
  return d + (m === 'tissue' ? 0 : wet) <= 15 ? 'likely' : 'maybe';
}

/* ── jaw ── */
/** Condyle on its way home. down and back are 0 to 10. Backward pull locks until the condyle is below the bump. */
export function jawPos(down: number, back: number) {
  const d = clamp(down, 0, 10), b = clamp(back, 0, 10);
  const clear = d >= 6; const moved = clear ? b : Math.min(b, 1.5);
  const home = clear && b >= 9;
  return { clear, moved, home, jam: !clear && b > 1.5 };
}
export function postTest(pre: number, sens: number, spec: number, positive: boolean) {
  const p = clamp(pre, 0.001, 0.999); const a = positive ? sens * p : (1 - sens) * p; const b = positive ? (1 - spec) * (1 - p) : spec * (1 - p);
  return a / (a + b);
}

const k0: NoseCtl = { ...NOSE_CTL, pinch: 'soft' };
let sim = NOSE_START; for (let i = 0; i < 20; i++) sim = noseStep(sim, NOSE_CASES[0], k0, 0.25);
export const TESTS: SelfTest[] = [
  ['en ear amoxicillin 12 kg, mg per dose', amoxEar(12).mg, 540, 0],
  ['en ear amoxicillin 12 kg, mL', amoxEar(12).ml, 6.8, 1e-9],
  ['en ear amoxicillin cap at 50 kg', amoxEar(50).mg, 2000, 0],
  ['en strep amoxicillin 16 kg', amoxStrep(16).mg, 800, 0],
  ['en strep amoxicillin 16 kg, mL', amoxStrep(16).ml, 10, 1e-9],
  ['en strep amoxicillin cap 30 kg', amoxStrep(30).mg, 1000, 0],
  ['en McIsaac child 7, all four', mcIsaac({ age: 7, fever: true, noCough: true, nodes: true, tonsil: true }), 5, 0],
  ['en McIsaac adult 50, two signs', mcIsaac({ age: 50, fever: true, noCough: true, nodes: false, tonsil: false }), 1, 0],
  ['en film limit C6 at 4 years', pvLimit(4).c6, 14, 0],
  ['en film limit C6 adult', pvLimit(30).c6, 22, 0],
  ['en dexamethasone 12 kg', dexaThroat(12), 7.2, 1e-9],
  ['en dexamethasone cap', dexaThroat(40), 10, 0],
  ['en front tooth at 4 years is a baby tooth', frontTooth(4) === 'baby' ? 1 : 0, 1, 0],
  ['en first permanent molar from', ERUPT.molar1[0], 5, 0],
  ['en root class 70 min dry is dead', rootClass(70, 0, 'milk') === 'dead' ? 1 : 0, 1, 0],
  ['en C1 inhibitor 70 kg', c1inh(70), 1400, 0],
  ['en child nosebleed clots after 5 min', sim.clot, 1, 1e-9],
  // 0.5*0.05/(0.5*0.05+0.5*0.68) = 0.0685
  ['en jaw risk after a negative blade test at 50 percent', postTest(0.5, 0.95, 0.68, false), 0.0685, 0.0005],
];

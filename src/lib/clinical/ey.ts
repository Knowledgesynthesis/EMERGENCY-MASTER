import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// Eye emergencies: acuity, pressure, washing, orbit pressure, doses, seeded patients. No React here.
export const clampEy = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const pick = <T,>(R: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(R() * a.length))];

/* ── acuity */
export const logmar = (denominator: number) => Math.log10(Math.max(1, denominator) / 20);
export const snellen = (lm: number) => Math.round(20 * 10 ** lm);

/* ── pressure bands (mmHg) */
export type Band = 'low' | 'normal' | 'raised' | 'consult' | 'act';
export const iopBand = (p: number): Band => (p < 8 ? 'low' : p <= 21 ? 'normal' : p <= 30 ? 'raised' : p <= 40 ? 'consult' : 'act');

/* ── doses */
const capped = (mgkg: number, kg: number, max: number) => Math.min(max, Math.round(mgkg * Math.max(0, kg)));
/** Acetazolamide IV for a child: 5 to 10 mg/kg every 6 h, held at the adult first dose of 500 mg. */
export const aczChild = (kg: number): [number, number] => [capped(5, kg, 500), capped(10, kg, 500)];
export const globeDrugs = (kg: number) => ({ vanc: capped(15, kg, 1500), ceftaz: capped(50, kg, 2000), ondansetron: Math.min(12, r1(0.15 * Math.max(0, kg))) });
export const lidDrugs = (kg: number) => ({
  cephalexin: capped(20, kg, 1000), amoxclav: capped(45, kg, 2000), ampsulb: capped(75, kg, 2000),
  ceftriaxone: capped(50, kg, 2000), metronidazole: capped(10, kg, 500),
});
export const babyDrugs = (kg: number) => ({ ceftriaxone: [capped(25, kg, 250), capped(50, kg, 250)] as [number, number], erythroPerDose: r1((50 * kg) / 4), acyclovir: Math.round(20 * kg) });

/* ── hyphema grade by share of the front chamber filled */
export const hyphemaGrade = (f: number) => (f <= 0 ? 0 : f < 1 / 3 ? 1 : f <= 0.5 ? 2 : f < 1 ? 3 : 4);

/* ── acute angle closure: teaching model of pressure after drugs. Times in minutes. */
export type AngleDrug = 'timolol' | 'brimonidine' | 'acetazolamide' | 'pilocarpine' | 'laser';
export type AngleLog = Partial<Record<AngleDrug, number>>;
const ramp = (t: number, from: number, to: number) => clampEy((t - from) / (to - from), 0, 1);
export function anglePressure(p0: number, log: AngleLog, t: number): number {
  const eff = (d: AngleDrug, size: number, on: number, full: number) => (log[d] === undefined ? 1 : 1 - size * ramp(t - (log[d] as number), on, full));
  let p = 14 + (p0 - 14) * eff('timolol', 0.3, 20, 80) * eff('brimonidine', 0.22, 20, 100) * eff('acetazolamide', 0.5, 90, 150);
  if (log.pilocarpine !== undefined && p <= 45) p = 14 + (p - 14) * (1 - 0.35 * ramp(t - log.pilocarpine, 15, 45) * ramp(45 - p, 0, 8));
  if (log.laser !== undefined && t >= log.laser) p = Math.min(p, 14 + (p - 14) * (1 - 0.95 * ramp(t - log.laser, 0, 30)));
  return p;
}
/** The cornea clears as the pressure falls: laser needs a clear view. */
export const corneaHaze = (p: number) => clampEy((p - 26) / 34, 0, 1);
export const laserReady = (p: number) => p <= 35;

/* ── orbit pressure from blood behind the eye: teaching curve, closed space */
export const orbitIop = (ml: number) => Math.min(100, Math.round(15 + 8 * (Math.exp(0.16 * clampEy(ml, 0, 15)) - 1)));
export type Release = 'none' | 'canthotomy' | 'both';
export const afterRelease = (p: number, r: Release) => Math.max(Math.min(p, 12), p - (r === 'canthotomy' ? 14 : r === 'both' ? 30 : 0));
export type OrbitCall = 'globe' | 'cut' | 'likely' | 'consult' | 'watch';
export function orbitCall(o: { iop: number; rapd: boolean; rupture: boolean; tense: boolean }): OrbitCall {
  if (o.rupture) return 'globe';
  if (o.iop > 40) return 'cut';
  if (o.rapd && o.tense) return 'likely';
  return o.iop > 30 || o.rapd || o.tense ? 'consult' : 'watch';
}
/** Retina at risk by minutes of ischemia. */
export const retinaRisk = (min: number) => (min < 60 ? 'early' : min <= 90 ? 'closing' : 'late') as 'early' | 'closing' | 'late';

/* ── washing a chemical burn: surface pH with a store in the tissue */
export type Agent = 'drain' | 'cement' | 'battery' | 'vinegar';
export const AGENTS: Record<Agent, { name: string; ph: number; depot: number; solid: boolean; alkali: boolean }> = {
  drain: { name: 'Drain cleaner (lye)', ph: 13, depot: 0.62, solid: false, alkali: true },
  cement: { name: 'Wet cement or lime', ph: 12.4, depot: 0.5, solid: true, alkali: true },
  battery: { name: 'Battery acid', ph: 1.5, depot: 0.3, solid: false, alkali: false },
  vinegar: { name: 'White vinegar', ph: 2.8, depot: 0.12, solid: false, alkali: false },
};
export interface WashLog { on: [number, number | null][]; sweep: number | null }
export const washing = (log: WashLog, t: number) => log.on.some(([a, b]) => t >= a && (b === null || t < b));
export const washLitres = (log: WashLog, t: number, lph: number) => log.on.reduce((s, [a, b]) => s + Math.max(0, Math.min(t, b ?? t) - a), 0) * (lph / 60);
/** Steps of 0.25 minutes. s and d are distances from pH 7.1 at the surface and in the tissue. */
export function washPh(agent: Agent, log: WashLog, t: number, lph: number): number {
  const A = AGENTS[agent]; const gap = A.ph - 7.1; let s = gap, d = gap * A.depot, grit = A.solid ? 0.09 : 0;
  const dt = 0.25; const end = clampEy(t, 0, 120);
  for (let m = 0; m < end; m += dt) {
    if (log.sweep !== null && m >= log.sweep) grit = 0;
    const flow = washing(log, m) ? lph / 2.5 : 0;
    s += dt * (-0.42 * flow * s + 0.11 * (d - s) + grit * gap * 0.25 - 0.012 * s);
    d += dt * (-0.07 * (1 + 0.3 * flow) * (d - s) * (flow ? 1 : 0.35) + grit * gap * 0.02);
  }
  return r1(clampEy(7.1 + s, 0.5, 14));
}
export const phOk = (p: number) => p >= 7 && p <= 7.2;

/* ── seeded red eyes */
export type RedDx = 'viral' | 'bacterial' | 'allergic' | 'keratitis' | 'iritis' | 'angle' | 'scleritis' | 'zoster' | 'newborn';
export type Where = 'now' | 'day' | 'home';
export const RED_WHERE: Record<RedDx, Where> = { viral: 'home', bacterial: 'home', allergic: 'home', keratitis: 'now', iritis: 'day', angle: 'now', scleritis: 'day', zoster: 'day', newborn: 'now' };
export interface RedEye { dx: RedDx; who: string; story: string; va: string; iop: number | null; pupil: string; pain: string; light: string; stain: string; tone: number; iris: number; pupilR: number; both: boolean; seed: number }
const RED_ORDER: RedDx[] = ['viral', 'angle', 'bacterial', 'keratitis', 'iritis', 'newborn', 'allergic', 'zoster', 'scleritis'];
export function redEye(seed: number): RedEye {
  const R = rng(seed * 13 + 5); for (let i = 0; i < 3; i += 1) R();
  const dx = RED_ORDER[((seed * 5) % 9 + 9) % 9]; const iop = Math.round(11 + R() * 8); const sex = R() < 0.5 ? 'woman' : 'man'; const kid = R() < 0.5 ? 'girl' : 'boy';
  const age = (lo: number, hi: number) => Math.round(lo + R() * (hi - lo));
  const base = { dx, tone: Math.floor(R() * 6), iris: pick(R, [28, 32, 200, 24, 90, 212]), seed, pupilR: 15, both: false, iop: iop as number | null, light: 'Mild glare only', stain: 'No uptake' };
  switch (dx) {
    case 'viral': return { ...base, who: `${age(19, 60)}-year-old ${sex}`, story: pick(R, ['Cold last week. Left eye red for 3 days, now the right one too. Watery, gritty.', 'Two coworkers have it. Tears all day, crust in the morning, tender node before the ear.']), va: pick(R, ['20/20', '20/25']), pupil: 'Round, equal, brisk', pain: 'Gritty, 2 of 10', both: true };
    case 'bacterial': return { ...base, who: `${age(2, 9)}-year-old ${kid}`, story: pick(R, ['Woke with the lids glued shut. Thick yellow discharge comes back minutes after wiping.', 'Sent home from daycare. Yellow discharge all day, plays and eats well.']), va: 'Picks up small toys with each eye; 20/25 when testable', iop: null, pupil: 'Round, equal, brisk', pain: 'Little' };
    case 'allergic': return { ...base, who: `${age(7, 30)}-year-old ${sex === 'woman' ? 'female' : 'male'}`, story: 'Both eyes itch every spring. Stringy tears, puffy lids, sneezing. Rubs them all day.', va: '20/20', pupil: 'Round, equal, brisk', pain: 'Itch, not pain', both: true };
    case 'keratitis': return { ...base, who: `${age(16, 40)}-year-old ${sex}`, story: pick(R, ['Slept in contact lenses all weekend. Pain and discharge since this morning.', 'Monthly lenses worn for 3 months. A white spot on the eye and sharp pain.']), va: pick(R, ['20/80', '20/100', '20/200']), pupil: 'Round, reacts', pain: 'Severe, 8 of 10', light: 'Strong', stain: 'Round patch over a white spot', pupilR: 12 };
    case 'iritis': return { ...base, who: `${age(20, 50)}-year-old ${sex}`, story: pick(R, ['Deep ache for 2 days, worse in light. Stiff back every morning for a year.', 'Aching eye, tears but no discharge. Reading hurts.']), va: pick(R, ['20/40', '20/50']), pupil: 'Smaller by 1.5 mm, sluggish', pain: 'Deep ache, 6 of 10', light: 'Pain when the pupil narrows, even with light in the other eye', pupilR: 9, iop: Math.max(8, iop - 4) };
    case 'angle': return { ...base, who: `${age(58, 82)}-year-old ${sex}`, story: pick(R, ['Headache and vomiting since the cinema last night. Rainbow rings around lamps.', 'Took a cold remedy with an antihistamine. Now one eye hurts, vision is foggy, and there is vomiting.']), va: pick(R, ['Counts fingers', '20/400', '20/200']), iop: Math.round(46 + R() * 26), pupil: 'Mid-wide, oval, fixed', pain: 'Severe, 9 of 10', light: 'Moderate', pupilR: 25 };
    case 'scleritis': return { ...base, who: `${age(38, 66)}-year-old ${sex}`, story: 'Boring pain that wakes them at night and spreads to the jaw. Rheumatoid arthritis for 12 years.', va: pick(R, ['20/25', '20/40']), pupil: 'Round, equal, brisk', pain: 'Severe, worse at night, sore to touch' };
    case 'zoster': return { ...base, who: `${age(52, 84)}-year-old ${sex}`, story: 'Burning on the left forehead for 3 days, then blisters. One sits on the tip of the nose.', va: pick(R, ['20/30', '20/40']), pupil: 'Round, sluggish', pain: 'Burning skin, aching eye', light: 'Moderate', stain: 'Small raised branching marks, faint' };
    default: return { ...base, who: `${age(2, 5)}-day-old newborn ${kid}`, story: 'Lids swollen shut since last night. Pus wells up each time they are opened. Mother had no prenatal care.', va: 'Cannot test; will not open to light', iop: null, pupil: 'Seen briefly: round', pain: 'Cries when touched', light: 'Unclear', stain: 'Needs an eye doctor to look', both: true, pupilR: 11 };
  }
}

/* ── seeded swollen lids */
export type Lid = 'preseptal' | 'orbital';
export interface LidKid { dx: Lid; age: number; kg: number; sex: string; story: string; fever: number; proptosis: number; move: number; painMove: boolean; va: string; rapd: boolean; stage: number; wound: boolean; ct: 'none' | 'now' | 'wait'; tone: number }
export function lidKid(seed: number): LidKid {
  const R = rng(seed * 17 + 3); for (let i = 0; i < 2; i += 1) R();
  const dx: Lid = seed % 2 === 0 ? 'preseptal' : 'orbital'; const age = 2 + Math.floor(R() * 13); const kg = Math.round(age * 2.9 + 6); const sex = R() < 0.5 ? 'girl' : 'boy'; const tone = Math.floor(R() * 6);
  if (dx === 'preseptal') {
    const wound = R() < 0.5;
    return { dx, age, kg, sex, tone, wound, story: wound ? 'Mosquito bite on the lid 2 days ago, scratched open. Now red and puffy.' : 'Runny nose for a week. Lid swollen since yesterday.', fever: r1(36.9 + R() * 1.4), proptosis: 0, move: 1, painMove: false, va: '20/20', rapd: false, stage: 1, ct: 'none' };
  }
  const bad = R() < 0.55; const stage = bad ? 3 + Math.floor(R() * 2) : 2;
  return { dx, age, kg, sex, tone, wound: false, story: 'Thick nasal discharge for 10 days. Lid swollen shut, headache since last night.', fever: r1(38.5 + R() * 1.4), proptosis: stage === 2 ? 1.5 : 4, move: stage === 2 ? 0.7 : 0.3, painMove: true, va: bad ? pick(R, ['20/80', '20/200']) : '20/25', rapd: bad, stage, ct: bad ? 'now' : 'wait' };
}

/* ── lists for the drawing quizzes: every kind comes up, in a mixed order */
export const FUNDI = ['crao', 'normal', 'crvo', 'papilledema', 'detachment', 'vitreous'] as const;
export type Fundus = (typeof FUNDI)[number];
export const STAINS = ['abrasion', 'lines', 'dendrite', 'ulcer', 'seidel', 'clear'] as const;
export type Stain = (typeof STAINS)[number];
export const SCANS = ['detached', 'normal', 'pvd', 'bleed', 'lens', 'sheath'] as const;
export type EyeScan = (typeof SCANS)[number];
export const FIELDS = ['curtain', 'central', 'black', 'hemi', 'floaters', 'bleed', 'altitude', 'bitemporal', 'halos', 'tunnel'] as const;
export type Field = (typeof FIELDS)[number];
/** Walk a list in a seeded order without direct repeats. */
export function deal<T>(list: readonly T[], seed: number): T {
  const n = list.length; const s = Math.max(0, Math.floor(seed)); const round = Math.floor(s / n); const at = s % n;
  const order = (k: number) => { const R = rng(k * 31 + 11); const a = list.map((_, i) => i); for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cur = order(round);
  if (round > 0 && n > 1) { const last = order(round - 1)[n - 1]; if (cur[0] === last) [cur[0], cur[1]] = [cur[1], cur[0]]; }
  return list[cur[at]];
}

export const TESTS: SelfTest[] = [
  ['ey 20/200 = 1.0 logMAR', logmar(200), 1, 1e-9],
  ['ey logMAR 0.3 = 20/40', snellen(0.3), 40, 0],
  ['ey acetazolamide 20 kg child, 5 mg/kg = 100 mg', aczChild(20)[0], 100, 0],
  ['ey acetazolamide 60 kg teen, 10 mg/kg held at 500 mg', aczChild(60)[1], 500, 0],
  ['ey hyphema a quarter full = grade 1', hyphemaGrade(0.25), 1, 0],
  ['ey hyphema 40% = grade 2', hyphemaGrade(0.4), 2, 0],
  ['ey hyphema full = grade 4', hyphemaGrade(1), 4, 0],
  ['ey pressure 21 is still normal (1 = yes)', iopBand(21) === 'normal' ? 1 : 0, 1, 0],
  ['ey pressure 41 behind a closed globe = cut', orbitCall({ iop: 41, rapd: false, rupture: false, tense: true }) === 'cut' ? 1 : 0, 1, 0],
  ['ey rupture beats pressure', orbitCall({ iop: 60, rapd: true, rupture: true, tense: true }) === 'globe' ? 1 : 0, 1, 0],
  ['ey 55 mmHg after canthotomy and cantholysis = 25', afterRelease(55, 'both'), 25, 0],
  ['ey vancomycin 20 kg = 300 mg', globeDrugs(20).vanc, 300, 0],
  ['ey ceftazidime 60 kg capped = 2,000 mg', globeDrugs(60).ceftaz, 2000, 0],
  ['ey cephalexin 18 kg = 360 mg', lidDrugs(18).cephalexin, 360, 0],
  ['ey newborn 3.2 kg erythromycin = 40 mg a dose', babyDrugs(3.2).erythroPerDose, 40, 0],
  ['ey no drugs: pressure stays at 60', anglePressure(60, {}, 200), 60, 1e-9],
  ['ey unwashed lye still above 9 at 20 min (1 = yes)', washPh('drain', { on: [], sweep: null }, 20, 2) > 9 ? 1 : 0, 1, 0],
];

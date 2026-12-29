// Math and generators for the child domain. Pure functions, no React.
import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
const pickOf = <T>(R: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(R() * xs.length))];
const between = (R: () => number, a: number, b: number) => a + (b - a) * R();

/** Age in months as words a parent would use. */
export function ageText(m: number) {
  if (m < 1) { const d = Math.max(1, Math.round(m * 30.4)); return d < 14 ? `${d} day${d === 1 ? '' : 's'}` : `${Math.round(d / 7)} weeks`; }
  if (m < 3) return `${Math.round(m * 4.35)} weeks`;
  if (m < 24) return `${Math.round(m)} months`;
  return `${Math.round(m / 12)} years`;
}

/* ───────── croup ───────── */
export interface WestleyIn { loc: 0 | 5; cyan: 0 | 4 | 5; stridor: 0 | 1 | 2; entry: 0 | 1 | 2; retract: 0 | 1 | 2 | 3 }
export const westley = (w: WestleyIn) => w.loc + w.cyan + w.stridor + w.entry + w.retract;
export type CroupBand = 'mild' | 'moderate' | 'severe' | 'failing';
export const croupBand = (s: number): CroupBand => (s <= 2 ? 'mild' : s <= 7 ? 'moderate' : s <= 11 ? 'severe' : 'failing');
export const DEXA_MAX = 12;
export const dexaDose = (kg: number, perKg: number) => Math.min(DEXA_MAX, kg * perKg);
/** Relative relief over minutes after the dose: a drawing aid, not patient data. */
export const neb = (min: number) => { const t = Math.max(0, min); return (1 - Math.exp(-t / 8)) * (t < 30 ? 1 : Math.max(0, 1 - (t - 30) / 95)); };
export const steroid = (min: number) => { const t = Math.max(0, min); return 1 / (1 + Math.exp(-(t - 110) / 32)) - 1 / (1 + Math.exp(110 / 32)); };

/* ───────── bronchiolitis ───────── */
/** Work of breathing (0 to 1) by day from the first runny nose. Shape: peak day 3 to 5, long tail of cough. */
export const breathWork = (d: number) => { const x = clamp(d, 0, 28); return x < 4 ? Math.sin((x / 4) * (Math.PI / 2)) ** 2 : Math.exp(-(((x - 4) / 4.6) ** 1.35)); };
export const coughLeft = (d: number) => { const x = clamp(d, 0, 28); return x < 2 ? x / 2 : 1 / (1 + Math.exp((x - 13) / 3.6)); };
export const satLimit = (weeks: number, ill: boolean) => (weeks < 6 || ill ? 92 : 90);

/* ───────── dehydration ───────── */
export interface OrsPlan { band: 'minimal' | 'moderate' | 'severe'; perKg: number; total: number; per5: number; perStool: number; perVomit: number; bolus: number; hours: number }
/** CDC 2003: 50 to 100 mL/kg over 2 to 4 h for 3 to 9 percent; here percent x 10, held inside that range, over 4 h. */
export function orsPlan(kg: number, pct: number): OrsPlan {
  const band = pct < 3 ? 'minimal' : pct <= 9 ? 'moderate' : 'severe';
  const perKg = band === 'minimal' ? 0 : clamp(pct * 10, 50, 100); const total = perKg * kg;
  return { band, perKg, total, per5: total / 48, perStool: 10 * kg, perVomit: 2 * kg, bolus: 20 * kg, hours: 4 };
}
/** Single oral dose in mg; 0 when below 8 kg (no band published). */
export const ondansetron = (kg: number) => (kg < 8 ? 0 : kg <= 15 ? 2 : kg <= 30 ? 4 : 8);
export const cds = (a: number[]) => a.reduce((s, v) => s + v, 0);
export const cdsBand = (s: number) => (s === 0 ? 'no dehydration' : s <= 4 ? 'some dehydration' : 'moderate to severe dehydration');
/** Saline boluses (20 mL/kg each) before pyloric surgery, Johns Hopkins All Children's pathway 2026. */
export const pyloricBoluses = (cl: number, hco3: number) => (cl < 85 || hco3 > 40 ? 3 : cl <= 97 || hco3 >= 33 ? 2 : cl <= 99 || hco3 >= 31 ? 1 : 0);

/* ───────── ranked causes by age ───────── */
export type Vomit = 'milk' | 'green' | 'blood';
export interface Cause { id: string; name: string; from: number; peak: number; to: number; weight: number; danger: 0 | 1 | 2 | 3; clue: string; next: string; colors?: Partial<Record<Vomit, number>>; link?: string }
/** 0 to 1 by age in months, on a log scale so that newborn weeks have room. */
export function ageFit(m: number, from: number, peak: number, to: number) {
  if (m < from || m > to) return 0;
  const L = (v: number) => Math.log(v + 0.5); const x = L(m), p = L(peak);
  return m <= peak ? 0.35 + 0.65 * ((x - L(from)) / Math.max(1e-6, p - L(from))) : 0.35 + 0.65 * ((L(to) - x) / Math.max(1e-6, L(to) - p));
}
export function rankCauses(list: Cause[], m: number, color?: Vomit) {
  const w = list.map((c) => ({ c, w: c.weight * ageFit(m, c.from, c.peak, c.to) * (color ? c.colors?.[color] ?? 0 : 1) })).filter((x) => x.w > 0.02);
  const top = Math.max(0.0001, ...w.map((x) => x.w));
  return w.map((x) => ({ ...x, k: x.w / top })).sort((a, b) => b.w - a.w);
}
export const VOMIT: Cause[] = [
  { id: 'volvulus', name: 'Malrotation with volvulus', from: 0, peak: 0.3, to: 216, weight: 1, danger: 3, colors: { green: 1, blood: 0.15 }, clue: 'Sudden green vomit in a baby who was well. The belly can be soft and flat at first. Three in four are under 28 days old.', next: 'Call surgery now, before the picture. Then a contrast study or ultrasound, but never let a test delay a sick baby.' },
  { id: 'atresia', name: 'Bowel atresia or Hirschsprung disease', from: 0, peak: 0.1, to: 2, weight: 0.7, danger: 3, colors: { green: 1 }, clue: 'First days of life, no or late meconium, swollen belly.', next: 'Nothing by mouth, stomach tube, film, surgeon.' },
  { id: 'nec', name: 'Necrotizing enterocolitis', from: 0, peak: 0.6, to: 3, weight: 0.45, danger: 3, colors: { green: 0.6, milk: 0.25, blood: 0.4 }, clue: 'Mostly a baby born early: swollen belly, blood in stool, apnea. A term baby with heart disease can have it too.', next: 'Nothing by mouth, film for gas in the bowel wall, cultures, antibiotics, surgeon.' },
  { id: 'pyloric', name: 'Pyloric stenosis', from: 0.3, peak: 1.3, to: 3, weight: 1, danger: 2, colors: { milk: 1 }, clue: 'Milk shoots out after every feed and the baby wants to feed again. Not green: the block sits above the bile duct.', next: 'Ultrasound, chloride and bicarbonate, saline. Surgery waits until the salts are right.' },
  { id: 'reflux', name: 'Reflux (spitting up)', from: 0, peak: 3, to: 14, weight: 0.9, danger: 0, colors: { milk: 1 }, clue: 'Effortless, since the early weeks, growing well, happy between feeds.', next: 'Weigh, look at the growth curve, smaller feeds. No tests and no acid drug for a happy spitter.' },
  { id: 'infection', name: 'Sepsis, meningitis or urine infection', from: 0, peak: 1, to: 60, weight: 0.65, danger: 3, colors: { milk: 0.8, green: 0.35 }, clue: 'Vomiting without diarrhea in a baby with fever, a cold skin or a changed cry.', next: 'Urine by catheter first. Under 60 days with fever: the full infant pathway.', link: 'infant-fever' },
  { id: 'intuss', name: 'Intussusception', from: 2, peak: 7, to: 60, weight: 0.75, danger: 3, colors: { milk: 0.75, green: 0.85, blood: 0.1 }, clue: 'Waves of pain with legs drawn up, then a pale, sleepy child between waves. Currant jelly stool comes late.', next: 'Ultrasound, then an air enema if there is no shock or peritonitis.' },
  { id: 'gastro', name: 'Gastroenteritis', from: 2, peak: 18, to: 216, weight: 1, danger: 1, colors: { milk: 1, green: 0.2 }, clue: 'Vomiting followed by diarrhea, others ill at home. No diarrhea after a day means the label is not earned yet.', next: 'Small sips of oral rehydration solution, one dose of ondansetron if 6 months or older.' },
  { id: 'head', name: 'Raised pressure in the head', from: 0, peak: 24, to: 216, weight: 0.4, danger: 3, colors: { milk: 0.8 }, clue: 'Vomiting on waking, headache, a full fontanelle, a fast-growing head, unsteady walk, or an injury nobody mentions.', next: 'Look at the head, the eyes and the gait. Image.', link: 'headache' },
  { id: 'dka', name: 'Diabetic ketoacidosis', from: 9, peak: 120, to: 216, weight: 0.4, danger: 3, colors: { milk: 0.8 }, clue: 'Drinks and passes urine in spite of vomiting, breathes deep and fast, has lost weight.', next: 'One drop of blood: glucose and ketones.', link: 'dka-hhs' },
  { id: 'appendix', name: 'Appendicitis', from: 18, peak: 132, to: 216, weight: 0.7, danger: 2, colors: { milk: 0.8, green: 0.5 }, clue: 'Pain first, vomiting second, hurts to hop or to ride over bumps. Young children present late.', next: 'Score, ultrasound, surgeon.', link: 'appendix-biliary' },
  { id: 'hernia', name: 'Stuck hernia or adhesions', from: 0, peak: 2, to: 216, weight: 0.4, danger: 3, colors: { green: 0.9, milk: 0.2 }, clue: 'A firm lump in the groin, or a scar on the belly.', next: 'Take the diaper off and look. Reduce or call the surgeon.', link: 'testicle-groin' },
  { id: 'torsion', name: 'Testicular torsion', from: 96, peak: 156, to: 216, weight: 0.3, danger: 3, colors: { milk: 0.7 }, clue: 'A boy with lower belly pain and vomiting who does not say where it really hurts.', next: 'Ask, examine, call urology at once.', link: 'testicle-groin' },
  { id: 'pregnant', name: 'Pregnancy', from: 138, peak: 204, to: 216, weight: 0.35, danger: 1, colors: { milk: 0.7 }, clue: 'Any girl who has started her periods. Ask in private.', next: 'Urine test, with her agreement and alone with you.', link: 'early-pregnancy' },
  { id: 'swallowed', name: 'Swallowed blood', from: 0, peak: 0.2, to: 216, weight: 0.7, danger: 0, colors: { blood: 1 }, clue: 'From birth, a cracked nipple or a nosebleed. The child looks well.', next: 'Look at the nose and mouth, and ask about sore nipples.' },
  { id: 'tear', name: 'Tear from retching', from: 12, peak: 100, to: 216, weight: 0.6, danger: 1, colors: { blood: 0.9 }, clue: 'Streaks of blood after many plain vomits.', next: 'Check pulse and color. Most stop alone.' },
  { id: 'battery', name: 'Button battery or magnet', from: 6, peak: 24, to: 84, weight: 0.45, danger: 3, colors: { blood: 0.9, milk: 0.4 }, clue: 'Drooling, refuses food, chest pain, or blood in a toddler nobody can explain.', next: 'Film from nose to bottom now.', link: 'child-swallowed' },
  { id: 'varices', name: 'Bleeding veins or ulcer', from: 12, peak: 120, to: 216, weight: 0.35, danger: 3, colors: { blood: 1 }, clue: 'Large volume, big spleen, known liver disease, or anti-inflammatory drugs.', next: 'Two lines, crossmatch, gastroenterology.', link: 'gi-bleeding' },
];
export const LIMP: Cause[] = [
  { id: 'toddler', name: 'Toddler fracture', from: 9, peak: 22, to: 48, weight: 1, danger: 0, clue: 'A small twist while running or on a slide. Sore over the lower shin. The first film can look normal.', next: 'Films of the shin in two views. Treat on suspicion.', link: 'child-fractures' },
  { id: 'synovitis', name: 'Transient synovitis', from: 18, peak: 66, to: 132, weight: 1, danger: 0, clue: 'A cold last week, now a sore hip. No or low fever, still takes some steps.', next: 'Ibuprofen 10 mg/kg three times a day, rest, look again in a day or two.' },
  { id: 'septic', name: 'Septic arthritis', from: 0, peak: 24, to: 216, weight: 0.6, danger: 3, clue: 'Fever, will not stand, holds the hip bent and turned out, cries when you roll the leg.', next: 'Cultures, CRP, ultrasound, tap and wash out the same day.' },
  { id: 'osteo', name: 'Bone infection (osteomyelitis)', from: 0, peak: 48, to: 216, weight: 0.5, danger: 3, clue: 'Fever and one sore spot near the end of a long bone. The first film is often normal.', next: 'Blood culture, CRP, MRI, then antibiotics.' },
  { id: 'abuse', name: 'Injury that does not fit the story', from: 0, peak: 6, to: 36, weight: 0.45, danger: 3, clue: 'A leg that does not move in a baby who cannot walk, or a late visit.', next: 'Undress, whole skin, skeletal survey, report.', link: 'child-protection' },
  { id: 'ddh', name: 'Hip out of place since birth', from: 10, peak: 15, to: 40, weight: 0.4, danger: 1, clue: 'Painless waddle since the first steps. One leg shorter, one hip opens less.', next: 'Pelvis film, bone clinic.' },
  { id: 'perthes', name: 'Perthes disease', from: 40, peak: 84, to: 144, weight: 0.55, danger: 1, clue: 'A boy who has limped for weeks with little pain. The hip turns in and opens badly.', next: 'Front and frog films of both hips. Crutches, bone clinic.' },
  { id: 'scfe', name: 'Slipped growth plate (SCFE)', from: 96, peak: 156, to: 204, weight: 0.9, danger: 3, clue: 'Teen, often heavy. Pain in hip, thigh or only the knee. The thigh rolls out when you bend the hip.', next: 'No more steps. Front and frog films of both hips, bone surgeon today.' },
  { id: 'leukemia', name: 'Leukemia', from: 12, peak: 48, to: 216, weight: 0.3, danger: 3, clue: 'Pain at night and at rest, pale, bruises, big nodes, low counts in two lines.', next: 'Blood count with smear. No steroid before the diagnosis.' },
  { id: 'lyme', name: 'Lyme arthritis', from: 36, peak: 108, to: 216, weight: 0.25, danger: 0, clue: 'A very swollen knee that hurts little in a child from tick country (New England, upper Midwest).', next: 'Two-step antibody test.' },
  { id: 'overuse', name: 'Overuse at a growth plate', from: 96, peak: 144, to: 204, weight: 0.8, danger: 0, clue: 'Sore bump under the knee or at the heel after sport, better with rest.', next: 'Rest, stretching. Films only if one-sided, at night or lasting.' },
  { id: 'tumor', name: 'Bone tumor', from: 48, peak: 168, to: 216, weight: 0.2, danger: 3, clue: 'Pain that wakes the child, a firm lump, weeks of story.', next: 'Film now. Do not put it down to a sports knock.' },
];

/* ───────── hip ───────── */
/** Kocher 1999, predicted probability of a septic hip in percent for 0 to 4 criteria. */
export const KOCHER_1999 = [0.2, 3, 40, 93.1, 99.6];
/** Prospective 2026 cohort (all joints), septic arthritis against synovitis; one-criterion figure not in the abstract. */
export const KOCHER_2026: (number | null)[] = [9.5, null, 65, 66.7, 66.7];
export const KOCHER_2004_FOUR = 59;
export const effusion = (mm: number, other: number) => mm > 5 || mm - other > 2;
/** Width of the epiphysis lateral to Klein's line for a head of radius r, half neck w and slip s (same unit). */
export const kleinWidth = (r: number, w: number, s: number) => Math.max(0, r - w - s);

export type LimpDx = 'synovitis' | 'septic' | 'scfe' | 'perthes' | 'toddler' | 'leukemia';
export interface LimpKid { dx: LimpDx; age: number; who: string; story: string; tempC: number; walk: string; exam: string; labs: string; slip: number; side: 'left' | 'right'; stable: boolean }
export function limpKid(seed: number): LimpKid {
  const R = rng(seed * 13 + 5); const dx = pickOf(R, ['synovitis', 'septic', 'scfe', 'perthes', 'toddler', 'leukemia'] as const);
  const side = R() < 0.5 ? 'left' as const : 'right' as const; const girl = R() < (dx === 'perthes' ? 0.18 : 0.45);
  const yr = (a: number, b: number) => Math.round(between(R, a, b)) * 12;
  const stable = R() < 0.75; const slip = Math.round(between(R, 6, 20));
  const g = girl ? 'girl' : 'boy';
  const t = (a: number, b: number) => round(between(R, a, b), 1);
  const base = { dx, who: g, slip: 0, side, stable: true };
  switch (dx) {
    case 'synovitis': return { ...base, age: yr(3, 9), story: pickOf(R, ['Had a cold last week. Woke up limping today.', 'Stomach bug ten days ago. Limping since yesterday, but played this morning.']), tempC: t(36.6, 37.7), walk: 'Limps, takes steps when coaxed', exam: `${side} hip: last part of turning in is sore, a gentle log roll is fine`, labs: `WBC ${t(6, 11)} x10⁹/L, ESR ${Math.round(between(R, 6, 24))} mm/h, CRP ${t(0.2, 1.4)} mg/dL` };
    case 'septic': return { ...base, age: Math.round(between(R, 10, 96)), story: pickOf(R, ['Fever since last night. Screams when the legs are moved to dress.', 'Two days of fever. Will not stand since this morning.']), tempC: t(38.6, 40.1), walk: 'Will not stand', exam: `${side} hip held bent, open and turned out; any roll hurts`, labs: `WBC ${t(13, 21)} x10⁹/L, ESR ${Math.round(between(R, 44, 88))} mm/h, CRP ${t(4, 17)} mg/dL` };
    case 'scfe': return { ...base, age: yr(10, 15), story: pickOf(R, ['Knee pain for five weeks. The knee film elsewhere was normal.', 'Thigh ache for a month, worse after gym class.', 'Slipped on wet tiles today after weeks of a mild ache.']), tempC: t(36.4, 37.2), walk: stable ? 'Walks with a limp, foot turned out' : 'Cannot take a step, even with crutches', exam: `${side} thigh rolls outward when the hip is bent; turning in is lost; the knee is normal`, labs: 'Not needed', slip, stable };
    case 'perthes': return { ...base, age: yr(5, 9), story: pickOf(R, ['On and off limp for two months, little pain.', 'Teacher noticed the limp six weeks ago. Aches after running.']), tempC: t(36.4, 37.1), walk: 'Walks with an almost painless limp', exam: `${side} hip opens less and turns in less; thigh a little thinner`, labs: 'Count and CRP normal' };
    case 'toddler': return { ...base, age: Math.round(between(R, 13, 34)), story: pickOf(R, ['Came down a slide on a parent\'s lap, then would not walk.', 'Tripped over a toy this afternoon. Crawls, will not stand.']), tempC: t(36.4, 37.3), walk: 'Crawls, will not put the foot down', exam: `Hips free. Sore on the lower third of the ${side} shin and on a gentle twist`, labs: 'Not needed' };
    default: return { ...base, age: yr(3, 9), story: pickOf(R, ['Leg pains for three weeks that wake the child. Tired, off food.', 'Moves from one sore leg to the other. Third visit this month.']), tempC: t(37.4, 38.3), walk: 'Walks slowly', exam: 'Pale palms and gums, small bruises on shins and trunk, firm nodes, spleen tip felt', labs: `WBC ${t(1.9, 4.2)} x10⁹/L, hemoglobin ${t(6.8, 9.4)} g/dL, platelets ${Math.round(between(R, 22, 105))} x10⁹/L` };
  }
}

/* ───────── scans ───────── */
export type ScanDx = 'intuss' | 'pyloric' | 'normal' | 'whirl';
export interface Scan { dx: ScanDx; age: number; story: string; muscle: number; canal: number; rings: number; turn: number; seed: number }
export function scan(seed: number): Scan {
  const R = rng(seed * 29 + 3); const dx = pickOf(R, ['intuss', 'pyloric', 'normal', 'whirl'] as const);
  const base = { seed, dx, rings: 2 + Math.floor(R() * 2), turn: R() < 0.5 ? 1 : -1, muscle: 0, canal: 0 };
  if (dx === 'intuss') return { ...base, age: Math.round(between(R, 4, 22)), story: 'Waves of screaming, then sleepy' };
  if (dx === 'pyloric') return { ...base, age: round(between(R, 0.8, 2.4), 1), story: 'Milk vomit after every feed, hungry again', muscle: round(between(R, 3.5, 6), 1), canal: Math.round(between(R, 16, 22)) };
  if (dx === 'whirl') return { ...base, age: round(between(R, 0.1, 0.9), 1), story: 'Green vomit since this morning' };
  return { ...base, age: round(between(R, 0.8, 2.6), 1), story: 'Spits up milk, gaining weight', muscle: round(between(R, 1.3, 2.4), 1), canal: Math.round(between(R, 8, 12)) };
}

/* ───────── airway ───────── */
export type Level = 'nose' | 'above' | 'cords' | 'trachea' | 'bronchus' | 'small';
export interface AirKid { level: Level; age: number; story: string; rr: number; spo2: number; seed: number }
const AIR_STORY: Record<Level, { a: [number, number]; s: string[]; sat: [number, number]; rr: [number, number] }> = {
  nose: { a: [1, 5], s: ['Runny nose, stops the bottle to breathe, pink gums and lively', 'Snuffles worse at feeds, clear chest'], sat: [97, 100], rr: [38, 52] },
  above: { a: [24, 80], s: ['Fever for a few hours, drools, sits forward, soft muffled voice, no cough', 'Never vaccinated. Refuses to lie down, spit runs from the mouth'], sat: [92, 97], rr: [30, 44] },
  cords: { a: [7, 40], s: ['Cold for two days, woke at 2 am with a seal-like bark', 'Hoarse, barking cough, worse when crying'], sat: [94, 99], rr: [32, 48] },
  trachea: { a: [2, 11], s: ['Noisy since the first weeks, worse with every cold, barky but never hoarse', 'Rattling breath out since birth, two courses of steroid did nothing'], sat: [95, 99], rr: [32, 46] },
  bronchus: { a: [12, 40], s: ['Sudden cough while eating nuts yesterday, now better but noisy on one side', 'Third "pneumonia" in the same lobe'], sat: [92, 97], rr: [30, 46] },
  small: { a: [2, 11], s: ['Cold for three days, now fast breathing and half feeds', 'Cough, crackles all over, a wheeze on both sides'], sat: [88, 95], rr: [50, 72] },
};
export const LEVELS: Level[] = ['nose', 'above', 'cords', 'trachea', 'bronchus', 'small'];
export function airKid(seed: number): AirKid {
  const R = rng(seed * 17 + 11); const level = pickOf(R, LEVELS); const d = AIR_STORY[level];
  return { level, age: Math.max(1, Math.round(between(R, d.a[0], d.a[1]))), story: pickOf(R, d.s), rr: Math.round(between(R, ...d.rr)), spo2: Math.round(between(R, ...d.sat)), seed };
}

/* ───────── BRUE ───────── */
export interface BrueIn { ageDays: number; ga: number; cprPro: boolean; first: boolean; single: boolean; under1: boolean; concern: boolean; explained: boolean }
/** Gestation at birth plus weeks lived. */
export const pma = (ga: number, days: number) => ga + days / 7;
/** The AAP 2016 lower-risk list: returns the reasons a baby is NOT lower risk. */
export function brueReasons(b: BrueIn): string[] {
  const r: string[] = [];
  if (b.ageDays <= 60) r.push('60 days old or younger');
  if (b.ga < 32) r.push('born before 32 weeks');
  if (pma(b.ga, b.ageDays) < 45) r.push('gestation plus age under 45 weeks');
  if (b.cprPro) r.push('CPR given by a health professional');
  if (!b.first) r.push('has had an event before');
  if (!b.single) r.push('a cluster of events');
  if (!b.under1) r.push('lasted 1 minute or longer');
  if (b.concern) r.push('something in the history or exam worries you');
  return r;
}

/* ───────── crying ───────── */
/** Mean fuss and cry minutes a day by week (Wolke 2017: 117 to 133 through week 6, 68 at 10 to 12); straight line between. */
export const cryMean = (wk: number) => (wk <= 6 ? 125 : wk >= 11 ? 68 : 125 - ((wk - 6) / 5) * 57);
export const crySd = (wk: number) => (wk <= 6 ? 68 : wk >= 11 ? 46 : 68 - ((wk - 6) / 5) * 22);

/* ───────── bruise rule ───────── */
export const TEN_REGIONS: Record<string, string> = { chest: 'torso', abdomen: 'torso', upperBack: 'torso', lowerBack: 'torso', buttocks: 'torso', groin: 'torso', neck: 'neck', nape: 'neck', cheeks: 'cheek (the soft part)' };
export function ten4(ageM: number, regions: string[], extras: string[], patterned: boolean) {
  const bruised = regions.length + extras.length > 0 || patterned;
  const why: string[] = [];
  if (ageM >= 48) return { applies: false, fired: false, why, bruised };
  if (bruised && ageM < 5) why.push('any bruise at 4.99 months or younger');
  [...new Set(regions.map((r) => TEN_REGIONS[r]).filter(Boolean))].forEach((x) => why.push(x));
  extras.forEach((x) => why.push(x));
  if (patterned) why.push('patterned bruise');
  return { applies: true, fired: why.length > 0, why, bruised };
}
export const ppv = (sens: number, spec: number, prev: number) => { const tp = sens * prev, fp = (1 - spec) * (1 - prev); return tp + fp > 0 ? tp / (tp + fp) : 0; };
export const pibis = (skin: boolean, ageM: number, bigHead: boolean, hb: number) => (skin ? 2 : 0) + (ageM >= 3 ? 1 : 0) + (bigHead ? 1 : 0) + (hb < 11.2 ? 1 : 0);

export type Injury = 'bruise' | 'fracture' | 'head' | 'burn' | 'mouth';
export interface TestItem { t: string; why: string; k: 'image' | 'blood' | 'exam' | 'act' }
export function workUp(ageM: number, inj: Injury[]): TestItem[] {
  const o: TestItem[] = [];
  if (!inj.length) return o;
  o.push({ t: 'Undress and look at all the skin, mouth, ears and scalp', why: 'The injury you were shown is often not the only one.', k: 'exam' });
  if (ageM < 24) o.push({ t: 'Skeletal survey now, and again after 2 weeks', why: 'Standard under 2 years. Hidden fractures give no sign on the skin, and fresh ones show better once they heal.', k: 'image' });
  else if (ageM < 60) o.push({ t: 'Skeletal survey: consider', why: 'From 2 to 5 years, mainly with head or belly injury or a fracture that points to abuse. Otherwise film what hurts.', k: 'image' });
  if (ageM < 6) o.push({ t: 'Head CT (or MRI if well and it is at hand)', why: 'Under 6 months any concern is enough: a baby with a bleed can look well.', k: 'image' });
  else if (inj.includes('head')) o.push({ t: 'Head CT', why: 'Signs of head injury at any age: vomiting, seizure, drowsiness, full fontanelle.', k: 'image' });
  else if (ageM < 12) o.push({ t: 'Head imaging if concern is moderate or high', why: 'At 6 to 12 months, even with a normal exam.', k: 'image' });
  o.push({ t: 'AST and ALT', why: 'Either one above 80 IU/L, belly signs or a bruise on the trunk: CT of the abdomen.', k: 'blood' });
  if (inj.includes('bruise') || inj.includes('head') || inj.includes('mouth')) o.push({ t: 'Blood count, PT, aPTT, von Willebrand antigen and activity, factors VIII and IX', why: 'Looks for a bleeding disorder. Finding one does not rule out abuse. An ear, neck or patterned bruise usually needs no such test.', k: 'blood' });
  if (inj.includes('fracture')) o.push({ t: 'Calcium, phosphate, alkaline phosphatase', why: 'Screens for weak bone. Add vitamin D and parathyroid hormone if the bones look thin or several are broken.', k: 'blood' });
  if (inj.includes('head')) o.push({ t: 'Dilated eye exam', why: 'When the scan shows a bleed. A normal eye exam does not rule out abuse.', k: 'exam' });
  if (inj.includes('burn')) o.push({ t: 'Draw the burn: edges, depth, splash marks, spared skin', why: 'The outline tells how the water met the skin.', k: 'exam' });
  o.push({ t: 'Photographs with a ruler, and the story in the family\'s own words', why: 'Marks fade in days.', k: 'act' });
  o.push({ t: 'Report now, and keep the child safe until the plan is clear', why: 'You need reasonable cause to suspect, not proof.', k: 'act' });
  o.push({ t: 'Other children at home: exam under 5 years, skeletal survey under 2 years, head imaging under 6 months', why: 'Hidden fractures in 11.9% of contacts under 2 years; twins carry the highest risk.', k: 'act' });
  return o;
}

export interface FitStory { age: string; story: string; injury: string; fits: boolean; why: string }
export const FITS: FitStory[] = [
  { age: '2 years', story: 'Ran, twisted and fell on the grass. Limps since.', injury: 'Thin spiral line in the lower tibia, no shift', fits: true, why: 'A walking toddler can break the shin with a small twist. The story, the age and the bone match.' },
  { age: '3 months', story: '"She rolled off the sofa." No one saw it.', injury: 'Spiral fracture of the femur', fits: false, why: 'Most babies do not roll at 3 months, and the fall was not seen. The AAP report puts nearly three in four leg fractures under 18 months down to abuse.' },
  { age: '16 months', story: 'Pulled a cup of tea off the table. Mother came at once.', injury: 'Scald on face, neck and front of chest, uneven edge, deepest at the top', fits: true, why: 'Spills hit the front and upper body, run down and cool as they go. The visit was prompt.' },
  { age: '20 months', story: '"He climbed into the bath himself and turned the tap."', injury: 'Both feet and lower legs scalded to the same height, sharp upper line, no splash marks', fits: false, why: 'Even depth, a level line on both sides and no splashes suggest that the legs were held still in water.' },
  { age: '4 months', story: 'Seen for a cold. "Must have hit himself with a rattle."', injury: 'One coin-sized bruise on the cheek', fits: false, why: 'A baby who does not cruise rarely bruises: 0.6% under 6 months. A single small bruise like this is the classic sentinel injury.' },
  { age: '3 years', story: 'Busy climber, no complaint. Bruises noticed at a check-up.', injury: 'Several bruises on both shins and one on the forehead', fits: true, why: 'Shins, knees and forehead are where walkers hit things. About half of healthy walkers have a bruise on any day.' },
  { age: '9 days', story: 'Large baby, shoulder stuck at birth. Lump on the collar bone.', injury: 'Healing fracture in the middle of the clavicle', fits: true, why: 'A birth fracture with bone callus at about the expected time, and no other injury on a full exam.' },
  { age: '5 months', story: '"He cries when I pick him up." No fall.', injury: 'Two rib fractures at the back, near the spine, already healing', fits: false, why: 'Rib fractures without a crash or bone disease have up to a 95% positive predictive value for abuse under 3 years. Healing bone means it is not new.' },
  { age: '10 months', story: 'Fell from a high chair onto tiles an hour ago, seen by both parents. Cried at once, now lively.', injury: 'Swelling over one side of the head, single thin line in the parietal bone', fits: true, why: 'A witnessed fall onto a hard floor can give one simple linear skull fracture. Still undress the child and check the rest.' },
  { age: '2 years', story: '"He bruises easily." No other story.', injury: 'Bruise at the top of one ear and three parallel lines on the cheek', fits: false, why: 'Ear and soft cheek are TEN-4-FACESp sites, and parallel lines are a pattern.' },
  { age: '7 months', story: 'Family asks about marks seen since birth. No pain, no change for months.', injury: 'Flat slate gray patches on the lower back and buttocks', fits: true, why: 'Slate gray birthmarks (dermal melanocytosis) are common on brown and black skin. They do not change over days as a bruise does. Write them down.' },
  { age: '6 weeks', story: '"She bled a little from the mouth after a feed."', injury: 'Torn upper frenulum', fits: false, why: 'A mouth injury in a baby who cannot fall is a sentinel injury (likelihood ratio 6.6 for mouth injuries such as a torn frenulum).' },
  { age: '5 years', story: 'Fell off the monkey bars onto a straight arm. Three friends saw it.', injury: 'Elbow fracture above the joint', fits: true, why: 'A usual playground fracture of this age, with a clear, seen story.' },
  { age: '11 months', story: '"The big brother stepped on her leg yesterday, or the day before."', injury: 'Small corner fractures at the ends of the tibia', fits: false, why: 'Corner or bucket-handle fractures of the growing end come from pulling or twisting. The story shifts and the visit is late.' },
];

export const TESTS: SelfTest[] = [
  ['pd Westley 0+0+2+1+2', westley({ loc: 0, cyan: 0, stridor: 2, entry: 1, retract: 2 }), 5, 0],
  ['pd dexamethasone 10 kg at 0.6', dexaDose(10, 0.6), 6, 1e-9],
  ['pd dexamethasone cap 30 kg', dexaDose(30, 0.6), 12, 1e-9],
  ['pd ORS 10 kg at 5 percent, mL', orsPlan(10, 5).total, 500, 1e-9],
  ['pd ORS per 5 min, 10 kg 5 percent', orsPlan(10, 5).per5, 10.4167, 0.001],
  ['pd ondansetron 12 kg', ondansetron(12), 2, 0],
  ['pd ondansetron 22 kg', ondansetron(22), 4, 0],
  ['pd Kocher 2 of 4', KOCHER_1999[2], 40, 0],
  ['pd TEN-4 PPV at 19 percent', ppv(0.956, 0.871, 0.19), 0.6349, 0.001],
  ['pd gestation plus age 34 wk + 70 d', pma(34, 70), 44, 1e-9],
  ['pd pyloric boluses Cl 88', pyloricBoluses(88, 34), 2, 0],
  ['pd PIBIS skin and age 4 mo', pibis(true, 4, false, 12), 3, 0],
];

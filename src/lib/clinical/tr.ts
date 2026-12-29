import type { SelfTest } from './types';

// Triage, vital signs, the first look at a child, and test thresholds. No React here.
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
/** Deterministic random stream for generated patients. */
export function stream(seed: number) { let a = Math.imul((Math.floor(Math.abs(seed)) + 1) | 0, 2654435761) | 0; return () => { a = (a + 1831565813) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
type R = () => number;
export const pick = <T,>(r: R, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(r() * xs.length))];
export const between = (r: R, a: number, b: number) => Math.round(a + r() * (b - a));
export function shuffled<T>(r: R, xs: readonly T[]): T[] { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ───────── vital signs by age ───────── */
/** O'Leary 2015: well-enough children in an emergency department, temperature under 38. [from month, to month, centiles 1 10 25 50 75 90 99] */
export const CENTS = [1, 10, 25, 50, 75, 90, 99] as const;
interface Row { a: number; b: number; hr: number[]; rr: number[] }
export const ROWS: Row[] = [
  { a: 0, b: 3, hr: [109, 123, 132, 142, 154, 165, 181], rr: [20, 27, 30, 35, 40, 47, 60] },
  { a: 3, b: 6, hr: [100, 118, 124, 135, 145, 155, 174], rr: [20, 25, 27, 31, 36, 42, 55] },
  { a: 6, b: 9, hr: [100, 115, 121, 131, 141, 151, 172], rr: [20, 24, 26, 29, 33, 38, 51] },
  { a: 9, b: 12, hr: [98, 111, 119, 127, 139, 150, 174], rr: [20, 23, 25, 28, 31, 36, 46] },
  { a: 12, b: 18, hr: [94, 107, 116, 124, 136, 149, 176], rr: [20, 22, 24, 26, 29, 33, 42] },
  { a: 18, b: 24, hr: [90, 103, 112, 120, 132, 145, 172], rr: [19, 21, 23, 25, 28, 31, 40] },
  { a: 24, b: 36, hr: [85, 99, 107, 117, 126, 138, 162], rr: [18, 20, 22, 24, 27, 30, 38] },
  { a: 36, b: 48, hr: [80, 94, 102, 111, 121, 131, 152], rr: [18, 20, 21, 24, 25, 28, 34] },
  { a: 48, b: 72, hr: [74, 88, 96, 105, 117, 126, 146], rr: [18, 20, 20, 23, 24, 27, 32] },
  { a: 72, b: 96, hr: [69, 81, 90, 100, 111, 122, 141], rr: [17, 20, 20, 22, 24, 26, 31] },
  { a: 96, b: 144, hr: [64, 77, 84, 94, 104, 116, 135], rr: [16, 18, 20, 20, 23, 24, 29] },
  { a: 144, b: 180, hr: [59, 69, 77, 86, 97, 106, 127], rr: [14, 16, 18, 20, 22, 24, 28] },
  { a: 180, b: 192, hr: [56, 66, 74, 83, 94, 103, 122], rr: [13, 16, 18, 20, 20, 23, 28] },
];
const mid = (r: Row) => (r.a + r.b) / 2;
/** The seven centile values at one age, smoothed between the midpoints of the published age groups. */
export function centiles(kind: 'hr' | 'rr', months: number): number[] {
  const m = clamp(months, 0, 192);
  if (m <= mid(ROWS[0])) return ROWS[0][kind];
  for (let i = 1; i < ROWS.length; i++) if (m <= mid(ROWS[i])) { const k = (m - mid(ROWS[i - 1])) / (mid(ROWS[i]) - mid(ROWS[i - 1])); return ROWS[i][kind].map((v, j) => ROWS[i - 1][kind][j] + k * (v - ROWS[i - 1][kind][j])); }
  return ROWS[ROWS.length - 1][kind];
}
/** Approximate centile of a value (0 = below the 1st, 100 = above the 99th). */
export function centileOf(kind: 'hr' | 'rr', months: number, value: number): number {
  const c = centiles(kind, months);
  if (value < c[0]) return 0; if (value > c[6]) return 100;
  for (let i = 1; i < 7; i++) if (value <= c[i]) return round(CENTS[i - 1] + ((value - c[i - 1]) / Math.max(0.001, c[i] - c[i - 1])) * (CENTS[i] - CENTS[i - 1]));
  return 99;
}
export const centileText = (p: number) => (p <= 0 ? 'below the 1st centile' : p >= 100 ? 'above the 99th centile' : p > 90 ? `about the ${ord(p)} centile, high` : p < 10 ? `about the ${ord(p)} centile, low` : `about the ${ord(p)} centile`);
export const ord = (n: number) => { const t = n % 100; return `${n}${t > 10 && t < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`; };
/** Lowest acceptable systolic pressure, PALS. */
export const sbpFloor = (months: number) => (months < 1 ? 60 : months < 12 ? 70 : months <= 120 ? 70 + 2 * Math.floor(months / 12) : 90);
/** ESI handbook 2023: vital sign limits at decision point D. */
export function esiLimits(months: number) {
  const y = months / 12;
  const [hr, rr] = months < 1 ? [190, 60] : y < 1 ? [180, 55] : y < 3 ? [140, 40] : y < 5 ? [120, 35] : y < 12 ? [120, 30] : [100, 20];
  return { hr, rr, spo2: 92 };
}
/** What fever alone adds to the pulse: 12.3 per degree in children, 7.2 in adults, above 37. */
export const feverPulse = (tempC: number, child: boolean) => round(Math.max(0, tempC - 37) * (child ? 12.3 : 7.2));
export const shockIndex = (hr: number, sbp: number) => (sbp > 0 ? round(hr / sbp, 2) : 0);
/** SIPA cut from 4 years; 0.9 in adults; none below 4 years. */
export const siCut = (years: number) => (years < 4 ? null : years < 7 ? 1.22 : years < 13 ? 1.0 : 0.9);
export const ageLabel = (m: number) => (m < 1 ? `${Math.max(1, Math.round(m * 30))}-day-old` : m < 24 ? `${Math.round(m)}-month-old` : `${Math.floor(m / 12)}-year-old`);

/* ───────── ESI ───────── */
export interface V { hr: number; rr: number; spo2: number; sbp: number; dbp: number; t: number }
export const COUNTS = ['Blood or urine sent to the lab', 'X-ray or ECG', 'CT, MRI or ultrasound', 'IV fluids', 'IV, IM or nebulized drug', 'Specialist called in', 'Simple procedure (stitches, catheter)'] as const;
export const FREE = ['History and exam', 'Bedside glucose or urine dip', 'Saline lock', 'Tablets or syrup', 'Tetanus shot', 'Prescription refill', 'Splint, sling or crutches', 'Dressing or wound check'] as const;
export type Need = typeof COUNTS[number] | typeof FREE[number];
export const countNeeds = (n: readonly Need[]) => n.filter((x) => (COUNTS as readonly string[]).includes(x)).length;
export function danger(months: number, v: Pick<V, 'hr' | 'rr' | 'spo2'>): string[] {
  const l = esiLimits(months); const out: string[] = [];
  if (v.hr > l.hr) out.push(`pulse ${v.hr}, limit ${l.hr}`); if (v.rr > l.rr) out.push(`breathing ${v.rr}, limit ${l.rr}`); if (v.spo2 < 92) out.push(`SpO2 ${v.spo2}%, limit 92%`);
  return out;
}
export interface EsiIn { life: boolean; risk: boolean; needs: readonly Need[]; months: number; v: Pick<V, 'hr' | 'rr' | 'spo2'> }
export function esi(i: EsiIn): { level: 1 | 2 | 3 | 4 | 5; point: 'A' | 'B' | 'C' | 'D'; n: number; vit: string[] } {
  const n = countNeeds(i.needs); const vit = danger(i.months, i.v);
  if (i.life) return { level: 1, point: 'A', n, vit }; if (i.risk) return { level: 2, point: 'B', n, vit };
  if (n >= 2) return vit.length ? { level: 2, point: 'D', n, vit } : { level: 3, point: 'D', n, vit };
  return { level: n === 1 ? 4 : 5, point: 'C', n, vit };
}
interface Seed { ages: [number, number]; say: string; look: string; life?: string; risk?: string; needs: Need[]; v?: (r: R, m: number) => Partial<V>; tip: string }
const [LAB, FILM, SCAN, IVF, SHOT, SPEC, PROC] = COUNTS; const [EXAM, , LOCK, PILL, TET, REFILL, SPLINT] = FREE;
const Y = 12;
/** Synthetic walk-ins. Vital signs not given here are drawn from the middle of the range for the age. */
const WALKINS: Seed[] = [
  { ages: [22 * Y, 40 * Y], say: 'Friends carry him in: "He won\'t wake up."', look: 'Slow snoring breaths, tiny pupils, gray lips', life: 'He needs bag breaths and naloxone now.', needs: [], v: (r) => ({ rr: between(r, 4, 7), spo2: between(r, 74, 84), hr: between(r, 58, 80) }), tip: 'Breathing 4 to 7 a minute is not breathing. No question on the form comes before the bag.' },
  { ages: [2, 9], say: '"She stopped feeding and went floppy."', look: 'Limp, gray, gasping', life: 'She needs bag breaths and fluid now.', needs: [], v: (r) => ({ hr: between(r, 192, 210), rr: between(r, 10, 14), spo2: between(r, 70, 82), sbp: between(r, 48, 58) }), tip: 'Three sides of the triangle are abnormal: failing breathing and circulation together.' },
  { ages: [3 * Y, 9 * Y], say: '"He ate a cashew cookie 10 minutes ago."', look: 'Hives, wheeze, eyes closing, too weak to stand', life: 'He needs epinephrine into the thigh now.', needs: [SHOT], v: (r) => ({ hr: between(r, 150, 170), rr: between(r, 42, 50), spo2: between(r, 86, 90), sbp: between(r, 62, 70) }), tip: 'IM epinephrine for anaphylaxis is on the lifesaving list, so this is level 1, not 2.' },
  { ages: [19 * Y, 45 * Y], say: '"I put my thigh through a glass door."', look: 'A soaked towel, bright blood pulsing around it', life: 'The bleeding must be stopped now.', needs: [PROC], v: (r) => ({ hr: between(r, 118, 134), rr: between(r, 22, 26), sbp: between(r, 96, 108) }), tip: 'Control of major bleeding is a lifesaving step. Hands on the wound at the desk.' },
  { ages: [30 * Y, 70 * Y], say: 'His wife: "He took his insulin and skipped lunch."', look: 'Drenched in sweat, does not answer; bedside glucose 28 mg/dL', life: 'He needs IV dextrose now.', needs: [], tip: 'Dextrose for an unresponsive patient counts as lifesaving. A glucose stick at the desk found it.' },
  { ages: [48 * Y, 78 * Y], say: '"It feels like someone is sitting on my chest."', look: 'Sweating, fist on the sternum', risk: 'Possible heart attack.', needs: [LAB, FILM, SHOT], v: (r) => ({ hr: between(r, 84, 99) }), tip: 'Stable now, dangerous in the next hour. ECG within 10 minutes of arrival.' },
  { ages: [58 * Y, 88 * Y], say: 'Daughter: "Her mouth dropped 40 minutes ago."', look: 'Right face droop, right arm drifts, calm breathing', risk: 'Stroke signs inside the treatment window.', needs: [LAB, SCAN], v: (r) => ({ sbp: between(r, 168, 196), dbp: between(r, 88, 104) }), tip: 'A CT is a test, not a lifesaving step, so this is level 2. She still goes straight to the scanner.' },
  { ages: [0.3, 0.9], say: '"He felt warm, but he is feeding."', look: 'Pink, asleep, strong suck', risk: 'Fever at 28 days or younger.', needs: [LAB, SHOT], v: (r) => ({ t: round(38.1 + r() * 0.7, 1) }), tip: 'In the first 28 days a temperature above 38.0 °C (100.4 °F) is at least level 2, however well he looks.' },
  { ages: [20 * Y, 36 * Y], say: '"My period is three weeks late and it hurts low on the right."', look: 'Pale palms, holding the wall', risk: 'Possible ectopic pregnancy.', needs: [LAB, SCAN], v: (r) => ({ hr: between(r, 88, 98) }), tip: 'One question about the last period turned a level 3 belly pain into a level 2.' },
  { ages: [30 * Y, 70 * Y], say: '"I had chemo last week and now I have chills."', look: 'Tired, wearing a scarf, talking normally', risk: 'Fever with a weak immune system.', needs: [LAB, FILM, SHOT], v: (r) => ({ t: round(38.3 + r() * 0.6, 1), hr: between(r, 90, 99) }), tip: 'Keep this patient out of the waiting room. Antibiotics are due within the hour.' },
  { ages: [13 * Y, 18 * Y - 1], say: '"I don\'t feel safe with my own thoughts tonight."', look: 'Quiet, looking down, came with an aunt', risk: 'Risk of self-harm.', needs: [LAB, SPEC], tip: 'Thank them for saying it. A safe room and someone beside them now; the talk with a clinician comes next.' },
  { ages: [12 * Y, 17 * Y], say: '"My groin started hurting two hours ago."', look: 'Bent over, vomited once, reluctant to say where', risk: 'Possible torsion of the testicle.', needs: [SCAN, SPEC], v: (r) => ({ hr: between(r, 88, 99) }), tip: 'Teenagers say groin or belly. Ask plainly. Hours decide whether the testicle survives.' },
  { ages: [76 * Y, 92 * Y], say: 'Son: "She didn\'t know my name this morning."', look: 'Picks at the blanket, answers other questions', risk: 'New confusion.', needs: [LAB, FILM], tip: 'New confusion alone is level 2. If nobody knows the usual state, treat it as new.' },
  { ages: [6 * Y, 12 * Y], say: '"It\'s my sickle cell pain, both legs, 9 out of 10."', look: 'Very still, tears, no swelling', risk: 'Severe pain from sickle cell disease.', needs: [LAB, IVF, SHOT], tip: 'A pain score of 7 or more makes you think about level 2. Sickle cell pain gets it.' },
  { ages: [5 * Y, 11 * Y], say: 'Mother: "Two weeks of drinking and peeing, now vomiting."', look: 'Sleepy, sunken eyes, deep sighing breaths', risk: 'Lethargy and deep breathing: possible diabetic ketoacidosis.', needs: [LAB, IVF], v: (r) => ({ hr: between(r, 124, 138), rr: between(r, 32, 38) }), tip: 'Lethargic is a level 2 word. Check a glucose at the desk.' },
  { ages: [18 * Y, 40 * Y], say: '"The pain moved to the right side of my belly."', look: 'Walks bent, pain 5 of 10', needs: [LAB, SCAN, SHOT], v: (r) => ({ t: round(37.4 + r() * 0.5, 1) }), tip: 'Lab, scan and an IV drug: three kinds, so at least two. The number above two does not matter.' },
  { ages: [30 * Y, 60 * Y], say: '"Same kidney stone pain as last year."', look: 'Pacing, pain 6 of 10, no fever', needs: [LAB, SCAN, SHOT], tip: 'If this were 9 of 10 and he could not keep still, level 2 for severe pain would be right.' },
  { ages: [50 * Y, 75 * Y], say: '"This red leg is spreading."', look: 'Warm red calf, marker line crossed, chatting', needs: [LAB, SHOT], v: (r) => ({ t: round(37.6 + r() * 0.3, 1) }), tip: 'Blood tests plus IV antibiotics make two resources. Vital signs are inside the limits, so level 3 stays.' },
  { ages: [25 * Y, 70 * Y], say: '"I\'ve been coughing for a week, now I\'m winded."', look: 'Speaks in short phrases', needs: [LAB, FILM], v: (r) => ({ hr: between(r, 112, 126), rr: between(r, 24, 28), spo2: between(r, 88, 91), t: round(38.4 + r() * 0.8, 1) }), tip: 'Two resources point to level 3. Then the vital signs speak: this is why point D exists.' },
  { ages: [10, 22], say: '"She has a cold and breathes fast."', look: 'Ribs pulling in, still smiling at mother', needs: [SHOT, LAB], v: (r) => ({ hr: between(r, 150, 172), rr: between(r, 58, 66), spo2: between(r, 88, 91) }), tip: 'A smile does not cancel a breathing rate above the limit for her age. Move her up.' },
  { ages: [6 * Y, 14 * Y], say: '"I fell off the monkey bars onto my hand."', look: 'Holds the wrist, slight bend, fingers pink and warm', needs: [FILM, SPLINT], tip: 'One film. A splint does not count. Give pain relief and ice at the desk.' },
  { ages: [20 * Y, 60 * Y], say: '"I sliced my finger on a can."', look: '2 cm cut, bleeding stopped, moves and feels', needs: [PROC, TET], tip: 'Stitches are one simple procedure. The tetanus shot is free.' },
  { ages: [18 * Y, 45 * Y], say: '"It burns when I pee. No fever, no back pain."', look: 'Comfortable', needs: [LAB, PILL], tip: 'A urine test sent to the lab is one. With a bedside dip instead, it would be level 5.' },
  { ages: [40 * Y, 70 * Y], say: '"I ran out of my blood pressure pills."', look: 'Well, reading the paper', needs: [EXAM, REFILL], v: (r) => ({ sbp: between(r, 148, 166), dbp: between(r, 88, 98) }), tip: 'No resource. A blood pressure in this range without symptoms does not raise the level.' },
  { ages: [2 * Y, 7 * Y], say: '"His ear hurts since last night."', look: 'Playing with a car, runny nose', needs: [EXAM, PILL], v: (r) => ({ t: round(37.6 + r() * 0.6, 1) }), tip: 'Exam and syrup count as zero. Give pain relief while they wait.' },
  { ages: [5 * Y, 50 * Y], say: '"I need these stitches out."', look: 'Clean, dry, healed cut on the forearm', needs: [EXAM, 'Dressing or wound check'], tip: 'Level 5: exam only.' },
  { ages: [3 * Y, 10 * Y], say: '"She has thrown up twice since breakfast."', look: 'Wet lips, asks for juice, belly soft', needs: [EXAM, PILL], tip: 'A tablet that melts on the tongue and sips of fluid use no counted resource.' },
  { ages: [25 * Y, 65 * Y], say: '"I hurt my back lifting boxes."', look: 'Stiff walk, legs strong, no bladder trouble', needs: [EXAM, PILL, LOCK], tip: 'A saline lock without a drug through it does not count.' },
];
export interface Walkin { n: number; months: number; say: string; look: string; v: V; life?: string; risk?: string; needs: Need[]; tip: string; level: 1 | 2 | 3 | 4 | 5; point: 'A' | 'B' | 'C' | 'D'; count: number; vit: string[] }
/** Quiet vital signs for an age: near the median and always inside the ESI limits. */
export function quietVitals(r: R, months: number): V {
  const L = esiLimits(months); const child = months < 192; const y = months / 12;
  const hr = child ? centiles('hr', months)[3] : 76; const rr = child ? centiles('rr', months)[3] : 15;
  const sbp = months < 1 ? 70 : y < 1 ? 86 : y < 13 ? 90 + 2 * y : y < 18 ? 114 : y < 50 ? 122 : 134;
  return { hr: Math.min(L.hr - 2, Math.round(hr + (r() - 0.5) * 14)), rr: Math.min(L.rr - 1, Math.round(rr + (r() - 0.5) * 4)), spo2: between(r, 97, 100), sbp: Math.round(sbp + (r() - 0.5) * 12), dbp: Math.round(sbp * 0.62 + (r() - 0.5) * 6), t: round(36.6 + r() * 0.6, 1) };
}
/** The nth walk-in: templates are dealt without repeats within one round of the list. */
export function walkin(seed: number): Walkin {
  const N = WALKINS.length; const s = Math.max(0, Math.floor(seed)); const deck = shuffled(stream(900 + Math.floor(s / N)), WALKINS.map((_, i) => i));
  const w = WALKINS[deck[s % N]]; const r = stream(s * 17 + 5); const a = w.ages[0] + r() * (w.ages[1] - w.ages[0]); const months = a < 1 ? round(a, 2) : a >= 24 ? Math.floor(a / 12) * 12 : Math.round(a);
  const v = { ...quietVitals(r, months), ...(w.v?.(r, months) ?? {}) }; if (v.dbp > v.sbp - 15) v.dbp = Math.round(v.sbp * 0.62);
  const e = esi({ life: !!w.life, risk: !!w.risk, needs: w.needs, months, v });
  return { n: s, months, say: w.say, look: w.look, v, life: w.life, risk: w.risk, needs: w.needs, tip: w.tip, level: e.level, point: e.point, count: e.n, vit: e.vit };
}
export const WALKIN_COUNT = WALKINS.length;

/* ───────── many casualties at once ───────── */
export type Tag = 'green' | 'yellow' | 'red' | 'black';
export interface Hurt { years: number; walks: boolean; breathes: boolean; airwayWorks: boolean; pulse: boolean; breathsWork: boolean; rr: number; refill: number; mind: 'A' | 'V' | 'P' | 'U'; obeys: boolean; injury: string }
export interface Path { tag: Tag; steps: string[] }
export function start(h: Hurt): Path {
  if (h.walks) return { tag: 'green', steps: ['Walks: green'] };
  if (!h.breathes) return h.airwayWorks ? { tag: 'red', steps: ['Not breathing', 'Airway opened, breathes: red'] } : { tag: 'black', steps: ['Not breathing', 'Airway opened, still no breath: black'] };
  if (h.rr > 30) return { tag: 'red', steps: [`Breathing ${h.rr}, over 30: red`] };
  if (!h.pulse || h.refill > 2) return { tag: 'red', steps: [`Breathing ${h.rr}: go on`, h.pulse ? `Refill ${h.refill} s, over 2: red` : 'No wrist pulse: red'] };
  if (!h.obeys) return { tag: 'red', steps: [`Breathing ${h.rr}: go on`, 'Pulse and refill fine: go on', 'Does not follow a command: red'] };
  return { tag: 'yellow', steps: [`Breathing ${h.rr}: go on`, 'Pulse and refill fine: go on', 'Follows a command: yellow'] };
}
export function jump(h: Hurt): Path {
  if (h.walks) return { tag: 'green', steps: ['Walks: green'] };
  if (!h.breathes) {
    if (h.airwayWorks) return { tag: 'red', steps: ['Not breathing', 'Airway opened, breathes: red'] };
    if (!h.pulse) return { tag: 'black', steps: ['Not breathing after airway opened', 'No pulse: black'] };
    return h.breathsWork ? { tag: 'red', steps: ['Not breathing after airway opened', 'Pulse felt: 5 rescue breaths', 'Breathes: red'] } : { tag: 'black', steps: ['Not breathing after airway opened', 'Pulse felt: 5 rescue breaths', 'Still no breath: black'] };
  }
  if (h.rr < 15 || h.rr > 45) return { tag: 'red', steps: [`Breathing ${h.rr}, outside 15 to 45: red`] };
  if (!h.pulse) return { tag: 'red', steps: [`Breathing ${h.rr}: go on`, 'No pulse felt at the wrist: red'] };
  if (h.mind === 'U' || (h.mind === 'P' && !h.obeys)) return { tag: 'red', steps: [`Breathing ${h.rr}: go on`, 'Pulse felt: go on', h.mind === 'U' ? 'Unresponsive: red' : 'Only an odd response to pain: red'] };
  return { tag: 'yellow', steps: [`Breathing ${h.rr}: go on`, 'Pulse felt: go on', 'Alert, answers voice, or pulls away from pain properly: yellow'] };
}
export function casualty(seed: number): Hurt {
  const r = stream(seed * 31 + 11); const child = seed % 3 !== 2; const years = child ? between(r, 1, 8) : between(r, 19, 70); const k = Math.floor(r() * 7);
  const base: Hurt = { years, walks: false, breathes: true, airwayWorks: true, pulse: true, breathsWork: true, rr: child ? between(r, 22, 29) : between(r, 14, 22), refill: 1, mind: 'A', obeys: child ? years >= 4 : true, injury: 'broken thigh, crying' };
  if (k === 0) return { ...base, walks: true, obeys: true, injury: 'cuts on both arms' };
  if (k === 1) return { ...base, breathes: false, airwayWorks: false, rr: 0, breathsWork: r() > 0.4, pulse: r() > 0.25, mind: 'U', obeys: false, refill: 4, injury: 'pulled from under a seat, no breath' };
  if (k === 2) return { ...base, rr: child ? between(r, 32, 42) : between(r, 32, 38), obeys: child ? years >= 4 : true, injury: 'frightened, bruised ribs' };
  if (k === 3) return { ...base, pulse: false, refill: 4, injury: 'swollen belly, cold hands' };
  if (k === 4) return { ...base, mind: 'P', obeys: false, injury: 'large swelling on the side of the head' };
  if (k === 5) return { ...base, rr: child ? between(r, 8, 13) : between(r, 10, 14), mind: 'V', obeys: false, injury: 'drowsy, blood at the nose' };
  return { ...base, obeys: child ? years >= 4 : true };
}

/* ───────── NEWS2 ───────── */
export interface NewsIn { rr: number; spo2: number; scale2: boolean; oxygen: boolean; sbp: number; hr: number; mind: 'alert' | 'changed'; t: number }
export type NewsKey = 'rr' | 'spo2' | 'oxygen' | 'sbp' | 'hr' | 'mind' | 't';
export function news2(i: NewsIn) {
  const t = round(i.t, 1);
  const p: Record<NewsKey, number> = {
    rr: i.rr <= 8 ? 3 : i.rr <= 11 ? 1 : i.rr <= 20 ? 0 : i.rr <= 24 ? 2 : 3,
    spo2: i.scale2 ? (i.spo2 <= 83 ? 3 : i.spo2 <= 85 ? 2 : i.spo2 <= 87 ? 1 : i.spo2 <= 92 || !i.oxygen ? 0 : i.spo2 <= 94 ? 1 : i.spo2 <= 96 ? 2 : 3) : i.spo2 <= 91 ? 3 : i.spo2 <= 93 ? 2 : i.spo2 <= 95 ? 1 : 0,
    oxygen: i.oxygen ? 2 : 0,
    sbp: i.sbp <= 90 ? 3 : i.sbp <= 100 ? 2 : i.sbp <= 110 ? 1 : i.sbp <= 219 ? 0 : 3,
    hr: i.hr <= 40 ? 3 : i.hr <= 50 ? 1 : i.hr <= 90 ? 0 : i.hr <= 110 ? 1 : i.hr <= 130 ? 2 : 3,
    mind: i.mind === 'alert' ? 0 : 3,
    t: t <= 35 ? 3 : t <= 36 ? 1 : t <= 38 ? 0 : t <= 39 ? 1 : 2,
  };
  const total = Object.values(p).reduce((a, b) => a + b, 0); const red = Object.values(p).some((x) => x === 3);
  const band: 'high' | 'medium' | 'single' | 'low' = total >= 7 ? 'high' : total >= 5 ? 'medium' : red ? 'single' : 'low';
  return { p, total, red, band };
}

/* ───────── pulse oximeter, teaching model ───────── */
export interface OxIn { sat: number; tone: number; co: number; met: number; cold: boolean; motion: boolean }
/** sat = percent of usable hemoglobin that carries oxygen. CO hemoglobin is seen mostly as oxygenated; methemoglobin pulls the reading toward 85; darker skin adds an average +1.2. */
export function oximeter(i: OxIn) {
  const s = clamp(i.sat, 50, 100), co = clamp(i.co, 0, 50) / 100, met = clamp(i.met, 0, 45) / 100;
  let shown = s * (1 - co) + 93 * co; const w = Math.min(1, met / 0.3); shown = shown * (1 - w) + 85 * w;
  shown += i.tone >= 4 ? 1.2 : 0;
  const half = 4 + (i.cold ? 3 : 0) + (i.motion ? 3 : 0) + (s < 80 ? 2 : 0);
  return { shown: Math.round(clamp(shown, 50, 100)), carried: round(s * Math.max(0, 1 - co - met), 0), lo: Math.round(clamp(shown - half, 40, 100)), hi: Math.round(clamp(shown + half, 40, 100)) };
}

/* ───────── the sick child ───────── */
export type Impression = 'stable' | 'distress' | 'failure' | 'shock' | 'cns' | 'arrest';
/** true = abnormal */
export function impression(look: boolean, breath: boolean, skin: boolean): Impression {
  if (breath && skin) return 'arrest'; if (breath) return look ? 'failure' : 'distress'; if (skin) return 'shock'; return look ? 'cns' : 'stable';
}
export interface PatChild { months: number; look: boolean; breath: boolean; skin: boolean; lookText: string; sound: string; pull: 0 | 1 | 2; skinText: string; skinKind: 'pink' | 'pale' | 'mottled' | 'blue'; rate: number; imp: Impression; story: string }
const LOOK_OK = ['Watches you, reaches for your badge', 'Cries hard, settles on father\'s lap', 'Kicks both legs, holds your gaze', 'Hides behind mother and peeks out'];
const LOOK_BAD = ['Limp on the blanket, does not turn to the voice', 'Stares past you, weak whimper', 'Eyes half closed, no fight when undressed', 'Cannot be settled, high thin cry'];
export function patChild(seed: number): PatChild {
  const r = stream(seed * 13 + 3); const imp = shuffled(stream(77 + Math.floor(seed / 6)), ['stable', 'distress', 'failure', 'shock', 'cns', 'arrest'] as Impression[])[((seed % 6) + 6) % 6];
  const infant = r() < 0.5; const months = infant ? between(r, 2, 11) : between(r, 14, 90);
  const breath = imp === 'distress' || imp === 'failure' || imp === 'arrest'; const skin = imp === 'shock' || imp === 'arrest'; const look = imp === 'failure' || imp === 'cns' || imp === 'arrest' || (imp === 'shock' && r() < 0.6);
  const med = centiles('rr', months)[3]; const rate = Math.round(imp === 'arrest' ? 10 : breath ? med * (imp === 'failure' ? 1.9 : 1.6) : med);
  const skinKind = !skin ? 'pink' : imp === 'arrest' ? pick(r, ['blue', 'mottled'] as const) : pick(r, ['pale', 'mottled'] as const);
  const story = { stable: ['Bumped the head an hour ago', 'Fever since last night', 'Rash after a new soap'], distress: ['Third day of a cold', 'Barking cough since midnight', 'Asthma, inhaler empty'], failure: ['Two nights of wheeze, now quieter', 'Fever and cough, sleeping more'], shock: ['Vomiting and diarrhea for three days', 'Hit by a door handle in the belly'], cns: ['Shook for four minutes, now sleepy', 'No food since yesterday, hard to wake', 'Found beside an open pill box'], arrest: ['Found blue in bed by grandmother', 'Pulled from a pool, one gasp every few seconds'] }[imp];
  return { months, look, breath, skin, imp, rate, lookText: pick(r, look ? LOOK_BAD : LOOK_OK), sound: !breath ? 'Quiet breathing' : imp === 'arrest' ? 'Rare gasps, no air moving' : pick(r, imp === 'failure' ? ['Grunt with each breath', 'Faint wheeze, little air moving'] : ['Harsh noise breathing in', 'Whistling breathing out', 'Quick breaths, short cries']), pull: !breath ? 0 : imp === 'failure' ? 2 : 1, skinKind, skinText: { pink: 'Palms and lips their usual color, refill 1 s', pale: 'Palms, gums and inner lids pale, refill 4 s', mottled: 'Patchy net pattern on legs and trunk, cool feet, refill 5 s', blue: 'Tongue and gums gray-blue, refill 5 s' }[skinKind], story: pick(r, story) };
}
export const apls = (months: number) => (months < 12 ? 0.5 * months + 4 : months < 72 ? 2 * Math.floor(months / 12) + 8 : 3 * Math.floor(months / 12) + 7);
export const luscombe = (years: number) => 3 * years + 7;
export interface Zone { name: string; hue: number; from: number; to: number; lo: number; hi: number }
export const ZONES: Zone[] = [
  { name: 'Gray', hue: 220, from: 46, to: 59.5, lo: 3, hi: 5 }, { name: 'Pink', hue: 335, from: 59.5, to: 66.5, lo: 6, hi: 7 }, { name: 'Red', hue: 0, from: 66.5, to: 74, lo: 8, hi: 9 },
  { name: 'Purple', hue: 275, from: 74, to: 84.5, lo: 10, hi: 11 }, { name: 'Yellow', hue: 48, from: 84.5, to: 97.5, lo: 12, hi: 14 }, { name: 'White', hue: 60, from: 97.5, to: 110, lo: 15, hi: 18 },
  { name: 'Blue', hue: 212, from: 110, to: 120.75, lo: 19, hi: 23 }, { name: 'Orange', hue: 28, from: 120.75, to: 133.4, lo: 24, hi: 29 }, { name: 'Green', hue: 140, from: 133.4, to: 146.5, lo: 30, hi: 36 },
];
export const zoneOf = (cm: number) => ZONES.find((z) => cm < z.to) ?? ZONES[ZONES.length - 1];
export const kidDoses = (kg: number) => ({ bolusLo: Math.round(10 * kg), bolusHi: Math.min(1000, Math.round(20 * kg)), epiMg: Math.min(1, round(0.01 * kg, 2)), epiMl: Math.min(10, round(0.1 * kg, 1)), shock: Math.min(200, Math.round(2 * kg)), d10Lo: Math.min(250, round(2.5 * kg, 0)), d10Hi: Math.min(250, round(5 * kg, 0)) });

/* ───────── when a test helps ───────── */
export const odds = (p: number) => { const q = clamp(p, 0.0001, 0.9999); return q / (1 - q); };
export const post = (pre: number, lr: number) => { const o = odds(pre) * Math.max(0, lr); return o / (1 + o); };
export const lrPos = (se: number, sp: number) => se / Math.max(0.001, 1 - sp);
export const lrNeg = (se: number, sp: number) => (1 - se) / Math.max(0.001, sp);
/** Pauker and Kassirer: benefit of treating the sick, harm of treating the well, harm of the test, all on one scale. */
export function thresholds(se: number, sp: number, benefit: number, harm: number, testHarm: number) {
  const B = Math.max(0.01, benefit), H = Math.max(0, harm), T = Math.max(0, testHarm); const fp = 1 - sp, fn = 1 - se;
  const treatOnly = H / (H + B); let low = (fp * H + T) / Math.max(1e-6, fp * H + se * B); let high = (sp * H - T) / Math.max(1e-6, sp * H + fn * B);
  low = clamp(low, 0, 1); high = clamp(high, 0, 1); const useless = low >= high;
  return useless ? { low: treatOnly, high: treatOnly, treatOnly, useless } : { low, high, treatOnly, useless };
}
export interface Rule { id: string; name: string; who: string; target: string; act: string; sens: number; lowSens: number; spec: number; prev: number; src: string; note: string }
export const RULES: Rule[] = [
  { id: 'pec2', name: 'PECARN head, 2 years and up', who: 'Children 2 to 17 years, head injury within 24 h, GCS 14 or 15', target: 'clinically important brain injury', act: 'CT', sens: 0.968, lowSens: 0.89, spec: 0.598, prev: 63 / 6411, src: 'tr-pecarn', note: 'The rule finds children who do not need a CT. A positive rule means think or watch, not scan.' },
  { id: 'pec0', name: 'PECARN head, under 2 years', who: 'Children under 2 years, head injury within 24 h, GCS 14 or 15', target: 'clinically important brain injury', act: 'CT', sens: 1, lowSens: 0.863, spec: 0.537, prev: 25 / 2216, src: 'tr-pecarn', note: 'No case was missed, but there were only 25 cases, so the true sensitivity could be as low as 86.3%.' },
  { id: 'cthead', name: 'Canadian CT head rule', who: 'Adults, GCS 15, with a blackout, amnesia or confusion after a blow', target: 'clinically important brain injury', act: 'CT', sens: 1, lowSens: 0.96, spec: 0.506, prev: 97 / 1822, src: 'tr-cthead', note: 'Same sensitivity as the New Orleans criteria in this study, with four times the specificity.' },
  { id: 'sah', name: 'Ottawa SAH rule', who: 'Alert, 16 years or older, new severe headache that peaked within 1 h', target: 'subarachnoid hemorrhage', act: 'work-up', sens: 1, lowSens: 0.972, spec: 0.153, prev: 132 / 2131, src: 'tr-sah', note: 'Very safe and barely selective: it spares few people. Used on every headache, it would cause more scans, not fewer.' },
  { id: 'ankle', name: 'Ottawa ankle rules, children', who: 'Children over 5 years with an injured ankle or midfoot', target: 'fracture', act: 'film', sens: 0.985, lowSens: 0.973, spec: 0.31, prev: 0.214, src: 'tr-ankle', note: 'The paper reports 24.8% fewer films. The specificity here (31%) is worked back from that number.' },
  { id: 'belly', name: 'PECARN belly', who: 'Children with blunt injury to the trunk', target: 'injury that needs an intervention', act: 'CT', sens: 0.97, lowSens: 0.94, spec: 0.425, prev: 203 / 12044, src: 'tr-pecbelly', note: 'Seven bedside findings, no lab and no ultrasound.' },
  { id: 'nexus', name: 'NEXUS neck', who: 'Any age, blunt trauma, neck film being considered', target: 'neck injury', act: 'imaging', sens: 0.99, lowSens: 0.98, spec: 0.129, prev: 818 / 34069, src: 'tr-nexus', note: 'Imaging could have been skipped in 12.6% of patients.' },
];
/** Out of 1,000 people the rule fits. */
export function per1000(sens: number, spec: number, prev: number) {
  const sick = clamp(Math.round(1000 * prev), 0, 1000); const caught = Math.round(sick * clamp(sens, 0, 1)); const well = 1000 - sick; const spared = Math.round(well * clamp(spec, 0, 1));
  return { sick, caught, missed: sick - caught, well, spared, scanned: well - spared, missExact: 1000 * prev * (1 - sens) };
}

const T0 = thresholds(0.9, 0.9, 10, 1, 0.05);
export const TESTS: SelfTest[] = [
  ['tr posttest: pretest 40%, LR 2 gives 57.1%', 100 * post(0.4, 2), 57.14, 0.05],
  ['tr posttest: pretest 10%, LR 0.1 gives 1.1%', 100 * post(0.1, 0.1), 1.1, 0.02],
  ['tr testing threshold: (0.1 x 1 + 0.05) / (0.1 x 1 + 0.9 x 10)', T0.low, 0.15 / 9.1, 0.0001],
  ['tr test-treatment threshold: (0.9 x 1 - 0.05) / (0.9 x 1 + 0.1 x 10)', T0.high, 0.85 / 1.9, 0.0001],
  ['tr ESI: two resources, pulse 118 adult moves to 2', esi({ life: false, risk: false, needs: [LAB, FILM], months: 480, v: { hr: 118, rr: 18, spo2: 97 } }).level, 2, 0],
  ['tr ESI: two resources, pulse 118 at 4 years stays 3', esi({ life: false, risk: false, needs: [LAB, FILM], months: 50, v: { hr: 118, rr: 24, spo2: 97 } }).level, 3, 0],
  ['tr ESI: one film and a splint is 4', esi({ life: false, risk: false, needs: [FILM, SPLINT], months: 120, v: { hr: 90, rr: 18, spo2: 99 } }).level, 4, 0],
  ['tr SIPA cut at 8 years', siCut(8) ?? 0, 1, 0],
  ['tr shock index 130/100', shockIndex(130, 100), 1.3, 0],
  ['tr NEWS2: RR 22, SpO2 94 on oxygen, BP 105, HR 112, alert, 38.5 = 2+1+2+1+2+0+1', news2({ rr: 22, spo2: 94, scale2: false, oxygen: true, sbp: 105, hr: 112, mind: 'alert', t: 38.5 }).total, 9, 0],
  ['tr NEWS2 scale 2: 97% on oxygen scores 3', news2({ rr: 16, spo2: 97, scale2: true, oxygen: true, sbp: 120, hr: 80, mind: 'alert', t: 37 }).p.spo2, 3, 0],
  ['tr weight: 4 years, revised APLS 16 kg', apls(48), 16, 0],
  ['tr weight: 6 months, revised APLS 7 kg', apls(6), 7, 0],
  ['tr length 100 cm: white zone from 15 kg', zoneOf(100).lo, 15, 0],
  ['tr lowest systolic at 5 years', sbpFloor(60), 80, 0],
  ['tr fever pulse at 39 C in a child', feverPulse(39, true), 25, 0],
  ['tr PECARN 2 years and up: spared per 1,000', per1000(0.968, 0.598, 63 / 6411).spared, 592, 0],
  ['tr JumpSTART breathing 40 is not red', jump({ years: 4, walks: false, breathes: true, airwayWorks: true, pulse: true, breathsWork: true, rr: 40, refill: 1, mind: 'A', obeys: true, injury: '' }).tag === 'yellow' ? 1 : 0, 1, 0],
];

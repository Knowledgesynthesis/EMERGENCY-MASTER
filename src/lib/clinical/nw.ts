import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// Altered mind, weakness, back pain: pure functions, no React.
export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
export const round = (v: number, d = 0) => Number((Number.isFinite(v) ? v : 0).toFixed(d));
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
const int = (r: () => number, lo: number, hi: number) => Math.round(lo + r() * (hi - lo));
export function shuffle<T>(a: readonly T[], seed: number): T[] {
  const r = rng(seed); const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(r() * (i + 1))); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/* ───────────── coma exam ───────────── */
export type Lesion = 'metabolic' | 'hemisphere' | 'uncal' | 'midbrain' | 'pons' | 'medulla' | 'locked';
export type Breath = 'steady' | 'waxing' | 'fast' | 'gasp' | 'ragged';
export type Motor = 'obeys-eyes' | 'localizes' | 'flexes' | 'extends' | 'flaccid';
export interface ComaSigns { mm: [number, number]; reacts: [boolean, boolean]; rest: number; rove: boolean; doll: [number, number]; breath: Breath; motor: Motor; weak: 'none' | 'left' | 'both'; awake: boolean }
/** Pairs are [patient's right, patient's left]. One-sided lesions sit in the patient's right brain. doll: share of a full counter-roll each eye makes (0 to 1). rest: resting gaze, -1 = toward the patient's right. */
export const COMA: Record<Lesion, ComaSigns> = {
  metabolic: { mm: [2.8, 2.8], reacts: [true, true], rest: 0, rove: true, doll: [1, 1], breath: 'waxing', motor: 'localizes', weak: 'none', awake: false },
  hemisphere: { mm: [3, 3], reacts: [true, true], rest: -1, rove: false, doll: [1, 1], breath: 'waxing', motor: 'flexes', weak: 'left', awake: false },
  uncal: { mm: [7, 3], reacts: [false, true], rest: 0, rove: false, doll: [0.45, 1], breath: 'waxing', motor: 'flexes', weak: 'left', awake: false },
  midbrain: { mm: [5, 5], reacts: [false, false], rest: 0, rove: false, doll: [0.3, 0.3], breath: 'fast', motor: 'extends', weak: 'both', awake: false },
  pons: { mm: [1, 1], reacts: [true, true], rest: 0, rove: false, doll: [0, 0], breath: 'gasp', motor: 'extends', weak: 'both', awake: false },
  medulla: { mm: [5, 5], reacts: [false, false], rest: 0, rove: false, doll: [0, 0], breath: 'ragged', motor: 'flaccid', weak: 'both', awake: false },
  locked: { mm: [1.8, 1.8], reacts: [true, true], rest: 0, rove: false, doll: [0, 0], breath: 'steady', motor: 'obeys-eyes', weak: 'both', awake: true },
};
export const LESIONS = Object.keys(COMA) as Lesion[];
/** Chest volume 0 to 1 at t seconds: drawn models of the named patterns. */
export function breathAt(p: Breath, t: number): number {
  const s = Math.max(0, Number.isFinite(t) ? t : 0);
  const wave = (rate: number) => 0.5 - 0.5 * Math.cos((s * rate * 2 * Math.PI) / 60);
  if (p === 'steady') return 0.5 * wave(15);
  if (p === 'fast') return 0.9 * wave(32);
  if (p === 'waxing') { const c = s % 30; return c > 21 ? 0 : wave(20) * Math.sin((c / 21) * Math.PI); }
  if (p === 'gasp') { const c = s % 7.5; return c < 1.2 ? 0.85 * (c / 1.2) : c < 3.6 ? 0.85 : c < 4.8 ? 0.85 * (1 - (c - 3.6) / 1.2) : 0; }
  const c = s % 24; const g: [number, number, number][] = [[0.5, 1.6, 0.8], [3, 1.1, 0.35], [5.2, 2, 0.95], [11, 1.2, 0.5], [13.4, 1.8, 0.75], [20, 1.4, 0.3]];
  for (const [a, w, h] of g) if (c >= a && c <= a + w) return h * Math.sin(((c - a) / w) * Math.PI);
  return 0;
}

/* ───────────── Glasgow Coma Scale ───────────── */
export type Part = 'e' | 'v' | 'm';
export type Kid = 'adult' | 'infant';
export const GCS_TEXT: Record<Kid, Record<Part, string[]>> = {
  // index = points
  adult: {
    e: ['', 'none', 'to pressure', 'to voice', 'open on their own'],
    v: ['', 'none', 'sounds only', 'single words', 'confused', 'oriented'],
    m: ['', 'none', 'extends', 'abnormal flexion', 'pulls away', 'localizes', 'obeys'],
  },
  infant: {
    e: ['', 'none', 'to pressure', 'to voice', 'open on their own'],
    v: ['', 'none', 'moans to pain', 'cries to pain', 'irritable cry', 'coos, babbles'],
    m: ['', 'none', 'extends', 'abnormal flexion', 'withdraws to pain', 'withdraws to touch', 'moves on their own with purpose'],
  },
};
/** Sum, or null when any part cannot be tested. */
export const gcsSum = (e: number | null, v: number | null, m: number | null) => (e === null || v === null || m === null ? null : clamp(e, 1, 4) + clamp(v, 1, 5) + clamp(m, 1, 6));
export const gcsWrite = (e: number | null, v: number | null, m: number | null) => `E${e ?? 'NT'} V${v ?? 'NT'} M${m ?? 'NT'}`;
export const gcsPupils = (sum: number, unreactive: number) => clamp(sum, 3, 15) - clamp(unreactive, 0, 2);
export interface GcsPatient { kid: Kid; who: string; e: number | null; v: number | null; m: number; eSay: string; vSay: string; mSay: string; trap?: string }
const ADULT_SAY: Record<Part, string[]> = {
  e: ['', 'Eyes stay shut even when you press on a fingernail', 'Eyes open only when you press on a fingernail', 'Eyes closed; they open when you call the name', 'Eyes open as you walk in'],
  v: ['', 'No sound at all', 'Groans, no words', '"No... mama... stop": words, no sentences', '"It is 1998 and this is my kitchen"', 'Gives name, place and month correctly'],
  m: ['', 'No movement to pressure anywhere', 'Pressure on the nail bed: elbow straightens, wrist turns in', 'Pressure: slow bend at the elbow, forearm across the chest, fist clenched', 'Pressure on the nail bed: arm snaps away, does not reach for your hand', 'Pressure above the eye: hand comes up past the chin to push you off', 'Squeezes AND lets go of your fingers when asked'],
};
const INFANT_SAY: Record<Part, string[]> = {
  e: ['', 'Eyes stay shut to a pinch', 'Eyes open to a pinch only', 'Eyes open to a loud voice', 'Eyes open, looks at the parent'],
  v: ['', 'Silent', 'Weak moan to a pinch', 'Cries only to a pinch', 'Fussy cry that the parent cannot settle', 'Coos and babbles'],
  m: ['', 'No movement', 'Arms and legs stiffen straight to a pinch', 'Arms bend slowly to a pinch', 'Pulls the foot away from a pinch', 'Pulls the foot away from a light touch', 'Kicks and reaches for the penlight'],
};
export function gcsPatient(seed: number, kid: Kid): GcsPatient {
  const r = rng(seed * 7 + (kid === 'infant' ? 900 : 11)); const lvl = r();
  const band = lvl < 0.3 ? 0 : lvl < 0.7 ? 1 : 2; // deep, middle, light
  const e = band === 0 ? int(r, 1, 2) : band === 1 ? int(r, 2, 3) : int(r, 3, 4);
  const v = band === 0 ? int(r, 1, 2) : band === 1 ? int(r, 2, 4) : int(r, 4, 5);
  const m = band === 0 ? int(r, 1, 4) : band === 1 ? int(r, 4, 5) : int(r, 5, 6);
  const say = kid === 'infant' ? INFANT_SAY : ADULT_SAY;
  const base = { kid, e, v, m, eSay: say.e[e], vSay: say.v[v], mSay: say.m[m] };
  if (kid === 'infant') return { ...base, who: `Baby, ${int(r, 2, 11)} months` };
  const who = `${pick(r, ['Man', 'Woman'])}, ${int(r, 19, 88)}`;
  const t = r();
  if (t < 0.2) return { ...base, who, v: null, vSay: 'Has a breathing tube', trap: 'A tube makes speech untestable. Write NT, not 1, and do not add up a total.' };
  if (t < 0.32) return { ...base, who, e: null, eSay: 'Both lids swollen shut after the crash', trap: 'Swollen lids: eyes cannot be tested. Write NT for eyes and give the other two parts.' };
  if (t < 0.42 && m === 6) return { ...base, who, v: 2, vSay: 'Groans, no words, but follows your gestures and is frustrated', trap: 'Obeys and is frustrated: this is aphasia, not a low level of awareness. Say so beside the number and think stroke.' };
  return { ...base, who };
}

/* ───────────── 4AT ───────────── */
export const fourAT = (alert: number, amt: number, months: number, acute: number) => clamp(alert, 0, 4) + clamp(amt, 0, 2) + clamp(months, 0, 2) + clamp(acute, 0, 4);

/* ───────────── confused: what next ───────────── */
export type Step = 'sugar' | 'air' | 'ct' | 'antibiotic' | 'eeg' | 'thiamine' | 'lactulose' | 'causes' | 'belly' | 'ammonia' | 'admit';
export const STEP: Record<Step, string> = {
  sugar: 'Dextrose now', air: 'Mask ventilation, less oxygen', ct: 'CT head now', antibiotic: 'Antibiotics now, then LP', eeg: 'Urgent EEG', thiamine: 'IV thiamine first',
  lactulose: 'Lactulose, hunt the trigger', causes: 'Fix simple causes, no CT', belly: 'Ultrasound of the belly', ammonia: 'Ammonia, stop feeds, dextrose', admit: 'MRI, EEG and LP',
};
export interface Confused { key: string; who: string; story: string; v: { hr: number; sbp: number; dbp: number; spo2: number; rr: number; tempC: number }; labs: [string, string, ('high' | 'low')?][]; step: Step; others: Step[]; why: string; src: string[] }
type CT = Omit<Confused, 'who' | 'story' | 'v' | 'labs'> & { make: (r: () => number) => Pick<Confused, 'who' | 'story' | 'v' | 'labs'> };
const mw = (r: () => number) => pick(r, ['Man', 'Woman']);
const V = (r: () => number, hr: number, sbp: number, dbp: number, spo2: number, rr: number, tempC: number) => ({ hr: hr + int(r, -6, 6), sbp: sbp + int(r, -8, 8), dbp: dbp + int(r, -5, 5), spo2: Math.min(100, spo2 + int(r, 0, 1)), rr: rr + int(r, -2, 2), tempC: round(tempC + (r() - 0.5) * 0.5, 1) });
export const CONFUSED: CT[] = [
  { key: 'low-sugar', step: 'sugar', others: ['ct', 'eeg', 'thiamine'], src: ['nw-coma'], why: 'Low sugar mimics stroke, seizure and drunkenness, and it is the one cause you can fix in a minute. Check it in every confused patient before anything else.', make: (r) => ({ who: `${mw(r)}, ${int(r, 48, 84)}`, story: `Insulin for diabetes, skipped ${pick(r, ['lunch', 'breakfast'])}. Sweaty, slurred, weak on the right.`, v: V(r, 104, 148, 84, 97, 18, 36.4), labs: [['Glucose', `${int(r, 24, 44)} mg/dL`, 'low']] }) },
  { key: 'toddler-sugar', step: 'sugar', others: ['ct', 'antibiotic', 'eeg'], src: ['nw-coma'], why: 'A small child who vomits and does not eat runs out of glycogen overnight. Take a blood sample for the cause if you can, then give sugar at the dose for age.', make: (r) => ({ who: `Child, ${int(r, 14, 34)} months`, story: 'Vomiting since yesterday, ate nothing, hard to wake this morning.', v: V(r, 138, 88, 52, 98, 28, 36.6), labs: [['Glucose', `${int(r, 26, 42)} mg/dL`, 'low'], ['Ketones', 'high', 'high']] }) },
  { key: 'co2', step: 'air', others: ['ct', 'eeg', 'causes'], src: ['nw-bts', 'nw-niv'], why: 'A high CO2 with a low pH is putting this patient to sleep. Too much oxygen made it worse. Support the breathing and aim for 88 to 92%.', make: (r) => ({ who: `${mw(r)}, ${int(r, 61, 82)}`, story: 'Emphysema. Came in on a high-flow oxygen mask, now drowsy, with flapping hands and a headache.', v: V(r, 108, 156, 88, 98, 10, 37), labs: [['Venous pH', (7.18 + r() * 0.06).toFixed(2), 'low'], ['PCO2', `${int(r, 78, 98)} mmHg`, 'high'], ['Glucose', '118 mg/dL']] }) },
  { key: 'subdural', step: 'ct', others: ['causes', 'thiamine', 'antibiotic'], src: ['nw-gedct'], why: 'A focal sign is the strongest predictor of a bad CT in a confused older adult: odds about 100 times higher. Add a blood thinner and a fall, and the scan comes first.', make: (r) => ({ who: `${mw(r)}, ${int(r, 71, 90)}`, story: `Slower for ${int(r, 2, 8)} days after a small fall. Takes apixaban. Left arm drifts down.`, v: V(r, 74, 162, 86, 97, 16, 36.8), labs: [['Glucose', '126 mg/dL'], ['Sodium', '138 mmol/L']] }) },
  { key: 'infant-head', step: 'ct', others: ['belly', 'antibiotic', 'causes'], src: ['nw-kidcoma'], why: 'A baby cannot tell you. A full soft spot, a bruise on a baby who does not walk yet, and no good story mean a head injury until the scan says no. Then the safety plan: see the child protection topic.', make: (r) => ({ who: `Baby, ${int(r, 2, 6)} months`, story: 'Found floppy and pale. Full soft spot. Small bruise on the ear. No fever, no story of a fall.', v: V(r, 98, 104, 62, 97, 22, 36.7), labs: [['Glucose', '102 mg/dL'], ['Hemoglobin', '8.1 g/dL', 'low']] }) },
  { key: 'meningitis', step: 'antibiotic', others: ['ct', 'eeg', 'causes'], src: ['nw-kidcoma'], why: 'Fever, stiff neck and a drowsy child: infection is the commonest cause of coma in children. Blood cultures, then antibiotics at once. Never let a scan or a tap delay them.', make: (r) => ({ who: `Child, ${int(r, 3, 12)} years`, story: 'Fever for a day, headache, vomiting. Drowsy, stiff neck, no focal sign.', v: V(r, 142, 92, 48, 96, 30, 39.6), labs: [['Glucose', '88 mg/dL'], ['White cells', '22,000/µL', 'high']] }) },
  { key: 'silent-seizure', step: 'eeg', others: ['ct', 'lactulose', 'causes'], src: ['nw-ncs'], why: 'The seizure stopped but the mind did not come back, and the eyes and lids still flicker. One in twenty ED patients with an unexplained altered mind had silent seizures. If the EEG is far away, a treatment trial is the next step: see the seizure topic.', make: (r) => ({ who: `${mw(r)}, ${int(r, 24, 78)}`, story: `Known epilepsy. Jerking stopped ${int(r, 45, 90)} minutes ago. Still staring, lids flutter, picks at the sheet. CT normal.`, v: V(r, 112, 144, 82, 97, 18, 37.2), labs: [['Glucose', '132 mg/dL'], ['Sodium', '139 mmol/L']] }) },
  { key: 'wernicke', step: 'thiamine', others: ['ct', 'lactulose', 'eeg'], src: ['nw-wernicke', 'nw-efns'], why: 'Two of four is enough: poor diet, eye signs, unsteady gait, confusion. Few have all. Give high-dose thiamine by vein, before or with sugar.', make: (r) => ({ who: `${mw(r)}, ${int(r, 27, 66)}`, story: pick(r, ['Vomiting for 7 weeks after stomach bypass.', 'Drinks heavily, eats little.', 'Ten weeks pregnant, vomiting daily, 9 kg lighter.']) + ' Confused, eyes jerk on side gaze, walks with feet wide apart.', v: V(r, 98, 116, 70, 98, 16, 36.5), labs: [['Glucose', '92 mg/dL'], ['Magnesium', '1.3 mg/dL', 'low']] }) },
  { key: 'liver', step: 'lactulose', others: ['ct', 'antibiotic', 'eeg'], src: ['nw-acg'], why: 'Known cirrhosis, flapping hands, no focal sign: treat hepatic encephalopathy and look for what set it off (bleeding, infection, constipation, low potassium, a sedative). Neither an ammonia level nor a routine scan is needed.', make: (r) => ({ who: `${mw(r)}, ${int(r, 44, 72)}`, story: 'Cirrhosis. Sleeps by day, muddled for 2 days, no stool for 3. Hands flap when held out. No focal sign, no fall.', v: V(r, 88, 108, 62, 98, 16, 36.6), labs: [['Glucose', '104 mg/dL'], ['Potassium', '3.1 mmol/L', 'low']] }) },
  { key: 'delirium', step: 'causes', others: ['ct', 'eeg', 'lactulose'], src: ['nw-gedct', 'nw-4at'], why: 'Delirium with a cause in plain sight and no focal sign, fall or blood thinner. Empty the bladder, treat pain, stop the drug, give the glasses back. Scan if a focal sign appears or it does not clear.', make: (r) => ({ who: `${mw(r)}, ${int(r, 76, 93)}`, story: 'Quiet and sleepy since last night, cannot say the months backward. New bladder tablet 3 days ago. Lower belly full. No fall, no focal sign.', v: V(r, 92, 146, 78, 96, 18, 36.9), labs: [['Glucose', '121 mg/dL'], ['Bladder scan', `${int(r, 620, 980)} mL`, 'high']] }) },
  { key: 'intussusception', step: 'belly', others: ['ct', 'antibiotic', 'ammonia'], src: ['nw-kidcoma', 'nw-rch'], why: 'Limp and pale between bouts of crying: a telescoped bowel can show as drowsiness alone. Two thirds of infants in coma from any cause first look only "generally ill". Ultrasound shows a target.', make: (r) => ({ who: `Baby, ${int(r, 5, 14)} months`, story: 'Screamed and pulled up the legs every 20 minutes, vomited, now limp and pale in between. Soft fullness on the right of the belly.', v: V(r, 152, 86, 50, 98, 30, 37.3), labs: [['Glucose', '96 mg/dL']] }) },
  { key: 'metabolic-baby', step: 'ammonia', others: ['ct', 'belly', 'eeg'], src: ['nw-chop'], why: 'A well newborn who fades after a few days of milk, breathes fast and is ALKALINE has high ammonia until proven otherwise. Stop protein, run dextrose, call metabolism. Cover sepsis at the same time.', make: (r) => ({ who: `Newborn, ${int(r, 2, 6)} days`, story: 'Well at birth. Now feeds poorly, vomits, floppy, hard to wake, breathes fast.', v: V(r, 158, 68, 40, 98, 68, 36.2), labs: [['Glucose', '74 mg/dL'], ['Venous pH', '7.51', 'high'], ['PCO2', '22 mmHg', 'low']] }) },
  { key: 'nmdar', step: 'admit', others: ['causes', 'lactulose', 'thiamine'], src: ['nw-nmdarkid', 'nw-nmdar'], why: 'New psychosis with a seizure, odd mouth movements or poor speech is encephalitis until tested. Only 5% of children with this disease had psychiatric signs alone, and nearly all of those had an abnormal first test.', make: (r) => ({ who: `Girl, ${int(r, 7, 17)}`, story: 'Two weeks of odd behavior, now barely speaks, does not sleep, chews and grimaces. One seizure yesterday.', v: V(r, 122, 148, 92, 98, 20, 37.8), labs: [['Glucose', '94 mg/dL'], ['Drug screen', 'negative']] }) },
];
export function confusedCase(seed: number): Confused {
  const i = shuffle(CONFUSED.map((_, k) => k), 31 + Math.floor((seed - 1) / CONFUSED.length))[(seed - 1) % CONFUSED.length] ?? 0;
  const c = CONFUSED[i]; const made = c.make(rng(seed * 13 + 5));
  return { key: c.key, step: c.step, others: c.others, why: c.why, src: c.src, ...made };
}

/* ───────────── weakness map ───────────── */
export type Site = 'brain' | 'cord' | 'horn' | 'root' | 'cauda' | 'nerve' | 'junction' | 'muscle';
export const G = ['face', 'armProx', 'armDist', 'trunk', 'legProx', 'legDist'] as const;
export type Grp = (typeof G)[number];
export type Pair = [number, number]; // [patient's right, patient's left]
export interface Neuro { power: Record<Grp, Pair>; numb: Record<Grp, Pair>; reflex: { biceps: Pair; knee: Pair; ankle: Pair }; toes: [('up' | 'down' | 'mute'), ('up' | 'down' | 'mute')]; bladder: string; level?: string; saddle: boolean }
export const CORD = ['C4', 'C6', 'T1', 'T4', 'T10', 'L1'] as const;
const five = (): Record<Grp, Pair> => ({ face: [5, 5], armProx: [5, 5], armDist: [5, 5], trunk: [5, 5], legProx: [5, 5], legDist: [5, 5] });
const zero = (): Record<Grp, Pair> => ({ face: [0, 0], armProx: [0, 0], armDist: [0, 0], trunk: [0, 0], legProx: [0, 0], legDist: [0, 0] });
/** Exam for one lesion. One-sided lesions (brain, horn, root) sit so that the weak side is the patient's LEFT for brain and right for horn and root. early = first hours of cord shock. */
export function neuro(site: Site, cord = 3, early = false): Neuro {
  const p = five(), n = zero(); const c = clamp(Math.round(cord), 0, CORD.length - 1);
  const base: Neuro = { power: p, numb: n, reflex: { biceps: [2, 2], knee: [2, 2], ankle: [2, 2] }, toes: ['down', 'down'], bladder: 'normal', saddle: false };
  const left = (r: Record<Grp, Pair>, v: Partial<Record<Grp, number>>) => { for (const k of G) if (v[k] !== undefined) r[k] = [r[k][0], v[k] as number]; };
  const right = (r: Record<Grp, Pair>, v: Partial<Record<Grp, number>>) => { for (const k of G) if (v[k] !== undefined) r[k] = [v[k] as number, r[k][1]]; };
  const both = (r: Record<Grp, Pair>, v: Partial<Record<Grp, number>>) => { left(r, v); right(r, v); };
  if (site === 'brain') { left(p, { face: 2, armProx: 2, armDist: 1, legProx: 3, legDist: 3 }); left(n, { face: 1, armProx: 1, armDist: 1, trunk: 1, legProx: 1, legDist: 1 }); return { ...base, reflex: { biceps: [2, early ? 1 : 3], knee: [2, early ? 1 : 3], ankle: [2, early ? 1 : 3] }, toes: ['down', 'up'] }; }
  if (site === 'cord') {
    both(p, { legProx: 1, legDist: 1, trunk: c <= 3 ? 1 : c === 4 ? 3 : 5 }); both(n, { legProx: 1, legDist: 1, trunk: c <= 3 ? 1 : c === 4 ? 0.5 : 0 });
    if (c === 0) { both(p, { armProx: 1, armDist: 0 }); both(n, { armProx: 1, armDist: 1 }); }
    if (c === 1) { both(p, { armProx: 4, armDist: 1 }); both(n, { armDist: 1 }); }
    if (c === 2) both(p, { armDist: 3 });
    const up = early ? 0 : 4; const arm = c === 0 ? up : c === 1 ? 1 : 2;
    return { ...base, reflex: { biceps: [arm, arm], knee: [up, up], ankle: [up, up] }, toes: early ? ['mute', 'mute'] : ['up', 'up'], bladder: 'full, cannot empty', level: CORD[c], saddle: true };
  }
  if (site === 'horn') { right(p, { armProx: 0, armDist: 2 }); return { ...base, power: { ...p, legProx: [4, 5] }, reflex: { biceps: [0, 2], knee: [1, 2], ankle: [2, 2] } }; }
  if (site === 'root') { right(p, { legDist: 3 }); right(n, { legDist: 1 }); return base; }
  if (site === 'cauda') { both(p, { legProx: 4, legDist: 2 }); both(n, { legDist: 1 }); return { ...base, reflex: { biceps: [2, 2], knee: [1, 1], ankle: [0, 0] }, toes: ['mute', 'mute'], bladder: 'full, painless, dribbles', saddle: true }; }
  if (site === 'nerve') { both(p, { face: 4, armProx: 4, armDist: 3, legProx: 3, legDist: 2 }); both(n, { armDist: 0.5, legDist: 0.7 }); return { ...base, reflex: { biceps: [1, 1], knee: [0, 0], ankle: [0, 0] }, toes: ['mute', 'mute'], bladder: 'mostly normal' }; }
  if (site === 'junction') { both(p, { face: 2, armProx: 3, armDist: 4, trunk: 4, legProx: 4 }); return base; }
  both(p, { armProx: 3, trunk: 4, legProx: 2, legDist: 4 }); return base;
}

/* ───────────── breathing reserve ───────────── */
/** Vital capacity in mL/kg after h hours, from a start value and a fall in percent of the start per 24 h. */
export const vcAt = (start: number, fall: number, h: number) => Math.max(4, clamp(start, 4, 80) * (1 - (clamp(fall, 0, 100) / 100) * (Math.max(0, h) / 24)));
/** Drawn link: inspiratory pull (cm H2O, as a positive size) and count on one breath fall with vital capacity; 20 mL/kg meets 30 and 20. */
export const pullAt = (vc: number) => round(clamp(30 + (vc - 20) * 1.25, 5, 90));
export const countAt = (vc: number) => round(clamp(20 + (vc - 20) * 0.75, 2, 50));
export interface Reserve { vc: boolean; pull: boolean; push: boolean; fall: boolean; any: boolean }
export function rule203040(vcMlKg: number, pull: number, push: number, fallPct: number): Reserve { const r = { vc: vcMlKg < 20, pull: pull < 30, push: push < 40, fall: fallPct > 30 }; return { ...r, any: r.vc || r.pull || r.push || r.fall }; }
export const mlPerKg = (ml: number, kg: number) => (kg > 0 ? ml / kg : 0);
/** EGRIS: days from onset to admission, face or swallowing weakness, MRC sum score 0 to 60. */
export function egris(days: number, bulbar: boolean, mrc: number) { const m = clamp(mrc, 0, 60); return (days > 7 ? 0 : days >= 4 ? 1 : 2) + (bulbar ? 1 : 0) + (m > 50 ? 0 : m > 40 ? 1 : m > 30 ? 2 : m > 20 ? 3 : 4); }
export const egrisBand = (s: number) => (s <= 2 ? { l: 'low', p: 4 } : s <= 4 ? { l: 'middle', p: 24 } : { l: 'high', p: 65 });

/* ───────────── doses ───────────── */
export const ivigDaily = (kg: number) => round(0.4 * clamp(kg, 0, 200), 1);
export const methylpred = (kg: number) => Math.min(1000, round(30 * clamp(kg, 0, 200)));
export const babyBig = (kg: number) => ({ mg: round(20 * clamp(kg, 0, 20)), ml: round(0.4 * clamp(kg, 0, 20), 1) });
/** Lyme facial palsy, child: mg per dose, twice a day. */
export const doxyDose = (kg: number) => Math.min(100, round((4.4 * clamp(kg, 0, 200)) / 2));
export const bellTaper = () => [60, 60, 60, 60, 60, 50, 40, 30, 20, 10];
export const thiamineCourse = () => 500 * 3 * 2 + 250 * 5;

/* ───────────── bedside weakness generator ───────────── */
export type Weak = 'gbs' | 'mg' | 'bot' | 'infbot' | 'tick' | 'afm' | 'tm' | 'cord' | 'kpp';
export interface WeakCase { dx: Weak; who: string; story: string; exam: [string, string][]; first: string; firstWrong: string[]; why: string; trap: string; src: string[] }
export const WEAK: Record<Weak, string> = { gbs: 'Guillain-Barré', mg: 'Myasthenia', bot: 'Botulism', infbot: 'Infant botulism', tick: 'Tick paralysis', afm: 'Acute flaccid myelitis', tm: 'Transverse myelitis', cord: 'Cord compression', kpp: 'Low potassium paralysis' };
const WC: Record<Weak, (r: () => number) => Omit<WeakCase, 'dx'>> = {
  gbs: (r) => ({ who: pick(r, [`Man, ${int(r, 24, 70)}`, `Woman, ${int(r, 24, 70)}`, `Child, ${int(r, 3, 12)} years`]), story: `${pick(r, ['Diarrhea', 'A cold'])} ${int(r, 1, 3)} weeks ago. Tingling feet and back pain, then weak legs, climbing for ${int(r, 3, 8)} days.`, exam: [['Power', 'legs worse than arms, equal on both sides'], ['Reflexes', 'gone at the ankles and knees'], ['Feeling', 'tingling, little loss'], ['Pupils', 'normal'], ['Pulse', 'swings from 58 to 130']], first: 'Vital capacity and NIF now, monitored bed', firstWrong: ['Prednisone', 'Wait for a high spinal fluid protein', 'Home with nerve tests next week'], why: 'Climbing, equal weakness with lost reflexes. One in five needs a ventilator. Spinal fluid protein is normal in 30 to 50% in week one, so do not wait for it.', trap: 'Steroid tablets do not help. Treat with IVIg or plasma exchange.', src: ['nw-eannps', 'nw-gbs10'] }),
  mg: (r) => ({ who: pick(r, [`Woman, ${int(r, 22, 44)}`, `Man, ${int(r, 60, 82)}`]), story: `${int(r, 3, 6)} weeks of double vision by evening, now trouble chewing and a nasal voice. ${pick(r, ['Started levofloxacin', 'Started azithromycin'])} 2 days ago.`, exam: [['Power', 'lids droop on long upgaze, neck and shoulders tire'], ['Reflexes', 'normal'], ['Feeling', 'normal'], ['Pupils', 'normal'], ['Ice on the lid', 'droop better by 3 mm']], first: 'Stop the trigger drug, measure breathing, plan IVIg or exchange', firstWrong: ['High-dose prednisone and home', 'IV magnesium', 'More pyridostigmine until strong'], why: 'Weakness that tires, eyes and throat first, normal pupils, reflexes and feeling. The antibiotic tipped it over.', trap: 'Avoid magnesium, aminoglycosides, fluoroquinolones, macrolides. New high-dose steroids worsen 20 to 40% in the first 2 weeks.', src: ['nw-mgfa', 'nw-crisis', 'nw-ice'] }),
  bot: (r) => ({ who: `${mw(r)}, ${int(r, 25, 68)}`, story: `${pick(r, ['Two relatives have the same signs after home-canned beans', 'Skin-popping, with a small abscess on the thigh'])}. Blurred vision and dry mouth, then slurred speech, now weak arms.`, exam: [['Power', 'eyes, throat, then arms; equal on both sides'], ['Reflexes', 'normal or low'], ['Feeling', 'normal'], ['Pupils', 'wide and slow'], ['Mind', 'clear, though the face looks sleepy']], first: 'Call the health department for antitoxin now', firstWrong: ['Wait for the stool toxin result', 'IVIg for 5 days', 'Gentamicin'], why: 'Weakness that comes DOWN from the eyes, with wide pupils, a dry mouth and normal feeling. Antitoxin stops it going further; it does not bring back what is lost.', trap: 'Do not wait for the lab. Aminoglycosides and magnesium also block the junction. Pupils may still react: they were fixed in only 25% of one series.', src: ['nw-bot', 'nw-botmmwr'] }),
  infbot: (r) => ({ who: `Baby, ${int(r, 2, 8)} months`, story: `No stool for ${int(r, 4, 7)} days, then weak cry, poor suck, floppy neck. ${pick(r, ['Had honey on a pacifier', 'Drank a powdered formula from a recalled lot', 'Lives beside a building site'])}.`, exam: [['Power', 'droopy lids, flat face, poor head control'], ['Reflexes', 'low'], ['Feeling', 'normal'], ['Pupils', 'slow, tire with repeated light'], ['Temp', '36.8 °C']], first: 'Call 510-231-7600 for BabyBIG, watch the airway', firstWrong: ['Laxative and home', 'Horse antitoxin', 'Wait for the stool result'], why: 'Constipation, then a flat face and a floppy neck in a baby with no fever. BabyBIG 0.4 mL/kg once by vein; start before the result.', trap: 'It looks like sepsis. Cover sepsis if you are unsure, without an aminoglycoside.', src: ['nw-infbot', 'nw-formula', 'nw-botmmwr'] }),
  tick: (r) => ({ who: `Girl, ${int(r, 2, 7)} years`, story: `Camping last week. Unsteady yesterday, cannot stand today. No fever, no pain.`, exam: [['Power', 'legs, now arms; climbing over 1 to 2 days'], ['Reflexes', 'gone'], ['Feeling', 'normal'], ['Pupils', 'normal'], ['Scalp', 'not yet looked at']], first: 'Comb through the hair, neck and skin folds', firstWrong: ['Lumbar puncture', 'IVIg', 'MRI under sedation'], why: 'Fast climbing weakness with no fever: look for the tick before the scan. Strength starts to return within hours of taking it out, though it may first worsen for 24 to 48 hours, so admit.', trap: 'One tick is enough, often at the hairline at the back of the head. Look for a second.', src: ['nw-tick'] }),
  afm: (r) => ({ who: `Boy, ${int(r, 3, 12)} years`, story: `Cold with fever ${int(r, 4, 9)} days ago. Arm and neck pain, then the right arm went limp overnight.`, exam: [['Power', 'right shoulder 0/5, hand 2/5, left normal'], ['Reflexes', 'lost in the weak arm only'], ['Feeling', 'normal'], ['Pupils', 'normal'], ['Tone', 'floppy']], first: 'MRI of the cord, stool and airway swabs, call the health department', firstWrong: ['Call it a pulled elbow', 'Home with ibuprofen', 'Antitoxin'], why: 'One floppy limb with lost reflexes and normal feeling after a cold: the front horn of the cord. Polio looks the same, so test the stool.', trap: 'Between 15 and 41% each year needed a ventilator. Measure breathing.', src: ['nw-afm'] }),
  tm: (r) => ({ who: pick(r, [`Girl, ${int(r, 4, 15)} years`, `Woman, ${int(r, 20, 45)}`]), story: `Back pain between the shoulder blades, then weak numb legs and no urine for ${int(r, 10, 16)} hours. A virus 2 weeks ago.`, exam: [['Power', 'both legs 2/5, arms 5/5'], ['Reflexes', 'low today, brisk later'], ['Feeling', 'lost below the nipples'], ['Pupils', 'normal'], ['Bladder scan', 'very full']], first: 'MRI of the whole spine with contrast now, catheter', firstWrong: ['IVIg for Guillain-Barré', 'CT head', 'Nerve tests next week'], why: 'A level on the trunk plus a full bladder means cord. Scan first to rule out pressure, then high-dose methylprednisolone.', trap: 'In the first days the legs are floppy, so it copies Guillain-Barré. Find the level.', src: ['nw-tm', 'nw-tmkid'] }),
  cord: (r) => ({ who: `${mw(r)}, ${int(r, 52, 80)}`, story: `${pick(r, ['Prostate', 'Lung', 'Breast', 'Kidney'])} cancer. ${int(r, 3, 8)} weeks of mid-back pain, worse lying down. Legs heavy on the stairs for 3 days.`, exam: [['Power', 'both legs 3/5'], ['Reflexes', 'brisk knees, toes up'], ['Feeling', 'less below the ribs'], ['Pupils', 'normal'], ['Spine', 'sore to tap at T7']], first: 'Dexamethasone 16 mg, whole-spine MRI, call surgery and oncology', firstWrong: ['Lumbar spine films', 'Physiotherapy', 'Lumbar puncture'], why: 'Known cancer, night pain and brisk weak legs: pressure on the cord. Walking in means a better chance of walking out.', trap: 'The pain is thoracic, so a lumbar MRI misses it. Scan the whole spine.', src: ['nw-nicecord', 'nw-patchell'] }),
  kpp: (r) => ({ who: `Man, ${int(r, 18, 38)}`, story: 'Big meal and hard exercise yesterday. Woke unable to lift his legs or arms. Same thing once last year. Tremor for a month.', exam: [['Power', 'hips and shoulders 1 to 2/5'], ['Reflexes', 'low'], ['Feeling', 'normal'], ['Pupils', 'normal'], ['ECG', 'flat T, U waves']], first: 'Potassium and ECG now, then thyroid tests', firstWrong: ['Lumbar puncture', 'IVIg', 'MRI of the spine'], why: 'Sudden limp limbs, normal feeling, spared face and breathing: potassium has moved into the cells. Replace a little, slowly: it comes back out. See the potassium topic.', trap: 'Sugar drips and full replacement doses both do harm: low first, high later.', src: ['nw-mt'] }),
};
export function weakCase(seed: number): WeakCase { const keys = Object.keys(WC) as Weak[]; const dx = shuffle(keys, 17 + Math.floor((seed - 1) / keys.length))[(seed - 1) % keys.length] ?? 'gbs'; return { dx, ...WC[dx](rng(seed * 11 + 3)) }; }

/* ───────────── spine canal ───────────── */
export type Press = 'disc' | 'abscess' | 'metastasis' | 'hematoma';
/** Drawn model: bladder left after voiding (mL) as the canal closes (0 to 100%). */
export const residual = (sq: number) => round(clamp(sq < 45 ? 30 + sq * 0.6 : 57 + (sq - 45) * 15, 20, 900) / 10) * 10;
export const residualFlag = (ml: number) => ml >= 200;
export const stage = (sq: number) => (sq < 15 ? 0 : sq < 40 ? 1 : sq < 60 ? 2 : sq < 80 ? 3 : 4);

/* ───────────── red flag values (Downie 2013) ───────────── */
export interface Flag { key: string; label: string; of: 'fracture' | 'cancer'; base: number; p: number; lo: number; hi: number; note: string }
export const FLAGS: Flag[] = [
  { key: 'age', label: 'Older age', of: 'fracture', base: 1, p: 9, lo: 3, hi: 25, note: 'A nudge, not a verdict. Fourteen studies set different age limits, from 64 up.' },
  { key: 'trauma', label: 'Severe trauma', of: 'fracture', base: 5, p: 11, lo: 8, hi: 16, note: 'In an older adult a fall from standing can be enough.' },
  { key: 'steroid', label: 'Long steroid use', of: 'fracture', base: 1, p: 33, lo: 10, hi: 67, note: 'One in three. Image, even without a fall.' },
  { key: 'bruise', label: 'Bruise or graze over the spine', of: 'fracture', base: 5, p: 62, lo: 49, hi: 74, note: 'The strongest single sign, and it costs one look at the bare back.' },
  { key: 'three', label: 'Any 3 of: woman, over 70, severe trauma, steroids', of: 'fracture', base: 1, p: 90, lo: 34, hi: 99, note: 'Flags gain power together. The range is wide because few people had all three.' },
  { key: 'cancer-clinic', label: 'Past cancer, seen in a clinic', of: 'cancer', base: 0.5, p: 7, lo: 3, hi: 16, note: 'The only single flag that meaningfully raised the chance of cancer.' },
  { key: 'cancer-ed', label: 'Past cancer, seen in an ED', of: 'cancer', base: 1.5, p: 33, lo: 22, hi: 46, note: 'Same flag, sicker crowd: one in three. Image in the ED.' },
  { key: 'weight', label: 'Weight loss, or no better after a month', of: 'cancer', base: 0.5, p: 3, lo: 0, hi: 3, note: 'Below 3% for each alone. Follow up; do not scan on this alone.' },
];

/* ───────────── back desk generator ───────────── */
export type Desk = 'mri' | 'bloods' | 'aorta' | 'film' | 'home';
export const DESK: Record<Desk, string> = { mri: 'MRI now', bloods: 'ESR and CRP first', aorta: 'Aorta ultrasound now', film: 'Plain film or CT', home: 'Home with a plan' };
export interface BackCase { who: string; story: string; exam: string; want: Desk; why: string; plan: string; src: string[] }
const BC: ((r: () => number) => BackCase)[] = [
  (r) => ({ who: `${mw(r)}, ${int(r, 24, 54)}`, story: `Lifted a box ${int(r, 1, 5)} days ago. Low back pain, stiff, no leg signs.`, exam: 'Power, reflexes, feeling and saddle normal. No fever.', want: 'home', why: 'Most back pain has no dangerous cause and gets better by itself. A picture today adds cost and false alarms, not relief.', plan: 'Heat, stay active, naproxen 500 mg twice a day with food if no kidney, ulcer or heart reason against it. Adding a muscle relaxant or oxycodone did not help. Come back for numb saddle, bladder trouble, weak legs or fever.', src: ['nw-acr', 'nw-naproxen', 'nw-acp'] }),
  (r) => ({ who: `${mw(r)}, ${int(r, 28, 52)}`, story: `Shooting pain from the back to the ${pick(r, ['left', 'right'])} big toe for ${int(r, 4, 14)} days.`, exam: 'Straight leg raise sore. Big toe 4+/5, not getting worse. Ankle jerk, saddle and bladder normal.', want: 'home', why: 'One root, mild, stable: an L5 disc. Most settle. MRI after about 6 weeks without gain, or sooner if weakness grows.', plan: 'NSAID, walking. A 15-day prednisone course gave a little more function (6 of 100 points) and no less pain. Return for new weakness or bladder signs.', src: ['nw-acr', 'nw-sciatica'] }),
  (r) => ({ who: `${mw(r)}, ${int(r, 30, 55)}`, story: 'Known disc. Pain in both legs since yesterday, saddle numb, has to push to start urine.', exam: `Ankle jerks gone. Bladder holds ${int(r, 260, 640)} mL after voiding.`, want: 'mri', why: 'Cauda equina syndrome, still incomplete: the bladder works with effort. This is the stage where hours matter.', plan: 'MRI within 4 hours of asking. Call the spine surgeon before the scan is reported. Aim for surgery well inside 48 hours.', src: ['nw-girft', 'nw-ahn'] }),
  (r) => ({ who: `${mw(r)}, ${int(r, 29, 63)}`, story: `${pick(r, ['Injects drugs', 'On dialysis through a line', 'Diabetes, recent skin abscess'])}. ${int(r, 4, 12)} days of deep mid-back pain, second visit. No fever today.`, exam: 'Very sore to tap at one spot. Power and reflexes normal.', want: 'bloods', why: 'A risk factor plus spine pain, but no deficit. In such patients an ESR was 100% sensitive (67% specific) for an epidural abscess. High result: MRI today. Fever is missing in many.', plan: 'ESR, CRP and 2 blood cultures. If raised, or if you still worry, MRI with contrast. Any weakness: skip the wait and scan.', src: ['nw-davis11', 'nw-sea25'] }),
  (r) => ({ who: `${mw(r)}, ${int(r, 34, 66)}`, story: 'Infected dialysis line last month. Back pain for a week, now fever and heavy legs.', exam: 'Temp 38.7 °C. Legs 3/5. Lost feeling below the navel.', want: 'mri', why: 'Pain, fever and weakness together: only about 1 in 8 has all three, and it is late. Do not wait for the blood result.', plan: 'Blood cultures, then antibiotics at once because there is a deficit. MRI of the whole spine, surgeon on the phone. No lumbar puncture.', src: ['nw-davis04', 'nw-idsa', 'nw-seamsd'] }),
  (r) => ({ who: `Man, ${int(r, 64, 84)}`, story: `Sudden left flank and back pain, felt faint. Smoker. "Another kidney stone," but he has never had one.`, exam: `Pulse ${int(r, 98, 118)}, blood pressure ${int(r, 88, 104)}/60. Belly tender.`, want: 'aorta', why: 'A first "stone" in an older man is an aortic aneurysm until the probe says no.', plan: 'Bedside ultrasound now, blood and a vascular surgeon together. See the aorta topic.', src: ['nw-aaa'] }),
  (r) => ({ who: `Woman, ${int(r, 71, 88)}`, story: 'Took prednisone for two years. Bent to the oven and felt a snap in the mid back.', exam: 'Sore over T12. Legs, reflexes, bladder normal.', want: 'film', why: 'Age, female sex and long steroid use: three flags together put the chance of a fracture near 90%.', plan: 'Film or CT. If broken: pain control, early walking, bone treatment through her own doctor. MRI if there is any leg sign or you suspect cancer.', src: ['nw-downie'] }),
  (r) => ({ who: `Boy, ${int(r, 14, 34)} months`, story: `Limps, then refuses to walk or sit for ${int(r, 4, 10)} days. Cries on diaper change.`, exam: 'Temp 37.6 °C. Will not bend to pick up a toy. Hips move freely.', want: 'bloods', why: 'Refusing to sit or bend in a child under 5 points to an infected disc. An ESR over 20 or raised CRP is about 95% sensitive for spine infection in children; films stay normal for 2 to 3 weeks.', plan: 'CBC, ESR, CRP, blood culture, then MRI the same day if raised. Cover Staphylococcus aureus and Kingella.', src: ['nw-kidback'] }),
  (r) => ({ who: `Girl, ${int(r, 12, 17)}`, story: `Gymnast. Low back pain for ${int(r, 3, 7)} weeks, worse bending back.`, exam: 'Sore at L5. Tight hamstrings. Nerves normal, no night pain, no fever.', want: 'film', why: 'Pain on arching back in a young athlete: a stress break of the back arch (spondylolysis), at L5 in most. Two views are enough; oblique films only double the dose. MRI if the films are clean and pain goes on.', plan: 'Rest from arching, core work, NSAID for short spells. Over 90% settle without surgery.', src: ['nw-kidback'] }),
  (r) => ({ who: `${pick(r, ['Boy', 'Girl'])}, ${int(r, 4, 11)}`, story: `Back pain that wakes at night for ${int(r, 4, 8)} weeks. Trips more than before.`, exam: 'Brisk knee jerks. Walks stiffly. Pale.', want: 'mri', why: 'Night pain and long-tract signs in a child: tumor or infection pressing on the cord. Weakness, gait change or bladder signs skip every other test.', plan: 'Urgent MRI of the whole spine, blood count with smear, call neurosurgery and oncology.', src: ['nw-kidback'] }),
  (r) => ({ who: `${mw(r)}, ${int(r, 55, 79)}`, story: `${pick(r, ['Breast', 'Prostate', 'Lung'])} cancer 3 years ago. Mid-back pain at night for a month. Legs unsteady this week.`, exam: 'Tender T6. Both legs 4/5, toes up.', want: 'mri', why: 'Past cancer in an ED patient alone means about a 33% chance of cancer in the spine; here the cord is already squeezed.', plan: 'Dexamethasone 16 mg now, whole-spine MRI, at the latest within 24 hours. Surgery plus radiation kept 84% walking against 57% with radiation alone.', src: ['nw-nicecord', 'nw-patchell'] }),
  (r) => ({ who: `${mw(r)}, ${int(r, 62, 85)}`, story: `On warfarin. Sudden severe back pain ${int(r, 4, 9)} hours ago, then legs giving way.`, exam: 'No fever. Both legs 2/5, numb below the ribs. INR 4.1.', want: 'mri', why: 'Sudden pain then paralysis on a blood thinner: bleeding into the spinal canal.', plan: 'Reverse the blood thinner while MRI is being set up. Drain it at once: signs grow over minutes to hours.', src: ['nw-msdhem'] }),
];
export function backCase(seed: number): BackCase { const i = shuffle(BC.map((_, k) => k), 53 + Math.floor((seed - 1) / BC.length))[(seed - 1) % BC.length] ?? 0; return BC[i](rng(seed * 17 + 9)); }

export const TESTS: SelfTest[] = [
  ['nw GCS E3 V4 M5', gcsSum(3, 4, 5) ?? 0, 12, 0],
  ['nw GCS-P 6 with two dead pupils', gcsPupils(6, 2), 4, 0],
  ['nw GCS with a tube has no total', gcsSum(2, null, 5) === null ? 1 : 0, 1, 0],
  ['nw 4AT drowsy, 1 mistake, months poor, acute', fourAT(4, 1, 1, 4), 10, 0],
  ['nw VC 1,120 mL in 70 kg', mlPerKg(1120, 70), 16, 0.01],
  ['nw VC 40 falling 50% a day at 12 h', vcAt(40, 50, 12), 30, 0.01],
  ['nw 20/30/40 fires on NIF 28', rule203040(24, 28, 45, 10).any ? 1 : 0, 1, 0],
  ['nw 20/30/40 silent', rule203040(24, 35, 45, 10).any ? 1 : 0, 0, 0],
  ['nw EGRIS 2 days, bulbar, MRC 38', egris(2, true, 38), 5, 0],
  ['nw methylprednisolone 18 kg', methylpred(18), 540, 0],
  ['nw methylprednisolone cap', methylpred(45), 1000, 0],
  ['nw IVIg a day at 20 kg', ivigDaily(20), 8, 0.01],
  ['nw BabyBIG mL at 6 kg', babyBig(6).ml, 2.4, 0.01],
  ['nw doxycycline 20 kg', doxyDose(20), 44, 0],
  ['nw Bell taper total mg', bellTaper().reduce((a, b) => a + b, 0), 450, 0],
  ['nw thiamine course mg', thiamineCourse(), 4250, 0],
  ['nw residual cut', (residualFlag(200) ? 1 : 0) + (residualFlag(190) ? 1 : 0), 1, 0],
];

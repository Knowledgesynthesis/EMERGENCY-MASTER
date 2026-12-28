import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
export const rng = (seed: number) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(r() * xs.length))];
export const shuffle = <T,>(r: () => number, xs: readonly T[]): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ── drawing helpers: closed outline in polar form, with an optional dent ── */
export function blob(cx: number, cy: number, rx: number, ry: number, rot = 0, mod?: (deg: number) => number): string {
  const R = (rot * Math.PI) / 180; const p: string[] = [];
  for (let d = 0; d < 360; d += 9) { const a = (d * Math.PI) / 180; const k = mod ? mod(d) : 1; const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; p.push(`${(cx + x * Math.cos(R) - y * Math.sin(R)).toFixed(1)},${(cy + x * Math.sin(R) + y * Math.cos(R)).toFixed(1)}`); }
  return `M${p.join(' L')}Z`;
}
/** 1 at angle `at`, falling smoothly to 0 at `width` degrees away. */
export const bump = (deg: number, at: number, width: number) => { const d = Math.abs(((deg - at + 540) % 360) - 180); return d >= width ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * d) / width); };

/* ── physics ── */
export const SOUND = 1540; // m/s
export const wavelengthMm = (mhz: number) => SOUND / 1000 / clamp(mhz, 0.5, 30);
export const echoMicros = (cm: number) => (2 * clamp(cm, 0, 40) * 10000) / SOUND;
/** loss over the way down and back: about 1 dB for each cm of depth and each MHz */
export const lossDb = (mhz: number, cm: number) => 2 * 0.5 * clamp(mhz, 0, 30) * clamp(cm, 0, 40);
/** deepest useful depth for a machine that can still use an echo 100 dB down */
export const reachCm = (mhz: number, range = 100) => range / Math.max(0.5, clamp(mhz, 0.5, 30));

/* ── eFAST ── */
export type View = 'ruq' | 'luq' | 'pelvis' | 'heart' | 'lungR' | 'lungL';
export const VIEWS: { id: View; name: string; ask: string; depth: number }[] = [
  { id: 'ruq', name: 'Right upper belly', ask: 'Black stripe beside the kidney or at the liver tip? Blood above the diaphragm?', depth: 16 },
  { id: 'luq', name: 'Left upper belly', ask: 'Black crescent around the spleen?', depth: 16 },
  { id: 'heart', name: 'Heart, below the xiphoid', ask: 'Black rim around the heart?', depth: 18 },
  { id: 'pelvis', name: 'Pelvis', ask: 'Black corners behind the bladder?', depth: 14 },
  { id: 'lungR', name: 'Right lung, front', ask: 'Does the bright line slide?', depth: 5 },
  { id: 'lungL', name: 'Left lung, front', ask: 'Does the bright line slide?', depth: 5 },
];
export type Host = 'adult' | 'child';
export type Path = 'or' | 'sac' | 'chest' | 'ct' | 'watch';
export const PATHS: Record<Path, string> = { or: 'Operating room, no CT', sac: 'Open or drain the pericardium', chest: 'Decompress the chest', ct: 'CT', watch: 'Exam, laboratory tests, repeat scan' };
export interface Efast { host: Host; story: string; unstable: boolean; ml: number; fluid: Record<'ruq' | 'luq' | 'pelvis' | 'heart', number>; hemothorax: boolean; air: 'none' | 'R' | 'L'; path: Path; hr: number; sbp: number; dbp: number; spo2: number; rr: number; why: string }
const FLUIDS = ['belly', 'tamponade', 'air', 'clean', 'small', 'stablefluid'] as const;
export function makeEfast(seed: number, host: Host): Efast {
  const r = rng(seed * 7 + (host === 'child' ? 3 : 0)); const kind = FLUIDS[(seed + (host === 'child' ? 2 : 0)) % FLUIDS.length];
  const kid = host === 'child'; const fluid = { ruq: 0, luq: 0, pelvis: 0, heart: 0 }; let air: Efast['air'] = 'none'; let hemothorax = false; let ml = 0;
  const unstable = kind === 'belly' || kind === 'tamponade' || kind === 'air';
  if (kind === 'belly') { ml = Math.round((700 + r() * 900) / 50) * 50; fluid.ruq = 0.6 + r() * 0.4; fluid.luq = r() < 0.6 ? 0.5 + r() * 0.5 : 0; fluid.pelvis = r() < 0.6 ? 0.6 : 0.3; }
  if (kind === 'stablefluid') { ml = 500; fluid.ruq = 0.35; fluid.pelvis = r() < 0.5 ? 0.35 : 0; }
  if (kind === 'small') { ml = 250; }
  if (kind === 'tamponade') fluid.heart = 0.7 + r() * 0.3;
  if (kind === 'air') { air = r() < 0.5 ? 'R' : 'L'; hemothorax = air === 'R' && r() < 0.6; }
  if (kid) ml = Math.round((ml * 0.4) / 10) * 10;
  const path: Path = kind === 'belly' ? 'or' : kind === 'tamponade' ? 'sac' : kind === 'air' ? 'chest' : kind === 'stablefluid' ? 'ct' : 'watch';
  const sbp = unstable ? (kid ? 64 : 78) + Math.round(r() * 8) : (kid ? 102 : 124) + Math.round(r() * 12);
  const hr = unstable ? (kid ? 152 : 126) + Math.round(r() * 14) : (kid ? 104 : 86) + Math.round(r() * 12);
  const story = kid
    ? pick(r, ['7-year-old thrown from a bike, 24 kg.', '7-year-old hit by a car at low speed, 24 kg.', '7-year-old kicked by a horse, 24 kg.']) : pick(r, ['41-year-old driver, side impact.', '29-year-old fell from a ladder.', '63-year-old hit by a scooter.', '35-year-old with a stab wound left of the breastbone.']);
  const why = { or: 'Low pressure and free belly fluid: this patient bleeds and needs a surgeon, not a scanner.', sac: 'Low pressure and fluid around the heart after injury: the sac must be opened or drained.', chest: 'Low pressure and no sliding on one side after chest injury: let the air out.', ct: 'Stable with free fluid: CT finds the organ and grades it.', watch: `The scan is clean${ml ? `, although ${ml} mL lies in the belly. Most operators need about 600 mL in an adult to see it` : ''}. A clean scan clears nobody: examine, test, repeat.` }[path];
  return { host, story: kind === 'tamponade' && !kid ? '35-year-old with a stab wound left of the breastbone.' : story, unstable, ml, fluid, hemothorax, air, path, hr, sbp, dbp: Math.round(sbp * (kind === 'tamponade' ? 0.8 : 0.62)), spo2: kind === 'air' ? 88 : 97, rr: unstable ? (kid ? 36 : 28) : kid ? 22 : 16, why };
}
export const viewPositive = (c: Efast, v: View) => (v === 'lungR' ? c.air === 'R' : v === 'lungL' ? c.air === 'L' : v === 'ruq' ? c.fluid.ruq > 0 || c.hemothorax : c.fluid[v] > 0);

/* ── heart ── */
/** Radius left at the end of systole when volume falls by EF and the chamber shrinks evenly in three directions. */
export const systolicScale = (ef: number) => Math.cbrt(1 - clamp(ef, 5, 85) / 100);
/** Contraction 0..1 over one beat (phase 0..1): squeeze in the first 38%, then fill. */
export const squeeze = (phase: number) => { const p = ((phase % 1) + 1) % 1; return p < 0.24 ? 0.5 - 0.5 * Math.cos((Math.PI * p) / 0.24) : p < 0.36 ? 1 : p < 0.6 ? 0.5 + 0.5 * Math.cos((Math.PI * (p - 0.36)) / 0.24) : 0; };
/** Mitral opening 0..1: wide in early filling, half in mid filling, second small opening before the next beat. */
export const mitral = (phase: number) => { const p = ((phase % 1) + 1) % 1; if (p < 0.42) return 0; if (p < 0.62) return Math.sin((Math.PI * (p - 0.42)) / 0.26); if (p < 0.8) return 0.5; return 0.35 + 0.4 * Math.sin((Math.PI * (p - 0.8)) / 0.2); };
/** Model gap between leaflet and septum, mm: 7 mm at an ejection fraction of 40%. */
export const epssMm = (ef: number) => clamp(17 - 0.25 * ef, 0, 20);
export const efClass = (ef: number) => (ef > 70 ? 'Hyperdynamic' : ef >= 50 ? 'Normal' : ef > 30 ? 'Reduced' : 'Severely reduced');
export const epssWide = (mm: number) => mm > 7;
export const ivcIndex = (max: number, min: number) => (max > 0 ? clamp((max - min) / max, 0, 1) : 0);
export type HeartDx = 'normal' | 'weak' | 'hyper' | 'right' | 'effusion' | 'tamponade';
export const HEART_DX: Record<HeartDx, { l: string; why: string }> = {
  normal: { l: 'Normal', why: 'The walls thicken, the leaflet nearly touches the septum, the right side is smaller, no black rim.' },
  weak: { l: 'Weak left ventricle', why: 'The chamber hardly changes size and the leaflet stays far from the septum. Go easy on fluid and look at the lungs.' },
  hyper: { l: 'Nearly empty, racing', why: 'The walls almost touch in each beat. Think of blood loss or sepsis, and look for the source.' },
  right: { l: 'Big right ventricle', why: 'The right side is as large as the left and flattens the septum. Think old lung disease, pulmonary hypertension, right-sided infarction or an embolus (see Cardio Master).' },
  effusion: { l: 'Fluid, heart still fills', why: 'A black rim, but the right side keeps its round shape while filling. Watch pressure, look again.' },
  tamponade: { l: 'Fluid that squeezes the heart', why: 'The right ventricle folds in while the mitral valve is open, and the vena cava stays wide. Drain it.' },
};
export interface HeartState { ef: number; rv: number; fluid: number; tight: boolean; hr: number }
export function makeHeart(seed: number): { dx: HeartDx; s: HeartState } {
  const r = rng(seed * 13 + 5); const keys = Object.keys(HEART_DX) as HeartDx[]; const dx = keys[Math.floor(r() * keys.length)];
  const j = r();
  const s: Record<HeartDx, HeartState> = { normal: { ef: 58 + j * 8, rv: 0.3, fluid: 0, tight: false, hr: 76 }, weak: { ef: 14 + j * 12, rv: 0.35, fluid: 0, tight: false, hr: 108 }, hyper: { ef: 78 + j * 5, rv: 0.2, fluid: 0, tight: false, hr: 132 }, right: { ef: 60, rv: 0.85 + j * 0.15, fluid: 0, tight: false, hr: 112 }, effusion: { ef: 60, rv: 0.3, fluid: 0.4 + j * 0.3, tight: false, hr: 88 }, tamponade: { ef: 64, rv: 0.3, fluid: 0.6 + j * 0.4, tight: true, hr: 126 } };
  return { dx, s: s[dx] };
}
export const ivcOf = (s: HeartState) => { const wide = s.tight || s.rv > 0.7 || s.ef <= 30; const empty = s.ef > 70; const max = wide ? 2.5 : empty ? 1.1 : 1.8; return { max, min: wide ? max * 0.85 : empty ? 0.2 : max * 0.4 }; };

/* ── veins ── */
export type LegSite = 'groin' | 'thigh' | 'knee';
export interface Leg { clot: LegSite | null; clotGray: boolean; story: string }
export function makeLeg(seed: number): Leg {
  const r = rng(seed * 17 + 1); const k = r(); const clot = k < 0.32 ? null : k < 0.55 ? 'groin' : k < 0.72 ? 'thigh' : 'knee';
  return { clot, clotGray: r() < 0.5, story: pick(r, ['48-year-old, leg in a cast for three weeks.', '16-year-old on a combined pill, swollen calf after a long flight.', '71-year-old with cancer and a heavy thigh.', '34-year-old, two weeks after giving birth.', '59-year-old with a painful, warm calf.']) };
}
/** Vein height left (0..1) for a probe pressure 0..100; a clot resists. */
export const veinOpen = (pressure: number, clot: boolean) => (clot ? 1 - 0.12 * clamp(pressure / 100, 0, 1) : clamp(1 - pressure / 55, 0.04, 1));
export const arteryOpen = (pressure: number) => 1 - 0.28 * clamp((pressure - 60) / 40, 0, 1);

/* ── needle: skin entry at x = 0, angle to the skin in degrees, lengths in mm ── */
export const tip = (len: number, angle: number) => { const a = (clamp(angle, 5, 85) * Math.PI) / 180; return { x: len * Math.cos(a), z: len * Math.sin(a) }; };
/** depth at which the needle line crosses the plane x = probe, or null if it has not reached it */
export const crossAt = (probe: number, len: number, angle: number) => (tip(len, angle).x + 0.001 < probe ? null : probe * Math.tan((clamp(angle, 5, 85) * Math.PI) / 180));
export const tipPlace = (z: number, top: number, width: number): 'short' | 'in' | 'through' => (z < top + 0.6 ? 'short' : z > top + width - 0.4 ? 'through' : 'in');

/* ── kidney and bladder ── */
export const bladderMl = (w: number, d: number, h: number, k = 0.52) => Math.max(0, w * d * h * k);
export const kidCapacity = (years: number) => 30 + 30 * clamp(years, 0, 12);
export const GRADES = ['None', 'Mild', 'Moderate', 'Severe'] as const;

/* ── soft tissue ── */
export type SoftKind = 'cellulitis' | 'abscess' | 'gas' | 'node' | 'foreign' | 'vessel';
export const SOFT: Record<SoftKind, { l: string; look: string; next: string }> = {
  cellulitis: { l: 'Cellulitis', look: 'Bright fat lobules with dark lines between them, no pocket. Leg edema can look the same: the skin and the story decide.', next: 'Antibiotics, mark the edge, look again in 1 to 2 days.' },
  abscess: { l: 'Abscess', look: 'A dark or gray pocket, brighter behind it. The content swirls with pressure and has no flow inside.', next: 'Measure the roof, check for vessels on the way, then drain.' },
  gas: { l: 'Gas in the fascia', look: 'Bright specks that throw a dirty gray shadow, with fluid along a thick fascia.', next: 'Surgeon now, treatment now. Do not wait for more pictures.' },
  node: { l: 'Lymph node', look: 'An oval with a dark rim and a bright center. Color shows one stalk of vessels into the center.', next: 'Do not cut. Look for the infection it drains.' },
  foreign: { l: 'Foreign body', look: 'A short bright line with a shadow and a thin dark halo.', next: 'Mark depth and direction, then remove it. A negative scan would not clear the wound.' },
  vessel: { l: 'Artery or aneurysm', look: 'A black pocket with thin walls that fills with pulsing color.', next: 'Never cut. Call a surgeon who treats vessels.' },
};
export interface SoftCase { kind: SoftKind; seed: number; x: number; y: number; size: number; gray: boolean; story: string }
export function makeSoft(seed: number): SoftCase {
  const r = rng(seed * 19 + 2); const kind = pick(r, Object.keys(SOFT) as SoftKind[]);
  const story: Record<SoftKind, string[]> = {
    cellulitis: ['6-year-old, warm red patch on the calf after a bite.', '66-year-old, red tender shin with fever.'], abscess: ['3-year-old, tender lump on the thigh for four days.', '27-year-old, painful lump in the armpit.'], gas: ['63-year-old with diabetes, severe thigh pain, skin only slightly dusky.', '44-year-old, foot pain out of proportion, fever.'],
    node: ['9-year-old with a scratched foot and a lump in the groin crease.', '19-year-old with a sore throat and a lump on the neck.'], foreign: ['8-year-old who stepped on a wooden stick last week.', '38-year-old gardener with a swollen palm.'], vessel: ['52-year-old who has a lump in the groin after a catheter test.', '31-year-old with a tender lump on the inner arm after a deep cut.'],
  };
  return { kind, seed, x: 120 + Math.round(r() * 60), y: 95 + Math.round(r() * 30), size: 24 + Math.round(r() * 12), gray: r() < 0.5, story: pick(r, story[kind]) };
}

/* ── restraint ── */
export const orderHours = (age: number) => (age >= 18 ? 4 : age >= 9 ? 2 : 1);
export const checksDue = (min: number, every = 15) => Math.floor(clamp(min, 0, 1440) / every);
export interface RestraintRun { calmAt: number; quietAt: number }
export const makeRestraint = (seed: number): RestraintRun => { const r = rng(seed * 23 + 9); const calmAt = 25 + Math.round(r() * 60); return { calmAt, quietAt: calmAt + 10 }; };

/* ── handoff ── */
export type Slot = 'I' | 'P' | 'A' | 'S1' | 'S2' | 'X';
export const SLOTS: { id: Slot; l: string; hint: string }[] = [
  { id: 'I', l: 'Illness severity', hint: 'stable, watch closely, unstable' }, { id: 'P', l: 'Patient summary', hint: 'who, why, what was done' }, { id: 'A', l: 'Action list', hint: 'to do, who, when' }, { id: 'S1', l: 'Situation awareness', hint: 'if this, then that' }, { id: 'S2', l: 'Synthesis', hint: 'the receiver says it back' }, { id: 'X', l: 'Leave out', hint: 'not needed now' },
];
export const REQUIRED: Slot[] = ['I', 'P', 'A', 'S1', 'S2'];
export const missingSlots = (have: Slot[]) => REQUIRED.filter((s) => !have.includes(s));
/** seconds to say a text at 150 words a minute */
export const speakSec = (text: string) => { const w = text.trim() ? text.trim().split(/\s+/).length : 0; return Math.round((w / 150) * 60); };

export const TESTS: SelfTest[] = [
  ['cr bladder 10 x 8 x 9 x 0.52', bladderMl(10, 8, 9), 374.4, 1e-6],
  ['cr bladder with 0.72', bladderMl(10, 8, 9, 0.72), 518.4, 1e-6],
  ['cr expected capacity at 6 years = 210 mL', kidCapacity(6), 210, 0],
  ['cr restraint order at 8 years', orderHours(8), 1, 0],
  ['cr restraint order at 9 years', orderHours(9), 2, 0],
  ['cr restraint order at 17 years', orderHours(17), 2, 0],
  ['cr restraint order at 18 years', orderHours(18), 4, 0],
  ['cr checks due after 2 h', checksDue(120), 8, 0],
  ['cr IVC index 2.0 to 0.8 = 60%', ivcIndex(2, 0.8), 0.6, 1e-9],
  ['cr EPSS 7 mm is not above the cut', epssWide(7) ? 1 : 0, 0, 0],
  ['cr EPSS 7.5 mm is above the cut', epssWide(7.5) ? 1 : 0, 1, 0],
  ['cr I-PASS missing items when only I and P are given', missingSlots(['I', 'P']).length, 3, 0],
  ['cr wavelength at 5 MHz, mm', wavelengthMm(5), 0.308, 1e-9],
  ['cr echo time from 10 cm, microseconds', echoMicros(10), 129.87, 0.01],
  ['cr systolic radius at EF 60% = cube root of 0.4', systolicScale(60), 0.7368, 1e-4],
  ['cr needle 20 mm at 45 degrees, depth', tip(20, 45).z, 14.142, 1e-3],
];

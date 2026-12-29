import type { SelfTest } from './types';

// Trauma math. Curves marked "teaching model" are drawn to follow the published classes and thresholds; they are not patient data.
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
/** Deterministic random stream for generated patients. */
export function stream(seed: number) { let a = Math.imul((Math.floor(Math.abs(seed)) + 1) | 0, 2654435761) | 0; return () => { a = (a + 1831565813) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pickFrom = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(r() * xs.length))];
export const between = (r: () => number, a: number, b: number) => Math.round(a + r() * (b - a));
type Pt = readonly [number, number];
/** Straight-line interpolation through points. */
export function lerp(pts: readonly Pt[], x: number) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + ((d - b) * (x - a)) / (c - a); }
  return pts[pts.length - 1][1];
}

/* ───────── blood ───────── */
export const bloodVolume = (kg: number, ageMonths: number) => Math.round(kg * (ageMonths < 3 ? 85 : 70));
export interface Txa { load: number; perHour: number; ok: boolean }
/** Adult 1 g then 1 g over 8 h; child 15 mg/kg (max 1 g) then 2 mg/kg/h (max 125 mg/h, the adult rate). Only within 180 min. */
export function txa(kg: number, child: boolean, minutes: number): Txa {
  return child ? { load: Math.min(1000, Math.round(15 * kg)), perHour: Math.min(125, round(2 * kg, 0)), ok: minutes <= 180 } : { load: 1000, perHour: 125, ok: minutes <= 180 };
}
export const abcScore = (a: { penetrating: boolean; sbp: number; hr: number; fast: boolean }) => Number(a.penetrating) + Number(a.sbp <= 90) + Number(a.hr >= 120) + Number(a.fast);
export const shockIndex = (hr: number, sbp: number) => (sbp > 0 ? hr / sbp : 0);
export const sipaCut = (age: number) => (age < 4 ? null : age <= 6 ? 1.22 : age <= 12 ? 1.0 : 0.9);
/** 4-factor concentrate for warfarin by INR and weight (label). */
export function pccWarfarin(inr: number, kg: number) {
  if (inr < 2) return { perKg: 0, units: 0, max: 0 };
  const [perKg, max] = inr < 4 ? [25, 2500] : inr <= 6 ? [35, 3500] : [50, 5000];
  return { perKg, units: Math.min(max, Math.round(perKg * Math.min(100, kg))), max };
}
export const protamineHeparin = (units: number) => Math.min(50, round(units / 100, 1));

export type Host = 'adult' | 'child' | 'pregnant' | 'beta';
export const HOSTS: Record<Host, { name: string; kg: number; vol: number }> = {
  adult: { name: 'Adult, 70 kg', kg: 70, vol: 4900 }, child: { name: 'Child, 6 years, 20 kg', kg: 20, vol: 1400 },
  pregnant: { name: '32 weeks pregnant, 78 kg', kg: 78, vol: 7000 }, beta: { name: '74 years, beta blocker, 70 kg', kg: 70, vol: 4900 },
};
const HR: Record<Host, Pt[]> = {
  adult: [[0, 78], [15, 98], [30, 120], [40, 140], [50, 146], [60, 58]], child: [[0, 95], [15, 125], [30, 150], [40, 168], [50, 178], [60, 62]],
  pregnant: [[0, 88], [15, 98], [30, 118], [40, 140], [50, 146], [60, 58]], beta: [[0, 62], [15, 66], [30, 74], [40, 82], [50, 78], [60, 42]],
};
const SBP: Record<Host, Pt[]> = {
  adult: [[0, 124], [15, 122], [30, 112], [35, 92], [40, 80], [50, 58], [60, 34]], child: [[0, 102], [15, 102], [30, 99], [38, 90], [45, 68], [52, 48], [60, 28]],
  pregnant: [[0, 114], [20, 114], [34, 106], [40, 88], [50, 62], [60, 32]], beta: [[0, 134], [15, 124], [25, 106], [30, 92], [40, 70], [50, 50], [60, 28]],
};
const PP: Record<Host, Pt[]> = {
  adult: [[0, 48], [15, 42], [30, 28], [40, 24], [60, 12]], child: [[0, 40], [15, 34], [30, 22], [45, 18], [60, 10]],
  pregnant: [[0, 46], [20, 38], [34, 26], [60, 12]], beta: [[0, 60], [15, 48], [30, 32], [60, 12]],
};
const LOW: Record<Host, number> = { adult: 90, child: 82, pregnant: 90, beta: 110 };
export interface BleedState { hr: number; sbp: number; dbp: number; rr: number; refill: number; urine: number; cls: 1 | 2 | 3 | 4; mind: string; skin: string; low: boolean; limit: number }
/** Teaching model: signs by share of blood volume lost. */
export function bleedVitals(h: Host, pct: number): BleedState {
  const p = clamp(pct, 0, 60); const sbp = Math.round(lerp(SBP[h], p)); const cls = p <= 15 ? 1 : p <= 30 ? 2 : p <= 40 ? 3 : 4;
  return {
    hr: Math.round(lerp(HR[h], p)), sbp, dbp: Math.max(8, Math.round(sbp - lerp(PP[h], p))), rr: Math.round(lerp([[0, 15], [15, 20], [30, 28], [40, 36], [54, 38], [60, 8]], p) + (h === 'child' ? 6 : 0)),
    refill: round(lerp([[0, 1.5], [15, 2.2], [30, 3.6], [40, 5], [60, 7]], p), 1), urine: round(lerp([[0, 1], [15, 0.8], [30, 0.4], [40, 0.1], [50, 0]], p), 1), cls: cls as 1 | 2 | 3 | 4,
    mind: ['calm', 'anxious', 'confused', 'drowsy, then unresponsive'][cls - 1], skin: ['warm, normal color', 'cool hands, slightly pale', 'cold, pale, sweating', 'cold, gray or ashen, mottled'][cls - 1], low: sbp < LOW[h], limit: LOW[h],
  };
}
/** First percent lost at which the systolic pressure is under the limit for this host. */
export function lossAtLowPressure(h: Host) { for (let p = 0; p <= 60; p++) if (bleedVitals(h, p).low) return p; return 60; }

/* ───────── massive transfusion bench (teaching model, 70 kg adult) ───────── */
export type Product = 'rbc' | 'plasma' | 'platelets' | 'cryo' | 'whole' | 'saline' | 'calcium' | 'txa';
/** vol mL, Hb g, platelets in 10^9, fibrinogen g, citrate mmol (Transfusion 2024), minutes to give */
export const PRODUCTS: Record<Product, { name: string; vol: number; hb: number; plt: number; fib: number; cit: number; min: number; cold: number }> = {
  rbc: { name: 'Red cells', vol: 320, hb: 55, plt: 0, fib: 0, cit: 1.32, min: 4, cold: 1 }, plasma: { name: 'Plasma', vol: 260, hb: 0, plt: 0, fib: 0.65, cit: 5.15, min: 4, cold: 1 },
  platelets: { name: 'Platelets (apheresis)', vol: 260, hb: 0, plt: 300, fib: 0.65, cit: 4.14, min: 4, cold: 0 }, cryo: { name: 'Cryoprecipitate, 2 pools', vol: 300, hb: 0, plt: 0, fib: 4, cit: 2, min: 5, cold: 0 },
  whole: { name: 'Whole blood', vol: 520, hb: 62, plt: 60, fib: 1.1, cit: 7.35, min: 5, cold: 1 }, saline: { name: 'Saline 1 L', vol: 1000, hb: 0, plt: 0, fib: 0, cit: 0, min: 6, cold: 0.6 },
  calcium: { name: 'Calcium chloride 1 g', vol: 10, hb: 0, plt: 0, fib: 0, cit: 0, min: 2, cold: 0 }, txa: { name: 'Tranexamic acid 1 g', vol: 100, hb: 0, plt: 0, fib: 0, cit: 0, min: 2, cold: 0 },
};
export interface Bench { min: number; vol: number; hb: number; plt: number; fib: number; ca: number; temp: number; counts: Record<Product, number>; txaAt: number | null; controlled: boolean }
export const benchStart = (min = 35): Bench => ({ min, vol: 3200, hb: 11.6, plt: 210, fib: 1.7, ca: 1.12, temp: 35.8, counts: { rbc: 0, plasma: 0, platelets: 0, cryo: 0, whole: 0, saline: 0, calcium: 0, txa: 0 }, txaAt: null, controlled: false });
/** Give one product: time passes, blood is still lost, the product mixes in. hb g/dL, plt 10^9/L, fib g/L, ca mmol/L. */
export function give(b: Bench, p: Product, warmer: boolean): Bench {
  const u = PRODUCTS[p]; const active = b.txaAt !== null && b.txaAt <= 180;
  const clot = (b.fib < 1.5 ? 1.35 : 1) * (b.temp < 35 ? 1.2 : 1) * (b.ca < 1 ? 1.2 : 1) * (active ? 0.85 : 1);
  const lost = b.controlled ? 0 : Math.min(b.vol * 0.2, 40 * u.min * clot); // about 40 mL per minute
  const v0 = b.vol - lost; const vRaw = v0 + u.vol; // whole-body mixing, spare volume leaks out above 5,000 mL
  const L = v0 / 1000; const L2 = vRaw / 1000;
  const hb = (b.hb * 10 * L + u.hb) / L2 / 10; const plt = (b.plt * L + u.plt) / L2; const fib = (b.fib * L + u.fib) / L2;
  const ca = clamp(b.ca + (1.16 - b.ca) * 0.1 - u.cit * 0.017 + (p === 'calcium' ? 0.2 : 0) - (p === 'saline' ? 0.05 : 0), 0.5, 1.6);
  const temp = clamp(b.temp - (warmer ? 0 : 0.28 * u.cold) + (warmer ? 0.12 : -0.03), 31, 37);
  return { min: b.min + u.min, vol: clamp(vRaw, 1200, 5000), hb: clamp(hb, 2, 16), plt: clamp(plt, 5, 400), fib: clamp(fib, 0.2, 6), ca, temp, counts: { ...b.counts, [p]: b.counts[p] + 1 }, txaAt: p === 'txa' && b.txaAt === null ? b.min : b.txaAt, controlled: b.controlled };
}

/* ───────── field triage 2021 ───────── */
export interface Triage { age: number; sbp: number; hr: number; rr: number; spo2: number; follows: boolean; injury: string | null; mech: string | null; extra: string | null }
export const RED_INJURY: { id: string; label: string; region: string }[] = [
  { id: 'pen', label: 'Stab or gunshot wound of the trunk', region: 'chest' }, { id: 'skull', label: 'Skull deformity', region: 'scalp' }, { id: 'spine', label: 'New leg weakness after a blow to the back', region: 'lowerBack' },
  { id: 'flail', label: 'Unstable chest wall', region: 'chest' }, { id: 'pelvis', label: 'Suspected pelvic fracture', region: 'groin' }, { id: 'bones', label: 'Both thigh bones broken', region: 'thighF' },
  { id: 'crush', label: 'Crushed foreleg without a pulse', region: 'shin' }, { id: 'amp', label: 'Amputation through the forearm', region: 'forearmF' }, { id: 'bleed', label: 'Groin wound that needs packing', region: 'groin' },
];
export const YELLOW_MECH = ['Partial ejection from a car', 'A passenger in the same compartment died', 'Roof pushed in 14 inches at the seat', 'Thrown from a horse with a hard landing', 'Fall from 12 feet', 'Pedestrian thrown by a car'];
export const YELLOW_EXTRA = ['takes an anticoagulant', 'is 24 weeks pregnant', 'has a burn as well', 'has an injury pattern that raises concern for abuse'];
export const sbpLimit = (age: number) => (age < 10 ? 70 + 2 * age : age < 65 ? 90 : 110);
export function triage(p: Triage): { level: 'red' | 'yellow' | 'none'; red: string[]; yellow: string[] } {
  const red: string[] = [], yellow: string[] = [];
  if (!p.follows) red.push('Cannot follow commands (motor GCS under 6)');
  if (p.rr < 10 || p.rr > 29) red.push(`Breathing ${p.rr} a minute (limits 10 and 29)`);
  if (p.spo2 < 90) red.push(`SpO2 ${p.spo2}% on room air (limit 90%)`);
  if (p.sbp < sbpLimit(p.age)) red.push(`Systolic ${p.sbp}, under ${sbpLimit(p.age)} for age ${p.age}`);
  if (p.age >= 10 && p.hr > p.sbp) red.push(`Heart rate ${p.hr} higher than systolic ${p.sbp}`);
  const inj = RED_INJURY.find((x) => x.id === p.injury); if (inj) red.push(inj.label);
  if (p.mech) yellow.push(p.mech); if (p.extra) yellow.push(`The patient ${p.extra}`);
  return { level: red.length ? 'red' : yellow.length ? 'yellow' : 'none', red, yellow };
}
export function makeTriage(seed: number): Triage {
  const r = stream(seed); const age = pickFrom(r, [2, 4, 6, 8, 9, 14, 23, 35, 48, 61, 67, 74, 82]); const want = pickFrom(r, ['red-v', 'red-i', 'yellow', 'yellow', 'none', 'none'] as const);
  const base = age < 10 ? { sbp: 92 + 2 * age, hr: 128 - 4 * age, rr: 24 - Math.floor(age / 2) } : { sbp: age >= 65 ? 138 : 122, hr: age >= 65 ? 78 : 88, rr: 17 };
  const p: Triage = { age, sbp: base.sbp + between(r, -4, 10), hr: base.hr + between(r, -8, 10), rr: base.rr + between(r, -2, 3), spo2: between(r, 95, 99), follows: true, injury: null, mech: null, extra: null };
  if (want === 'red-v') { const k = between(r, 0, 3); if (k === 0) p.sbp = sbpLimit(age) - between(r, 3, 14); else if (k === 1) p.rr = between(r, 31, 38); else if (k === 2) p.follows = false; else p.spo2 = between(r, 83, 88); if (p.hr >= p.sbp && age >= 10) p.hr = p.sbp - 6; }
  if (want === 'red-i') p.injury = pickFrom(r, RED_INJURY).id;
  if (want === 'yellow' || (want !== 'none' && r() < 0.4)) { p.mech = pickFrom(r, YELLOW_MECH); if (p.mech.startsWith('Fall') && age < 3) p.mech = YELLOW_MECH[5]; }
  if (want === 'yellow' && r() < 0.4) { p.extra = age >= 18 && age < 45 ? YELLOW_EXTRA[0] : age >= 65 ? YELLOW_EXTRA[0] : YELLOW_EXTRA[2]; }
  return p;
}

/* ───────── primary survey simulator ───────── */
export type Injury = 'limb' | 'airway' | 'tension' | 'hemothorax' | 'tamponade' | 'pelvis' | 'spleen' | 'epidural';
export type Act = 'look' | 'tourniquet' | 'talk' | 'airway' | 'chest' | 'finger' | 'tube' | 'skin' | 'efast' | 'binder' | 'blood' | 'surgeon' | 'txa' | 'pupils' | 'osmotic' | 'expose' | 'tilt';
export const INJ: Record<Injury, { name: string; letter: string; find: Act[]; fix: Act; why: string }> = {
  limb: { name: 'Arterial bleeding from the thigh', letter: 'x', find: ['look'], fix: 'tourniquet', why: 'A thigh artery empties the circulation in minutes. It comes before the airway.' },
  airway: { name: 'Airway blocked by blood and tongue', letter: 'A', find: ['talk'], fix: 'airway', why: 'Jaw thrust, suction and oxygen open it. If they fail, see Intubation.' },
  tension: { name: 'Tension pneumothorax, right', letter: 'B', find: ['chest'], fix: 'finger', why: 'Silent, drum-like side plus shock. Treated on the exam, not on a film.' },
  hemothorax: { name: 'Hemothorax, left', letter: 'B', find: ['chest', 'efast'], fix: 'tube', why: 'Silent and dull side. A tube drains it; over 1,500 mL at once means the operating room.' },
  tamponade: { name: 'Cardiac tamponade', letter: 'C', find: ['efast'], fix: 'surgeon', why: 'Only the probe shows it early. The surgeon opens the pericardium.' },
  pelvis: { name: 'Open-book pelvic fracture', letter: 'C', find: ['skin'], fix: 'binder', why: 'A binder over the trochanters closes the ring so that clots can hold.' },
  spleen: { name: 'Ruptured spleen', letter: 'C', find: ['efast'], fix: 'surgeon', why: 'Free fluid and shock: blood and the operating room.' },
  epidural: { name: 'Epidural hematoma, left', letter: 'D', find: ['pupils'], fix: 'osmotic', why: 'A wide left pupil and falling GCS. The osmotic drug buys time for surgery.' },
};
export const ACTS: Record<Act, { label: string; letter: string; sec: number }> = {
  look: { label: 'Look for blood: floor, clothes, limbs', letter: 'x', sec: 8 }, tourniquet: { label: 'Tourniquet, high and tight', letter: 'x', sec: 20 },
  talk: { label: 'Ask the name, look in the mouth', letter: 'A', sec: 6 }, airway: { label: 'Suction, jaw thrust, oxygen', letter: 'A', sec: 20 },
  chest: { label: 'Look, listen, tap the chest', letter: 'B', sec: 12 }, finger: { label: 'Finger thoracostomy, right', letter: 'B', sec: 40 }, tube: { label: 'Chest tube, left', letter: 'B', sec: 60 },
  skin: { label: 'Pulse, skin, belly, gentle pelvis', letter: 'C', sec: 12 }, efast: { label: 'eFAST', letter: 'C', sec: 45 }, binder: { label: 'Pelvic binder', letter: 'C', sec: 30 }, blood: { label: 'Start blood, 1:1:1, with calcium', letter: 'C', sec: 30 }, txa: { label: 'Tranexamic acid', letter: 'C', sec: 15 }, surgeon: { label: 'Surgeon: to the operating room', letter: 'C', sec: 30 },
  pupils: { label: 'GCS and pupils', letter: 'D', sec: 10 }, osmotic: { label: 'Head up, osmotic drug', letter: 'D', sec: 30 },
  expose: { label: 'Undress, roll, warm', letter: 'E', sec: 30 }, tilt: { label: 'Push the uterus left', letter: 'C', sec: 5 },
};
export interface TraumaCase { host: Host; injuries: Injury[]; story: string }
export function makeTrauma(seed: number, host?: Host): TraumaCase {
  const r = stream(seed * 3 + 11); const h = host ?? pickFrom(r, ['adult', 'child', 'pregnant', 'adult'] as const);
  const all: Injury[] = ['limb', 'airway', 'tension', 'hemothorax', 'tamponade', 'pelvis', 'spleen', 'epidural'];
  const a = pickFrom(r, all); let b = pickFrom(r, all); let guard = 0;
  const clash = (x: Injury, y: Injury) => x === y || (['tamponade', 'spleen'].includes(x) && ['tamponade', 'spleen'].includes(y)) || (['tension', 'hemothorax'].includes(x) && ['tension', 'hemothorax'].includes(y)) || (x === 'tamponade' && ['pelvis', 'epidural', 'airway'].includes(y)) || (y === 'tamponade' && ['pelvis', 'epidural', 'airway'].includes(x));
  while (clash(a, b) && guard++ < 20) b = pickFrom(r, all);
  if (clash(a, b)) b = a === 'limb' ? 'airway' : 'limb';
  const two = r() < 0.7; const inj = (two ? [a, b] : [a]).sort((x, y) => all.indexOf(x) - all.indexOf(y));
  const how = inj.includes('tamponade') ? 'was stabbed beside the sternum' : inj.includes('pelvis') ? 'was crushed between a car and a wall' : inj.includes('epidural') ? 'was hit on the temple and thrown down' : h === 'child' ? 'was hit by a car' : 'was in a rollover crash';
  const who = h === 'child' ? 'A 6-year-old' : h === 'pregnant' ? 'A 29-year-old, 32 weeks pregnant,' : h === 'beta' ? 'A 74-year-old on metoprolol' : 'A 36-year-old';
  return { host: h, injuries: inj, story: `${who} ${how} 20 minutes ago.` };
}
export interface TraumaNow { t: number; loss: number; air: number; block: number; tamp: number; icp: number; temp: number; dead: boolean; hr: number; sbp: number; dbp: number; spo2: number; rr: number; gcs: number; fixedAt: Partial<Record<Injury, number>>; foundAt: Partial<Record<Injury, number>> }
/** Replays the whole run from the list of orders. Teaching model, 5-second steps. Blood is lost as percent of volume. */
export function runTrauma(c: TraumaCase, events: { at: number; act: Act }[], t: number): TraumaNow {
  const has = (i: Injury) => c.injuries.includes(i);
  const s = { loss: Math.max(3, ...c.injuries.map((i) => (i === 'limb' ? 27 : i === 'pelvis' ? 25 : i === 'spleen' ? 23 : i === 'hemothorax' ? 21 : 3))), air: has('tension') ? 0.35 : 0, block: has('airway') ? 0.35 : 0, tamp: has('tamponade') ? 0.3 : 0, icp: has('epidural') ? 0.25 : 0, temp: 35.9 };
  const fixedAt: TraumaNow['fixedAt'] = {}, foundAt: TraumaNow['foundAt'] = {}; const at = (a: Act) => events.find((e) => e.act === a)?.at ?? 1e9;
  c.injuries.forEach((i) => { const f = Math.min(...INJ[i].find.map(at)); if (f < 1e9) foundAt[i] = f; const x = at(INJ[i].fix); if (x < 1e9) fixedAt[i] = x; });
  const open = (i: Injury, k: number) => has(i) && k < (fixedAt[i] ?? 1e9); const kid = c.host === 'child' ? 1.15 : 1; let deadAt = -1;
  const end = Math.max(0, Math.min(t, 900));
  for (let k = 0; k < end; k += 5) {
    const txaOn = k >= at('txa') ? 0.85 : 1;
    s.loss += ((open('limb', k) ? 0.62 : 0) + (open('pelvis', k) ? 0.3 : has('pelvis') ? 0.06 : 0) + (open('spleen', k) ? 0.26 : 0) + (open('hemothorax', k) ? 0.2 : has('hemothorax') ? 0.05 : 0)) * 0.5 * kid * txaOn;
    if (k >= at('blood') && s.loss > 6) s.loss -= 0.28;
    s.air = clamp(s.air + (open('tension', k) ? 0.009 : has('tension') ? -0.2 : 0), 0, 1); s.block = clamp(s.block + (open('airway', k) ? 0.012 : has('airway') ? -0.2 : 0), 0, 1);
    s.tamp = clamp(s.tamp + (open('tamponade', k) ? 0.0085 : has('tamponade') ? -0.12 : 0), 0, 1); s.icp = clamp(s.icp + (open('epidural', k) ? 0.009 : has('epidural') ? -0.02 : 0), 0, 1);
    s.temp = clamp(s.temp + (k >= at('expose') ? 0.004 : -0.006 * kid), 33, 37);
    if (deadAt < 0 && (s.loss >= 57 || s.air >= 1 || s.block >= 1 || s.tamp >= 1 || s.icp >= 1)) deadAt = k + 5;
  }
  const v = bleedVitals(c.host, s.loss); const dead = deadAt >= 0; const cava = c.host === 'pregnant' && t < at('tilt') ? 14 : 0;
  const cush = s.icp > 0.6 ? (s.icp - 0.6) * 2.5 : 0; const oxy = s.block * 26 + s.air * 20 + (has('hemothorax') && open('hemothorax', t) ? 6 : 0);
  return {
    t: end, ...s, dead, fixedAt, foundAt,
    hr: dead ? 0 : Math.round(clamp(v.hr + s.air * 45 + s.tamp * 45 + s.block * 25 + cava * 0.8 - cush * 60, 30, 190)), sbp: dead ? 0 : Math.round(clamp(v.sbp - s.air ** 2 * 60 - s.tamp ** 1.5 * 62 - cava + cush * 60, 30, 220)),
    dbp: dead ? 0 : Math.round(clamp(v.dbp - s.air ** 2 * 34 - s.tamp * 14 - cava * 0.6 + cush * 25, 14, 130)), spo2: dead ? 60 : Math.round(clamp(98 - oxy, 62, 99)), rr: dead ? 0 : Math.round(clamp(v.rr + s.air * 18 + s.block * 14 - cush * 16, 5, 50)),
    gcs: dead ? 3 : Math.round(clamp(15 - s.icp * 11 - (s.loss > 32 ? (s.loss - 32) * 0.35 : 0) - s.block * 5, 3, 15)),
  };
}
/** What an examination shows at this moment. */
export function examTrauma(c: TraumaCase, now: TraumaNow, act: Act): string {
  const open = (i: Injury) => c.injuries.includes(i) && now.fixedAt[i] === undefined;
  if (now.dead) return 'No pulse.';
  switch (act) {
    case 'look': return open('limb') ? 'Bright blood pumps from the left thigh and pools under the stretcher.' : c.injuries.includes('limb') ? 'The thigh wound is dry below the tourniquet.' : 'No bleeding that you can see on limbs, clothes or floor.';
    case 'talk': return open('airway') ? 'Gurgling. Blood and broken teeth in the mouth, no words.' : now.gcs < 9 ? 'Air moves freely, but there is no answer, only groans.' : 'Clear voice: name and “my side hurts”.';
    case 'chest': return open('tension') ? 'Right side silent, high and drum-like. Neck veins full or flat, depending on the blood left.' : open('hemothorax') ? 'Left side silent and dull when tapped.' : 'Air enters both sides equally. No crepitus.';
    case 'skin': { const v = bleedVitals(c.host, now.loss); return `Skin ${v.skin}, refill ${v.refill} s.${open('pelvis') ? ' The symphysis gives way under one gentle squeeze.' : c.injuries.includes('pelvis') ? ' The binder is on.' : ' Pelvis steady.'}${open('spleen') ? ' Belly tense on the left.' : ''}`; }
    case 'efast': return open('tamponade') ? 'Dark rim around the heart; the right ventricle folds in.' : open('spleen') ? 'Dark stripe between spleen and diaphragm: free fluid.' : open('hemothorax') ? 'Belly and heart clear. Dark fluid above the left diaphragm.' : open('tension') ? 'Belly and heart clear. No lung sliding on the right.' : 'No free fluid, heart free, lungs slide on both sides.';
    case 'pupils': return open('epidural') ? `GCS ${now.gcs}. Left pupil ${now.icp > 0.45 ? 'wide and fixed' : 'larger and slow'}.` : `GCS ${now.gcs}. Pupils equal, both react.`;
    case 'expose': return `Back, armpits and perineum seen: no further wound. Temperature ${now.temp.toFixed(1)} °C. Warm blankets on.`;
    default: return '';
  }
}

/* ───────── torso ───────── */
/** PECARN belly rule: risk of an injury that needs acute treatment. 6 of 5,034 with no item; 197 of 7,010 with one or more. */
export const bellyRisk = (positive: boolean) => (positive ? 197 / 7010 : 6 / 5034);
/** Extra room in a pelvis opened by `gap` cm at the front, as a percent of normal. Simple cylinder with a 13 cm width (teaching model). */
export const pelvicRoom = (gapCm: number) => ((1 + clamp(gapCm, 0, 12) / (2 * 13)) ** 2 - 1) * 100;

/* ───────── head ───────── */
export type HeadAge = 'under2' | 'over2';
export function pecarnHead(age: HeadAge, high: number, mid: number) {
  if (high > 0) return { tier: 'high' as const, risk: age === 'under2' ? 4.4 : 4.3 };
  if (mid > 0) return { tier: 'mid' as const, risk: 0.9 };
  return { tier: 'low' as const, risk: age === 'under2' ? 0 : 0.05 };
}
export const EXTRA_TUMOR_PER = 1266;
export const map = (sbp: number, dbp: number) => (sbp + 2 * dbp) / 3;
export const cpp = (mapV: number, icp: number) => mapV - icp;
/** 3% saline 2 to 5 mL/kg; mannitol 0.25 to 1 g/kg, as 20% solution (0.2 g/mL). */
export const osmotic = (kg: number) => ({ hts: [Math.round(2 * kg), Math.round(5 * kg)] as const, man: [round(0.25 * kg, 1), round(kg, 1)] as const, manMl: [Math.round((0.25 * kg) / 0.2), Math.round(kg / 0.2)] as const });
/** ICP from an extra volume inside the skull (teaching model): flat while fluid can leave, then exponential. */
export function icpAt(extraMl: number, spare: number) { const x = Math.max(0, extraMl); return clamp(10 + 2 * (x / Math.max(1, spare)) + (x > spare ? 9 * (Math.exp((x - spare) / 24) - 1) : 0), 3, 100); }

/* ───────── neck ───────── */
export interface Neck { age: number; gcs: number; tender: boolean; deficit: boolean; tingling: boolean; drunk: boolean; distracting: boolean; pain: boolean; abc: boolean; headOrTorso: boolean; mechanism: 'low' | 'danger'; lowRisk: string | null; rotates: boolean }
export const nexusFails = (p: Neck) => [p.tender && 'midline tenderness', (p.deficit || p.tingling) && 'neurologic deficit', p.gcs < 15 && 'altered alertness', p.drunk && 'intoxication', p.distracting && 'painful distracting injury'].filter((x): x is string => !!x);
export function canadian(p: Neck): { image: boolean; steps: string[]; applies: boolean } {
  if (p.age < 16 || p.gcs < 15 || p.abc) return { image: true, steps: ['The rule does not apply: it is for alert (GCS 15), stable adults.'], applies: false };
  const hi = [p.age >= 65 && 'age 65 or over', p.mechanism === 'danger' && 'dangerous mechanism', (p.tingling || p.deficit) && 'tingling or deficit in the limbs'].filter((x): x is string => !!x);
  if (hi.length) return { image: true, steps: [`High-risk item: ${hi.join(', ')}. Image.`], applies: true };
  if (!p.lowRisk && p.tender) return { image: true, steps: ['No high-risk item.', 'No low-risk sign, so rotation is not tested. Image.'], applies: true };
  const low = p.lowRisk ?? 'no midline tenderness';
  return p.rotates ? { image: false, steps: ['No high-risk item.', `Low-risk sign: ${low}.`, 'Turns 45 degrees both ways: cleared.'], applies: true } : { image: true, steps: ['No high-risk item.', `Low-risk sign: ${low}.`, 'Cannot turn 45 degrees: image.'], applies: true };
}
export function pecarnNeck(p: Neck): { plan: 'ct' | 'film' | 'none'; items: string[] } {
  const hi = [p.gcs <= 8 && 'GCS 3 to 8', p.abc && 'abnormal airway, breathing or circulation', (p.deficit || p.tingling) && 'focal deficit, tingling included'].filter((x): x is string => !!x);
  if (hi.length) return { plan: 'ct', items: hi };
  const mid = [p.gcs < 15 && 'GCS 9 to 14', p.pain && 'neck pain', p.tender && 'midline tenderness', p.headOrTorso && 'substantial head or torso injury'].filter((x): x is string => !!x);
  return mid.length ? { plan: 'film', items: mid } : { plan: 'none', items: [] };
}
export function makeNeck(seed: number): Neck {
  const r = stream(seed * 5 + 3); const child = r() < 0.5; const age = child ? pickFrom(r, [2, 4, 6, 9, 12, 14]) : pickFrom(r, [19, 26, 34, 41, 47, 52, 58, 71]); const yes = (q: number) => r() < q;
  const tender = yes(0.3); const tingling = yes(0.14);
  return { age, gcs: yes(0.8) ? 15 : yes(0.6) ? 14 : child ? 7 : 13, tender, deficit: false, tingling, drunk: !child && yes(0.15), distracting: yes(0.12), pain: tender || yes(0.25), abc: child && yes(0.1), headOrTorso: yes(0.12), mechanism: yes(0.25) ? 'danger' : 'low', lowRisk: child ? null : pickFrom(r, ['walked at the scene', 'simple rear-end crash', 'sitting in the ED', null] as const), rotates: yes(0.75) };
}
/** Spinal segments in order, for "at or below the level" questions. */
export const SEG = [...Array.from({ length: 8 }, (_, i) => `C${i + 1}`), ...Array.from({ length: 12 }, (_, i) => `T${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `L${i + 1}`), ...Array.from({ length: 5 }, (_, i) => `S${i + 1}`)];
export const segIndex = (s: string) => SEG.indexOf(s);
/** Signed distance (mm) of the C2 arch behind the C1 to C3 line. */
export const archGap = (a: Pt, b: Pt, c: Pt, pxPerMm: number) => { const dy = b[1] - a[1]; const x = Math.abs(dy) < 1e-6 ? a[0] : a[0] + ((b[0] - a[0]) * (c[1] - a[1])) / dy; return (c[0] - x) / pxPerMm; };

export const TESTS: SelfTest[] = [
  ['tm TXA load, 20 kg child: 15 x 20 = 300 mg', txa(20, true, 60).load, 300, 0],
  ['tm TXA load capped at 1 g, 80 kg teen', txa(80, true, 60).load, 1000, 0],
  ['tm ABC score 4 of 4', abcScore({ penetrating: true, sbp: 84, hr: 128, fast: true }), 4, 0],
  ['tm ABC score at the edges 90 and 120 = 2', abcScore({ penetrating: false, sbp: 90, hr: 120, fast: false }), 2, 0],
  ['tm CPP 78 - 28', cpp(78, 28), 50, 0],
  ['tm MAP 120/60 = 80', map(120, 60), 80, 1e-9],
  ['tm mannitol 1 g/kg, 80 kg, 20% = 400 mL', osmotic(80).manMl[1], 400, 0],
  ['tm 3% saline 5 mL/kg, 20 kg = 100 mL', osmotic(20).hts[1], 100, 0],
  ['tm blood volume 25 kg child = 1,750 mL', bloodVolume(25, 96), 1750, 0],
  ['tm PCC INR 4.8, 80 kg = 2,800 units', pccWarfarin(4.8, 80).units, 2800, 0],
  ['tm PCC INR 7, 130 kg capped = 5,000 units', pccWarfarin(7, 130).units, 5000, 0],
  ['tm systolic limit at 6 years = 82', sbpLimit(6), 82, 0],
  ['tm shock index 150/104', shockIndex(150, 104), 1.4423, 0.001],
  ['tm PECARN belly risk with an item, percent', bellyRisk(true) * 100, 2.81, 0.01],
  ['tm adult pressure falls after 30% loss', lossAtLowPressure('adult'), 36, 1],
];

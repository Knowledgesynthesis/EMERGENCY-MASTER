// Wounds, numbing, bites and pain: pure functions, no React.
import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a);
export const round = (v: number, d = 0) => { const k = 10 ** d; return Number.isFinite(v) ? Math.round(v * k) / k : 0; };
/** Round down, so that a maximum is never passed by rounding. */
export const floorTo = (v: number, d = 1) => { const k = 10 ** d; return Number.isFinite(v) ? Math.floor(v * k + 1e-9) / k : 0; };
export const pickFrom = <T,>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.max(0, Math.floor(r * list.length)))];

/* ───────── stitches: a teaching model of the skin edge */
export type StitchKind = 'simple' | 'mattress' | 'deep';
export interface StitchIn { kind: StitchKind; bite: number; depth: number; flare: number; pull: number; width: number }
export interface StitchOut { evert: number; gap: number; pale: boolean; edge: 'raised' | 'flat' | 'rolled in' | 'open'; good: boolean; why: string[] }
/** bite: entry to edge, mm. depth: mm below the surface. flare: loop wider (+) or narrower (-) at depth, -1..1. pull: 0..100. width: resting gap, mm. */
export function stitch(i: StitchIn): StitchOut {
  const why: string[] = [];
  const need = i.width * 7 * (i.kind === 'deep' ? 0.45 : i.kind === 'mattress' ? 0.75 : 1);
  const gap = Math.max(0, round((need - i.pull) / 14, 1));
  const strangle = i.kind === 'deep' ? 92 : i.kind === 'mattress' ? 74 : 80;
  const pale = i.pull >= strangle;
  const shallow = i.depth < i.bite * 0.8;
  let evert = i.flare * 0.9 + (i.depth - i.bite) * 0.1;
  if (i.kind === 'mattress') evert += 0.55;
  if (i.kind === 'deep') evert += 0.35;
  if (shallow) evert -= 0.35;
  evert = clamp(round(evert, 2), -1, 1);
  if (gap > 0) why.push('The pull does not beat the tension of the wound, so the edges do not meet. Take the load off with a buried stitch, or use a mattress stitch. Do not just pull harder.');
  if (shallow) why.push('The loop is shallower than the bite is wide. It gathers the surface only and leaves a dead space below.');
  if (evert < -0.12) why.push('The loop is narrower at the bottom than at the top, so it drags the surface down. Outer skin meets outer skin and will not join.');
  else if (evert > 0.12) why.push('The loop is wider at depth than at the surface, so the edges lift and dermis meets dermis. The ridge flattens as the scar matures.');
  else why.push('Edges are level. They tend to sink a little as the scar matures, so aim for a slight ridge.');
  if (pale) why.push('Too tight. Swelling over the next day tightens it more: the skin under the thread turns pale, dies and leaves track marks. On dark skin look for a gray, dull band and slow refill.');
  const edge = gap > 0 ? 'open' : evert < -0.12 ? 'rolled in' : evert > 0.12 ? 'raised' : 'flat';
  return { evert, gap, pale, edge, good: edge === 'raised' && !pale && !shallow, why };
}
/** Stitches for a cut, first one in the middle; spacing should be about the entry-to-edge distance. */
export const stitchCount = (lengthMm: number, spacing: number) => { const s = clamp(spacing, 1, 40); const half = Math.max(0, Math.ceil(lengthMm / 2 / s) - 1); return 2 * half + 1; };
export const irrigation = (cm: number): [number, number] => [round(cm * 50), round(cm * 100)];

/* ───────── closure plan */
export type Site = 'face' | 'lip' | 'eyelid' | 'ear' | 'scalp' | 'trunk' | 'arm' | 'hand' | 'joint' | 'leg' | 'sole';
export type Bite = 'none' | 'dog' | 'cat' | 'human';
export interface WoundIn { site: Site; age: number; hours: number; len: number; dirty: boolean; bite: Bite; diabetes: boolean; gaping: boolean }
interface SiteInfo { name: string; thread: string; out: string; days: [number, number]; note: string; head: boolean }
export const SITES: Record<Site, SiteInfo> = {
  face: { name: 'Face', thread: '5-0 or 6-0', out: '3 to 5 days', days: [3, 5], note: 'Eyebrow: never shave it. Line up the hair edge first.', head: true },
  lip: { name: 'Lip border', thread: '6-0 or 7-0 for skin; 3-0 or 4-0 absorbable for muscle and mucosa', out: '3 to 5 days', days: [3, 5], note: 'Mark the red border with ink before the needle swells it, and put the first skin stitch there.', head: true },
  eyelid: { name: 'Eyelid', thread: '6-0', out: '3 to 5 days', days: [3, 5], note: 'Eye surgeon if it crosses the lid edge, lies near the inner corner, or goes below the subcutaneous layer.', head: true },
  ear: { name: 'Ear', thread: '6-0', out: '3 to 5 days', days: [3, 5], note: 'Cover all cartilage with skin. Pressure dressing against a blood collection, checked the next day.', head: true },
  scalp: { name: 'Scalp', thread: '3-0 or 4-0, or staples; galea 2-0 or 3-0 absorbable if open more than 0.5 cm', out: '7 to 10 days', days: [7, 10], note: 'Twisting hair across the cut with a drop of glue works where hair is long enough.', head: true },
  trunk: { name: 'Trunk', thread: '4-0 (back 3-0)', out: '10 to 14 days', days: [10, 14], note: 'Chest or belly: first ask how deep it goes.', head: false },
  arm: { name: 'Arm', thread: '4-0 or 5-0', out: '7 to 10 days', days: [7, 10], note: 'Test nerve and tendon below the cut before numbing.', head: false },
  hand: { name: 'Hand or finger', thread: '4-0 or 5-0', out: '10 to 14 days', days: [10, 14], note: 'Move every finger against resistance and look at the tendon through its whole travel.', head: false },
  joint: { name: 'Over a joint', thread: '4-0', out: '14 days', days: [14, 14], note: 'Did it enter the joint? Splint the joint until the stitches are out.', head: false },
  leg: { name: 'Leg', thread: '4-0', out: '10 to 14 days', days: [10, 14], note: 'Highest infection rate: 7.6% in the largest ED cohort.', head: false },
  sole: { name: 'Palm or sole', thread: '3-0', out: '14 to 21 days', days: [14, 21], note: 'Punctures here hide foreign bodies: ask about shoes and glass, take a film.', head: false },
};
export interface ClosurePlan { method: 'close' | 'glue' | 'strips' | 'hair' | 'nothing' | 'open' | 'refer'; title: string; why: string; thread: string; out: string; notes: string[]; risks: { label: string; rr: number }[] }
export function closure(w: WoundIn): ClosurePlan {
  const s = SITES[w.site]; const limit = s.head ? 24 : 18; const notes = [s.note];
  const risks: { label: string; rr: number }[] = [];
  if (w.site === 'leg') risks.push({ label: 'leg', rr: 4.1 });
  if (w.len > 5) risks.push({ label: 'longer than 5 cm', rr: 2.9 });
  if (w.diabetes) risks.push({ label: 'diabetes', rr: 2.7 });
  if (w.dirty) risks.push({ label: 'dirt in the wound', rr: 2.0 });
  const base = { notes, risks, thread: s.thread, out: s.out };
  const open = (why: string): ClosurePlan => ({ ...base, method: 'open', title: 'Leave it open', why, thread: 'none', out: 'nothing to remove' });
  if (w.bite !== 'none') notes.push('Bite: rabies and tetanus questions, and antibiotics by site and animal.');
  if (w.bite === 'cat') return s.head ? { ...base, method: 'refer', title: 'Surgeon’s opinion before closing', why: 'A cat tooth that goes through the skin plants germs deep. The default is to leave it open; on the face the scar argues the other way.' } : open('A cat tooth makes a deep, narrow hole that closes over the germs. It heals by itself.');
  if (w.bite === 'human' && !s.head) return open('A human bite on a limb or hand is rarely closed at the first visit. Wash, antibiotic, look again in 1 to 2 days.');
  if (w.bite === 'dog' && w.site === 'hand') return open('A dog bite of the hand carries a high infection risk. Wash, explore, antibiotic, splint, look again.');
  if (w.site === 'eyelid' && (w.gaping || w.len > 2)) return { ...base, method: 'refer', title: 'Call the eye surgeon', why: 'Lid edge, tear duct and the muscle that lifts the lid all lie within millimeters. Look at the eye first: a cut lid can hide an open globe.' };
  if (w.hours > limit) return open(`Past ${limit} hours, the longest delay the family medicine review supports for ${s.head ? 'the head' : 'a clean cut here'}. Clean, dress, and close in a few days if it stays clean. The clock is soft: one cohort found no more infection after 12 hours.`);
  if (w.dirty && w.hours > 12 && !s.head) return open('Old and dirty together: clean it, pack or dress it, and look again in a few days before closing.');
  if (w.site === 'hand' && w.len < 2 && !w.gaping && !w.dirty) return { ...base, method: 'nothing', title: 'No stitches needed', why: 'Clean hand cuts under 2 cm with no deep injury look the same at 3 months with or without stitches (83 against 80 mm on the scar scale), with less pain and 14 minutes saved.', thread: 'none', out: 'nothing to remove' };
  if (w.site === 'scalp' && w.len <= 10 && !w.gaping && w.bite === 'none') return { ...base, method: 'hair', title: 'Hair twist with a drop of glue, or staples', why: 'No needle, no return visit. Needs enough hair on both sides and a dry field.', out: 'glue falls out; staples 7 to 10 days' };
  const glueOk = w.bite === 'none' && !w.dirty && !w.gaping && w.hours < 12 && w.len <= 5 && !['joint', 'lip', 'eyelid', 'hand', 'sole', 'ear'].includes(w.site);
  if (glueOk) {
    if (w.age >= 75 && w.site !== 'face') return { ...base, method: 'strips', title: 'Paper strips', why: 'Thin old skin tears around thread. Strips across a dry, low-tension cut hold it without new holes.', thread: 'none', out: 'strips fall off by themselves' };
    return { ...base, method: 'glue', title: 'Glue', why: 'Fresh, straight, dry and not under tension. Same scar as stitches, less pain, about 5 minutes faster; one extra reopening for every 40 glued.', thread: 'none', out: 'peels off by itself' };
  }
  const child = w.age < 12;
  if (child) notes.push('Child: absorbable thread on the surface looks the same later and saves a second fight over removal.');
  return { ...base, method: 'close', title: w.gaping ? 'Buried stitches first, then the skin' : 'Stitches in the skin', why: w.gaping ? 'The gap shows tension. Take the pull in the deep dermis with absorbable thread, then the surface needs almost none.' : 'Too long, too mobile or too close to a border for glue.' };
}

/* ───────── tetanus */
export type TetHist = 'unknown' | 'under3' | 'full';
export interface TetIn { age: number; dirty: boolean; hist: TetHist; years: number; immune: boolean }
export interface TetOut { vaccine: boolean; product: string; tig: boolean; why: string }
export function tetanus(i: TetIn): TetOut {
  const product = i.age < 7 ? 'DTaP' : 'Tdap if never given, otherwise Td or Tdap';
  if (i.hist !== 'full') return { vaccine: true, product, tig: i.dirty, why: i.dirty ? 'The first series was never finished, so there is no memory to wake up. Immune globulin covers the weeks until the vaccine works.' : 'Vaccine today and finish the series. A clean minor wound never needs immune globulin.' };
  const lim = i.dirty ? 5 : 10; const due = i.years >= lim;
  return { vaccine: due, product: due ? product : 'none', tig: i.dirty && i.immune, why: `${due ? `Last dose ${i.years} years ago: at or past the ${lim}-year line for a ${i.dirty ? 'dirty or major' : 'clean, minor'} wound.` : `Last dose ${i.years} years ago: inside the ${lim}-year line, so memory is good enough.`}${i.dirty && i.immune ? ' HIV or severe immune deficiency with a dirty wound: immune globulin whatever the record says.' : ''}` };
}

/* ───────── local anesthetic limits */
export type LocalId = 'lido' | 'lidoEpi' | 'bupi' | 'bupiEpi';
export const LOCALS: Record<LocalId, { name: string; perKg: number; max: number; pct: number[]; onset: string; lasts: string; hours: [number, number]; minAge?: number }> = {
  lido: { name: 'Lidocaine plain', perKg: 4.5, max: 300, pct: [0.5, 1, 2], onset: 'under 2 minutes', lasts: '30 to 60 minutes', hours: [0.5, 1] },
  lidoEpi: { name: 'Lidocaine with epinephrine', perKg: 7, max: 500, pct: [0.5, 1, 2], onset: 'under 2 minutes; bleeding slows after 5', lasts: '1 to 4 hours', hours: [1, 4] },
  bupi: { name: 'Bupivacaine plain', perKg: 2, max: 175, pct: [0.25, 0.5], onset: 'about 5 minutes', lasts: '2 to 4 hours', hours: [2, 4], minAge: 12 },
  bupiEpi: { name: 'Bupivacaine with epinephrine', perKg: 2, max: 225, pct: [0.25, 0.5], onset: 'about 5 minutes', lasts: '2 to 4 hours or longer', hours: [2, 4], minAge: 12 },
};
export function localMax(id: LocalId, kg: number, pct: number, infant = false) {
  const d = LOCALS[id]; const byKg = clamp(kg, 1, 250) * d.perKg * (infant ? 0.7 : 1);
  const mg = Math.min(byKg, d.max); const mgml = clamp(pct, 0.1, 4) * 10;
  return { mg: floorTo(mg, 1), mgml, ml: floorTo(mg / mgml, 1), capped: byKg > d.max };
}

/* ───────── lipid for local anesthetic toxicity (20%) */
export function lipid(kg: number) {
  const k = clamp(kg, 2, 200); const heavy = k > 70;
  const bolus = heavy ? 100 : round(1.5 * k, 1);
  const rate = heavy ? 250 / 17.5 : 0.25 * k; // mL per minute
  return { bolus, rate: round(rate, 1), max: round(12 * k), epi: Math.floor(k), heavy };
}

/* ───────── local anesthetic toxicity drill: a teaching model, one step per second */
export type LastAct = 'stop' | 'help' | 'airway' | 'benzo' | 'lipid' | 'drip' | 'epi' | 'epi1' | 'lido' | 'ct';
export type Acts = Partial<Record<LastAct, number>>;
export type LastPhase = 'well' | 'warning' | 'seizure' | 'heart' | 'arrest';
export function lastSim(t: number, a: Acts) {
  const on = (k: LastAct, s: number) => { const v = a[k]; return v !== undefined && v <= s; };
  let x = 0, seen = 0, worst = 0, arrested = false;
  const n = Math.floor(clamp(t, 0, 900));
  for (let s = 0; s < n; s += 1) {
    if (s < 150 && !on('stop', s)) x += 0.5; else if (s < 240) x += 0.28;
    if (x > 45 && !on('airway', s)) x += 0.12;
    if (a.lido === s) x += 25;
    if (a.epi1 === s) x += 20;
    if (on('lipid', s)) x -= 0.62; else x -= s > 240 ? 0.05 : 0;
    if (on('drip', s)) x -= 0.3;
    x = clamp(x, 0, 130);
    if (x > 45) seen += 1;
    if (x > 110) arrested = true; else if (x < 70) arrested = false;
    worst = Math.max(worst, x);
  }
  const phase: LastPhase = arrested ? 'arrest' : x > 75 ? 'heart' : x > 45 ? 'seizure' : x > 20 ? 'warning' : 'well';
  const fits = phase === 'seizure' && !(a.benzo !== undefined && t - a.benzo > 20);
  const heart = clamp((x - 70) / 45, 0, 1); const epi = a.epi !== undefined && t >= a.epi ? 0.35 * Math.exp(-(t - a.epi) / 90) : 0;
  const air = on('airway', n);
  return {
    load: round(x, 1), worst: round(worst, 1), phase, fits, seen,
    hr: phase === 'arrest' ? 0 : round(82 + (fits ? 46 : x > 20 ? 16 : 0) - heart * 70 + epi * 40),
    sbp: phase === 'arrest' ? 0 : round(128 + (fits ? 24 : 0) - heart * 78 + epi * 55), dbp: phase === 'arrest' ? 0 : round(74 + (fits ? 10 : 0) - heart * 46 + epi * 25),
    spo2: phase === 'arrest' ? 60 : round(clamp(98 - (air ? 0 : Math.min(20, seen * 0.22)), 60, 99)), rr: phase === 'arrest' ? 0 : fits && !air ? 6 : 15, qrs: round(92 + heart * 88),
  };
}

/* ───────── rabies */
export type Animal = 'dogHome' | 'dogStray' | 'catHome' | 'catOut' | 'raccoon' | 'bat' | 'fox' | 'squirrel' | 'monkey';
export type Contact = 'bite' | 'head' | 'saliva' | 'intact' | 'room';
export type Avail = 'watch' | 'test' | 'gone';
export interface RabiesIn { animal: Animal; contact: Contact; avail: Avail; before: boolean; weak: boolean; kg: number }
export type Call = 'start' | 'watch' | 'test' | 'dept' | 'none';
export const ANIMALS: Record<Animal, { name: string; group: 'wild' | 'pet' | 'stray' | 'rodent' | 'monkey' }> = {
  dogHome: { name: 'A neighbor’s healthy dog', group: 'pet' }, dogStray: { name: 'A stray dog', group: 'stray' }, catHome: { name: 'A healthy indoor cat', group: 'pet' }, catOut: { name: 'An outdoor cat', group: 'wild' },
  raccoon: { name: 'A raccoon', group: 'wild' }, bat: { name: 'A bat', group: 'wild' }, fox: { name: 'A fox', group: 'wild' }, squirrel: { name: 'A squirrel', group: 'rodent' }, monkey: { name: 'A macaque', group: 'monkey' },
};
export const CALL_NAME: Record<Call, string> = { start: 'Start the series today', watch: 'Hold; watch the animal 10 days', test: 'Hold; test the animal first', dept: 'Health department decides, case by case', none: 'No rabies treatment' };
export function rabies(i: RabiesIn): { call: Call; why: string } {
  const g = ANIMALS[i.animal].group; const high = i.contact === 'head';
  if (i.contact === 'intact') return { call: 'none', why: 'Petting, or a lick on whole skin, is not an exposure. The virus needs a bite, an open wound, or saliva in the eye, nose or mouth.' };
  if (i.contact === 'room' && i.animal !== 'bat') return { call: 'none', why: 'Being in the same room counts only for bats, whose bite can go unnoticed.' };
  if (g === 'rodent') return { call: 'none', why: 'Small rodents rarely carry rabies and treatment is rarely needed. Clean the wound, check tetanus, and call the health department if the animal acted oddly.' };
  if (g === 'monkey') return { call: 'dept', why: 'Rabies risk is judged case by case. The urgent danger is B virus: wash for 15 minutes, then valacyclovir for a high-risk wound.' };
  if (g === 'pet') {
    if (i.avail === 'gone') return { call: 'dept', why: 'A pet nobody can find again cannot be watched. The health department weighs the area, the bite and the vaccine record.' };
    return { call: 'watch', why: 'A dog, cat or ferret that carries virus in its saliva falls ill within days. Healthy 10 days after the bite means no virus was passed.' };
  }
  if (g === 'stray') {
    if (high) return { call: i.avail === 'gone' ? 'start' : 'test', why: i.avail === 'gone' ? 'A bite to the face or neck lies close to the brain, and the animal is gone. Do not wait.' : 'Florida tests, rather than watches, a stray that bites the face or neck. Ask the department whether to start while you wait.' };
    if (i.avail === 'gone') return { call: 'dept', why: 'Strays sit in the middle: Florida starts the series case by case. Call the county the same day.' };
    return { call: 'watch', why: 'Caught and healthy: confine it and watch 10 days. Start at the first sign of illness.' };
  }
  if (i.animal === 'catOut' && i.avail === 'watch') return { call: 'watch', why: 'Outdoor cats are high risk in Florida, but a healthy one that can be confined is watched for 10 days like any cat. Start at the first sign of illness.' };
  if (i.avail === 'gone') return { call: 'start', why: `${ANIMALS[i.animal].name} is high risk in Florida and cannot be tested. ${i.animal === 'bat' ? 'Bat teeth leave marks too small to see, so waking with one in the room counts.' : 'Treat it as rabid.'}` };
  return { call: high ? 'start' : 'test', why: high ? 'Face or neck bite by a high-risk animal: start now and stop if the test is negative.' : 'The brain can be tested in 1 to 2 working days. Hold the series, and start at once if the result is positive or cannot be read.' };
}
export function rabiesPlan(kg: number, before: boolean, weak: boolean, iuPerMl = 300) {
  const days = before ? [0, 3] : weak ? [0, 3, 7, 14, 28] : [0, 3, 7, 14];
  const iu = before ? 0 : round(20 * clamp(kg, 2, 200)); return { days, iu, ml: before ? 0 : round(iu / clamp(iuPerMl, 50, 1000), 2) };
}

/* ───────── bite antibiotics */
export interface BiteRx { drug: string; mg: number; every: string; note: string }
export function biteRx(kg: number, adult: boolean, allergy: boolean, second: 'doxy' | 'tmp' = 'tmp'): BiteRx[] {
  const cap = (perKg: number, max: number) => round(adult ? max : Math.min(perKg * clamp(kg, 3, 200), max));
  if (!allergy) return [{ drug: 'Amoxicillin-clavulanate', mg: cap(22.5, 875), every: 'every 12 hours by mouth', note: 'amoxicillin part, 22.5 mg/kg a dose, most 875 mg' }];
  return [
    second === 'doxy' ? { drug: 'Doxycycline', mg: cap(2, 100), every: 'every 12 hours by mouth', note: '2 mg/kg a dose, most 100 mg; covers Pasteurella' } : { drug: 'Trimethoprim-sulfamethoxazole', mg: cap(5, 160), every: 'every 12 hours by mouth', note: 'trimethoprim part, 5 mg/kg a dose, most 160 mg; covers Pasteurella' },
    { drug: 'Clindamycin', mg: cap(10, 450), every: 'every 8 hours by mouth', note: '10 mg/kg a dose, most 450 mg; covers anaerobes and streptococci, not Pasteurella' },
  ];
}

/* ───────── pain */
export interface PainIn { months: number; kg: number; kidney: boolean; preg: number; bleed: boolean; pain: 'mild' | 'moderate' | 'severe'; airwayRisk: boolean; feeding: boolean }
export interface PainItem { id: string; name: string; dose: string; route: string; every: string; why: string; step: 1 | 2 | 3 }
export const apapDose = (kg: number) => round(Math.min(15 * clamp(kg, 2, 200), 1000));
export const ibuDose = (kg: number) => round(Math.min(10 * clamp(kg, 2, 200), 400));
export const inFent = (kg: number, mcgPerMl = 50) => { const mcg = round(Math.min(1.5 * clamp(kg, 2, 200), 100)); return { mcg, ml: round(mcg / mcgPerMl, 2) }; };
export function painPlan(i: PainIn): { give: PainItem[]; avoid: string[] } {
  const kg = clamp(i.kg, 2, 200); const adult = i.months >= 216; const old = i.months >= 780;
  const give: PainItem[] = []; const avoid: string[] = [];
  if (i.months < 18) give.push({ id: 'sucrose', name: 'Sucrose on the tongue', dose: i.months < 1 ? '0.5 to 1 mL' : '1 to 2 mL', route: 'by mouth', every: 'per procedure, a quarter of it 2 minutes before', why: 'For needles and dressings, not for lasting pain. Works best under 6 months and fades after 5 to 8 minutes.', step: 1 });
  give.push({ id: 'apap', name: 'Acetaminophen', dose: `${apapDose(kg)} mg`, route: 'by mouth', every: i.months < 1 ? 'every 6 hours, most 60 mg/kg a day' : 'every 6 hours, most 4 g or 60 mg/kg a day', why: '15 mg/kg, most 1 g. Safe in pregnancy and with weak kidneys.', step: 1 });
  const nsaid = i.kidney ? 'the kidneys are weak' : i.bleed ? 'there is bleeding risk' : i.preg >= 20 ? 'the pregnancy is 20 weeks or more' : i.months < 6 ? 'the child is under 6 months' : '';
  if (nsaid) avoid.push(`Ibuprofen, ketorolac and other NSAIDs: ${nsaid}.`);
  else give.push({ id: 'ibu', name: 'Ibuprofen', dose: `${ibuDose(kg)} mg`, route: 'by mouth with food', every: 'every 6 to 8 hours', why: '10 mg/kg, most 400 mg. With acetaminophen it matched three opioid tablets for limb pain in 411 adults.', step: 1 });
  if (i.pain !== 'mild') {
    if (adult && !nsaid && i.preg === 0) give.push({ id: 'ketorolac', name: 'Ketorolac instead of ibuprofen if nothing by mouth', dose: '10 to 15 mg', route: 'IV once', every: 'never together with ibuprofen', why: '10, 15 and 30 mg gave the same relief at 30 minutes.', step: 2 });
    if (!adult && i.months >= 12) { const f = inFent(kg); give.push({ id: 'infent', name: 'Fentanyl in the nose', dose: `${f.mcg} mcg = ${f.ml} mL of 50 mcg/mL, half in each nostril`, route: 'mist device, 0.1 mL extra to fill it', every: 'half to full dose again after 5 to 10 minutes', why: '1.5 mcg/kg, most 100 mcg. Works in 5 minutes with no needle.', step: 2 }); }
    if (i.pain === 'moderate' && adult) give.push({ id: 'oxy', name: 'Oxycodone, only if the first two fail', dose: '5 mg', route: 'by mouth', every: 'no more often than every 4 hours', why: old || i.kidney ? 'Start low, wait longer between doses, add a laxative.' : 'Lowest dose that works. 5 mg is 7.5 morphine equivalents.', step: 3 });
  }
  if (i.pain === 'severe') {
    if (adult) give.push({ id: 'morphine', name: 'Morphine', dose: old || i.kidney ? `under ${round(0.1 * kg, 1)} mg, start low` : `${round(0.1 * kg, 1)} mg`, route: 'IV slowly', every: 'ask again at 15 to 30 minutes, then titrate', why: i.kidney ? 'Its active breakdown products build up when kidneys are weak: smaller dose, longer gap, or another opioid.' : '0.1 mg/kg to start. The full brain effect may lag 30 minutes.', step: 3 });
    else if (i.months >= 12) give.push({ id: 'morphine', name: 'Morphine', dose: `${round(Math.min(0.1 * kg, 5), 1)} mg`, route: 'IV slowly', every: 'repeat to effect, watching breathing', why: '0.1 mg/kg as a first dose, most 5 mg here. The hospital guideline allows up to 0.2 mg/kg.', step: 3 });
    else if (i.months >= 1) give.push({ id: 'morphine', name: 'Morphine', dose: `${round(0.05 * kg, 2)} mg`, route: 'IV slowly', every: 'on a monitor', why: '0.05 mg/kg from 1 to 12 months: half the usual dose, because clearance and breathing drive are immature.', step: 3 });
    else avoid.push('Opioids before 1 month: only with a neonatal team at the bedside.');
    if (adult && i.preg === 0) give.push({ id: 'ketamine', name: 'Low-dose ketamine for pain', dose: `${round(Math.min(0.1 * kg, 30), 1)} to ${round(Math.min(0.3 * kg, 30), 1)} mg`, route: 'IV over 10 to 15 minutes', every: 'once, most 30 mg', why: '0.1 to 0.3 mg/kg. Matched morphine at 30 minutes; a slow drip makes the odd feelings rarer.', step: 3 });
  }
  if (!adult) avoid.push(i.months < 144 ? 'Codeine and tramadol: barred under 12 years.' : i.airwayRisk ? 'Codeine and tramadol: barred with obesity, sleep apnea or lung disease at 12 to 18.' : 'Codeine and tramadol: best left out under 18, and barred after tonsil surgery.');
  if (i.feeding) avoid.push('Codeine and tramadol while breastfeeding: the baby gets the active form.');
  return { give, avoid };
}

/* onset and length, minutes. peak and end as published; the shape between them is a sketch */
export interface Curve { id: string; name: string; route: string; hue: number; onset: number; peak: number; end: number; h: number; note: string }
export const CURVES: Curve[] = [
  { id: 'infent', name: 'Fentanyl', route: 'nose', hue: 212, onset: 5, peak: 10, end: 60, h: 0.85, note: 'Works in 5 minutes, gone in 30 to 60. Give the tablet now, so that it takes over.' },
  { id: 'morphine', name: 'Morphine', route: 'IV', hue: 350, onset: 3, peak: 10, end: 240, h: 0.95, note: 'Peak at 5 to 10 minutes; drowsiness and slow breathing may lag to 30. Repeat every 2 to 4 hours.' },
  { id: 'ivapap', name: 'Acetaminophen', route: 'IV', hue: 38, onset: 10, peak: 20, end: 360, h: 0.6, note: 'Works in 5 to 10 minutes. Same drug as the tablet: use it only when nothing can go by mouth.' },
  { id: 'apap', name: 'Acetaminophen', route: 'mouth', hue: 50, onset: 30, peak: 60, end: 300, h: 0.55, note: 'Starts at 30 minutes, dose again at 4 to 6 hours.' },
  { id: 'ibu', name: 'Ibuprofen', route: 'mouth', hue: 150, onset: 30, peak: 90, end: 420, h: 0.62, note: 'Starts at 30 minutes, dose again at 6 to 8 hours.' },
  { id: 'oxy', name: 'Oxycodone', route: 'mouth', hue: 280, onset: 20, peak: 60, end: 240, h: 0.75, note: 'Starts at 10 to 30 minutes, dose again at 4 hours.' },
];
export function curveAt(c: Curve, t: number) {
  if (t <= 0) return 0;
  const start = c.onset * 0.4;
  if (t < start) return 0;
  if (t < c.peak) return c.h * Math.sin(((t - start) / Math.max(1, c.peak - start)) * (Math.PI / 2));
  const k = (t - c.peak) / Math.max(1, c.end - c.peak);
  return c.h * Math.exp(-1.9 * k * k);
}
/** Combined relief: each drug works on the pain that is left. */
export const stacked = (ids: string[], t: number) => 1 - CURVES.filter((c) => ids.includes(c.id)).reduce((p, c) => p * (1 - curveAt(c, t)), 1);

export type Opioid = 'morphine' | 'hydrocodone' | 'oxycodone' | 'hydromorphone' | 'codeine' | 'tramadol';
export const MME: Record<Opioid, { f: number; tabs: number[] }> = { morphine: { f: 1, tabs: [15, 30] }, hydrocodone: { f: 1, tabs: [5, 7.5, 10] }, oxycodone: { f: 1.5, tabs: [2.5, 5, 10] }, hydromorphone: { f: 5, tabs: [2, 4] }, codeine: { f: 0.15, tabs: [15, 30, 60] }, tramadol: { f: 0.2, tabs: [50, 100] } };
export const mme = (d: Opioid, mg: number, perDay: number) => round(mg * perDay * MME[d].f, 1);
export interface RxFlag { tone: 'ok' | 'warn' | 'stop'; text: string }
export function rxCheck(d: Opioid, mg: number, perDay: number, days: number, age: number, exception: boolean): RxFlag[] {
  const day = mme(d, mg, perDay); const one = mme(d, mg, 1); const out: RxFlag[] = [];
  if ((d === 'codeine' || d === 'tramadol') && age < 18) out.push({ tone: 'stop', text: age < 12 ? 'Codeine and tramadol are barred under 12: some children turn them into far more active drug than others.' : 'Codeine and tramadol: barred at 12 to 18 with obesity, sleep apnea or lung disease and after tonsil surgery. Pick another drug.' });
  if (d === 'tramadol') out.push({ tone: 'ok', text: 'Tramadol is Schedule IV, so the Florida 3-day rule for Schedule II does not name it. The pain still ends in days.' });
  else if (days > 7) out.push({ tone: 'stop', text: 'Over 7 days: not allowed in Florida for acute pain on Schedule II, even with the exception.' });
  else if (days > 3 && !exception) out.push({ tone: 'stop', text: 'Over 3 days in Florida: Schedule II for acute pain needs “ACUTE PAIN EXCEPTION” on the prescription and the reason in the chart.' });
  else if (days > 3) out.push({ tone: 'warn', text: 'Four to 7 days: legal in Florida with the exception written on it and the reason charted.' });
  else out.push({ tone: 'ok', text: 'Within the 3 days Florida allows for acute pain.' });
  if (age < 18 && days > 5) out.push({ tone: 'warn', text: 'The pediatric guideline stops at 5 days unless trauma or surgery is expected to hurt longer.' });
  if (day >= 50) out.push({ tone: 'stop', text: '50 morphine equivalents a day or more: little extra relief, more harm. Rethink the drug or the diagnosis.' });
  else if (day > 30 || one > 10) out.push({ tone: 'warn', text: 'Above the usual start for someone who takes no opioids: 5 to 10 a dose, 20 to 30 a day.' });
  else out.push({ tone: 'ok', text: 'Inside the usual start: 5 to 10 morphine equivalents a dose, 20 to 30 a day.' });
  return out;
}

export const TESTS: SelfTest[] = [
  ['wd: lidocaine 1% plain, 20 kg child, mL', localMax('lido', 20, 1).ml, 9, 0.01],
  ['wd: lidocaine 1% with epinephrine, 80 kg capped at 500 mg, mL', localMax('lidoEpi', 80, 1).ml, 50, 0.01],
  ['wd: lidocaine 0.5% plain, 5 kg infant cut by 30%, mL', localMax('lido', 5, 0.5, true).ml, 3.1, 0.01],
  ['wd: bupivacaine 0.25%, 60 kg, mL', localMax('bupi', 60, 0.25).ml, 48, 0.01],
  ['wd: rabies immune globulin 20 kg at 300 IU/mL, mL', rabiesPlan(20, false, false).ml, 1.33, 0.005],
  ['wd: rabies immune globulin 75 kg at 150 IU/mL, mL', rabiesPlan(75, false, false, 150).ml, 10, 0.005],
  ['wd: lipid bolus 20 kg, mL', lipid(20).bolus, 30, 0.01],
  ['wd: lipid maximum 60 kg, mL', lipid(60).max, 720, 0.01],
  ['wd: nasal fentanyl 24 kg, mcg', inFent(24).mcg, 36, 0.01],
  ['wd: nasal fentanyl 24 kg, mL of 50 mcg/mL', inFent(24).ml, 0.72, 0.005],
  ['wd: oxycodone 5 mg four times a day, MME', mme('oxycodone', 5, 4), 30, 0.01],
  ['wd: hydromorphone 2 mg six times a day, MME', mme('hydromorphone', 2, 6), 60, 0.01],
  ['wd: amoxicillin-clavulanate 18 kg, mg a dose', biteRx(18, false, false)[0].mg, 405, 0.01],
  ['wd: acetaminophen 12 kg, mg', apapDose(12), 180, 0.01],
  ['wd: tetanus, dirty wound, full series 6 years ago: vaccine', tetanus({ age: 30, dirty: true, hist: 'full', years: 6, immune: false }).vaccine ? 1 : 0, 1, 0],
  ['wd: drill left alone ends in arrest', lastSim(400, {}).phase === 'arrest' ? 1 : 0, 1, 0],
  ['wd: drill treated early never reaches the heart', lastSim(500, { stop: 45, help: 50, airway: 60, lipid: 115, drip: 150 }).worst < 75 ? 1 : 0, 1, 0],
  ['wd: stitches for 30 mm at 5 mm spacing', stitchCount(30, 5), 5, 0],
];

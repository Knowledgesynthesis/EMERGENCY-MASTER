import { PACED_BEAT, PVC_BEAT, makeBeat, patternBeat, patternStrip, potassiumBeat, qtForRR, qtcBazett, qtcFridericia, rng, type BeatParams, type Lead, type PatternId, type StripEvent, type StripSpec } from '@/lib/ecg';
import type { SelfTest } from './types';

// Too slow, and fainting. Pure math and generators, no React.
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k + 1e-9) / k; };
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
const between = (r: () => number, lo: number, hi: number) => Math.round(lo + r() * (hi - lo));
function shuffle<T>(r: () => number, a: readonly T[]) { const b = [...a]; for (let i = b.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/* ───────── block lab ───────── */
export type Ratio = 'all' | '4:3' | '3:2' | '2:1' | '3:1' | 'none';
export type Escape = 'junction' | 'ventricle';
export interface Lab { atrial: number; pr: number; grow: number; ratio: Ratio; wide: boolean; escape: Escape; escRate: number }
export type BlockName = 'normal' | 'first' | 'mobitz1' | 'mobitz2' | 'two' | 'high' | 'third';
export const BLOCKS: Record<BlockName, { l: string; where: string; why: string; act: string; tone: 'ok' | 'warn' | 'stop' }> = {
  normal: { l: 'No block', where: 'Normal conduction', why: 'Every P conducts and the PR is 200 ms or less.', act: 'Nothing to do for the conduction.', tone: 'ok' },
  first: { l: 'First degree', where: 'Usually the AV node', why: 'Every P conducts, but the PR is over 200 ms and stays the same.', act: 'No treatment without symptoms. In a Lyme area with symptoms and 300 ms or more: admit.', tone: 'ok' },
  mobitz1: { l: 'Mobitz I (Wenckebach)', where: 'Nearly always the AV node', why: 'The PR grows from beat to beat until one P is dropped. The beats come in groups.', act: 'Often harmless, in sleep and in athletes. Treat only if it causes symptoms.', tone: 'warn' },
  mobitz2: { l: 'Mobitz II', where: 'Below the node, always', why: 'The PR is the same before and after the dropped beat. The drop comes without warning.', act: 'Monitor, pads on, pacemaker even without symptoms. Atropine may do nothing.', tone: 'stop' },
  two: { l: '2:1 block', where: 'Node or below: this strip cannot tell', why: 'Every second P is dropped, so there are never two conducted beats in a row to compare.', act: 'Get a longer strip and an old ECG. A wide QRS makes a low block more likely.', tone: 'warn' },
  high: { l: 'High grade', where: 'Usually below the node', why: 'Two P waves in a row are blocked at a normal atrial rate, but some still conduct with a fixed PR.', act: 'Same danger as complete block: monitored bed, pads, pacemaker if no cause can be undone.', tone: 'stop' },
  third: { l: 'Third degree (complete)', where: 'Read the escape', why: 'P waves and QRS complexes each keep their own time. The PR changes at random while both rhythms are regular.', act: 'Pads on. A wide escape at 20 to 40/min can stop without warning.', tone: 'stop' },
};
export function labName(l: Lab): BlockName {
  if (l.ratio === 'none') return 'third';
  if (l.ratio === '3:1') return 'high';
  if (l.ratio === '2:1') return 'two';
  if (l.ratio === 'all') return l.pr > 200 ? 'first' : 'normal';
  return l.grow >= 10 ? 'mobitz1' : 'mobitz2';
}
/** PR of the k-th conducted beat in a cycle: increments halve (grow, grow/2, ...). */
export const labPr = (l: Lab, k: number) => l.pr + (l.ratio === '4:3' || l.ratio === '3:2' ? 2 * l.grow * (1 - 0.5 ** k) : 0);
export interface Hop { a: number; v: number | null; pr: number | null }
const WIDE: Partial<BeatParams> = { ...patternBeat('rbbb'), pAmp: 1, uAmp: 0 };
export function labStrip(l: Lab, ms = 6000, over: Partial<BeatParams> = {}): { spec: StripSpec; hops: Hop[]; esc: number[]; vRate: number } {
  const pp = 60000 / clamp(l.atrial, 30, 160); const events: StripEvent[] = []; const hops: Hop[] = []; const esc: number[] = [];
  const cycle = { all: 1, '4:3': 4, '3:2': 3, '2:1': 2, '3:1': 3, none: 1 }[l.ratio];
  const cond = { all: 1, '4:3': 3, '3:2': 2, '2:1': 1, '3:1': 1, none: 0 }[l.ratio];
  const qrs: Partial<BeatParams> = { ...(l.wide ? WIDE : {}), ...over };
  for (let a = 120, i = 0; a < ms + 300; a += pp, i += 1) {
    const k = i % cycle; events.push({ kind: 'P', t: a });
    if (k < cond) { const pr = labPr(l, k); events.push({ kind: 'V', t: a + pr, params: { ...qrs, pr, qt: over.qt ?? qtForRR(415, pp) + (l.wide ? 30 : 0) } }); hops.push({ a, v: a + pr, pr }); }
    else hops.push({ a, v: null, pr: null });
  }
  let vRate = (l.atrial * cond) / cycle;
  if (l.ratio === 'none') {
    vRate = clamp(l.escRate, 15, 70); const vv = 60000 / vRate;
    const beat: Partial<BeatParams> = l.escape === 'ventricle' ? { ...PVC_BEAT, qt: qtForRR(430, vv) } : { ...over, qt: qtForRR(415, vv) };
    for (let v = 480; v < ms + 300; v += vv) { events.push({ kind: 'V', t: v, params: beat }); esc.push(v); }
  }
  return { spec: { base: makeBeat(), events }, hops, esc, vRate: round(vRate) };
}
export function randomLab(seed: number): Lab {
  const r = rng(seed * 101 + 7);
  const name = pick(r, ['normal', 'first', 'mobitz1', 'mobitz2', 'two', 'high', 'third', 'mobitz1', 'mobitz2', 'third'] as const);
  const base: Lab = { atrial: between(r, 66, 96), pr: between(r, 140, 190), grow: 0, ratio: 'all', wide: false, escape: 'junction', escRate: 42 };
  switch (name) {
    case 'first': return { ...base, pr: between(r, 24, 34) * 10 };
    case 'mobitz1': return { ...base, grow: between(r, 6, 8) * 10, ratio: pick(r, ['4:3', '3:2'] as const) };
    case 'mobitz2': return { ...base, wide: r() < 0.75, ratio: pick(r, ['4:3', '3:2'] as const) };
    case 'two': return { ...base, wide: r() < 0.5, ratio: '2:1' };
    case 'high': return { ...base, wide: true, ratio: '3:1' };
    case 'third': { const v = r() < 0.55; return { ...base, ratio: 'none', escape: v ? 'ventricle' : 'junction', escRate: v ? between(r, 24, 38) : between(r, 38, 50) }; }
    default: return base;
  }
}

/* ───────── doses ───────── */
export const childEpi = (kg: number) => Math.min(1, 0.01 * clamp(kg, 1, 150)); // mg
export const childAtropine = (kg: number) => clamp(0.02 * clamp(kg, 1, 150), 0.1, 0.5); // mg
export const childCalcium = (kg: number) => Math.min(30, 0.5 * clamp(kg, 1, 150)); // mL of 10% gluconate
export const childCeftriaxone = (kg: number): [number, number] => [Math.min(2, 0.05 * clamp(kg, 1, 150)), Math.min(2, 0.075 * clamp(kg, 1, 150))]; // g

/* ───────── slow causes ───────── */
export type CauseId = 'hypoxia' | 'potassium' | 'drug' | 'inferior' | 'lyme' | 'cold' | 'congenital' | 'fit' | 'wear';
export const CAUSE: Record<CauseId, { l: string; clue: string; fix: string; steps: string[]; src: string[] }> = {
  hypoxia: { l: 'Low oxygen', clue: 'A child, low SpO2, shallow breaths, and a sinus rhythm that is simply slow.', fix: 'Open the airway and ventilate', steps: ['Bag-mask breaths with 100% oxygen now.', 'Still under 60/min with poor perfusion: chest compressions.', 'Then epinephrine 0.01 mg/kg IV or IO.'], src: ['rh-pbrady25'] },
  potassium: { l: 'High potassium', clue: 'Kidney failure, no P waves, wide QRS and tall T waves.', fix: 'Give calcium before the lab result', steps: ['Adult: 30 mL of 10% calcium gluconate over 10 min.', 'Then move potassium into the cells and out of the body.', 'Atropine and pacing often fail until this is done.'], src: ['rh-ukka', 'rh-childk'] },
  drug: { l: 'Heart-slowing drug', clue: 'New or extra tablets, sinus or junctional slow rhythm, glucose out of line, narrow QRS.', fix: 'Atropine, then the antidote page', steps: ['Atropine 1 mg, up to 3 mg.', 'Call poison control; doses are on the heart poisons page.', 'If it was on purpose, ask about it directly and kindly.'], src: ['rh-brady25', 'rh-msdblock'] },
  inferior: { l: 'Lower-wall heart attack', clue: 'Sweaty with chest or upper belly discomfort and ST rise in lead II, with a block in the node.', fix: 'Atropine if unstable, open the artery', steps: ['12-lead with right-sided leads, call the cath lab.', 'Atropine 1 mg if the pressure is low: this block sits in the node.', 'Expect the block to pass.'], src: ['rh-brady25', 'rh-brady18'] },
  lyme: { l: 'Lyme carditis', clue: 'Under 50, outdoors in a Lyme area, an old round rash, and a block that changes by the hour.', fix: 'Monitor and ceftriaxone', steps: ['Ceftriaxone 2 g IV daily (child 50 to 75 mg/kg, max 2 g).', 'Temporary pacing if needed.', 'Most recover in 1 to 6 weeks: no permanent device yet.'], src: ['rh-lyme', 'rh-silc'] },
  cold: { l: 'Hypothermia', clue: 'Low temperature, long intervals and a dome after the QRS (Osborn wave).', fix: 'Warm, move gently', steps: ['A slow rate fits the temperature.', 'Rewarm before you chase it with drugs or pacing.', 'Rough handling can set off ventricular fibrillation.'], src: ['rh-brady18'] },
  congenital: { l: 'Congenital complete block', clue: 'A newborn who feeds, normal oxygen, fast P waves with no link to slow narrow QRS complexes.', fix: 'Call pediatric cardiology for pacing', steps: ['Ask the mother about dry eyes, joint pain, anti-Ro antibodies.', 'Atropine rarely helps.', 'Poor perfusion under 60/min in spite of ventilation: compressions and epinephrine.'], src: ['rh-msdblock', 'rh-pbrady25'] },
  fit: { l: 'Healthy trained heart', clue: 'No symptoms, good pressure, sinus rhythm, here for something else.', fix: 'Leave the heart alone', steps: ['No drug, no pacing, no telemetry.', 'Ask once about fainting during exercise and family deaths.', 'Treat the reason for the visit.'], src: ['rh-brady18'] },
  wear: { l: 'Worn conduction system', clue: 'Older, fell without warning, wide escape, normal potassium, no new drug, no ischemia.', fix: 'Pads on and pace', steps: ['Atropine once, do not wait for it.', 'Skin pacing, then a wire.', 'Dopamine 5 to 20 mcg/kg/min or epinephrine 2 to 10 mcg/min as a bridge.'], src: ['rh-brady25', 'rh-brady18', 'rh-tcp'] },
};
export const CAUSE_IDS = Object.keys(CAUSE) as CauseId[];
export interface SlowPt { id: CauseId; who: string; story: string; v: { hr: number; sbp: number; dbp: number; spo2: number; rr: number; tempC: number }; extra: [string, string][]; spec: StripSpec; kg: number | null; options: CauseId[]; fixes: CauseId[]; unstable: boolean }
export function slowPatient(seed: number): SlowPt {
  const r = rng(seed * 57 + 11); const id = CAUSE_IDS[(seed * 4 + Math.floor(seed / 9)) % CAUSE_IDS.length];
  const j = (v: number, d: number) => between(r, v - d, v + d);
  const lab = (o: Partial<Lab>): Lab => ({ atrial: 78, pr: 170, grow: 0, ratio: 'all', wide: false, escape: 'junction', escRate: 42, ...o });
  let who = '', story = '', kg: number | null = null, unstable = true; let v = { hr: 40, sbp: 88, dbp: 50, spo2: 97, rr: 18, tempC: 36.8 }; let extra: [string, string][] = []; let spec: StripSpec;
  const man = pick(r, ['Man', 'Woman']);
  switch (id) {
    case 'hypoxia': { const y = between(r, 1, 6); kg = 8 + 2 * y; who = `Child, ${y} year${y === 1 ? '' : 's'}, ${kg} kg`; story = pick(r, ['Asthma attack for hours. Was loud, now silent and limp.', 'Bronchiolitis, tired for an hour, now hardly moves the chest.', 'Pulled from a pool one minute ago, weak gasps.']); v = { hr: j(48, 7), sbp: j(72, 6), dbp: 40, spo2: j(68, 7), rr: j(8, 3), tempC: 36.7 }; extra = [['Glucose', `${j(104, 12)} mg/dL`], ['Skin', 'gray at the lips and palms']]; spec = labStrip(lab({ atrial: v.hr })).spec; break; }
    case 'potassium': { const hr = j(36, 4); who = `${man}, ${between(r, 48, 76)}`; story = pick(r, ['On dialysis, missed two sessions. Weak legs since morning.', 'Kidney disease, takes spironolactone and lisinopril, vomiting for three days.']); v = { hr, sbp: j(84, 6), dbp: 48, spo2: 97, rr: j(22, 3), tempC: 36.6 }; extra = [['Glucose', `${j(128, 20)} mg/dL`], ['Potassium', 'sent, result in 40 min']]; spec = patternStrip('hyperk', { ...potassiumBeat(8.2), pAmp: 0 }, hr); break; }
    case 'drug': { const beta = r() < 0.5; const hr = j(38, 4); who = `${man}, ${between(r, 30, 80)}`; story = beta ? 'Confused. The pill box for this week is empty; metoprolol is on the list.' : 'Dizzy since the clinic doubled the diltiazem and added metoprolol last week.'; v = { hr, sbp: j(80, 6), dbp: 46, spo2: 98, rr: 16, tempC: 36.7 }; extra = [['Glucose', beta ? `${j(58, 5)} mg/dL (low)` : `${j(236, 20)} mg/dL (high)`], ['Potassium', '4.3 mmol/L']]; spec = labStrip(lab({ atrial: 60, ratio: 'none', escRate: hr })).spec; spec = { ...spec, events: spec.events.filter((e) => e.kind === 'V') }; break; }
    case 'inferior': { const l = lab({ atrial: j(74, 6), ratio: '2:1' }); const s = labStrip(l, 6000, patternBeat('stemi-inferior')); who = `${man}, ${between(r, 49, 78)}`; story = pick(r, ['Heavy feeling under the ribs and sweating for an hour.', 'Nausea, jaw ache and a cold sweat since lunch.']); v = { hr: s.vRate, sbp: j(86, 6), dbp: 52, spo2: 96, rr: 20, tempC: 36.5 }; extra = [['Glucose', `${j(142, 20)} mg/dL`], ['Potassium', '4.1 mmol/L']]; spec = s.spec; break; }
    case 'lyme': { const s = labStrip(lab({ atrial: j(76, 6), pr: 230, grow: 60, ratio: '3:2' })); who = `${man}, ${between(r, 19, 46)}`; story = pick(r, ['Dizzy at work. Camped in Connecticut in June and had a round, spreading rash.', 'Palpitations and dizzy spells. Works in the woods in Wisconsin, tick bite five weeks ago.']); v = { hr: s.vRate, sbp: j(108, 6), dbp: 66, spo2: 99, rr: 14, tempC: 37.4 }; extra = [['Glucose', `${j(94, 8)} mg/dL`], ['Potassium', '4.2 mmol/L']]; spec = s.spec; unstable = false; break; }
    case 'cold': { const hr = j(38, 4); who = `${man}, ${between(r, 44, 84)}`; story = pick(r, ['Found on the porch after a night at 2°C (36°F). Drowsy, stiff.', 'Lost on a hike in rain and wind for 14 hours. Slurred speech.']); v = { hr, sbp: j(92, 6), dbp: 58, spo2: 94, rr: 10, tempC: round(29.5 + r() * 1.5, 1) }; extra = [['Glucose', `${j(88, 10)} mg/dL`], ['Potassium', '4.0 mmol/L']]; spec = patternStrip('hypothermia', {}, hr); break; }
    case 'congenital': { const hr = j(56, 5); const s = labStrip(lab({ atrial: 140, ratio: 'none', escRate: hr })); kg = 3; who = 'Newborn, 2 days, 3 kg'; story = 'Slow heartbeat found at the first check. Feeds well, pink inside the mouth.'; v = { hr, sbp: 64, dbp: 38, spo2: 98, rr: 44, tempC: 36.9 }; extra = [['Glucose', '68 mg/dL'], ['Skin', 'warm, refill 2 s']]; spec = s.spec; unstable = false; break; }
    case 'fit': { const hr = j(44, 4); who = `${man}, ${between(r, 17, 34)}`; story = pick(r, ['Triathlete with a sprained ankle. The monitor alarm annoys everybody.', 'Competitive swimmer, here for stitches in the hand.']); v = { hr, sbp: j(116, 6), dbp: 68, spo2: 99, rr: 12, tempC: 36.6 }; extra = [['Glucose', '90 mg/dL'], ['Symptoms', 'none, ever']]; spec = labStrip(lab({ atrial: hr, pr: 190 })).spec; unstable = false; break; }
    default: { const hr = j(30, 4); const s = labStrip(lab({ atrial: j(82, 6), ratio: 'none', escape: 'ventricle', escRate: hr })); who = `${man}, ${between(r, 74, 91)}`; story = pick(r, ['Fell twice today without warning. Bruise on the forehead.', 'Slumped at dinner, woke at once, pale and tired since.']); v = { hr, sbp: j(84, 6), dbp: 44, spo2: 96, rr: 18, tempC: 36.6 }; extra = [['Glucose', `${j(112, 10)} mg/dL`], ['Potassium and troponin', 'normal; no new drugs']]; spec = s.spec; }
  }
  const mix = (first: CauseId) => shuffle(r, [first, ...shuffle(r, CAUSE_IDS.filter((x) => x !== first)).slice(0, 3)]);
  return { id, who, story, v, extra, spec, kg, options: mix(id), fixes: mix(id), unstable };
}

/* ───────── pacing through the skin (teaching model) ───────── */
export interface PaceIn { ma: number; rate: number; pads: 'front-back' | 'front-side'; thr: number; pump: boolean; escape: number }
export const paceThreshold = (thr: number, pads: PaceIn['pads']) => thr + (pads === 'front-side' ? 15 : 0);
export function pace(i: PaceIn, ms = 6000): { spec: StripSpec; capture: boolean; pulse: number; margin: number } {
  const thr = paceThreshold(i.thr, i.pads); const on = i.ma > 0; const capture = on && i.ma >= thr;
  const events: StripEvent[] = []; for (let a = 100; a < ms + 300; a += 760) events.push({ kind: 'P', t: a });
  const vv = 60000 / clamp(i.rate, 40, 140); const esc = clamp(i.escape, 15, 60);
  if (on) for (let t = 300; t < ms + 300; t += vv) events.push({ kind: 'V', t: Math.round(t / 40) * 40 + 2 /* so that the 2 ms spike meets a sample */, params: capture ? { ...PACED_BEAT, qt: Math.min(430, vv * 0.85) } : { qrsLobes: [], vSpike: 1, tAmp: 0, uAmp: 0, pAmp: 0, qrs: 20, qt: 60 } });
  if (!capture) for (let t = 620; t < ms + 300; t += 60000 / esc) events.push({ kind: 'V', t, params: { ...PVC_BEAT, qt: 480 } });
  return { spec: { base: makeBeat(), events }, capture, pulse: capture ? (i.pump ? Math.round(clamp(i.rate, 40, 140)) : 0) : esc, margin: i.ma - thr };
}
export function paceVerdict(p: ReturnType<typeof pace>, ma: number, felt: boolean, awake: boolean): { tone: 'ok' | 'warn' | 'stop' | 'info'; title: string; why: string } {
  if (ma === 0) return { tone: 'info', title: 'Pacer off: the escape rhythm carries the patient', why: 'Set the rate, then raise the current.' };
  if (!p.capture && ma >= 120) return { tone: 'stop', title: 'No capture at 120 mA', why: 'Move the pads to front and back, press them on dry skin, and treat acid, potassium and low oxygen.' };
  if (!p.capture) return { tone: 'warn', title: 'Spikes, but no capture', why: `Nothing follows the spikes. Go up by ${awake ? 10 : 20} mA at a time.` };
  if (!felt) return { tone: 'warn', title: 'Electrical capture. Is there a pulse?', why: 'Each spike has a wide QRS and a T wave. Now feel the femoral artery.' };
  if (p.pulse === 0) return { tone: 'stop', title: 'Electrical capture without a pulse', why: 'The heart fires but does not pump: this is pulseless electrical activity. Start CPR and look for the cause.' };
  if (p.margin < 5) return { tone: 'warn', title: 'Captured, with no reserve', why: 'A deep breath or sweat can lose it. Add 5 to 10 mA.' };
  if (p.margin > 14) return { tone: 'warn', title: 'Captured, with more current than needed', why: 'Extra current hurts. Come down to 5 to 10 mA above the point of capture.' };
  return { tone: 'ok', title: 'Safe pacing: spike, wide QRS, pulse, reserve', why: 'Keep it running, treat the pain (see Sedation), and get the transvenous wire.' };
}

/* ───────── ECG of the fainter ───────── */
export type FaintId = 'normal' | 'youngT' | 'early' | 'longqt' | 'wpw' | 'brugada' | 'hcm' | 'arvc' | 'ischemia' | 'third' | 'mobitz2';
export const FAINT: Record<FaintId, { l: string; danger: boolean; leads: Lead[]; sign: string; next: string; src: string[] }> = {
  normal: { l: 'Normal', danger: false, leads: [], sign: 'PR, QRS and QT are normal, V1 to V3 are clean, no block.', next: 'The story decides. A normal ECG does not cancel a red flag such as exertion.', src: ['rh-sync17'] },
  youngT: { l: 'Normal child, T down in V1 to V3', danger: false, leads: ['V1', 'V2', 'V3'], sign: 'Inverted T waves in V1 to V3 are normal at this age. They count toward ARVC only after 14.', next: 'Treat as normal and go by the story.', src: ['rh-arvc'] },
  early: { l: 'Early repolarization', danger: false, leads: ['V4', 'V5', 'II'], sign: 'A small notch at the end of the QRS with a rising ST and tall T, common in fit young people.', next: 'No action for a typical reflex faint. Look again if the family has sudden deaths.', src: ['rh-brugada', 'rh-sync18'] },
  longqt: { l: 'Long QT', danger: true, leads: ['II', 'V5'], sign: 'The T wave ends past the middle of the RR interval, and the QTc is over 500 ms.', next: 'Monitor, correct K and Mg, stop QT drugs, cardiology, ECG for the relatives.', src: ['rh-qt', 'rh-torsades'] },
  wpw: { l: 'Accessory pathway (WPW)', danger: true, leads: ['II', 'V4', 'I'], sign: 'PR under 120 ms and a slurred start of the QRS: the delta wave.', next: 'Cardiology before discharge. A faint with this ECG can mean very fast AF.', src: ['rh-sync18', 'rh-esctable'] },
  brugada: { l: 'Brugada type 1', danger: true, leads: ['V1', 'V2'], sign: 'Coved ST rise of 2 mm or more in V1 and V2 that runs down into an inverted T.', next: 'Admit to a monitor, treat any fever, avoid sodium-channel blockers, cardiology.', src: ['rh-brugada'] },
  hcm: { l: 'Hypertrophic cardiomyopathy', danger: true, leads: ['I', 'aVL', 'V5', 'V6'], sign: 'Tall voltage, deep narrow Q waves in the side leads, inverted T waves.', next: 'No exercise, echo, cardiology. Listen for a murmur that grows on standing.', src: ['rh-esctable', 'rh-sync18'] },
  arvc: { l: 'ARVC', danger: true, leads: ['V1', 'V2', 'V3'], sign: 'Inverted T in V1 to V3 over age 14 and a tiny extra wave after the QRS (epsilon).', next: 'No exercise, admit after a faint, echo and MRI by cardiology.', src: ['rh-arvc'] },
  ischemia: { l: 'Ischemia', danger: true, leads: ['II', 'III', 'aVF', 'aVL'], sign: 'ST rise in II, III and aVF with a mirror ST fall in aVL.', next: 'Treat as a heart attack now. The faint was a symptom.', src: ['rh-esctable'] },
  third: { l: 'Complete AV block', danger: true, leads: ['II', 'V1'], sign: 'P waves march through wide, slow QRS complexes with no link.', next: 'Pads on, monitored bed, pacemaker.', src: ['rh-brady18', 'rh-esctable'] },
  mobitz2: { l: 'Mobitz II', danger: true, leads: ['II', 'V1'], sign: 'A P wave is dropped while the PR of the other beats stays the same; the QRS is wide.', next: 'Pads on, monitored bed, pacemaker.', src: ['rh-brady18', 'rh-esctable'] },
};
export const FAINT_IDS = Object.keys(FAINT) as FaintId[];
export interface FaintPt { id: FaintId; who: string; story: string; spec: StripSpec; m: { rate: number; pr: number | null; qrs: number; qt: number; qtcB: number; qtcF: number }; options: FaintId[] }
export function faintPatient(seed: number): FaintPt {
  const r = rng(seed * 83 + 5); const id = FAINT_IDS[(seed * 7 + Math.floor(seed / 11) * 3) % FAINT_IDS.length];
  const sex = pick(r, ['male', 'female']); let age = between(r, 18, 60); let story = ''; let spec: StripSpec; let rate = between(r, 62, 80); let beat: BeatParams;
  const simple = (p: PatternId, over: Partial<BeatParams> = {}) => { beat = patternBeat(p, over); spec = patternStrip(p, over, rate); };
  beat = makeBeat(); spec = patternStrip('normal');
  switch (id) {
    case 'normal': story = pick(r, ['Fainted during a blood draw. Sick and sweaty first.', 'Stood in line in the heat, gray vision, then woke on the floor.']); simple('normal', { qt: Math.round(qtForRR(410, 60000 / rate)) }); break;
    case 'youngT': age = between(r, 6, 11); rate = between(r, 82, 96); story = 'Fainted in church after standing for 20 minutes. Pale and sick first.'; simple('normal', { pr: 130, qrs: 76, qt: Math.round(qtForRR(405, 60000 / rate)), local: { V1: [{ w: 'st', s: 0.3, p: 0.65, e: 1, amp: -0.32, dir: [0, 0, 1] }], V2: [{ w: 'st', s: 0.3, p: 0.65, e: 1, amp: -0.62, dir: [0, 0, 1] }], V3: [{ w: 'st', s: 0.3, p: 0.65, e: 1, amp: -0.7, dir: [0, 0, 1] }] } }); break;
    case 'early': age = between(r, 18, 29); rate = between(r, 54, 62); story = 'Fainted on seeing a friend’s cut. Runs every day without trouble.'; simple('early-repol'); break;
    case 'longqt': age = between(r, 11, 24); rate = between(r, 60, 68); story = pick(r, ['Collapsed when the phone rang at night.', 'Went limp in the swimming pool, pulled out by a friend.']); simple('long-qt', { qt: between(r, 515, 555) }); break;
    case 'wpw': age = between(r, 14, 30); story = 'Heart raced, then black. Woke after a few seconds.'; simple('wpw'); break;
    case 'brugada': age = between(r, 28, 48); story = pick(r, ['Found on the bedroom floor, fever of 39°C since evening.', 'Fainted at rest after dinner. A brother died asleep at 34.']); simple('brugada'); break;
    case 'hcm': age = between(r, 13, 26); story = 'Dropped while sprinting to the goal. No warning.'; simple('hcm'); break;
    case 'arvc': age = between(r, 19, 36); story = 'Fainted on the last climb of a bike race.'; simple('arvc'); break;
    case 'ischemia': age = between(r, 48, 76); story = 'Fainted at breakfast, sweaty, belly feels heavy.'; simple('stemi-inferior'); break;
    case 'third': case 'mobitz2': {
      age = between(r, 68, 88); story = pick(r, ['Dropped in the kitchen without warning, bruise on the chin.', 'Third fall this week. “I just go down.”']);
      const l: Lab = id === 'third' ? { atrial: 84, pr: 170, grow: 0, ratio: 'none', wide: false, escape: 'ventricle', escRate: between(r, 32, 38) } : { atrial: 92, pr: 170, grow: 0, ratio: '3:2', wide: true, escape: 'junction', escRate: 40 };
      const s = labStrip(l, 2600); spec = s.spec; rate = s.vRate;
      const rr = 60000 / Math.max(20, rate); const qt = Math.round(id === 'third' ? qtForRR(430, rr) : qtForRR(415, 60000 / 92) + 30);
      return { id, who: `${age}-year-old, ${sex}`, story, spec, m: { rate, pr: id === 'third' ? null : 170, qrs: id === 'third' ? 160 : 140, qt, qtcB: Math.round(qtcBazett(qt, rr)), qtcF: Math.round(qtcFridericia(qt, rr)) }, options: faintOptions(r, id) };
    }
  }
  const rr = 60000 / rate;
  return { id, who: `${age}-year-old, ${sex}`, story, spec, m: { rate, pr: beat.pr, qrs: beat.qrs, qt: Math.round(beat.qt), qtcB: Math.round(qtcBazett(beat.qt, rr)), qtcF: Math.round(qtcFridericia(beat.qt, rr)) }, options: faintOptions(r, id) };
}
function faintOptions(r: () => number, id: FaintId) { return shuffle(r, [id, ...shuffle(r, FAINT_IDS.filter((x) => x !== id)).slice(0, 3)]); }

/* ───────── Canadian Syncope Risk Score ───────── */
export interface Csrs { setting: boolean; heart: boolean; sbpLow: number; sbpHigh: number; trop: boolean; axis: number; qrs: number; qtc: number; dx: 'vasovagal' | 'cardiac' | 'neither' }
export function csrs(i: Csrs) {
  const items: { l: string; p: number }[] = [
    { l: 'Heat, standing, fear or pain set it off', p: i.setting ? -1 : 0 },
    { l: 'Heart disease', p: i.heart ? 1 : 0 },
    { l: 'Any systolic under 90 or over 180', p: i.sbpLow < 90 || i.sbpHigh > 180 ? 2 : 0 },
    { l: 'Troponin above the 99th percentile', p: i.trop ? 2 : 0 },
    { l: 'QRS axis under -30 or over 100 degrees', p: i.axis < -30 || i.axis > 100 ? 1 : 0 },
    { l: 'QRS over 130 ms', p: i.qrs > 130 ? 1 : 0 },
    { l: 'QTc over 480 ms', p: i.qtc > 480 ? 2 : 0 },
    { l: i.dx === 'cardiac' ? 'Your diagnosis: cardiac' : i.dx === 'vasovagal' ? 'Your diagnosis: vasovagal' : 'Your diagnosis: neither', p: i.dx === 'cardiac' ? 2 : i.dx === 'vasovagal' ? -2 : 0 },
  ];
  return { score: items.reduce((a, b) => a + b.p, 0), items };
}
export const CSRS_BANDS = [
  { l: 'very low', from: -3, to: -2, risk: 0.2, h: 150, act: 'Home. Teach the warning signs.' },
  { l: 'low', from: -1, to: 0, risk: 0.7, h: 120, act: 'Home after about 2 hours on the monitor.' },
  { l: 'medium', from: 1, to: 3, risk: 8, h: 45, act: 'About 6 hours on the monitor, then decide together. A 15-day monitor for selected patients.' },
  { l: 'high', from: 4, to: 5, risk: 19, h: 22, act: 'Consider a short admission. If the patient leaves, a 15-day monitor.' },
  { l: 'very high', from: 6, to: 11, risk: 51, h: 0, act: 'Admit to a monitored bed.' },
] as const;
export const csrsBand = (s: number) => CSRS_BANDS.find((b) => s <= b.to) ?? CSRS_BANDS[4];

/* ───────── Sheldon score ───────── */
export type SheldonId = 'tongue' | 'deja' | 'stress' | 'head' | 'jerk' | 'after' | 'light' | 'sweat' | 'stand';
export const SHELDON: { id: SheldonId; l: string; p: number; when: 'before' | 'during' | 'after'; say: string[] }[] = [
  { id: 'deja', l: 'Déjà vu or a strange familiar feeling', p: 1, when: 'before', say: ['“I felt as if I had lived that moment before.”'] },
  { id: 'stress', l: 'Came with emotional stress', p: 1, when: 'before', say: ['“We were in the middle of a bad argument.”', '“She had just heard awful news.”'] },
  { id: 'light', l: 'Lightheaded spells', p: -2, when: 'before', say: ['“I get lightheaded a lot, and then it went gray.”'] },
  { id: 'sweat', l: 'Sweating before it', p: -2, when: 'before', say: ['“Cold sweat ran down my back first.”'] },
  { id: 'stand', l: 'Long sitting or standing', p: -2, when: 'before', say: ['“We had stood at the parade for an hour.”'] },
  { id: 'head', l: 'Head turned to one side', p: 1, when: 'during', say: ['“The head pulled hard to the left.”'] },
  { id: 'jerk', l: 'Jerking, posturing, unresponsive or no memory of it', p: 1, when: 'during', say: ['“The arms jerked.”', '“He went stiff and did not answer.”'] },
  { id: 'tongue', l: 'Bitten tongue', p: 2, when: 'after', say: ['The side of the tongue is torn.'] },
  { id: 'after', l: 'Confused afterward', p: 1, when: 'after', say: ['“She did not know where she was for 15 minutes.”'] },
];
export const sheldon = (on: readonly SheldonId[]) => SHELDON.reduce((a, s) => a + (on.includes(s.id) ? s.p : 0), 0);
export interface Witness { truth: 'seizure' | 'faint'; on: SheldonId[]; lines: { when: 'before' | 'during' | 'after'; t: string; id: SheldonId | null }[]; score: number; who: string }
export function witness(seed: number): Witness {
  const r = rng(seed * 131 + 3); const truth = r() < 0.5 ? 'seizure' : 'faint'; const on: SheldonId[] = [];
  if (truth === 'seizure') { on.push(...shuffle(r, ['tongue', 'after', 'jerk', 'head', 'deja'] as SheldonId[]).slice(0, 3)); if (r() < 0.3) on.push('light'); }
  else { on.push(...shuffle(r, ['light', 'sweat', 'stand'] as SheldonId[]).slice(0, 2)); if (r() < 0.65) on.push('jerk'); if (r() < 0.3) on.push('stress'); }
  if (truth === 'seizure' && sheldon(on) < 1) on.splice(on.indexOf('light'), 1);
  const lines: Witness['lines'] = SHELDON.filter((s) => on.includes(s.id)).map((s) => ({ when: s.when, t: pick(r, s.say), id: s.id }));
  lines.push(truth === 'seizure' ? { when: 'during', t: `“It went on for ${between(r, 60, 100)} seconds.”`, id: null } : { when: 'during', t: `“Out for ${between(r, 8, 25)} seconds, no more.”`, id: null });
  if (r() < 0.6) lines.push({ when: 'after', t: 'The trousers are wet.', id: null });
  if (truth === 'faint') lines.push({ when: 'after', t: '“He knew us at once.”', id: null });
  return { truth, on, lines, score: sheldon(on), who: `${pick(r, ['Teacher', 'Student', 'Bus driver', 'Chef', 'Retired nurse', 'Farm worker'])}, ${between(r, 16, 72)}` };
}

const L0: Lab = { atrial: 80, pr: 180, grow: 80, ratio: '4:3', wide: false, escape: 'junction', escRate: 40 };
export const TESTS: SelfTest[] = [
  // 520 / sqrt(0.94) = 520 / 0.96954 = 536.3 ; 520 / cbrt(0.94) = 520 / 0.97959 = 530.8
  ['RH QTc Bazett 520 at RR 940', qtcBazett(520, 940), 536.3, 0.2],
  ['RH QTc Fridericia 520 at RR 940', qtcFridericia(520, 940), 530.8, 0.2],
  // heart disease 1 + QRS 1 + cardiac diagnosis 2 = 4
  ['RH CSRS heart failure case', csrs({ setting: false, heart: true, sbpLow: 132, sbpHigh: 132, trop: false, axis: 20, qrs: 142, qtc: 440, dx: 'cardiac' }).score, 4, 0],
  // setting -1 + heart 1 + axis 1 + vasovagal -2 = -1
  ['RH CSRS pharmacy case', csrs({ setting: true, heart: true, sbpLow: 128, sbpHigh: 128, trop: false, axis: -42, qrs: 104, qtc: 432, dx: 'vasovagal' }).score, -1, 0],
  // largest possible: 1 + 2 + 2 + 1 + 1 + 2 + 2 = 11
  ['RH CSRS maximum', csrs({ setting: false, heart: true, sbpLow: 80, sbpHigh: 190, trop: true, axis: 120, qrs: 150, qtc: 500, dx: 'cardiac' }).score, 11, 0],
  ['RH Sheldon tongue + jerk + sweat', sheldon(['tongue', 'jerk', 'sweat']), 1, 0],
  ['RH Sheldon faint with jerks', sheldon(['jerk', 'light', 'stand']), -3, 0],
  ['RH child epinephrine 14 kg', childEpi(14), 0.14, 1e-9],
  ['RH child atropine 3 kg hits the minimum', childAtropine(3), 0.1, 1e-9],
  ['RH child atropine 40 kg hits the maximum', childAtropine(40), 0.5, 1e-9],
  ['RH child calcium gluconate 14 kg', childCalcium(14), 7, 1e-9],
  // Wenckebach third beat: 180 + 80 + 40 = 300
  ['RH Wenckebach third PR', labPr(L0, 2), 300, 1e-9],
  // 4:3 at 80 atrial = 60 ventricular
  ['RH ventricular rate 4:3', labStrip(L0).vRate, 60, 0],
];

import { rng } from '@/lib/skin';
import type { SelfTest } from './types';

// Head: headache, dizziness, stroke, seizure. Pure math and generators, no React.
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k + 1e-9) / k; };
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];

/* ───────── headache: bleed under the arachnoid ───────── */
/** Perry 2011: 240 SAH, 92.9% found overall, 121 of 121 found within 6 h. The rest is arithmetic. */
export const CT_LATE = (240 * 0.929 - 121) / (240 - 121);
export const ctSens = (h: number) => (h <= 6 ? 1 : CT_LATE);
export const OTTAWA = [
  { id: 'age', l: 'Age 40 or over' }, { id: 'neck', l: 'Neck pain or stiffness' }, { id: 'loc', l: 'Witnessed loss of consciousness' },
  { id: 'exert', l: 'Began during exertion' }, { id: 'thunder', l: 'Thunderclap: peak at once' }, { id: 'flex', l: 'Cannot flex the neck fully on exam' },
] as const;
export interface SahIn { hours: number; scanner: boolean; reader: boolean; deficit: boolean; age: number; peak1h: boolean; flags: string[] }
export type SahPlan = { step: 'no-ct' | 'ct-enough' | 'ct-then-more'; title: string; why: string[] };
export function sahPlan(i: SahIn): SahPlan {
  const why: string[] = [];
  const ruleFits = i.age > 15 && i.peak1h && !i.deficit;
  const n = new Set(i.flags).size + (i.age >= 40 && !i.flags.includes('age') ? 1 : 0);
  if (ruleFits && n === 0) return { step: 'no-ct', title: 'Ottawa rule negative: no scan needed for this question', why: ['None of the six items is present, in an alert patient over 15 whose headache peaked within 1 hour.', 'The rule only answers "is this a subarachnoid bleed?". Think about the other causes before discharge.'] };
  if (ruleFits) why.push(`${n} Ottawa item${n === 1 ? '' : 's'} present: scan. A positive rule does not mean a bleed; about 6 of 7 people without one are positive too.`);
  else why.push(i.deficit ? 'A new deficit means the Ottawa rule does not apply: scan.' : i.age <= 15 ? 'The rule was not made for age 15 or under: decide on the story and exam.' : 'The headache took more than 1 hour to peak, so the rule and the 6-hour CT data do not apply.');
  const good = i.hours <= 6 && i.scanner && i.reader && !i.deficit && i.peak1h && i.age > 15;
  if (good) return { step: 'ct-enough', title: 'If this CT is normal, a subarachnoid bleed is ruled out', why: [...why, 'Within 6 hours, on a third-generation or newer scanner, read by a qualified radiologist: 121 of 121 bleeds were seen (95% CI 97 to 100%).'] };
  if (i.hours > 6) why.push(`At ${i.hours} hours blood has started to thin out: beyond 6 hours CT found about ${round(CT_LATE * 100)}% of bleeds.`);
  if (!i.scanner) why.push('An older scanner is outside the 6-hour data.');
  if (!i.reader) why.push('The 6-hour result rests on a qualified radiologist reading the film.');
  if (i.deficit) why.push('With a deficit, a normal CT does not close the question.');
  return { step: 'ct-then-more', title: 'CT first. If normal, go on to lumbar puncture or CT angiogram', why };
}
/** Perry 2015: no xanthochromia and fewer than 2000 x10^6/L red cells excludes aneurysmal bleed. */
export function lpRead(rbc: number, xantho: boolean) {
  if (xantho) return { ok: false, t: 'Xanthochromia: treat as a bleed until an angiogram says otherwise' };
  if (rbc >= 2000) return { ok: false, t: 'Too many red cells to call it a traumatic tap: get a CT angiogram' };
  return { ok: true, t: 'No aneurysmal bleed: under 2,000 red cells and no xanthochromia' };
}
export interface Story { t: string; danger: boolean; dx: string; test: string; why: string; tests: string[] }
const S = (t: string, danger: boolean, dx: string, test: string, why: string, others: string[]): Story => ({ t, danger, dx, test, why, tests: [test, ...others] });
const STORIES: ((r: () => number) => Story)[] = [
  (r) => S(`A ${41 + Math.floor(r() * 25)}-year-old: worst headache ever, full force in seconds while ${pick(r, ['lifting a box', 'running', 'having sex'])}, ${2 + Math.floor(r() * 3)} hours ago. Exam normal, neck stiff.`, true, 'Subarachnoid bleed', 'Head CT without contrast now', 'Thunderclap, exertion and a stiff neck are three Ottawa items. Within 6 hours a normal CT settles it.', ['MRI next week', 'ESR and CRP']),
  (r) => S(`A ${68 + Math.floor(r() * 14)}-year-old with a new headache at the temple for ${2 + Math.floor(r() * 4)} weeks. The jaw aches on chewing and the scalp hurts on combing. One eye went dim for a minute today.`, true, 'Giant cell arteritis', 'ESR, CRP and steroids today', 'New headache over 50, jaw pain and visual loss: start steroids first, biopsy within 2 weeks.', ['Lumbar puncture', 'Head CT, then home']),
  (r) => S(`A ${22 + Math.floor(r() * 15)}-year-old, ${pick(r, ['10 days after giving birth', 'on a combined pill', 'with active bowel inflammation'])}: headache growing for ${4 + Math.floor(r() * 6)} days, worse lying down, one seizure this morning.`, true, 'Clot in a brain vein', 'MR or CT venogram', 'A clot-prone state plus growing headache and seizure. A plain CT can be normal.', ['Plain CT alone', 'Greater occipital nerve block']),
  (r) => S(`A ${19 + Math.floor(r() * 20)}-year-old with fever 39.4 °C (102.9 °F), headache since morning, sore neck and light sensitivity. ${pick(r, ['Purple spots on both shins, darker than the surrounding skin.', 'Slow to answer.'])}`, true, 'Meningitis', 'Blood cultures and antibiotics now, then lumbar puncture', 'Fever with a stiff neck: antibiotics do not wait for the scan or the needle.', ['Metoclopramide and wait', 'MRI tomorrow']),
  (r) => S(`Three people from one house, all with dull headache and nausea since ${pick(r, ['a storm cut the power', 'the furnace came on'])}. All feel better in the waiting room. SpO2 99%.`, true, 'Carbon monoxide', 'Blood gas with carboxyhemoglobin', 'Shared symptoms that clear outdoors. A two-wavelength oximeter reads carboxyhemoglobin as oxygen.', ['Trust the SpO2 of 99%', 'Head CT for all three']),
  (r) => S(`A ${58 + Math.floor(r() * 18)}-year-old in a dark cinema: headache over one brow, vomiting, halos around lights. That eye is red, the pupil mid-sized and fixed.`, true, 'Acute angle-closure glaucoma', 'Eye pressure', 'Red eye, hazy cornea and a fixed mid-sized pupil: the headache is an eye emergency.', ['Head CT', 'Lumbar puncture']),
  (r) => S(`A ${26 + Math.floor(r() * 14)}-year-old at ${29 + Math.floor(r() * 8)} weeks of pregnancy: steady headache since yesterday, sparkling spots, BP ${162 + Math.floor(r() * 14)}/${104 + Math.floor(r() * 8)}.`, true, 'Severe preeclampsia', 'Treat the pressure, platelets, liver tests, call obstetrics', 'From 20 weeks to 6 weeks after birth, take the pressure before you say migraine.', ['Sumatriptan', 'Ketorolac and discharge']),
  (r) => S(`A ${33 + Math.floor(r() * 14)}-year-old, 2 days after ${pick(r, ['a neck twist at yoga', 'a minor car crash'])}: pain in the neck and behind one eye. That pupil is smaller and the lid droops.`, true, 'Carotid artery dissection', 'CT angiogram of head and neck today', 'A painful new Horner syndrome is a carotid tear until proven otherwise.', ['Plain neck film', 'Muscle relaxant and review']),
  (r) => S(`A ${7 + Math.floor(r() * 5)}-year-old: morning headache with vomiting for ${2 + Math.floor(r() * 3)} weeks, now clumsy, walks with feet wide apart.`, true, 'Tumor in the back of the skull', 'MRI today (CT if not available)', 'Abnormal gait is an abnormal neurologic exam: the strongest reason to scan a child.', ['Ibuprofen and school note', 'Sinus film']),
  (r) => S(`A ${23 + Math.floor(r() * 15)}-year-old with a pulsing one-sided headache for ${8 + Math.floor(r() * 20)} hours, nausea, wants the dark. The same attack comes ${1 + Math.floor(r() * 2)} times a month for years. Exam normal.`, false, 'Migraine', 'No test: treat', 'A known pattern, slow rise and normal exam.', ['Head CT to be safe', 'Lumbar puncture']),
  (r) => S(`A ${9 + Math.floor(r() * 6)}-year-old: forehead headache on both sides for 4 hours, pale, vomited once, better after a nap last time. Mother has migraine. Walks heel to toe, sharp optic discs.`, false, 'Migraine in a child', 'No test: treat', 'Children have shorter attacks, often on both sides. A normal exam with a family history needs no scan.', ['Head CT', 'Lumbar puncture']),
  (r) => S(`A ${30 + Math.floor(r() * 25)}-year-old: a tight band around the head since a long work day, no nausea, light is fine. Exam normal, BP 128/78.`, false, 'Tension-type headache', 'No test: treat', 'Pressing, mild, on both sides, no nausea, no red flag.', ['MRI', 'Head CT']),
];
export function headacheStory(seed: number): Story & { order: string[] } {
  const r = rng(seed * 7 + 3); const s = STORIES[(seed * 5 + Math.floor(seed / STORIES.length)) % STORIES.length](r);
  const order = s.tests.map((x) => ({ x, k: r() })).sort((a, b) => a.k - b.k).map((o) => o.x);
  return { ...s, order };
}
export const STORY_COUNT = STORIES.length;

/* ───────── migraine doses ───────── */
export interface MigIn { age: number; kg: number; pregWeeks: number; heart: boolean; kidneyGut: boolean }
export interface MigLine { drug: string; dose: string; how: string; state: 'give' | 'option' | 'avoid'; why: string }
export const ketorolacIv = (age: number, kg: number) => (age < 18 ? Math.min(30, round(0.5 * kg, 1)) : age >= 65 || kg < 50 ? 15 : 30);
export const childD2 = (kg: number) => Math.min(10, round(0.15 * kg, 1));
export function migraineLines(i: MigIn): MigLine[] {
  const preg = i.age >= 12 && i.age <= 55 && i.pregWeeks > 0; const child = i.age < 18; const out: MigLine[] = [];
  const L = (state: MigLine['state'], drug: string, dose: string, how: string, why: string) => out.push({ state, drug, dose, how, why });
  if (preg) {
    L('give', 'Acetaminophen', child ? `${Math.min(1000, round(15 * i.kg))} mg` : '1,000 mg', 'by mouth', 'First drug in pregnancy.');
    L('give', 'Metoclopramide', `${child ? childD2(i.kg) : 10} mg`, 'IV over 15 to 30 min', 'Treats pain and nausea; the usual choice in pregnancy.');
    L('avoid', 'Ketorolac and other NSAIDs', '', '', i.pregWeeks >= 30 ? 'From about 30 weeks they can close the ductus.' : i.pregWeeks >= 20 ? 'From about 20 weeks they can reduce amniotic fluid.' : 'Labels advise against ketorolac when trying to conceive; pick another drug.');
    L('avoid', 'Valproate and dihydroergotamine', '', '', 'Valproate harms the fetus; ergots constrict the uterine vessels.');
  } else if (child) {
    L('give', 'Ibuprofen', `${Math.min(600, round(10 * i.kg))} mg`, 'by mouth, early', '10 mg/kg, maximum 600 mg. If a full dose at home has failed, go to an IV drug.');
    L('give', 'Prochlorperazine', `${childD2(i.kg)} mg`, 'IV, 1 mg/min', '0.15 mg/kg, maximum 10 mg. Worked in 85% of children at 1 hour, ketorolac in 55%.');
    L('option', 'Metoclopramide', `${childD2(i.kg)} mg`, 'IV over 15 to 30 min', '0.15 mg/kg, maximum 10 mg. Use instead of, not with, prochlorperazine.');
    if (i.kidneyGut) L('avoid', 'Ketorolac', '', '', 'Kidney disease, bleeding or ulcer.');
    else L('option', 'Ketorolac', `${ketorolacIv(i.age, i.kg)} mg`, 'IV push', '0.5 mg/kg, maximum 30 mg. Not labelled under 17. Not on top of ibuprofen.');
    L(i.age >= 6 && !i.heart ? 'option' : 'avoid', 'Triptan', '', i.age >= 12 ? 'rizatriptan tablet; nasal zolmitriptan or almotriptan from 12' : i.age >= 6 ? 'rizatriptan tablet, 6 to 17 years' : 'none under 6 years', i.heart ? 'Narrows arteries: not with heart or stroke disease.' : 'Works early in the attack, best within 2 hours.');
  } else {
    L('give', 'Prochlorperazine', '10 mg', 'IV, slowly', 'Must offer (2025). With diphenhydramine 25 mg in the trial, to prevent restlessness.');
    L('give', 'Greater occipital nerve block', '', 'local anesthetic at the back of the head', 'Must offer (2025). No drug interactions; useful when drugs are barred.');
    L('option', 'Metoclopramide', '10 mg', 'IV over 15 to 30 min', '20 or 40 mg worked no better. Instead of prochlorperazine.');
    if (i.kidneyGut || i.heart) L('avoid', 'Ketorolac', '', '', i.kidneyGut ? 'Kidney disease, bleeding or ulcer.' : 'NSAIDs raise the risk of heart attack and stroke.');
    else L('option', 'Ketorolac', `${ketorolacIv(i.age, i.kg)} mg`, 'IV push', i.age >= 65 || i.kg < 50 ? '15 mg from age 65 or under 50 kg.' : '30 mg once; 15 mg from age 65 or under 50 kg.');
    L(i.heart || i.age >= 65 ? 'avoid' : 'option', 'Sumatriptan', i.heart || i.age >= 65 ? '' : '6 mg', i.heart || i.age >= 65 ? '' : 'under the skin, once; maximum 12 mg in 24 h', i.heart ? 'Narrows coronary and brain arteries.' : i.age >= 65 ? 'Hidden coronary disease is more likely at this age: choose another drug.' : 'Not within 24 h of an ergot or another triptan.');
    L('option', 'Dexamethasone', 'one dose', 'IV before discharge', 'Does not stop today’s pain. Prevents return within 72 h in 1 of 9.');
  }
  L('avoid', 'Opioids', '', '', 'Hydromorphone gave lasting relief in 31%, prochlorperazine in 60%.');
  return out;
}

/* ───────── dizziness ───────── */
export type HintsKind = 'neuritis' | 'cerebellar' | 'pontine' | 'aica' | 'bppv' | 'nonyst';
export interface HintsPt { kind: HintsKind; side: -1 | 1; story: string; impulse: 'normal' | 'abnormal'; nyst: 'fixed' | 'changes' | 'vertical' | 'none'; skew: boolean; hearing: boolean; gait: string; applies: boolean; answer: 'peripheral' | 'central' | 'na'; why: string }
/** side = the ear or hemisphere affected, in face-on screen terms: -1 the patient's right (screen left), +1 the patient's left. */
export function hintsPt(seed: number): HintsPt {
  const r = rng(seed * 13 + 5); const kinds: HintsKind[] = ['neuritis', 'pontine', 'aica', 'cerebellar', 'neuritis', 'nonyst', 'bppv', 'cerebellar'];
  const kind = kinds[(seed * 3) % kinds.length]; const side: -1 | 1 = r() < 0.5 ? -1 : 1; const age = 32 + Math.floor(r() * 45); const h = 6 + Math.floor(r() * 30);
  const s = side < 0 ? 'right' : 'left';
  const con = `${age}-year-old, spinning without a break for ${h} hours, vomiting, worse with any head movement.`;
  if (kind === 'neuritis') return { kind, side, story: `${con} ${pick(r, ['A cold last week.', 'No other symptoms.'])}`, impulse: 'abnormal', nyst: 'fixed', skew: false, hearing: false, gait: 'Unsteady but walks alone', applies: true, answer: 'peripheral', why: `Catch-up jump when the head turns to the ${s}, nystagmus that always beats to the ${side < 0 ? 'left' : 'right'}, eyes level, hearing equal: ${s} vestibular neuritis. All four must be benign.` };
  if (kind === 'cerebellar') return { kind, side, story: `${con} ${pick(r, ['High blood pressure and diabetes.', 'Neck pain since yesterday.'])}`, impulse: 'normal', nyst: r() < 0.6 ? 'changes' : 'fixed', skew: false, hearing: false, gait: 'Cannot stand without help', applies: true, answer: 'central', why: 'The head impulse is NORMAL in a patient who is spinning right now: the ear works, so the problem is in the brain. Cerebellar stroke.' };
  if (kind === 'pontine') return { kind, side, story: `${con} Sees double.`, impulse: 'normal', nyst: 'vertical', skew: true, hearing: false, gait: 'Falls to one side', applies: true, answer: 'central', why: 'Vertical nystagmus and a vertical jump when the cover changes eyes (skew): brainstem.' };
  if (kind === 'aica') return { kind, side, story: `${con} Smoker with atrial fibrillation.`, impulse: 'abnormal', nyst: 'fixed', skew: false, hearing: true, gait: 'Unsteady, veers', applies: true, answer: 'central', why: `Impulse and nystagmus look like the ear, but hearing on the ${s} went at the same time. The artery that feeds the inner ear leaves the basilar system: treat as stroke. This is the "plus" in HINTS plus.` };
  if (kind === 'bppv') return { kind, side, story: `${age}-year-old: spins for 20 seconds on rolling over in bed, fine in between. Sitting still now, no dizziness.`, impulse: 'normal', nyst: 'none', skew: false, hearing: false, gait: 'Walks normally', applies: false, answer: 'na', why: 'The exam does not apply. In a patient without ongoing dizziness a normal impulse is simply normal, and HINTS would wrongly call it a stroke. Do a Dix-Hallpike.' };
  return { kind, side, story: `${age}-year-old, unsteady for ${h} hours with vomiting. ${pick(r, ['Atrial fibrillation, stopped the anticoagulant.', 'Diabetes, headache at the back.'])}`, impulse: 'normal', nyst: 'none', skew: false, hearing: false, gait: 'Cannot sit up without support', applies: false, answer: 'na', why: 'No nystagmus, so HINTS does not apply. Use the gait: unable to sit or stand unaided points to the cerebellum. MRI and stroke team.' };
}
/** Horizontal or vertical eye drift and beat. gaze -1 screen left, 0 middle, 1 screen right. Returns offset in units of -1..1. */
export function eyeOffset(t: number, p: Pick<HintsPt, 'nyst' | 'side'>, gaze: number) {
  const saw = (f: number) => { const u = (t * f) % 1; return u < 0.8 ? -u / 0.8 : -1 + (u - 0.8) / 0.2; }; // slow drift one way, quick return
  if (p.nyst === 'none') return { x: 0, y: 0 };
  if (p.nyst === 'vertical') return { x: 0, y: -(saw(2) + 0.5) * 0.7 };
  if (p.nyst === 'changes') { if (gaze === 0) return { x: (saw(1.6) + 0.5) * 0.25, y: 0 }; return { x: gaze * (saw(2.2) + 0.5) * 0.7, y: 0 }; }
  const beat = -p.side; const amp = gaze === beat ? 0.95 : gaze === 0 ? 0.65 : 0.45; // Alexander's law
  return { x: beat * (saw(2.2) + 0.5) * amp, y: 0 };
}
export type Syndrome = 'triggered' | 'episodic' | 'acute';
export function timing(cont: boolean, trigger: boolean, minutes: number): { s: Syndrome; title: string; likely: string[]; danger: string[]; exam: string } {
  if (cont) return { s: 'acute', title: 'Acute vestibular syndrome', likely: ['Vestibular neuritis', 'Labyrinthitis if hearing is lost with ear infection'], danger: ['Stroke of the cerebellum or brainstem'], exam: 'Nystagmus present and you are trained: HINTS plus. No nystagmus: gait. MRI if central or unclear.' };
  if (trigger) return { s: 'triggered', title: 'Triggered episodic', likely: [minutes <= 1 ? 'Benign paroxysmal positional vertigo' : 'Drop in blood pressure on standing', 'Drugs, dehydration'], danger: ['Bleeding or sepsis behind an orthostatic drop', 'Rare mass in the back of the skull if the nystagmus is atypical'], exam: 'Dix-Hallpike both sides; then roll test. Lying and standing blood pressure.' };
  return { s: 'episodic', title: 'Spontaneous episodic', likely: ['Vestibular migraine', minutes >= 20 ? 'Ménière disease if hearing fluctuates' : 'Panic, reflex faint'], danger: ['TIA of the posterior circulation', 'Arrhythmia'], exam: 'Exam is often normal now: the story decides. New spells with vessel risks: CT or MR angiogram as for a TIA. ECG.' };
}
/** Posterior canal particles: angle along the canal (0 = resting near the cupula side at the bottom, 1 = out in the utricle) after each step. */
export const EPLEY = [
  { k: 'Sit, head turned 45° to the bad side', turn: 45, tilt: 0, at: 0, note: 'Loose crystals rest at the lowest point of the posterior canal, next to its sensor.' },
  { k: 'Lie back, head hanging 20°, still turned to the bad side', turn: 45, tilt: 110, at: 0.3, note: 'This is the Dix-Hallpike test. Crystals slide away from the sensor: spinning starts after a few seconds, fades within a minute.' },
  { k: 'Turn the head 90° to the good side', turn: -45, tilt: 110, at: 0.55, note: 'The head stays low. Crystals move on over the top of the canal.' },
  { k: 'Roll the body onto the good side, nose to the floor', turn: -135, tilt: 110, at: 0.8, note: 'Crystals reach the shared exit of the canal.' },
  { k: 'Sit up sideways, chin down', turn: -45, tilt: 0, at: 1, note: 'Crystals drop into the utricle, where they do no harm.' },
] as const;
/** Slow-phase strength of positional nystagmus, seconds after reaching the position: latency, burst, fade. */
export const hallpikeBurst = (t: number) => (t < 3 ? 0 : t < 8 ? (t - 3) / 5 : Math.max(0, 1 - (t - 8) / 22));

/* ───────── stroke ───────── */
export type Side = 'left' | 'right';
export type Terr = 'mca' | 'aca' | 'pca' | 'lacune' | 'cerebellum' | 'medulla' | 'midbrain';
export const other = (s: Side): Side => (s === 'left' ? 'right' : 'left');
export const TERR: Record<Terr, { name: string; vessel: string }> = {
  mca: { name: 'Middle cerebral artery', vessel: 'MCA' }, aca: { name: 'Anterior cerebral artery', vessel: 'ACA' }, pca: { name: 'Posterior cerebral artery', vessel: 'PCA' }, lacune: { name: 'Small deep artery (lacune)', vessel: 'deep branch' },
  cerebellum: { name: 'Cerebellar artery', vessel: 'cerebellum' }, medulla: { name: 'Vertebral artery or its branch (lateral medulla)', vessel: 'medulla' }, midbrain: { name: 'Branch to the midbrain', vessel: 'midbrain' },
};
export interface Signs { lesion: Side; terr: Terr; face: Side | null; arm: Side | null; leg: Side | null; armBad: number; legBad: number; aphasia: boolean; neglect: Side | null; gaze: Side | null; field: Side | null; ataxia: Side | null; third: Side | null; horner: Side | null; numbFace: Side | null; numbBody: Side | null; why: string }
export function strokeSigns(terr: Terr, lesion: Side): Signs {
  const o = other(lesion); const z: Signs = { lesion, terr, face: null, arm: null, leg: null, armBad: 0, legBad: 0, aphasia: false, neglect: null, gaze: null, field: null, ataxia: null, third: null, horner: null, numbFace: null, numbBody: null, why: '' };
  switch (terr) {
    case 'mca': return { ...z, face: o, arm: o, leg: o, armBad: 3, legBad: 1, aphasia: lesion === 'left', neglect: lesion === 'right' ? 'left' : null, gaze: lesion, field: o, why: `Face and arm on the ${o}, worse than the leg, with eyes turned to the ${lesion}, toward the damaged half. ${lesion === 'left' ? 'Loss of language places it on the left.' : 'Ignoring the left places it on the right.'}` };
    case 'aca': return { ...z, leg: o, arm: o, armBad: 1, legBad: 3, why: `The leg is worst. The strip for the leg lies on the inner face of the ${lesion} half, fed by the anterior artery.` };
    case 'pca': return { ...z, field: o, why: `Only the ${o} half of vision is gone, in both eyes. The ${lesion} visual cortex sees the ${o} side.` };
    case 'lacune': return { ...z, face: o, arm: o, leg: o, armBad: 2, legBad: 2, why: `Face, arm and leg equally weak on the ${o}, but language, attention, gaze and vision are intact: a small deep stroke where the fibers run close together. No large vessel to open.` };
    case 'cerebellum': return { ...z, ataxia: lesion, why: `Clumsy on the ${lesion}, the SAME side as the damage, with strength intact. CT often misses it; swelling can block the fluid pathways.` };
    case 'medulla': return { ...z, ataxia: lesion, horner: lesion, numbFace: lesion, numbBody: o, why: `Small pupil, drooping lid, numb face and clumsy limbs on the ${lesion}; numb body on the ${o}. Crossed signs mean brainstem.` };
    default: return { ...z, third: lesion, face: o, arm: o, leg: o, armBad: 2, legBad: 2, why: `The ${lesion} eye turns out with a wide pupil and droopy lid; the ${o} side is weak. Crossed signs mean brainstem, here the midbrain.` };
  }
}
const TERRS: Terr[] = ['medulla', 'lacune', 'aca', 'cerebellum', 'mca', 'pca', 'midbrain', 'mca', 'mca'];
export function strokePt(seed: number): Signs { const r = rng(seed * 17 + 1); return strokeSigns(TERRS[(seed * 4) % TERRS.length], r() < 0.5 ? 'left' : 'right'); }

export const tnk = (kg: number) => (kg < 60 ? { mg: 15, ml: 3 } : kg < 70 ? { mg: 17.5, ml: 3.5 } : kg < 80 ? { mg: 20, ml: 4 } : kg < 90 ? { mg: 22.5, ml: 4.5 } : { mg: 25, ml: 5 });
export const alteplase = (kg: number) => { const total = Math.min(90, 0.9 * kg); return { total: round(total, 1), bolus: round(total * 0.1, 1), run: round(total * 0.9, 1) }; };
export interface LyticIn { age: number; hours: number; unknown: boolean; penumbra: boolean; bleed: boolean; disabling: boolean; sbp: number; dbp: number; glucose: number; doac: boolean; inr: number; plt: number; recent: boolean; kg: number }
export interface Decision { tone: 'ok' | 'warn' | 'stop' | 'info'; title: string; why: string[] }
export function lytic(i: LyticIn): Decision {
  if (i.bleed) return { tone: 'stop', title: 'No clot-dissolving drug: blood on the CT', why: ['Go to the hemorrhage plan: pressure, reversal, neurosurgery.'] };
  if (i.glucose < 60) return { tone: 'warn', title: 'Treat the glucose first, then examine again', why: [`Glucose ${i.glucose} mg/dL can copy a stroke. If the deficit clears, it was not one.`] };
  if (!i.disabling) return { tone: 'info', title: 'Not disabling: no lysis. Two antiplatelet drugs instead', why: ['In minor, nondisabling stroke alteplase did not help (78% against 82% with an excellent outcome).', 'Aspirin plus clopidogrel for 21 days, if there is no other reason for anticoagulation.'] };
  const stop: string[] = [];
  if (i.doac) stop.push('Factor Xa or thrombin blocker within 48 hours: not unless specific tests are normal.');
  if (i.inr > 1.7) stop.push(`INR ${i.inr} is above 1.7.`);
  if (i.plt < 100) stop.push(`Platelets ${i.plt},000 are below 100,000.`);
  if (i.recent) stop.push('Stroke, serious head injury or brain or spine surgery within 3 months.');
  if (stop.length) return { tone: 'stop', title: 'Lysis is excluded: look for a clot to pull', why: [...stop, 'Thrombectomy stays open: CT angiogram now.'] };
  if (!i.unknown && i.hours > 24) return { tone: 'stop', title: 'Past every window for lysis', why: ['Aspirin, swallow test, admission.'] };
  const late = i.unknown || i.hours > 4.5;
  if (i.age < 18) return late ? { tone: 'stop', title: 'Child, past 4.5 hours: no lysis', why: ['Thrombectomy can still help a child with a large-vessel clot, up to 24 hours. Call the pediatric stroke center.'] } : { tone: 'warn', title: 'Child: alteplase may be considered, tenecteplase is not in the advice', why: ['From 28 days to 18 years, within 4.5 hours, confirmed stroke, disabling deficit (weak recommendation, safe but benefit unproven).', 'Not in sickle cell disease under 18: exchange transfusion is the treatment.'] };
  const bpHigh = i.sbp > 185 || i.dbp > 110;
  if (late && !i.penumbra) return { tone: 'stop', title: 'Late or unknown onset: needs imaging that shows tissue to save', why: ['MRI with a lesion on diffusion but not on FLAIR, or CT perfusion with a penumbra, opens the window up to 9 hours (or 9 hours from the midpoint of sleep).'] };
  if (late && !i.unknown && i.hours > 9) return { tone: 'warn', title: 'After 9 hours lysis is a second choice', why: ['Only for a large-vessel clot with penumbra, up to 24 hours, when thrombectomy cannot be done.'] };
  if (bpHigh) return { tone: 'warn', title: 'Lower the pressure first, then treat', why: [`${i.sbp}/${i.dbp} is above 185/110. Nicardipine 5 mg/h, up by 2.5 every 5 to 15 minutes, maximum 15 mg/h; or labetalol 10 mg IV over 1 to 2 minutes.`, 'Start the drug as soon as it reads under 185/110.'] };
  return { tone: 'ok', title: late ? 'Eligible in the late window' : 'Eligible: give it now', why: [late ? 'Penumbra on imaging: a moderate recommendation (2a).' : 'Within 4.5 hours, disabling deficit, no exclusion (strong recommendation).', 'Keep the pressure under 180/105 for 24 hours. Do not wait for the angiogram result to give the drug, and do not wait for the drug to work before thrombectomy.'] };
}
export interface EvtIn { hours: number; nihss: number; mrs: number; aspects: number; vessel: 'large' | 'basilar' | 'small'; age: number; mass: boolean }
export function evt(i: EvtIn): Decision {
  if (i.vessel === 'small') return { tone: 'info', title: 'Medium or small branch: not routine', why: ['ESCAPE-MeVO and DISTAL found no benefit, and more bleeding.'] };
  if (i.hours > 24) return { tone: 'stop', title: 'Beyond 24 hours: no recommendation covers it', why: ['Discuss with the center all the same if the scan looks good.'] };
  if (i.age < 18) return i.age >= 6 ? { tone: 'ok', title: 'Child of 6 or over: reasonable (2a)', why: [i.hours <= 6 ? 'Large-vessel clot within 6 hours.' : 'Between 6 and 24 hours with tissue to save.'] } : { tone: 'warn', title: 'Under 6 years: may be reasonable (2b)', why: ['Within 24 hours, only in a center with experience in children.'] };
  if (i.vessel === 'basilar') return i.nihss >= 10 && i.aspects >= 6 && i.mrs <= 1 ? { tone: 'ok', title: 'Basilar clot: recommended', why: ['NIHSS 10 or more, posterior ASPECTS 6 or more, independent before, within 24 hours.'] } : { tone: 'warn', title: 'Basilar clot outside the strong criteria', why: [i.nihss < 10 ? 'NIHSS under 10: benefit not shown.' : i.mrs > 1 ? 'Disabled before the stroke.' : 'Large damage already visible in the brainstem or cerebellum.', 'Call the center: untreated basilar clots do badly.'] };
  if (i.nihss < 6) return { tone: 'warn', title: 'NIHSS under 6: outside the strong criteria', why: ['Call the center. Mild deficits with a large clot can get worse within hours.'] };
  if (i.mrs >= 2) return i.mrs === 2 && i.hours <= 6 && i.aspects >= 6 ? { tone: 'ok', title: 'Reasonable (2a) despite some disability before', why: ['Prestroke Rankin 2, within 6 hours, ASPECTS 6 or more.'] } : { tone: 'warn', title: 'Disabled before the stroke: case by case', why: ['The strong trials took people with a Rankin score of 0 or 1.'] };
  if (i.hours <= 6) {
    if (i.aspects >= 3) return { tone: 'ok', title: 'Thrombectomy recommended', why: ['Carotid or first MCA segment, within 6 hours, ASPECTS 3 to 10. Before 2026 the line was 6.'] };
    return i.age < 80 && !i.mass ? { tone: 'ok', title: 'Reasonable (2a) even with a very large core', why: ['ASPECTS 0 to 2, under 80 years, no mass effect, within 6 hours.'] } : { tone: 'warn', title: 'Very large core with age 80 or mass effect: unlikely to help', why: ['Talk with the family and the center.'] };
  }
  if (i.aspects >= 6) return { tone: 'ok', title: 'Thrombectomy recommended up to 24 hours', why: ['ASPECTS 6 or more, NIHSS 6 or more, independent before.'] };
  if (i.aspects >= 3 && i.age < 80 && !i.mass) return { tone: 'ok', title: 'Large core, still recommended', why: ['6 to 24 hours, ASPECTS 3 to 5, under 80 years, no mass effect. New in 2026.'] };
  return { tone: 'warn', title: 'Outside the 2026 criteria', why: [i.aspects < 3 ? 'ASPECTS under 3 after 6 hours.' : i.mass ? 'Mass effect.' : 'Large core at age 80 or over.'] };
}
export const abc2 = (a: number, b: number, c: number) => (a * b * c) / 2;
export const ichScore = (i: { gcs: number; age: number; infra: boolean; vol: number; ivh: boolean }) => (i.gcs <= 4 ? 2 : i.gcs <= 12 ? 1 : 0) + (i.age >= 80 ? 1 : 0) + (i.infra ? 1 : 0) + (i.vol >= 30 ? 1 : 0) + (i.ivh ? 1 : 0);
export const ICH_DEATH = ['0%', '13%', '26%', '72%', '97%', '100%', 'no patients in the study'];
export type Thinner = 'none' | 'warfarin' | 'xa' | 'dabigatran' | 'heparin' | 'enoxaparin' | 'antiplatelet';
export const pccWarfarin = (kg: number, inr: number) => { const w = Math.min(100, kg); return inr < 4 ? { u: 25, total: 25 * w } : inr <= 6 ? { u: 35, total: 35 * w } : { u: 50, total: 50 * w }; };
export function reversal(d: Thinner, kg: number, inr: number, units = 5000, enox = 80, hrs = 4): { drug: string; dose: string; note: string } {
  switch (d) {
    case 'warfarin': { if (inr < 1.3) return { drug: 'None', dose: 'INR under 1.3', note: 'The clotting is close to normal.' }; if (inr < 2) return { drug: '4-factor PCC, low dose', dose: `${round(10 * Math.min(100, kg))} to ${round(20 * Math.min(100, kg))} units (10 to 20 per kg) + vitamin K 10 mg IV`, note: 'Weak recommendation at INR 1.3 to 1.9.' }; const p = pccWarfarin(kg, inr); return { drug: '4-factor PCC', dose: `${round(p.total).toLocaleString('en-US')} units (${p.u} per kg, weight capped at 100 kg) + vitamin K 10 mg IV slowly`, note: 'Better than plasma: faster and far less volume. Repeat the INR after the dose.' }; }
    case 'xa': return { drug: '4-factor PCC', dose: `${round(50 * Math.min(100, kg)).toLocaleString('en-US')} units (50 per kg); some US pathways give 2,000 units to all`, note: 'Andexanet has left the US market (December 2025), and its license was revoked in 2026.' };
    case 'dabigatran': return { drug: 'Idarucizumab', dose: '5 g IV, as two doses of 2.5 g', note: 'Binds dabigatran only. Dialysis if you do not have it.' };
    case 'heparin': return { drug: 'Protamine', dose: `${Math.min(50, round(units / 100))} mg IV over at least 10 minutes`, note: '1 mg for each 100 units given in the last 2 to 3 hours, maximum 50 mg.' };
    case 'enoxaparin': { const mg = Math.min(50, round(hrs <= 8 ? enox : enox / 2)); return hrs > 12 ? { drug: 'Usually none', dose: 'more than 12 hours since the dose', note: 'Little effect is left if the kidneys work.' } : { drug: 'Protamine', dose: `${mg} mg IV over at least 10 minutes`, note: hrs <= 8 ? '1 mg for each 1 mg of enoxaparin within 8 hours, maximum 50 mg. Reverses only part.' : '0.5 mg for each 1 mg after 8 hours, maximum 50 mg.' }; }
    case 'antiplatelet': return { drug: 'No platelets', dose: 'unless going to surgery', note: 'In PATCH platelet transfusion doubled the odds of death or dependence.' };
    default: return { drug: 'Nothing to reverse', dose: '', note: 'Check INR, platelets and the medication list anyway.' };
  }
}
/** NIHSS items: id, label, choices as [points, text]. */
export const NIHSS: { id: string; l: string; o: [number, string][] }[] = [
  { id: '1a', l: 'Alertness', o: [[0, 'awake'], [1, 'drowsy, wakes to voice'], [2, 'needs strong stimulus'], [3, 'no response']] },
  { id: '1b', l: 'Month and age', o: [[0, 'both right'], [1, 'one right'], [2, 'none']] },
  { id: '1c', l: 'Close eyes, make a fist', o: [[0, 'both'], [1, 'one'], [2, 'none']] },
  { id: '2', l: 'Gaze', o: [[0, 'normal'], [1, 'partly held to one side'], [2, 'fixed to one side']] },
  { id: '3', l: 'Visual field', o: [[0, 'full'], [1, 'part lost'], [2, 'half lost'], [3, 'blind']] },
  { id: '4', l: 'Face', o: [[0, 'even'], [1, 'flat fold'], [2, 'lower face droops'], [3, 'whole side still']] },
  { id: '5', l: 'Weak arm', o: [[0, 'holds 10 s'], [1, 'drifts'], [2, 'falls to bed'], [3, 'cannot lift'], [4, 'no movement']] },
  { id: '6', l: 'Weak leg', o: [[0, 'holds 5 s'], [1, 'drifts'], [2, 'falls to bed'], [3, 'cannot lift'], [4, 'no movement']] },
  { id: '7', l: 'Clumsy limbs', o: [[0, 'none'], [1, 'one limb'], [2, 'two limbs']] },
  { id: '8', l: 'Feeling', o: [[0, 'normal'], [1, 'less'], [2, 'none']] },
  { id: '9', l: 'Language', o: [[0, 'normal'], [1, 'some words lost'], [2, 'fragments only'], [3, 'mute']] },
  { id: '10', l: 'Speech clarity', o: [[0, 'clear'], [1, 'slurred'], [2, 'not understandable']] },
  { id: '11', l: 'Attention', o: [[0, 'both sides'], [1, 'misses one side at once'], [2, 'ignores one side']] },
];
export const nihssTotal = (v: Record<string, number>) => NIHSS.reduce((s, it) => s + (it.o[clamp(v[it.id] ?? 0, 0, it.o.length - 1)]?.[0] ?? 0), 0);

/* ───────── seizure ───────── */
export const midazolamIm = (kg: number) => (kg > 40 ? 10 : kg >= 13 ? 5 : round(0.2 * kg, 1));
export const lorazepamIv = (kg: number) => Math.min(4, round(0.1 * kg, 1));
export const diazepamIv = (kg: number) => Math.min(10, round(0.2 * kg, 1));
export const midazolamIn = (kg: number) => Math.min(10, round(0.2 * kg, 1));
export const levetiracetam = (kg: number) => Math.min(4500, round(60 * kg));
export const fosphenytoin = (kg: number) => Math.min(1500, round(20 * kg));
export const valproate = (kg: number) => Math.min(3000, round(40 * kg));
export type Rx = 'im' | 'iv' | 'in' | 'lev' | 'fos' | 'val' | 'fix';
export const RX: Record<Exclude<Rx, 'fix'>, { l: string; full: (kg: number) => number; prep: number; act: number; power: number; line: 1 | 2; rule: string }> = {
  im: { l: 'Midazolam IM', full: midazolamIm, prep: 1.2, act: 3.3, power: 1, line: 1, rule: '10 mg over 40 kg, 5 mg from 13 to 40 kg, once; under 13 kg 0.2 mg/kg' },
  iv: { l: 'Lorazepam IV', full: lorazepamIv, prep: 4.8, act: 1.6, power: 1, line: 1, rule: '0.1 mg/kg, maximum 4 mg, may repeat once' },
  in: { l: 'Midazolam in the nose', full: midazolamIn, prep: 1, act: 4, power: 0.95, line: 1, rule: '0.2 mg/kg, maximum 5 mg in each nostril' },
  lev: { l: 'Levetiracetam IV', full: levetiracetam, prep: 2, act: 10, power: 0.9, line: 2, rule: '60 mg/kg, maximum 4,500 mg, over 10 min' },
  fos: { l: 'Fosphenytoin IV', full: fosphenytoin, prep: 2, act: 10, power: 0.9, line: 2, rule: '20 mg PE/kg, maximum 1,500 mg PE, over 10 min' },
  val: { l: 'Valproate IV', full: valproate, prep: 2, act: 10, power: 0.9, line: 2, rule: '40 mg/kg, maximum 3,000 mg, over 10 min' },
};
export type CauseId = 'missed' | 'sugar' | 'sodium' | 'eclampsia' | 'isoniazid' | 'fever';
export interface FitPt { age: string; kg: number; story: string; cause: CauseId; need: number; glucose: number; sodium: number; clue: string; fix: string; preg: boolean; hr: number; sbp: number; temp: number }
export function fitPt(seed: number): FitPt {
  const r = rng(seed * 11 + 2); const need = 0.7 + r() * 0.5; const j = Math.floor(r() * 5);
  const c = (['missed', 'fever', 'sugar', 'sodium', 'eclampsia', 'isoniazid'] as CauseId[])[seed % 6];
  if (c === 'missed') return { age: `${34 + j} years`, kg: 82 + j, story: 'Known epilepsy. Ran out of tablets four days ago.', cause: c, need, glucose: 108, sodium: 139, clue: 'Drug level will be low', fix: '', preg: false, hr: 128, sbp: 158, temp: 37.4 };
  if (c === 'fever') return { age: `${2 + (j % 3)} years`, kg: 13 + j, story: 'Fever since last night, jerking all over since before the ambulance came.', cause: c, need, glucose: 112, sodium: 137, clue: 'Fever: febrile status, or meningitis', fix: '', preg: false, hr: 172, sbp: 104, temp: 39.8 };
  if (c === 'sugar') return { age: `${6 + (j % 3)} years`, kg: 21 + j, story: 'Type 1 diabetes. Skipped dinner after a swim meet, found jerking in bed.', cause: c, need: 9, glucose: 28 + j, sodium: 138, clue: 'Glucose is very low', fix: 'Dextrose IV', preg: false, hr: 148, sbp: 118, temp: 36.6 };
  if (c === 'sodium') return { age: `${5 + j} months`, kg: 7 + j * 0.4, story: 'Formula stretched with extra water for a week. Puffy, sleepy, now jerking.', cause: c, need: 9, glucose: 92, sodium: 114 + (j % 3), clue: 'Sodium is very low', fix: '3% saline IV', preg: false, hr: 168, sbp: 92, temp: 35.9 };
  if (c === 'eclampsia') return { age: `${24 + j} years`, kg: 78 + j, story: `Headache since morning, belly of a late pregnancy. BP 172/112 before the seizure.`, cause: c, need: 9, glucose: 98, sodium: 137, clue: 'Pregnant with high pressure', fix: 'Magnesium', preg: true, hr: 124, sbp: 176, temp: 37 };
  return { age: `${15 + (j % 3)} years`, kg: 56 + j, story: 'On treatment for latent tuberculosis. May have taken extra tablets today.', cause: c, need: 9, glucose: 146, sodium: 138, clue: 'Isoniazid uses up vitamin B6: benzodiazepines alone may fail', fix: 'Pyridoxine IV', preg: false, hr: 134, sbp: 142, temp: 37.6 };
}
export interface FitAct { rx: Rx; mg: number; at: number }
/** Teaching model, not a predictor. Full label dose has effect 1; underdoses less; the seizure hardens with time. Returns the minute it stops, or null. */
export function fitStops(p: Pick<FitPt, 'kg' | 'need' | 'cause'>, acts: FitAct[]): number | null {
  const ev = acts.map((a) => (a.rx === 'fix' ? { t: a.at + 3, e: 0, fix: true } : { t: a.at + RX[a.rx].prep + RX[a.rx].act, e: RX[a.rx].power * clamp(a.mg / Math.max(0.1, RX[a.rx].full(p.kg)), 0, 1.2), fix: false })).sort((x, y) => x.t - y.t);
  let sum = 0; let fixed = false; const special = p.need > 5;
  for (const e of ev) { if (e.fix) fixed = true; else sum += e.e; const need = (special ? 0.75 : p.need) + Math.max(0, e.t - 10) * 0.008; if ((!special || fixed) && sum >= need) return e.t; if (special && fixed) return e.t; }
  return null;
}
export const doseGrade = (mg: number, full: number) => (mg < 0.8 * full ? 'under' : mg > 1.15 * full ? 'over' : 'right');
export interface FebIn { months: number; minutes: number; focal: boolean; repeat: boolean; mening: boolean; ill: boolean; vax: boolean; abx: boolean; family: boolean; feverHours: number; temp: number }
export function febrile(i: FebIn) {
  const inAge = i.months >= 6 && i.months <= 60; const reasons: string[] = [];
  if (i.minutes >= 15) reasons.push('15 minutes or longer'); if (i.focal) reasons.push('one-sided or focal'); if (i.repeat) reasons.push('more than one in 24 hours');
  const type = !inAge ? 'outside' : reasons.length ? 'complex' : 'simple';
  const lp = i.mening || i.ill ? 'yes' : i.months < 6 ? 'yes' : i.abx || (i.months < 12 && !i.vax) ? 'option' : 'no';
  const f = (i.months < 18 ? 1 : 0) + (i.family ? 1 : 0) + (i.feverHours < 1 ? 1 : 0) + (i.temp < 40 ? 1 : 0);
  return { type, reasons, lp, factors: f, recur: [13, 23, 32, 62, 76][f], epilepsy: type === 'complex' ? [6, 8] : [2.4, 2.4], status: i.minutes >= 5 };
}

export const TESTS: SelfTest[] = [
  ['Tenecteplase at 72 kg is 20 mg', tnk(72).mg, 20, 0], ['Tenecteplase at 59.9 kg is 15 mg', tnk(59.9).mg, 15, 0], ['Tenecteplase volume at 90 kg is 5 mL', tnk(90).ml, 5, 0],
  ['Alteplase at 80 kg is 72 mg', alteplase(80).total, 72, 0.01], ['Alteplase caps at 90 mg', alteplase(120).total, 90, 0.01],
  ['Levetiracetam at 90 kg caps at 4500', levetiracetam(90), 4500, 0], ['Levetiracetam at 15 kg', levetiracetam(15), 900, 0], ['Fosphenytoin at 80 kg caps at 1500', fosphenytoin(80), 1500, 0],
  ['IM midazolam at 25 kg is 5 mg', midazolamIm(25), 5, 0], ['IM midazolam at 41 kg is 10 mg', midazolamIm(41), 10, 0], ['Lorazepam at 14 kg', lorazepamIv(14), 1.4, 0.001],
  ['ABC/2 of 5 x 4 x 3 cm', abc2(5, 4, 3), 30, 0], ['ICH score: GCS 10, 82 y, 40 mL, ventricle', ichScore({ gcs: 10, age: 82, infra: false, vol: 40, ivh: true }), 4, 0],
  ['PCC at INR 5, 70 kg', pccWarfarin(70, 5).total, 2450, 0.01], ['CT sensitivity after 6 h', CT_LATE, 0.857, 0.002], ['Febrile recurrence, 2 factors', febrile({ months: 12, minutes: 3, focal: false, repeat: false, mening: false, ill: false, vax: true, abx: false, family: false, feverHours: 5, temp: 39 }).recur, 32, 0],
  ['Child prochlorperazine at 30 kg', childD2(30), 4.5, 0.001], ['NIHSS maximum with one weak side is 34', nihssTotal(Object.fromEntries(NIHSS.map((n) => [n.id, 9]))), 34, 0],
];

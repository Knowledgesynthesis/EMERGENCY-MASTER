import type { SelfTest } from './types';
import { rng } from '@/lib/skin';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round((Number.isFinite(v) ? v : 0) * k) / k; };
const pick = <T,>(r: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
const between = (r: () => number, lo: number, hi: number, d = 0) => round(lo + r() * (hi - lo), d);

/* ───────── belly map ───────── */
export type Region = 'ruq' | 'epi' | 'luq' | 'rfl' | 'umb' | 'lfl' | 'rlq' | 'sup' | 'llq' | 'all';
export const REGION: Record<Region, string> = { ruq: 'Right upper', epi: 'Upper middle', luq: 'Left upper', rfl: 'Right flank', umb: 'Around the navel', lfl: 'Left flank', rlq: 'Right lower', sup: 'Above the pubic bone', llq: 'Left lower', all: 'All over' };
export type AgeBand = 'infant' | 'child' | 'teen' | 'adult' | 'older';
export type Sex = 'f' | 'm';
export type Preg = 'no' | 'early' | 'late';
export type Organ = 'liver' | 'gallbladder' | 'stomach' | 'pancreas' | 'spleen' | 'kidneyR' | 'kidneyL' | 'aorta' | 'small' | 'colon' | 'sigmoid' | 'appendix' | 'bladder' | 'uterus' | 'ovary' | 'heart' | 'lungs' | 'groin' | 'throat' | 'blood';
export interface Cause { id: string; name: string; at: Partial<Record<Region, number>>; age: [number, number, number, number, number]; sex?: Sex; preg?: 'early' | 'late'; kills?: boolean; organ: Organ; test: string; clue: string; refer?: 'shoulderR' | 'shoulderL' | 'back' | 'groin' | 'navel' }
const BANDS: AgeBand[] = ['infant', 'child', 'teen', 'adult', 'older'];
export const CAUSES: Cause[] = [
  { id: 'appendix', name: 'Appendicitis', at: { rlq: 3, umb: 2, all: 1 }, age: [1, 3, 3, 3, 2], organ: 'appendix', test: 'Ultrasound in children and in pregnancy, CT with contrast in adults', clue: 'Pain starts at the navel and moves', refer: 'navel' },
  { id: 'chole', name: 'Cholecystitis or biliary colic', at: { ruq: 3, epi: 2 }, age: [0, 0.4, 1, 3, 3], organ: 'gallbladder', test: 'Ultrasound', clue: 'After meals; the breath catches under the ribs', refer: 'shoulderR' },
  { id: 'cholang', name: 'Cholangitis', at: { ruq: 2.4, epi: 1 }, age: [0, 0.1, 0.2, 1, 2.6], kills: true, organ: 'gallbladder', test: 'Bilirubin, enzymes, ultrasound of the duct', clue: 'Fever with yellow eyes, with or without pain', refer: 'shoulderR' },
  { id: 'panc', name: 'Pancreatitis', at: { epi: 3, luq: 2, umb: 1 }, age: [0, 0.6, 1, 3, 2.4], organ: 'pancreas', test: 'Lipase, then ultrasound for stones', clue: 'Bores through to the back; leaning forward helps', refer: 'back' },
  { id: 'ulcer', name: 'Burst or bleeding ulcer', at: { epi: 3, all: 2.6, ruq: 1 }, age: [0, 0.2, 0.5, 2, 2.7], kills: true, organ: 'stomach', test: 'Upright chest film, then CT', clue: 'Sudden, rigid belly; NSAIDs', refer: 'shoulderR' },
  { id: 'mi', name: 'Heart attack, lower wall', at: { epi: 2.8 }, age: [0, 0, 0.1, 2, 3], kills: true, organ: 'heart', test: 'Twelve-lead ECG within 10 minutes', clue: 'Sweating, nausea, belly not tender' },
  { id: 'aaa', name: 'Leaking aneurysm of the aorta', at: { umb: 2.8, epi: 1.6, lfl: 2.6, rfl: 2, all: 1.4 }, age: [0, 0, 0, 0.6, 3], kills: true, organ: 'aorta', test: 'Probe on the aorta now', clue: 'Smoker, faint, flank or back pain', refer: 'back' },
  { id: 'gut', name: 'Dead bowel (mesenteric ischemia)', at: { umb: 2.4, all: 3 }, age: [0, 0, 0, 0.7, 2.9], kills: true, organ: 'small', test: 'CT angiography without waiting for blood tests', clue: 'Pain far worse than the exam; atrial fibrillation' },
  { id: 'sbo', name: 'Bowel obstruction', at: { umb: 2.6, all: 2.4 }, age: [1, 1.2, 1.2, 2.2, 2.8], organ: 'small', test: 'CT with contrast; ultrasound in a child', clue: 'Cramps, vomiting, old scar or hernia' },
  { id: 'stone', name: 'Kidney stone', at: { rfl: 3, lfl: 3, rlq: 1.6, llq: 1.6 }, age: [0, 0.3, 1, 3, 1.8], organ: 'kidneyL', test: 'Urine, ultrasound or low-dose CT', clue: 'Waves of pain, cannot lie still', refer: 'groin' },
  { id: 'pyelo', name: 'Kidney infection', at: { rfl: 2.4, lfl: 2.4, sup: 1 }, age: [1.4, 1.4, 1.6, 2, 2], organ: 'kidneyR', test: 'Urine with culture', clue: 'Fever, pain on tapping the flank' },
  { id: 'divert', name: 'Diverticulitis', at: { llq: 3 }, age: [0, 0, 0, 2, 3], organ: 'sigmoid', test: 'CT with contrast', clue: 'Steady left lower pain, low fever' },
  { id: 'ectopic', name: 'Ectopic pregnancy', at: { rlq: 3.4, llq: 3.4, sup: 3.4, all: 2.4 }, age: [0, 0, 3, 3, 0], sex: 'f', preg: 'early', kills: true, organ: 'ovary', test: 'Pelvic ultrasound with a quantitative pregnancy test', clue: 'Late period, spotting, faint', refer: 'shoulderR' },
  { id: 'abruption', name: 'Placental abruption or uterine rupture', at: { sup: 3.4, umb: 3, all: 3 }, age: [0, 0, 2.6, 3, 0], sex: 'f', preg: 'late', kills: true, organ: 'uterus', test: 'Fetal monitor and obstetrics at the bedside', clue: 'Hard, tender womb; the blood may stay hidden' },
  { id: 'hellp', name: 'Preeclampsia with liver injury (HELLP)', at: { ruq: 3.4, epi: 3.4 }, age: [0, 0, 2.6, 3, 0], sex: 'f', preg: 'late', kills: true, organ: 'liver', test: 'Blood pressure, platelets, liver enzymes', clue: 'After 20 weeks, headache, high pressure' },
  { id: 'ovtorsion', name: 'Torsion of the ovary', at: { rlq: 2.4, llq: 2.4, sup: 1.4 }, age: [0.2, 1.2, 2.6, 2.4, 0.7], sex: 'f', organ: 'ovary', test: 'Pelvic ultrasound; surgery if the story fits', clue: 'Sudden, one-sided, with vomiting' },
  { id: 'pid', name: 'Pelvic infection', at: { sup: 2.6, rlq: 1.4, llq: 1.4 }, age: [0, 0, 2.4, 2.4, 0.2], sex: 'f', organ: 'uterus', test: 'Pelvic exam, swabs', clue: 'Both sides, discharge, fever' },
  { id: 'torsion', name: 'Torsion of the testis', at: { rlq: 2, llq: 2.4, sup: 2 }, age: [0.7, 2, 3, 1, 0.1], sex: 'm', organ: 'groin', test: 'Look at the scrotum; urology now', clue: 'Sudden, vomiting, high testis; he may not tell you' },
  { id: 'hernia', name: 'Stuck hernia', at: { rlq: 2, llq: 2, all: 1 }, age: [2.4, 1, 0.5, 1.4, 2.2], organ: 'groin', test: 'Look and feel in the groins', clue: 'Hard, tender lump that does not go back' },
  { id: 'intuss', name: 'Intussusception', at: { umb: 3, ruq: 1.6, rlq: 1.4, all: 1.6 }, age: [3, 1, 0.1, 0.1, 0.1], organ: 'small', test: 'Ultrasound', clue: 'Pain in waves, pale and sleepy between them' },
  { id: 'midgut', name: 'Twisted midgut (malrotation)', at: { epi: 2.6, umb: 2.6, all: 2.8 }, age: [3, 0.7, 0.2, 0.1, 0], kills: true, organ: 'small', test: 'Upper GI contrast study and the surgeon', clue: 'Green vomit' },
  { id: 'pneu', name: 'Pneumonia at the lung base', at: { ruq: 1.5, luq: 2.2, epi: 1 }, age: [2, 2, 1, 1.2, 2.2], organ: 'lungs', test: 'Listen, count breaths, lung scan or chest film', clue: 'Cough, fast breathing, fever' },
  { id: 'strep', name: 'Strep throat', at: { umb: 1.8, epi: 1.6 }, age: [0.2, 2.6, 1.6, 0.3, 0], organ: 'throat', test: 'Look at the throat, rapid strep test', clue: 'Fever and headache first, swollen neck glands' },
  { id: 'dka', name: 'Diabetic ketoacidosis', at: { umb: 1.6, epi: 1.6, all: 2 }, age: [1, 2.2, 2.2, 1.6, 0.8], kills: true, organ: 'blood', test: 'Glucose and ketones at the bedside', clue: 'Thirst, weight loss, deep breathing' },
  { id: 'iga', name: 'IgA vasculitis', at: { umb: 1.8, all: 1.2 }, age: [0.6, 2, 0.7, 0.1, 0], organ: 'small', test: 'Look at the legs; urine for blood', clue: 'Raised spots on legs and buttocks, sore joints' },
  { id: 'consti', name: 'Constipation', at: { llq: 2, umb: 1.4 }, age: [0.7, 2.6, 1.4, 0.8, 1.4], organ: 'sigmoid', test: 'None: it is the label after the others are out', clue: 'Hard, rare stools; belly soft between cramps' },
  { id: 'gastro', name: 'Gastroenteritis', at: { umb: 1.8, all: 1.8 }, age: [2, 2, 1.6, 1.6, 0.7], organ: 'small', test: 'None if well; needs diarrhea to earn the name', clue: 'Vomiting before pain, watery stools' },
  { id: 'spleen', name: 'Torn spleen', at: { luq: 3 }, age: [0.4, 1.2, 2.2, 1.4, 1], kills: true, organ: 'spleen', test: 'Bedside scan for fluid, then CT', clue: 'Injury, sometimes days ago; mononucleosis', refer: 'shoulderL' },
  { id: 'cystitis', name: 'Bladder infection or a full bladder', at: { sup: 2.4 }, age: [0.7, 1.4, 1.6, 2, 2.6], organ: 'bladder', test: 'Urine; bladder scan', clue: 'Burning, or no urine for hours' },
  { id: 'sigvol', name: 'Twisted sigmoid colon', at: { llq: 1.4, all: 1.8 }, age: [0, 0, 0.1, 0.3, 1.9], organ: 'sigmoid', test: 'CT', clue: 'Care home, huge tight belly, no stool' },
];
export function rankCauses(o: { region: Region; age: AgeBand; sex: Sex; preg: Preg }) {
  const b = BANDS.indexOf(o.age); const preg: Preg = canBePregnant(o.age, o.sex) ? o.preg : 'no';
  return CAUSES.map((c) => {
    if (c.sex && c.sex !== o.sex) return { c, w: 0 };
    if (c.preg && c.preg !== preg) return { c, w: 0 };
    return { c, w: (c.at[o.region] ?? 0) * c.age[b] };
  }).filter((x) => x.w >= 0.9).sort((a, z) => z.w - a.w).slice(0, 7);
}
export const canBePregnant = (age: AgeBand, sex: Sex) => sex === 'f' && (age === 'teen' || age === 'adult');

/* ───────── belly desk: endless patients ───────── */
export type Fate = 'home' | 'test' | 'surgeon';
export interface Story { age: string; who: string; story: string; rows: [string, string, ('high' | 'low')?][]; fate: Fate; dx: string; why: string; next: string }
type Make = (r: () => number) => Story;
const ld = (r: () => number, lo: number, hi: number) => between(r, lo, hi);
const STORIES: Make[] = [
  (r) => { const a = ld(r, 4, 9); return { age: `${a} years`, who: pick(r, ['girl', 'boy']), story: 'Watery stools and vomiting since last night; now drinks and plays. The belly is soft on two exams an hour apart.', rows: [['Pulse', `${ld(r, 88, 108)}`], ['Temp', `${between(r, 37, 37.9, 1)}°C`], ['Stools', `${ld(r, 4, 9)} watery`]], fate: 'home', dx: 'Gastroenteritis', why: 'Diarrhea is there, the belly stays soft, and the child drinks.', next: 'Oral fluids, return for green or bloody vomit, pain in one spot, or no urine.' }; },
  (r) => { const a = ld(r, 19, 34); return { age: `${a} years`, who: pick(r, ['man', 'student']), story: 'Cramps on and off for a week, eats well, no weight loss. Pain gone on arrival. Two soft exams.', rows: [['Pulse', `${ld(r, 62, 82)}`], ['Pressure', `${ld(r, 116, 132)}/76`], ['Urine', 'clear']], fate: 'home', dx: 'Nonspecific belly pain', why: 'Normal vital signs, soft on two exams, drinking, pain controlled.', next: 'Write "belly pain, cause unknown" and book a recheck in 24 to 48 hours.' }; },
  (r) => { const a = ld(r, 38, 55); return { age: `${a} years`, who: 'woman', story: 'Right upper pain for 2 hours after dinner, now gone. Scan: stones, thin wall, no fluid. No fever.', rows: [['Pulse', `${ld(r, 68, 86)}`], ['Bilirubin', '0.6 mg/dL'], ['Gallbladder wall', `${between(r, 1.6, 2.8, 1)} mm`]], fate: 'home', dx: 'Biliary colic, over', why: 'The pain ended within hours and wall, duct and liver tests are normal.', next: 'Surgical clinic soon. Return if pain lasts beyond some hours, or with fever or yellow eyes.' }; },
  (r) => { const a = ld(r, 8, 13); return { age: `${a} years`, who: pick(r, ['girl', 'boy']), story: 'Pain at the navel since morning, now right lower. No appetite, one vomit. Will not hop.', rows: [['Pulse', `${ld(r, 98, 116)}`], ['Temp', `${between(r, 38.1, 38.6, 1)}°C`, 'high'], ['White cells', `${ld(r, 112, 148) / 10} thousand`, 'high']], fate: 'surgeon', dx: 'Appendicitis, high score', why: 'Moved pain 1, appetite 1, vomit 1, tender 2, hop pain 2, fever 1, white cells 1: PAS 9.', next: 'Analgesia, call surgery, ultrasound if they want it.' }; },
  (r) => { const a = ld(r, 22, 38); return { age: `${a} years`, who: 'woman', story: `Left lower pain for ${ld(r, 5, 20)} hours. Has an IUD. Last period "about 6 weeks ago".`, rows: [['Pulse', `${ld(r, 84, 98)}`], ['Pressure', `${ld(r, 108, 122)}/70`], ['Belly', 'tender low on the left']], fate: 'test', dx: 'Ectopic pregnancy until shown otherwise', why: 'Stable, late period, one-sided pain. Contraception does not clear her.', next: 'Pregnancy test now, then pelvic ultrasound.' }; },
  (r) => { const a = ld(r, 24, 36); return { age: `${a} years`, who: 'woman', story: 'Sudden low pain, then fainted. Pain at the shoulder tip. Pregnancy test positive.', rows: [['Pulse', `${ld(r, 118, 136)}`, 'high'], ['Pressure', `${ld(r, 74, 88)}/44`, 'low'], ['Bedside scan', 'fluid between liver and kidney', 'high']], fate: 'surgeon', dx: 'Ruptured ectopic pregnancy', why: 'Shock, positive test and free fluid. Nothing more to find out.', next: 'Blood and gynecology in the room, operating theater. No wait for the hormone level.' }; },
  (r) => { const a = ld(r, 66, 84); return { age: `${a} years`, who: pick(r, ['man', 'woman']), story: 'First ever "kidney stone": left flank pain, then lightheaded on the stairs. Smoker.', rows: [['Pulse', `${ld(r, 96, 112)}`, 'high'], ['Pressure', `${ld(r, 82, 98)}/52`, 'low'], ['Bedside scan', `aorta ${between(r, 6.2, 8.6, 1)} cm`, 'high']], fate: 'surgeon', dx: 'Ruptured aneurysm', why: 'Aneurysm plus low pressure is a rupture. The leak hides behind the gut.', next: 'Vascular team now, blood ready, no chasing a normal pressure.' }; },
  (r) => { const a = ld(r, 68, 88); return { age: `${a} years`, who: pick(r, ['man', 'woman']), story: 'Terrible pain for 3 hours, belly soft. Atrial fibrillation, stopped the anticoagulant last month.', rows: [['Pulse', `${ld(r, 104, 128)} irregular`, 'high'], ['Lactate', `${between(r, 1.1, 1.9, 1)} mmol/L`], ['Creatinine', '1.9 mg/dL', 'high']], fate: 'test', dx: 'Clot in the gut artery', why: 'Pain out of proportion. A normal lactate and a weak kidney do not delay the scan.', next: 'CT angiography at once, with both surgeons warned.' }; },
  (r) => { const a = ld(r, 52, 70); return { age: `${a} years`, who: pick(r, ['man', 'woman']), story: 'Upper belly pressure with sweat and nausea for an hour. The belly is not tender.', rows: [['Pulse', `${ld(r, 52, 66)}`], ['Pressure', `${ld(r, 98, 112)}/64`], ['History', 'diabetes, smoker']], fate: 'test', dx: 'Heart attack, lower wall', why: 'Upper pain without tenderness in a person with diabetes: the heart comes first.', next: 'Twelve-lead ECG within 10 minutes.' }; },
  (r) => { const a = ld(r, 44, 72); return { age: `${a} years`, who: pick(r, ['man', 'woman']), story: 'Sudden stabbing upper pain 4 hours ago. Lies stiff, belly like a board. Takes ibuprofen daily.', rows: [['Pulse', `${ld(r, 108, 126)}`, 'high'], ['Temp', '37.8°C'], ['Upright film', 'no free air seen']], fate: 'surgeon', dx: 'Burst ulcer', why: 'Rigidity is peritonitis. The film misses free air in 15 to 70%.', next: 'Antibiotics and surgeon now; CT on the way if it costs no time.' }; },
  (r) => { const a = ld(r, 5, 11); return { age: `${a} months`, who: pick(r, ['baby girl', 'baby boy']), story: 'Screams and draws up the legs every 15 minutes, limp and pale between. Vomited milk twice.', rows: [['Pulse', `${ld(r, 142, 166)}`], ['Temp', '37.2°C'], ['Stool', 'normal so far']], fate: 'test', dx: 'Intussusception', why: 'Pain in waves with a sleepy baby between them. Bloody stool comes late or never.', next: 'Ultrasound now, fluid line, surgeon informed.' }; },
  (r) => { const d = ld(r, 3, 12); return { age: `${d} days`, who: pick(r, ['newborn girl', 'newborn boy']), story: 'Fed well until today. Two vomits, both bright green. Belly soft.', rows: [['Pulse', `${ld(r, 150, 172)}`], ['Film', 'ordinary gas'], ['Skin', 'cool feet', 'low']], fate: 'surgeon', dx: 'Twisted midgut until shown otherwise', why: 'Green vomit in a newborn. A plain film does not clear it.', next: 'Surgeon and contrast study at the same time, line and fluid.' }; },
  (r) => { const a = ld(r, 12, 17); return { age: `${a} years`, who: 'boy', story: 'Woke with left lower belly pain and vomited. Belly soft. When asked alone, he says one testis hurts.', rows: [['Pulse', `${ld(r, 92, 108)}`], ['Hours of pain', `${ld(r, 2, 5)}`], ['Exam', 'testis high and very tender', 'high']], fate: 'surgeon', dx: 'Torsion of the testis', why: 'The exam makes the diagnosis. Hours count.', next: 'Urology now, no wait for a scan.' }; },
  (r) => { const a = ld(r, 6, 14); return { age: `${a} years`, who: pick(r, ['girl', 'boy']), story: 'Belly pain and vomiting for a day, no diarrhea. Lost weight, up at night to urinate. Breathes deep and fast.', rows: [['Breaths', `${ld(r, 32, 42)}`, 'high'], ['Pulse', `${ld(r, 118, 138)}`, 'high'], ['Belly', 'mildly tender all over']], fate: 'test', dx: 'Diabetic ketoacidosis', why: 'Deep breathing and thirst are not a gut disease.', next: 'Fingerstick glucose and ketones before anything else.' }; },
  (r) => { const a = ld(r, 58, 80); return { age: `${a} years`, who: pick(r, ['man', 'woman']), story: 'Vomits, swollen belly, no stool for a day. A hard, sore lump in the groin that will not go back; skin over it dusky.', rows: [['Pulse', `${ld(r, 102, 122)}`, 'high'], ['Temp', '38.2°C', 'high'], ['Lactate', `${between(r, 2.3, 4.1, 1)} mmol/L`, 'high']], fate: 'surgeon', dx: 'Strangulated hernia', why: 'Stuck, sore, dusky, fever and lactate above 2: dead bowel is likely.', next: 'Surgeon now. Do not push it back.' }; },
];
export function makeStory(seed: number): Story { const r = rng(seed * 7 + 5); const order = seed % STORIES.length; r(); return STORIES[(order * 4 + 3) % STORIES.length](r); }

/* ───────── plain films ───────── */
export type FilmDx = 'normal' | 'sbo' | 'lbo' | 'sigmoid' | 'freeair' | 'coin' | 'magnets';
export const FILM_DX: FilmDx[] = ['normal', 'sbo', 'lbo', 'sigmoid', 'freeair', 'coin', 'magnets'];
export interface FilmCase { dx: FilmDx; width: number; levels: number; age: number; hint: string; jitter: number }
export function makeFilm(seed: number): FilmCase {
  const r = rng(seed * 13 + 2); const dx = FILM_DX[(seed * 3 + 1) % FILM_DX.length]; const child = dx === 'coin' || dx === 'magnets';
  const age = child ? between(r, 2, 6) : dx === 'sigmoid' ? between(r, 72, 88) : between(r, 34, 78);
  const hint = { normal: pick(r, ['Mild cramps, passing stool', 'Constipation, soft belly']), sbo: 'Cramps, green vomit, scar in the midline', lbo: 'Weeks of thinner stools, now none; swollen belly', sigmoid: 'From a care home, tight belly, no stool for 3 days', freeair: 'Sudden upper pain, belly like a board; film taken upright', coin: 'Playing with a purse; drooled, now well', magnets: 'Toy set with missing beads, belly pain for a day' }[dx];
  return { dx, width: dx === 'sbo' ? between(r, 3.4, 4.8, 1) : dx === 'lbo' ? between(r, 6.8, 8.8, 1) : dx === 'sigmoid' ? between(r, 10, 14, 1) : between(r, 1.8, 2.4, 1), levels: dx === 'sbo' ? between(r, 3, 5) : 0, age, hint, jitter: r() };
}
/** Upper limit of normal width, cm. */
export const WIDTH_LIMIT = { small: 3, colon: 6, cecum: 9 };

/* ───────── appendicitis ───────── */
export interface PasIn { cough: boolean; anorexia: boolean; fever: boolean; nausea: boolean; rlq: boolean; wbc: boolean; anc: boolean; migrate: boolean }
export const pas = (i: PasIn) => (i.cough ? 2 : 0) + (i.rlq ? 2 : 0) + [i.anorexia, i.fever, i.nausea, i.wbc, i.anc, i.migrate].filter(Boolean).length;
export interface AlvIn { migrate: boolean; anorexia: boolean; nausea: boolean; rlq: boolean; rebound: boolean; temp: boolean; wbc: boolean; shift: boolean }
export const alvarado = (i: AlvIn) => (i.rlq ? 2 : 0) + (i.wbc ? 2 : 0) + [i.migrate, i.anorexia, i.nausea, i.rebound, i.temp, i.shift].filter(Boolean).length;
export const pasZone = (s: number) => (s <= 2 ? 0 : s <= 6 ? 1 : 2);
export const alvZone = (s: number) => (s < 4 ? 0 : s <= 6 ? 1 : 2);
/** Chance that the appendix has burst after h hours of untreated symptoms (life table of one series: 2% by 36 h, then 5% per 12 h). */
export function burstChance(h: number, rr = 1) { const t = clamp(h, 0, 120); const early = 0.02 * Math.min(1, t / 36); const base = t <= 36 ? early : 1 - 0.98 * 0.95 ** ((t - 36) / 12); return Math.min(0.95, base * rr); }

/* ───────── doses ───────── */
/** Ceftriaxone for belly infection: child 50 to 75 mg/kg a day, never above the adult 2 g; adult 1 to 2 g. */
export function ceftriaxoneDay(kg: number, child: boolean): [number, number] { const w = clamp(kg, 3, 200); return child ? [Math.min(2000, round(w * 50)), Math.min(2000, round(w * 75))] : [1000, 2000]; }
/** Metronidazole per dose, given every 8 h: child 30 to 40 mg/kg a day in 3 doses, max 500 mg a dose. */
export function metronidazole(kg: number, child: boolean): [number, number] { const w = clamp(kg, 3, 200); return child ? [Math.min(500, round((w * 30) / 3)), Math.min(500, round((w * 40) / 3))] : [500, 500]; }
/** Octreotide in mcg: bolus and hourly range. */
export function octreotide(kg: number, child: boolean) { const w = clamp(kg, 3, 200); return child ? { bolus: Math.min(50, round(w)), lo: Math.min(50, round(w)), hi: Math.min(50, round(w * 3)) } : { bolus: 50, lo: 50, hi: 50 }; }

/* ───────── right upper ultrasound ───────── */
export type RuqDx = 'normal' | 'colic' | 'chole' | 'ductstone' | 'cholangitis';
export interface RuqCase { dx: RuqDx; age: number; stones: { x: number; y: number; r: number }[]; wall: number; fluid: boolean; duct: number; ductStone: boolean; murphy: boolean; temp: number; bili: number; wbc: number; hours: number; tilt: number }
export const RUQ_DX: RuqDx[] = ['normal', 'colic', 'chole', 'ductstone', 'cholangitis'];
export const ductLimit = (age: number) => 6 + Math.max(0, Math.floor((clamp(age, 0, 110) - 60) / 10));
export function makeRuq(seed: number): RuqCase {
  const r = rng(seed * 17 + 9); const dx = RUQ_DX[(seed * 2 + 1) % 5]; const age = between(r, 24, 79);
  const stoned = dx !== 'normal'; const n = stoned ? 1 + Math.floor(r() * 3) : 0; const wide = dx === 'ductstone' || dx === 'cholangitis';
  return { dx, age, stones: Array.from({ length: n }, (_, i) => ({ x: 116 + i * 19 + r() * 6, y: 122 + r() * 4, r: 4.5 + r() * 3.5 })), wall: dx === 'chole' ? between(r, 4.4, 7.4, 1) : between(r, 1.6, 2.8, 1), fluid: dx === 'chole', duct: wide ? between(r, ductLimit(age) + 2, 14, 1) : between(r, 2.8, 5.4, 1), ductStone: wide, murphy: dx === 'chole', temp: dx === 'cholangitis' ? between(r, 38.6, 39.8, 1) : dx === 'chole' ? between(r, 37.9, 38.6, 1) : between(r, 36.6, 37.3, 1), bili: wide ? between(r, 2.6, 6.8, 1) : between(r, 0.4, 1, 1), wbc: dx === 'cholangitis' || dx === 'chole' ? between(r, 13, 19, 1) : between(r, 5.6, 9.4, 1), hours: dx === 'colic' ? between(r, 1, 4) : dx === 'normal' ? between(r, 2, 30) : between(r, 12, 40), tilt: r() * 8 - 4 };
}

/* ───────── Tokyo criteria ───────── */
export interface TokyoIn { temp: number; chills: boolean; wbc: number; bili: number; lfts: boolean; dilated: boolean; cause: boolean; age: number; lowAlb: boolean; pressor: boolean; confused: boolean; lung: boolean; creat: number; inr: number; plt: number }
export function tokyo(i: TokyoIn) {
  const a = i.temp > 38 || i.chills || i.wbc < 4 || i.wbc > 10; const b = i.bili >= 2 || i.lfts; const c = i.dilated || i.cause;
  const dx: 'definite' | 'suspected' | 'none' = a && b && c ? 'definite' : a && (b || c) ? 'suspected' : 'none';
  const organs = [i.pressor && 'circulation: needs norepinephrine', i.confused && 'brain: clouded mind', i.lung && 'lungs: PaO2/FiO2 below 300', i.creat > 2 && 'kidneys: creatinine above 2.0 mg/dL', i.inr > 1.5 && 'liver: INR above 1.5', i.plt < 100 && 'blood: platelets below 100,000'].filter((x): x is string => !!x);
  const two = [(i.wbc > 12 || i.wbc < 4) && 'white cells above 12,000 or below 4,000', i.temp >= 39 && 'fever of 39°C or more', i.age >= 75 && 'age 75 or more', i.bili >= 5 && 'bilirubin 5 mg/dL or more', i.lowAlb && 'low albumin'].filter((x): x is string => !!x);
  const grade: 1 | 2 | 3 = organs.length ? 3 : two.length >= 2 ? 2 : 1;
  return { a, b, c, dx, organs, two, grade };
}

/* ───────── bleeding scores ───────── */
export interface GbsIn { bun: number; hb: number; sex: Sex; sbp: number; hr: number; melena: boolean; syncope: boolean; liver: boolean; heart: boolean }
export function gbsParts(i: GbsIn) {
  const bun = i.bun >= 70 ? 6 : i.bun >= 28 ? 4 : i.bun >= 22.4 ? 3 : i.bun >= 18.2 ? 2 : 0;
  const hb = i.sex === 'm' ? (i.hb < 10 ? 6 : i.hb < 12 ? 3 : i.hb < 13 ? 1 : 0) : i.hb < 10 ? 6 : i.hb < 12 ? 1 : 0;
  const sbp = i.sbp < 90 ? 3 : i.sbp < 100 ? 2 : i.sbp < 110 ? 1 : 0;
  return { bun, hb, sbp, hr: i.hr >= 100 ? 1 : 0, melena: i.melena ? 1 : 0, syncope: i.syncope ? 2 : 0, liver: i.liver ? 2 : 0, heart: i.heart ? 2 : 0 };
}
export const gbs = (i: GbsIn) => Object.values(gbsParts(i)).reduce((a, b) => a + b, 0);
/** Chance of needing treatment by scope, percent, below and at 7 or more: from 19% overall, sensitivity 80%, specificity 57%. */
export function scopeChance(prev = 0.19, sens = 0.8, spec = 0.57) { const hi = (sens * prev) / (sens * prev + (1 - spec) * (1 - prev)); const lo = ((1 - sens) * prev) / ((1 - sens) * prev + spec * (1 - prev)); return { lo: lo * 100, hi: hi * 100 }; }
export interface OakIn { age: number; male: boolean; before: boolean; hr: number; sbp: number; hb: number }
export function oakland(i: OakIn) {
  const age = i.age >= 70 ? 2 : i.age >= 40 ? 1 : 0; const hr = i.hr >= 110 ? 3 : i.hr >= 90 ? 2 : i.hr >= 70 ? 1 : 0;
  const sbp = i.sbp >= 160 ? 0 : i.sbp >= 130 ? 2 : i.sbp >= 120 ? 3 : i.sbp >= 90 ? 4 : 5;
  const hb = i.hb >= 16 ? 0 : i.hb >= 13 ? 4 : i.hb >= 11 ? 8 : i.hb >= 9 ? 13 : i.hb >= 7 ? 17 : 22;
  return age + (i.male ? 1 : 0) + (i.before ? 1 : 0) + hr + sbp + hb;
}

/* ───────── bleeding run: a schematic patient of 80 kg ───────── */
export type BleedKind = 'varix' | 'ulcer';
export interface Bleed { min: number; vol: number; cells: number; kind: BleedKind; stopped: boolean; octreo: number; abx: boolean; ppi: boolean; txa: boolean; units: number; clear: number; plasma: number; scopeAt: number; lost: number; dead: boolean }
export const NORMAL_VOL = 5600; // mL, 70 mL/kg at 80 kg
export const newBleed = (kind: BleedKind): Bleed => ({ min: 0, vol: NORMAL_VOL - 1500, cells: (NORMAL_VOL - 1500) * 0.138, kind, stopped: false, octreo: -1, abx: false, ppi: false, txa: false, units: 0, clear: 0, plasma: 0, scopeAt: -1, lost: 1500, dead: false });
/** g/dL of what circulates now. */
export const hbNow = (b: Bleed) => clamp((b.cells / Math.max(500, b.vol)) * 100, 1, 20);
export const fill = (b: Bleed) => clamp(b.vol / NORMAL_VOL, 0.2, 1.4);
/** mL per minute. Overfilling raises portal pressure in varices; octreotide lowers it. */
export function bleedRate(b: Bleed) {
  if (b.stopped || b.dead) return 0;
  const f = fill(b); const press = clamp((f - 0.45) / 0.45, 0.15, 1.7); let r = b.kind === 'varix' ? 17 : 12;
  r *= press; if (b.kind === 'varix' && hbNow(b) > 9 && f > 0.92) r *= 1.35; if (b.octreo >= 0 && b.kind === 'varix') r *= b.min - b.octreo > 10 ? 0.42 : 0.7;
  return r * Math.exp(-b.min / 420);
}
export function stepBleed(b: Bleed, dt: number): Bleed {
  if (b.dead) return b; const d = clamp(dt, 0, 5); if (d === 0) return b;
  const hb = hbNow(b) / 100; const out = bleedRate(b) * d; const shift = Math.max(0, NORMAL_VOL - b.vol) * 0.0016 * d; // fluid from the tissues
  const n = { ...b, min: b.min + d, vol: b.vol - out + shift, cells: Math.max(60, b.cells - out * hb), lost: b.lost + out };
  if (n.scopeAt >= 0 && n.min >= n.scopeAt) n.stopped = true;
  if (fill(n) < 0.42) n.dead = true;
  return n;
}
export type BleedAct = 'blood' | 'saline' | 'octreo' | 'abx' | 'ppi' | 'txa' | 'plasma' | 'scope';
export function actBleed(b: Bleed, a: BleedAct): Bleed {
  if (b.dead) return b;
  if (a === 'blood') return { ...b, units: b.units + 1, vol: b.vol + 330, cells: b.cells + 58 };
  if (a === 'saline') return { ...b, clear: b.clear + 500, vol: b.vol + 330 };
  if (a === 'plasma') return { ...b, plasma: b.plasma + 1, vol: b.vol + 250 };
  if (a === 'octreo') return b.octreo >= 0 ? b : { ...b, octreo: b.min };
  if (a === 'abx') return { ...b, abx: true };
  if (a === 'ppi') return { ...b, ppi: true };
  if (a === 'txa') return { ...b, txa: true };
  return b.scopeAt >= 0 ? b : { ...b, scopeAt: b.min + 45 };
}
export function bleedVitals(b: Bleed) {
  const f = fill(b); if (b.dead) return { hr: 0, sbp: 0, dbp: 0, spo2: 60, rr: 0 };
  const gap = clamp(1 - f, 0, 0.6); const hr = round(clamp(80 + gap * 210, 72, 158)); const sbp = round(clamp(124 - Math.max(0, gap - 0.1) * 190 + Math.max(0, f - 1) * 60, 46, 156));
  return { hr, sbp, dbp: round(sbp * 0.58), spo2: gap > 0.4 ? 91 : 97, rr: round(16 + gap * 34) };
}

/* ───────── blocked bowel ───────── */
export type Level = 'high' | 'low' | 'colonShut' | 'colonOpen';
export function blockState(level: Level, loop: boolean, h: number) {
  const t = clamp(h, 0, 72); const rise = (k: number) => 1 - Math.exp(-t / k);
  const small = level === 'high' ? 2.4 + 1.5 * rise(10) : level === 'low' ? 2.4 + 2.4 * rise(16) : level === 'colonOpen' ? 2.4 + 1.6 * rise(30) : 2.4;
  const colon = level === 'colonShut' ? 5 + 6.6 * rise(34) : level === 'colonOpen' ? 5 + 3 * rise(34) : 3.4 - 1.2 * rise(14);
  const vomitAt = { high: 1, low: 8, colonShut: 48, colonOpen: 24 }[level]; const danger = loop ? clamp((t - 3) / 9, 0, 1) : level === 'colonShut' ? clamp((t - 30) / 40, 0, 1) : clamp((t - 48) / 90, 0, 0.3);
  const swell = { high: 0.2, low: 0.75, colonShut: 1, colonOpen: 0.95 }[level] * rise(18);
  const vomit = t < vomitAt ? 'none yet' : level === 'high' ? 'early, green, a lot' : level === 'low' ? (t > 30 ? 'brown, foul' : 'green') : 'late, brown, foul';
  const dry = clamp(({ high: 0.8, low: 0.7, colonShut: 0.3, colonOpen: 0.45 }[level]) * rise(20), 0, 1);
  return { small: round(small, 1), colon: round(colon, 1), vomit, vomiting: t >= vomitAt, danger, swell, dry, hr: round(82 + dry * 24 + danger * 34), temp: round(37 + danger * 1.6, 1), lactate: round(1 + dry * 0.6 + Math.max(0, danger - 0.35) * 5, 1) };
}

/* ───────── starved bowel ───────── */
export type Isch = 'embolus' | 'thrombus' | 'vein' | 'low';
export const ISCH: Isch[] = ['embolus', 'thrombus', 'vein', 'low'];
/** Share of cases (%) and death after surgery (%). */
export const ISCH_DATA: Record<Isch, { share: string; death: number }> = { embolus: { share: 'about 50%', death: 54.1 }, thrombus: { share: '15 to 25%', death: 77.4 }, vein: { share: '5 to 15%', death: 32.1 }, low: { share: 'about 20%', death: 72.7 } };
/** Mortality multiplies by 2 for each 6 h of delay (WSES). Relative to a scan at once, capped for display. */
export const delayFactor = (h: number) => 2 ** (clamp(h, 0, 24) / 6);
/** Schematic lactate: normal for hours, then steep. */
export const gutLactate = (h: number, speed = 1) => round(1.2 + 7.5 / (1 + Math.exp(-(clamp(h, 0, 48) * speed - 9) / 1.9)), 1);
export interface IschCase { kind: Isch; text: string }
export function makeIsch(seed: number): IschCase {
  const r = rng(seed * 11 + 3); const kind = ISCH[(seed * 3 + 2) % 4]; const a = between(r, 58, 86);
  const text = { embolus: pick(r, [`${a} years, irregular pulse, stopped the anticoagulant. Sudden pain ${between(r, 2, 6)} hours ago, then one loose stool.`, `${a} years, heart attack 10 days ago. Sudden terrible pain, soft belly.`]), thrombus: pick(r, [`${a} years, smoker, leg artery disease. Months of pain after meals, 9 kg lost. Today the pain did not go away.`, `${a} years, two stents in the heart, afraid to eat because of cramps. Constant pain since last night.`]), vein: pick(r, [`${between(r, 26, 48)} years, on estrogen, a cousin had leg clots. Dull pain growing for ${between(r, 4, 8)} days, now bloody stool.`, `${between(r, 40, 60)} years, cirrhosis. Vague pain for a week, some vomiting.`]), low: pick(r, [`${a} years, day 3 in the ICU on norepinephrine for sepsis. Swollen belly, no longer tolerates tube feeds.`, `${a} years, on dialysis; pressure fell to 70 during the session. Belly pain since.`]) }[kind];
  return { kind, text };
}

/* ───────── aorta ───────── */
export interface AaaClass { id: 'normal' | 'wide' | 'small' | 'medium' | 'large' | 'repair'; name: string; plan: string; risk: string }
export function aaaClass(cm: number, sex: Sex = 'm'): AaaClass {
  const d = round(clamp(cm, 0.5, 15), 1);
  if (d < 2.5) return { id: 'normal', name: 'Normal width', plan: 'No follow-up for the aorta.', risk: 'none expected' };
  if (d < 3) return { id: 'wide', name: 'Wide, not yet an aneurysm', plan: 'Scan again after 10 years.', risk: 'very low' };
  if (d < 4) return { id: 'small', name: 'Small aneurysm', plan: 'Ultrasound every 3 years, stop smoking.', risk: 'very low' };
  if (d < 5) return { id: 'medium', name: 'Medium aneurysm', plan: 'Ultrasound every 12 months.', risk: 'low' };
  if (d < 5.5) return { id: 'large', name: 'Large aneurysm', plan: sex === 'f' ? 'Offer repair to a woman; otherwise scan every 6 months.' : 'Ultrasound every 6 months, vascular clinic.', risk: 'rising' };
  return { id: 'repair', name: 'At or above the repair limit', plan: 'Repair if fit: vascular surgeon this week without symptoms, now with symptoms.', risk: d < 6 ? 'about 9% a year' : d < 7 ? 'about 10% a year' : 'about 33% a year' };
}
export interface AaaCase { cm: number; lumen: number; cx: number; sex: Sex; age: number; unstable: boolean; story: string }
export function makeAaa(seed: number): AaaCase {
  const r = rng(seed * 19 + 4); const cm = seed % 5 === 2 ? between(r, 1.6, 2.3, 1) : between(r, 3.2, 8.4, 1); const unstable = cm >= 5.5 && r() < 0.6; const sex: Sex = r() < 0.35 ? 'f' : 'm';
  return { cm, lumen: cm < 3 ? 0.86 : between(r, 0.5, 0.74, 2), cx: between(r, 138, 164), sex, age: between(r, 62, 86), unstable, story: unstable ? pick(r, ['Flank pain and a faint. Pressure 86/50.', 'Sudden back pain, gray and sweating. Pressure 78/46.']) : cm < 3 ? 'Back pain after lifting. Pressure 138/82.' : pick(r, ['Constipation; the probe found this by chance. Pressure 142/84.', 'Knee pain, asked for a check: smoked for 30 years. Pressure 136/80.']) };
}

const noItems: PasIn = { cough: false, anorexia: false, fever: false, nausea: false, rlq: false, wbc: false, anc: false, migrate: false };
export const TESTS: SelfTest[] = [
  ['ab PAS all items = 10', pas({ cough: true, anorexia: true, fever: true, nausea: true, rlq: true, wbc: true, anc: true, migrate: true }), 10, 0],
  ['ab PAS question case = 8', pas({ ...noItems, cough: true, rlq: true, anorexia: true, nausea: true, wbc: true, migrate: true }), 8, 0],
  ['ab Alvarado all items = 10', alvarado({ migrate: true, anorexia: true, nausea: true, rlq: true, rebound: true, temp: true, wbc: true, shift: true }), 10, 0],
  ['ab Alvarado tenderness, white cells, nausea = 5', alvarado({ migrate: false, anorexia: false, nausea: true, rlq: true, rebound: false, temp: false, wbc: true, shift: false }), 5, 0],
  ['ab GBS maximum = 23', gbs({ bun: 80, hb: 6, sex: 'm', sbp: 70, hr: 130, melena: true, syncope: true, liver: true, heart: true }), 23, 0],
  ['ab GBS woman, all normal = 0', gbs({ bun: 12, hb: 13.4, sex: 'f', sbp: 122, hr: 82, melena: false, syncope: false, liver: false, heart: false }), 0, 0],
  ['ab GBS man BUN 25, Hb 11, SBP 95, HR 110, melena = 10', gbs({ bun: 25, hb: 11, sex: 'm', sbp: 95, hr: 110, melena: true, syncope: false, liver: false, heart: false }), 10, 0],
  ['ab ceftriaxone 12 kg low end = 600 mg a day', ceftriaxoneDay(12, true)[0], 600, 0],
  ['ab ceftriaxone 60 kg teen capped at 2 g', ceftriaxoneDay(60, true)[1], 2000, 0],
  ['ab metronidazole 12 kg = 120 mg a dose', metronidazole(12, true)[0], 120, 0],
  ['ab octreotide 11 kg child upper rate = 33 mcg/h', octreotide(11, true).hi, 33, 0],
  ['ab Oakland 45 y man, HR 80, SBP 135, Hb 14 = 9', oakland({ age: 45, male: true, before: false, hr: 80, sbp: 135, hb: 14 }), 9, 0],
  ['ab burst chance at 48 h = 6.9%', burstChance(48) * 100, 6.9, 0.01],
  ['ab duct limit at 72 = 7 mm', ductLimit(72), 7, 0],
  ['ab aneurysm 5.4 cm in a man is still watched', aaaClass(5.4).id === 'large' ? 1 : 0, 1, 0],
  ['ab aneurysm 5.5 cm reaches repair', aaaClass(5.5).id === 'repair' ? 1 : 0, 1, 0],
  ['ab scope chance at 7 or more = 30%', scopeChance().hi, 30.4, 0.1],
  ['ab Tokyo grade with one organ = 3', tokyo({ temp: 38.5, chills: false, wbc: 14, bili: 3, lfts: true, dilated: true, cause: true, age: 50, lowAlb: false, pressor: false, confused: false, lung: false, creat: 1, inr: 1.7, plt: 200 }).grade, 3, 0],
  ['ab delay of 12 h = 4-fold', delayFactor(12), 4, 1e-9],
];

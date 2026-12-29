import type { SelfTest } from './types';

/* Fever, sepsis and meningitis math. No React here. Sources: see content/domains/fv.ts and verified-fv.md. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round((v + Number.EPSILON) * k) / k; };
export function rand(seed: number) { let s = (Math.imul(seed + 11, 2654435761) >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const pick = <T,>(r: () => number, a: T[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
const between = (r: () => number, a: number, b: number) => a + r() * (b - a);
/** log-spaced draw, for counts that span decades */
const logb = (r: () => number, a: number, b: number) => Math.exp(between(r, Math.log(a), Math.log(b)));
export const ageDays = (d: number) => (d < 100 ? `${d} days` : `${Math.round(d / 30.4)} months`);

/* ───────── 1. febrile infant ───────── */
export type Csf = 'none' | 'normal' | 'abnormal' | 'traumatic';
export interface Infant { day: number; well: boolean; excluded: boolean; urine: boolean; hasPct: boolean; pct: number; anc: number; crp: number; temp: number; csf: Csf; hsv: boolean }
/** Share of febrile infants with bacteremia or bacterial meningitis, percent, by age band (12,846 infants). */
export const IBI: { from: number; to: number; pct: number }[] = [{ from: 8, to: 21, pct: 5.0 }, { from: 22, to: 28, pct: 3.7 }, { from: 29, to: 60, pct: 1.6 }];
export const ibiAt = (day: number) => IBI.find((b) => day >= b.from && day <= b.to)?.pct ?? null;
export function markers(i: Infant) {
  const hot: string[] = [];
  const cut = i.hasPct ? 4000 : 5200;
  if (i.hasPct && i.pct > 0.5) hot.push(`procalcitonin ${i.pct} is above 0.5 ng/mL`);
  if (i.anc > cut) hot.push(`neutrophils ${i.anc.toLocaleString('en-US')} are above ${cut.toLocaleString('en-US')}`);
  if (i.crp > 20) hot.push(`CRP ${i.crp} is above 20 mg/L`);
  if (i.temp > 38.5) hot.push(`temperature ${i.temp.toFixed(1)} °C is above 38.5`);
  return hot;
}
export type Do = 'yes' | 'offer' | 'no';
export type Abx = 'iv' | 'dose' | 'oral' | 'none';
export type Place = 'hospital' | 'either' | 'home';
export interface PathOut { band: string; urine: Do; blood: Do; labs: Do; lp: Do; hsv: Do; abx: Abx; place: Place; why: string[]; hot: string[]; outside: boolean }
export function infantPath(i: Infant): PathOut {
  const hot = markers(i); const why: string[] = [];
  const base = { urine: 'yes' as Do, blood: 'yes' as Do, labs: 'yes' as Do, hot };
  const hsv: Do = i.hsv ? 'yes' : i.day <= 28 && i.csf === 'abnormal' ? 'yes' : i.day <= 21 ? 'offer' : 'no';
  if (!i.well) return { ...base, band: 'Ill-looking', lp: 'yes', hsv: i.day <= 28 || i.hsv ? 'yes' : 'offer', abx: 'iv', place: 'hospital', outside: true, why: ['An ill-looking infant leaves every low-risk rule. Resuscitate, culture and treat within the hour; the spinal tap waits until breathing and circulation are safe.'] };
  if (i.excluded || i.day < 8) return { ...base, band: i.day < 8 ? 'First week' : 'Outside the guideline', lp: 'yes', hsv, abx: 'iv', place: 'hospital', outside: true, why: [i.day < 8 ? 'Under 8 days the AAP guideline does not apply. Hospitals treat these infants as newborn sepsis: full work-up, antibiotics, admission.' : 'Preterm birth, a focus of infection, immune compromise or a device takes the infant out of the guideline. Decide with the pediatric team; most get the full work-up.'] };
  if (i.day > 60) return { ...base, band: '61 to 90 days', blood: hot.length ? 'yes' : 'offer', labs: 'offer', lp: hot.length > 1 ? 'offer' : 'no', hsv: i.hsv ? 'yes' : 'no', abx: i.urine ? 'oral' : hot.length > 1 ? 'dose' : 'none', place: hot.length > 1 ? 'either' : 'home', outside: true, why: ['No US guideline covers 61 to 90 days. Urine is the test that finds most bacterial illness; many hospitals add blood tests until 90 days. Agree on a recheck in 24 hours.', ...(hot.length ? [`Raised: ${hot.join('; ')}.`] : [])] };
  if (i.day <= 21) return { ...base, band: '8 to 21 days', labs: 'offer', lp: 'yes', hsv, abx: 'iv', place: 'hospital', outside: false, why: ['At 8 to 21 days every infant gets urine, blood and spinal fluid, antibiotics and a bed. Markers may be sent but do not change this.', ...(hot.length ? [] : ['Normal markers do not send this infant home: all five bacteremias that the PECARN rule missed in 2026 were in this age band.'])] };
  const badCsf = i.csf === 'abnormal' || i.csf === 'traumatic';
  if (i.day <= 28) {
    const lp: Do = hot.length ? 'yes' : 'offer';
    why.push(hot.length ? `Spinal tap: ${hot.join('; ')}.` : 'All markers are normal, so the tap is a shared decision with the parents.');
    if (i.urine) why.push('A positive urine alone does not raise the risk of meningitis, but it does need treatment by vein or muscle at this age.');
    if (i.csf === 'normal' && !hot.length && !i.urine) { why.push('Normal spinal fluid and normal markers: one dose of ceftriaxone and home is allowed if the family can be back within 24 hours.'); return { ...base, band: '22 to 28 days', lp, hsv, abx: 'dose', place: 'either', outside: false, why }; }
    why.push(badCsf ? 'Spinal fluid with cells or blood: treat and stay in hospital.' : i.csf === 'none' ? 'Without a tap, observe in hospital.' : 'With a marker or the urine abnormal, treat and observe in hospital.');
    const quiet = i.csf === 'none' && !hot.length && !i.urine;
    if (quiet) why.push('With everything normal, you may watch in hospital without antibiotics.');
    return { ...base, band: '22 to 28 days', lp, hsv, abx: quiet ? 'none' : 'iv', place: 'hospital', outside: false, why };
  }
  if (badCsf) return { ...base, band: '29 to 60 days', lp: 'yes', hsv: i.hsv ? 'yes' : i.csf === 'abnormal' ? 'offer' : 'no', abx: 'iv', place: i.csf === 'abnormal' ? 'hospital' : 'either', outside: false, why: [i.csf === 'abnormal' ? 'Abnormal spinal fluid: meningitis doses and a hospital bed.' : 'A bloody tap cannot be read safely: give ceftriaxone, then watch in hospital or at home with a recheck in 24 hours.'] };
  if (hot.length) return { ...base, band: '29 to 60 days', lp: i.csf === 'normal' ? 'yes' : 'offer', hsv: i.hsv ? 'yes' : 'no', abx: 'dose', place: 'either', outside: false, why: [`Raised: ${hot.join('; ')}. A tap is a choice to discuss, and ceftriaxone is given.`, 'Watch in hospital, or at home with a sure recheck within 24 hours.'] };
  if (i.urine) return { ...base, band: '29 to 60 days', lp: 'no', hsv: i.hsv ? 'yes' : 'no', abx: 'oral', place: 'home', outside: false, why: ['Positive urine with normal markers: treat the urine by mouth, no tap, home, seen again within 12 to 24 hours.'] };
  return { ...base, band: '29 to 60 days', lp: 'no', hsv: i.hsv ? 'yes' : 'no', abx: 'none', place: 'home', outside: false, why: ['Urine and markers are normal: no tap, no antibiotic, home, seen again in 24 to 36 hours. The blood and urine cultures keep running.'] };
}
export interface InfantCase extends Infant { name: string; story: string; virus: string | null }
export function infantCase(seed: number): InfantCase {
  const r = rand(seed * 7 + 3); const band = seed % 3; // even spread across the three bands
  const day = Math.round(band === 0 ? between(r, 29, 60) : band === 1 ? between(r, 22, 28) : between(r, 8, 21));
  const k = r(); const hot = k < 0.4; const urine = r() < 0.3; const hasPct = r() < 0.75; const ill = r() < 0.12;
  const pct = hot && hasPct ? round(logb(r, 0.7, 9), 1) : round(between(r, 0.1, 0.4), 1);
  const cut = hasPct ? 4000 : 5200;
  const anc = Math.round((hot && (r() < 0.6 || !hasPct) ? between(r, cut + 400, 11000) : between(r, 1100, cut - 300)) / 100) * 100;
  const crp = hot && r() < 0.6 ? Math.round(between(r, 25, 90)) : Math.round(between(r, 1, 15));
  const temp = round(hot && r() < 0.4 ? between(r, 38.7, 39.6) : between(r, 38.0, 38.5), 1);
  const virus = r() < 0.35 ? pick(r, ['RSV', 'influenza A', 'rhinovirus', 'SARS-CoV-2']) : null;
  const name = pick(r, ['Amira', 'Theo', 'Lucia', 'Kofi', 'Mei', 'Jonah', 'Zahra', 'Mateo', 'Ines', 'Dev']);
  const story = ill ? pick(r, ['limp, gray around the mouth, weak cry', 'mottled, hard to wake for feeds', 'grunting, refill 4 seconds']) : pick(r, ['warm, feeds well, cries and settles', 'sleepy after feeds but wakes easily, pink inside the lips', 'sniffles, good suck, wet diapers', 'fussy, consoled in arms, normal tone']);
  return { day, well: !ill, excluded: false, urine, hasPct, pct, anc, crp, temp, csf: 'none', hsv: false, name, story, virus };
}
export interface Dose { drug: string; perKg: string; mg: number; every: number; route: string; note: string }
export function infantDoses(day: number, kg: number, cns: boolean, jaundice: boolean, hsv: boolean): Dose[] {
  const w = clamp(kg, 1.8, 8); const wk1 = day <= 7; const out: Dose[] = []; const mg = (n: number) => round(n * w);
  const noCtx = day <= 21 || (day <= 28 && (jaundice || cns));
  if (noCtx) {
    out.push(cns ? { drug: 'Ampicillin', perKg: wk1 ? '100 mg/kg' : '75 mg/kg', mg: mg(wk1 ? 100 : 75), every: wk1 ? 8 : 6, route: 'IV', note: 'Group B streptococcus and Listeria' } : { drug: 'Ampicillin', perKg: '50 mg/kg', mg: mg(50), every: 8, route: 'IV or IM', note: 'Group B streptococcus and Listeria' });
    out.push({ drug: 'Ceftazidime', perKg: '50 mg/kg', mg: mg(50), every: wk1 ? 12 : 8, route: 'IV', note: 'E. coli and other gram-negatives; reaches the spinal fluid' });
    if (!cns && day <= 21) out.push({ drug: 'or Gentamicin', perKg: '4 mg/kg', mg: round(4 * w, 1), every: 24, route: 'IV', note: 'Instead of ceftazidime when meningitis is not a concern; check levels' });
  } else if (cns) {
    out.push({ drug: 'Ceftriaxone', perKg: '100 mg/kg a day', mg: mg(50), every: 12, route: 'IV', note: '50 mg/kg each time, two times a day' });
    out.push({ drug: 'Vancomycin', perKg: '15 mg/kg', mg: mg(15), every: 6, route: 'IV', note: 'Resistant pneumococcus; some hospitals use 20 mg/kg every 8 hours' });
  } else out.push({ drug: 'Ceftriaxone', perKg: '50 mg/kg', mg: mg(50), every: 24, route: 'IV or IM', note: day <= 28 ? 'Only without jaundice and without calcium in the drip' : 'Urine or no focus' });
  if (hsv) out.push({ drug: 'Acyclovir', perKg: '20 mg/kg', mg: mg(20), every: 8, route: 'IV over 1 hour', note: 'Term infants; run fluids with it, since crystals injure the kidney' });
  return out;
}

/* ───────── 2. fever by day ───────── */
export type Sign = 'eyes' | 'rash' | 'mouth' | 'limbs' | 'node' | 'cough' | 'gut' | 'travel' | 'nomeasles' | 'covid' | 'tick' | 'petechiae' | 'shock' | 'limp' | 'neck';
export type Rank = 'act' | 'test' | 'watch' | 'far';
export interface DayDx { id: string; name: string; from: number; to: number; rank: Rank; why: string; next: string }
export const kdCount = (s: Sign[]) => (['eyes', 'rash', 'mouth', 'limbs', 'node'] as Sign[]).filter((x) => s.includes(x)).length;
export function feverDx(day: number, ageM: number, s: Sign[]): DayDx[] {
  const has = (x: Sign) => s.includes(x); const kd = kdCount(s); const out: DayDx[] = []; const infant = ageM < 12;
  const bad = has('petechiae') || has('shock') || has('neck');
  out.push({ id: 'ibi', name: 'Meningitis, sepsis', from: 1, to: 14, rank: bad ? 'act' : 'watch', why: bad ? 'A spreading non-blanching rash, shock or a stiff neck counts on any day.' : 'No day of fever excludes it. Look at the child each time.', next: bad ? 'Resuscitate, culture, ceftriaxone now.' : 'Reassess the looks, not the number.' });
  out.push({ id: 'uti', name: 'Urinary infection', from: 1, to: 14, rank: ageM < 24 && kd < 4 ? 'test' : 'watch', why: ageM < 24 ? 'Under 2 years the urine is the most common hidden bacterial source.' : 'Older children usually name the pain.', next: 'Catheter or clean-catch urine: cells plus culture.' });
  const kdRank: Rank = kd >= 4 && day >= 4 ? 'act' : (kd >= 2 && day >= 5) || (infant && day >= 7) ? 'test' : kd >= 2 ? 'watch' : 'far';
  out.push({ id: 'kd', name: 'Kawasaki disease', from: 4, to: 14, rank: kdRank, why: `${kd} of 5 features on day ${day}. Complete disease needs 4 with 4 days of fever; 2 or 3 at 5 days, or an infant with 7 unexplained days, opens the incomplete path.`, next: kdRank === 'act' ? 'Echo, IVIG 2 g/kg, aspirin, before day 10. Do not wait for the echo.' : kdRank === 'test' ? 'CRP and ESR; if CRP is 3 mg/dL or more or ESR 40 or more, count the other labs and get an echo.' : 'Count the features again each day; they come and go.' });
  const mm = [kd > 0, has('gut'), has('shock')].filter(Boolean).length;
  const mis: Rank = has('covid') && mm >= 2 ? 'act' : has('covid') && has('gut') ? 'test' : mm === 3 ? 'test' : 'far';
  out.push({ id: 'misc', name: 'MIS-C', from: 1, to: 14, rank: mis, why: has('covid') ? `COVID-19 within 60 days plus ${mm} organ group${mm === 1 ? '' : 's'} here; the definition needs 2 of 5 and CRP 3 mg/dL or more.` : 'Needs a link to SARS-CoV-2 within 60 days. Rare since 2022.', next: 'CRP, platelets, lymphocytes, troponin, echo; IVIG with the ICU team.' });
  const me: Rank = has('cough') && has('rash') ? (has('nomeasles') || day <= 7 ? 'act' : 'test') : has('nomeasles') && has('cough') ? 'test' : 'far';
  out.push({ id: 'measles', name: 'Measles', from: 1, to: 8, rank: me, why: 'Two to four days of fever, cough, runny nose and red eyes, then a rash from the hairline down. Contagious from 4 days before to 4 days after the rash.', next: 'Mask and airborne room at the door, call the health department, throat swab for PCR, vitamin A if admitted.' });
  out.push({ id: 'malaria', name: 'Malaria', from: 1, to: 14, rank: has('travel') ? 'act' : 'far', why: has('travel') ? 'Any fever after a malaria area is malaria until three smears say no. It counts on every day of fever.' : 'No travel, so very unlikely.', next: 'Smear with parasite percentage now, repeated every 12 to 24 hours to three sets.' });
  out.push({ id: 'rmsf', name: 'Spotted fever', from: 1, to: 10, rank: has('tick') ? 'act' : has('petechiae') ? 'test' : 'far', why: 'Rash comes 2 to 4 days after the fever and fewer than half have it in the first 3 days, so do not wait for spots.', next: 'Doxycycline 2.2 mg/kg twice a day (max 100 mg) at any age, before any test is back.' });
  out.push({ id: 'deep', name: 'Bone, joint, abscess', from: 3, to: 14, rank: has('limp') ? (day >= 2 ? 'act' : 'test') : day >= 7 ? 'test' : 'watch', why: has('limp') ? 'Fever with a limb the child will not use is infection of bone or joint until shown otherwise.' : 'Fever that lasts a week with no source: look for a hidden pocket.', next: 'Exam of every bone and joint, CRP, blood culture, picture of the sore spot.' });
  const o: Record<Rank, number> = { act: 0, test: 1, watch: 2, far: 3 };
  return out.sort((a, b) => o[a.rank] - o[b.rank]);
}
/** Weight bands used by two US children's hospitals (lb): [from kg, acetaminophen mg, ibuprofen mg]. */
export const ANTI: { lo: number; hi: number; apap: number; ibu: number }[] = [
  { lo: 5.4, hi: 8.1, apap: 80, ibu: 50 }, { lo: 8.1, hi: 10.9, apap: 120, ibu: 75 }, { lo: 10.9, hi: 16.3, apap: 160, ibu: 100 }, { lo: 16.3, hi: 21.7, apap: 240, ibu: 150 },
  { lo: 21.7, hi: 27.2, apap: 320, ibu: 200 }, { lo: 27.2, hi: 32.6, apap: 400, ibu: 250 }, { lo: 32.6, hi: 43.5, apap: 480, ibu: 300 }, { lo: 43.5, hi: 999, apap: 650, ibu: 400 }];
export type Product = 'apap' | 'ibu' | 'ibudrops';
export const STRENGTH: Record<Product, { mg: number; ml: number; label: string }> = { apap: { mg: 160, ml: 5, label: '160 mg per 5 mL' }, ibu: { mg: 100, ml: 5, label: '100 mg per 5 mL' }, ibudrops: { mg: 50, ml: 1.25, label: '50 mg per 1.25 mL' } };
export function antipyretic(kg: number, ageM: number, p: Product) {
  const drug = p === 'apap' ? 'apap' : 'ibu'; const b = ANTI.find((x) => kg >= x.lo && kg < x.hi);
  if (!b || (drug === 'ibu' && ageM < 6) || (drug === 'apap' && ageM < 3)) return null;
  const mg = drug === 'apap' ? b.apap : b.ibu; const s = STRENGTH[p];
  return { mg, ml: round((mg * s.ml) / s.mg, 3), perKg: round(mg / kg, 1), every: drug === 'apap' ? [4, 6] : [6, 8], maxDoses: drug === 'apap' ? 5 : 4 };
}
export const capDose = (kg: number, perKg: number, max: number) => Math.min(max, Math.round(kg * perKg));

/* ───────── 3. sepsis ───────── */
export const PHX_MAP: { lab: string; two: number; one: number }[] = [
  { lab: 'under 1 month', two: 17, one: 30 }, { lab: '1 to 11 months', two: 25, one: 38 }, { lab: '1 year', two: 31, one: 43 }, { lab: '2 to 4 years', two: 32, one: 44 }, { lab: '5 to 11 years', two: 36, one: 48 }, { lab: '12 to 17 years', two: 38, one: 51 }];
export interface Phx { band: number; sf: number; support: boolean; vent: boolean; map: number; lact: number; vaso: number; plt: number; inr: number; dd: boolean; fib: boolean; gcs: number; fixed: boolean }
export function phoenix(p: Phx) {
  const b = PHX_MAP[clamp(p.band, 0, 5)];
  const resp = p.vent && p.sf < 148 ? 3 : p.vent && p.sf <= 220 ? 2 : (p.support || p.vent) && p.sf < 292 ? 1 : 0;
  const mapPt = p.map < b.two ? 2 : p.map <= b.one ? 1 : 0; const lac = p.lact >= 11 ? 2 : p.lact >= 5 ? 1 : 0; const vas = Math.min(2, p.vaso);
  const cv = mapPt + lac + vas;
  const coag = Math.min(2, (p.plt < 100 ? 1 : 0) + (p.inr > 1.3 ? 1 : 0) + (p.dd ? 1 : 0) + (p.fib ? 1 : 0));
  const neuro = p.fixed ? 2 : p.gcs <= 10 ? 1 : 0; const total = resp + cv + coag + neuro;
  return { resp, cv, mapPt, lac, vas, coag, neuro, total, sepsis: total >= 2, shock: total >= 2 && cv >= 1 };
}
export interface Organs { pf: number; support: boolean; plt: number; bili: number; map: number; ne: number; second: boolean; gcs: number; delirium: boolean; cr: number; rrt: boolean }
const band = (v: number, cuts: number[]) => cuts.filter((c) => v > c).length;
export function sofa1(o: Organs) {
  const resp = o.pf < 100 && o.support ? 4 : o.pf < 200 && o.support ? 3 : o.pf < 300 ? 2 : o.pf < 400 ? 1 : 0;
  const plt = o.plt < 20 ? 4 : o.plt < 50 ? 3 : o.plt < 100 ? 2 : o.plt < 150 ? 1 : 0;
  const bili = o.bili > 12 ? 4 : o.bili >= 6 ? 3 : o.bili >= 2 ? 2 : o.bili >= 1.2 ? 1 : 0;
  const cv = o.ne > 0.1 ? 4 : o.ne > 0 ? 3 : o.map < 70 ? 1 : 0;
  const cns = o.gcs < 6 ? 4 : o.gcs <= 9 ? 3 : o.gcs <= 12 ? 2 : o.gcs <= 14 ? 1 : 0;
  const cr = o.cr > 5 ? 4 : o.cr >= 3.5 ? 3 : o.cr >= 2 ? 2 : o.cr >= 1.2 ? 1 : 0;
  return { resp, cv, cns, cr, bili, plt, total: resp + cv + cns + cr + bili + plt };
}
export function sofa2(o: Organs) {
  const resp = o.pf <= 75 && o.support ? 4 : o.pf <= 150 && o.support ? 3 : o.pf <= 225 ? 2 : o.pf <= 300 ? 1 : 0;
  const plt = o.plt <= 50 ? 4 : o.plt <= 80 ? 3 : o.plt <= 100 ? 2 : o.plt <= 150 ? 1 : 0;
  const bili = band(o.bili, [1.2, 3, 6, 12]);
  const first = o.ne > 0.4 ? 4 : o.ne > 0.2 ? 3 : o.ne > 0 ? 2 : 0;
  const cv = first ? Math.min(4, first + (o.second ? 1 : 0)) : o.second ? 2 : o.map < 70 ? 1 : 0;
  const g = o.gcs <= 5 ? 4 : o.gcs <= 8 ? 3 : o.gcs <= 12 ? 2 : o.gcs <= 14 ? 1 : 0;
  const cns = Math.max(g, o.delirium ? 1 : 0);
  const cr = o.rrt ? 4 : band(o.cr, [1.2, 2, 3.5]);
  return { resp, cv, cns, cr, bili, plt, total: resp + cv + cns + cr + bili + plt };
}
/** One bolus in mL, 10 mL/kg for a child; adults here use 500 mL steps. */
export const bolusMl = (kg: number, perKg = 10) => Math.round(kg * perKg);
export type Who = 'adult' | 'child';
export interface Pt { who: Who; kg: number; map0: number; hr0: number; target: number; leak: number; heart: number }
export const PTS: Record<Who, Pt & { name: string; story: string; source: string; fix: string }> = {
  adult: { who: 'adult', kg: 70, map0: 74, hr0: 88, target: 62, leak: 0.0035, heart: 38, name: 'Mrs. Osei, 72 years, 70 kg', story: 'Three days of flank pain, now confused. Dark brown skin, cool hands. Kidney stone last year.', source: 'infected, blocked kidney', fix: 'Drain the kidney (stent or nephrostomy)' },
  child: { who: 'child', kg: 18, map0: 68, hr0: 105, target: 50, leak: 0.003, heart: 62, name: 'Leo, 5 years, 18 kg', story: 'High fever and belly pain for two days, now sleepy and mottled. Light skin. Recent chickenpox with one hot, swollen spot on the thigh.', source: 'abscess in the thigh', fix: 'Open and drain the thigh' },
};
export type Act = 'culture' | 'lactate' | 'abx' | 'bolus' | 'up' | 'down' | 'steroid' | 'source';
export interface Ev { at: number; a: Act }
export interface Body { map: number; sbp: number; dbp: number; hr: number; spo2: number; rr: number; refill: number; lactate: number; fluid: number; press: number; burden: number; temp: number; gcs: number }
const doseOf = (evs: Ev[], t: number) => clamp(evs.filter((e) => e.at <= t).reduce((d, e) => d + (e.a === 'up' ? 0.05 : e.a === 'down' ? -0.05 : 0), 0), 0, 0.6);
/** Teaching model of septic shock: infection load opens vessels, fluid leaks, a pressor closes vessels, extra fluid floods the lung. */
export function sepsisBody(w: Who, t: number, evs: Ev[]): Body {
  const p = PTS[w]; const T = clamp(t, 0, 180); let load = 0.62, vol = 0, owed = 0.35, given = 0, press = 0;
  const abx = evs.find((e) => e.a === 'abx')?.at ?? 1e9; const src = evs.find((e) => e.a === 'source')?.at ?? 1e9; const st = evs.find((e) => e.a === 'steroid')?.at ?? 1e9;
  for (let m = 0; m < T; m++) {
    evs.forEach((e) => { if (e.a === 'bolus' && e.at >= m && e.at < m + 1) given += 1; });
    const per = w === 'adult' ? 500 / p.kg : 10;
    const run = evs.filter((e) => e.a === 'bolus' && m >= e.at && m < e.at + 10).length; vol += (run * per) / 10;
    vol -= vol * p.leak * (0.5 + load);
    const kill = (m > abx + 20 ? 0.0032 : 0) + (m > src + 10 ? 0.003 : 0);
    load = clamp(load + (load < 1.15 ? 0.0022 : 0) - kill * (0.4 + load), 0.12, 1.2);
    press += (doseOf(evs, m) - press) * 0.35;
    const tone = Math.min(1, press / 0.25); const m0 = p.map0 - 34 * load + 15 * (1 - Math.exp(-vol / 14)) + 24 * tone * (0.55 + 0.45 * (1 - Math.exp(-vol / 12)));
    owed = clamp(owed + (m0 < p.target ? 0.0035 : -0.0045) + 0.0008 * load, 0.05, 1.4);
  }
  const tone = Math.min(1, press / 0.25); const help = T > st + 30 && press >= 0.2 ? 3 : 0;
  const map = clamp(p.map0 - 34 * load + 15 * (1 - Math.exp(-vol / 14)) + 24 * tone * (0.55 + 0.45 * (1 - Math.exp(-vol / 12))) + help, 28, 98);
  const flood = Math.max(0, vol - p.heart * 0.62) / 10;
  const refill = clamp(1.4 + 3.6 * owed + (map < p.target ? 0.8 : 0) + (tone > 0.8 && vol < 10 ? 1 : 0), 1.5, 7);
  const pp = clamp(26 + vol * 0.35 - load * 8 + tone * 4, 16, 48);
  return { map: Math.round(map), sbp: Math.round(map + (pp * 2) / 3), dbp: Math.round(map - pp / 3), hr: Math.round(clamp(p.hr0 + 46 * load + 18 * owed - Math.min(16, vol * 0.5) - 5 * tone, 70, 190)), spo2: Math.round(clamp(96 - 6 * flood - 1.5 * load, 78, 99)), rr: Math.round(clamp((w === 'adult' ? 16 : 22) + 9 * load + 6 * owed + 5 * flood, 12, 60)), refill: round(refill, 1), lactate: round(clamp(0.9 + 5.2 * owed, 0.8, 9), 1), fluid: given * (w === 'adult' ? 500 : bolusMl(p.kg)), press: round(doseOf(evs, T), 2), burden: round(load, 2), temp: round(38.0 + 1.3 * Math.min(1, load), 1), gcs: owed > 1 ? 12 : owed > 0.6 ? 13 : owed > 0.3 ? 14 : 15 };
}
export interface Mark { ok: boolean; what: string; why: string }
export function sepsisGrade(w: Who, evs: Ev[]): Mark[] {
  const p = PTS[w]; const at = (a: Act) => evs.find((e) => e.a === a)?.at; const b = sepsisBody(w, 180, evs);
  const cu = at('culture'), ab = at('abx'), up = at('up'), so = at('source'), st = at('steroid'), la = at('lactate');
  const perKg = b.fluid / p.kg; let low = 0; for (let m = 30; m <= 180; m += 10) if (sepsisBody(w, m, evs).map < p.target) low += 10;
  return [
    { ok: ab !== undefined && ab <= 60, what: ab === undefined ? 'No antibiotic was given' : `Antibiotic at ${Math.round(ab)} minutes`, why: 'Shock from infection: within 1 hour of recognition (strong advice, adults and children, 2026).' },
    { ok: cu !== undefined && (ab === undefined || cu <= ab), what: cu === undefined ? 'No blood culture' : `Culture at ${Math.round(cu)} minutes`, why: 'Before the antibiotic when that does not delay it.' },
    { ok: la !== undefined && la <= 60, what: la === undefined ? 'Lactate not measured' : `Lactate at ${Math.round(la)} minutes`, why: 'It shows how deep the shock is and defines septic shock in adults.' },
    w === 'adult' ? { ok: perKg >= 14 && perKg <= 45, what: `Fluid ${b.fluid} mL (${round(perKg)} mL/kg)`, why: 'SSC 2026 suggests at least 30 mL/kg in 3 hours, with frequent checks. CLOVERS and ARISE FLUIDS found no loss with less fluid and an early pressor, so 14 to 45 mL/kg passes here.' } : { ok: perKg >= 20 && perKg <= 60, what: `Fluid ${b.fluid} mL (${round(perKg)} mL/kg)`, why: 'Boluses of 10 to 20 mL/kg, up to 40 to 60 mL/kg in the first hour, checked after each.' },
    { ok: low <= 40, what: low <= 40 ? 'Pressure held for most of the run' : `About ${low} minutes under the target of ${p.target}`, why: w === 'adult' ? 'From age 65 a mean pressure of 60 to 65 is enough. Start norepinephrine in an arm vein instead of waiting for a central line.' : 'No proven target for children. This run uses 50, just above the Phoenix cut of 48 at this age. Epinephrine or norepinephrine may start in an arm vein.' },
    { ok: b.spo2 >= 92, what: `Oxygen saturation ${b.spo2}% at 3 hours`, why: 'Falling saturation after boluses, crackles or a growing liver means stop the fluid.' },
    { ok: so !== undefined, what: so === undefined ? 'The source is still there' : `Source control at ${Math.round(so)} minutes`, why: `${p.source}: antibiotics alone do not empty a closed space.` },
    { ok: st === undefined || (up !== undefined && b.press >= 0.25), what: st === undefined ? 'No steroid: fine unless the pressor stays high' : 'Hydrocortisone given', why: w === 'adult' ? 'Adults: 200 mg a day when norepinephrine stays at 0.25 mcg/kg/min or more for 4 hours.' : 'Children: only for shock that resists fluid and pressors, or known adrenal disease.' },
  ];
}
export type Src = 'lung' | 'urine' | 'belly' | 'skin' | 'brain' | 'line' | 'joint';
export interface Hunt { src: Src; who: string; story: string; clues: string[]; age: number; kg: number; hr: number; sbp: number; dbp: number; rr: number; spo2: number; temp: number }
export const HUNT: Record<Src, { name: string; drug: string; child: string; control: string; region: string }> = {
  lung: { name: 'Lung', drug: 'Ceftriaxone 2 g and azithromycin 500 mg IV', child: 'Ceftriaxone 50 mg/kg IV (max 2 g)', control: 'Drain a large effusion or empyema.', region: 'chest' },
  urine: { name: 'Urine and kidney', drug: 'Ceftriaxone 2 g IV', child: 'Ceftriaxone 50 mg/kg IV (max 2 g)', control: 'Ultrasound or CT for a blocked kidney; drain it the same day.', region: 'lowerBack' },
  belly: { name: 'Belly', drug: 'Ceftriaxone 2 g and metronidazole 500 mg IV', child: 'Hospital belly regimen with anaerobic cover', control: 'Surgeon now: perforation, dead bowel, blocked bile duct.', region: 'abdomen' },
  skin: { name: 'Skin and soft tissue', drug: 'Vancomycin plus piperacillin-tazobactam 4.5 g IV, and clindamycin when tissue is dying', child: 'The same plan by weight, with the surgeon', control: 'Pain beyond the skin signs means surgery, not a scan first.', region: 'shin' },
  brain: { name: 'Meninges', drug: 'Ceftriaxone 2 g and vancomycin IV with dexamethasone 10 mg', child: 'Ceftriaxone 100 mg/kg a day (max 4 g), vancomycin 15 mg/kg every 6 hours', control: 'Spinal tap when safe. Droplet precautions for 24 hours.', region: 'neck' },
  line: { name: 'Central line', drug: 'Vancomycin plus cefepime 2 g IV', child: 'Vancomycin 15 mg/kg plus cefepime 50 mg/kg IV (max 2 g)', control: 'Culture every lumen, then take the line out once other access is in.', region: 'chest' },
  joint: { name: 'Bone or joint', drug: 'Vancomycin plus ceftriaxone 2 g IV after the tap', child: 'Hospital bone and joint regimen after cultures', control: 'Tap and wash out the joint.', region: 'knee' },
};
const STORIES: [Src, string, number, number, string, string[]][] = [
  ['lung', 'Mr. Patel, 58', 58, 80, 'Fever and sharp right-sided chest pain since yesterday.', ['Rust-colored sputum', 'Crackles at the right base', 'Needs 3 L of oxygen']],
  ['lung', 'Aiyana, 4 years', 4, 16, 'Five days of cold, then high fever and belly pain.', ['Grunting, ribs pulling in', 'Dull left base', 'Belly soft when she is calm']],
  ['urine', 'Mrs. Larsen, 81', 81, 58, 'Found confused by her neighbor. No complaint she can name.', ['Tender right flank', 'Shaking chills', 'Cloudy urine, nitrite positive']],
  ['urine', 'Yusuf, 9 months', 0.75, 8.6, 'Fever 39.6 for two days, vomits, no cough, no rash.', ['Ears and throat normal', 'Uncircumcised', 'Catheter urine full of white cells']],
  ['belly', 'Ms. Romero, 67', 67, 74, 'Pain under the right ribs, then chills.', ['Yellow eyes', 'Dark urine', 'Guarding under the right ribs']],
  ['belly', 'Dylan, 10 years', 10, 34, 'Belly pain for three days. Yesterday the pain eased for an hour, then spread.', ['Lies still, hurts to cough', 'Rigid belly', 'No appetite, vomiting']],
  ['skin', 'Mr. Jackson, 49', 49, 95, 'Diabetes. Leg pain since the morning that no pill touches.', ['Skin only faintly dusky on dark brown skin', 'Pain far past the red edge', 'Sodium 128']],
  ['skin', 'Ella, 5 years', 5, 19, 'Day 4 of chickenpox. The fever came back.', ['One swollen hot thigh', 'Screams when it is touched', 'Will not stand']],
  ['brain', 'Noor, 19', 19, 60, 'College student. Headache since breakfast, now hard to wake.', ['Neck stiff', 'Tiny purple spots inside the lids and on the ankles', 'Light hurts']],
  ['brain', 'Baby Sam, 5 months', 0.42, 7, 'Fever, high cry, will not feed.', ['Full, tense soft spot', 'Cries more when picked up', 'Ears normal']],
  ['line', 'Mr. Kim, 61', 61, 68, 'Shook hard 20 minutes after his port was flushed.', ['Port placed 3 weeks ago', 'Lungs, urine and belly quiet', 'Site looks normal']],
  ['line', 'Grace, 7 years', 7, 22, 'Feeds through a central line. Fever and rigors when the night feed starts.', ['Short gut since birth', 'No other focus', 'Site a little red']],
  ['joint', 'Mr. Dubois, 70', 70, 82, 'Rheumatoid arthritis. One knee is far worse than the rest.', ['Hot, tense knee', 'Any movement hurts', 'New steroid injection last week']],
  ['joint', 'Tariq, 3 years', 3, 14, 'Stopped walking this morning.', ['Holds the hip bent and turned out', 'Cries when it is moved', 'Fever 39.2']],
];
export function hunt(seed: number): Hunt {
  const r = rand(seed * 5 + 1); const [src, who, age, kg, story, clues] = STORIES[(seed * 5 + 3) % STORIES.length]; const kid = age < 12;
  const hr = Math.round(kid ? between(r, 140, 178) : between(r, 108, 138)); const sbp = Math.round(kid ? between(r, 74, 96) : between(r, 78, 104));
  return { src, who, story, clues, age, kg, hr, sbp, dbp: Math.round(sbp * between(r, 0.42, 0.56)), rr: Math.round(kid ? between(r, 34, 56) : between(r, 22, 32)), spo2: Math.round(src === 'lung' ? between(r, 86, 91) : between(r, 94, 98)), temp: round(between(r, 38.6, 40.1), 1) };
}

/* ───────── 4. meningitis ───────── */
export const correctedWbc = (wbc: number, rbc: number, ratio = 500) => Math.max(0, Math.round(wbc - rbc / ratio));
export const correctedProtein = (prot: number, rbc: number) => Math.max(0, Math.round(prot - (1.1 * rbc) / 1000));
export const wbcLimit = (ageD: number) => (ageD <= 28 ? 19 : ageD <= 56 ? 9 : 5);
export const proteinLimit = (ageD: number) => (ageD <= 28 ? 115 : ageD <= 56 ? 89 : 45);
export type CsfDx = 'normal' | 'bacterial' | 'viral' | 'hsv' | 'tb' | 'traumatic';
export interface CsfCase { dx: CsfDx; ageD: number; who: string; story: string; wbc: number; neut: number; rbc: number; last: number; prot: number; gluc: number; serum: number; gram: 'none' | 'diplo-pos' | 'diplo-neg' | 'rods-neg' | 'cocci-pos'; op: number }
export function csfCase(seed: number): CsfCase {
  const r = rand(seed * 9 + 5); const dx = (['bacterial', 'viral', 'traumatic', 'hsv', 'normal', 'tb'] as CsfDx[])[(seed * 5 + 1) % 6];
  const baby = dx !== 'tb' && r() < 0.45; const ageD = baby ? Math.round(between(r, 9, 56)) : Math.round(between(r, dx === 'tb' ? 3 : 2, dx === 'hsv' ? 68 : 60)) * 365;
  const who = baby ? `${ageD} days old` : `${Math.round(ageD / 365)} years old`; const serum = Math.round(between(r, 78, 126));
  const c: CsfCase = { dx, ageD, who, story: '', wbc: 0, neut: 0, rbc: Math.round(between(r, 0, 8)), last: 0, prot: 0, gluc: 0, serum, gram: 'none', op: Math.round(between(r, 9, 19)) };
  if (dx === 'bacterial') { c.wbc = Math.round(logb(r, 900, 6000)); c.neut = Math.round(between(r, 82, 95)); c.prot = Math.round(between(r, 160, 420)); c.gluc = Math.round(serum * between(r, 0.08, 0.3)); c.op = Math.round(between(r, 26, 44)); c.gram = r() < 0.75 ? (baby ? pick(r, ['cocci-pos', 'rods-neg']) : pick(r, ['diplo-pos', 'diplo-neg'])) : 'none'; c.story = baby ? 'Fever, poor feeding, tense soft spot.' : 'A day of headache, fever and a stiff neck, now drowsy.'; }
  if (dx === 'viral') { c.wbc = Math.round(logb(r, 60, 600)); c.neut = Math.round(between(r, 12, 44)); c.prot = Math.round(baby ? between(r, 60, 110) : between(r, 45, 85)); c.gluc = Math.round(serum * between(r, 0.55, 0.7)); c.story = baby ? 'August. Fever, fussy, a sister with hand, foot and mouth disease.' : 'August. Headache and light hurts, awake and clear.'; }
  if (dx === 'hsv') { c.wbc = Math.round(logb(r, 40, 400)); c.neut = Math.round(between(r, 8, 30)); c.rbc = Math.round(logb(r, 60, 900)); c.prot = Math.round(baby ? between(r, 140, 240) : between(r, 70, 160)); c.gluc = Math.round(serum * between(r, 0.5, 0.65)); c.story = baby ? 'A twitching arm at home, low platelets, ALT raised.' : 'Fever and two days of odd behavior, then a seizure of the right face and arm.'; }
  if (dx === 'tb') { c.wbc = Math.round(logb(r, 90, 420)); c.neut = Math.round(between(r, 10, 35)); c.prot = Math.round(between(r, 160, 420)); c.gluc = Math.round(serum * between(r, 0.15, 0.32)); c.op = Math.round(between(r, 24, 38)); c.story = 'Three weeks of low fever, weight loss and headache, now double vision.'; }
  if (dx === 'normal') { c.wbc = Math.round(between(r, 0, wbcLimit(ageD) * 0.6)); c.neut = 0; c.prot = Math.round(baby ? between(r, 45, 85) : between(r, 20, 40)); c.gluc = Math.round(serum * between(r, 0.6, 0.72)); c.story = baby ? 'Fever 38.2, raised procalcitonin, looks well.' : 'Fever and headache with influenza.'; }
  if (dx === 'traumatic') { c.rbc = Math.round(logb(r, 12000, 60000)); const own = Math.round(between(r, 0, wbcLimit(ageD) * 0.5)); c.wbc = Math.round(c.rbc / 877 + own); c.neut = Math.round(between(r, 45, 65)); c.prot = Math.round((baby ? 65 : 32) + (1.1 * c.rbc) / 1000); c.gluc = Math.round(serum * between(r, 0.58, 0.7)); c.story = baby ? 'Fever 38.6, wriggled during the tap.' : 'Fever and headache; the third pass got fluid.'; }
  c.last = dx === 'traumatic' ? Math.round(c.rbc * between(r, 0.08, 0.3)) : c.rbc;
  return c;
}
export interface MDose { drug: string; how: string; mg: number; every: number; max: string; why: string }
/** Empiric meningitis doses over 1 month; younger infants use infantDoses. */
export function meningDoses(ageM: number, kg: number, risk: boolean, allergy: boolean): MDose[] {
  const adult = ageM >= 216; const out: MDose[] = []; const y = ageM / 12;
  const dexa = adult ? 10 : Math.min(10, round(0.15 * kg, 1));
  if (ageM >= 3) out.push({ drug: 'Dexamethasone', how: adult ? '10 mg' : '0.15 mg/kg', mg: dexa, every: 6, max: '10 mg', why: 'Before or with the first antibiotic. Stop if the germ is not pneumococcus or Hib.' });
  if (!allergy) out.push({ drug: 'Ceftriaxone', how: adult ? '2 g' : '50 mg/kg', mg: adult ? 2000 : Math.min(2000, Math.round(50 * kg)), every: 12, max: '4 g a day', why: 'Pneumococcus, meningococcus, Hib. The US label allows a first dose of 100 mg/kg (max 4 g).' });
  out.push({ drug: 'Vancomycin', how: adult ? '15 to 20 mg/kg' : '15 mg/kg', mg: Math.min(2000, Math.round(15 * kg)), every: adult ? 8 : 6, max: '2 g a dose', why: 'Pneumococcus that resists ceftriaxone. Then by blood levels.' });
  if (y > 50 || risk) out.push({ drug: 'Ampicillin', how: adult ? '2 g' : '75 mg/kg', mg: adult ? 2000 : Math.min(2000, Math.round(75 * kg)), every: adult ? 4 : 6, max: '12 g a day', why: 'Listeria: over 50 years, pregnancy, alcohol dependence, weak cell immunity.' });
  return out;
}
export interface LpIn { focal: boolean; seizure: boolean; gcs: number; papill: boolean; immune: boolean; cnsHx: boolean; shock: boolean; purpura: boolean; site: boolean }
export function lpPlan(i: LpIn) {
  const idsa = [i.immune && 'weak immunity', i.cnsHx && 'known brain disease', i.seizure && 'new seizure within a week', i.papill && 'swollen disc', i.gcs < 15 && 'reduced consciousness', i.focal && 'focal deficit'].filter(Boolean) as string[];
  const escmid = [i.focal && 'focal deficit', i.seizure && 'new seizure', i.gcs < 10 && 'GCS under 10', i.immune && 'severe weak immunity'].filter(Boolean) as string[];
  const nice = [i.focal && 'new focal sign', i.seizure && 'seizure as a focal sign', i.gcs <= 9 && 'GCS 9 or less'].filter(Boolean) as string[];
  const hold = [i.shock && 'shock: resuscitate first', i.purpura && 'spreading purpura', i.site && 'infected skin at the site'].filter(Boolean) as string[];
  return { idsa, escmid, nice, hold, path: hold.length ? 'hold' as const : idsa.length ? 'ct' as const : 'lp' as const };
}

const phx0: Phx = { band: 4, sf: 200, support: true, vent: true, map: 40, lact: 6, vaso: 1, plt: 80, inr: 1.5, dd: true, fib: false, gcs: 9, fixed: false };
const org: Organs = { pf: 140, support: true, plt: 78, bili: 3.4, map: 60, ne: 0.15, second: true, gcs: 9, delirium: false, cr: 2.1, rrt: false };
export const TESTS: SelfTest[] = [
  ['Phoenix: lung 2, heart 3, blood 2, brain 1 = 8', phoenix(phx0).total, 8, 0],
  ['Phoenix: MAP 40 at 5 to 11 years scores 1', phoenix(phx0).mapPt, 1, 0],
  ['CSF cells: 60 minus 20,000/500 = 20', correctedWbc(60, 20000), 20, 0],
  ['CSF protein: 120 minus 1.1 x 20 = 98', correctedProtein(120, 20000), 98, 0],
  ['Ceftriaxone 100 mg/kg at 52 kg is capped at 4,000 mg', capDose(52, 100, 4000), 4000, 0],
  ['Bolus 10 mL/kg at 18 kg = 180 mL', bolusMl(18), 180, 0],
  ['SOFA-2 heart: norepinephrine 0.15 plus a second drug = 3', sofa2(org).cv, 3, 0],
  ['Old SOFA heart: norepinephrine 0.15 = 4', sofa1(org).cv, 4, 0],
  ['SOFA-2 platelets 78 = 3', sofa2(org).plt, 3, 0],
  ['Infant ampicillin, meningitis, day 14, 3.6 kg: 270 mg', infantDoses(14, 3.6, true, false, false)[0].mg, 270, 0],
  ['Acetaminophen 12 kg: 5 mL of 160 mg per 5 mL', antipyretic(12, 20, 'apap')!.ml, 5, 0.001],
  ['Dexamethasone 0.15 mg/kg at 20 kg = 3 mg', meningDoses(60, 20, false, false)[0].mg, 3, 0.001],
];

/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { Monitor, type Vitals } from '@/components/ed/Monitor';
import { TwelveLead } from '@/components/ed/Ecg';
import { ChestFilm, type ChestFinding } from '@/components/ed/Xray';
import { dir, measureBeat, patternBeat, patternStrip, scale, type BeatParams, type Lead, type PatternId } from '@/lib/ecg';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ASSAYS, KILLERS, addRs, agePts, aorticStep, clamp, esmoLoadMg, heart, postTest, pump, reperfuse, rnd, shares, strongest, tnk, tropZone, ufhBolus, ufhRate, wallStress,
  type AorticRx, type AorticState, type Assay, type Killer, type Weights, type Zone,
} from '@/lib/clinical/cp';

const RED = 'hsl(352 72% 50%)';
const GREEN = 'hsl(150 60% 36%)';
const AMBER = 'hsl(36 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 55%)';
const press = (fn: () => void) => ({ role: 'button', tabIndex: 0, onClick: fn, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });
function Chip({ on, onClick, children, disabled }: { on?: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return <button type="button" aria-pressed={!!on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition disabled:opacity-50 sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{children}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
const Score = ({ right, n }: { right: number; n: number }) => <span className="text-xs tabular-nums text-muted-foreground" aria-live="polite">Score {right} of {n}</span>;

/* ═════════════ killer-board ═════════════ */
const KNAME: Record<Killer, string> = { acs: 'Heart attack', pe: 'Pulmonary embolism', aorta: 'Aortic dissection', tension: 'Tension pneumothorax', tamponade: 'Tamponade', eso: 'Esophageal rupture', other: 'None of the six' };
const KHUE: Record<Killer, number> = { acs: 0, pe: 220, aorta: 345, tension: 190, tamponade: 275, eso: 36, other: 150 };
type TestId = 'exam' | 'ecg' | 'pocus' | 'film' | 'trop' | 'ct';
const TESTS_K: { id: TestId; l: string; min: number }[] = [
  { id: 'exam', l: 'Neck, chest, four limbs', min: 1 }, { id: 'ecg', l: '12-lead ECG', min: 3 }, { id: 'pocus', l: 'Bedside ultrasound', min: 4 },
  { id: 'film', l: 'Chest film', min: 15 }, { id: 'ct', l: 'CT with contrast', min: 35 }, { id: 'trop', l: 'hs-troponin', min: 45 },
];
interface Clue { text: string; w: Weights }
interface KCase {
  who: string; story: Clue; v: Vitals; fall: number; ecg: PatternId; ecgO?: Partial<BeatParams>; film: ChestFinding; side?: 'left' | 'right';
  res: Record<TestId, Clue>; act: string; why: string;
}
const N_EXAM: Clue = { text: 'Neck veins flat. Breath sounds equal. Pulses equal. No murmur.', w: { tension: 0.05, tamponade: 0.25, aorta: 0.7 } };
const N_POCUS: Clue = { text: 'No fluid round the heart. Lung slides on both sides. Right ventricle not enlarged. Root 3.2 cm.', w: { tamponade: 0.03, tension: 0.04, pe: 0.6, aorta: 0.6 } };
const N_FILM: Clue = { text: 'No abnormality seen.', w: { tension: 0.03, eso: 0.4, aorta: 0.5, tamponade: 0.7 } };
const N_ECG: Clue = { text: 'Sinus rhythm, no ischemia.', w: { acs: 0.4 } };
const N_CT: Clue = { text: 'Aorta, lung arteries, pleura and mediastinum normal.', w: { aorta: 0.02, pe: 0.07, tension: 0.02, eso: 0.05, tamponade: 0.05 } };
const N_TROP: Clue = { text: 'Low, no change on the second sample.', w: { acs: 0.05, aorta: 0.8, pe: 0.8 } };
const KC: Record<Killer, KCase[]> = {
  acs: [
    { who: '63-year-old man', story: { text: 'Pressure in the chest and right arm for 50 minutes, sweating. It built up over minutes.', w: { acs: 4, aorta: 0.5, tension: 0.2, eso: 0.4, pe: 0.5, other: 0.5 } }, v: { hr: 66, sbp: 118, dbp: 74, spo2: 96, rr: 18 }, fall: 0.2, ecg: 'stemi-inferior', film: 'normal', res: { exam: N_EXAM, ecg: { text: 'ST elevation in II, III, aVF. ST depression in aVL.', w: { acs: 20, aorta: 1.5, other: 0.1, pe: 0.1, tamponade: 0.2, tension: 0.2, eso: 0.2 } }, pocus: { text: 'Lower wall of the heart hardly moves. No fluid. Root 3.3 cm.', w: { acs: 5, tamponade: 0.03, tension: 0.04, aorta: 0.6, pe: 0.4 } }, film: N_FILM, trop: { text: 'High and rising.', w: { acs: 10, other: 0.1, eso: 0.2 } }, ct: N_CT } , act: 'Aspirin, heparin, cath lab now. Record V4R.', why: 'Inferior ST elevation with a mirror image in aVL. Troponin was not needed.' },
    { who: '54-year-old woman', story: { text: 'Tight chest and jaw with nausea for 2 hours. She calls it indigestion.', w: { acs: 2.5, aorta: 0.6, tension: 0.2, eso: 0.8, pe: 0.7 } }, v: { hr: 88, sbp: 152, dbp: 88, spo2: 97, rr: 18 }, fall: 0.2, ecg: 'de-winter', film: 'normal', res: { exam: N_EXAM, ecg: { text: 'V2 to V4: ST slopes up from below the line into tall T waves. No ST elevation.', w: { acs: 18, other: 0.15, pe: 0.2, aorta: 0.5 } }, pocus: { text: 'Front wall of the heart moves poorly. No fluid.', w: { acs: 5, tamponade: 0.03, tension: 0.04, aorta: 0.6 } }, film: N_FILM, trop: { text: 'Normal first sample, raised second sample.', w: { acs: 9, other: 0.1 } }, ct: N_CT }, act: 'Cath lab now: de Winter pattern, LAD.', why: 'No ST elevation, but the pattern means a blocked LAD.' },
  ],
  pe: [
    { who: '38-year-old woman', story: { text: 'Breathless since this morning with pain on breathing in. Leg in a cast for 2 weeks.', w: { pe: 6, acs: 0.3, aorta: 0.3, tension: 0.8, tamponade: 0.6, eso: 0.2 } }, v: { hr: 118, sbp: 108, dbp: 72, spo2: 90, rr: 28 }, fall: 0.4, ecg: 'pe', film: 'normal', res: { exam: { text: 'Clear lungs on both sides. The leg above the cast is swollen.', w: { pe: 4, tension: 0.04, tamponade: 0.4, eso: 0.3 } }, ecg: { text: 'Sinus tachycardia, T inversion V1 to V4, S wave in I.', w: { pe: 5, acs: 0.6 } }, pocus: { text: 'Right ventricle as large as the left. Lung slides. No fluid.', w: { pe: 8, tension: 0.04, tamponade: 0.03, acs: 0.5 } }, film: N_FILM, trop: { text: 'Slightly raised, little change.', w: { acs: 0.8, other: 0.5 } }, ct: { text: 'Clot in both main lung arteries.', w: { pe: 60, aorta: 0.02, other: 0.03, acs: 0.1 } } }, act: 'Oxygen, monitored bed, embolism team. Treatment: Cardio Master.', why: 'Low SpO2 with clear lungs and a clean film, a large right ventricle and a reason to clot.' },
  ],
  aorta: [
    { who: '60-year-old man', story: { text: 'Tearing pain between the shoulder blades, worst in the first second, while lifting a box.', w: { aorta: 9, acs: 0.4, pe: 0.3, tension: 0.8, eso: 0.5, other: 0.5 } }, v: { hr: 104, sbp: 186, dbp: 98, spo2: 97, rr: 20 }, fall: 0.3, ecg: 'lvh', film: 'wide-mediastinum', res: { exam: { text: 'Right arm 186, left arm 138 systolic. Soft murmur after the second heart sound.', w: { aorta: 10, acs: 0.5, other: 0.3 } }, ecg: { text: 'Large voltages from old hypertension. No new ischemia.', w: { acs: 0.5 } }, pocus: { text: 'Root 4.6 cm with a thin moving line inside. No fluid.', w: { aorta: 15, tamponade: 0.05, tension: 0.04 } }, film: { text: 'Wide mediastinum.', w: { aorta: 4, tension: 0.03 } }, trop: { text: 'Low.', w: { acs: 0.1 } }, ct: { text: 'Flap from the root to the arch: type A.', w: { aorta: 80, other: 0.02, acs: 0.1, pe: 0.02 } } }, act: 'Opioid, esmolol to a pulse of 60 to 80, then systolic under 120. Heart surgeon now.', why: 'Pain that peaks at once, unequal arms and a flap.' },
    { who: '19-year-old man, very tall', story: { text: 'Sudden severe chest pain at rest. His father had an operation on the aorta.', w: { aorta: 6, tension: 1.6, acs: 0.1, pe: 0.5, eso: 0.2 } }, v: { hr: 98, sbp: 138, dbp: 52, spo2: 98, rr: 18 }, fall: 0.3, ecg: 'normal', film: 'normal', res: { exam: { text: 'Long fingers. Equal breath sounds. Murmur after the second heart sound.', w: { aorta: 6, tension: 0.05, other: 0.4 } }, ecg: N_ECG, pocus: { text: 'Root 5.2 cm. A little valve leak. No fluid.', w: { aorta: 12, tamponade: 0.05, tension: 0.04 } }, film: N_FILM, trop: N_TROP, ct: { text: 'Flap in a wide root: type A.', w: { aorta: 80, other: 0.02 } } }, act: 'Same drugs, same surgeon. Test the family.', why: 'Marfan features and family history. His film and ECG were normal.' },
  ],
  tension: [
    { who: '17-year-old boy', story: { text: 'Sudden right chest pain while playing trumpet. He can barely speak.', w: { tension: 8, pe: 1.2, acs: 0.1, aorta: 0.8, eso: 0.3 } }, v: { hr: 142, sbp: 88, dbp: 52, spo2: 83, rr: 38 }, fall: 3.2, ecg: 'normal', film: 'tension', side: 'right', res: { exam: { text: 'No breath sounds on the right. Trachea to the left. Full neck veins.', w: { tension: 30, tamponade: 0.4, other: 0.05, acs: 0.1, pe: 0.1, aorta: 0.1 } }, ecg: { text: 'Fast sinus rhythm.', w: { acs: 0.4 } }, pocus: { text: 'No lung sliding on the right. No fluid round the heart.', w: { tension: 15, tamponade: 0.03 } }, film: { text: 'Collapsed right lung, heart pushed to the left. He got worse while waiting for it.', w: { tension: 60, other: 0.02 } }, trop: N_TROP, ct: { text: 'He should not be in the scanner.', w: { tension: 60 } } }, act: 'Decompress the right chest now, then a chest tube.', why: 'One silent side, low pressure and full neck veins. The exam was enough.' },
    { who: '44-year-old woman', story: { text: 'Chest pain and rising breathlessness after a fall on her left side.', w: { tension: 5, aorta: 1.2, pe: 0.7, acs: 0.3, eso: 0.3, tamponade: 1.3 } }, v: { hr: 134, sbp: 84, dbp: 56, spo2: 86, rr: 34 }, fall: 2.8, ecg: 'normal', film: 'tension', side: 'left', res: { exam: { text: 'No breath sounds on the left. Skin crackles over the ribs. Full neck veins.', w: { tension: 25, eso: 1, other: 0.05, acs: 0.1, pe: 0.1 } }, ecg: { text: 'Fast sinus rhythm.', w: { acs: 0.4 } }, pocus: { text: 'No lung sliding on the left. No fluid round the heart.', w: { tension: 15, tamponade: 0.03 } }, film: { text: 'Collapsed left lung, heart pushed to the right. She got worse while waiting.', w: { tension: 60, other: 0.02 } }, trop: N_TROP, ct: { text: 'She should not be in the scanner.', w: { tension: 60 } } }, act: 'Decompress the left chest now, then a chest tube.', why: 'Injury, one silent side and shock.' },
  ],
  tamponade: [
    { who: '57-year-old woman', story: { text: 'Two days of heavy chest and breathlessness. She is treated for breast cancer.', w: { tamponade: 4, pe: 3, acs: 0.6, aorta: 0.4, tension: 0.4, eso: 0.3 } }, v: { hr: 122, sbp: 90, dbp: 72, spo2: 95, rr: 26 }, fall: 1.2, ecg: 'normal', ecgO: { qrsAmp: 0.42, tAmp: 0.12, septal: 0.05, terminal: 0.07 }, film: 'cardiomegaly', res: { exam: { text: 'Full neck veins, quiet heart, clear lungs. The pulse fades with each breath in.', w: { tamponade: 14, pe: 1.2, tension: 0.1, other: 0.1, acs: 0.3 } }, ecg: { text: 'Fast rhythm with small QRS in every lead.', w: { tamponade: 6, acs: 0.4 } }, pocus: { text: 'Dark ring of fluid round the heart. Right side caves in between beats.', w: { tamponade: 40, pe: 0.1, tension: 0.04, other: 0.05 } }, film: { text: 'Large round heart, clear lungs.', w: { tamponade: 5, tension: 0.03 } }, trop: { text: 'Low.', w: { acs: 0.1 } }, ct: { text: 'Large fluid collection round the heart. Slow, and she had to lie flat.', w: { tamponade: 40, pe: 0.05 } } }, act: 'Small fluid bolus, drain under ultrasound. No drugs that lower preload.', why: 'Full neck veins, quiet heart, low voltage, fluid with collapse.' },
  ],
  eso: [
    { who: '49-year-old man', story: { text: 'Vomited hard five times after a dinner. Then sudden pain low in the chest.', w: { eso: 14, acs: 0.7, aorta: 0.8, pe: 0.4, tension: 0.8 } }, v: { hr: 116, sbp: 106, dbp: 64, spo2: 94, rr: 26, tempC: 37.9 }, fall: 0.4, ecg: 'normal', film: 'effusion', side: 'left', res: { exam: { text: 'Crackling under the skin of the neck. Dull left base.', w: { eso: 12, tension: 0.8, acs: 0.1, pe: 0.3, other: 0.1 } }, ecg: { text: 'Fast sinus rhythm.', w: { acs: 0.4 } }, pocus: { text: 'Fluid in the left chest. Heart normal.', w: { eso: 4, tamponade: 0.03, tension: 0.04 } }, film: { text: 'Left effusion.', w: { eso: 5, tension: 0.03, pe: 1.2 } }, trop: N_TROP, ct: { text: 'Air and fluid beside a torn lower esophagus.', w: { eso: 90, other: 0.02, aorta: 0.02, pe: 0.05 } } }, act: 'Nothing by mouth, broad antibiotics, surgeon now.', why: 'Vomiting first, then pain, then air under the skin.' },
  ],
  other: [
    { who: '15-year-old girl', story: { text: 'Sharp pain left of the breastbone for 3 days, worse on moving and coughing. No fainting. Swims without pain.', w: { other: 6, acs: 0.05, pe: 0.6, aorta: 0.1, tension: 0.3, eso: 0.2, tamponade: 0.3 } }, v: { hr: 76, sbp: 112, dbp: 68, spo2: 99, rr: 16 }, fall: 0, ecg: 'normal', film: 'normal', res: { exam: { text: 'Pressing the third rib gives her pain. Everything else is normal.', w: { other: 4, tension: 0.05, tamponade: 0.2, aorta: 0.5 } }, ecg: N_ECG, pocus: N_POCUS, film: N_FILM, trop: N_TROP, ct: { text: 'Normal, and a chest radiation dose she did not need.', w: N_CT.w } }, act: 'Explain, ibuprofen, review if it changes. No troponin, no CT.', why: 'Chest wall pain with no red flag. Most of these tests were not needed.' },
    { who: '26-year-old man', story: { text: 'Sharp central pain for 2 days, better sitting forward. A cold last week.', w: { other: 5, tamponade: 1.4, acs: 0.3, aorta: 0.4, pe: 0.8, tension: 0.3, eso: 0.3 } }, v: { hr: 92, sbp: 124, dbp: 76, spo2: 98, rr: 16, tempC: 37.4 }, fall: 0, ecg: 'pericarditis', film: 'normal', res: { exam: { text: 'A scratchy rub with each beat. Neck veins flat.', w: { other: 6, tamponade: 0.4, tension: 0.05 } }, ecg: { text: 'ST elevation in most leads, PR depression, no mirror image except aVR.', w: { other: 8, acs: 0.5 } }, pocus: { text: 'Thin rim of fluid. No collapse.', w: { other: 2, tamponade: 0.15, tension: 0.04 } }, film: N_FILM, trop: N_TROP, ct: N_CT }, act: 'Pericarditis: anti-inflammatory plus colchicine. Home if no high-risk feature.', why: 'Position, rub and widespread ST change.' },
  ],
};
function makeK(seed: number): { truth: Killer; c: KCase } {
  const r = rnd(seed * 7919 + 13); r();
  const truth = KILLERS[Math.min(6, Math.floor(r() * 7))], list = KC[truth], base = list[Math.min(list.length - 1, Math.floor(r() * list.length))];
  const j = (n: number) => Math.round((r() - 0.5) * n);
  return { truth, c: { ...base, v: { ...base.v, hr: base.v.hr + j(8), sbp: base.v.sbp + j(8), dbp: base.v.dbp + j(4), rr: base.v.rr + j(3) } } };
}
function KillerBoard() {
  const [seed, setSeed] = useState(2);
  const [done, setDone] = useState<TestId[]>([]);
  const [show, setShow] = useState<TestId | null>(null);
  const [pick, setPick] = useState<Killer | null>(null);
  const [tally, setTally] = useState({ right: 0, n: 0 });
  const { truth, c } = useMemo(() => makeK(seed), [seed]);
  const min = done.reduce((a, t) => a + (TESTS_K.find((x) => x.id === t)?.min ?? 0), 0);
  const drop = Math.min(c.v.sbp - 46, c.fall * min);
  const v: Vitals = { ...c.v, sbp: Math.round(c.v.sbp - drop), dbp: Math.round(Math.max(26, c.v.dbp - drop * 0.55)), hr: Math.round(Math.min(168, c.v.hr + drop * 0.5)), spo2: Math.round(clamp(c.v.spo2 - c.fall * min * 0.35, 58, 100)) };
  const p = shares([c.story.w, ...done.map((t) => c.res[t].w)]);
  const order = (t: TestId) => { if (!done.includes(t)) setDone([...done, t]); setShow(t); };
  const next = () => { setSeed(seed + 1); setDone([]); setShow(null); setPick(null); };
  const commit = (k: Killer) => { if (pick) return; setPick(k); setTally({ right: tally.right + (k === truth ? 1 : 0), n: tally.n + 1 }); };
  const crash = c.fall >= 1 && min >= 15;
  return (
    <Frame id="killer-board" title="Six killers, one patient" sub="Read the story, order what you need, watch the odds move, then commit. Every test costs minutes." src={['cp-hsia2016', 'cp-ecdp2022', 'cp-aorta2022']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><span className="font-semibold">{c.who}.</span> {c.story.text}</div>
          <Monitor v={v} seed={seed} alarm={{ hr: v.hr > 110, bp: v.sbp < 95 || v.sbp > 180, spo2: v.spo2 < 92, rr: v.rr > 24 }} />
          <div className="flex flex-wrap gap-1.5">{TESTS_K.map((t) => <Chip key={t.id} on={done.includes(t.id)} onClick={() => order(t.id)}>{t.l} <span className="text-muted-foreground">{t.min} min</span></Chip>)}</div>
          <div aria-live="polite" className="text-sm">
            {show ? <><span className="font-semibold">{TESTS_K.find((t) => t.id === show)?.l}:</span> {c.res[show].text}</> : <span className="text-muted-foreground">No test ordered yet.</span>}
          </div>
          {show === 'ecg' && <TwelveLead spec={patternStrip(c.ecg, c.ecgO ?? {}, clamp(v.hr, 40, 180))} title="ECG of this patient" />}
          {show === 'film' && <ChestFilm finding={c.film} side={c.side ?? 'left'} size={0.6} title="Chest film of this patient" />}
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex items-center justify-between text-sm"><span className="font-semibold">Odds now</span><span className="tabular-nums">{min} min used</span></div>
          <div className="space-y-1.5">
            {KILLERS.map((k) => (
              <button key={k} type="button" disabled={!!pick} onClick={() => commit(k)} aria-label={`Commit to ${KNAME[k]}, now ${Math.round(p[k] * 100)} percent`} className={cn('relative block w-full overflow-hidden rounded-lg border px-2.5 py-1.5 text-left text-sm transition', !pick && 'hover:border-primary', pick && k === truth && 'border-emerald-500 ring-1 ring-emerald-500', pick === k && k !== truth && 'border-rose-500')}>
                <span className="absolute inset-y-0 left-0 transition-all" style={{ width: `${(p[k] * 100).toFixed(1)}%`, background: `hsl(${KHUE[k]} 70% 50% / 0.28)` }} />
                <span className="relative flex justify-between gap-2"><span>{KNAME[k]}{pick && k === truth ? ' (correct)' : ''}{pick === k && k !== truth ? ' (your answer)' : ''}</span><span className="tabular-nums">{p[k] < 0.01 ? 'under 1' : Math.round(p[k] * 100)}%</span></span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Tap a bar to commit. The starting odds are for a sick patient in the resuscitation room, and the weights are teaching values.</p>
          {pick && (
            <Verdict tone={pick === truth ? (crash ? 'warn' : 'ok') : 'stop'} title={pick === truth ? `Right: ${KNAME[truth]}` : `It was: ${KNAME[truth]}`}>
              <p>{c.why}</p><p className="mt-1 font-medium">{c.act}</p>
              {crash && <p className="mt-1">You used {min} minutes while the pressure fell to {v.sbp}. This one is treated on the exam and ultrasound.</p>}
            </Verdict>
          )}
          <div className="flex items-center justify-between gap-2"><Button variant="soft" onClick={next}>New patient</Button><Score {...tally} /></div>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ pain-map ═════════════ */
interface PainItem { id: string; l: string; lr: number; ci: string; note: string }
const PAIN: PainItem[] = [
  { id: 'rarm', l: 'Right arm or shoulder', lr: 4.7, ci: '1.9 to 12', note: 'Strongest single word in the story.' },
  { id: 'larm', l: 'Left arm', lr: 2.3, ci: '1.7 to 3.1', note: 'Famous, but weaker than the right arm.' },
  { id: 'both', l: 'Both arms', lr: 2.6, ci: '1.8 to 3.7', note: 'For acute coronary syndrome in the 2015 review; 7.1 for infarction in an older one.' },
  { id: 'leg', l: 'Artery disease in the legs', lr: 2.7, ci: '1.5 to 4.8', note: 'A fact from the past history, not from the pain.' },
  { id: 'stress', l: 'Earlier abnormal stress test', lr: 3.1, ci: '2.0 to 4.7', note: 'Ask for old results.' },
  { id: 'std', l: 'ST depression on the ECG', lr: 5.3, ci: '2.1 to 8.6', note: 'The ECG beats every word.' },
  { id: 'pleur', l: 'Worse on breathing in', lr: 0.2, ci: '0.2 to 0.3', note: 'Lowers the odds. Think lung, pericardium, wall.' },
  { id: 'sharp', l: 'Sharp or stabbing', lr: 0.3, ci: '0.2 to 0.5', note: 'In some speech "sharp" means severe. Ask.' },
  { id: 'pos', l: 'Changes with position', lr: 0.3, ci: '0.2 to 0.4', note: 'Better sitting forward: pericarditis.' },
  { id: 'tender', l: 'Tender chest wall', lr: 0.3, ci: '0.1 to 1.1', note: 'The interval crosses 1: it cannot clear the heart.' },
];
const logit = (p: number) => Math.log(p / (1 - p));
function Nomogram({ pre, lr, post }: { pre: number; lr: number; post: number }) {
  const K = 21, cy = 124, yl = (p: number) => cy + logit(p) * K, yr = (p: number) => cy - logit(p) * K, ym = (l: number) => cy - (Math.log(l) / 2) * K;
  const ps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 0.9, 0.95, 0.99], ls = [0.05, 0.2, 1, 5, 20];
  return (
    <svg viewBox="0 0 300 252" className="h-auto w-full" role="img" aria-label="Nomogram from pre-test to post-test probability">
      <title>{`Line from ${Math.round(pre * 100)} percent through a likelihood ratio of ${lr.toFixed(2)} to ${Math.round(post * 100)} percent`}</title>
      <g className="text-muted-foreground" fontSize={10} fill="currentColor" stroke="none">
        <line x1={60} x2={60} y1={22} y2={226} stroke="currentColor" /><line x1={150} x2={150} y1={ym(20)} y2={ym(0.05)} stroke="currentColor" /><line x1={240} x2={240} y1={22} y2={226} stroke="currentColor" />
        {ps.map((p) => <g key={`l${p}`}><line x1={56} x2={60} y1={yl(p)} y2={yl(p)} stroke="currentColor" /><text x={53} y={yl(p) + 3.4} textAnchor="end">{Math.round(p * 100)}%</text></g>)}
        {ps.map((p) => <g key={`r${p}`}><line x1={240} x2={244} y1={yr(p)} y2={yr(p)} stroke="currentColor" /><text x={247} y={yr(p) + 3.4}>{Math.round(p * 100)}%</text></g>)}
        {ls.map((l) => <g key={`m${l}`}><line x1={147} x2={153} y1={ym(l)} y2={ym(l)} stroke="currentColor" /><text x={157} y={ym(l) + 3.4} fontSize={9}>{l}</text></g>)}
        <text x={60} y={12} textAnchor="middle">Before</text><text x={150} y={12} textAnchor="middle">Likelihood ratio</text><text x={240} y={12} textAnchor="middle">After</text>
      </g>
      <line x1={60} y1={yl(clamp(pre, 0.008, 0.992))} x2={240} y2={yr(clamp(post, 0.008, 0.992))} stroke={RED} strokeWidth={2.2} />
      <circle cx={60} cy={yl(clamp(pre, 0.008, 0.992))} r={4.5} fill={BLUE} /><circle cx={240} cy={yr(clamp(post, 0.008, 0.992))} r={4.5} fill={RED} />
    </svg>
  );
}
function PainMap() {
  const [pre, setPre] = useState(10);
  const [on, setOn] = useState<string[]>(['larm']);
  const [last, setLast] = useState('larm');
  const flip = (id: string) => {
    setLast(id);
    if (on.includes(id)) { setOn(on.filter((x) => x !== id)); return; }
    let nx = [...on, id];
    if (id === 'both') nx = nx.filter((x) => x !== 'larm' && x !== 'rarm');
    if (id === 'larm' || id === 'rarm') nx = nx.filter((x) => x !== 'both');
    if (nx.includes('larm') && nx.includes('rarm')) nx = [...nx.filter((x) => x !== 'larm' && x !== 'rarm'), 'both'];
    setOn(nx);
  };
  const has = (id: string) => on.includes(id), picked = PAIN.filter((x) => has(x.id)), s = strongest(picked.map((x) => x.lr)), post = postTest(pre / 100, s.lr);
  const info = PAIN.find((x) => x.id === last) ?? PAIN[0];
  const arm = (side: 1 | -1, id: 'rarm' | 'larm') => {
    const lit = has(id) || has('both'), X = (v: number) => 150 + side * v;
    return (
      <g {...press(() => flip(id))} aria-label={`${id === 'rarm' ? 'Right' : 'Left'} arm`} className="cursor-pointer">
        <path d={`M${X(84)},52 C${X(112)},54 ${X(122)},76 ${X(124)},104 L${X(134)},196 L${X(108)},200 L${X(98)},112 C${X(96)},86 ${X(92)},70 ${X(84)},52Z`} fill={lit ? RED : 'currentColor'} fillOpacity={lit ? 0.55 : 0.12} stroke="currentColor" strokeOpacity={0.5} />
        <text x={X(116)} y={216} textAnchor="middle" fontSize={10} fill="currentColor">{id === 'rarm' ? 'Right arm' : 'Left arm'}</text>
      </g>
    );
  };
  return (
    <Frame id="pain-map" title="Where it hurts, and what that is worth" sub="Tap the drawing or the words. The line shows how far the odds of a heart attack really move." src={['cp-fanaroff2015', 'cp-aafp2017lr', 'cp-swap2005']}>
      <Presets items={[{ l: 'Classic', v: ['both', 'leg'] }, { l: 'Chest wall story', v: ['sharp', 'tender'] }, { l: 'Mixed story', v: ['rarm', 'pleur'] }]} onPick={(x) => { setOn(x); setLast(x[0]); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 300 226" className="h-auto w-full text-foreground" role="group" aria-label="Rib cage with two arms. The patient's right is on your left.">
            <title>Rib cage with two arms</title>
            {arm(-1, 'rarm')}{arm(1, 'larm')}
            <g fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={3.2} strokeLinecap="round">
              {[0, 1, 2, 3, 4, 5, 6].flatMap((i) => [1, -1].map((k) => <path key={`${i}${k}`} d={`M${150 + k * 9},${58 + i * 15} C${150 + k * (36 + i * 4)},${48 + i * 14} ${150 + k * (64 + i * 3)},${62 + i * 17} ${150 + k * (66 + i * 3)},${84 + i * 17}`} />))}
              <path d="M146,44 C118,36 96,40 72,50 M154,44 C182,36 204,40 228,50" strokeWidth={4.5} />
            </g>
            <rect x={143} y={44} width={14} height={106} rx={6} fill="currentColor" fillOpacity={0.3} />
            <path d="M140,92 C126,104 128,142 148,160 C180,164 204,150 196,128 C188,106 166,90 140,92Z" fill={RED} fillOpacity={0.35} stroke={RED} strokeWidth={1.4} />
            <text x={164} y={132} fontSize={10} textAnchor="middle" fill="currentColor">Heart</text>
            <g {...press(() => flip('tender'))} aria-label="Tender spot on the ribs" className="cursor-pointer"><circle cx={104} cy={106} r={14} fill={has('tender') ? BLUE : 'currentColor'} fillOpacity={has('tender') ? 0.7 : 0.14} stroke={BLUE} strokeDasharray="3 2" /><text x={104} y={135} fontSize={10} textAnchor="middle" fill="currentColor">Tender</text></g>
          </svg>
          <div className="mt-2 flex flex-wrap gap-1.5">{PAIN.map((x) => <Chip key={x.id} on={has(x.id)} onClick={() => flip(x.id)}>{x.l} <span className="text-muted-foreground tabular-nums">{x.lr}</span></Chip>)}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Odds before the story" value={pre} min={1} max={60} unit="%" onChange={setPre} hint="About 10% of ED patients with acute chest pain have a coronary syndrome." />
          <Nomogram pre={pre / 100} lr={s.lr} post={post} />
          <div className="rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite"><span className="font-semibold">{info.l}: LR {info.lr}</span> (95% CI {info.ci}). {info.note}</div>
          <Verdict tone={post < 0.02 ? 'info' : post > 0.25 ? 'stop' : 'warn'} title={`${pre}% becomes ${(post * 100).toFixed(post < 0.1 ? 1 : 0)}%`}>Findings overlap, so only the strongest one on each side counts here ({s.up} and {s.down}). Even the best story leaves an answer that needs an ECG and troponin.</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ child-chest-pain ═════════════ */
interface Kid { age: [number, number]; story: string; flags: string[]; plan: 0 | 1 | 2; why: string; v: Vitals; ecg: PatternId; ecgText: string }
const PLAN = ['Explain and treat the pain, no tests', 'ECG today, then cardiology if abnormal', 'ECG, troponin, echo, cardiology now'];
const KIDS: Kid[] = [
  { age: [11, 15], story: 'Two weeks of short stabs beside the breastbone, seconds each. Plays every sport.', flags: [], plan: 0, why: 'Brief, at rest, normal exam. Chest wall or no cause found is over half of all children.', v: { hr: 78, sbp: 110, dbp: 66, spo2: 99, rr: 16 }, ecg: 'normal', ecgText: 'Normal' },
  { age: [8, 12], story: 'Sore ribs after a week of coughing. It hurts to press and to laugh.', flags: [], plan: 0, why: 'A clear chest wall cause. Tests would add only false alarms.', v: { hr: 88, sbp: 104, dbp: 62, spo2: 98, rr: 20 }, ecg: 'normal', ecgText: 'Normal' },
  { age: [12, 16], story: 'Tight chest and tingling fingers before exams. Never with sport. Normal exam.', flags: [], plan: 0, why: 'Stress causes 10% to 30%. Say so kindly and ask what is going on.', v: { hr: 92, sbp: 114, dbp: 70, spo2: 100, rr: 24 }, ecg: 'normal', ecgText: 'Normal' },
  { age: [12, 17], story: 'Pain at top speed in every race, gone after rest. No fainting.', flags: ['Pain at peak exertion'], plan: 1, why: 'Pain at maximal effort is a red flag. ECG now, echo arranged with cardiology, no sport until then.', v: { hr: 74, sbp: 116, dbp: 68, spo2: 99, rr: 16 }, ecg: 'normal', ecgText: 'Normal. Still needs an echo for exertional pain' },
  { age: [9, 16], story: 'Mild chest ache. Her mother has long QT syndrome.', flags: ['First-degree relative with an inherited heart rhythm disease'], plan: 1, why: 'Family history earns an ECG even when the pain is harmless.', v: { hr: 76, sbp: 108, dbp: 64, spo2: 99, rr: 16 }, ecg: 'long-qt', ecgText: 'Long QT' },
  { age: [10, 16], story: 'Heart racing, then a dull pain. Three times this month.', flags: ['Palpitations'], plan: 1, why: 'Rhythm disorders lead the cardiac causes (37% to 48% of them).', v: { hr: 84, sbp: 110, dbp: 66, spo2: 99, rr: 16 }, ecg: 'wpw', ecgText: 'Short PR and a slurred QRS: preexcitation' },
  { age: [12, 17], story: 'Collapsed while sprinting after chest pain. An uncle and a cousin died suddenly when young.', flags: ['Syncope with exertion', 'Sudden death in the family'], plan: 2, why: 'Exertional syncope is the most worrying flag. Monitor, echo, no sport.', v: { hr: 82, sbp: 112, dbp: 70, spo2: 99, rr: 18 }, ecg: 'hcm', ecgText: 'Large voltages, deep T inversion: cardiomyopathy' },
  { age: [6, 15], story: 'Fever and a cold for 4 days. Now constant chest pain, pale, tired. The gallop is easy to hear.', flags: ['Fever without a clear source', 'Gallop'], plan: 2, why: 'Myocarditis until shown otherwise. Small fluid volumes only.', v: { hr: 144, sbp: 92, dbp: 58, spo2: 95, rr: 32, tempC: 38.7 }, ecg: 'pericarditis', ecgText: 'Widespread ST elevation' },
  { age: [5, 11], story: 'Had Kawasaki disease with wide coronary arteries. Now heavy chest pain and sweating.', flags: ['Past Kawasaki disease with coronary aneurysm'], plan: 2, why: 'One of the few children who can have a true infarction.', v: { hr: 128, sbp: 96, dbp: 60, spo2: 96, rr: 28 }, ecg: 'stemi-anterior', ecgText: 'Anterior ST elevation' },
  { age: [15, 17], story: 'Crushing pain 1 hour after using cocaine at a party.', flags: ['Cocaine'], plan: 2, why: 'Treat as an adult coronary syndrome, with a benzodiazepine early and no beta-blocker. Talk with the teen alone about use and safety.', v: { hr: 126, sbp: 158, dbp: 96, spo2: 98, rr: 22 }, ecg: 'normal', ecgText: 'Fast sinus rhythm. Repeat if pain goes on' },
];
const CAUSES: [string, number, number, string][] = [['Chest wall or none found', 50, 68, BLUE], ['Stress, anxiety', 10, 30, VIOLET], ['Lung', 3, 12, 'hsl(190 60% 42%)'], ['Stomach, esophagus', 2, 8, AMBER], ['Heart', 0.6, 2, RED]];
function ChildChestPain() {
  const [seed, setSeed] = useState(4);
  const [guess, setGuess] = useState<number | null>(null);
  const [tally, setTally] = useState({ right: 0, n: 0 });
  const k = useMemo(() => { const r = rnd(seed * 104729 + 5); r(); const c = KIDS[Math.min(KIDS.length - 1, Math.floor(r() * KIDS.length))]; return { ...c, yr: c.age[0] + Math.floor(r() * (c.age[1] - c.age[0] + 1)) }; }, [seed]);
  const go = (i: number) => { if (guess !== null) return; setGuess(i); setTally({ right: tally.right + (i === k.plan ? 1 : 0), n: tally.n + 1 }); };
  return (
    <Frame id="child-chest-pain" title="A child with chest pain: test or talk?" sub="Read, choose the plan, then see which red flag decided it." src={['cp-qld-peds', 'cp-alsabri2024', 'cp-brown2012']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><span className="font-semibold">{k.yr} years old.</span> {k.story}</div>
          <Monitor v={k.v} seed={seed} />
          <div className="grid gap-1.5" role="group" aria-label="Your plan">{PLAN.map((x, i) => <Chip key={x} on={guess === i} disabled={guess !== null && guess !== i} onClick={() => go(i)}>{x}</Chip>)}</div>
          <div className="flex items-center justify-between"><Button variant="soft" onClick={() => { setSeed(seed + 1); setGuess(null); }}>Next child</Button><Score {...tally} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          {guess !== null ? (
            <>
              <Verdict tone={guess === k.plan ? 'ok' : guess > k.plan ? 'warn' : 'stop'} title={guess === k.plan ? 'Yes' : guess > k.plan ? 'More than needed' : 'Not enough'}>
                <p className="font-medium">{PLAN[k.plan]}.</p><p className="mt-1">{k.why}</p>
                <p className="mt-1">{k.flags.length ? `Red flag: ${k.flags.join('; ')}.` : 'No red flag in the story, the family or the exam.'}</p>
              </Verdict>
              {k.plan > 0 && <figure><TwelveLead spec={patternStrip(k.ecg, {}, k.v.hr)} title="ECG of this child" /><figcaption className="mt-1 text-xs text-muted-foreground">{k.ecgText}</figcaption></figure>}
            </>
          ) : (
            <div>
              <div className="mb-1 text-sm font-semibold">What it turns out to be</div>
              <svg viewBox="0 0 320 172" className="h-auto w-full" role="img" aria-label="Range of causes of chest pain in children">
                <title>Range of causes of chest pain in children, percent</title>
                {CAUSES.map(([l, a, b, col], i) => (
                  <g key={l}><text x={0} y={13 + i * 31} fontSize={11} fill="currentColor">{l}</text><text x={320} y={13 + i * 31} fontSize={11} textAnchor="end" fill="currentColor">{a} to {b}%</text>
                    <rect x={0} y={18 + i * 31} width={320} height={8} rx={4} fill="currentColor" opacity={0.1} /><rect x={a * 4.4} y={18 + i * 31} width={Math.max(5, (b - a) * 4.4)} height={8} rx={4} fill={col} /></g>
                ))}
                <text x={0} y={168} fontSize={10} className="text-muted-foreground" fill="currentColor">Bars run from the lowest to the highest published share.</text>
              </svg>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ stemi-spotter ═════════════ */
type Art = 'lad' | 'lcx' | 'rca';
interface Ecg12 { id: string; pat: PatternId; o?: Partial<BeatParams>; plan: 0 | 1 | 2; name: string; art?: Art; mark: Lead[]; why: string; post?: boolean; rv?: boolean; who: string }
const CALLS = ['Activate the cath lab now', 'Cardiology now, repeat ECG, no stress test', 'Not a blocked artery: treat the cause'];
const E12: Ecg12[] = [
  { id: 'ant', pat: 'stemi-anterior', plan: 0, name: 'Anterior STEMI', art: 'lad', mark: ['V1', 'V2', 'V3', 'V4'], why: 'Elevation over the cut-point in neighboring chest leads.', who: '61-year-old man, crushing pain for 1 hour' },
  { id: 'inf', pat: 'stemi-inferior', plan: 0, name: 'Inferior STEMI', art: 'rca', mark: ['II', 'III', 'aVF', 'aVL'], why: 'Elevation larger in III than II, with depression in aVL as the mirror image. Record V4R.', rv: true, who: '58-year-old woman, pain and vomiting' },
  { id: 'lat', pat: 'stemi-lateral', plan: 0, name: 'High lateral STEMI', art: 'lcx', mark: ['I', 'aVL', 'III'], why: 'Elevation in I and aVL is easy to miss, because these QRS are small. Depression in III is the clue.', who: '49-year-old man, left arm pain' },
  { id: 'post', pat: 'stemi-posterior', plan: 0, name: 'Posterior infarction', art: 'lcx', mark: ['V1', 'V2', 'V3'], why: 'Flat depression, tall R and upright T in V1 to V3 are the back wall seen from the front. V7 to V9 show the elevation.', post: true, who: '70-year-old man, pain between the shoulders' },
  { id: 'dew', pat: 'de-winter', plan: 0, name: 'de Winter pattern', art: 'lad', mark: ['V2', 'V3', 'V4'], why: 'ST starts below the line and climbs into tall T waves: a blocked LAD without ST elevation.', who: '44-year-old man, sweating, pain for 40 minutes' },
  { id: 'sgar', pat: 'lbbb', o: { st: scale(dir(-10, -0.35), 0.22) }, plan: 0, name: 'LBBB with a positive modified Sgarbossa rule', art: 'lad', mark: ['I', 'V5', 'V6'], why: 'ST moves in the same direction as an upright QRS. One millimeter is enough.', who: '73-year-old woman, chest pressure, old LBBB' },
  { id: 'wel', pat: 'wellens', plan: 1, name: 'Wellens T waves', art: 'lad', mark: ['V2', 'V3'], why: 'Deep T inversion after the pain has gone: a critical LAD narrowing that is open for now. Admit. A stress test could close it.', who: '52-year-old man, pain gone since an hour' },
  { id: 'avr', pat: 'avr-diffuse', plan: 1, name: 'Widespread depression with elevation in aVR', mark: ['aVR', 'II', 'V4', 'V5', 'V6'], why: 'The whole inner wall lacks supply. Look for bleeding, sepsis, a fast rhythm or left main disease. If pain or shock goes on after correcting these: angiography now.', who: '77-year-old man, black stools and chest tightness' },
  { id: 'lbbb', pat: 'lbbb', plan: 2, name: 'Plain left bundle branch block', mark: ['V1', 'V2', 'V6'], why: 'ST and T point away from the QRS, and by little. The rule is negative. Run the troponin pathway if symptoms fit.', who: '69-year-old woman, breathless on stairs' },
  { id: 'per', pat: 'pericarditis', plan: 2, name: 'Pericarditis', mark: ['II', 'V5', 'aVR'], why: 'Elevation in most leads, no mirror image except aVR, PR depression.', who: '27-year-old man, sharp pain, better sitting up' },
  { id: 'er', pat: 'early-repol', plan: 2, name: 'Early repolarization', mark: ['II', 'V4', 'V5'], why: 'A notch at the J point, a rising ST, tall R waves. An old tracing looks the same.', who: '21-year-old athlete, sore chest wall' },
  { id: 'lvh', pat: 'lvh', plan: 2, name: 'Left ventricular hypertrophy with strain', mark: ['V5', 'V6'], why: 'Huge voltages with ST and T opposite to them.', who: '55-year-old woman, untreated hypertension, headache' },
  { id: 'hk', pat: 'hyperk', plan: 2, name: 'High potassium', mark: ['V2', 'V3'], why: 'Narrow, pointed T waves and a wide QRS. Calcium first, not the cath lab.', who: '60-year-old man, missed two dialysis sessions, weak' },
  { id: 'nor', pat: 'normal', plan: 2, name: 'Normal ECG', mark: [], why: 'Nothing here. If pain goes on, repeat it. One normal tracing excludes nothing.', who: '38-year-old woman, chest tightness' },
];
const ART: Record<Art, { d: string; n: string; x: number; y: number }> = {
  lad: { d: 'M108,44 C122,60 124,84 116,106 C110,124 104,140 98,154', n: 'LAD', x: 132, y: 112 },
  lcx: { d: 'M108,44 C130,46 150,58 156,82 C158,98 152,112 144,124', n: 'Circumflex', x: 176, y: 78 },
  rca: { d: 'M82,46 C58,52 46,76 50,100 C56,124 74,140 96,150', n: 'Right coronary', x: 30, y: 58 },
};
function HeartMap({ hit }: { hit?: Art }) {
  return (
    <svg viewBox="0 0 220 176" className="mx-auto h-auto w-full max-w-[260px] text-foreground" role="img" aria-label="Coronary artery map">
      <title>{hit ? `Coronary map: ${ART[hit].n} blocked` : 'Coronary map: no artery marked'}</title>
      <path d="M80,40 C48,46 36,84 48,112 C60,140 84,158 100,166 C130,154 160,128 164,92 C168,60 138,38 112,40 C102,34 90,34 80,40Z" fill="currentColor" fillOpacity={0.09} stroke="currentColor" strokeOpacity={0.4} />
      <path d="M84,42 C82,26 92,16 106,18 C116,20 116,32 112,42" fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={5} />
      {(Object.keys(ART) as Art[]).map((k) => <g key={k}><path d={ART[k].d} fill="none" stroke={hit === k ? RED : AMBER} strokeWidth={hit === k ? 6 : 4} strokeLinecap="round" strokeDasharray={hit === k ? '10 6' : undefined} /><text x={ART[k].x} y={ART[k].y} fontSize={10} textAnchor="middle" fontWeight={hit === k ? 700 : 400} fill="currentColor">{ART[k].n}</text></g>)}
    </svg>
  );
}
function StemiSpotter() {
  const [seed, setSeed] = useState(3);
  const [guess, setGuess] = useState<number | null>(null);
  const [extra, setExtra] = useState(false);
  const [tally, setTally] = useState({ right: 0, n: 0 });
  const { c, spec, mm } = useMemo(() => {
    const r = rnd(seed * 6151 + 3); r();
    const cs = E12[Math.min(E12.length - 1, Math.floor(r() * E12.length))], beat = { ...patternBeat(cs.pat), ...cs.o }, k = 0.95 + r() * 0.35;
    const o: Partial<BeatParams> = { ...cs.o, st: scale(beat.st, k) };
    const full = patternBeat(cs.pat, o), rate = clamp(56 + Math.round(r() * 46), 50, 110);
    return { c: cs, spec: patternStrip(cs.pat, o, rate), mm: cs.mark.map((l) => [l, measureBeat(full, l).stJ * 10] as const) };
  }, [seed]);
  const go = (i: number) => { if (guess !== null) return; setGuess(i); setTally({ right: tally.right + (i === c.plan ? 1 : 0), n: tally.n + 1 }); };
  return (
    <Frame id="stemi-spotter" title="Activate or not?" sub="A new tracing every time. Decide in ten seconds, then see the leads, the measurements and the artery." src={['cp-ecg-cuts', 'cp-udmi2018', 'cp-ecdp2022', 'cp-smith2012']}>
      <p className="mb-2 text-sm font-medium">{c.who}</p>
      <div className="overflow-x-auto"><div className="min-w-[520px]"><TwelveLead spec={spec} title="ECG to read" mark={guess !== null ? c.mark : undefined} /></div></div>
      <div className="mt-3 flex flex-wrap gap-1.5">{CALLS.map((x, i) => <Chip key={x} on={guess === i} disabled={guess !== null && guess !== i} onClick={() => go(i)}>{x}</Chip>)}</div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm"><Button variant="outline" onClick={() => setExtra(true)}>Record V7 to V9 and V4R</Button>
        {extra && <span aria-live="polite">V7 to V9: <b>{c.post ? '+1 mm' : 'no elevation'}</b>. V4R: <b>{c.rv ? '+1 mm, right ventricle involved' : 'no elevation'}</b>.</span>}</div>
      {guess !== null && (
        <div className="mt-3 grid gap-4 md:grid-cols-[1fr_260px]">
          <Verdict tone={guess === c.plan ? 'ok' : 'stop'} title={`${guess === c.plan ? 'Right' : 'Not this time'}: ${c.name}`}>
            <p className="font-medium">{CALLS[c.plan]}.</p><p className="mt-1">{c.why}</p>
            {mm.length > 0 && <p className="mt-1">ST at the J point here: {mm.map(([l, v]) => `${l} ${v >= 0 ? '+' : ''}${v.toFixed(1)} mm`).join(', ')}.</p>}
            {c.rv && <p className="mt-1">With V4R up: no nitroglycerin.</p>}
          </Verdict>
          <HeartMap hit={c.art} />
        </div>
      )}
      <div className="mt-3 flex items-center justify-between"><Button variant="soft" onClick={() => { setSeed(seed + 1); setGuess(null); setExtra(false); }}>Next ECG</Button><Score {...tally} /></div>
      <p className="mt-2 text-xs text-muted-foreground">Cut-points: 1 mm in two neighboring leads; in V2 and V3 2 mm for men from 40, 2.5 mm for men under 40, 1.5 mm for women.</p>
    </Frame>
  );
}

/* ═════════════ troponin-path ═════════════ */
const ZONE: Record<Zone, { t: string; tone: 'ok' | 'warn' | 'stop'; next: string }> = {
  out: { t: 'Rule out', tone: 'ok', next: 'Infarction is unlikely. Check the ECG again, score HEART, name another cause, plan follow-up.' },
  observe: { t: 'Observe', tone: 'warn', next: 'Repeat at 3 to 6 hours and look at the heart. In this group 5% to 22% die or infarct within 30 days.' },
  in: { t: 'Rule in', tone: 'stop', next: 'Myocardial injury is present. With ischemic symptoms or ECG change: treat as infarction. Without: look for myocarditis, embolism, sepsis, a fast rhythm.' },
};
function TroponinPath() {
  const [assay, setAssay] = useState<Assay>('roche');
  const [h, setH] = useState<'1' | '2'>('1');
  const [sex, setSex] = useState<'f' | 'm'>('f');
  const [t0, setT0] = useState(9);
  const [t1, setT1] = useState(18);
  const [on, setOn] = useState(2);
  const hrs = h === '1' ? 1 : 2, a = ASSAYS[assay], k = hrs === 1 ? a.h1 : a.h2, r = tropZone(assay, hrs, t0, t1, on), z = ZONE[r.zone];
  const top = Math.max(k.high * 1.25, t0 * 1.15, t1 * 1.15, 20), y = (v: number) => clamp(v, 0, top);
  return (
    <Frame id="troponin-path" title="Two troponins, three doors" sub="Pick your assay. The green and red zones move with it: numbers from one assay mean nothing on another." src={['cp-esc01h', 'cp-ecdp2022', 'cp-lee2019']}>
      <Presets items={[{ l: 'Early presenter', v: [4, 11, 1] }, { l: 'Quiet', v: [7, 8, 4] }, { l: 'Rising', v: [22, 41, 3] }, { l: 'High and flat', v: [68, 69, 12] }]} onPick={([x, w, o]) => { setT0(x); setT1(w); setOn(o); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented<Assay> label="Assay" value={assay} options={[{ v: 'roche', l: 'Roche T' }, { v: 'architect', l: 'Architect I' }, { v: 'access', l: 'Access I' }, { v: 'siemens', l: 'Siemens I' }]} onChange={setAssay} />
          <Segmented label="Second sample" value={h} options={[{ v: '1', l: 'At 1 hour' }, { v: '2', l: 'At 2 hours' }]} onChange={setH} />
          <Slider label="First value" value={t0} min={0} max={150} unit=" ng/L" onChange={setT0} />
          <Slider label="Second value" value={t1} min={0} max={200} unit=" ng/L" onChange={setT1} />
          <Slider label="Pain began before first sample" value={on} min={0} max={12} step={0.5} unit=" h" onChange={setOn} />
          {assay === 'architect' && <Segmented label="Sex-specific limit (99th percentile)" value={sex} options={[{ v: 'f', l: 'Woman: 16' }, { v: 'm', l: 'Man: 34' }]} onChange={setSex} />}
        </div>
        <div className="min-w-0 space-y-3">
          <Plot x={[0, hrs]} y={[0, top]} xLabel="Hours after first sample" yLabel="Troponin (ng/L)" xTicks={hrs === 1 ? [0, 0.5, 1] : [0, 1, 2]} yTicks={[0, k.high / 2, k.high]} title="Troponin values against the rule-in and rule-out zones">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(top)} width={sx(hrs) - sx(0)} height={sy(k.high) - sy(top)} fill={RED} opacity={0.16} />
                <rect x={sx(0)} y={sy(k.low)} width={sx(hrs) - sx(0)} height={sy(0) - sy(k.low)} fill={GREEN} opacity={0.22} />
                <path d={`M${sx(0)},${sy(y(t0))} L${sx(hrs)},${sy(y(t0 + k.dHigh))} L${sx(hrs)},${sy(y(t0 - k.dHigh))}Z`} fill={AMBER} opacity={0.22} />
                {assay === 'architect' && <g><line x1={sx(0)} x2={sx(hrs)} y1={sy(sex === 'f' ? 16 : 34)} y2={sy(sex === 'f' ? 16 : 34)} stroke={VIOLET} strokeDasharray="5 3" /><text x={sx(hrs) - 4} y={sy(sex === 'f' ? 16 : 34) - 4} fontSize={10} textAnchor="end" fill={VIOLET}>99th percentile</text></g>}
                <text x={sx(0) + 6} y={sy(k.high) - 5} fontSize={10} fill="currentColor">Rule in from {k.high}</text>
                <path d={pathOf([[0, y(t0)], [hrs, y(t1)]], sx, sy)} stroke={BLUE} strokeWidth={2.6} fill="none" />
                <circle cx={sx(0)} cy={sy(y(t0))} r={5} fill={BLUE} /><circle cx={sx(hrs)} cy={sy(y(t1))} r={5} fill={BLUE} />
              </g>
            )}
          </Plot>
          <p className="text-xs text-muted-foreground">Red: high enough alone. Green: first value low enough. Yellow wedge: the change that stays below the rule-in limit of {k.dHigh} ng/L.</p>
          <Verdict tone={z.tone} title={`${z.t} (change ${r.delta} ng/L)`}><p>{r.why}</p><p className="mt-1">{z.next}</p>{t0 < a.veryLow && on < 3 && r.zone !== 'in' && <p className="mt-1">The first value alone is under {a.veryLow}, but it does not count: pain began less than 3 hours before.</p>}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ reperfusion-clock ═════════════ */
const PLANS = {
  pci: { t: 'Primary PCI', tone: 'ok' as const, x: 'The device can be in place within 120 minutes. Go straight to the lab, past the ED bed if you can.' },
  lysis: { t: 'Lysis now, then transfer', tone: 'warn' as const, x: 'PCI would come after 120 minutes and symptoms are under 12 hours old. Needle within 30 minutes of arrival. Angiography at 2 to 24 hours, at once if ST has not settled.' },
  'pci-late': { t: 'Transfer for PCI', tone: 'info' as const, x: 'At 12 hours or more, lysis is outside its window. Transfer, fast if pain or shock goes on.' },
  'pci-stop': { t: 'Transfer for PCI: lysis is contraindicated', tone: 'stop' as const, x: 'Even a late PCI is the only safe way to open the artery.' },
};
function ReperfusionClock() {
  const [delay, setDelay] = useState(150);
  const [on, setOn] = useState(2);
  const [kg, setKg] = useState(82);
  const [age, setAge] = useState(68);
  const [stop, setStop] = useState(false);
  const [now, setNow] = useState(20);
  const p = reperfuse(delay, on, stop), P = PLANS[p], full = tnk(kg), dose = age >= 75 ? full / 2 : full, X = (m: number) => 16 + clamp(m, 0, 240) * 1.2;
  const need = p === 'lysis' ? 30 : delay;
  const steps: [string, number][] = p === 'lysis' ? [['ECG read', 10], ['Lysis given', 30], ['On the road', 60]] : [['ECG read', 10], ['Lab called', 15], ['Device in place', delay]];
  return (
    <Frame id="reperfusion-clock" title="PCI or lysis: count the minutes" sub="Move the delay to the cath lab across 120 minutes and watch the plan change." src={['cp-acs2025', 'cp-esc2023', 'cp-tnk', 'cp-aafp-acs2017', 'cp-redcross2025']}>
      <Presets items={[{ l: 'City hospital', v: [70, 1, 84, 59, 0] }, { l: 'Rural ED', v: [165, 2, 78, 62, 0] }, { l: 'Rural, age 81', v: [180, 3, 64, 81, 0] }, { l: 'Old brain bleed', v: [160, 2, 70, 66, 1] }]} onPick={([a, b, w, y, s]) => { setDelay(a); setOn(b); setKg(w); setAge(y); setStop(!!s); }} />
      <svg viewBox="0 0 320 112" className="h-auto w-full text-foreground" role="img" aria-label="Timeline from first contact">
        <title>{`Timeline: device at ${delay} minutes, now ${now} minutes`}</title>
        <rect x={X(0)} y={46} width={X(90) - X(0)} height={16} fill={GREEN} opacity={0.5} /><rect x={X(90)} y={46} width={X(120) - X(90)} height={16} fill={AMBER} opacity={0.5} /><rect x={X(120)} y={46} width={X(240) - X(120)} height={16} fill={RED} opacity={0.35} />
        {[0, 30, 60, 90, 120, 180, 240].map((m) => <g key={m}><line x1={X(m)} x2={X(m)} y1={62} y2={67} stroke="currentColor" /><text x={X(m)} y={79} fontSize={10} textAnchor="middle" fill="currentColor">{m}</text></g>)}
        <text x={160} y={94} fontSize={10} textAnchor="middle" fill="currentColor">Minutes from first medical contact</text>
        <line x1={X(delay)} x2={X(delay)} y1={28} y2={62} stroke={BLUE} strokeWidth={2.5} /><text x={clamp(X(delay), 46, 274)} y={22} fontSize={11} fontWeight={700} textAnchor="middle" fill={BLUE}>Device at {delay} min</text>
        <path d={`M${X(now)},44 l-6,-9 h12Z`} fill="currentColor" /><text x={clamp(X(now), 20, 300)} y={108} fontSize={10} textAnchor="middle" fill="currentColor">Now {now}</text>
      </svg>
      <div className="mt-2 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="First contact to device" value={delay} min={30} max={240} step={5} unit=" min" onChange={setDelay} accent={BLUE} />
          <Slider label="Symptoms before first contact" value={on} min={0} max={24} step={0.5} unit=" h" onChange={setOn} />
          <Slider label="Minutes already gone" value={now} min={0} max={240} step={5} unit=" min" onChange={setNow} />
          <Slider label="Weight" value={kg} min={40} max={140} unit=" kg" onChange={setKg} />
          <Slider label="Age" value={age} min={30} max={95} unit=" years" onChange={setAge} />
          <Toggle label="A reason not to give lysis" hint="Past brain bleed, recent stroke or surgery, active bleeding, possible dissection" on={stop} onChange={setStop} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={P.tone} title={P.t}>{P.x}</Verdict>
          <div className="grid grid-cols-3 gap-2">{steps.map(([l, m]) => <Stat key={l} label={`${l}, by ${m} min`} value={now > m ? 'Late' : `${m - now} min`} tone={now > m ? RED : undefined} />)}</div>
          <div className="rounded-xl border p-3 text-sm">
            <div className="font-semibold">Drugs for {kg} kg, {age} years</div>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>Aspirin 162 to 325 mg, chewed</li>
              <li>Heparin {ufhBolus(kg).toLocaleString('en-US')} units IV (60 units/kg, maximum 4,000), then {ufhRate(kg).toLocaleString('en-US')} units/h (12 units/kg/h, maximum 1,000)</li>
              {p === 'lysis' && <li><b>Tenecteplase {dose} mg</b> ({(dose / 5).toFixed(1)} mL at 5 mg/mL), one push over 5 seconds{age >= 75 ? `. Half of the ${full} mg label dose: common practice from age 75` : ''}</li>}
              {p === 'lysis' && <li>Clopidogrel {age >= 75 ? '75 mg' : '300 mg'} by mouth</li>}
            </ul>
          </div>
          {now > need && <p className="text-sm font-medium" style={{ color: RED }}>The target of {need} minutes has passed. The next minute still counts.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ heart-score ═════════════ */
const HROWS: { k: 'h' | 'e' | 'r' | 't'; l: string; o: string[] }[] = [
  { k: 'h', l: 'History', o: ['Slightly', 'Moderately', 'Highly suspicious'] },
  { k: 'e', l: 'ECG', o: ['Normal', 'Nonspecific change', 'ST depression'] },
  { k: 'r', l: 'Risk factors', o: ['None', '1 or 2', '3 or more, or known disease'] },
  { k: 't', l: 'Troponin', o: ['At or under limit', '1 to 2 times', 'Over 2 times'] },
];
function HeartScore() {
  const [v, setV] = useState({ h: 1, e: 0, r: 1, t: 0 });
  const [age, setAge] = useState(52);
  const s = heart({ ...v, age }), C = [GREEN, AMBER, RED];
  const pt = (val: number, r: number): [number, number] => { const a = Math.PI * (1 - val / 10); return [160 + r * Math.cos(a), 140 - r * Math.sin(a)]; };
  const arc = (a: number, b: number) => { const [x1, y1] = pt(a, 110), [x2, y2] = pt(b, 110); return `M${x1.toFixed(1)},${y1.toFixed(1)} A110,110 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)}`; };
  const [nx, ny] = pt(s.total, 88);
  return (
    <Frame id="heart-score" title="HEART score, drawn" sub="Five parts, 0 to 2 points each. The needle shows how often such patients had an event within 6 weeks." src={['cp-backus2013', 'cp-fanaroff2015', 'cp-ecdp2022']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          {HROWS.map((row) => <Segmented key={row.k} label={row.l} value={String(v[row.k])} options={row.o.map((l, i) => ({ v: String(i), l: `${l} (${i})` }))} onChange={(x) => setV({ ...v, [row.k]: Number(x) })} />)}
          <Slider label={`Age (${agePts(age)} points)`} value={age} min={18} max={95} unit=" years" onChange={setAge} hint="Under 45: 0. 45 to 64: 1. 65 or more: 2." />
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 320 172" className="h-auto w-full text-foreground" role="img" aria-label="HEART score gauge">
            <title>{`HEART score ${s.total} of 10`}</title>
            <path d={arc(0, 3.4)} stroke={GREEN} strokeWidth={22} fill="none" /><path d={arc(3.6, 6.4)} stroke={AMBER} strokeWidth={22} fill="none" /><path d={arc(6.6, 10)} stroke={RED} strokeWidth={22} fill="none" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => { const [x, y] = pt(n, 132); return <text key={n} x={x} y={y + 4} fontSize={11} textAnchor="middle" fill="currentColor">{n}</text>; })}
            <line x1={160} y1={140} x2={nx} y2={ny} stroke="currentColor" strokeWidth={4} strokeLinecap="round" /><circle cx={160} cy={140} r={7} fill="currentColor" />
            <text x={160} y={168} fontSize={14} fontWeight={700} textAnchor="middle" fill={C[s.band]}>{s.total} points: {s.mace}% events</text>
          </svg>
          <Verdict tone={s.band === 0 ? 'ok' : s.band === 1 ? 'warn' : 'stop'} title={['Low: 0 to 3', 'Middle: 4 to 6', 'High: 7 to 10'][s.band]}>{['1.7% had an event. With a negative high-sensitivity troponin pathway: home with a plan.', '16.6% had an event. Observe, repeat troponin, cardiac imaging or cardiology.', '50.1% had an event. Admit, cardiology today.'][s.band]}</Verdict>
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><span className="font-semibold">What it does not cover.</span> Dissection, embolism and the other killers. A STEMI or an unstable patient needs no score. Tested in 2,440 adults with chest pain in Dutch emergency departments, not in children. Two of its parts are judgment: write down why.</div>
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ add-rs ═════════════ */
type P2 = [number, number];
const STN: P2[] = [[118, 150], [102, 108], [114, 68], [138, 54], [162, 60], [180, 128], [170, 200], [162, 236], [154, 284]];
const STN_NAME = ['Root', 'Ascending', 'First arch branch', 'Left carotid', 'Left subclavian', 'Chest aorta', 'Gut arteries', 'Kidney arteries', 'Fork to the legs'];
/** Smooth curve through the stations; u runs 0 to 8. */
function onAorta(u: number): P2 {
  const i = Math.min(7, Math.max(0, Math.floor(u))), t = clamp(u - i, 0, 1), g = (k: number) => STN[Math.min(8, Math.max(0, k))], [a, b, cc, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  const f = (n: 0 | 1) => 0.5 * (2 * b[n] + (cc[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * cc[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * cc[n] + e[n]) * t * t * t);
  return [f(0), f(1)];
}
function aortaPath(from: number, to: number, off = 0) {
  const n = Math.max(2, Math.round((to - from) * 10));
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = from + ((to - from) * i) / n, [x, y] = onAorta(u), [x1, y1] = onAorta(Math.max(0, u - 0.05)), [x2, y2] = onAorta(Math.min(8, u + 0.05)), L = Math.hypot(x2 - x1, y2 - y1) || 1;
    return `${i ? 'L' : 'M'}${(x - ((y2 - y1) / L) * off).toFixed(1)},${(y + ((x2 - x1) / L) * off).toFixed(1)}`;
  }).join('');
}
interface Branch { id: string; at: number; l: string; sign: string; exam: boolean; d: string; tx: number; ty: number; anchor: 'start' | 'end' | 'middle' }
const BR: Branch[] = [
  { id: 'cor', at: 0, l: 'Coronary', sign: 'ST elevation, often inferior', exam: false, d: 'M108,146 C94,150 86,160 84,172', tx: 78, ty: 166, anchor: 'end' },
  { id: 'valve', at: 0, l: 'Valve or sac', sign: 'New murmur of regurgitation, or tamponade with shock', exam: true, d: 'M122,154 L128,172', tx: 154, ty: 184, anchor: 'end' },
  { id: 'bca', at: 2, l: 'Right arm', sign: 'Weak right pulse, low right arm pressure, left-sided weakness', exam: true, d: 'M110,66 L92,26', tx: 86, ty: 20, anchor: 'end' },
  { id: 'lcc', at: 3, l: 'Left brain', sign: 'Right-sided weakness, loss of speech', exam: true, d: 'M138,50 L136,18', tx: 136, ty: 12, anchor: 'middle' },
  { id: 'lsa', at: 4, l: 'Left arm', sign: 'Weak left pulse, low left arm pressure', exam: true, d: 'M164,56 L186,26', tx: 192, ty: 24, anchor: 'start' },
  { id: 'cord', at: 5, l: 'Spinal cord', sign: 'Both legs weak or numb', exam: true, d: 'M184,128 L208,124', tx: 212, ty: 128, anchor: 'start' },
  { id: 'gut', at: 6, l: 'Gut', sign: 'Belly pain, rising lactate', exam: false, d: 'M168,204 L144,224', tx: 138, ty: 232, anchor: 'end' },
  { id: 'kid', at: 7, l: 'Kidneys', sign: 'Flank pain, little urine, pressure hard to control', exam: false, d: 'M166,236 L200,242 M158,240 L132,252', tx: 204, ty: 246, anchor: 'start' },
  { id: 'leg', at: 8, l: 'Legs', sign: 'Cold leg without a pulse', exam: true, d: 'M154,284 L130,316 M154,284 L178,316', tx: 184, ty: 312, anchor: 'start' },
];
const CONDS = ['Marfan or other connective tissue disease', 'Family history of aortic disease', 'Aortic valve disease', 'Recent aortic procedure', 'Known thoracic aneurysm'];
const PAINS = ['Abrupt', 'Severe', 'Ripping or tearing'];
function AddRs() {
  const [entry, setEntry] = useState(1);
  const [end, setEnd] = useState(4);
  const [hit, setHit] = useState<string[]>(['bca']);
  const [cond, setCond] = useState<number[]>([]);
  const [pain, setPain] = useState<number[]>([0]);
  const [dd, setDd] = useState(1400);
  const to = Math.max(entry + 1, end), inside = (b: Branch) => b.at >= entry && b.at <= to, lost = BR.filter((b) => hit.includes(b.id) && inside(b));
  const exam = lost.some((b) => b.exam), score = addRs(cond.length > 0, pain.length > 0, exam), typeA = entry <= 2;
  const debakey = typeA ? (to > 2 ? 'I' : 'II') : to <= 5 ? 'IIIa' : 'IIIb';
  const tog = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
  const low = score <= 1;
  return (
    <Frame id="add-rs" title="Tear the aorta, read the patient" sub="Choose where the tear starts and stops, and which branches it blocks. The signs and the score follow." src={['cp-aorta2022', 'cp-rogers2011', 'cp-advised2018', 'cp-irad2000']}>
      <Presets items={[{ l: 'Arm and brain', v: [1, 4, 'bca', 0] }, { l: 'Looks like a STEMI', v: [0, 2, 'cor', 0] }, { l: 'Weak legs', v: [4, 6, 'cord', 0] }, { l: 'Silent exam, Marfan', v: [0, 3, '', 1] }] as { l: string; v: [number, number, string, number] }[]} onPick={([a, b, h, m]) => { setEntry(a); setEnd(b); setHit(h ? [h] : []); setCond(m ? [0] : []); setPain([0]); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="-16 0 316 328" className="mx-auto h-auto w-full max-w-[400px] text-foreground" role="group" aria-label="Aorta with its branches. The patient's right is on your left.">
            <title>{`Aorta with a type ${typeA ? 'A' : 'B'} dissection`}</title>
            <path d="M84,150 C70,176 86,206 116,206 C146,206 152,176 142,152Z" fill={RED} fillOpacity={0.14} stroke="currentColor" strokeOpacity={0.35} /><text x={114} y={201} fontSize={10} textAnchor="middle" fill="currentColor">Heart</text>
            {BR.map((b) => { const on = lost.includes(b), can = inside(b); return <g key={b.id} {...(can ? press(() => setHit(tog(hit, b.id))) : {})} aria-label={can ? `${b.l}: ${on ? 'blocked' : 'open'}` : undefined} className={can ? 'cursor-pointer' : undefined}><path d={b.d} fill="none" stroke={on ? 'hsl(275 40% 55%)' : RED} strokeOpacity={can || on ? 1 : 0.45} strokeWidth={7} strokeLinecap="round" strokeDasharray={on ? '3 8' : undefined} /><text x={b.tx} y={b.ty} fontSize={10} textAnchor={b.anchor} fontWeight={on ? 700 : 400} fill="currentColor">{b.l}{on ? (b.id === 'valve' ? ' (torn)' : ' (blocked)') : ''}</text></g>; })}
            <path d={aortaPath(0, 8)} fill="none" stroke={RED} strokeWidth={21} strokeLinejoin="round" strokeLinecap="round" />
            <path d={aortaPath(entry, to, 5)} fill="none" stroke="hsl(275 45% 38%)" strokeWidth={11} strokeLinejoin="round" />
            <path d={aortaPath(entry, to, -1)} fill="none" stroke="#fff" strokeWidth={1.8} />
            <circle cx={onAorta(entry)[0]} cy={onAorta(entry)[1]} r={6} fill="#fff" stroke="hsl(275 45% 38%)" strokeWidth={2.5} />
            <line x1={222} x2={236} y1={276} y2={276} stroke="hsl(275 45% 38%)" strokeWidth={8} /><text x={240} y={280} fontSize={10} fill="currentColor">False lumen</text>
          </svg>
          <Slider label={`Tear starts: ${STN_NAME[entry]}`} value={entry} min={0} max={7} onChange={(x) => { setEntry(x); if (end <= x) setEnd(x + 1); }} />
          <Slider label={`Tear reaches: ${STN_NAME[to]}`} value={to} min={1} max={8} onChange={(x) => setEnd(Math.max(entry + 1, x))} />
          <p className="mt-1 text-xs text-muted-foreground">Tap a branch inside the torn part to block or open it.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Stanford" value={typeA ? 'A' : 'B'} tone={typeA ? RED : AMBER} /><Stat label="DeBakey" value={debakey} /><Stat label="ADD score" value={`${score} of 3`} tone={low ? undefined : RED} /></div>
          <div className="rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite"><span className="font-semibold">At the bedside:</span> {lost.length ? lost.map((b) => b.sign).join('. ') : 'Nothing but pain. That is common: only 15% had a pulse deficit in the first registry'}.</div>
          <div><div className="mb-1 text-sm font-medium">Patient ({cond.length ? 1 : 0})</div><div className="flex flex-wrap gap-1.5">{CONDS.map((x, i) => <Chip key={x} on={cond.includes(i)} onClick={() => setCond(tog(cond, i))}>{x}</Chip>)}</div></div>
          <div><div className="mb-1 text-sm font-medium">Pain ({pain.length ? 1 : 0})</div><div className="flex flex-wrap gap-1.5">{PAINS.map((x, i) => <Chip key={x} on={pain.includes(i)} onClick={() => setPain(tog(pain, i))}>{x}</Chip>)}</div></div>
          <p className="text-sm">Exam ({exam ? 1 : 0}): pulse or pressure difference, focal weakness, new murmur, or shock. Heart, gut and kidney signs earn no point.</p>
          {low && <Slider label="D-dimer" value={dd} min={100} max={4000} step={50} unit=" ng/mL FEU" onChange={setDd} />}
          {low ? (
            dd < 500 ? <Verdict tone="stop" title="The rule would say: no CT. But this aorta is torn."><p>With a score of 0 or 1 and a D-dimer under 500, 0.3% (95% CI 0.1 to 1) had an acute aortic syndrome. You have drawn that patient. Pain that stays unexplained is a reason to look again.</p></Verdict>
              : <Verdict tone="warn" title="D-dimer positive: CT angiography">Score 0 or 1 with 500 or more goes to CT, neck to pelvis.</Verdict>
          ) : <Verdict tone="stop" title="High risk: CT angiography now">Score 2 or 3. No D-dimer. Start pulse control while the scanner is prepared, and call the {typeA ? 'heart surgeon' : 'vascular team'}.</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

/* ═════════════ impulse-control ═════════════ */
interface Scn { l: string; kg: number; hr: number; sbp: number; note: string }
const SCN: Scn[] = [
  { l: 'Type B, 80 kg', kg: 80, hr: 112, sbp: 196, note: '62-year-old man, pain 9 of 10.' },
  { l: 'Type A, waiting for the helicopter', kg: 68, hr: 104, sbp: 172, note: '57-year-old woman, 40 minutes to surgery.' },
  { l: 'Marfan, 17 years', kg: 61, hr: 118, sbp: 148, note: 'No pediatric guideline exists. Agree every step with the pediatric heart center.' },
  { l: 'Low pressure', kg: 74, hr: 124, sbp: 82, note: 'Pale, neck veins full.' },
];
function ImpulseControl() {
  const [i, setI] = useState(0);
  const [kg, setKg] = useState(SCN[0].kg);
  const [rx, setRx] = useState<AorticRx>({ fent: false, esm: 0, nic: 0 });
  const [log, setLog] = useState<AorticState[]>([{ t: 0, hr: SCN[0].hr, sbp: SCN[0].sbp }]);
  const base = SCN[i], s = log[log.length - 1], shock = base.sbp < 90, stress = wallStress(s.hr, s.sbp, base);
  const load = (n: number) => { setI(n); setKg(SCN[n].kg); setRx({ fent: false, esm: 0, nic: 0 }); setLog([{ t: 0, hr: SCN[n].hr, sbp: SCN[n].sbp }]); };
  const wait = (m: number) => { if (s.t >= 60) return; let cur = s; const add: AorticState[] = []; for (let k = 0; k < m; k += 1) { cur = aorticStep(cur, rx, base, 1); add.push(cur); } setLog([...log, ...add]); };
  const v: Vitals = { hr: Math.round(s.hr), sbp: Math.round(s.sbp), dbp: Math.round(s.sbp * 0.56), spo2: 97, rr: rx.fent ? 16 : 22 };
  const rateOk = s.hr <= 80 && s.hr >= 55, bpOk = s.sbp < 120 && s.sbp >= 90;
  const msg: { tone: 'ok' | 'warn' | 'stop' | 'info'; t: string; x: string } =
    shock ? { tone: 'stop', t: 'No beta-blocker, no vasodilator', x: 'Low pressure in dissection is tamponade, rupture or a false reading from a blocked arm artery. Measure all four limbs, scan the heart, call the surgeon. Small volumes or blood only.' }
      : rx.nic > 0 && rx.esm === 0 ? { tone: 'stop', t: 'Vasodilator without a beta-blocker', x: `The pressure falls and the pulse climbs. Each beat is harder on the tear. Start esmolol: ${esmoLoadMg(kg).toFixed(0)} mg over 1 minute, then the infusion.` }
        : s.sbp < 90 ? { tone: 'stop', t: 'Too low', x: 'Turn the vasodilator down first. Check brain, urine and skin, and look for tamponade.' }
          : rateOk && bpOk ? { tone: 'ok', t: 'On target', x: 'Pulse 60 to 80, systolic under 120. Hold here, arterial line in the arm with the higher pressure, ICU or operating room next.' }
            : !rx.fent ? { tone: 'info', t: 'Treat the pain first', x: 'An IV opioid lowers both numbers and is the kind thing to do.' }
              : s.hr > 80 ? { tone: 'warn', t: 'Pulse still above 80', x: rx.esm === 0 ? `Esmolol 500 mcg/kg = ${esmoLoadMg(kg).toFixed(0)} mg over 1 minute, then 50 mcg/kg/min.` : 'Wait 4 minutes per step, then raise esmolol by 50 mcg/kg/min. Up to 300 has been needed for pressure.' }
                : s.hr < 55 ? { tone: 'warn', t: 'Pulse very slow', x: 'Lower the esmolol. It is gone within 10 to 20 minutes.' }
                  : { tone: 'warn', t: 'Pulse controlled, pressure still 120 or more', x: 'Now add nicardipine: 5 mg/h, up by 2.5 mg/h every 5 to 15 minutes, maximum 15 mg/h.' };
  const tMax = Math.max(20, s.t);
  return (
    <Frame id="impulse-control" title="Pulse first, then pressure" sub="Set the drugs, let minutes pass, and keep the tear from growing." src={['cp-aorta2022', 'cp-esmolol', 'cp-nicardipine']}>
      <Presets items={SCN.map((x, n) => ({ l: x.l, v: n }))} onPick={load} />
      <p className="mb-2 text-sm text-muted-foreground">{base.note}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Monitor v={v} alarm={{ hr: s.hr > 80, bp: s.sbp >= 120 || s.sbp < 90 }} />
          <Plot x={[0, tMax]} y={[40, 200]} xLabel="Minutes" yLabel="Pulse and systolic" xTicks={[0, Math.round(tMax / 2), tMax]} yTicks={[60, 80, 120, 160, 200]} title="Pulse and systolic pressure over time">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(80)} width={sx(tMax) - sx(0)} height={sy(60) - sy(80)} fill={BLUE} opacity={0.15} /><rect x={sx(0)} y={sy(120)} width={sx(tMax) - sx(0)} height={sy(90) - sy(120)} fill={RED} opacity={0.12} />
                <path d={pathOf(log.map((p) => [p.t, clamp(p.sbp, 40, 200)] as [number, number]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.5} /><path d={pathOf(log.map((p) => [p.t, clamp(p.hr, 40, 200)] as [number, number]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.5} strokeDasharray="6 3" />
                <circle cx={sx(s.t)} cy={sy(clamp(s.sbp, 40, 200))} r={4} fill={RED} /><circle cx={sx(s.t)} cy={sy(clamp(s.hr, 40, 200))} r={4} fill={BLUE} />
                <text x={sx(tMax) - 4} y={sy(120) + 12} fontSize={10} textAnchor="end" fill="currentColor">Systolic goal</text><text x={sx(tMax) - 4} y={sy(80) + 12} fontSize={10} textAnchor="end" fill="currentColor">Pulse goal</text>
              </g>
            )}
          </Plot>
          <p className="text-xs text-muted-foreground">Solid red: systolic. Dashed blue: pulse. Teaching model, not a prediction for a patient.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Toggle label="IV opioid given" on={rx.fent} onChange={(x) => setRx({ ...rx, fent: x })} />
          <Segmented label="Esmolol (mcg/kg/min)" value={String(rx.esm)} options={['0', '50', '100', '150', '200'].map((x) => ({ v: x, l: x === '0' ? 'Off' : x }))} onChange={(x) => setRx({ ...rx, esm: Number(x) })} />
          <Slider label="Nicardipine" value={rx.nic} min={0} max={15} step={2.5} unit=" mg/h" onChange={(x) => setRx({ ...rx, nic: x > 0 && x < 5 ? 5 : x })} />
          <Slider label="Weight" value={kg} min={40} max={130} unit=" kg" onChange={setKg} />
          <div className="flex flex-wrap gap-2"><Button onClick={() => wait(2)} disabled={s.t >= 60}>Wait 2 min</Button><Button variant="outline" onClick={() => wait(5)} disabled={s.t >= 60}>Wait 5 min</Button><Button variant="ghost" onClick={() => load(i)}>Start again</Button></div>
          <div className="grid grid-cols-3 gap-2"><Stat label="Esmolol pump" value={`${pump(rx.esm, kg, 10).toFixed(0)} mL/h`} /><Stat label="Nicardipine pump" value={`${(rx.nic / 0.1).toFixed(0)} mL/h`} /><Stat label="Pulse x pressure" value={`${Math.round(stress * 100)}%`} tone={stress > 1.02 ? RED : stress < 0.6 ? GREEN : undefined} /></div>
          <p className="text-xs text-muted-foreground">Esmolol at 10 mg/mL: {rx.esm} x {kg} x 60 / 10,000 = {pump(rx.esm, kg, 10).toFixed(1)} mL/h. Nicardipine at 0.1 mg/mL. Pulse x pressure is shown against arrival (100%).</p>
          <Verdict tone={msg.tone} title={msg.t}>{msg.x}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_CP: Record<string, () => ReactElement> = {
  'killer-board': () => <KillerBoard />,
  'pain-map': () => <PainMap />,
  'child-chest-pain': () => <ChildChestPain />,
  'stemi-spotter': () => <StemiSpotter />,
  'troponin-path': () => <TroponinPath />,
  'reperfusion-clock': () => <ReperfusionClock />,
  'heart-score': () => <HeartScore />,
  'add-rs': () => <AddRs />,
  'impulse-control': () => <ImpulseControl />,
};

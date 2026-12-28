/* eslint-disable react-refresh/only-export-components */
import { useId, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { ChestFilm, type ChestFinding } from '@/components/ed/Xray';
import { Echo, EchoLine, Sector, Shadow } from '@/components/ed/Ultrasound';
import { Monitor } from '@/components/ed/Monitor';
import { pathOf } from '@/lib/plot';
import { rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ASTHMA_CASES, CAP0, CURB_DEATH, PSI_DEATH, aaLimit, airAt, alveolarO2, amoxChild, ampDose, asthmaAt, asthmaDose, asthmaPlace, between, clamp, co2Time, curb65, curbItems, hco3At, kidKg, magnesium, makeGas, oseltamivir, pram, pramBand, pramKid, psi, reaches, round, rrLimit, satPoints, severeCap, shuffle, tensionVitals, wallAt,
  type CapIn, type Dose, type Drug, type GasKind, type Place, type PramIn, type Site, type Step,
} from '@/lib/clinical/sb';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}{tone === 'right' ? ' ✓' : tone === 'wrong' ? ' ✗' : ''}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
/** Running score for guess-first tools. */
function useQuiz<T extends string>(first = 1) {
  const [seed, setSeed] = useState(first); const [guess, setGuess] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, guess, n, ok, answer: (g: T, right: T) => { if (guess) return; setGuess(g); setN((v) => v + 1); if (g === right) setOk((v) => v + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
function Guess<T extends string>({ q, options, right, ask }: { q: { guess: T | null; n: number; ok: number; answer: (g: T, r: T) => void }; options: { v: T; l: string }[]; right: T; ask: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{ask}</span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (o.v === right ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}
      </div>
    </div>
  );
}

/* ───────────── shared drawings: lung scan, M-mode, breath sound ───────────── */
interface Scan { slide: boolean; b: number; fluid: number; solid: number }
const SCAN0: Scan = { slide: true, b: 0, fluid: 0, solid: 0 };
/** One rib space. b = number of B lines, fluid = cm, solid = 0 to 1. */
function LungScan({ s, t = 0, title, label = true }: { s: Scan; t?: number; title: string; label?: boolean }) {
  const PL = 62; const fluidY = PL + s.fluid * 18; const base = s.fluid > 0 ? fluidY : PL;
  const wob = s.slide ? Math.sin(t * 2.1) * 9 : 0;
  const bx = Array.from({ length: s.b }, (_, i) => 150 + (s.b === 1 ? 0 : (i / (s.b - 1) - 0.5) * 62) + wob * 0.8);
  return (
    <Sector depthCm={12} title={title} overlay={label ? <g fontSize={10} fill="#ffd166"><text x={6} y={16}>rib</text><path d="M20,20 L76,40" stroke="#ffd166" strokeWidth={0.8} /><text x={246} y={80}>pleura</text><path d="M244,76 L197,64" stroke="#ffd166" strokeWidth={0.8} /></g> : undefined}>
      <rect x={0} y={PL} width={300} height={180} fill="#1c1f22" />
      {s.fluid > 0 && <rect x={0} y={PL} width={300} height={s.fluid * 18} fill="#050607" />}
      {s.b === 0 && s.solid === 0 && s.fluid === 0 && [1, 2, 3].map((k) => <EchoLine key={k} d={`M106,${PL + k * 46} H194`} w={3} o={0.75 - k * 0.17} />)}
      {bx.map((x, i) => <path key={i} d={`M${x - 3},${base} L${x + 3},${base} L${x + 9},240 L${x - 9},240Z`} fill="#e8edf0" opacity={0.75} />)}
      {s.solid > 0 && <><Echo d={`M96,${base + 1} H204 L206,${base + 30 + s.solid * 70} L190,${base + 20 + s.solid * 74} L174,${base + 34 + s.solid * 72} L156,${base + 18 + s.solid * 76} L140,${base + 36 + s.solid * 70} L120,${base + 22 + s.solid * 74} L96,${base + 32 + s.solid * 68}Z`} level="mid" />{[[130, 14], [152, 22], [171, 13], [142, 34], [163, 40]].map(([x, y]) => <circle key={x} cx={x + wob * 0.3} cy={base + y} r={3} fill="#f4f6f8" />)}</>}
      {s.fluid > 0 && <EchoLine d={`M92,${fluidY} Q150,${fluidY + 5} 208,${fluidY}`} w={2.5} />}
      <Shadow x={80} y={48} w={44} /><Shadow x={220} y={48} w={44} />
      <EchoLine d="M60,48 Q80,34 100,48" w={4} /><EchoLine d="M200,48 Q220,34 240,48" w={4} />
      <EchoLine d={`M102,${PL} H198`} w={3.5} />
      {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={clamp(112 + i * 15 + wob, 103, 197)} cy={PL} r={2.4} fill="#11161a" />)}
    </Sector>
  );
}
/** Motion strip: sand under the pleura when the lung slides, straight lines when it does not. */
function MMode({ kind, title }: { kind: 'seashore' | 'barcode' | 'lung-point'; title: string }) {
  const sand = useMemo(() => { const R = rng(9); return Array.from({ length: 420 }, () => [R() * 296, 46 + R() * 72, 1 + R() * 3, 0.25 + R() * 0.6]); }, []);
  const still = (x: number) => kind === 'barcode' || (kind === 'lung-point' && x > 100 && x < 205);
  const R = rng(4);
  return (
    <svg viewBox="0 0 300 124" className="h-auto w-full rounded-lg" role="img" aria-label={title}>
      <title>{title}</title>
      <rect width={300} height={124} rx={8} fill="#0a0c0e" />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={0} x2={300} y1={6 + i * 4} y2={6 + i * 4} stroke="#aab2b8" strokeWidth={1 + R() * 1.4} opacity={0.25 + R() * 0.45} />)}
      <line x1={0} x2={300} y1={44} y2={44} stroke="#fff" strokeWidth={3} />
      {sand.filter(([x]) => !still(x)).map(([x, y, w, o], i) => <rect key={i} x={x} y={y} width={w} height={1.6} fill="#cfd6db" opacity={o} />)}
      {kind !== 'seashore' && Array.from({ length: 15 }, (_, i) => <line key={`b${i}`} x1={kind === 'barcode' ? 0 : 100} x2={kind === 'barcode' ? 300 : 205} y1={50 + i * 5} y2={50 + i * 5} stroke="#c3cbd1" strokeWidth={i % 3 ? 1.1 : 2.2} opacity={i % 2 ? 0.4 : 0.7} />)}
      {kind === 'lung-point' && [100, 205].map((x) => <line key={x} x1={x} x2={x} y1={46} y2={120} stroke="#ffd166" strokeWidth={1.4} strokeDasharray="4 3" />)}
    </svg>
  );
}
type Sound = 'clear' | 'wheeze' | 'crackles' | 'none' | 'faint' | 'stridor' | 'coarse';
const SOUND: Record<Sound, string> = { clear: 'soft breath in, quiet breath out', wheeze: 'many musical notes, long breath out', crackles: 'fine clicks late in the breath in', none: 'nothing', faint: 'barely any air', stridor: 'one harsh note on breathing in', coarse: 'loud bronchial breath, crackles' };
function soundPath(k: Sound, y0: number) {
  const R = rng(17 + k.length); let d = '';
  for (let x = 0; x <= 300; x += 1) {
    const u = (x % 150) / 150; const inn = u < 0.38 ? Math.sin((u / 0.38) * Math.PI) : 0, out = u >= 0.38 && u < 0.92 ? Math.sin(((u - 0.38) / 0.54) * Math.PI) : 0; const nz = R() * 2 - 1;
    const v = k === 'none' ? nz * 0.4 : k === 'faint' ? nz * (inn * 2.4 + 0.4) : k === 'clear' ? nz * (inn * 9 + out * 3) : k === 'wheeze' ? inn * nz * 5 + out * 14 * ((Math.sin(x * 1.25) + Math.sin(x * 1.7) + Math.sin(x * 0.9)) / 2.3) : k === 'stridor' ? inn * 16 * Math.sin(x * 1.4) + out * nz * 3 : k === 'crackles' ? nz * (inn * 5 + out * 2) + (inn > 0.25 && x % 7 === 0 ? 15 * (nz > 0 ? 1 : -1) : 0) : nz * (inn * 11 + out * 11) + (inn > 0.3 && x % 11 === 0 ? 14 : 0);
    d += `${x ? 'L' : 'M'}${x + 34},${(y0 - v).toFixed(1)}`;
  }
  return d;
}
function Sounds({ right, left, hush = false }: { right: Sound; left: Sound; hush?: boolean }) {
  const a = useMemo(() => soundPath(right, 26), [right]); const b = useMemo(() => soundPath(left, 70), [left]);
  return (
    <div>
      <svg viewBox="0 0 340 108" className="h-auto w-full rounded-lg bg-muted/50" role="img" aria-label="Breath sounds, right and left, over two breaths">
        <title>Breath sounds, right and left, over two breaths</title>
        {[0, 150].map((x) => <g key={x}><rect x={34 + x} y={6} width={57} height={86} fill={BLUE} opacity={0.12} /><rect x={91 + x} y={6} width={81} height={86} fill={AMBER} opacity={0.12} /><text x={62 + x} y={104} fontSize={10} textAnchor="middle" fill="currentColor">in</text><text x={131 + x} y={104} fontSize={10} textAnchor="middle" fill="currentColor">out</text></g>)}
        <path d={a} fill="none" stroke={VIOLET} strokeWidth={1.1} /><path d={b} fill="none" stroke={VIOLET} strokeWidth={1.1} />
        <text x={6} y={30} fontSize={11} fontWeight={700} fill="currentColor">R</text><text x={6} y={74} fontSize={11} fontWeight={700} fill="currentColor">L</text>
      </svg>
      {!hush && <p className="mt-1 text-xs text-muted-foreground">Right: {SOUND[right]}. Left: {SOUND[left]}.</p>}
    </div>
  );
}

/* ───────────── 1a. breath-detective ───────────── */
type Dx = 'asthma' | 'copd' | 'edema' | 'pneumonia' | 'ptx' | 'effusion' | 'object' | 'acid' | 'anemia';
interface DxInfo { l: string; key: string; act: string; bad: [string, string]; why: string; go: string; goL: string }
const DX: Record<Dx, DxInfo> = {
  asthma: { l: 'Asthma attack', key: 'Wheeze on both sides, long breath out, clear film, A lines with sliding.', act: 'Albuterol with ipratropium, steroid by mouth', bad: ['Furosemide by vein', 'Antibiotic and fluids'], why: 'Narrow, swollen airways: open them now and treat the swelling in the same hour.', go: 'asthma-copd', goL: 'Asthma and COPD attacks' },
  copd: { l: 'COPD attack', key: 'Smoker, barrel chest, wheeze, flat diaphragm, long history. A lines with sliding.', act: 'Oxygen to 88 to 92%, bronchodilators, gas', bad: ['Oxygen until 99%', 'Drain the chest'], why: 'High-flow oxygen raises CO2 and deaths in COPD. Titrate, then look at the gas for mask support.', go: 'asthma-copd', goL: 'Asthma and COPD attacks' },
  edema: { l: 'Lung edema from the heart', key: 'Cannot lie flat, fine crackles at both bases, high pressure, B lines on both sides.', act: 'Sit up, mask pressure (CPAP), lower the afterload', bad: ['30 mL/kg of saline', 'Albuterol every 20 min'], why: 'Mask pressure cut intubation about in half in 20 trials. A wheeze here is wet airways, not asthma. Drugs and causes: Cardio Master.', go: 'chest-pain', goL: 'Chest pain' },
  pneumonia: { l: 'Pneumonia', key: 'Fever, one patch of coarse sound, tissue-like lung on ultrasound.', act: 'Oxygen, antibiotic in the first hours, judge severity', bad: ['Steroid inhaler and home', 'Chest drain'], why: 'One wet, solid patch with fever. Severity decides the place and the drug.', go: 'pneumonia', goL: 'Pneumonia' },
  ptx: { l: 'Collapsed lung', key: 'Sudden pain on one side, no breath sound there, no sliding.', act: 'Check for tension, then watch, aspirate or drain', bad: ['Mask pressure (CPAP)', 'Furosemide by vein'], why: 'Positive pressure can turn a simple air leak into tension. Look for low pressure first.', go: 'pneumothorax', goL: 'Collapsed lung' },
  effusion: { l: 'Large pleural effusion', key: 'Weeks of breathlessness, dull base, no sound over it, black fluid on ultrasound.', act: 'Ultrasound-guided tap and pleural tests', bad: ['Needle in the 2nd space', 'Albuterol every 20 min'], why: 'Fluid squeezes the lung. The tap gives relief and the diagnosis; take off 1.5 L at most.', go: 'pneumothorax', goL: 'Pleural fluid' },
  object: { l: 'Inhaled object', key: 'Toddler, sudden choking, wheeze or quiet breath on one side, no fever.', act: 'Keep calm, call for bronchoscopy', bad: ['Albuterol and home', 'Amoxicillin for 5 days'], why: 'One-sided wheeze that began in a second is an object until seen otherwise. A normal film does not clear it.', go: 'child-breathing', goL: 'Hard breathing in children' },
  acid: { l: 'Deep breathing from acidosis', key: 'Deep, fast breaths, clear chest, good saturation: the lungs answer an acid blood.', act: 'Glucose, ketones, venous gas', bad: ['Paper bag', 'Chest CT first'], why: 'Kussmaul breathing blows off CO2. The disease is in the blood, so the lungs look normal.', go: 'dka-hhs', goL: 'DKA and HHS' },
  anemia: { l: 'Severe anemia', key: 'Clear chest, saturation normal, pale gums and palms, fast pulse.', act: 'Blood count, look for bleeding, cross-match', bad: ['High-flow oxygen and home', 'Inhaler trial'], why: 'Saturation shows how full the hemoglobin is, not how much there is.', go: 'gi-bleeding', goL: 'Bleeding from the gut' },
};
const DXS = Object.keys(DX) as Dx[];
interface Pt { dx: Dx; who: string; story: string; side: 'right' | 'left'; v: { hr: number; sbp: number; dbp: number; spo2: number; rr: number; tempC: number }; child: boolean; sound: [Sound, Sound]; film: ChestFinding; scan: Scan; scanSide: string; extra?: string }
function patient(seed: number): Pt {
  const R = rng(seed + 301); R(); const dx = DXS[(seed * 4 + 1) % DXS.length]; const side = R() > 0.5 ? 'right' as const : 'left' as const;
  const bt = (a: number, b: number) => Math.round(between(R, a, b)); const sex = R() > 0.5; const w = sex ? 'woman' : 'man', g = sex ? 'girl' : 'boy';
  const two = (hit: Sound, other: Sound): [Sound, Sound] => (side === 'right' ? [hit, other] : [other, hit]);
  const base = { dx, side, child: false, sound: ['clear', 'clear'] as [Sound, Sound], film: 'normal' as ChestFinding, scan: SCAN0, scanSide: 'both sides alike' };
  const V = (hr: [number, number], s: [number, number], sp: [number, number], rr: [number, number], tc: [number, number]) => { const b = bt(...s); return { hr: bt(...hr), sbp: b, dbp: Math.round(b * 0.62), spo2: bt(...sp), rr: bt(...rr), tempC: round(between(R, ...tc), 1) }; };
  if (dx === 'asthma') { const kid = R() > 0.4; const a = kid ? bt(5, 14) : bt(19, 42); return { ...base, child: kid, who: `${a}-year-old ${kid ? g : w}`, story: 'a cold for two days, then tight breathing since last night; speaks in phrases', v: V(kid ? [126, 144] : [108, 126], [108, 132], [89, 94], kid ? [34, 46] : [26, 34], [36.7, 37.4]), sound: ['wheeze', 'wheeze'], film: 'hyperinflation' }; }
  if (dx === 'copd') return { ...base, who: `${bt(61, 79)}-year-old ${w}`, story: 'forty years of smoking, morning cough for years, more sputum and less breath since Monday', v: V([100, 116], [136, 158], [82, 88], [26, 34], [36.6, 37.8]), sound: ['wheeze', 'wheeze'], film: 'hyperinflation' };
  if (dx === 'edema') return { ...base, who: `${bt(63, 86)}-year-old ${w}`, story: 'woke at 3 am and had to sit at the window; ankles swollen for a week', v: V([104, 126], [172, 208], [82, 89], [28, 38], [36.3, 36.9]), sound: ['crackles', 'crackles'], film: 'edema', scan: { ...SCAN0, b: 5 } };
  if (dx === 'pneumonia') { const kid = R() > 0.5; const a = kid ? bt(3, 12) : bt(38, 80); return { ...base, child: kid, who: `${a}-year-old ${kid ? g : w}`, story: 'chills, cough and pain on one side for two days', v: V(kid ? [128, 146] : [102, 122], [104, 130], [88, 93], kid ? [40, 52] : [24, 32], [38.7, 39.9]), sound: two('coarse', 'clear'), film: 'consolidation', scan: { ...SCAN0, solid: 0.7 }, scanSide: `${side} base; the other side shows A lines` }; }
  if (dx === 'ptx') { const a = bt(16, 31); return { ...base, child: a < 18, who: `tall ${a}-year-old ${a < 18 ? g : w}`, story: 'a sudden stab in the chest at rest, short of breath since', v: V([92, 110], [116, 132], [92, 96], [20, 28], [36.5, 37.1]), sound: two('none', 'clear'), film: 'pneumothorax', scan: { ...SCAN0, slide: false }, scanSide: `${side} front; the other side slides` }; }
  if (dx === 'effusion') return { ...base, who: `${bt(54, 80)}-year-old ${w}`, story: 'three weeks of shrinking breath, sleeps on one side, weight loss', v: V([90, 106], [118, 142], [90, 94], [22, 28], [36.5, 37.3]), sound: two('faint', 'clear'), film: 'effusion', scan: { ...SCAN0, fluid: 5 }, scanSide: `${side} base; the other side shows A lines` };
  if (dx === 'object') return { ...base, child: true, who: `${bt(14, 34)}-month-old ${g}`, story: 'choked while eating nuts an hour ago, coughs since; was well this morning', v: V([124, 146], [90, 102], [92, 96], [34, 44], [36.6, 37.1]), sound: two('wheeze', 'clear'), film: 'normal', extra: 'The film looks normal, as it often does.' };
  if (dx === 'acid') { const kid = R() > 0.4; const a = kid ? bt(8, 16) : bt(19, 40); return { ...base, child: kid, who: `${a}-year-old ${kid ? g : w}`, story: 'thirst for ten days, vomiting since morning, breathes deep and fast', v: V(kid ? [122, 140] : [112, 128], [98, 116], [98, 100], [30, 40], [36.4, 37.2]) }; }
  return { ...base, who: `${bt(34, 68)}-year-old ${w}`, story: 'gets breathless on one flight of stairs for two weeks; gums and palms look pale, on brown skin too', v: V([108, 124], [98, 114], [98, 100], [20, 26], [36.4, 37]) };
}
function BreathDetective() {
  const q = useQuiz<Dx>(2); const p = useMemo(() => patient(q.seed), [q.seed]);
  const [seen, setSeen] = useState<string[]>([]); const [act, setAct] = useState<string | null>(null); const [pts, setPts] = useState(0);
  const c = useClock({ rate: 1, start: true });
  const opts = useMemo(() => { const R = rng(q.seed + 900); R(); const o = shuffle(R, DXS.filter((d) => d !== p.dx)).slice(0, 4); return shuffle(R, [p.dx, ...o]).map((v) => ({ v, l: DX[v].l })); }, [q.seed, p.dx]);
  const acts = useMemo(() => { const R = rng(q.seed + 77); R(); return shuffle(R, [DX[p.dx].act, ...DX[p.dx].bad]); }, [q.seed, p.dx]);
  const look = (k: string) => setSeen((s) => (s.includes(k) ? s : [...s, k]));
  const d = DX[p.dx]; const show = (k: string) => seen.includes(k) || !!q.guess;
  return (
    <Frame id="breath-detective" title="Breath detective" sub="New patient each time. Listen, scan, film; name the cause, then act." src={['sb-blue', 'sb-laursen', 'sb-nivcochrane', 'sb-lusreview']}>
      <div className="rounded-xl bg-muted/60 p-3 text-sm"><span className="font-semibold">A {p.who}</span>: {p.story}.</div>
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Monitor v={p.v} alarm={{ spo2: p.v.spo2 < 92, temp: p.v.tempC >= 38.5 }} seed={q.seed} />
          <div className="flex flex-wrap gap-1.5">
            {[['sound', 'Listen'], ['us', 'Lung ultrasound'], ['film', 'Chest film']].map(([k, l]) => <Button key={k} variant={show(k) ? 'soft' : 'outline'} onClick={() => look(k)} disabled={show(k)}>{l}</Button>)}
          </div>
          {show('sound') && <Sounds right={p.sound[0]} left={p.sound[1]} />}
        </div>
        <div className="min-w-0 space-y-3">
          {show('us') && <div><LungScan s={p.scan} t={c.t} title="Generated lung ultrasound" label={false} /><p className="mt-1 text-xs text-muted-foreground">{p.scanSide[0].toUpperCase() + p.scanSide.slice(1)}. {p.scan.slide ? 'The pleura slides.' : 'The pleura does not slide.'}</p></div>}
          {show('film') && <div><ChestFilm finding={p.film} side={p.side} size={0.6} child={p.child} title="Generated chest film" />{p.extra && <p className="mt-1 text-xs text-muted-foreground">{p.extra}</p>}</div>}
          {!show('us') && !show('film') && <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Each test you skip earns a point. Hands and ears first.</p>}
        </div>
      </div>
      <div className="mt-4"><Guess q={{ ...q, answer: (g, r) => { if (!q.guess && g === r) setPts((x) => x + 4 - seen.length); q.answer(g, r); } }} options={opts} right={p.dx} ask="What is it?" /></div>
      {q.guess && (
        <div className="fade-in mt-3 space-y-3">
          <Verdict tone={q.guess === p.dx ? 'ok' : 'warn'} title={d.l}>{d.key}</Verdict>
          <div><div className="mb-1.5 text-sm font-medium">First treatment or next step?</div><div className="flex flex-wrap gap-1.5">{acts.map((a) => <Chip key={a} on={act === a} disabled={!!act} tone={act ? (a === d.act ? 'right' : a === act ? 'wrong' : undefined) : undefined} onClick={() => { setAct(a); if (a === d.act) setPts((x) => x + 1); }}>{a}</Chip>)}</div></div>
          {act && <Verdict tone="info" title={act === d.act ? 'Right step' : `Better: ${d.act}`}>{d.why} More: <Go id={d.go}>{d.goL}</Go>.</Verdict>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold tabular-nums">{pts} points</span><Button onClick={() => { q.next(); setSeen([]); setAct(null); }}><Shuffle className="h-4 w-4" /> New patient</Button></div>
    </Frame>
  );
}

/* ───────────── 1b. lung-ultrasound ───────────── */
type Us = 'dry' | 'wet' | 'air' | 'fluid' | 'solid';
const US: Record<Us, { l: string; s: (R: () => number) => Scan; m: 'seashore' | 'barcode'; say: string; mean: string }> = {
  dry: { l: 'Dry lung, sliding', s: () => SCAN0, m: 'seashore', say: 'A lines: the pleura echoes itself at equal steps, and it slides.', mean: 'Air reaches the pleura. In a breathless adult, asthma or COPD fits: sensitivity 89%, specificity 97%. A clear scan with a low saturation and no wheeze needs another look, and an embolus is one possible cause (Cardio Master).' },
  wet: { l: 'Wet lung', s: (R) => ({ ...SCAN0, b: 3 + Math.floor(R() * 4) }), m: 'seashore', say: 'B lines: three or more bright rays in one view, from the pleura to the bottom, wiping out the A lines.', mean: 'On both sides: water from the heart (97% sensitive, 95% specific in the first study). On one side: think pneumonia.' },
  air: { l: 'Air in the pleura', s: () => ({ ...SCAN0, slide: false }), m: 'barcode', say: 'A lines but no sliding, no B line. The motion strip shows a barcode.', mean: 'Suggests a collapsed lung. No sliding alone is not proof: a scarred pleura or a blocked bronchus does it too. The lung point, where sliding starts again, proves it.' },
  fluid: { l: 'Pleural fluid', s: (R) => ({ ...SCAN0, fluid: 2 + R() * 4 }), m: 'seashore', say: 'A black space between the pleura and a bright lung line that moves with each breath.', mean: 'Effusion. Septa inside point to infection or old blood.' },
  solid: { l: 'Solid lung', s: (R) => ({ ...SCAN0, solid: 0.35 + R() * 0.6 }), m: 'seashore', say: 'Lung that looks like liver, a ragged deep border, bright dots of air that move with the breath.', mean: 'Consolidation. Moving air dots favor pneumonia over a plugged, collapsed lobe.' },
};
const readScan = (s: Scan): Us => (s.fluid > 0 ? 'fluid' : s.solid > 0 ? 'solid' : s.b >= 3 ? 'wet' : !s.slide ? 'air' : 'dry');
function LungUltrasound() {
  const [mode, setMode] = useState<'build' | 'quiz'>('build'); const [s, setS] = useState<Scan>({ ...SCAN0, b: 4 }); const q = useQuiz<Us>(1); const c = useClock({ rate: 1, start: true });
  const right = (Object.keys(US) as Us[])[(q.seed * 3 + 2) % 5];
  const quiz = useMemo(() => { const R = rng(q.seed + 5); R(); return US[right].s(R); }, [q.seed, right]);
  const cur = mode === 'build' ? s : quiz; const k = mode === 'build' ? readScan(s) : right; const show = mode === 'build' || !!q.guess;
  return (
    <Frame id="lung-ultrasound" title="Lung ultrasound" sub="Add water, air or fluid and watch the picture change. Then read unknown scans." src={['sb-blue', 'sb-bluefull', 'sb-signs', 'sb-lusreview']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'build', l: 'Build a lung' }, { v: 'quiz', l: 'Read an unknown' }]} />
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0"><LungScan s={cur} t={c.t} title={show ? `Lung ultrasound: ${US[k].l}` : 'Lung ultrasound, unknown'} /><div className="mt-2"><MMode kind={cur.slide ? 'seashore' : 'barcode'} title={cur.slide ? 'Motion strip: sand under the pleura' : 'Motion strip: straight lines, barcode'} /></div>
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>Motion strip through the pleura{show ? cur.slide ? ': seashore' : ': barcode' : ''}</span><button type="button" className="inline-flex items-center gap-1 rounded-lg border px-2 py-1" onClick={() => c.setRunning(!c.running)}>{c.running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}{c.running ? 'Pause' : 'Breathe'}</button></div></div>
        <div className="min-w-0 space-y-3">
          {mode === 'build' ? <>
            <Slider label="Water in the lung: B lines in this view" value={s.b} min={0} max={7} onChange={(b) => setS({ ...s, b, solid: 0 })} hint="3 or more count as a wet zone" />
            <Slider label="Fluid in the pleura" value={s.fluid} min={0} max={7} step={0.5} unit=" cm" onChange={(fluid) => setS({ ...s, fluid, slide: fluid > 0 ? true : s.slide })} />
            <Slider label="Solid lung" value={Math.round(s.solid * 100)} min={0} max={100} step={5} unit="%" onChange={(v) => setS({ ...s, solid: v / 100, b: v > 0 ? 0 : s.b, slide: v > 0 ? true : s.slide })} />
            <Toggle label="Pleura slides" on={s.slide} onChange={(slide) => setS(slide ? { ...s, slide } : { slide, b: 0, fluid: 0, solid: 0 })} hint="Off = air between the two layers" />
          </> : <Guess q={q} options={(Object.keys(US) as Us[]).map((v) => ({ v, l: US[v].l }))} right={right} ask="What does this window show?" />}
          {show && <Verdict tone={k === 'dry' ? 'ok' : k === 'air' ? 'stop' : 'info'} title={k === 'dry' && cur.b > 0 ? 'One or two B lines: can be normal' : US[k].l}>{US[k].say} {US[k].mean}</Verdict>}
          {mode === 'quiz' && <Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next scan</Button>}
          {k === 'air' && show && <div><MMode kind="lung-point" title="Motion strip at the lung point" /><p className="text-xs text-muted-foreground">Lung point: sand, then lines, then sand. This one sign is specific.</p></div>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 1c. gas-reader ───────────── */
const GAS: Record<GasKind, { l: string; why: string; next: string }> = {
  'early-asthma': { l: 'Attack, still strong', why: 'CO2 is low because the patient breathes hard; the gradient is wide because many lung units are blocked.', next: 'Expected in a real attack. Treat, and watch for a CO2 that climbs back to normal.' },
  'tired-asthma': { l: 'Asthma, now tiring', why: 'CO2 above 40 in an attack means the pump is failing. Bicarbonate has hardly moved, so it is new.', next: 'Call the ICU. Full treatment at once: albuterol without a break, ipratropium, steroid, magnesium. See Intubation for the plan.' },
  chronic: { l: 'Old CO2 retention', why: 'CO2 is high, bicarbonate has risen about 3.5 for every 10, pH is near normal: the kidneys had weeks.', next: 'This is the patient\'s normal. Aim for 88 to 92%.' },
  'acute-on-chronic': { l: 'New rise on old retention', why: 'Bicarbonate is high, so CO2 was high before, but pH is below 7.35, so there is a new rise.', next: 'Oxygen to 88 to 92%, bronchodilators, then a bilevel mask if pH stays at 7.35 or below.' },
  ketoacidosis: { l: 'Lungs answering an acid blood', why: 'Bicarbonate is the first fall; CO2 follows by Winter: 1.5 x bicarbonate + 8. The gradient is normal: healthy lungs.', next: 'Anion gap, glucose, ketones, lactate.' },
  panic: { l: 'Overbreathing, healthy lungs', why: 'CO2 is low, pH is high and the gradient is normal. Lungs work well.', next: 'Exclude the dangerous causes first (sepsis, aspirin, a clot, acidosis) and then name it anxiety.' },
  weak: { l: 'Healthy lungs, weak pump', why: 'CO2 is high but the gradient is normal: too little breath, not bad lung.', next: 'Support the breath, then find the cause: opioid, stroke, muscle or nerve weakness.' },
  'clear-wide': { l: 'Wide gradient, clear chest', why: 'CO2 is low and the gradient is wide, yet the chest and film are clear.', next: 'Blood passes unaired lung. An embolus is one possible cause; Cardio Master covers it.' },
};
function AcidMap({ pco2, hco3, show }: { pco2: number; hco3: number; show: boolean }) {
  const line = (ph: number) => Array.from({ length: 17 }, (_, i) => [10 + i * 5, hco3At(ph, 10 + i * 5)] as [number, number]).filter(([, y]) => y >= 2 && y <= 46);
  const up = [40, 90], dn = [15, 40];
  return (
    <Plot h={250} x={[10, 90]} y={[0, 46]} xTicks={[20, 40, 60, 80]} yTicks={[0, 12, 24, 36]} xLabel="PaCO2, mmHg" yLabel="Bicarbonate, mEq/L" title="Acid-base map with pH lines">
      {(sx, sy) => <>
        {[7.1, 7.2, 7.3, 7.4, 7.5, 7.6].map((ph) => { const l = line(ph); const e = l[l.length - 1]; return <g key={ph}><path d={pathOf(l, sx, sy)} fill="none" stroke="currentColor" strokeOpacity={ph === 7.4 ? 0.6 : 0.22} /><text x={Math.min(sx(e[0]) + 2, 330)} y={sy(e[1]) + (e[0] >= 90 ? -3 : 9)} fontSize={9} fill="currentColor" opacity={0.75}>{ph.toFixed(1)}</text></g>; })}
        {show && <>
          <path d={`${pathOf(up.map((x) => [x, 24 + 0.1 * (x - 40)] as [number, number]), sx, sy)}`} stroke={RED} strokeWidth={2.5} />
          <path d={`${pathOf(up.map((x) => [x, 24 + 0.35 * (x - 40)] as [number, number]), sx, sy)}`} stroke={AMBER} strokeWidth={2.5} />
          <path d={`${pathOf(dn.map((x) => [x, 24 + 0.2 * (x - 40)] as [number, number]), sx, sy)}`} stroke={RED} strokeWidth={2.5} />
          <path d={pathOf([[14, 4], [17, 6], [23, 10], [32, 16], [38, 20]], sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.5} />
          <g fontSize={10} fontWeight={600}><text x={sx(69)} y={sy(22.4)} fill={RED}>new CO2</text><text x={sx(60)} y={sy(27.8)} fill={AMBER}>old CO2</text><text x={sx(30)} y={sy(9)} fill={VIOLET}>acid blood</text></g>
        </>}
        <circle cx={sx(pco2)} cy={sy(hco3)} r={6.5} fill={BLUE} stroke="#fff" strokeWidth={2} />
      </>}
    </Plot>
  );
}
function GasReader() {
  const [seed, setSeed] = useState(2); const g = useMemo(() => makeGas(seed), [seed]); const [ans, setAns] = useState<string[]>([]); const [tot, setTot] = useState({ n: 0, ok: 0 });
  const wide = g.aa > g.limit + 2; const low = g.hco3 < 20;
  const kinds = useMemo(() => { const R = rng(seed + 44); R(); return shuffle(R, [g.kind, ...shuffle(R, (Object.keys(GAS) as GasKind[]).filter((k) => k !== g.kind)).slice(0, 3)]); }, [seed, g.kind]);
  const steps: { ask: string; o: string[]; r: string; why: string }[] = [
    { ask: '1. pH: which side of 7.35 to 7.45?', o: ['Acid', 'Normal', 'Alkaline'], r: g.ph < 7.35 ? 'Acid' : g.ph > 7.45 ? 'Alkaline' : 'Normal', why: `pH is ${g.ph.toFixed(2)}.` },
    { ask: '2. What drives it?', o: ['High CO2', 'Low CO2', 'Low bicarbonate'], r: low && g.ph < 7.35 ? 'Low bicarbonate' : g.pco2 > 45 ? 'High CO2' : 'Low CO2', why: low && g.ph < 7.35 ? `Bicarbonate ${g.hco3} is the first problem. Expected CO2 = 1.5 x ${g.hco3} + 8 = ${round(1.5 * g.hco3 + 8)}, give or take 2.` : `CO2 is ${g.pco2} and moves pH in the direction you see. Bicarbonate says the change is ${({ acute: 'new', chronic: 'old', mixed: 'new on top of old', neither: 'small' })[co2Time(g.pco2, g.hco3)]}.` },
    { ask: '3. Is the oxygen gradient wide for the age?', o: ['Wide', 'Normal'], r: wide ? 'Wide' : 'Normal', why: `Alveolar O2 = ${g.fio2} x 713 - ${g.pco2}/0.8 = ${round(alveolarO2(g.fio2, g.pco2))}. Minus ${g.pao2} = ${g.aa} mmHg. Limit at ${g.age} years: ${g.age}/4 + 4 = ${round(aaLimit(g.age))}.${g.fio2 > 0.21 ? ' The limit holds for room air; extra oxygen widens it a little.' : ''}` },
    { ask: '4. Name the pattern', o: kinds.map((k) => GAS[k].l), r: GAS[g.kind].l, why: GAS[g.kind].why },
  ];
  const done = ans.length === steps.length;
  return (
    <Frame id="gas-reader" title="Blood gas reader" sub="Endless gases, four questions, always in the same order." src={['sb-acidbase', 'sb-aa', 'sb-aalimit', 'sb-vbg']}>
      <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{g.age} years.</b> {g.story[0].toUpperCase() + g.story.slice(1)}.</div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"><Stat label="pH" value={g.ph.toFixed(2)} /><Stat label="PaCO2, mmHg" value={g.pco2} /><Stat label="Bicarbonate, mEq/L" value={g.hco3.toFixed(0)} /><Stat label={`PaO2 on ${round(g.fio2 * 100)}% O2`} value={g.pao2} /></div>
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0"><AcidMap pco2={g.pco2} hco3={g.hco3} show={ans.length > 1} /><p className="text-xs text-muted-foreground">The thin curves are pH. The blue dot is this patient. Colored lines appear after step 2.</p></div>
        <div className="min-w-0 space-y-2.5">
          {steps.slice(0, ans.length + 1).map((s, i) => (
            <div key={i}><div className="mb-1 text-sm font-medium">{s.ask}</div><div className="flex flex-wrap gap-1.5">{s.o.map((o) => <Chip key={o} on={ans[i] === o} disabled={i < ans.length} tone={i < ans.length ? (o === s.r ? 'right' : o === ans[i] ? 'wrong' : undefined) : undefined} onClick={() => { setAns([...ans, o]); setTot((x) => ({ n: x.n + 1, ok: x.ok + (o === s.r ? 1 : 0) })); }}>{o}</Chip>)}</div>{i < ans.length && <p className="mt-1 text-xs text-muted-foreground">{s.why}</p>}</div>
          ))}
          {done && <Verdict tone={g.kind === 'tired-asthma' || g.kind === 'weak' ? 'stop' : 'info'} title={`${GAS[g.kind].l}: next step`}>{GAS[g.kind].next}</Verdict>}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2"><span className="text-sm text-muted-foreground" aria-live="polite">{tot.ok} of {tot.n} steps right</span><Button onClick={() => { setSeed(seed + 1); setAns([]); }}><Shuffle className="h-4 w-4" /> New gas</Button></div>
    </Frame>
  );
}

/* ───────────── 2a. asthma-run ───────────── */
/** Cross-section of one small airway: muscle ring, swollen lining, mucus, lumen. */
function Bronchus({ spasm, swell }: { spasm: number; swell: number }) {
  const lumen = clamp(56 * (1 - (spasm + swell) * 0.86), 6, 56); const wall = 12 + swell * 34; const muscle = 7 + spasm * 22;
  const folds = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2; const r = lumen * (1 + 0.13 * (spasm + swell) * Math.sin(a * 9)); return `${i ? 'L' : 'M'}${(110 + r * Math.cos(a)).toFixed(1)},${(104 + r * Math.sin(a)).toFixed(1)}`; }).join('');
  const lab = (y: number, x: number, ty: number, t: string, c: string) => <g key={t}><path d={`M${x},${y} L206,${ty - 3}`} stroke={c} strokeWidth={1} fill="none" /><text x={209} y={ty} fontSize={10.5} fill="currentColor">{t}</text></g>;
  return (
    <svg viewBox="0 0 300 208" className="h-auto w-full" role="img" aria-label="Small airway in cross-section">
      <title>Small airway in cross-section</title>
      <circle cx={110} cy={104} r={clamp(lumen + wall + muscle, 20, 100)} fill="hsl(350 45% 48%)" />
      <circle cx={110} cy={104} r={lumen + wall} fill="hsl(12 70% 76%)" />
      <path d={`${folds}Z`} fill="hsl(205 75% 92%)" stroke="hsl(12 45% 50%)" strokeWidth={1.4} />
      {swell > 0.12 && <path d={`M${110 - lumen * 0.75},${104 + lumen * 0.35} Q110,${104 + lumen * (1.05 - swell)} ${110 + lumen * 0.75},${104 + lumen * 0.35} Q110,${104 + lumen * 1.15} ${110 - lumen * 0.75},${104 + lumen * 0.35}Z`} fill="hsl(60 45% 62%)" opacity={0.9} />}
      {lab(104 - lumen - wall - muscle / 2, 114, 24, 'muscle', 'hsl(350 45% 48%)')}
      {lab(104 - lumen - wall / 2, 122, 48, 'swollen lining', 'hsl(12 60% 55%)')}
      {lab(104, 110 + lumen * 0.5, 104, 'air', 'hsl(205 60% 50%)')}
      {lab(104 + lumen * 0.6, 112, 150, 'mucus', 'hsl(60 45% 45%)')}
      <text x={209} y={186} fontSize={11} fontWeight={700} fill="currentColor">{Math.round((lumen / 56) ** 2 * 100)}% open</text>
    </svg>
  );
}
const DRUGS: { d: Drug; l: string; s: string }[] = [
  { d: 'oxygen', l: 'Oxygen to 92 to 95%', s: 'O2' }, { d: 'saba', l: 'Albuterol', s: 'A' }, { d: 'ipra', l: 'Ipratropium', s: 'I' }, { d: 'steroid', l: 'Steroid', s: 'S' }, { d: 'mg', l: 'Magnesium IV', s: 'Mg' }, { d: 'epi', l: 'Epinephrine IM', s: 'E' },
];
const DCOL: Record<Drug, string> = { oxygen: BLUE, saba: GREEN, ipra: 'hsl(170 60% 36%)', steroid: AMBER, mg: VIOLET, epi: RED };
function AsthmaRun() {
  const [id, setId] = useState('sev'); const c = ASTHMA_CASES.find((x) => x.id === id) ?? ASTHMA_CASES[0]; const [doses, setDoses] = useState<Dose[]>([]); const [place, setPlace] = useState<Place | null>(null);
  const k = useClock({ rate: 2, max: 240 }); const t = Math.floor(k.t); const s = useMemo(() => asthmaAt(c, t, doses), [c, t, doses]); const n = pram(s.pram);
  const curve = useMemo(() => Array.from({ length: Math.floor(t / 6) + 1 }, (_, i) => { const m = i * 6; const q = asthmaAt(c, m, doses); return [m, c.child ? pram(q.pram) : q.pef] as [number, number]; }).concat([[t, c.child ? n : s.pef]]), [c, doses, t, n, s.pef]);
  const reset = (x = id) => { setId(x); setDoses([]); setPlace(null); k.reset(); };
  const give = (d: Drug) => { if (place) return; setDoses((v) => (d === 'oxygen' && v.some((x) => x.d === d) ? v.filter((x) => x.d !== d) : [...v, { t, d }])); };
  const cnt = (d: Drug) => doses.filter((x) => x.d === d).length;
  const quiet = s.ob > 0.88; const snd: Sound = quiet ? 'faint' : s.ob > 0.2 ? 'wheeze' : 'clear';
  const D = asthmaDose(c.kg, c.age);
  const doseText: Record<Drug, string> = { oxygen: s.onO2 ? 'on, tap to stop' : 'mask or prongs', saba: `${round(D.albMg, 1)} mg neb or ${D.albPuffs} puffs`, ipra: `${D.ipraMcg} mcg, first 3 only`, steroid: c.child ? `dexamethasone ${round(D.dex, 1)} mg` : 'prednisone 40 to 50 mg', mg: `${round(D.mg)} mg over 20 min`, epi: `${round(D.epi, 2)} mg, 1 mg/mL` };
  const best = asthmaPlace(c, t, doses); const firstS = doses.find((x) => x.d === 'steroid')?.t; const early = doses.filter((x) => x.d === 'saba' && x.t <= 60).length;
  const notes = [
    { ok: early >= 2, l: `Albuterol in the first hour: ${early} dose${early === 1 ? '' : 's'}`, why: 'Every 20 min for 3 doses, or without a break if severe.' },
    { ok: firstS !== undefined && firstS <= 60, l: firstS === undefined ? 'No steroid given' : `Steroid at ${firstS} min`, why: 'It needs hours to work, so give it in the first hour.' },
    { ok: cnt('ipra') >= 2, l: `Ipratropium: ${cnt('ipra')} dose${cnt('ipra') === 1 ? '' : 's'}`, why: 'With the first 3 albuterol doses it cuts admissions by about a quarter.' },
    { ok: cnt('mg') === 1 || (c.id === 'mod' && cnt('mg') === 0), l: `Magnesium: ${cnt('mg')} dose${cnt('mg') === 1 ? '' : 's'}`, why: 'One dose for an attack still severe after the first hour, or life-threatening at the door. Watch the blood pressure.' },
    { ok: cnt('epi') === 0 || c.id === 'near', l: `Epinephrine: ${cnt('epi')}`, why: 'For anaphylaxis, or when almost no air moves and inhaled drugs cannot get in.' },
  ];
  return (
    <Frame id="asthma-run" title="Run the attack" sub="Pick a patient, start the clock, give drugs, then choose the place. A teaching model, not patient data." src={['sb-gina', 'sb-cps', 'sb-msdtable', 'sb-iprachild', 'sb-mgchild']}>
      <div className="flex flex-wrap gap-1.5">{ASTHMA_CASES.map((x) => <Chip key={x.id} on={id === x.id} onClick={() => reset(x.id)}>{x.label}</Chip>)}</div>
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Monitor v={{ hr: s.hr, sbp: c.child ? 104 : 128, dbp: c.child ? 62 : 78, spo2: Math.round(s.spo2), rr: Math.round(s.rr) }} alarm={{ spo2: s.spo2 < 92, rr: s.rr > (c.child ? 40 : 30) || s.rr < 14 }} />
          <div className="grid grid-cols-3 gap-2"><Stat label={c.child ? 'PRAM, 0 to 12' : 'Peak flow, % best'} value={c.child ? n : round(s.pef)} tone={(c.child ? n >= 8 : s.pef < 50) ? RED : (c.child ? n >= 4 : s.pef <= 70) ? AMBER : GREEN} /><Stat label="PaCO2, mmHg" value={round(s.co2)} tone={s.co2 >= 40 ? RED : undefined} /><Stat label="Look" value={<span className="text-base">{s.tired > 0.6 ? 'drowsy' : s.tired > 0.3 ? 'tiring' : s.ob > 0.7 ? 'words' : s.ob > 0.4 ? 'phrases' : 'sentences'}</span>} /></div>
          <Sounds right={snd} left={snd} hush />
          <p className="text-xs text-muted-foreground" aria-live="polite">{quiet ? 'Silent chest: too little air moves to make a wheeze. The worst sign, not a better one.' : s.co2 >= 38 && s.ob > 0.7 ? 'CO2 is back at a normal number while the airway is tight: the patient is tiring.' : s.ob > 0.4 ? 'Wheeze on both sides, long breath out. A low CO2 is expected.' : 'Air moves well.'}</p>
        </div>
        <div className="min-w-0">
          <Bronchus spasm={s.spasm} swell={s.swell} />
          <Plot h={170} x={[0, 240]} y={c.child ? [0, 12] : [0, 100]} xTicks={[0, 60, 120, 180, 240]} yTicks={c.child ? [0, 3, 7, 12] : [0, 50, 70, 100]} xLabel="minutes" yLabel={c.child ? 'PRAM' : 'peak flow %'} title="Course of the attack">
            {(sx, sy) => <><path d={pathOf(curve, sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.5} />{doses.filter((x) => x.d !== 'oxygen').map((x, i) => <g key={i}><line x1={sx(x.t)} x2={sx(x.t)} y1={18} y2={134} stroke={DCOL[x.d]} strokeOpacity={0.5} /><text x={sx(x.t)} y={14 + (i % 3) * 10} fontSize={9} fontWeight={700} textAnchor="middle" fill={DCOL[x.d]}>{DRUGS.find((y) => y.d === x.d)?.s}</text></g>)}</>}
          </Plot>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {DRUGS.map((x) => <button key={x.d} type="button" disabled={!!place || (x.d === 'steroid' && cnt('steroid') > 0) || (x.d === 'mg' && cnt('mg') > 0)} onClick={() => give(x.d)} className="rounded-xl border p-2 text-left text-xs transition hover:bg-muted disabled:opacity-50" style={{ borderColor: DCOL[x.d] }}><span className="block text-sm font-semibold">{x.l}{cnt(x.d) > 0 && x.d !== 'oxygen' ? ` x${cnt(x.d)}` : ''}</span>{doseText[x.d]}</button>)}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-muted px-3 py-2 text-sm font-bold tabular-nums">{t} min</span>
        <Button variant="soft" disabled={!!place} onClick={() => k.setRunning(!k.running)}>{k.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run</>}</Button>
        <Button variant="outline" disabled={!!place || t >= 240} onClick={() => k.setT((v) => Math.min(240, v + 20))}>+20 min</Button>
        <Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Reset</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5"><span className="text-sm font-medium">Send to:</span>{([['home', 'Home'], ['ward', 'Ward or observation'], ['icu', 'ICU']] as [Place, string][]).map(([v, l]) => <Chip key={v} on={place === v} disabled={!!place} tone={place ? (v === best.place ? 'right' : v === place ? 'wrong' : undefined) : undefined} onClick={() => { setPlace(v); k.setRunning(false); }}>{l}</Chip>)}</div>
      {place && (
        <div className="fade-in mt-3 space-y-2">
          <Verdict tone={place === best.place ? 'ok' : 'warn'} title={place === best.place ? 'Right place for now' : `Better now: ${({ home: 'home', ward: 'ward or observation', icu: 'ICU' })[best.place]}`}>{best.why} {best.place === 'home' ? 'Leave with a steroid course, a controller that holds an inhaled steroid, spacer practice, a written plan and a visit in 2 to 7 days.' : 'Keep treating while you arrange it.'}</Verdict>
          <ul className="space-y-1 text-sm">{notes.map((x) => <li key={x.l} className="flex gap-2"><span aria-hidden style={{ color: x.ok ? GREEN : AMBER }}>{x.ok ? '✓' : '!'}</span><span><b>{x.l}.</b> {x.why}</span></li>)}</ul>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2b. pram-score ───────────── */
function ChestCut({ p, on }: { p: PramIn; on: (k: keyof PramIn) => void }) {
  const lung = (k: 1 | -1) => { const X = (v: number) => 150 + k * v; return `M${X(16)},92 C${X(34)},72 ${X(58)},84 ${X(72)},120 C${X(84)},158 ${X(86)},190 ${X(82)},212 C${X(62)},198 ${X(38)},198 ${X(18)},208Z`; };
  const air = [1, 0.72, 0.42, 0.14][p.entry]; const btn = (k: keyof PramIn, l: string) => ({ role: 'button', tabIndex: 0, 'aria-label': `Change ${l}`, className: 'cursor-pointer', onClick: () => on(k), onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); on(k); } } });
  return (
    <svg viewBox="0 0 300 236" className="h-auto w-full" role="group" aria-label="Neck and chest cut-away: tap a part to change it">
      <title>Neck and chest cut-away with the five PRAM items</title>
      <g {...btn('scalene', 'scalene muscles')}>
        {[1, -1].map((k) => <path key={k} d={`M${150 + k * 22},6 L${150 + k * 34},6 L${150 + k * (54 + p.scalene * 2)},72 L${150 + k * 36},72Z`} fill={p.scalene ? 'hsl(350 60% 48%)' : 'hsl(350 30% 70%)'} stroke="hsl(350 40% 35%)" strokeWidth={p.scalene ? 2.4 : 0.8} />)}
        <rect x={180} y={4} width={40} height={66} fill="transparent" />
      </g>
      <rect x={141} y={4} width={18} height={100} rx={6} fill="hsl(205 50% 86%)" stroke="hsl(205 30% 50%)" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={142} x2={158} y1={14 + i * 13} y2={14 + i * 13} stroke="hsl(205 30% 55%)" strokeWidth={2.4} />)}
      <g {...btn('entry', 'air entry')}>
        {([1, -1] as const).map((k) => <g key={k}><path d={lung(k)} fill="hsl(205 85% 60%)" fillOpacity={0.18 + 0.62 * air} stroke="hsl(205 45% 45%)" strokeWidth={1.4} />{p.entry >= 1 && <path d={`M${150 + k * 20},176 L${150 + k * 82},176 L${150 + k * 82},210 L${150 + k * 20},206Z`} fill="hsl(220 15% 30%)" opacity={0.35} />}{p.entry >= 2 && <path d={`M${150 + k * 24},88 L${150 + k * 58},92 L${150 + k * 68},118 L${150 + k * 20},118Z`} fill="hsl(220 15% 30%)" opacity={0.35} />}</g>)}
      </g>
      <g {...btn('wheeze', 'wheeze')}>
        <rect x={84} y={128} width={132} height={34} fill="transparent" />
        {([1, -1] as const).map((k) => <path key={k} d={Array.from({ length: 45 }, (_, i) => `${i ? 'L' : 'M'}${(150 + k * (24 + i)).toFixed(1)},${(146 + (p.entry === 3 ? 1 : 2 + p.wheeze * 3.4) * (p.wheeze ? Math.sin(i * 1.15) : 0)).toFixed(1)}`).join('')} fill="none" stroke={VIOLET} strokeWidth={2} />)}
      </g>
      <g {...btn('supra', 'notch above the breastbone')}>
        <path d={p.supra ? 'M122,84 Q150,112 178,84 Q150,96 122,84Z' : 'M122,84 Q150,92 178,84 Q150,88 122,84Z'} fill={p.supra ? RED : 'hsl(28 40% 60%)'} stroke="hsl(20 40% 35%)" />
        {p.supra > 0 && <path d="M150,66 V82 M145,77 L150,83 L155,77" stroke={RED} strokeWidth={2.4} fill="none" />}
      </g>
      <path d="M72,80 Q104,68 124,82 M228,80 Q196,68 176,82" stroke="hsl(40 30% 70%)" strokeWidth={7} fill="none" strokeLinecap="round" />
      <g fontSize={10.5} fill="currentColor"><text x={226} y={32}>scalene</text><text x={226} y={44}>{p.scalene ? 'tight: 2' : 'soft: 0'}</text><text x={4} y={58}>notch</text><text x={4} y={70}>{p.supra ? 'pulls in: 2' : 'flat: 0'}</text><text x={4} y={134}>air entry</text><text x={4} y={146}>{p.entry} of 3</text><text x={242} y={134}>wheeze</text><text x={242} y={146}>{p.wheeze} of 3</text></g>
      <path d="M46,74 L120,90 M222,36 L200,44" stroke="currentColor" strokeOpacity={0.4} fill="none" />
      <text x={150} y={230} fontSize={10.5} textAnchor="middle" fill="currentColor">tap a part to change it</text>
    </svg>
  );
}
const ENTRY = ['normal', 'less at the bases', 'less at top and base', 'almost none']; const WHZ = ['none', 'on breathing out only', 'on breathing in too', 'heard without a stethoscope, or silent chest'];
const PRAMDO = { mild: ['Mild: albuterol, look again in an hour', 'Albuterol by spacer. If it stays 3 or less for 1 to 2 hours, with 92% or more on air, the child can go home.'], moderate: ['Moderate: albuterol up to 3 times, steroid in the first hour', 'Add ipratropium. Still 4 or more at 4 to 6 hours after the steroid: admit.'], severe: ['Severe: everything at once', 'Oxygen, albuterol and ipratropium back to back, steroid, then magnesium if the first round fails. Still 8 or more after 1 to 2 hours: speak to the ICU.'] } as const;
function PramScore() {
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn'); const [p, setP] = useState<PramIn>({ supra: 2, scalene: 0, entry: 1, wheeze: 2, sat: 1 }); const [sat, setSat] = useState(93);
  const q = useQuiz<string>(3); const kid = useMemo(() => pramKid(q.seed), [q.seed]); const kt = pram(kid);
  const opts = useMemo(() => { const R = rng(q.seed + 12); R(); const o = shuffle(R, [-3, -2, 2, 3, 4, -4].map((d) => kt + d).filter((v) => v >= 0 && v <= 12)).slice(0, 3); return shuffle(R, [kt, ...o]).map(String); }, [q.seed, kt]);
  const cur = mode === 'learn' ? p : kid; const n = pram(cur); const b = pramBand(n);
  const tap = (k: keyof PramIn) => { if (mode === 'quiz') return; if (k === 'supra' || k === 'scalene') setP({ ...p, [k]: p[k] ? 0 : 2 }); else if (k === 'entry' || k === 'wheeze') setP({ ...p, [k]: ((p[k] + 1) % 4) as 0 }); };
  const show = mode === 'learn' || !!q.guess;
  return (
    <Frame id="pram-score" title="PRAM: score the child" sub="Five signs, 0 to 12 points, ages 1 to 17. Tap the drawing, or score a stranger." src={['sb-cps']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'learn', l: 'Learn the signs' }, { v: 'quiz', l: 'Score new children' }]} />
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0"><ChestCut p={cur} on={tap} />
          <svg viewBox="0 0 300 44" className="h-auto w-full" role="img" aria-label={show ? `PRAM ${n} of 12` : 'PRAM scale'}><title>{show ? `PRAM ${n} of 12, ${b}` : 'PRAM scale'}</title>{Array.from({ length: 12 }, (_, i) => <rect key={i} x={8 + i * 24} y={8} width={21} height={15} rx={3} fill={i < 3 ? GREEN : i < 7 ? AMBER : RED} opacity={show && i < n ? 0.95 : 0.18} />)}<g fontSize={10} fill="currentColor"><text x={8} y={38}>mild 0-3</text><text x={82} y={38}>moderate 4-7</text><text x={180} y={38}>severe 8-12</text></g></svg></div>
        <div className="min-w-0 space-y-3 text-sm">
          {mode === 'learn' ? <>
            <Slider label="Saturation on air" value={sat} min={84} max={100} unit="%" onChange={(v) => { setSat(v); setP({ ...p, sat: satPoints(v) }); }} hint="95 or more: 0. 92 to 94: 1. Under 92: 2." />
            <Segmented label="Air entry" value={String(p.entry)} onChange={(v) => setP({ ...p, entry: Number(v) as 0 })} options={['0', '1', '2', '3'].map((v) => ({ v, l: v }))} /><p className="text-xs text-muted-foreground">{ENTRY[p.entry]}</p>
            <Segmented label="Wheeze" value={String(p.wheeze)} onChange={(v) => setP({ ...p, wheeze: Number(v) as 0 })} options={['0', '1', '2', '3'].map((v) => ({ v, l: v }))} /><p className="text-xs text-muted-foreground">{WHZ[p.wheeze]}</p>
            <div className="grid grid-cols-2 gap-2"><Toggle label="Notch pulls in" on={p.supra === 2} onChange={() => tap('supra')} /><Toggle label="Scalenes tight" on={p.scalene === 2} onChange={() => tap('scalene')} /></div>
          </> : <>
            <ul className="list-disc space-y-1 pl-5"><li>{kid.age} years, saturation {kid.spo2}% on air</li><li>Notch above the breastbone: {kid.supra ? 'pulls in' : 'flat'}</li><li>Scalene muscles: {kid.scalene ? 'tight with each breath' : 'soft'}</li><li>Air entry: {ENTRY[kid.entry]}</li><li>Wheeze: {WHZ[kid.wheeze]}</li></ul>
            <Guess q={q} options={opts.map((v) => ({ v, l: v }))} right={String(kt)} ask="PRAM?" />
            {q.guess && <p className="text-xs text-muted-foreground">Notch {kid.supra} + scalene {kid.scalene} + air entry {kid.entry} + wheeze {kid.wheeze} + saturation {kid.sat} = {kt}.</p>}
            <Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next child</Button>
          </>}
        </div>
      </div>
      {show && <div className="mt-3"><Verdict tone={b === 'mild' ? 'ok' : b === 'moderate' ? 'warn' : 'stop'} title={`PRAM ${n}. ${PRAMDO[b][0]}`}>{PRAMDO[b][1]} Drowsy, blue or gray gums, or a silent chest overrules any score.</Verdict></div>}
    </Frame>
  );
}

/* ───────────── 2c. asthma-doses ───────────── */
function Syringe({ ml, max, label, color }: { ml: number; max: number; label: string; color: string }) {
  const f = clamp(ml / max, 0, 1);
  return <svg viewBox="0 0 150 44" className="h-auto w-full max-w-[190px]" role="img" aria-label={`${label}: ${ml} mL`}><title>{`${label}: ${ml} mL`}</title><rect x={16} y={10} width={100} height={20} rx={3} fill="none" stroke="currentColor" strokeOpacity={0.6} /><rect x={16} y={11} width={100 * f} height={18} fill={color} opacity={0.65} /><rect x={14 + 100 * f} y={8} width={4} height={24} fill="currentColor" opacity={0.7} /><path d={`M${18 + 100 * f},20 H136 M136,10 V30 M16,20 H2`} stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />{[0.25, 0.5, 0.75].map((k) => <line key={k} x1={16 + k * 100} x2={16 + k * 100} y1={30} y2={35} stroke="currentColor" strokeOpacity={0.6} />)}<text x={66} y={43} fontSize={9.5} textAnchor="middle" fill="currentColor">{max} mL full</text></svg>;
}
function AsthmaDoses() {
  const [age, setAge] = useState(6); const [kg, setKg] = useState(20); const [per, setPer] = useState(50); const adult = age >= 18;
  const d = asthmaDose(kg, age); const mg = adult ? 2000 : magnesium(kg, per); const max = adult ? 120 : 90;
  const set = (a: number, w: number) => { setAge(a); setKg(w); };
  const changeAge = (a: number) => { setAge(a); setKg(clamp(Math.round(a < 18 ? kidKg(a * 12) : Math.max(kg, 50)), 8, a >= 18 ? 120 : 90)); };
  const rows: { n: string; dose: string; how: string; math: string }[] = [
    { n: 'Albuterol, nebulized', dose: `${round(d.albMg, 1)} mg`, how: 'every 20 min, 3 doses', math: adult ? 'adult 2.5 to 5 mg' : `0.15 mg/kg x ${kg} = ${round(0.15 * kg, 1)} mg; never under 2.5` },
    { n: 'Albuterol, spacer', dose: `${d.albPuffs} puffs`, how: '90 mcg each, one puff at a time, every 20 min', math: adult ? 'US range' : 'Canada: 5 under 20 kg, 10 from 20 kg. US range: 4 to 10' },
    { n: 'Albuterol without a break', dose: adult ? '10 to 15 mg/h' : `${round(0.5 * kg, 1) > 10 ? '10 to 20' : round(d.cont[0], 1)} mg/h`, how: 'severe attack', math: adult ? 'fixed' : `0.5 mg/kg/h = ${round(0.5 * kg, 1)}; ceiling 10 to 20 by hospital` },
    { n: 'Ipratropium, nebulized', dose: `${d.ipraMcg} mcg`, how: 'with the first 3 albuterol doses', math: adult ? '500 mcg = 2.5 mL' : `250 mcg under 30 kg, 500 from 30 kg (${d.ipraMcg / 200} mL of 500 mcg per 2.5 mL)` },
    ...(adult ? [] : [{ n: 'Dexamethasone', dose: `${round(d.dex, 1)} mg`, how: 'by mouth, 1 dose, or 2 doses a day apart', math: `0.6 mg/kg x ${kg} = ${round(0.6 * kg, 1)}; hospitals cap at 12 to 16` }]),
    { n: adult ? 'Prednisone' : 'or Prednisone', dose: adult ? '40 to 50 mg' : `${round(Math.min(d.predMax, kg))} to ${round(d.pred)} mg`, how: adult ? 'daily, 5 to 7 days' : 'daily, 3 to 5 days', math: adult ? 'fixed' : `1 to 2 mg/kg; cap ${d.predMax} mg at this age` },
    { n: 'Magnesium sulfate, IV', dose: `${round(mg)} mg`, how: 'once over 20 min, monitor pressure', math: adult ? '2 g fixed' : `${per} mg/kg x ${kg} = ${round(per * kg)}; cap 2,000 (some hospitals 2,500)` },
    { n: 'Epinephrine, IM', dose: `${round(d.epi, 2)} mg`, how: 'thigh; anaphylaxis or no air moving', math: adult ? '0.3 to 0.5 mg = 0.3 to 0.5 mL of 1 mg/mL' : `0.01 mg/kg = ${round(d.epi, 2)} mL of 1 mg/mL; cap 0.5` },
  ];
  return (
    <Frame id="asthma-doses" title="Asthma doses by weight" sub="Every dose with its sum, its cap and the volume." src={['sb-msdtable', 'sb-cps', 'sb-gina', 'sb-mgbag', 'sb-childmn', 'sb-msdasthma']}>
      <Presets items={[{ l: '2 years, 12 kg', v: [2, 12] }, { l: '6 years, 20 kg', v: [6, 20] }, { l: '14 years, 60 kg', v: [14, 60] }, { l: 'Adult, 75 kg', v: [40, 75] }]} onPick={([a, w]) => set(a, w)} />
      <div className="grid gap-3 sm:grid-cols-3"><Slider label="Age" value={age} min={1} max={70} unit=" years" onChange={changeAge} /><Slider label="Weight" value={clamp(kg, 8, max)} min={8} max={max} unit=" kg" onChange={setKg} />{adult ? <div className="self-center text-sm text-muted-foreground">Adult doses are fixed.</div> : <Slider label="Magnesium" value={per} min={25} max={75} step={5} unit=" mg/kg" onChange={setPer} hint="40 to 75 used; 50 is common" />}</div>
      <div className="mt-3 grid min-w-0 gap-4 lg:grid-cols-[1.35fr_1fr]">
        <ul className="min-w-0 divide-y rounded-xl border">{rows.map((r) => <li key={r.n} className="flex items-baseline justify-between gap-3 px-3 py-2 text-sm"><span className="min-w-0"><b>{r.n}</b><span className="block text-xs text-muted-foreground">{r.how}. {r.math}.</span></span><span className="shrink-0 whitespace-nowrap text-right font-bold tabular-nums">{r.dose}</span></li>)}</ul>
        <div className="min-w-0 space-y-2">
          <Plot h={200} x={[0, 90]} y={[0, 5]} xTicks={[10, 30, 50, 70, 90]} yTicks={[0, 1, 2, 3, 4]} xLabel="weight, kg" yLabel="magnesium, g" title="Magnesium dose against weight, with the cap">
            {(sx, sy) => <><path d={pathOf([[0, 0], [Math.min(90, 5000 / per), Math.min(5, (per * 90) / 1000)]], sx, sy)} stroke={RED} strokeDasharray="5 4" fill="none" /><path d={pathOf([[0, 0], [2000 / per, 2], [90, 2]], sx, sy)} stroke={VIOLET} strokeWidth={3} fill="none" /><circle cx={sx(clamp(kg, 0, 90))} cy={sy(mg / 1000)} r={6} fill={VIOLET} stroke="#fff" strokeWidth={2} /><text x={sx(88)} y={sy(2.18)} fontSize={10} textAnchor="end" fill="currentColor">cap 2 g{adult ? '' : `, reached at ${Math.ceil(2000 / per)} kg`}</text></>}
          </Plot>
          <div className="flex items-center gap-3 text-sm"><Syringe ml={round(mg / 40, 1)} max={50} label="Magnesium premix" color={VIOLET} /><span><b>{round(mg / 40, 1)} mL</b> of the 2 g in 50 mL bag (40 mg/mL)</span></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={mg >= 2000 && !adult ? 'warn' : 'info'} title={mg >= 2000 && !adult ? `The cap decides: ${round(per * kg)} mg would be too much` : 'Before magnesium'}>Magnesium opens vessels as well as airways. Put the child on the monitor, have a fluid bolus ready, and check the pressure during the drip and for an hour after.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 3a. film-reader ───────────── */
type Fr = 'rul' | 'rml' | 'rll' | 'ling' | 'lll' | 'lul' | 'eff' | 'edema' | 'ptx' | 'round' | 'thymus' | 'normal';
const FR: Record<Fr, { l: string; lost: string; why: string }> = {
  rul: { l: 'Right upper lobe', lost: 'upper right mediastinum', why: 'White above a sharp, flat lower edge: the horizontal fissure is the floor of the upper lobe.' },
  rml: { l: 'Right middle lobe', lost: 'right heart border', why: 'The right heart border is gone, the diaphragm stays sharp. The middle lobe touches the heart.' },
  rll: { l: 'Right lower lobe', lost: 'right diaphragm', why: 'The right diaphragm is gone, the heart border stays sharp. The lower lobe sits on the diaphragm, behind the heart.' },
  ling: { l: 'Lingula', lost: 'left heart border', why: 'The left heart border is gone. The lingula is the left side\'s middle lobe.' },
  lll: { l: 'Left lower lobe', lost: 'left diaphragm', why: 'The left heart border is clear, but the diaphragm behind the heart is gone. The most missed place: look through the heart.' },
  lul: { l: 'Left upper lobe', lost: 'aortic knob', why: 'White haze at the top left hides the aortic knob.' },
  eff: { l: 'Pleural effusion', lost: 'angle and diaphragm', why: 'The angle is filled and the top edge curves up the side wall. No air tubes inside.' },
  edema: { l: 'Lung edema', lost: 'nothing on one side only', why: 'Haze spreads from both hila, short lines at the edges. Both sides alike.' },
  ptx: { l: 'Collapsed lung', lost: 'lung markings outside a white line', why: 'A thin white edge with no markings beyond it.' },
  round: { l: 'Round pneumonia (child)', lost: 'nothing', why: 'A ball-shaped shadow in a febrile child. Treat as pneumonia; it is not a tumor by default.' },
  thymus: { l: 'Normal thymus', lost: 'nothing', why: 'A sail with a straight lower edge beside the upper mediastinum in a baby or toddler. Normal. Vessels show through it.' },
  normal: { l: 'Normal film', lost: 'nothing', why: 'Both heart borders and both diaphragms are sharp, lungs dark to the edge. An early pneumonia can still look like this.' },
};
const FRS = Object.keys(FR) as Fr[];
function LobeFilm({ k, side, child, mark }: { k: Fr; side: 'right' | 'left'; child: boolean; mark: boolean }) {
  const id = useId().replace(/:/g, '');
  const blobs: Partial<Record<Fr, ReactNode>> = {
    rul: <path d="M112,56 C90,46 62,60 47,98 L45,113 Q80,109 112,112Z" />, lul: <path d="M148,56 C170,46 198,60 210,96 Q196,118 150,112Z" />,
    rml: <path d="M116,122 C96,118 76,126 64,142 C66,162 92,178 118,176Z" />, ling: <path d="M150,120 C172,118 200,128 206,148 C204,168 186,176 176,182 L150,160Z" />,
    rll: <path d="M40,150 C56,144 82,150 92,166 L95,192 C70,184 48,184 32,200Z" />, lll: <path d="M150,180 C176,172 202,164 224,168 L230,204 C204,186 176,188 150,204Z" />,
    round: <circle cx={side === 'right' ? 74 : 188} cy={128} r={19} />,
  };
  const at: Partial<Record<Fr, [number, number]>> = { rul: [112, 80], lul: [150, 76], rml: [100, 146], ling: [184, 150], rll: [66, 182], lll: [190, 186] };
  const m = at[k];
  return (
    <ChestFilm finding={k === 'eff' ? 'effusion' : k === 'edema' ? 'edema' : k === 'ptx' ? 'pneumothorax' : 'normal'} side={side} size={0.55} child={child} title={mark ? `Generated film: ${FR[k].l}` : 'Generated chest film, unknown'}>
      <defs><filter id={`${id}b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={k === 'round' ? 2 : 4} /></filter></defs>
      {blobs[k] && <g fill="#d9e0e6" opacity={0.86} filter={`url(#${id}b)`}>{blobs[k]}</g>}
      {k === 'rul' && <path d="M46,113 Q80,109 112,112" stroke="#eef2f5" strokeWidth={1.4} fill="none" />}
      {(k === 'rml' || k === 'rll' || k === 'rul') && [0, 1, 2].map((i) => <path key={i} d={k === 'rul' ? `M106,${84 + i * 7} q-16,${-3 + i * 4} -30,${-6 + i * 8}` : k === 'rml' ? `M108,${136 + i * 8} q-14,${i * 3} -26,${i * 5 - 2}` : `M86,${160 + i * 8} q-14,${i * 3} -26,${i * 4 + 2}`} stroke="#1a2127" strokeWidth={2} fill="none" opacity={0.6} />)}
      {k === 'thymus' && <path d="M116,62 L74,104 L114,112Z" fill="#cfd7dd" opacity={0.7} />}
      {mark && m && <g><circle cx={m[0]} cy={m[1]} r={17} fill="none" stroke="#ffd166" strokeWidth={2.2} strokeDasharray="5 3" /><text x={130} y={242} fontSize={11} textAnchor="middle" fill="#ffd166" stroke="#07090c" strokeWidth={3} paintOrder="stroke">{`border lost: ${FR[k].lost}`}</text></g>}
    </ChestFilm>
  );
}
function FilmReader() {
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn'); const [pick, setPick] = useState<Fr>('rml'); const q = useQuiz<Fr>(1);
  const right = FRS[(q.seed * 5 + 2) % FRS.length]; const R0 = rng(q.seed + 60); R0(); const side = R0() > 0.5 ? 'right' as const : 'left' as const; const child = right === 'round' || right === 'thymus' || R0() > 0.65;
  const opts = useMemo(() => { const R = rng(q.seed + 33); R(); return shuffle(R, [right, ...shuffle(R, FRS.filter((k) => k !== right)).slice(0, 3)]).map((v) => ({ v, l: FR[v].l })); }, [q.seed, right]);
  const k = mode === 'learn' ? pick : right; const show = mode === 'learn' || !!q.guess;
  return (
    <Frame id="film-reader" title="Which lobe?" sub="A white patch hides the edge it touches. That lost edge names the lobe." src={['sb-silhouette', 'sb-ats2025', 'sb-effusion']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'learn', l: 'Learn the borders' }, { v: 'quiz', l: 'Read new films' }]} />
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <LobeFilm k={k} side={mode === 'learn' ? 'right' : side} child={mode === 'learn' ? pick === 'round' || pick === 'thymus' : child} mark={show} />
        <div className="min-w-0 space-y-3">
          {mode === 'learn' ? <div className="flex flex-wrap gap-1.5">{FRS.map((v) => <Chip key={v} on={pick === v} onClick={() => setPick(v)}>{FR[v].l}</Chip>)}</div> : <><p className="text-sm text-muted-foreground">{child ? 'A child' : 'An adult'} with {['fever and cough', 'cough and fast breathing', 'fever and pain on breathing in'][q.seed % 3]}. Check four edges: right heart, left heart, right diaphragm, left diaphragm.</p><Guess q={q} options={opts} right={right} ask="Your reading?" /></>}
          {show && <Verdict tone={mode === 'learn' ? 'info' : q.guess === right ? 'ok' : 'warn'} title={FR[k].l}>{FR[k].why}</Verdict>}
          {mode === 'quiz' && <Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next film</Button>}
          <p className="text-xs text-muted-foreground">The patient&apos;s right is on your left. Film found 70% of adult pneumonias and lung ultrasound 95% in the 2025 guideline review.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3b. cap-site ───────────── */
const CAP_PRE: { l: string; v: Partial<CapIn> }[] = [
  { l: 'Fit 28, sick', v: { age: 28, rr: 34, bun: 22, hr: 128, multilobar: true, pf: 210, spo2: 88, temp: 39.4, dbp: 64, sbp: 104 } },
  { l: '84, quite well', v: { age: 84, rr: 20, hr: 88, spo2: 95, temp: 38.1, bun: 17 } },
  { l: '67, cancer', v: { age: 67, cancer: true, effusion: true, rr: 24, spo2: 92, bun: 18 } },
  { l: '76, shock', v: { age: 76, confused: true, rr: 34, sbp: 82, dbp: 44, bun: 38, pressor: true, pf: 180, spo2: 86, ph: 7.28 } },
];
function RiskAxis({ curb, cls }: { curb: number; cls: number }) {
  const X = (v: number) => 50 + ((Math.log10(clamp(v, 0.1, 100)) + 1) / 3) * 270; const col = (v: number) => (v < 3 ? GREEN : v < 10 ? AMBER : RED);
  return (
    <svg viewBox="0 0 340 128" className="h-auto w-full" role="img" aria-label="30-day risk of death by CURB-65 and PSI">
      <title>30-day risk of death by CURB-65 and PSI</title>
      {[0.1, 1, 10, 50].map((v) => <g key={v}><line x1={X(v)} x2={X(v)} y1={10} y2={104} stroke="currentColor" strokeOpacity={0.18} /><text x={X(v)} y={118} fontSize={10} textAnchor="middle" fill="currentColor">{v}%</text></g>)}
      <text x={2} y={36} fontSize={10} fontWeight={600} fill="currentColor">CURB</text><text x={2} y={84} fontSize={10} fontWeight={600} fill="currentColor">PSI</text>
      {CURB_DEATH.map((v, i) => <g key={i}><circle cx={X(v)} cy={32} r={i === curb ? 12 : 7} fill={col(v)} opacity={i === curb ? 1 : 0.28} /><text x={X(v)} y={36} fontSize={i === curb ? 12 : 9} fontWeight={700} textAnchor="middle" fill={i === curb ? '#fff' : 'currentColor'}>{i}</text></g>)}
      {[1, 2, 3, 4, 5].map((c) => { const [a, b] = PSI_DEATH[c]; return <g key={c}><rect x={X(a) - 6} y={70} width={X(b) - X(a) + 12} height={20} rx={6} fill={col(b)} opacity={c === cls ? 1 : 0.28} /><text x={(X(a) + X(b)) / 2} y={84} fontSize={10} fontWeight={700} textAnchor="middle" fill={c === cls ? '#fff' : 'currentColor'}>{['I', 'II', 'III', 'IV', 'V'][c - 1]}</text></g>; })}
      <path d={`M${X(CURB_DEATH[curb])},45 L${(X(PSI_DEATH[cls][0]) + X(PSI_DEATH[cls][1])) / 2},69`} stroke="currentColor" strokeDasharray="3 3" />
    </svg>
  );
}
function CapSite() {
  const [p, setP] = useState<CapIn>({ ...CAP0, ...CAP_PRE[0].v }); const [well, setWell] = useState(true);
  const up = (v: Partial<CapIn>) => setP((x) => ({ ...x, ...v })); const c = curb65(p), s = psi(p), a = severeCap(p); const items = curbItems(p); const comorbid = p.cancer || p.liver || p.hf || p.stroke || p.renal || !well;
  const place = a.severe ? 'icu' : p.spo2 < 90 || s.cls >= 4 || c >= 3 ? 'ward' : c === 2 || s.cls === 3 ? 'think' : 'home';
  const clash = a.severe && !a.major.length && s.cls <= 3 ? 'The scores say low risk, yet three minor criteria mark severe disease. PSI and CURB-65 lean on age, so they undercall the sick young patient. Trust the minor criteria for the ICU question.' : c <= 1 && s.cls >= 4 ? 'CURB-65 is low but PSI is high: PSI counts old age, cancer, other disease and lab values that CURB-65 never asks about.' : c >= 2 && s.cls <= 2 ? 'CURB-65 is higher than PSI: a single vital sign weighs more there.' : 'Here the tools agree.';
  const drug = { home: comorbid ? ['Home, with other illness', 'Amoxicillin-clavulanate 875/125 mg twice a day plus azithromycin 500 mg then 250 mg a day, or plus doxycycline 100 mg twice a day. Or levofloxacin 750 mg a day alone. At least 3 days, under 5 if stable.'] : ['Home, healthy adult', 'Amoxicillin 1 g three times a day, or doxycycline 100 mg twice a day. At least 3 days, under 5 if stable. A positive viral test in a healthy outpatient: no antibiotic is the 2025 suggestion.'], think: ['Short stay or home with a visit tomorrow', 'Decide on oxygen, eating, help at home and the trend. Drugs as for home; IV only if the gut fails.'], ward: ['Ward', 'Ceftriaxone 1 to 2 g IV a day plus azithromycin 500 mg a day. Or levofloxacin 750 mg alone. No steroid in non-severe pneumonia.'], icu: ['ICU or step-up unit', 'Ceftriaxone 2 g IV a day plus azithromycin 500 mg, first dose now. Hydrocortisone 200 mg a day within 24 hours, unless influenza is the cause. Blood and sputum cultures, Legionella and pneumococcal urine antigens. Treat 5 days or more.'] }[place];
  return (
    <Frame id="cap-site" title="Home, ward or ICU?" sub="One adult patient, three rules side by side. Community pneumonia only, never hospital-acquired." src={['sb-curb', 'sb-psi', 'sb-psitable', 'sb-ats2019', 'sb-ats2025', 'sb-capecod']}>
      <Presets items={CAP_PRE} onPick={(v) => { setP({ ...CAP0, ...v }); setWell(true); }} />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2.5">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Slider label="Age" value={p.age} min={18} max={95} unit=" y" onChange={(age) => up({ age })} /><Slider label="Breaths" value={p.rr} min={12} max={48} unit="/min" onChange={(rr) => up({ rr })} />
            <Slider label="Systolic" value={p.sbp} min={70} max={180} onChange={(sbp) => up({ sbp, dbp: Math.min(p.dbp, sbp - 15) })} /><Slider label="Diastolic" value={p.dbp} min={35} max={110} onChange={(dbp) => up({ dbp, sbp: Math.max(p.sbp, dbp + 15) })} />
            <Slider label="BUN" value={p.bun} min={6} max={70} unit=" mg/dL" onChange={(bun) => up({ bun })} /><Slider label="Pulse" value={p.hr} min={60} max={160} onChange={(hr) => up({ hr })} />
            <Slider label="Temperature" value={p.temp} min={34} max={41} step={0.1} unit=" °C" onChange={(temp) => up({ temp })} /><Slider label="SpO2 on air" value={p.spo2} min={78} max={100} unit="%" onChange={(spo2) => up({ spo2 })} />
            <Slider label="Arterial pH" value={p.ph} min={7.1} max={7.5} step={0.01} onChange={(ph) => up({ ph })} /><Slider label="PaO2/FiO2" value={p.pf} min={80} max={450} step={10} onChange={(pf) => up({ pf })} />
          </div>
          <div className="flex flex-wrap gap-1.5">{([['confused', 'New confusion'], ['female', 'Woman'], ['home', 'Nursing home'], ['cancer', 'Cancer'], ['hf', 'Heart failure'], ['stroke', 'Stroke'], ['liver', 'Liver disease'], ['renal', 'Kidney disease'], ['effusion', 'Effusion'], ['multilobar', 'More than 1 lobe'], ['lowCells', 'WBC <4 or platelets <100'], ['fluids', 'Needs much fluid'], ['pressor', 'Vasopressor'], ['vent', 'Ventilator']] as [keyof CapIn, string][]).map(([k, l]) => <Chip key={k} on={!!p[k]} onClick={() => up({ [k]: !p[k] })}>{l}</Chip>)}<Chip on={!well} onClick={() => setWell(!well)}>Diabetes, lung disease or alcohol</Chip></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="CURB-65" value={c} tone={c >= 3 ? RED : c === 2 ? AMBER : GREEN} /><Stat label={`PSI, ${s.cls === 1 ? 'no sum needed' : `${s.points} points`}`} value={['I', 'II', 'III', 'IV', 'V'][s.cls - 1]} tone={s.cls >= 4 ? RED : s.cls === 3 ? AMBER : GREEN} /><Stat label="Severe by ATS/IDSA" value={a.severe ? 'yes' : 'no'} tone={a.severe ? RED : GREEN} /></div>
          <RiskAxis curb={c} cls={s.cls} />
          <p className="text-xs text-muted-foreground">Deaths within 30 days. CURB items on: {['confusion', 'BUN over 19', 'rate 30+', 'low pressure', 'age 65+'].filter((_, i) => items[i]).join(', ') || 'none'}. Major: {a.major.join(', ') || 'none'}. Minor, {a.minor.length} of 3 needed: {a.minor.join(', ') || 'none'}.</p>
          <Verdict tone="info" title="Where they differ">{clash}</Verdict>
          <Verdict tone={place === 'icu' ? 'stop' : place === 'home' ? 'ok' : 'warn'} title={drug[0]}>{drug[1]}</Verdict>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Sodium, glucose and hematocrit are held normal here; under 130, from 250, and under 30% they add 20, 10 and 10 PSI points. US guidance prefers PSI for the admit question. A score never sends home someone who is hypoxic, vomiting or alone. MRSA or Pseudomonas grown before from the airway: cover it.</p>
    </Frame>
  );
}

/* ───────────── 3c. cap-child ───────────── */
function CapChild() {
  const [mo, setMo] = useState(30); const [kg, setKg] = useState(13); const [rr, setRr] = useState(44); const [sat, setSat] = useState(94);
  const [f, setF] = useState({ pull: false, toxic: false, vax: true, wheeze: false, vomit: false, fluid: false, flu: false }); const T = (k: keyof typeof f) => setF({ ...f, [k]: !f[k] });
  const age = (m: number) => { setMo(m); setKg(clamp(Math.round(kidKg(m)), 4, 70)); }; const lim = rrLimit(mo); const old = mo >= 60; const kgS = clamp(kg, 4, 70);
  const why = [sat < 90 && 'saturation under 90%', f.pull && 'work of breathing', f.toxic && 'looks toxic', f.vomit && 'cannot keep medicine down', mo < 6 && !f.wheeze && 'under 6 months with likely bacterial pneumonia', f.fluid && 'pleural fluid'].filter(Boolean) as string[];
  const icu = f.toxic && f.pull; const viral = !old && f.wheeze && !f.toxic && !f.fluid; const admit = why.length > 0; const amox = amoxChild(kgS);
  const yb = (v: number) => 118 - v * 1.0;
  return (
    <Frame id="cap-child" title="A child with pneumonia" sub="From 3 months. Who needs a drug, which one, how much, and where." src={['sb-pids', 'sb-epickids', 'sb-safer', 'sb-capit', 'sb-flu', 'sb-pids2026']}>
      <Presets items={[{ l: '18 months, RSV season', v: { m: 18, r: 46, s: 93, g: { ...f, wheeze: true, pull: false, toxic: false, vomit: false, fluid: false, vax: true } } }, { l: '4 years, one sick lobe', v: { m: 48, r: 44, s: 94, g: { ...f, wheeze: false, pull: false, toxic: false, vomit: false, fluid: false, vax: true } } }, { l: '9 years, cough for a week', v: { m: 108, r: 22, s: 96, g: { ...f, wheeze: false, pull: false, toxic: false, vomit: false, fluid: false, vax: true } } }, { l: '3 years, no vaccines, 87%', v: { m: 36, r: 58, s: 87, g: { ...f, wheeze: false, pull: true, toxic: false, vomit: false, fluid: true, vax: false } } }]} onPick={(v) => { age(v.m); setRr(v.r); setSat(v.s); setF(v.g); }} />
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-2.5">
          <Slider label="Age" value={mo} min={3} max={204} unit=" months" onChange={age} hint={mo >= 24 ? `${round(mo / 12, 1)} years` : undefined} /><Slider label="Weight" value={kgS} min={4} max={70} unit=" kg" onChange={setKg} />
          <Slider label="Breaths a minute, counted calm" value={rr} min={14} max={80} onChange={setRr} hint={`Fast at this age: over ${lim}`} /><Slider label="Saturation on air" value={sat} min={80} max={100} unit="%" onChange={setSat} />
          <div className="flex flex-wrap gap-1.5">{([['pull', 'Pulls in, grunts'], ['toxic', 'Looks toxic'], ['wheeze', 'Wheeze, runny nose'], ['vomit', 'Vomits medicine'], ['fluid', 'Pleural fluid'], ['flu', 'Flu test positive'], ['vax', 'Hib and pneumococcal vaccines done']] as [keyof typeof f, string][]).map(([k, l]) => <Chip key={k} on={f[k]} onClick={() => T(k)}>{l}</Chip>)}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 320 142" className="h-auto w-full" role="img" aria-label="Germs found in children admitted with pneumonia, by age"><title>Germs found in children admitted with pneumonia, by age</title>
            {[['RSV', 37, 8], ['Mycoplasma', 3, 19]].map(([n, a, b], i) => <g key={n as string}><rect x={24 + i * 150} y={yb((a as number) * 2)} width={42} height={(a as number) * 2} fill={BLUE} opacity={old ? 0.3 : 1} /><rect x={72 + i * 150} y={yb((b as number) * 2)} width={42} height={(b as number) * 2} fill={AMBER} opacity={old ? 1 : 0.3} /><text x={45 + i * 150} y={yb((a as number) * 2) - 4} fontSize={10.5} fontWeight={700} textAnchor="middle" fill="currentColor">{a}%</text><text x={93 + i * 150} y={yb((b as number) * 2) - 4} fontSize={10.5} fontWeight={700} textAnchor="middle" fill="currentColor">{b}%</text><text x={69 + i * 150} y={132} fontSize={11} textAnchor="middle" fill="currentColor">{n}</text></g>)}
            <line x1={14} x2={306} y1={118} y2={118} stroke="currentColor" strokeOpacity={0.5} /><g fontSize={10} fill="currentColor"><rect x={128} y={6} width={9} height={9} fill={BLUE} /><text x={141} y={14}>under 5 years</text><rect x={222} y={6} width={9} height={9} fill={AMBER} /><text x={235} y={14}>5 and over</text></g></svg>
          <p className="text-xs text-muted-foreground">US children in hospital: a virus in 66%, a typical bacterium in 8%.</p>
          <Verdict tone={icu ? 'stop' : admit ? 'warn' : 'ok'} title={icu ? 'High-dependency bed or ICU' : admit ? 'Admit' : 'Home, with a check in 48 to 72 hours'}>{admit ? `Because of: ${why.join(', ')}. ICU or a monitored bed: mask ventilation, under 92% on half oxygen, drowsy, or poor circulation.` : `${rr > lim ? 'Breathing is fast, but s' : 'S'}aturation, effort and drinking are good enough for home. No film and no blood culture needed.`}</Verdict>
          <Verdict tone="info" title={viral ? 'Likely viral: no antibiotic' : admit ? (f.vax ? `Ampicillin ${round(ampDose(kgS))} mg IV every 6 hours` : `Ceftriaxone ${round(Math.min(2000, 50 * kgS))} to ${round(Math.min(2000, 100 * kgS))} mg IV a day`) : `Amoxicillin ${round(amox / 2)} mg twice a day, 5 days`}>
            {viral ? 'Under 5 with wheeze and a cold, a virus is the rule. Oxygen, fluids, and a return plan.' : admit ? (f.vax ? `200 mg/kg/day in 4 doses, up to the adult dose. ` : 'Missing Hib or pneumococcal vaccine needs a wider drug: 50 to 100 mg/kg/day. ') : `90 mg/kg/day x ${kgS} kg = ${round(90 * kgS)} mg a day${90 * kgS > 4000 ? ', held at 4,000' : ''}; ${round(amox / 2 / 80, 1)} mL of 400 mg per 5 mL each time. `}
            {!viral && old && `Slow start, headache, wheeze: add azithromycin ${round(Math.min(500, 10 * kgS))} mg on day 1, then ${round(Math.min(250, 5 * kgS))} mg a day for 4 days. `}{f.fluid && 'Fluid: ultrasound; a moderate one with distress, a large one or pus needs a tube of 12 Fr or less with a clot-dissolving drug. '}{f.flu && `Flu: oseltamivir ${oseltamivir(mo, kgS)} mg twice a day for 5 days if admitted, very ill, or high risk (every child under 5).`}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4a. tension-sim ───────────── */
function TensionSim() {
  const [vent, setVent] = useState(false); const [steps, setSteps] = useState<Step[]>([]); const [inside, setInside] = useState(true); const [site, setSite] = useState<Site>('aal'); const [len, setLen] = useState(5); const [wall, setWall] = useState(4.6); const [msg, setMsg] = useState<string | null>(null);
  const k = useClock({ rate: 0.12, max: 15, start: true }); const t = round(k.t, 2); const a = useMemo(() => airAt(t, vent, steps), [t, vent, steps]); const v = tensionVitals(a, vent); const w = wallAt(wall, site);
  const fixed = steps.some((s) => s.a === 'tube' || s.a === 'finger'); const tube = steps.some((s) => s.a === 'tube'); const filmed = steps.some((s) => s.a === 'film');
  const reset = (nv = vent) => { setVent(nv); setSteps([]); setMsg(null); k.reset(); k.setRunning(true); };
  const add = (x: Step['a'], m: string) => { setSteps((s) => [...s, { t, a: x }]); setMsg(m); };
  const needle = () => (reaches(len, w) ? add('needle-ok', `Hiss of air. The ${len} cm needle passed a ${round(w, 1)} cm wall. Air can still build up behind a kinked needle: open the chest or place the tube now.`) : add('needle-miss', `No hiss, no change. The wall here is ${round(w, 1)} cm and the ${len} cm needle stops in muscle. Use the side, a longer needle, or a finger.`));
  const film = () => { k.setT((x) => Math.min(15, x + 3)); setSteps((s) => [...s, { t: Math.min(15, t + 3), a: 'film' }]); setMsg('The film took 3 minutes. It showed what your ears had told you.'); };
  const sz = clamp((a - 0.55) / 0.45, 0, 1);
  return (
    <Frame id="tension-sim" title="Tension pneumothorax, minute by minute" sub="Air enters with each breath and cannot leave. Treat on the exam. A teaching model of the timing." src={['sb-roberts', 'sb-tension', 'sb-inaba', 'sb-needlemeta']}>
      <Segmented value={vent ? 'v' : 's'} onChange={(x) => reset(x === 'v')} options={[{ v: 's', l: 'Breathing alone' }, { v: 'v', l: 'On a ventilator' }]} />
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Monitor v={{ hr: v.hr, sbp: v.sbp, dbp: v.dbp, spo2: v.spo2, rr: v.rr }} alarm={{ bp: v.sbp < 90, spo2: v.spo2 < 92 }} pulse={!v.arrest} />
          <ul className="grid grid-cols-2 gap-1.5 text-xs">
            {[['Right breath sounds', a > 0.6 ? 'absent' : a > 0.25 ? 'faint' : 'present', a > 0.6], ['Tap on the right', a > 0.5 ? 'drum-like' : 'normal', a > 0.5], ['Neck veins', a > 0.8 ? 'full, late sign' : 'flat', a > 0.8], ['Windpipe', a > 0.85 ? 'pushed left, late sign' : 'midline', a > 0.85]].map(([l, x, bad]) => <li key={l as string} className={cn('rounded-lg bg-muted/60 px-2 py-1.5', bad && 'ring-1 ring-rose-500')}><span className="text-muted-foreground">{l}</span><br /><b>{x}</b></li>)}
          </ul>
        </div>
        <div className="min-w-0">
          {inside || filmed ? <ChestFilm finding={a < 0.12 ? 'normal' : a > 0.55 ? 'tension' : 'pneumothorax'} side="right" size={a > 0.55 ? 0.35 + sz * 0.65 : a} title="Inside the chest now"><text x={130} y={242} fontSize={11} textAnchor="middle" fill="#ffd166" stroke="#07090c" strokeWidth={3} paintOrder="stroke">{a < 0.12 ? 'lung is up' : a > 0.55 ? 'heart pushed to the left' : 'air on the right'}</text></ChestFilm> : <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Inside view is off. Decide from the exam and the monitor, as you would at the bedside.</p>}
          <div className="mt-2"><Toggle label="Show the inside of the chest" on={inside} onChange={setInside} /></div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><span className="rounded-lg bg-muted px-3 py-2 text-sm font-bold tabular-nums">{t.toFixed(1)} min</span><Button variant="soft" onClick={() => k.setRunning(!k.running)}>{k.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Run</>}</Button><Button variant="outline" onClick={() => k.setT((x) => Math.min(15, x + 1))}>+1 min</Button><Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Again</Button></div>
      <div className="mt-3 grid gap-3 rounded-xl border p-3 sm:grid-cols-3">
        <Segmented label="Needle site" value={site} onChange={setSite} options={[{ v: 'aal', l: 'Side: 4th-5th space' }, { v: 'mcl', l: 'Front: 2nd space' }]} />
        <Segmented label="Needle length" value={String(len)} onChange={(x) => setLen(Number(x))} options={['3.2', '5', '8'].map((x) => ({ v: x, l: `${x} cm` }))} />
        <Slider label="Chest wall in front" value={wall} min={1.5} max={8} step={0.1} unit=" cm" onChange={setWall} hint={`At the chosen site: about ${round(w, 1)} cm`} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><Button onClick={needle} disabled={fixed}>Needle</Button><Button onClick={() => add('finger', 'Finger thoracostomy: a sure opening. You feel the lung come up. Follow with a tube.')} disabled={fixed}>Finger thoracostomy</Button><Button onClick={() => add('tube', 'Chest tube in, swinging and bubbling. Now a film to check it.')} disabled={tube}>Chest tube</Button><Button variant="outline" onClick={film} disabled={filmed || fixed || t >= 15}>Wait for a chest film</Button></div>
      <div className="mt-3"><Verdict tone={v.arrest ? 'stop' : fixed ? 'ok' : v.sbp < 90 ? 'stop' : a > 0.55 ? 'warn' : 'info'} title={v.arrest ? 'No pulse: open the chest now' : fixed ? (tube ? 'Lung is up and stays up' : 'Air is out: now place the tube') : v.sbp < 90 ? 'Shock with a silent side: act' : a > 0.55 ? 'Tension is building' : 'Air is collecting'}>{msg ?? (vent ? 'A ventilator pushes air in, so pressure falls within minutes. Arrest is about 18 times more likely than in a patient who breathes alone.' : 'A patient who breathes alone holds the pressure for a long time. Distress, a fast pulse and falling saturation come first; low pressure comes last.')}</Verdict></div>
    </Frame>
  );
}

/* ───────────── 4b. ptx-planner ───────────── */
type Pk = 'psp' | 'ssp' | 'trauma';
function PtxPlanner() {
  const [kind, setKind] = useState<Pk>('psp'); const [rim, setRim] = useState(2.4); const [apex, setApex] = useState(4); const [breath, setBreath] = useState(false); const [bad, setBad] = useState(false); const [old, setOld] = useState(false); const [kid, setKid] = useState(false); const [ct, setCt] = useState(22);
  const pct = round((1 - ((10 - rim) / 10) ** 3) * 100); const second = kind === 'ssp' || old; const big = apex >= 3;
  const days: [number, number] = [Math.max(1, Math.round(pct / 2.2)), Math.max(1, Math.round(pct / 1.25))];
  const cards: { h: string; y: string; go: 'watch' | 'aspirate' | 'drain'; t: string }[] = kind === 'trauma' ? [
    { h: 'Trauma', y: 'CT rule, 35 mm', go: bad || ct > 35 ? 'drain' : 'watch', t: bad ? 'Unstable: open the chest or place the tube now.' : ct > 35 ? 'Over 35 mm on CT: a 14 Fr pigtail drains as well as a 28 Fr tube, with less than half the pain.' : 'Stable and 35 mm or less: watching worked in 89%. Repeat the film, and watch closely if a ventilator is coming.' },
  ] : [
    { h: 'US, ACCP', y: '2001', go: bad ? 'drain' : second ? 'drain' : big ? 'drain' : 'watch', t: bad ? 'Unstable: drain and admit.' : second ? 'Lung disease: watching at home is not advised; admit, and most get a small tube.' : big ? 'From 3 cm at the apex it counts as large: re-expand with a small catheter. Written before the watching trial.' : 'Small, first and stable: watch in the ED, repeat the film, go home with early review.' },
    { h: 'UK, BTS', y: '2023', go: bad || second ? 'drain' : breath ? 'aspirate' : 'watch', t: bad || second ? 'High-risk feature: drain, if there is room to enter safely (about 2 cm, or CT guided). Admit.' : breath ? 'Symptoms and the patient\'s choice decide, not size: aspirate or use a walking device.' : 'Few symptoms: watch at any size. Clinic every 2 to 4 days until stable.' },
    { h: 'Europe, ERS', y: '2024', go: bad || second ? 'drain' : breath ? 'aspirate' : 'watch', t: bad || second ? 'Tube for the unstable or the diseased lung.' : breath ? 'Needle aspiration before any tube (strong advice).' : 'Stable with minimal symptoms: watching is reasonable.' },
  ];
  const word = { watch: 'Watch', aspirate: 'Aspirate', drain: 'Drain' }; const colr = { watch: GREEN, aspirate: AMBER, drain: RED };
  const bars: [string, number, number][] = [['Lung up at 8 weeks', 98.5, 94.4], ['Needed a procedure', 100, 15.4], ['Came back in 12 months', 16.8, 8.8]];
  return (
    <Frame id="ptx-planner" title="Watch, aspirate or drain?" sub="Same patient under US, UK and European rules, with the trial that moved them." src={['sb-accp', 'sb-btspath', 'sb-ers', 'sb-brown', 'sb-aci', 'sb-breathe', 'sb-ct35', 'sb-pigtail']}>
      <Segmented value={kind} onChange={setKind} options={[{ v: 'psp', l: 'First, healthy lung' }, { v: 'ssp', l: 'Lung disease' }, { v: 'trauma', l: 'Injury' }]} />
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0"><ChestFilm finding="pneumothorax" side="right" size={clamp(rim / 6, 0.08, 1)} child={kid} title="Generated film with the air rim"><path d="M46,122 H66" stroke="#ffd166" strokeWidth={2} /><text x={130} y={242} fontSize={11} textAnchor="middle" fill="#ffd166" stroke="#07090c" strokeWidth={3} paintOrder="stroke">{kind === 'trauma' ? `${ct} mm on CT` : `rim ${rim.toFixed(1)} cm, apex ${apex.toFixed(1)} cm`}</text></ChestFilm></div>
        <div className="min-w-0 space-y-2.5">
          {kind === 'trauma' ? <Slider label="Widest air pocket on CT" value={ct} min={5} max={70} unit=" mm" onChange={(v) => { setCt(v); setRim(round(clamp(v / 14, 0.3, 5), 1)); }} /> : <><Slider label="Rim at the hilum" value={rim} min={0.3} max={5} step={0.1} unit=" cm" onChange={setRim} hint={`About ${pct}% of the lung volume. Left alone: about ${days[0]} to ${days[1]} days.`} /><Slider label="Apex to top of the chest" value={apex} min={0.5} max={9} step={0.1} unit=" cm" onChange={setApex} hint="ACCP: large from 3 cm" /></>}
          {kind !== 'trauma' && <Toggle label="Breathless or in real pain" on={breath} onChange={setBreath} />}<Toggle label="Low pressure, low oxygen, both sides or blood" on={bad} onChange={setBad} />{kind === 'psp' && <Toggle label="50 or over and a heavy smoker" on={old} onChange={setOld} hint="Handled as lung disease" />}<Toggle label="Under 18" on={kid} onChange={setKid} />
        </div>
      </div>
      <div className={cn('mt-3 grid gap-2', cards.length > 1 && 'sm:grid-cols-3')}>{cards.map((c) => <div key={c.h} className="rounded-xl border p-3 text-sm" style={{ borderColor: colr[c.go] }}><div className="text-xs text-muted-foreground">{c.h}, {c.y}</div><div className="text-lg font-bold" style={{ color: colr[c.go] }}>{word[c.go]}</div><p>{c.t}</p></div>)}</div>
      {kind === 'psp' && <div className="mt-3 rounded-xl border p-3"><div className="text-sm font-semibold">316 patients, 14 to 50 years, moderate to large first collapse</div>
        <svg viewBox="0 0 340 132" className="mt-1 h-auto w-full max-w-xl" role="img" aria-label="Trial results, treated against watched"><title>Trial results, treated against watched</title>{bars.map(([l, x, y], i) => <g key={l}><text x={2} y={14 + i * 40} fontSize={10.5} fill="currentColor">{l}</text><rect x={2} y={18 + i * 40} width={x * 2.8} height={9} rx={2} fill={RED} opacity={0.75} /><rect x={2} y={29 + i * 40} width={y * 2.8} height={9} rx={2} fill={GREEN} /><text x={6 + x * 2.8} y={26 + i * 40} fontSize={9.5} fill="currentColor">{x === 100 ? 'all' : `${x}%`}</text><text x={6 + y * 2.8} y={38 + i * 40} fontSize={9.5} fill="currentColor">{y}%</text></g>)}</svg>
        <p className="text-xs text-muted-foreground">Red: treated at once. Green: watched. Many patients missed the 8-week film; when they count as failures, watching no longer passes the margin.</p></div>}
      <div className="mt-3"><Verdict tone={kid ? 'warn' : 'info'} title={kid ? 'Under 18: borrowed rules' : 'Before any discharge'}>{kid ? 'No child guideline with its own trial exists. The main trial took patients from 14 years. A small, comfortable collapse is watched; use a tube sized to the child, and search for asthma, cystic fibrosis or a tissue disorder. ' : ''}Walks without distress, saturation steady on air, repeat film no larger, a phone and a lift back. No flight until 7 days after a clear film. No scuba.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 4c. sites-and-tubes ───────────── */
interface Who { id: string; l: string; front: number; needle: string; len: number; site: Site; tube: string; note: string }
const WHO: Who[] = [
  { id: 'nb', l: 'Newborn', front: 0.9, needle: '23 to 25 G needle, or 18 to 20 G catheter', len: 1.9, site: 'aal', tube: '8 to 12 Fr', note: 'A light held to the chest glows on the air side. In collapse, do not wait for the film.' },
  { id: 'inf', l: 'Infant', front: 1.4, needle: '22 G, 2.5 cm', len: 2.5, site: 'aal', tube: '12 to 16 Fr', note: 'A long adult needle can reach the heart or a great vessel.' },
  { id: 'five', l: '5 years', front: 1.9, needle: '20 G, 3.2 cm', len: 3.2, site: 'aal', tube: '16 to 24 Fr', note: 'Choose the smaller size for air, the larger one for blood.' },
  { id: 'ten', l: '10 years', front: 2.6, needle: '18 G, 4.5 cm', len: 4.5, site: 'aal', tube: '16 to 24 Fr', note: 'Side site first: the wall is thinner there than at the front.' },
  { id: 'ad', l: 'Adult', front: 4.6, needle: '14 to 16 G, 5 cm if slim, 8 cm if large', len: 5, site: 'aal', tube: '14 Fr pigtail; 28 to 32 Fr if you prefer a tube for blood', note: 'With 5 cm, 42.5% of front walls and 16.7% of side walls were too thick on CT.' },
];
function SitesTubes() {
  const [id, setId] = useState('ad'); const who = WHO.find((x) => x.id === id) ?? WHO[4]; const [front, setFront] = useState(4.6); const [site, setSite] = useState<Site>('mcl'); const [len, setLen] = useState(5); const [edge, setEdge] = useState<'low' | 'high'>('low');
  const w = wallAt(front, site); const sc = 20; const ok = reaches(len, w); const deep = len > w + 3.2; const y0 = 26; const pl = y0 + w * sc; const nx = edge === 'low' ? 194 : 113; const tip = y0 + len * sc;
  const choose = (x: Who) => { setId(x.id); setFront(x.front); setLen(x.len); setSite(x.site); }; const H = 226; const fat = y0 + w * sc * 0.45;
  return (
    <Frame id="sites-and-tubes" title="Where the needle goes" sub="Chest wall in cross-section. Change the wall, the site and the needle, and see if it arrives." src={['sb-inaba', 'sb-needlemeta', 'sb-childneedle', 'sb-newborn', 'sb-rch', 'sb-pigtail', 'sb-triangle']}>
      <div className="flex flex-wrap gap-1.5">{WHO.map((x) => <Chip key={x.id} on={id === x.id} onClick={() => choose(x)}>{x.l}</Chip>)}</div>
      <div className="mt-3 grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox={`0 0 320 ${H}`} className="h-auto w-full rounded-xl" role="img" aria-label="Chest wall with needle"><title>{`Chest wall ${round(w, 1)} cm thick with a ${len} cm needle`}</title>
            <rect width={320} height={H} fill="hsl(205 45% 88%)" />
            <rect x={0} y={y0} width={320} height={Math.max(2, fat - y0)} fill="hsl(46 75% 74%)" /><rect x={0} y={y0 - 5} width={320} height={6} fill="hsl(22 45% 52%)" /><rect x={0} y={fat} width={320} height={Math.max(2, pl - fat)} fill="hsl(352 50% 58%)" />
            {[60, 230].map((x) => <g key={x}><ellipse cx={x} cy={(fat + pl) / 2} rx={30} ry={clamp((pl - fat) * 0.38, 4, 15)} fill="hsl(42 30% 88%)" stroke="hsl(35 25% 50%)" strokeWidth={1.5} />{(['hsl(215 70% 45%)', 'hsl(355 75% 45%)', 'hsl(52 90% 50%)']).map((c, i) => <circle key={c} cx={x + 38 + i * 9} cy={(fat + pl) / 2 + 2} r={3.8} fill={c} stroke="#333" strokeWidth={0.6} />)}</g>)}
            <line x1={0} x2={320} y1={pl} y2={pl} stroke="hsl(340 50% 38%)" strokeWidth={3} />
            <path d={`M0,${Math.min(H - 6, pl + 58)} Q160,${Math.min(H - 14, pl + 44)} 320,${Math.min(H - 6, pl + 60)} V${H} H0Z`} fill="hsl(350 55% 74%)" />
            <line x1={nx} x2={nx} y1={8} y2={Math.min(H - 3, tip)} stroke="#222" strokeWidth={5} /><line x1={nx} x2={nx} y1={8} y2={Math.min(H - 3, tip)} stroke={ok ? 'hsl(150 65% 55%)' : 'hsl(0 85% 62%)'} strokeWidth={2.6} /><rect x={nx - 8} y={0} width={16} height={10} rx={2} fill="#444" />
            <g fontSize={10} fill="#1b1b1b" stroke="#fff" strokeWidth={2.4} paintOrder="stroke"><text x={4} y={14}>head</text><text x={316} y={14} textAnchor="end">feet</text><text x={316} y={Math.max(y0 + 11, (y0 + fat) / 2 + 4)} textAnchor="end">fat</text><text x={60} y={(fat + pl) / 2 + 4} textAnchor="middle">rib</text><text x={230} y={(fat + pl) / 2 + 4} textAnchor="middle">rib</text><text x={4} y={pl + 13}>air in the pleura</text><text x={4} y={H - 6}>lung</text></g>
          </svg>
          <p className="mt-1 text-xs text-muted-foreground">Blue vein, red artery, yellow nerve run under each rib. So go in just above the lower rib.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Site" value={site} onChange={setSite} options={[{ v: 'mcl', l: 'Front, 2nd space' }, { v: 'aal', l: 'Side, 4th-5th space' }]} />
          <Segmented label="Edge of the space" value={edge} onChange={setEdge} options={[{ v: 'low', l: 'Above the lower rib' }, { v: 'high', l: 'Under the upper rib' }]} />
          <Slider label="Front wall" value={front} min={0.7} max={8} step={0.1} unit=" cm" onChange={setFront} hint={`Here: ${round(w, 1)} cm. The drawn starting values are examples; ultrasound measures the real wall.`} /><Slider label="Needle" value={len} min={1.5} max={8.5} step={0.1} unit=" cm" onChange={setLen} />
          <Verdict tone={edge === 'high' ? 'stop' : !ok ? 'warn' : deep ? 'stop' : 'ok'} title={edge === 'high' ? 'Into the vessels' : !ok ? `Stops ${round(Math.max(0, w - len), 1)} cm short or at the edge` : deep ? 'Reaches air, but far too deep' : 'Reaches the air'}>{edge === 'high' ? 'The bundle sits here. Move to the upper border of the rib below.' : !ok ? 'Take the side site, a longer needle, or make the opening with a finger.' : deep ? 'Lung, heart and great vessels are in reach. Use a shorter needle and stop at the hiss.' : 'Slide the catheter in, take the needle out, and get the tube ready.'}</Verdict>
          <dl className="rounded-xl bg-muted/60 p-3 text-sm"><div><dt className="inline font-semibold">{who.l}, needle: </dt><dd className="inline">{who.needle}</dd></div><div><dt className="inline font-semibold">Tube: </dt><dd className="inline">{who.tube}</dd></div><p className="mt-1 text-xs text-muted-foreground">{who.note}</p></dl>
        </div>
      </div>
      <div className="mt-3 rounded-xl border p-3 text-sm"><b>Tube site, all ages:</b> the triangle of safety. Front border: edge of the chest muscle (pectoralis). Back border: edge of the back muscle (latissimus). Base: about the 5th space. Tip: the armpit.</div>
    </Frame>
  );
}

export const TOOLS_SB: Record<string, () => ReactElement> = {
  'breath-detective': () => <BreathDetective />,
  'lung-ultrasound': () => <LungUltrasound />,
  'gas-reader': () => <GasReader />,
  'asthma-run': () => <AsthmaRun />,
  'pram-score': () => <PramScore />,
  'asthma-doses': () => <AsthmaDoses />,
  'film-reader': () => <FilmReader />,
  'cap-site': () => <CapSite />,
  'cap-child': () => <CapChild />,
  'tension-sim': () => <TensionSim />,
  'ptx-planner': () => <PtxPlanner />,
  'sites-and-tubes': () => <SitesTubes />,
};

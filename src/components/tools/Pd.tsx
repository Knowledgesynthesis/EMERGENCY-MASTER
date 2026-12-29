/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { BodyMap } from '@/components/skin/BodyMap';
import { SkinPatch, ToneBar, type Lesion } from '@/components/skin/Patch';
import { ChestFilm, Cortex, LongBone, Soft, XrayFrame } from '@/components/ed/Xray';
import { Echo, EchoLine, Sector, Shadow } from '@/components/ed/Ultrasound';
import { REGION_NAME, type Age } from '@/lib/body';
import { pathOf } from '@/lib/plot';
import { rng } from '@/lib/skin';
import { useClock } from '@/lib/useClock';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  DEXA_MAX, FITS, KOCHER_1999, KOCHER_2004_FOUR, KOCHER_2026, LEVELS, LIMP, TEN_REGIONS, VOMIT, ageText, airKid, breathWork, brueReasons, cds, cdsBand, clamp, coughLeft, croupBand, cryMean, crySd, dexaDose, effusion, kleinWidth, limpKid, neb, ondansetron, orsPlan, pibis, pma, ppv, pyloricBoluses, rankCauses, round, satLimit, scan, steroid, ten4, westley, workUp,
  type BrueIn, type Cause, type Injury, type Level, type LimpDx, type ScanDx, type Vomit, type WestleyIn,
} from '@/lib/clinical/pd';

const RED = 'hsl(350 72% 50%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 92% 46%)';
const BLUE = 'hsl(212 75% 52%)';
const VIOLET = 'hsl(275 55% 56%)';
const Go = ({ id, children }: { id: string; children: ReactNode }) => <Link to={`/learn/${id}`} className="font-medium text-primary hover:underline">{children}</Link>;
function Chip({ on, onClick, children, disabled, tone }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; tone?: 'right' | 'wrong' }) {
  return <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={cn('rounded-xl border px-2.5 py-1.5 text-left text-xs transition sm:text-sm', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted', tone === 'right' && 'border-emerald-500 ring-2 ring-emerald-500', tone === 'wrong' && 'border-rose-500 ring-2 ring-rose-500')}>{children}</button>;
}
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
/** Running score for guess-first tools. */
function useQuiz<T extends string>(first = 1) {
  const [seed, setSeed] = useState(first); const [guess, setGuess] = useState<T | null>(null); const [n, setN] = useState(0); const [ok, setOk] = useState(0);
  return { seed, guess, n, ok, answer: (g: T, right: T) => { if (guess) return; setGuess(g); setN((v) => v + 1); if (g === right) setOk((v) => v + 1); }, next: () => { setSeed((s) => s + 1); setGuess(null); } };
}
function Guess<T extends string>({ q, options, right, ask }: { q: ReturnType<typeof useQuiz<T>>; options: { v: T; l: string }[]; right: T; ask: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{ask}</span><span className="shrink-0 text-xs text-muted-foreground" aria-live="polite">{q.ok} of {q.n} right</span></div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => <Chip key={o.v} on={q.guess === o.v} disabled={!!q.guess} tone={q.guess ? (o.v === right ? 'right' : o.v === q.guess ? 'wrong' : undefined) : undefined} onClick={() => q.answer(o.v, right)}>{o.l}</Chip>)}
      </div>
    </div>
  );
}
const PlayBar = ({ c, label = 'Run' }: { c: ReturnType<typeof useClock>; label?: string }) => (
  <div className="flex flex-wrap gap-2">
    <Button variant="soft" onClick={() => c.setRunning(!c.running)}>{c.running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> {label}</>}</Button>
    <Button variant="outline" onClick={c.reset}><RotateCcw className="h-4 w-4" /> Reset</Button>
  </div>
);

/* ───────────── 1a. airway by level ───────────── */
interface LevelInfo { name: string; place: string; sound: string; phase: 'in' | 'both' | 'out'; why: string; causes: string; film: string; act: string }
const LEVEL: Record<Level, LevelInfo> = {
  nose: { name: 'Nose', place: 'outside the chest', sound: 'Snuffle or snort', phase: 'both', why: 'Young infants breathe mainly through the nose, so a plain cold can stop feeds.', causes: 'Cold, choanal atresia, big adenoids', film: 'No film', act: 'Salt water drops and gentle suction at the nostrils before feeds.' },
  above: { name: 'Above the cords', place: 'outside the chest', sound: 'Low, wet snore; muffled voice', phase: 'in', why: 'Breathing in lowers the pressure inside the soft throat and pulls it shut.', causes: 'Epiglottitis, abscess behind the throat, big tonsils; laryngomalacia in a baby', film: 'Side view of the neck: swollen epiglottis like a thumb. Never send a struggling child to the film room.', act: 'Leave the child in the parent\'s arms. No tongue blade, no needle. Call anesthesia and ENT.' },
  cords: { name: 'At and just below the cords', place: 'outside the chest', sound: 'High, harsh stridor; bark', phase: 'in', why: 'The ring below the cords cannot stretch: 1 mm of swelling raises resistance about 16-fold in an infant and 3-fold in an adult.', causes: 'Croup; bacterial tracheitis if toxic; swelling after a tube; anaphylaxis', film: 'Front view of the neck: steeple. Seen in some, never needed for croup.', act: 'Dexamethasone for all. Nebulized epinephrine if stridor at rest.' },
  trachea: { name: 'Trachea in the chest', place: 'inside the chest', sound: 'One low note; stridor in and out if fixed', phase: 'both', why: 'A fixed narrowing sounds in both phases. A floppy one closes on breathing out, when chest pressure rises.', causes: 'Soft trachea, ring of vessels, foreign body, tracheitis', film: 'Often normal. Bronchoscopy or CT gives the answer.', act: 'Noise since birth is not asthma. Refer; urgent if apnea or blue spells.' },
  bronchus: { name: 'One main bronchus', place: 'inside the chest', sound: 'Wheeze or quiet breath on one side', phase: 'out', why: 'Air passes the object on breathing in and is trapped on breathing out, so that lung stays big and dark.', causes: 'Inhaled food or toy part; mucus plug', film: 'One lung larger and darker, best on breathing out. A normal film does not rule it out: trapped air is seen in 57.5%.', act: 'Good story plus one sign: bronchoscopy, whatever the film shows.' },
  small: { name: 'Small airways', place: 'inside the chest', sound: 'Many-note wheeze, fine crackles', phase: 'out', why: 'Rising chest pressure on breathing out squeezes thousands of swollen, wet tubes.', causes: 'Bronchiolitis under 1 year, asthma later', film: 'Both lungs overfilled, flat diaphragm. Not needed for a typical case.', act: 'Bronchiolitis: oxygen if low, fluids, time. Asthma: albuterol, steroid.' },
};
const breathPhase = (t: number) => { const p = (t / 3) % 1; return p < 0.4 ? { inn: Math.sin((p / 0.4) * Math.PI), out: 0, vol: Math.sin((p / 0.4) * (Math.PI / 2)) } : p < 0.9 ? { inn: 0, out: Math.sin(((p - 0.4) / 0.5) * Math.PI), vol: Math.cos(((p - 0.4) / 0.5) * (Math.PI / 2)) } : { inn: 0, out: 0, vol: 0 }; };
const extra = (l: Level) => l === 'nose' || l === 'above' || l === 'cords';
function AirwayTree({ level, t }: { level: Level | null; t: number }) {
  const b = breathPhase(t); const s = 1 + 0.07 * b.vol;
  const squeeze = level ? (extra(level) ? 0.5 * b.inn : 0.5 * b.out) : 0;
  const lumen = (l: Level, w: number) => (level === l ? w * (0.5 - 0.5 * squeeze) : w);
  const tube = (l: Level, d: string, w: number) => (
    <g key={d} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={level === l ? 'hsl(350 65% 62%)' : 'hsl(205 25% 62%)'} strokeWidth={w + 5} />
      <path d={d} stroke="hsl(205 90% 88%)" strokeWidth={Math.max(1.4, lumen(l, w))} />
    </g>
  );
  const twigs = [[118, 196], [98, 178], [96, 218], [128, 226], [222, 196], [242, 178], [244, 218], [212, 226]];
  return (
    <svg viewBox="0 0 340 268" className="h-auto w-full" role="img" aria-label="Airway from nose to air sacs">
      <title>{level ? `Airway narrowed at: ${LEVEL[level].name}` : 'Airway, level hidden'}</title>
      <g transform={`translate(170 200) scale(${s.toFixed(3)}) translate(-170 -200)`}>
        <path d="M160,136 C120,130 84,160 76,214 C74,238 84,246 104,242 C130,236 158,236 160,214Z" fill="hsl(350 60% 72%)" fillOpacity={0.28} stroke="hsl(350 45% 60%)" strokeWidth={1.2} />
        <path d="M180,136 C220,130 256,160 264,214 C266,238 256,246 236,242 C210,236 182,236 180,214Z" fill="hsl(350 60% 72%)" fillOpacity={0.28} stroke="hsl(350 45% 60%)" strokeWidth={1.2} />
        {level === 'bronchus' && <path d="M160,132 C112,122 72,158 66,218 C66,246 82,254 104,250 C130,244 160,242 160,220Z" fill="hsl(220 30% 30%)" fillOpacity={0.35} />}
        {twigs.map(([x, y], i) => { const hx = x < 170 ? 140 : 200; return tube('small', `M${hx},${188 + (i % 4) * 4} Q${(hx + x) / 2},${y - 8} ${x},${y}`, 3.4); })}
        {twigs.map(([x, y]) => <g key={`a${x}${y}`} fill="hsl(350 60% 74%)" stroke="hsl(350 40% 55%)" strokeWidth={0.7}>{[[-5, 0], [5, 1], [0, 6], [0, -5]].map(([a, c]) => <circle key={`${a}${c}`} cx={x + a} cy={y + c} r={4.4} />)}</g>)}
        {tube('bronchus', 'M170,158 Q158,170 140,188', 9)}
        {tube(level === 'bronchus' ? 'trachea' : 'bronchus', 'M170,158 Q182,170 200,188', 9)}
      </g>
      {tube('trachea', 'M170,112 V156', 14)}
      {tube('cords', 'M170,82 V108', 12)}
      {tube('above', 'M170,48 V78', 17)}
      {tube('nose', 'M162,18 Q160,34 168,46 M178,18 Q180,34 172,46', 7)}
      <path d="M156,74 Q146,60 152,52 Q162,60 163,74Z" fill="hsl(20 60% 66%)" stroke="hsl(20 45% 45%)" strokeWidth={0.8} transform={level === 'above' ? 'translate(-41 -32) scale(1.26)' : undefined} />
      {level === 'bronchus' && <circle cx={150} cy={178} r={5} fill="hsl(28 75% 42%)" stroke="#fff" strokeWidth={1} />}
      <path d="M44,124 H296" stroke="currentColor" strokeOpacity={0.45} strokeDasharray="5 4" />
      <g fontSize={10} fill="currentColor" className="text-muted-foreground">
        <text x={8} y={116}>outside the chest</text><text x={8} y={138}>inside the chest</text>
        <text x={210} y={30}>nose</text><text x={210} y={66}>throat, epiglottis</text><text x={210} y={98}>cords, ring below</text><text x={210} y={118}>trachea</text>
      </g>
      <g fontSize={11} fontWeight={700}>
        <text x={332} y={262} textAnchor="end" fill={b.inn > 0 ? BLUE : b.out > 0 ? AMBER : 'currentColor'}>{b.inn > 0 ? 'breathing in' : b.out > 0 ? 'breathing out' : 'rest'}</text>
      </g>
      {level && <path d={{ nose: 'M126,32 h18', above: 'M118,62 h22', cords: 'M128,95 h22', trachea: 'M124,146 h26', bronchus: 'M104,166 h28', small: 'M52,196 h24' }[level]} stroke={RED} strokeWidth={3} />}
    </svg>
  );
}
function soundPath(l: Level, seed = 1) {
  const R = rng(seed + 40); const f = { nose: 0.5, above: 0.42, cords: 1.5, trachea: 0.7, bronchus: 1.1, small: 1.25 }[l]; const ph = LEVEL[l].phase;
  let d = '';
  for (let x = 0; x <= 320; x += 1) {
    const u = (x % 160) / 160; const inn = u < 0.4 ? Math.sin((u / 0.4) * Math.PI) : 0, out = u >= 0.4 && u < 0.9 ? Math.sin(((u - 0.4) / 0.5) * Math.PI) : 0;
    const a = ph === 'in' ? inn * 22 + out * 3 : ph === 'out' ? out * 20 + inn * 3 : (inn + out) * 16;
    const w = l === 'above' || l === 'nose' ? Math.sin(x * f) * (0.55 + 0.45 * R()) : l === 'small' ? (Math.sin(x * f) + Math.sin(x * f * 1.37) + Math.sin(x * f * 0.71)) / 2.2 : Math.sin(x * f);
    d += `${x ? 'L' : 'M'}${x + 10},${(40 - a * w).toFixed(1)}`;
  }
  return d;
}
function SoundStrip({ level, t }: { level: Level; t: number }) {
  const d = useMemo(() => soundPath(level), [level]);
  return (
    <svg viewBox="0 0 340 84" className="h-auto w-full rounded-lg bg-muted/50" role="img" aria-label="Breath sound over two breaths">
      <title>{'Breath sound over two breaths'}</title>
      {[0, 160].map((x) => <g key={x}><rect x={10 + x} y={12} width={64} height={56} fill={BLUE} opacity={0.13} /><rect x={74 + x} y={12} width={80} height={56} fill={AMBER} opacity={0.13} /><g fontSize={10} fill="currentColor" className="text-muted-foreground"><text x={42 + x} y={80} textAnchor="middle">in</text><text x={114 + x} y={80} textAnchor="middle">out</text></g></g>)}
      <path d={d} fill="none" stroke={VIOLET} strokeWidth={1.2} />
      <line x1={10 + ((t / 3) % 1) * 160} x2={10 + ((t / 3) % 1) * 160} y1={8} y2={70} stroke="currentColor" strokeOpacity={0.6} />
    </svg>
  );
}
function NeckFilm({ kind }: { kind: 'steeple' | 'thumb' }) {
  if (kind === 'steeple') return (
    <XrayFrame w={200} h={190} title="Generated front neck film: steeple below the cords" marker="R" className="mx-auto h-auto w-full max-w-[230px]">
      <Soft d="M52,0 C56,60 40,120 6,160 V190 H194 V160 C160,120 144,60 148,0Z" k={0.42} />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={78} y={12 + i * 29} width={44} height={22} rx={5} fill="#c7d0d7" opacity={0.42} />)}
      <path d="M88,0 V46 Q90,54 98,60 L97,72 Q93,92 86,112 V190 H114 V112 Q107,92 103,72 L102,60 Q110,54 112,46 V0Z" fill="#0a0d10" opacity={0.93} />
      <path d="M150,66 H110" stroke="#ffd166" strokeWidth={1.6} /><text x={153} y={63} fontSize={10} fill="#ffd166">steeple</text>
    </XrayFrame>
  );
  return (
    <XrayFrame w={200} h={190} title="Generated side neck film: thumb-shaped epiglottis" marker="" className="mx-auto h-auto w-full max-w-[230px]">
      <Soft d="M30,0 C20,40 34,52 44,70 C46,100 42,140 30,190 H180 V0Z" k={0.42} />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={122 + i * 1.5} y={16 + i * 33} width={34} height={25} rx={4} fill="#dfe5ea" opacity={0.62} />)}
      <path d="M96,0 C100,30 104,50 102,78 L96,100 V190 H76 V104 C70,92 66,80 62,66 C74,60 84,40 82,0Z" fill="#0a0d10" opacity={0.93} />
      <path d="M66,90 C62,66 70,50 82,52 C94,54 94,72 84,92Z" fill="#cdd5db" opacity={0.95} />
      <path d="M22,112 L64,82" stroke="#ffd166" strokeWidth={1.6} /><text x={6} y={124} fontSize={10} fill="#ffd166">thumb</text>
    </XrayFrame>
  );
}
function LevelFilm({ level }: { level: Level }) {
  if (level === 'above') return <NeckFilm kind="thumb" />;
  if (level === 'cords') return <NeckFilm kind="steeple" />;
  if (level === 'small') return <ChestFilm finding="hyperinflation" child title="Generated film: both lungs overfilled" />;
  if (level === 'bronchus') return (
    <ChestFilm finding="normal" child title="Generated film on breathing out: one lung stays big and dark">
      <path d="M110,46 C76,34 48,60 36,108 C26,152 22,190 26,216 C48,198 82,196 108,212 C110,160 110,90 110,46Z" fill="#04070a" opacity={0.72} />
      <text x={64} y={236} fontSize={11} fill="#ffd166" textAnchor="middle">air trapped</text>
    </ChestFilm>
  );
  return <div className="flex h-full min-h-[120px] items-center justify-center rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">{level === 'nose' ? 'No film. Look, listen and suction.' : 'The plain film is often normal here.'}</div>;
}
function AirwayLevel() {
  const [mode, setMode] = useState<'look' | 'quiz'>('look'); const [lv, setLv] = useState<Level>('cords');
  const c = useClock({ rate: 1, start: true }); const q = useQuiz<Level>(3); const kid = useMemo(() => airKid(q.seed), [q.seed]);
  const level = mode === 'look' ? lv : kid.level; const open = mode === 'look' || !!q.guess; const I = LEVEL[level];
  return (
    <Frame id="airway-level" title="Where is it narrow?" sub="Block one level and watch the phase, the sound and the film change." src={['pd-infant-airway', 'pd-stridor', 'pd-fb']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'look', l: 'Explore' }, { v: 'quiz', l: 'Listen and guess' }]} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <AirwayTree level={open ? level : null} t={c.t} />
          <SoundStrip level={level} t={c.t} />
          <div className="mt-2"><PlayBar c={c} label="Breathe" /></div>
        </div>
        <div className="min-w-0 space-y-3">
          {mode === 'look' ? <div className="flex flex-wrap gap-1.5">{LEVELS.map((l) => <Chip key={l} on={l === lv} onClick={() => setLv(l)}>{LEVEL[l].name}</Chip>)}</div> : (
            <>
              <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{ageText(kid.age)} old.</b> {kid.story}. <span className="text-muted-foreground">Breaths {kid.rr} a minute, saturation {kid.spo2}%.</span></div>
              <Guess q={q} right={kid.level} ask="Which level?" options={LEVELS.map((l) => ({ v: l, l: LEVEL[l].name }))} />
            </>
          )}
          {open && (
            <>
              <Verdict tone="info" title={`${I.sound}${I.phase === 'in' ? ', on breathing in' : I.phase === 'out' ? ', on breathing out' : ', in both phases'}`}>{I.why}</Verdict>
              <LevelFilm level={level} />
              <dl className="space-y-1 text-sm"><div><dt className="inline font-semibold">Think of: </dt><dd className="inline">{I.causes}</dd></div><div><dt className="inline font-semibold">Film: </dt><dd className="inline">{I.film}</dd></div><div><dt className="inline font-semibold">Do: </dt><dd className="inline">{I.act}</dd></div></dl>
              {mode === 'quiz' && <Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next child</Button>}
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 1b. croup ───────────── */
const WITEMS: { k: keyof WestleyIn; l: string; o: { v: number; l: string }[] }[] = [
  { k: 'stridor', l: 'Stridor', o: [{ v: 0, l: 'None' }, { v: 1, l: 'When upset' }, { v: 2, l: 'At rest' }] },
  { k: 'retract', l: 'Chest pulls in', o: [{ v: 0, l: 'No' }, { v: 1, l: 'Mild' }, { v: 2, l: 'Moderate' }, { v: 3, l: 'Severe' }] },
  { k: 'entry', l: 'Air entry', o: [{ v: 0, l: 'Normal' }, { v: 1, l: 'Less' }, { v: 2, l: 'Much less' }] },
  { k: 'cyan', l: 'Blue or gray gums', o: [{ v: 0, l: 'No' }, { v: 4, l: 'When upset' }, { v: 5, l: 'At rest' }] },
  { k: 'loc', l: 'Alertness', o: [{ v: 0, l: 'Normal or asleep' }, { v: 5, l: 'Dull' }] },
];
const BAND_TXT = { mild: 'Mild', moderate: 'Moderate', severe: 'Severe', failing: 'Close to failure' };
function CroupDose() {
  const [w, setW] = useState<WestleyIn>({ loc: 0, cyan: 0, stridor: 2, entry: 1, retract: 2 }); const [kg, setKg] = useState(12); const [per, setPer] = useState<'0.15' | '0.6'>('0.6'); const [conc, setConc] = useState<'0.1' | '1' | '4' | '10'>('1');
  const c = useClock({ rate: 12, max: 240 });
  const s = westley(w), band = croupBand(s), mg = dexaDose(kg, Number(per)), ml = mg / Number(conc); const epi = band !== 'mild'; const rest = w.stridor === 2;
  const pts = (f: (m: number) => number) => Array.from({ length: 61 }, (_, i) => [i * 4, f(i * 4) * 100] as [number, number]);
  const hues = { mild: GREEN, moderate: AMBER, severe: 'hsl(18 85% 48%)', failing: RED };
  return (
    <Frame id="croup-dose" title="Croup: score, dose, clock" sub="Set the child, read the dose, then run the four hours after a nebulizer." src={['pd-westley', 'pd-croup-aafp', 'pd-topdog', 'pd-croup-cps', 'pd-epi-cochrane']}>
      <Presets items={[{ l: 'Bark only', v: { loc: 0, cyan: 0, stridor: 1, entry: 0, retract: 1 } as WestleyIn }, { l: 'Stridor at rest', v: { loc: 0, cyan: 0, stridor: 2, entry: 1, retract: 2 } as WestleyIn }, { l: 'Tiring', v: { loc: 5, cyan: 4, stridor: 1, entry: 2, retract: 3 } as WestleyIn }]} onPick={setW} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          {WITEMS.map((it) => <Segmented key={it.k} label={it.l} value={String(w[it.k])} options={it.o.map((o) => ({ v: String(o.v), l: o.l }))} onChange={(v) => setW({ ...w, [it.k]: Number(v) } as WestleyIn)} />)}
          <Slider label="Weight" value={kg} min={5} max={30} unit=" kg" onChange={setKg} />
          <Segmented label="Dexamethasone, one dose by mouth" value={per} onChange={setPer} options={[{ v: '0.15', l: '0.15 mg/kg' }, { v: '0.6', l: '0.6 mg/kg' }]} />
          <Segmented label="Strength printed on your bottle" value={conc} onChange={setConc} options={[{ v: '0.1', l: '0.1' }, { v: '1', l: '1' }, { v: '4', l: '4' }, { v: '10', l: '10 mg/mL' }]} />
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 340 62" className="h-auto w-full" role="img" aria-label={`Westley score ${s} of 17`}>
            <title>{`Westley score ${s} of 17`}</title>
            {([[0, 2.5, GREEN, 'mild'], [2.5, 7.5, AMBER, 'moderate'], [7.5, 11.5, 'hsl(18 85% 48%)', 'severe'], [11.5, 17, RED, 'failing']] as [number, number, string, string][]).map(([a, b, col, l]) => <g key={l}><rect x={10 + (a / 17) * 320} y={26} width={((b - a) / 17) * 320 - 2} height={14} rx={3} fill={col} opacity={0.75} /><text x={10 + ((a + b) / 34) * 320} y={56} fontSize={10} textAnchor="middle" fill="currentColor">{l}</text></g>)}
            <path d={`M${10 + (s / 17) * 320},24 l-6,-10 h12Z`} fill="currentColor" /><text x={clamp(10 + (s / 17) * 320, 14, 322)} y={11} fontSize={12} fontWeight={700} textAnchor="middle" fill="currentColor">{s}</text>
          </svg>
          <div className="grid grid-cols-2 gap-2"><Stat label={`Dexamethasone (${per} x ${kg}, max ${DEXA_MAX} mg)`} value={`${round(mg, 1)} mg`} tone={hues[band]} /><Stat label={`At ${conc} mg/mL`} value={`${round(ml, 1)} mL`} /></div>
          <Verdict tone={band === 'mild' ? 'ok' : band === 'moderate' ? 'warn' : 'stop'} title={`${BAND_TXT[band]} croup (${s} of 17)`}>
            {epi ? 'Steroid plus nebulized epinephrine: racemic 2.25% 0.5 mL, or L-epinephrine 1 mg/mL, 5 mL, undiluted. The same amount at any weight in the Canadian statement; some US lists use 0.05 mL/kg of racemic, up to 0.5 mL.' : 'Steroid alone, then home with advice. Epinephrine adds nothing here.'} {band === 'failing' && 'Quiet stridor in a dull child is failure, not improvement. Get anesthesia and ENT now (see Intubation).'}
          </Verdict>
          {per === '0.15' && <p className="text-xs text-muted-foreground">0.15 mg/kg was no worse than 0.6 in 1,252 children (return visits 19.5% against 17.8%). US guidance still names 0.6.</p>}
        </div>
      </div>
      {epi && (
        <div className="mt-4 rounded-xl border p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold">{Math.round(c.t)} min after the nebulizer</span><PlayBar c={c} label="Run" /></div>
          <Plot h={190} x={[0, 240]} y={[0, 100]} xTicks={[0, 60, 120, 180, 240]} yTicks={[0, 50, 100]} xLabel="minutes" yLabel="relief (drawn, not measured)" title="Epinephrine fades while the steroid takes over">
            {(sx, sy) => <><rect x={sx(120)} y={sy(100)} width={sx(240) - sx(120)} height={sy(0) - sy(100)} fill={GREEN} opacity={0.12} /><path d={pathOf(pts(neb), sx, sy)} fill="none" stroke={RED} strokeWidth={2.4} /><path d={pathOf(pts(steroid), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.4} strokeDasharray="6 3" /><line x1={sx(c.t)} x2={sx(c.t)} y1={sy(0)} y2={sy(100)} stroke="currentColor" strokeWidth={1.5} /><g fontSize={10.5} fontWeight={600}><text x={sx(52)} y={sy(90)} fill={RED}>epinephrine</text><text x={sx(168)} y={sy(66)} fill={BLUE}>steroid</text></g></>}
          </Plot>
          <Slider label="Or set the time" value={Math.round(c.t)} min={0} max={240} step={5} unit=" min" onChange={(v) => { c.setRunning(false); c.setT(v); }} />
          <Verdict tone={c.t < 120 ? 'warn' : band === 'moderate' ? 'ok' : 'warn'} title={c.t < 120 ? 'Too early to go home' : 'Decide now: is there stridor at rest?'}>{c.t < 120 ? 'The nebulizer can be hiding the swelling. Its effect is gone by about 2 hours; the child may return to where they started.' : 'Watch 2 to 4 hours in all. No stridor at rest, normal color, drinking, parents ready: home. Stridor back at rest, or a second or third nebulizer: admit.'}</Verdict>
        </div>
      )}
      {!rest && epi && <p className="mt-2 text-xs text-muted-foreground">This score is moderate without stridor at rest. Many units hold epinephrine until stridor at rest appears.</p>}
    </Frame>
  );
}

/* ───────────── 1c. bronchiolitis ───────────── */
const HELPS: { t: string; k: 'yes' | 'some' | 'no'; e: string }[] = [
  { t: 'Oxygen when saturation stays low', k: 'yes', e: 'US 2014: may be left off at 90% or more. Australasia 2025: start when persistently under 90%, or under 92% if younger than 6 weeks or with another illness.' },
  { t: 'Fluids by nose tube or vein', k: 'yes', e: 'When intake falls under about half. The tube is as good as the vein and goes in more often at the first try. Hold back to 50 to 75% of maintenance: these babies retain water.' },
  { t: 'Clearing the nostrils', k: 'some', e: 'Before feeds if the nose is blocked. Deep suction through the nose is not routine.' },
  { t: 'High-flow oxygen', k: 'some', e: 'A rescue when low-flow oxygen fails. In 1,472 babies, treatment had to be stepped up in 12% against 23%, with the same stay.' },
  { t: 'Albuterol', k: 'no', e: 'No shorter stay, no fewer admissions. The 2014 US guideline and the 2025 Australasian one both say do not give it, with or without a family history of allergy.' },
  { t: 'Nebulized epinephrine', k: 'no', e: 'Not recommended in either guideline.' },
  { t: 'Steroids', k: 'no', e: 'No benefit.' },
  { t: 'Antibiotics', k: 'no', e: 'Only for a proven or strongly suspected bacterial infection.' },
  { t: 'Chest physiotherapy', k: 'no', e: 'No benefit, tires the baby.' },
  { t: 'Salt-water nebulizer (3%)', k: 'no', e: 'Not in the emergency department.' },
  { t: 'Chest film, blood tests, virus panel', k: 'no', e: 'Not routine. A film leads to antibiotics that the baby does not need.' },
];
function BronchiolitisCourse() {
  const [tab, setTab] = useState<'days' | 'helps' | 'home'>('days'); const [d, setD] = useState(3); const [open, setOpen] = useState<string | null>('Albuterol');
  const [wk, setWk] = useState(14); const [ill, setIll] = useState(false); const [sat, setSat] = useState(93); const [feed, setFeed] = useState(60); const [work, setWork] = useState(false); const [apnea, setApnea] = useState(false); const [family, setFamily] = useState(true);
  const lim = satLimit(wk, ill); const stop = [sat < lim && `saturation ${sat}%, below ${lim}%`, feed < 50 && `drinks ${feed}% of normal, under half`, work && 'clearly laboured breathing', apnea && 'a pause in breathing', !family && 'family cannot return or is not ready'].filter(Boolean) as string[];
  const watch = [d < 4 && 'the worst days (3 to 5) are still ahead', wk < 12 && 'younger than 12 weeks', ill && 'born early, or heart, lung or immune disease', sat <= 94 && 'saturation 94% or less: watch 3 to 4 hours, including a sleep'].filter(Boolean) as string[];
  const day = d < 2 ? 'Runny nose, maybe a mild fever. Looks like any cold.' : d < 3 ? 'Cough starts. Breathing a little fast.' : d <= 5 ? 'The worst days. Crackles and wheeze, chest pulls in, feeds drop.' : d <= 8 ? 'Breathing eases, feeds return. The cough stays loud.' : d <= 13 ? 'Mostly cough. Half are clear by day 13.' : d <= 21 ? 'Tail of the cough. Nine in ten are clear by day 21.' : 'Still coughing after 3 weeks: look again for another cause.';
  const col = { yes: GREEN, some: AMBER, no: RED };
  return (
    <Frame id="bronchiolitis-course" title="Bronchiolitis: the course, what helps, who goes home" src={['pd-bronch-aap', 'pd-bronch-predict', 'pd-bronch-course', 'pd-hfnc']}>
      <Segmented value={tab} onChange={setTab} options={[{ v: 'days', l: 'Day by day' }, { v: 'helps', l: 'What helps' }, { v: 'home', l: 'Home or stay' }]} />
      {tab === 'days' && (
        <div className="mt-3 space-y-3">
          <Plot h={200} x={[0, 24]} y={[0, 100]} xTicks={[0, 3, 5, 8, 13, 21]} yTicks={[0, 50, 100]} xLabel="day from the first runny nose" yLabel="how bad (drawn)" title="Work of breathing peaks at day 3 to 5, cough lasts to day 21">
            {(sx, sy) => <><rect x={sx(3)} y={sy(100)} width={sx(5) - sx(3)} height={sy(0) - sy(100)} fill={RED} opacity={0.14} /><path d={pathOf(Array.from({ length: 97 }, (_, i) => [i / 4, breathWork(i / 4) * 95]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.6} /><path d={pathOf(Array.from({ length: 97 }, (_, i) => [i / 4, coughLeft(i / 4) * 80]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.2} strokeDasharray="6 3" /><circle cx={sx(d)} cy={sy(breathWork(d) * 95)} r={6} fill={RED} stroke="#fff" /><g fontSize={10.5} fontWeight={600}><text x={sx(5.4)} y={sy(92)} fill={RED}>work of breathing</text><text x={sx(12)} y={sy(62)} fill={BLUE}>cough</text></g></>}
          </Plot>
          <Slider label="Day of illness" value={d} min={0} max={24} onChange={setD} />
          <Verdict tone={d >= 3 && d <= 5 ? 'warn' : 'info'} title={`Day ${d}`}>{day}</Verdict>
          <p className="text-sm text-muted-foreground">Ask for the day at every visit. The same baby on day 2 may be worse tomorrow; on day 6 the worst is over.</p>
        </div>
      )}
      {tab === 'helps' && (
        <ul className="mt-3 space-y-1.5">
          {HELPS.map((h) => (
            <li key={h.t} className="rounded-xl border">
              <button type="button" aria-expanded={open === h.t} onClick={() => setOpen(open === h.t ? null : h.t)} className="flex w-full items-center gap-2 p-2 text-left text-sm">
                <span className="h-3 shrink-0 rounded-full" style={{ width: h.k === 'yes' ? 56 : h.k === 'some' ? 34 : 12, background: col[h.k] }} aria-hidden />
                <span className="min-w-0 flex-1 font-medium">{h.t}</span><span className="shrink-0 text-xs text-muted-foreground">{h.k === 'yes' ? 'use when needed' : h.k === 'some' ? 'selected babies' : 'do not use'}</span>
              </button>
              {open === h.t && <p className="fade-in px-2 pb-2 text-sm text-muted-foreground">{h.e}</p>}
            </li>
          ))}
        </ul>
      )}
      {tab === 'home' && (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Slider label="Age" value={wk} min={2} max={50} unit=" weeks" onChange={setWk} /><Slider label="Day of illness" value={d} min={0} max={24} onChange={setD} /><Slider label="Saturation, awake and asleep" value={sat} min={84} max={100} unit="%" onChange={setSat} /><Slider label="Drinks, share of normal" value={feed} min={10} max={100} step={5} unit="%" onChange={setFeed} />
            <Toggle label="Born early, or heart, lung, immune or nerve disease" on={ill} onChange={setIll} /><Toggle label="Laboured breathing now" on={work} onChange={setWork} /><Toggle label="A pause in breathing was seen" on={apnea} onChange={setApnea} /><Toggle label="Family ready, can come back" on={family} onChange={setFamily} />
          </div>
          <div className="space-y-2">
            <Verdict tone={stop.length ? 'stop' : watch.length ? 'warn' : 'ok'} title={stop.length ? 'Stays in hospital' : watch.length ? 'Can go home after a watched feed and sleep' : 'Home today'}>{stop.length ? <Bullets items={stop} /> : watch.length ? <Bullets items={watch} /> : 'Saturation, feeds and effort are all fine and the peak is past.'}</Verdict>
            <p className="text-sm">Tell the family: small feeds more often, no smoke, no cough medicine. Come back for grunting, pauses, blue or gray lips and gums, less than half of feeds, or no wet diaper in 12 hours.</p>
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 1d. choking ───────────── */
type Act = 'cough' | 'back' | 'thrust' | 'sweep' | 'cpr' | 'look' | 'water';
interface Choke { st: 'cough' | 'choking' | 'limp' | 'pumped' | 'out'; due: 'back' | 'thrust'; cyc: number; log: { t: string; ok: boolean }[] }
function ChokingSteps() {
  const [who, setWho] = useState<'infant' | 'child'>('infant'); const [seed, setSeed] = useState(2);
  const start = (s: number): Choke => ({ st: rng(s * 7 + 1)() < 0.55 ? 'cough' : 'choking', due: 'back', cyc: 0, log: [] });
  const [g, setG] = useState<Choke>(() => start(2)); const R = rng(seed * 11 + 4); const clears = 1 + Math.floor(R() * 3), limpAt = R() < 0.5 ? 2 : 9;
  const thrustName = who === 'infant' ? '5 chest thrusts' : '5 abdominal thrusts';
  const deal = (w = who) => { const s = seed + 1; setWho(w); setSeed(s); setG(start(s)); };
  const act = (a: Act) => {
    if (g.st === 'out') return;
    const say = (t: string, ok: boolean, n: Partial<Choke> = {}) => setG({ ...g, ...n, log: [...g.log, { t, ok }].slice(-7) });
    if (a === 'sweep') return say('Blind finger sweep: no. It can push the object deeper. Take out only what you can see.', false);
    if (a === 'water') return say('Water: no. The airway is blocked, not the gullet.', false);
    if (g.st === 'cough') return a === 'cough' ? say('Coughing on their own clears best. Now the cough goes silent: no sound, no air.', true, { st: 'choking' }) : say('They still cough and cry, so air moves. Leave them to cough and stay close.', false);
    if (g.st === 'choking') {
      if (a === 'cough') return say('No sound, no air: coughing no longer works. Act.', false);
      if (a === 'cpr' || a === 'look') return say('Still awake. Go on with blows and thrusts until it is out or they go limp.', false);
      if (a !== g.due) return say(g.due === 'back' ? 'Start each round with 5 back blows.' : `Back blows done. Now ${thrustName}.`, false);
      if (a === 'back') return say('5 firm back blows between the shoulder blades.', true, { due: 'thrust' });
      const cyc = g.cyc + 1;
      if (cyc >= limpAt) return say(`${thrustName}. The child goes limp and does not respond.`, true, { cyc, st: 'limp' });
      if (cyc >= clears) return say(`${thrustName}. A grape shoots out, a loud cry follows.`, true, { cyc, st: 'out' });
      return say(`${thrustName}. Nothing yet: next round.`, true, { cyc, due: 'back' });
    }
    if (g.st === 'limp') return a === 'cpr' ? say('Emergency call, then CPR from compressions.', true, { st: 'pumped' }) : say('Limp now: blows and thrusts stop. Start CPR with compressions.', false);
    return a === 'look' ? say('Before the breaths you open the mouth, see the object, and take it out. Two breaths now go in.', true, { st: 'out' }) : say('Each time you open the airway, look in the mouth first.', false);
  };
  const y = g.st === 'out' ? -4 : g.st === 'pumped' ? 34 : g.st === 'limp' ? 74 : 84 - g.cyc * 14 - (g.due === 'thrust' ? 6 : 0);
  const marks: Record<string, number> = g.st === 'choking' ? (g.due === 'back' ? { upperBack: 1 } : who === 'infant' ? { chest: 1 } : { abdomen: 1 }) : g.st === 'limp' || g.st === 'pumped' ? { chest: 1 } : {};
  const head = { cough: 'Coughs hard, cries between coughs', choking: 'Awake, silent, no air, lips and gums turn gray-blue', limp: 'Limp, does not respond', pumped: 'CPR running, 30 compressions done', out: 'Breathing again' }[g.st];
  return (
    <Frame id="choking-steps" title="Choking: what is your next move?" sub="2025 AHA and AAP order. The marked area shows where your hands go once you know the step." src={['pd-aha-choke']}>
      <Segmented value={who} onChange={(v) => deal(v)} options={[{ v: 'infant', l: 'Under 1 year' }, { v: 'child', l: '1 year to puberty' }]} />
      <div className="mt-3 grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <div className="flex min-w-0 items-start gap-3">
          <BodyMap age={who} marks={g.log.length || g.st === 'out' ? marks : {}} hue="blue" title="Where the hands go" className="max-w-[220px]" />
          <svg viewBox="0 0 70 130" className="h-auto w-20 shrink-0" role="img" aria-label="Object in the airway"><title>{'Object in the airway'}</title>
            <path d="M18,10 C18,40 24,44 24,60 V122 H46 V60 C46,44 52,40 52,10" fill="hsl(205 80% 90%)" stroke="hsl(205 30% 50%)" strokeWidth={2.5} />
            <circle cx={35} cy={clamp(y, 6, 96)} r={g.st === 'out' ? 7 : 10} fill="hsl(285 45% 42%)" stroke="#fff" /><text x={35} y={128} textAnchor="middle" fontSize={9} fill="currentColor">airway</text>
          </svg>
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={g.st === 'out' ? 'ok' : g.st === 'cough' ? 'warn' : 'stop'} title={head}>{g.st === 'out' ? 'Still needs a check by a clinician after thrusts to the belly, or if cough, noise or drooling goes on.' : 'What do you do now?'}</Verdict>
          {g.st !== 'out' ? <div className="flex flex-wrap gap-1.5">{([['cough', 'Let them cough, stay close'], ['back', '5 back blows'], ['thrust', thrustName], ['sweep', 'Sweep the mouth with a finger'], ['water', 'Give water'], ['cpr', 'Call, start CPR'], ['look', 'Open the mouth and look']] as [Act, string][]).map(([a, l]) => <Chip key={a} on={false} onClick={() => act(a)}>{l}</Chip>)}</div> : <Button onClick={() => deal()}><Shuffle className="h-4 w-4" /> Next child</Button>}
          <ol className="space-y-1 text-sm" aria-live="polite">{g.log.map((l, i) => <li key={`${i}-${l.t}`} className={cn('rounded-lg px-2 py-1', l.ok ? 'bg-emerald-500/10' : 'bg-rose-500/10')}>{l.ok ? 'Right. ' : 'Not that. '}{l.t}</li>)}</ol>
          <p className="text-xs text-muted-foreground">{who === 'infant' ? 'Infant: face down along your forearm for the blows, face up for chest thrusts with the heel of one hand. No abdominal thrusts under 1 year.' : 'Child: lean them forward for the blows; thrusts above the navel, below the breastbone.'}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2a. vomit by age and color ───────────── */
const AGES = [0.03, 0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 10, 12, 18, 24, 36, 48, 60, 84, 108, 132, 156, 180, 204];
const DANGER = ['can wait', 'watch', 'today', 'now'];
const DCOL = [GREEN, BLUE, AMBER, RED];
function BellyDrawing({ id }: { id: string }) {
  const t: Record<string, string> = { volvulus: 'Bowel turned on its narrow stalk', intuss: 'One piece of bowel slid into the next', pyloric: 'Thick muscle at the stomach outlet', hernia: 'Bowel stuck in the groin canal', atresia: 'Bowel ends in a blind pouch', appendix: 'Swollen appendix' };
  if (!t[id]) return null;
  const gut = 'hsl(12 60% 72%)', edge = 'hsl(8 45% 45%)';
  const T = (p: { d: string; w: number; c?: string }) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={p.d} stroke={edge} strokeWidth={p.w + 3} /><path d={p.d} stroke={p.c ?? gut} strokeWidth={p.w} /></g>;
  return (
    <svg viewBox="0 0 300 180" className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={t[id]}>
      <title>{t[id]}</title>
      {id === 'pyloric' && <><path d="M60,20 C40,70 70,140 130,132 C156,128 160,112 172,106 L176,84 C160,82 150,66 146,44 C140,20 80,0 60,20Z" fill={gut} stroke={edge} strokeWidth={2} /><path d="M60,60 C62,104 90,122 128,120 C146,116 156,104 170,96 C150,90 142,74 138,60Z" fill="#f7f3e6" /><ellipse cx={190} cy={94} rx={30} ry={20} fill="hsl(8 55% 50%)" stroke={edge} strokeWidth={2} /><path d="M166,95 H214" stroke="#f7f3e6" strokeWidth={3} /><T d="M220,94 C250,94 256,120 246,150" w={14} /><g fontSize={11} fill="currentColor"><text x={62} y={156}>full stomach</text><text x={166} y={66}>muscle over 3 mm</text><text x={96} y={172}>canal 15 mm or more</text></g></>}
      {id === 'intuss' && <><T d="M20,96 H280" w={56} /><path d="M20,76 H168 C196,76 196,116 168,116 H20" fill="hsl(12 50% 60%)" stroke={edge} strokeWidth={2} /><T d="M20,96 H150" w={16} c="hsl(350 60% 55%)" /><g fontSize={11} fill="currentColor"><text x={18} y={56}>small bowel slides in</text><text x={184} y={56}>colon</text><text x={18} y={150}>cut across: rings inside a ring (target)</text></g><g transform="translate(244 146)"><circle r={24} fill={gut} stroke={edge} strokeWidth={2} /><circle r={15} fill="hsl(12 50% 60%)" stroke={edge} strokeWidth={2} /><circle r={7} fill="hsl(350 60% 55%)" /></g></>}
      {id === 'volvulus' && <><path d="M150,16 C142,50 158,60 150,84 M160,16 C168,50 148,60 158,84 M140,16 C132,46 164,64 142,84" fill="none" stroke="hsl(350 70% 48%)" strokeWidth={3.4} /><path d="M150,92 m-26,0 a26,14 0 1 1 52,0 a34,18 0 1 1 -62,10" fill="none" stroke={edge} strokeWidth={5} /><T d="M92,124 C60,92 110,82 126,110 C142,150 190,150 196,114 C206,86 246,104 226,136 C200,176 116,176 92,124Z" w={18} c="hsl(290 25% 48%)" /><g fontSize={11} fill="currentColor"><text x={176} y={36}>vessels twist with it</text><text x={8} y={172}>dusky bowel</text></g></>}
      {id === 'atresia' && <><T d="M20,60 C70,30 120,40 150,84" w={42} /><T d="M190,104 C220,120 240,130 280,126" w={9} /><path d="M158,90 L184,102" stroke={edge} strokeWidth={2} strokeDasharray="4 4" /><g fontSize={11} fill="currentColor"><text x={26} y={132}>swollen above the gap</text><text x={196} y={96}>thin, unused below</text></g></>}
      {id === 'hernia' && <><path d="M20,96 H130 M178,96 H280" stroke="hsl(20 50% 45%)" strokeWidth={9} /><T d="M40,64 C90,44 128,60 140,92 C124,150 184,150 168,92 C176,58 220,46 266,62" w={20} c="hsl(320 30% 55%)" /><g fontSize={11} fill="currentColor"><text x={18} y={120}>belly wall</text><text x={186} y={142}>stuck loop</text></g></>}
      {id === 'appendix' && <><T d="M90,20 V130" w={54} /><T d="M108,136 C140,150 170,170 206,142" w={18} c="hsl(350 65% 58%)" /><circle cx={132} cy={148} r={5} fill="#f7f3e6" stroke={edge} /><g fontSize={11} fill="currentColor"><text x={134} y={60}>cecum</text><text x={176} y={124}>swollen appendix</text></g></>}
    </svg>
  );
}
function VomitByAge() {
  const [i, setI] = useState(6); const [col, setCol] = useState<Vomit>('green'); const [sel, setSel] = useState('volvulus');
  const m = AGES[Math.min(i, AGES.length - 1)]; const list = rankCauses(VOMIT, m, col).slice(0, 7); const cur = list.find((x) => x.c.id === sel)?.c ?? list[0]?.c;
  const worst = list.find((x) => x.c.danger === 3);
  const swatch: Record<Vomit, string> = { milk: '#efe6cf', green: '#3f8f3a', blood: '#a3202c' };
  const set = (k: number, v: Vomit) => { setI(k); setCol(v); setSel(rankCauses(VOMIT, AGES[k], v)[0]?.c.id ?? ''); };
  return (
    <Frame id="vomit-by-age" title="What color, how old?" sub="Move the age, change the color, tap a cause to see it. Bar length is a teaching weight, not a measured rate." src={['pd-malro', 'pd-hps-jh', 'pd-intuss-rch', 'pd-hus']}>
      <Presets items={[{ l: 'Green, 5 days', v: [2, 'green'] }, { l: 'Milk, 5 weeks', v: [5, 'milk'] }, { l: 'Milk, 8 months', v: [11, 'milk'] }, { l: 'Blood, 3 years', v: [16, 'blood'] }] as { l: string; v: [number, Vomit] }[]} onPick={(v) => set(v[0], v[1])} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={i} min={0} max={AGES.length - 1} onChange={(k) => set(k, col)} hint={`${ageText(m)} old`} />
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color of the vomit">
            {(['milk', 'green', 'blood'] as Vomit[]).map((v) => <button key={v} type="button" role="radio" aria-checked={col === v} onClick={() => set(i, v)} className={cn('flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium', col === v && 'border-primary ring-2 ring-primary/40')}><span className="h-5 w-5 rounded-full border" style={{ background: swatch[v] }} />{v === 'milk' ? 'Milk, food or clear' : v === 'green' ? 'Green' : 'Blood or coffee grounds'}</button>)}
          </div>
          <ul className="space-y-1" aria-live="polite">
            {list.map(({ c, k }) => (
              <li key={c.id}><button type="button" aria-pressed={cur?.id === c.id} onClick={() => setSel(c.id)} className={cn('w-full rounded-lg border px-2 py-1.5 text-left', cur?.id === c.id ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
                <span className="flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{c.name}</span><span className="shrink-0 text-xs font-semibold" style={{ color: DCOL[c.danger] }}>{DANGER[c.danger]}</span></span>
                <span className="mt-1 block h-1.5 rounded-full" style={{ width: `${Math.max(4, k * 100)}%`, background: DCOL[c.danger] }} />
              </button></li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 space-y-3">
          {col === 'green' && <Verdict tone="stop" title="Green means surgeon until shown otherwise">{m <= 1 ? 'In one London series of 48 newborns with green vomit, 4 had malrotation and 2 Hirschsprung disease. Most did not need an operation, but no one could tell which at the bedside.' : 'Volvulus can strike at any age: one in four in a six-center series was older than 28 days, and only 63% of those had green vomit.'}</Verdict>}
          {cur && <div className="rounded-xl border p-3"><div className="font-semibold">{cur.name}</div><BellyDrawing id={cur.id} /><p className="mt-1 text-sm">{cur.clue}</p><p className="mt-1 text-sm"><b>Next:</b> {cur.next} {cur.link && <Go id={cur.link}>Open the topic</Go>}</p></div>}
          {worst && cur?.id !== worst.c.id && <p className="text-sm text-muted-foreground">Do not leave without asking about: <b>{worst.c.name.toLowerCase()}</b>.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2b. rehydration ───────────── */
const CDS_ITEMS = [
  { l: 'Looks', o: ['Normal', 'Thirsty, restless, or sleepy but cross when touched', 'Drowsy, limp, cold or sweaty'] },
  { l: 'Eyes', o: ['Normal', 'A little sunken', 'Very sunken'] },
  { l: 'Tongue', o: ['Moist', 'Sticky', 'Dry'] },
  { l: 'Tears', o: ['Yes', 'Few', 'None'] },
];
function Rehydrate() {
  const [kg, setKg] = useState(10); const [pct, setPct] = useState(5); const [sig, setSig] = useState([1, 1, 1, 0]); const [v, setV] = useState(0); const [st, setSt] = useState(0); const [route, setRoute] = useState<'mouth' | 'tube'>('mouth'); const [k6, setK6] = useState(true);
  const c = useClock({ rate: 240, max: 14400 }); const p = orsPlan(kg, pct); const score = cds(sig); const extraMl = v * p.perVomit + st * p.perStool; const goal = p.total + extraMl;
  const h = c.t / 3600; const pause = v * (10 / 60); const eff = clamp(h - pause, 0, 4); const given = p.band === 'moderate' ? Math.min(goal, (eff / Math.max(0.1, 4 - pause)) * goal) : 0; const frac = goal > 0 ? clamp(given / goal, 0, 1) : 0;
  const ond = ondansetron(kg);
  const tone = p.band === 'minimal' ? 'ok' as const : p.band === 'moderate' ? 'warn' as const : 'stop' as const;
  return (
    <Frame id="rehydrate" title="Rehydrate by the minute" sub="Score the signs, set the loss, then run four hours of small sips." src={['pd-cdc-ors', 'pd-cds', 'pd-cds-review', 'pd-ond-cps', 'pd-ge-rch']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Weight" value={kg} min={4} max={40} unit=" kg" onChange={(x) => { setKg(x); c.reset(); }} />
          <div className="rounded-xl border p-3">
            <div className="mb-2 flex items-baseline justify-between text-sm"><span className="font-semibold">Clinical Dehydration Scale</span><span className="font-bold tabular-nums">{score} of 8</span></div>
            {CDS_ITEMS.map((it, i) => <Segmented key={it.l} label={it.l} value={String(sig[i])} options={it.o.map((o, k) => ({ v: String(k), l: o }))} onChange={(x) => setSig(sig.map((s, j) => (j === i ? Number(x) : s)))} />)}
            <p className="mt-2 text-sm" aria-live="polite"><b>{cdsBand(score)}.</b> {score >= 5 ? 'A high score makes a loss of 6% or more 4 to 12 times as likely.' : 'A low score does not rule out a loss of 6% (negative likelihood ratio 0.55 to 0.71).'}</p>
          </div>
          <Slider label="Your estimate of the loss" value={pct} min={1} max={12} unit="% of weight" onChange={(x) => { setPct(x); c.reset(); }} hint="Under 3 small, 3 to 9 mild to moderate, over 9 severe. A recent weight beats any sign." />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={tone} title={p.band === 'minimal' ? 'Small loss: feed and replace' : p.band === 'moderate' ? `${Math.round(p.total)} mL in 4 hours` : `${Math.round(p.bolus)} mL into a vein now`}>
            {p.band === 'minimal' ? `Normal diet and ${Math.round(p.perStool)} mL of solution for each watery stool, ${Math.round(p.perVomit)} mL for each vomit.` : p.band === 'moderate' ? `${p.perKg} mL/kg x ${kg} kg. Start with about 5 mL every 5 minutes and build up; the plan averages ${round(p.per5, 0)} mL every 5 minutes.` : `20 mL/kg x ${kg} kg of lactated Ringer's or saline. Repeat until pulse, color and alertness are normal (10 mL/kg at a time if frail or malnourished). Check glucose. When awake, finish by mouth or tube.`}
          </Verdict>
          {p.band === 'moderate' && (
            <>
              <Segmented value={route} onChange={setRoute} options={[{ v: 'mouth', l: 'By mouth' }, { v: 'tube', l: 'Nose tube' }]} />
              <div className="flex items-center gap-3">
                <svg viewBox="0 0 120 150" className="h-auto w-28 shrink-0" role="img" aria-label={`Given ${Math.round(given)} of ${Math.round(goal)} mL`}><title>{`Given ${Math.round(given)} of ${Math.round(goal)} mL`}</title>
                  <path d="M20,14 L30,138 Q60,146 90,138 L100,14" fill="none" stroke="currentColor" strokeWidth={2.4} /><path d={`M${30 - 9 * frac},${138 - 116 * frac} L30,137 Q60,145 90,137 L${90 + 9 * frac},${138 - 116 * frac}Z`} fill={BLUE} opacity={0.65} />
                  {[0.25, 0.5, 0.75, 1].map((q) => <g key={q}><line x1={30 - 9 * q} x2={42 - 9 * q} y1={138 - 116 * q} y2={138 - 116 * q} stroke="currentColor" /><text x={60} y={141 - 116 * q} fontSize={10} textAnchor="middle" fill="currentColor">{Math.round(goal * q)}</text></g>)}
                </svg>
                <div className="min-w-0 flex-1 space-y-2"><Stat label="Clock" value={`${Math.floor(h)} h ${String(Math.floor((h % 1) * 60)).padStart(2, '0')} min`} /><Stat label="Given so far" value={`${Math.round(given)} mL`} tone={BLUE} /><PlayBar c={c} label="Start" /></div>
              </div>
              <div className="flex flex-wrap gap-1.5"><Chip on={v > 0} onClick={() => setV(Math.min(6, v + 1))}>{`Vomits (+${Math.round(p.perVomit)} mL): ${v}`}</Chip><Chip on={st > 0} onClick={() => setSt(Math.min(6, st + 1))}>{`Watery stool (+${Math.round(p.perStool)} mL): ${st}`}</Chip><Chip on={false} onClick={() => { setV(0); setSt(0); }}>Clear</Chip></div>
              <p className="text-sm text-muted-foreground">{v ? `A vomit is not a failure. Wait about 10 minutes, then go back to smaller sips (rest time is a common habit, not a trial result).` : route === 'tube' ? 'Same volume, slow and steady through a thin tube: often easier than a line in a dry toddler.' : 'Spoon or syringe, by the parent. A cup handed over at once comes back up.'}</p>
              {h >= 3.99 && <Verdict tone="ok" title="Four hours: score again">Better and passing urine: home, normal diet, breast milk throughout. The same or worse: nose tube or vein, and ask again whether this is gastroenteritis at all.</Verdict>}
            </>
          )}
          <Toggle label="6 months or older" on={k6} onChange={setK6} />
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Ondansetron, one dose by mouth: </b>{!k6 || ond === 0 ? 'no published dose at this age or weight.' : `${ond === 8 ? '6 to 8' : ond} mg by weight band, or 0.15 mg/kg = ${round(Math.min(8, 0.15 * kg), 1)} mg of liquid (max 8 mg). Start sips 15 to 30 minutes later.`}</div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2c. generated belly scans ───────────── */
function ScanView({ seed, reveal }: { seed: number; reveal: boolean }) {
  const s = scan(seed); const R = rng(seed + 77); const cx = 150 + (R() - 0.5) * 30, cy = 108 + (R() - 0.5) * 16;
  const loops = Array.from({ length: 6 }, (_, i) => ({ x: 60 + (i % 3) * 86 + R() * 14, y: 150 + Math.floor(i / 3) * 42 + R() * 10, r: 13 + R() * 5 }));
  const ring = (r: number, a = 1) => `M${cx - r * a},${cy} a${r * a},${r} 0 1 0 ${2 * r * a},0 a${r * a},${r} 0 1 0 ${-2 * r * a},0Z`;
  const px = 7; // px per mm in the pylorus view
  const half = (s.canal * px) / 2, mu = s.muscle * px;
  const py = s.dx === 'pyloric' || s.dx === 'normal';
  return (
    <Sector probe="linear" depthCm={py ? 3 : 4} title={reveal ? `Generated scan: ${SCAN_NAME[s.dx]}` : 'Generated belly scan'} background="mid" overlay={
      <g fontSize={10} fill="#ffd166" stroke="none">
        {py && <><g stroke="#ffd166" strokeWidth={1.2}><path d={`M${cx - half},${cy + 6} H${cx + half}`} strokeDasharray="3 2" /><path d={`M${cx},${cy - 5} V${cy - 5 - mu}`} /><path d={`M${cx - 4},${cy - 5} h8 M${cx - 4},${cy - 5 - mu} h8 M${cx - half},${cy + 1} v10 M${cx + half},${cy + 1} v10`} /></g><text x={48} y={34}>{`1 muscle ${s.muscle} mm`}</text><text x={48} y={48}>{`2 canal ${s.canal} mm`}</text></>}
        {reveal && s.dx === 'intuss' && <text x={cx} y={cy - 56} textAnchor="middle">rings in a ring</text>}
        {reveal && s.dx === 'whirl' && <text x={cx} y={cy - 52} textAnchor="middle">vein winds round the artery</text>}
      </g>}>
      {loops.map((l, i) => <Echo key={i} d={`M${l.x - l.r},${l.y} a${l.r},${l.r * 0.72} 0 1 0 ${l.r * 2},0 a${l.r},${l.r * 0.72} 0 1 0 ${-l.r * 2},0Z`} level="dark" edge="bright" o={0.75} />)}
      {s.dx === 'intuss' && <><Echo d={ring(46, 1.12)} level="dark" edge="bright" />{Array.from({ length: s.rings }, (_, i) => <Echo key={i} d={ring(36 - i * 10, 1.1)} level={i % 2 ? 'dark' : 'bright'} o={0.9} />)}<Echo d={`M${cx - 8},${cy + 2} q10,-14 20,-2 q-6,12 -20,2Z`} level="white" o={0.75} /><Echo d={`M${cx + 9},${cy + 9} a6,5 0 1 0 12,0 a6,5 0 1 0 -12,0Z`} level="mid" /></>}
      {s.dx === 'whirl' && <><Echo d={ring(42, 1.1)} level="mid" edge="bright" o={0.8} /><circle cx={cx} cy={cy} r={6} fill="#050607" stroke="#e8edf2" strokeWidth={2} />
        <path d={Array.from({ length: 70 }, (_, i) => { const a = s.turn * (i / 70) * Math.PI * 3.4, r = 12 + i * 0.4; return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r * 1.08).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; }).join('')} fill="none" stroke="#050607" strokeWidth={8} strokeLinecap="round" />
        <path d={Array.from({ length: 70 }, (_, i) => { const a = s.turn * (i / 70) * Math.PI * 3.4 + 2.1, r = 11 + i * 0.4; return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r * 1.08).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; }).join('')} fill="none" stroke="#d5dbe0" strokeWidth={4} strokeLinecap="round" opacity={0.7} /></>}
      {py && <>
        <Echo d={`M40,${cy - 44} C70,${cy - 52} ${cx - half - 12},${cy - 40} ${cx - half},${cy - 6} L${cx - half},${cy + 6} C${cx - half - 14},${cy + 40} 70,${cy + 54} 40,${cy + 48}Z`} level="anechoic" edge="bright" />
        <path d={`M${cx - half},${cy - 5 - mu} H${cx + half} V${cy + 5 + mu} H${cx - half}Z`} fill="#2b2f33" stroke="#b4babf" strokeWidth={1.5} />
        <path d={`M${cx - half},${cy - 5} H${cx + half} V${cy + 5} H${cx - half}Z`} fill="#b4babf" />{s.dx === 'normal' ? <path d={`M${cx - half},${cy - 2} H${cx + half} V${cy + 2} H${cx - half}Z`} fill="#050607" /> : <EchoLine d={`M${cx - half},${cy} H${cx + half}`} w={1.4} />}
        <Echo d={`M${cx + half},${cy - 8} q26,-8 34,12 q-4,18 -34,6Z`} level="bright" o={0.6} /></>}
      {!py && <Shadow x={cx} y={212} w={26} />}
    </Sector>
  );
}
const SCAN_NAME: Record<ScanDx, string> = { intuss: 'intussusception', pyloric: 'pyloric stenosis', normal: 'normal pylorus', whirl: 'twisted mesentery (volvulus)' };
const SCAN_WHY: Record<ScanDx, string> = {
  intuss: 'Bowel wall inside bowel wall, with bright fat pulled in: a target across, a kidney shape along. Trained hands find 98% and rule it out as well. No shock or peritonitis: air enema, which works in about 80%.',
  pyloric: 'Muscle over 3 mm and canal 15 mm or longer, and nothing passes. Next are chloride and bicarbonate: saline until chloride is over 100 and bicarbonate under 30 mmol/L, then surgery.',
  normal: 'Muscle under 3 mm, short canal, fluid runs through. If the vomiting goes on, scan again: an equivocal pylorus is repeated in 48 hours.',
  whirl: 'The vein and bowel wind around the artery. This is an operation, not a finding to follow. A normal scan does not close the case: ask for the contrast study or the surgeon.',
};
function TargetScan() {
  const q = useQuiz<ScanDx>(1); const s = useMemo(() => scan(q.seed), [q.seed]); const [cl, setCl] = useState(88); const [bi, setBi] = useState(34); const n = pyloricBoluses(cl, bi);
  return (
    <Frame id="target-scan" title="Read the belly scan" sub="Endless generated scans. Decide before you reveal." src={['pd-intuss-review', 'pd-hps-jh', 'pd-malro']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><ScanView seed={q.seed} reveal={!!q.guess} /></div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{ageText(s.age)} old.</b> {s.story}.</div>
          <Guess q={q} right={s.dx} ask="What do you see?" options={[{ v: 'intuss', l: 'Intussusception' }, { v: 'pyloric', l: 'Pyloric stenosis' }, { v: 'whirl', l: 'Volvulus' }, { v: 'normal', l: 'Normal pylorus' }]} />
          {q.guess && <><Verdict tone={s.dx === 'normal' ? 'ok' : 'stop'} title={`This is ${SCAN_NAME[s.dx]}`}>{SCAN_WHY[s.dx]}</Verdict><Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next scan</Button></>}
        </div>
      </div>
      <details className="mt-4 rounded-xl border p-3"><summary className="cursor-pointer text-sm font-semibold">Pyloric stenosis: how much saline before surgery?</summary>
        <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label="Chloride" value={cl} min={70} max={108} unit=" mmol/L" onChange={setCl} /><Slider label="Bicarbonate" value={bi} min={20} max={50} unit=" mmol/L" onChange={setBi} /></div>
        <p className="mt-2 text-sm" aria-live="polite">{n === 0 ? 'Within the targets (chloride over 100 is the goal, bicarbonate under 30, potassium under 5): maintenance fluid only.' : `${n} saline bolus${n > 1 ? 'es' : ''} of 20 mL/kg, one hour apart, with a repeat panel an hour after the last. Then 5% dextrose in half-normal saline at 1.5 times maintenance, with potassium once the baby passes urine.`}{n === 3 ? ' This pathway sends such a baby to intensive care.' : ''}</p>
        <p className="mt-1 text-xs text-muted-foreground">Why: lost stomach acid means lost chloride. The kidney keeps bicarbonate until chloride returns. Normal salts do not rule it out: only 54% of 67 babies in one series had alkalosis. Steps: Johns Hopkins All Children's Hospital, March 2026.</p>
      </details>
    </Frame>
  );
}

/* ───────────── 3a. hip films ───────────── */
type HipKind = 'normal' | 'scfe' | 'perthes';
function HipSide({ kind, slip, frog, klein, flip }: { kind: HipKind; slip: number; frog: boolean; klein: boolean; flip: boolean }) {
  const u = frog ? [0.985, -0.17] : [0.749, -0.662]; const n = [u[1], -u[0]]; // n points up and out, along the top of the neck
  const cx = 100, cy = 84, hw = 15; const s = kind === 'scfe' ? slip * (frog ? 1.35 : 1) : 0;
  const m = `translate(${cx} ${cy}) rotate(${((Math.atan2(u[1], u[0]) * 180) / Math.PI).toFixed(2)}) scale(1 -1)`; // local x along the neck, local y up and out
  const cap = kind === 'perthes' ? 'M2,-27 C12,-25 15,-13 14,0 C15,13 12,25 2,27Z' : 'M3,-25 A26,26 0 0 1 3,25Z';
  const K = (a: number) => `${(cx + u[0] * a + n[0] * hw).toFixed(1)},${(cy + u[1] * a + n[1] * hw).toFixed(1)}`;
  return (
    <g transform={flip ? 'translate(340 0) scale(-1 1)' : undefined}>
      <path d={frog ? 'M36,74 C14,84 -6,108 -20,140 L6,154 C16,128 34,112 58,104Z' : 'M34,110 C26,120 26,132 34,146 C38,170 40,190 42,214 H70 C68,186 66,166 72,148 L64,126Z'} fill="#aeb8c1" fillOpacity={0.55} stroke="#f2f5f8" strokeWidth={1.8} />
      <g transform={m}>
        <path d={`M1,-${hw + 5} C-10,-${hw} -34,-${hw} -58,-22 L-62,20 C-40,${hw + 1} -14,${hw} 1,${hw + 5}Z`} fill="#aeb8c1" fillOpacity={0.6} stroke="#f2f5f8" strokeWidth={1.8} />
        <g transform={`translate(${s * 0.12} ${-s})`}><path d={cap} fill="#cfd7de" fillOpacity={0.8} stroke="#f2f5f8" strokeWidth={1.8} />{kind === 'perthes' && <><path d="M5,-14 L12,-9 M4,3 L13,5 M6,15 L11,18" stroke="#0a0d10" strokeWidth={2.6} /><path d="M7,-4 l4,2 l-3,3Z M8,10 l4,-1 l-2,4Z" fill="#fff" /></>}</g>
      </g>
      <path d="M84,46 C108,44 128,62 132,92 C132,104 128,112 122,118" fill="none" stroke="#f2f5f8" strokeWidth={3} opacity={0.9} />
      <path d="M78,46 C70,22 88,4 124,6 C142,10 150,30 150,60 L150,112 C146,130 130,132 122,118 C130,100 128,60 84,46Z" fill="#aeb8c1" fillOpacity={0.36} stroke="#dfe5ea" strokeWidth={1.3} />
      <path d="M134,128 C130,142 134,154 148,158 L150,146 C144,142 142,136 144,130Z" fill="#aeb8c1" fillOpacity={0.4} stroke="#dfe5ea" strokeWidth={1.2} />
      {klein && <path d={`M${K(-58)} L${K(42)}`} stroke="#ffd166" strokeWidth={2} strokeDasharray="6 3" />}
    </g>
  );
}
/** Pelvis film seen from the front: the patient's right hip is on the left. */
function HipFilm({ kind, side, slip = 0, frog = false, klein = false }: { kind: HipKind; side: 'left' | 'right'; slip?: number; frog?: boolean; klein?: boolean }) {
  const T = kind === 'normal' ? 'both hips normal' : `${kind === 'scfe' ? 'slipped epiphysis' : 'flattened, broken-up femoral head'}, ${side} hip`;
  return (
    <XrayFrame w={340} h={218} title={`Generated ${frog ? 'frog-leg' : 'front'} pelvis film: ${T}`} className="h-auto w-full">
      <Soft d="M0,40 C40,0 300,0 340,40 V218 H0Z" k={0.24} />
      <path d="M150,10 H190 L184,80 C178,96 162,96 156,80Z" fill="#aeb8c1" opacity={0.42} />
      <HipSide kind={side === 'right' ? kind : 'normal'} slip={slip} frog={frog} klein={klein} flip={false} />
      <HipSide kind={side === 'left' ? kind : 'normal'} slip={slip} frog={frog} klein={klein} flip />
    </XrayFrame>
  );
}

/* ───────────── 3b. Kocher ───────────── */
function HipRule() {
  const [on, setOn] = useState([true, true, false, false]); const [crp, setCrp] = useState(3); const [abx, setAbx] = useState(false); const [eff, setEff] = useState(7);
  const n = on.filter(Boolean).length; const five = n + (crp > 2 ? 1 : 0); const caird = five === 3 ? 83 : five === 4 ? 93 : five === 5 ? 98 : null;
  const items = ['Fever (history, or 38.5 °C / 101.3 °F and up)', 'Will not bear weight', 'ESR 40 mm/h or more', 'White count over 12 x10⁹/L'];
  const bars: { l: string; v: number | null; c: string }[] = [{ l: 'Boston 1999 (first study)', v: KOCHER_1999[n], c: VIOLET }, { l: 'St. Louis 2004', v: n === 4 ? KOCHER_2004_FOUR : null, c: BLUE }, { l: 'Prospective 2026, all joints', v: KOCHER_2026[n], c: AMBER }];
  const seven = crp >= 2 && eff >= 7;
  const go = n >= 2 || crp > 2;
  return (
    <Frame id="hip-rule" title="Septic hip or synovitis: how sure does the score make you?" sub="Same child, same score, three cohorts." src={['pd-kocher', 'pd-luhmann', 'pd-caird', 'pd-kocher26', 'pd-lowscore', 'pd-crpus']}>
      <Presets items={[{ l: 'Cold last week, hobbles', v: [0, 0, 0, 0, 0.8] }, { l: 'Fever, will not stand', v: [1, 1, 0, 0, 5] }, { l: 'All four', v: [1, 1, 1, 1, 12] }]} onPick={(v) => { setOn(v.slice(0, 4).map(Boolean)); setCrp(v[4]); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          {items.map((t, i) => <Toggle key={t} label={t} on={on[i]} onChange={(v) => setOn(on.map((o, k) => (k === i ? v : o)))} />)}
          <Slider label="CRP" value={crp} min={0} max={20} step={0.2} unit=" mg/dL" onChange={setCrp} hint={`${round(crp * 10)} mg/L. Over 2.0 mg/dL counts as the fifth point.`} />
          <Slider label="Fluid on ultrasound" value={eff} min={0} max={14} unit=" mm" onChange={setEff} />
          <Toggle label="Already had antibiotics" on={abx} onChange={setAbx} />
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 340 150" className="h-auto w-full" role="img" aria-label={`Chance of a septic hip with ${n} of 4 criteria in three studies`}>
            <title>{`Chance of a septic hip with ${n} of 4 criteria in three studies`}</title>
            {bars.map((b, i) => <g key={b.l} transform={`translate(0 ${i * 46})`}><text x={8} y={14} fontSize={12} fill="currentColor">{b.l}</text><rect x={8} y={20} width={270} height={15} rx={4} fill="currentColor" opacity={0.1} />{b.v !== null && <rect x={8} y={20} width={Math.max(2, b.v * 2.7)} height={15} rx={4} fill={b.c} />}<text x={334} y={32} fontSize={13} fontWeight={700} textAnchor="end" fill="currentColor">{b.v === null ? 'n/a' : b.v < 1 ? '<0.2%' : `${b.v}%`}</text></g>)}
          </svg>
          {caird !== null && <p className="text-sm">With CRP: <b>{five} of 5</b>, {caird}% in Philadelphia 2006 (48 children, every one already worrying enough to be tapped).</p>}
          <Verdict tone={abx && !go ? 'warn' : go ? 'stop' : n === 1 ? 'warn' : 'ok'} title={go ? 'Ultrasound now, tap if there is fluid, call orthopedics' : abx ? 'The score is blind after antibiotics' : n === 1 ? 'Ultrasound, then watch closely' : 'Synovitis likely: ibuprofen, recheck in a day or two'}>
            {go ? 'Blood culture first. If the child looks ill, give antibiotics without waiting for the tap. The score cannot tell joint from bone: ask for MRI when it is 2 or more or the pain is over 3 days old.' : abx ? 'In a 2026 series of 35 children with pus in the hip but normal blood tests, 32 scored 0 or 1; most had been given antibiotics before. Go by the exam and the scan.' : n === 1 ? 'A new fever or a child who stops standing changes the answer the same day.' : 'In the 2026 hip group no child with zero criteria had an infected joint or bone. Still give a date for the recheck.'}
          </Verdict>
          <p className="text-xs text-muted-foreground">{seven ? 'CRP 2 mg/dL or more with fluid 7 mm or more: specificity 97%, sensitivity 71% in 101 children.' : 'CRP under 2 or fluid under 7 mm does not rule it out: the pair misses 3 in 10.'}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3c. limp by age and generated child ───────────── */
const LAGES = [6, 9, 12, 18, 24, 36, 48, 60, 72, 84, 96, 108, 120, 132, 144, 156, 168, 180, 192, 204];
const DX_NAME: Record<LimpDx, string> = { synovitis: 'Transient synovitis', septic: 'Septic hip', scfe: 'Slipped growth plate', perthes: 'Perthes disease', toddler: 'Toddler fracture', leukemia: 'Leukemia' };
const DX_NEXT: Record<LimpDx, string> = {
  synovitis: 'Low temperature, takes steps, low CRP. Ibuprofen 10 mg/kg three times a day cut the median from 4.5 to 2 days. See again in 24 to 48 hours, at once if fever comes.',
  septic: 'Blood culture, ultrasound, tap and washout today. Cefazolin 50 mg/kg IV every 8 hours (max 2 g a dose); add vancomycin 15 mg/kg if the child looks ill or MRSA is likely. Cartilage damage can start within 12 hours.',
  scfe: 'Off the leg now: wheelchair, no more steps. Orthopedics today, one screw through the plate. Never try to push it back. Look at the other hip as well.',
  perthes: 'The bone lost its blood supply weeks ago. No emergency: stop running and jumping, pain relief, pediatric orthopedics within days.',
  toddler: 'A faint spiral line, or none at all: healing bone shows in 2 to 3 weeks. Boot or splint and a recheck. Ask how it happened, and look at the skin.',
  leukemia: 'Two low lines and night pain. Smear, uric acid, potassium, chest film, and the oncologist today. No steroid.',
};
function LimpAges() {
  const [mode, setMode] = useState<'ages' | 'kid'>('kid'); const [i, setI] = useState(7); const [sel, setSel] = useState('synovitis'); const [frog, setFrog] = useState(false); const [klein, setKlein] = useState(false);
  const q = useQuiz<LimpDx>(4); const k = useMemo(() => limpKid(q.seed), [q.seed]);
  const m = LAGES[Math.min(i, LAGES.length - 1)]; const list = rankCauses(LIMP, m).slice(0, 7); const cur: Cause | undefined = list.find((x) => x.c.id === sel)?.c ?? list[0]?.c;
  const kind: HipKind = k.dx === 'scfe' ? 'scfe' : k.dx === 'perthes' ? 'perthes' : 'normal'; const s = k.slip * 0.8; const w = kleinWidth(26, 15, s);
  return (
    <Frame id="limp-ages" title="The limping child" sub="Age narrows the list. Then exam, film, and one next step." src={['pd-limp', 'pd-scfe', 'pd-klein', 'pd-perthes', 'pd-ibu', 'pd-sa-tch']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'kid', l: 'Meet a child' }, { v: 'ages', l: 'Causes by age' }]} />
      {mode === 'ages' ? (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-3">
            <Slider label="Age" value={i} min={0} max={LAGES.length - 1} onChange={setI} hint={`${ageText(m)} old. Bar length is a teaching weight.`} />
            <ul className="space-y-1">{list.map(({ c, k: kk }) => <li key={c.id}><button type="button" aria-pressed={cur?.id === c.id} onClick={() => setSel(c.id)} className={cn('w-full rounded-lg border px-2 py-1.5 text-left', cur?.id === c.id ? 'border-primary bg-primary/10' : 'hover:bg-muted')}><span className="flex justify-between gap-2 text-sm"><span className="font-medium">{c.name}</span><span className="shrink-0 text-xs font-semibold" style={{ color: DCOL[c.danger] }}>{DANGER[c.danger]}</span></span><span className="mt-1 block h-1.5 rounded-full" style={{ width: `${Math.max(4, kk * 100)}%`, background: DCOL[c.danger] }} /></button></li>)}</ul>
          </div>
          {cur && <div className="min-w-0 rounded-xl border p-3"><div className="font-semibold">{cur.name}</div>{(cur.id === 'scfe' || cur.id === 'perthes') && <div className="my-2"><HipFilm kind={cur.id === 'scfe' ? 'scfe' : 'perthes'} side="left" slip={12} klein={cur.id === 'scfe'} /></div>}<p className="mt-1 text-sm">{cur.clue}</p><p className="mt-1 text-sm"><b>Next:</b> {cur.next} {cur.link && <Go id={cur.link}>Open the topic</Go>}</p></div>}
        </div>
      ) : (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="min-w-0 space-y-3">
            {k.dx === 'toddler' ? (
              <XrayFrame w={200} h={230} title="Generated shin film of a toddler" marker={k.side === 'left' ? 'L' : 'R'} className="mx-auto h-auto w-full max-w-[250px]">
                <Soft d="M56,0 C44,60 52,150 66,230 H140 C152,150 156,60 146,0Z" k={0.3} />
                <Cortex d="M70,0 H132 C138,14 128,22 100,24 C74,22 64,14 70,0Z" o={0.7} />
                <LongBone shape={{ len: 172, shaft: 11, prox: 25, dist: 17, capP: 4, capD: 4 }} x={104} y={32} fx={{ kind: 'spiral', at: 0.62, shift: 1, gap: 1.2, angle: 0 }} />
                <LongBone shape={{ len: 164, shaft: 4, prox: 7, dist: 7 }} x={68} y={42} />
              </XrayFrame>
            ) : <HipFilm kind={kind} side={k.side} slip={s} frog={frog} klein={klein} />}
            {k.dx !== 'toddler' && <div className="flex flex-wrap gap-1.5"><Chip on={frog} onClick={() => setFrog(!frog)}>Frog view</Chip><Chip on={klein} onClick={() => setKlein(!klein)}>Klein line</Chip></div>}
            {klein && k.dx !== 'toddler' && <p className="text-sm text-muted-foreground" aria-live="polite">A line along the top of the neck should cut off a slice of the head. {kind === 'scfe' && !frog ? (w > 0 ? 'Here it still cuts a thin slice, thinner than on the other side: the classic sign reads normal although the head has slipped.' : 'Here it cuts nothing on one side: slipped.') : 'Compare the two sides.'} The classic sign finds only 40% of slips; a slice 2 mm thinner than the other side finds 79%.</p>}
          </div>
          <div className="min-w-0 space-y-3">
            <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{ageText(k.age)} old {k.who}.</b> {k.story}<ul className="mt-1.5 space-y-0.5"><li><b>Temperature:</b> {k.tempC.toFixed(1)} °C ({round(k.tempC * 1.8 + 32, 1)} °F)</li><li><b>Gait:</b> {k.walk}</li><li><b>Exam:</b> {k.exam}</li><li><b>Blood:</b> {k.labs}</li></ul></div>
            <Guess q={q} right={k.dx} ask="Your diagnosis?" options={(Object.keys(DX_NAME) as LimpDx[]).map((v) => ({ v, l: DX_NAME[v] }))} />
            {q.guess && <><Verdict tone={k.dx === 'septic' || k.dx === 'scfe' || k.dx === 'leukemia' ? 'stop' : 'info'} title={DX_NAME[k.dx]}>{DX_NEXT[k.dx]}{k.dx === 'scfe' && !k.stable && ' This one is unstable (cannot walk even with crutches): the head dies in 20 to 50%.'}</Verdict><Button onClick={() => { q.next(); setFrog(false); setKlein(false); }}><Shuffle className="h-4 w-4" /> Next child</Button></>}
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 3d. hip ultrasound ───────────── */
function HipSector({ mm, title, press = 0 }: { mm: number; title: string; press?: number }) {
  const k = 7.4; const g = Math.max(1.2, mm * (1 - 0.6 * press)) * k; const bulge = mm > 5 ? 1 : 0;
  return (
    <Sector probe="linear" depthCm={3} title={title} background="mid" overlay={
      <g fontSize={10} fill="#ffd166"><path d={`M190,${156 - g} V156`} stroke="#ffd166" strokeWidth={1.6} /><path d={`M185,${156 - g} h10 M185,156 h10`} stroke="#ffd166" strokeWidth={1.6} /><text x={48} y={228}>head</text><text x={236} y={228} textAnchor="end">neck</text></g>}>
      <Echo d={`M40,14 H260 V${70 - bulge * 8} C200,${84 - bulge * 14} 120,60 40,62Z`} level="dark" o={0.8} />
      <Echo d={`M44,${134 - g * 0.35} C80,${96 - g * 0.3} 120,${112 - g * 0.6} 150,${148 - g - bulge * 3} C190,${152 - g - bulge * 9} 226,${160 - g * 0.8} 262,176 L262,182 C220,168 180,154 148,150 C130,120 80,108 44,140Z`} level="anechoic" />
      <EchoLine d={`M44,${132 - g * 0.35} C80,${94 - g * 0.3} 120,${110 - g * 0.6} 150,${146 - g - bulge * 3} C190,${150 - g - bulge * 9} 226,${158 - g * 0.8} 262,174`} w={2.4} />
      <Echo d="M40,150 C70,106 124,108 146,150 L150,240 H40Z" level="dark" /><path d="M46,146 C74,108 122,110 144,148" fill="none" stroke="#f4f6f8" strokeWidth={3.4} /><path d="M148,150 C184,156 222,168 262,184" fill="none" stroke="#f4f6f8" strokeWidth={3.8} />
      <path d="M40,156 C74,118 122,120 146,154 C186,162 224,174 262,190 V240 H40Z" fill="#050607" opacity={0.86} />
    </Sector>
  );
}
function HipProbe() {
  const [mode, setMode] = useState<'set' | 'quiz'>('set'); const [a, setA] = useState(8); const [b, setB] = useState(3); const [press, setPress] = useState(0); const q = useQuiz<'yes' | 'no'>(1);
  const g = useMemo(() => { const R = rng(q.seed * 19 + 2); const o = round(2 + R() * 2.4, 1); const t = R(); return { b: o, a: round(t < 0.4 ? o + R() * 1.6 : t < 0.65 ? Math.min(4.9, o + 2.2 + R() * 0.4) : 5.6 + R() * 5, 1) }; }, [q.seed]);
  const A = mode === 'set' ? a : g.a, B = mode === 'set' ? b : g.b; const yes = effusion(A, B); const shown = mode === 'set' ? round(A * (1 - 0.6 * press), 1) : A;
  return (
    <Frame id="hip-probe" title="Fluid in the hip: 5 mm, or 2 mm more than the other side" sub="Probe along the femoral neck, child on the back. Measure from bone to the outer capsule." src={['pd-hipus', 'pd-crpus', 'pd-limp']}>
      <Segmented value={mode} onChange={setMode} options={[{ v: 'set', l: 'Fill the joint' }, { v: 'quiz', l: 'Measure and decide' }]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="min-w-0"><div className="mb-1 text-sm font-semibold">Sore hip: {mode === 'set' ? shown : A} mm</div><HipSector mm={A} press={mode === 'set' ? press : 0} title={`Generated hip scan, sore side, ${A} mm`} /></div>
        <div className="min-w-0"><div className="mb-1 text-sm font-semibold">Other hip: {B} mm</div><HipSector mm={B} title={`Generated hip scan, other side, ${B} mm`} /></div>
      </div>
      <div className="mt-3 space-y-3">
        {mode === 'set' ? <div className="grid gap-3 sm:grid-cols-3"><Slider label="Sore hip" value={a} min={1} max={13} step={0.5} unit=" mm" onChange={setA} /><Slider label="Other hip" value={b} min={1} max={9} step={0.5} unit=" mm" onChange={setB} /><Slider label="Push on the probe" value={press} min={0} max={1} step={0.1} onChange={setPress} hint="Pressing squeezes the fluid away" /></div>
          : <Guess q={q} right={yes ? 'yes' : 'no'} ask="Is there an effusion?" options={[{ v: 'yes', l: 'Yes, fluid' }, { v: 'no', l: 'No' }]} />}
        {(mode === 'set' || q.guess) && <Verdict tone={yes ? 'warn' : 'ok'} title={yes ? `Effusion: ${A > 5 ? `${A} mm is over 5 mm` : `${round(A - B, 1)} mm more than the other side`}` : 'No effusion by either rule'}>{yes ? 'Fluid says that the joint is irritated, not why. Synovitis has it too. Fever, weight bearing and CRP decide who gets the needle; 7 mm or more with a CRP of 20 mg/L or more makes sepsis likely.' : 'In the first 24 hours and under 1 year a normal scan can be wrong. Still sore? Think of bone, spine, muscle and belly, and of an MRI.'}{mode === 'set' && yes && shown <= 5 && A > 5 && ' On your screen it now measures under 5 mm: lift the probe a little.'}</Verdict>}
        {mode === 'quiz' && q.guess && <Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next child</Button>}
      </div>
    </Frame>
  );
}

/* ───────────── 4a. crying search ───────────── */
const PLACES: { id: string; l: string; body?: string; ok: string }[] = [
  { id: 'scalp', l: 'Head and fontanelle', body: 'scalp', ok: 'Fontanelle soft and flat, no swelling' }, { id: 'eyes', l: 'Eyes, with fluorescein', body: 'midface', ok: 'No dye uptake, both red reflexes' }, { id: 'ears', l: 'Ears', body: 'cheeks', ok: 'Drums pearly, move well' }, { id: 'mouth', l: 'Mouth and gums', body: 'chin', ok: 'Pink, no ulcers, frenulum whole' },
  { id: 'chest', l: 'Heart, lungs, ribs', body: 'chest', ok: 'Rate 140, no murmur, equal femoral pulses, ribs smooth' }, { id: 'belly', l: 'Belly', body: 'abdomen', ok: 'Soft, no lump' }, { id: 'groin', l: 'Open the diaper', body: 'groin', ok: 'No lump, no rash, skin whole' }, { id: 'arms', l: 'Arms, collar bones, fingers', body: 'armF', ok: 'Moves both arms, all fingers pink' }, { id: 'thigh', l: 'Legs, joint by joint', body: 'thighF', ok: 'Both legs kick, no sore spot' }, { id: 'toes', l: 'Every toe', body: 'foot', ok: 'Ten pink toes' }, { id: 'back', l: 'Back and buttocks', body: 'upperBack', ok: 'Skin clear' }, { id: 'urine', l: 'Urine test', ok: 'No white cells, no nitrite' },
];
const HIDDEN: { at: string; found: string; dx: string; do: string }[] = [
  { at: 'toes', found: 'Fourth toe red and swollen, with a deep groove', dx: 'Hair tourniquet', do: 'Look with a lens. Hair-removing cream first, up to two tries; cut or unwind it at once if the toe is dusky, the skin is broken or it is near a mucous membrane. Toes are 80% of finger and toe cases, median age 4 months.' },
  { at: 'eyes', found: 'A thin line on the cornea glows green', dx: 'Corneal scratch', do: 'Look under the lid. Antibiotic ointment, trim the nails, recheck in a day. A scratch is common in well babies: keep looking for a second cause.' },
  { at: 'groin', found: 'Firm, tender lump in the groin fold', dx: 'Stuck hernia', do: 'Pain relief, gentle steady pressure to reduce it, surgeon today. Green vomit or red skin: straight to surgery.' },
  { at: 'ears', found: 'Right drum red, bulging, does not move', dx: 'Ear infection', do: 'Pain relief and antibiotics at this age. Do not blame an ear that is only pink from crying.' },
  { at: 'thigh', found: 'Left thigh swollen; screams when it is moved', dx: 'Fracture of the femur', do: 'Splint, pain relief, film. A baby who cannot walk needs a full look for other injuries, a skeletal survey and a report.' },
  { at: 'belly', found: 'Between screams the baby goes pale and limp; a sausage-shaped lump on the right', dx: 'Intussusception', do: 'Ultrasound now, then air enema.' },
  { at: 'mouth', found: 'Torn upper frenulum, dried blood', dx: 'Mouth injury in a baby who cannot fall', do: 'A sentinel injury. Undress fully, skeletal survey, head imaging, report.' },
  { at: 'chest', found: 'Rate 270 and fixed, sweaty, liver low', dx: 'Supraventricular tachycardia', do: 'Monitor, 12 leads, ice to the face, then adenosine. See Fast rhythms.' },
  { at: 'urine', found: 'White cells and nitrite', dx: 'Urine infection', do: 'Send the culture. In the largest emergency series it was the most common serious cause: 3 of 12, and the only one that tests found without a clue on exam.' },
  { at: 'scalp', found: 'Fontanelle full and tense; soft swelling over one ear', dx: 'Head injury or meningitis', do: 'Head CT now, then cultures and antibiotics if there is fever. No lumbar puncture before the scan.' },
  { at: 'arms', found: 'One arm does not move; lump on the collar bone', dx: 'Broken clavicle', do: 'Film. In the first two weeks it is usually from birth. Later, ask how.' },
  { at: 'none', found: '', dx: 'Nothing found', do: 'Crying since 2 weeks of age, evenings, thriving, normal exam and urine: colic. Say that you looked everywhere, feed in the department, make a plan for the bad hour, and give a date.' },
];
function CryingSearch() {
  const [seed, setSeed] = useState(1); const [seen, setSeen] = useState<string[]>([]); const [quit, setQuit] = useState(false); const [stat, setStat] = useState({ n: 0, ok: 0 });
  const h = HIDDEN[Math.floor(rng(seed * 23 + 9)() * HIDDEN.length) % HIDDEN.length]; const found = seen.includes(h.at); const over = found || quit;
  const look = (id: string) => { if (over || seen.includes(id)) return; setSeen([...seen, id]); if (id === h.at) setStat({ n: stat.n + 1, ok: stat.ok + 1 }); };
  const marks = Object.fromEntries(PLACES.filter((p) => p.body && seen.includes(p.id)).map((p) => [p.body as string, p.id === h.at ? 1 : 0.35]));
  const last = PLACES.find((p) => p.id === seen[seen.length - 1]);
  const giveUp = () => { setQuit(true); setStat({ n: stat.n + 1, ok: stat.ok + (h.at === 'none' && seen.length >= PLACES.length ? 1 : 0) }); };
  const ageDays = 21 + Math.floor(rng(seed + 500)() * 150);
  return (
    <Frame id="crying-search" title="The baby who will not stop crying" sub="Every baby hides one cause, or none. Take everything off and look, place by place." src={['pd-cryfreed', 'pd-hair', 'pd-sheets', 'pd-rome']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <BodyMap age="infant" title="Tap a place to examine it" marks={marks} hue="blue" chosen={[last?.body ?? '']} onPick={(r) => { const p = PLACES.find((x) => x.body === r) ?? (r === 'scalpB' ? PLACES[0] : ['lowerBack', 'buttocks', 'nape'].includes(r) ? PLACES.find((x) => x.id === 'back') : ['shin', 'knee', 'ankle', 'thighB', 'calf', 'popliteal'].includes(r) ? PLACES.find((x) => x.id === 'thigh') : r === 'sole' ? PLACES.find((x) => x.id === 'toes') : ['neck', 'axilla'].includes(r) ? PLACES.find((x) => x.id === 'chest') : r === 'forehead' ? PLACES[0] : PLACES.find((x) => x.id === 'arms')); if (p) look(p.id); }} />
          <ToneBar className="mt-2 justify-center" />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex items-baseline justify-between gap-2 text-sm"><span><b>{ageText(ageDays / 30.4)} old</b>, no fever, has cried for five hours.</span><span className="shrink-0 text-xs text-muted-foreground">{stat.ok} of {stat.n} solved</span></div>
          <div className="flex flex-wrap gap-1.5">{PLACES.map((p) => <Chip key={p.id} on={seen.includes(p.id)} disabled={over} onClick={() => look(p.id)}>{p.l}</Chip>)}</div>
          {!over && last && <p className="rounded-xl bg-muted/60 p-2 text-sm" aria-live="polite"><b>{last.l}:</b> {last.ok}.</p>}
          {!over && <Button variant="outline" onClick={giveUp}>{`Stop looking (${seen.length} of ${PLACES.length} done)`}</Button>}
          {over && <><Verdict tone={h.at === 'none' ? (seen.length >= PLACES.length ? 'ok' : 'warn') : found ? 'ok' : 'stop'} title={h.at === 'none' ? (seen.length >= PLACES.length ? 'You looked everywhere: no cause' : `No hidden cause, but ${PLACES.length - seen.length} places were never checked`) : `${found ? 'Found' : 'Missed'}: ${h.dx}`}>{h.found && `${h.found}. `}{h.do}</Verdict><Button onClick={() => { setSeed(seed + 1); setSeen([]); setQuit(false); }}><Shuffle className="h-4 w-4" /> Next baby</Button></>}
          <div className="grid grid-cols-3 gap-2"><Stat label="serious cause" value="5.1%" tone={RED} /><Stat label="history and exam gave the clue" value="66%" tone={GREEN} /><Stat label="tests alone" value="0.8%" /></div>
          <p className="text-xs text-muted-foreground">237 babies under 1 year without fever, Toronto. The mix in this game is not the real one.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4b. BRUE ───────────── */
function BruePath() {
  const [b, setB] = useState<BrueIn>({ ageDays: 90, ga: 39, cprPro: false, first: true, single: true, under1: true, concern: false, explained: false }); const [tab, setTab] = useState<'do' | 'dont'>('do');
  const why = brueReasons(b); const low = !why.length; const u = <K extends keyof BrueIn>(k: K, v: BrueIn[K]) => setB({ ...b, [k]: v });
  return (
    <Frame id="brue-path" title="BRUE: lower risk or not?" sub="A sudden spell under 1 year of age, brief, over, and unexplained after a careful history and exam." src={['pd-brue-aafp', 'pd-brue-aap', 'pd-tieder21', 'pd-brue26', 'pd-brue19']}>
      <Presets items={[{ l: 'Term, 3 months, 20 seconds', v: { ageDays: 90, ga: 39, cprPro: false, first: true, single: true, under1: true, concern: false, explained: false } }, { l: 'Born at 31 weeks', v: { ageDays: 100, ga: 31, cprPro: false, first: true, single: true, under1: true, concern: false, explained: false } }, { l: 'Third spell today', v: { ageDays: 120, ga: 40, cprPro: false, first: false, single: false, under1: true, concern: false, explained: false } }] as { l: string; v: BrueIn }[]} onPick={setB} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Age" value={b.ageDays} min={3} max={364} unit=" days" onChange={(v) => u('ageDays', v)} /><Slider label="Weeks at birth" value={b.ga} min={24} max={42} onChange={(v) => u('ga', v)} hint={`Weeks at birth plus age: ${round(pma(b.ga, b.ageDays), 1)} (45 or more needed)`} />
          <Toggle label="First event ever" on={b.first} onChange={(v) => u('first', v)} /><Toggle label="One event, not a cluster" on={b.single} onChange={(v) => u('single', v)} /><Toggle label="Lasted under 1 minute" on={b.under1} onChange={(v) => u('under1', v)} /><Toggle label="A health professional had to give CPR" on={b.cprPro} onChange={(v) => u('cprPro', v)} /><Toggle label="A worry in history or exam" hint="Bruise, murmur, sudden death in a young relative, poor growth, shifting story" on={b.concern} onChange={(v) => u('concern', v)} /><Toggle label="You found an explanation" hint="Choking on milk with reflux, fever, a cough illness, a seizure, breath holding" on={b.explained} onChange={(v) => u('explained', v)} />
        </div>
        <div className="min-w-0 space-y-3">
          {b.explained ? <Verdict tone="info" title="Not a BRUE">Treat what you found. The word is only for a spell without a cause. Stridor, cough, fever or a sick-looking baby also rule the label out.</Verdict>
            : <Verdict tone={low ? 'ok' : 'warn'} title={low ? 'Lower-risk BRUE' : 'Higher-risk BRUE'}>{low ? 'All conditions of the 2016 guideline are met. A short watch and a talk, not a work-up.' : <Bullets items={why} />}{!low && b.ageDays <= 60 && why.length <= 2 && <p className="mt-1">Age of 60 days or less did not raise the risk in the 2026 meta-analysis (difference -0.5%). The guideline still lists it.</p>}</Verdict>}
          <svg viewBox="0 0 340 118" className="h-auto w-full" role="img" aria-label="Of 100 babies with a BRUE about 6 have a serious cause"><title>{'Of 100 babies with a BRUE about 6 have a serious cause'}</title>
            {Array.from({ length: 100 }, (_, i) => <circle key={i} cx={14 + (i % 25) * 13} cy={14 + Math.floor(i / 25) * 14} r={4.6} fill={i < 6 ? RED : 'currentColor'} fillOpacity={i < 6 ? 1 : 0.22} stroke={i < 6 ? '#fff' : 'none'} strokeWidth={0.8} />)}
            <g fontSize={11} fill="currentColor"><text x={8} y={80}>6 of 100 have a serious cause (4.6 to 7.9)</text><text x={8} y={96}>Death within 3 months: about 1 in 1,850</text><text x={8} y={112}>Useful result: film 0.4%, ECG 0.2%, metabolic panel 0%</text></g>
          </svg>
          {!b.explained && (low ? <>
            <Segmented value={tab} onChange={setTab} options={[{ v: 'do', l: 'Do' }, { v: 'dont', l: 'Leave out' }]} />
            {tab === 'do' ? <Bullets items={['Teach the family what a BRUE is, and share the plan', 'Offer CPR training', 'Look for social risk and signs of abuse', 'You may watch with an oximeter for a few hours, take one ECG, test for pertussis']} /> : <Bullets items={['Blood count, cultures, lumbar puncture', 'Chest film, blood gas, echo, sleep study', 'Head scan, EEG, seizure drug', 'Reflux tests or acid drugs', 'Home monitor', 'Admission only to be on a monitor']} />}
          </> : <>
            <p className="text-sm font-semibold">Higher risk: look first for what cannot wait</p>
            <Bullets items={['Abuse: undress, whole skin, head size, talk to each caregiver', 'Feeding: watch a feed. Choking and poor swallowing are common', 'Heart: ECG with QT, family history', 'Infection: pertussis, RSV, urine by age', 'Airway or malformation: noisy breathing, odd face', 'Then, with less hurry: swallow study, airway look, epilepsy']} />
            <p className="text-xs text-muted-foreground">Real extra risk (2026): several events (+3.7%) and birth before term (+2.6%). Admission to watch and coach is common, but a panel of tests rarely explains the spell.</p>
          </>)}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4c. crying curve ───────────── */
function CryingCurve() {
  const [wk, setWk] = useState(5); const [min, setMin] = useState(200); const [flags, setFlags] = useState<string[]>([]);
  const all = ['Fever, or cold to the touch', 'Green vomit or blood in stool', 'Poor weight gain', 'Sudden start today, never like this before', 'Limp or hard to wake between cries', 'A bruise, or a limb that does not move', 'A parent who fears losing control'];
  const mean = cryMean(wk), sd = crySd(wk); const z = (min - mean) / sd; const high = z > 1.28; const late = wk >= 20;
  const W = Array.from({ length: 25 }, (_, i) => 1 + i * 0.5);
  return (
    <Frame id="crying-curve" title="How much crying is normal?" sub="Diaries of 8,690 babies. Set the age and the hours; then ask the questions that matter more." src={['pd-wolke', 'pd-rome', 'pd-cryfreed']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Plot h={220} x={[1, 13]} y={[0, 360]} xTicks={[1, 3, 6, 9, 12]} yTicks={[0, 60, 120, 180, 240, 300, 360]} xLabel="weeks of age" yLabel="minutes a day" title="Mean crying and fussing by week with the top tenth marked">
            {(sx, sy) => <><path d={`${pathOf(W.map((w) => [w, cryMean(w) + 1.28 * crySd(w)]), sx, sy)} ${[...W].reverse().map((w) => `L${sx(w).toFixed(1)},${sy(Math.max(0, cryMean(w) - crySd(w))).toFixed(1)}`).join(' ')}Z`} fill={BLUE} opacity={0.16} /><path d={pathOf(W.map((w) => [w, cryMean(w)]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.6} /><line x1={sx(1)} x2={sx(13)} y1={sy(180)} y2={sy(180)} stroke={AMBER} strokeDasharray="5 4" /><text x={sx(12.9)} y={sy(180) - 5} fontSize={10} textAnchor="end" fill={AMBER}>3 hours (Wessel)</text><text x={sx(1.3)} y={sy(138)} fontSize={10.5} fill={BLUE}>mean</text><circle cx={sx(clamp(wk, 1, 13))} cy={sy(clamp(min, 0, 355))} r={6.5} fill={high ? RED : GREEN} stroke="#fff" strokeWidth={1.5} /></>}
          </Plot>
          <Slider label="Age" value={wk} min={1} max={24} unit=" weeks" onChange={setWk} /><Slider label="Crying and fussing in 24 hours" value={min} min={0} max={480} step={10} unit=" min" onChange={setMin} hint={`${Math.floor(min / 60)} h ${min % 60} min`} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="text-sm font-medium">Any of these?</div>
          <div className="flex flex-wrap gap-1.5">{all.map((f) => <Chip key={f} on={flags.includes(f)} onClick={() => setFlags(flags.includes(f) ? flags.filter((x) => x !== f) : [...flags, f])}>{f}</Chip>)}</div>
          <Verdict tone={flags.length ? 'stop' : late ? 'warn' : high ? 'warn' : 'ok'} title={flags.length ? 'Not colic today' : late ? 'Too old for new colic' : high ? 'In the top tenth for age' : 'Within the usual range'}>
            {flags.includes(all[6]) ? 'Stay with this first. Thank them for saying it. Baby in the crib, door closed, walk away for ten minutes is safe. Do not send them home tonight without another adult and a plan. ' : ''}
            {flags.length && !(flags.length === 1 && flags[0] === all[6]) ? 'A red flag beats any curve: full search, urine, and tests led by what you find.' : !flags.length && late ? 'Colic starts and stops before 5 months. Look for ear, tooth, gut and bone.' : !flags.length ? (high ? 'If the baby thrives, has no fever and the exam is clean, this fits colic by Rome IV: long spells before 5 months, no cause, nothing stops them.' : 'Tell the parents the number: about 2 hours a day is the mean in the first 6 weeks, about 1 hour by 10 to 12 weeks.') : ''}
          </Verdict>
          <p className="text-sm text-muted-foreground">The famous peak at 6 weeks did not hold up across 28 diary studies: crying is flat for 6 weeks, then falls. Colic by the 3-hour rule drops from 17 to 25% in the first 6 weeks to 0.6% at 10 to 12 weeks.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5a. TEN-4-FACESp ───────────── */
const EXTRAS = ['ear', 'frenulum', 'angle of the jaw', 'eyelid', 'white of the eye (subconjunctiva)'];
const MOBILE = { still: { l: 'Not rolling or crawling', p: 0.6, t: 'under 6 months' }, cruise: { l: 'Cruises along furniture', p: 17.8, t: 'cruisers' }, walk: { l: 'Walks', p: 51.9, t: 'walkers' } };
function Ten4Map() {
  const [age, setAge] = useState(4); const [mob, setMob] = useState<keyof typeof MOBILE>('still'); const [reg, setReg] = useState<string[]>(['cheeks']); const [ex, setEx] = useState<string[]>([]); const [pat, setPat] = useState(false); const [prev, setPrev] = useState(19); const [game, setGame] = useState(false);
  const r = ten4(age, reg, ex, pat); const p = ppv(0.956, 0.871, prev / 100); const tog = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
  const real = clamp(Math.round(prev * 0.956), 0, 100), falseP = Math.round((100 - prev) * 0.129);
  const ageKind: Age = age < 12 ? 'infant' : 'child';
  const deal = () => { const R = rng(Math.floor(age * 31 + reg.length * 7 + prev * 3 + ex.length * 13 + 1)); const a = Math.floor(R() * 46) + 1; const sites = ['shin', 'knee', 'forehead', 'cheeks', 'chest', 'buttocks', 'elbow', 'lowerBack', 'neck', 'shin']; const n = 1 + Math.floor(R() * 2); setAge(a); setMob(a < 9 ? 'still' : a < 13 ? 'cruise' : 'walk'); setReg([...new Set(Array.from({ length: n }, () => sites[Math.floor(R() * sites.length)]))]); setEx(R() < 0.25 ? [EXTRAS[Math.floor(R() * EXTRAS.length)]] : []); setPat(R() < 0.12); setGame(true); };
  return (
    <Frame id="ten4-map" title="Which bruise needs a second look? TEN-4-FACESp" sub="Tap the body to place a bruise. For children under 4 years who have a bruise." src={['pd-ten4', 'pd-sugar', 'pd-sheets', 'pd-jama25']}>
      <Presets items={[{ l: 'Baby, one cheek', v: 0 }, { l: 'Toddler, shins', v: 1 }, { l: 'Toddler, ear and back', v: 2 }]} onPick={(v) => { setGame(false); setEx(v === 2 ? ['ear'] : []); setPat(false); setAge(v === 0 ? 4 : 26); setMob(v === 0 ? 'still' : 'walk'); setReg(v === 0 ? ['cheeks'] : v === 1 ? ['shin', 'knee'] : ['upperBack']); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <BodyMap age={ageKind} marks={Object.fromEntries(reg.map((x) => [x, 0.9]))} hue="violet" title="Place the bruises" onPick={(id) => { setGame(false); setReg(tog(reg, id)); }} chosen={reg} />
          <ToneBar className="mt-2 justify-center" />
          <p className="mt-2 text-center text-xs text-muted-foreground">On dark skin a bruise can look only darker or purple-black. Use good light, look from the side, press for soreness.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={age} min={0} max={60} unit=" months" onChange={(v) => { setGame(false); setAge(v); }} />
          <Segmented label="What the child can do" value={mob} onChange={setMob} options={(Object.keys(MOBILE) as (keyof typeof MOBILE)[]).map((v) => ({ v, l: MOBILE[v].l }))} />
          <div><div className="mb-1 text-sm font-medium">Places the map does not show</div><div className="flex flex-wrap gap-1.5">{EXTRAS.map((x) => <Chip key={x} on={ex.includes(x)} onClick={() => { setGame(false); setEx(tog(ex, x)); }}>{x}</Chip>)}<Chip on={pat} onClick={() => { setGame(false); setPat(!pat); }}>any pattern (lines, loop, hand, bite)</Chip></div></div>
          {!r.applies ? <Verdict tone="info" title="The rule was built for children under 4 years">From 4 years on, go by the site, the pattern and the story, and talk with the child alone.</Verdict>
            : !r.bruised ? <Verdict tone="info" title="No bruise placed">The rule says nothing about a child without a bruise.</Verdict>
              : <Verdict tone={r.fired ? 'stop' : 'ok'} title={r.fired ? 'Rule positive: evaluate further' : 'Rule negative'}>{r.fired ? <>Because of: {r.why.join(', ')}.</> : <>{reg.map((x) => REGION_NAME[x]).join(', ')}: usual places for a child who runs and falls. The rule misses 4 to 5 in 100 abused children, so an odd story still counts.</>}</Verdict>}
          {reg.some((x) => TEN_REGIONS[x]) && r.applies && age >= 5 && <p className="text-xs text-muted-foreground">T is torso, E ear, N neck. FACES is frenulum, angle of jaw, cheek, eyelid, subconjunctiva. The small p is pattern. The 4 is 4 months (up to 4.99) and 4 years.</p>}
          <p className="text-sm">In healthy children at check-ups, <b>{MOBILE[mob].p}%</b> of those {mob === 'still' ? 'under 6 months' : `who are ${MOBILE[mob].t}`} had any bruise.{mob === 'still' && age >= 5 && ' Of all babies not yet cruising, 2.2%.'}</p>
          <Button variant="outline" onClick={deal}><Shuffle className="h-4 w-4" /> {game ? 'Deal another child' : 'Deal a child'}</Button>
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">What a positive rule means depends on who walks in</div>
        <Slider label="Abuse among bruised children under 4 seen in your department" value={prev} min={1} max={40} unit="%" onChange={setPrev} hint="19% in the study hospitals" />
        <svg viewBox="0 0 340 92" className="mt-2 h-auto w-full" role="img" aria-label={`Of 100 bruised children, ${real} true and ${falseP} false alarms`}><title>{`Of 100 bruised children, ${real} true and ${falseP} false alarms`}</title>
          {Array.from({ length: 100 }, (_, i) => { const k = i < real ? 0 : i < real + falseP ? 1 : 2; return k === 1 ? <rect key={i} x={9.5 + (i % 25) * 13} y={9.5 + Math.floor(i / 25) * 14} width={9} height={9} fill={AMBER} /> : <circle key={i} cx={14 + (i % 25) * 13} cy={14 + Math.floor(i / 25) * 14} r={4.8} fill={k === 0 ? RED : 'currentColor'} fillOpacity={k === 2 ? 0.2 : 1} />; })}
          <g fontSize={10.5} fill="currentColor"><circle cx={14} cy={80} r={4.5} fill={RED} /><text x={22} y={84}>{`true alarm ${real}`}</text><rect x={116} y={76} width={9} height={9} fill={AMBER} /><text x={129} y={84}>{`false alarm ${falseP}`}</text><text x={226} y={84}>rest: rule negative</text></g>
        </svg>
        <p className="text-sm" aria-live="polite">Sensitivity 95.6% (93.0 to 97.3), specificity 87.1% (85.4 to 88.6). Here a positive rule is right in <b>{Math.round(p * 100)}%</b>. It opens an evaluation. It is not a verdict on a family.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 5b. fits or not ───────────── */
function InjuryPicture({ i, show }: { i: number; show: boolean }) {
  const f = FITS[i]; const t = `Generated picture of the injury: ${f.injury}`;
  const tone = undefined;
  if (/tibia|femur/.test(f.injury) && !/corner/.test(f.injury)) return <XrayFrame w={180} h={170} title={t} marker="" className="mx-auto h-auto w-full max-w-[210px]"><Soft d="M46,0 C40,60 50,120 58,170 H124 C132,120 140,60 134,0Z" k={0.3} /><LongBone shape={{ len: 138, shaft: /femur/.test(f.injury) ? 10 : 9, prox: 20, dist: 17, capP: 4, capD: 5 }} x={90} y={14} fx={{ kind: 'spiral', at: 0.6, shift: /femur/.test(f.injury) ? 9 : 0.6, gap: /femur/.test(f.injury) ? -4 : 1, angle: /femur/.test(f.injury) ? 8 : 0 }} /></XrayFrame>;
  if (/corner/.test(f.injury)) return <XrayFrame w={180} h={170} title={t} marker="" className="mx-auto h-auto w-full max-w-[210px]"><Soft d="M40,0 C40,60 46,120 52,170 H130 C136,120 140,60 140,0Z" k={0.3} /><LongBone shape={{ len: 122, shaft: 10, prox: 22, dist: 19 }} x={90} y={4} /><path d="M69,128 q6,8 16,7 M111,128 q-6,8 -16,7" stroke="#f2f5f8" strokeWidth={3} fill="none" /><ellipse cx={90} cy={150} rx={17} ry={8} fill="#aeb8c1" opacity={0.5} />{show && <path d="M36,146 L64,132 M144,146 L116,132" stroke="#ffd166" strokeWidth={2} />}</XrayFrame>;
  if (/rib/.test(f.injury)) return <ChestFilm finding="normal" child title={t}><g fill="#e8edf2">{[[112, 96], [112, 114]].map(([x, y]) => <ellipse key={y} cx={x} cy={y} rx={7} ry={6} />)}</g>{show && <path d="M60,116 L100,106" stroke="#ffd166" strokeWidth={2} />}</ChestFilm>;
  if (/clavicle/.test(f.injury)) return <XrayFrame w={220} h={120} title={t} marker="" className="mx-auto h-auto w-full max-w-[240px]"><Soft d="M0,30 C60,10 160,10 220,30 V120 H0Z" k={0.3} /><Cortex d="M20,62 C60,40 90,48 112,60 C136,72 170,70 200,50 L203,60 C172,84 136,86 108,72 C88,62 60,54 24,74Z" /><ellipse cx={108} cy={64} rx={20} ry={15} fill="#e8edf2" opacity={0.5} /></XrayFrame>;
  if (/parietal/.test(f.injury)) return <XrayFrame w={200} h={160} title={t} marker="" className="mx-auto h-auto w-full max-w-[220px]"><Soft d="M20,92 C14,30 70,4 116,8 C168,12 190,56 180,96 C172,130 130,142 96,140 C60,140 26,128 20,92Z" k={0.4} /><Cortex d="M28,90 C24,36 74,14 114,16 C160,20 178,58 170,94 C162,124 128,132 96,130 C62,130 32,120 28,90Z" o={0.5} /><path d="M92,34 L104,50 L108,66 L122,80" stroke="#05080a" strokeWidth={2.6} fill="none" /></XrayFrame>;
  if (/Elbow/.test(f.injury)) return <XrayFrame w={180} h={170} title={t} marker="" className="mx-auto h-auto w-full max-w-[210px]"><Soft d="M50,0 C44,60 40,100 50,170 H130 C140,100 136,60 126,0Z" k={0.3} /><LongBone shape={{ len: 100, shaft: 9, prox: 9, dist: 26, capD: 5 }} x={88} y={0} fx={{ kind: 'transverse', at: 0.82, shift: 4, angle: -6, gap: 1 }} /><LongBone shape={{ len: 58, shaft: 7, prox: 15, dist: 7 }} x={78} y={112} /><LongBone shape={{ len: 58, shaft: 6, prox: 10, dist: 6 }} x={110} y={112} /></XrayFrame>;
  const L: Lesion[] = /slate/.test(f.injury) ? [{ k: 'macule', x: 90, y: 70, r: 40, hue: 'blue', s: 0.6, soft: true, irr: 0.3, seed: 3, aspect: 1.5 }, { k: 'macule', x: 170, y: 104, r: 26, hue: 'blue', s: 0.5, soft: true, irr: 0.3, seed: 8 }]
    : /shins/.test(f.injury) ? [{ k: 'purpura', x: 60, y: 60, r: 11, hue: 'violet', s: 0.6, irr: 0.4, seed: 2 }, { k: 'purpura', x: 120, y: 96, r: 14, hue: 'yellow', s: 0.6, irr: 0.4, seed: 5 }, { k: 'purpura', x: 186, y: 54, r: 9, hue: 'violet', s: 0.75, irr: 0.5, seed: 9 }]
      : /parallel/.test(f.injury) ? [0, 1, 2].map((j) => ({ k: 'streak' as const, x: 122, y: 46 + j * 26, r: 56, hue: 'violet' as const, s: 0.8, rot: -8, seed: 4 + j }))
        : /Both feet/.test(f.injury) ? [] : /Scald on face/.test(f.injury) ? [{ k: 'macule', x: 110, y: 60, r: 52, hue: 'red', s: 0.7, irr: 0.7, seed: 6, aspect: 1.2 }, { k: 'macule', x: 122, y: 128, r: 20, hue: 'red', s: 0.45, irr: 0.8, seed: 7 }, { k: 'macule', x: 196, y: 42, r: 8, hue: 'red', s: 0.5, seed: 11 }, { k: 'macule', x: 208, y: 70, r: 5, hue: 'red', s: 0.5, seed: 12 }] : [{ k: 'purpura', x: 120, y: 80, r: 20, hue: 'violet', s: 0.75, irr: 0.35, seed: 5 }];
  if (/frenulum/.test(f.injury)) return <svg viewBox="0 0 200 110" className="mx-auto h-auto w-full max-w-[240px]" role="img" aria-label={t}><title>{t}</title><path d="M10,30 Q100,-14 190,30 Q100,16 10,30Z" fill="hsl(355 45% 52%)" /><path d="M24,34 Q100,12 176,34 L170,64 Q100,48 30,64Z" fill="hsl(355 55% 68%)" /><path d="M30,64 Q100,48 170,64 L166,92 Q100,82 34,92Z" fill="hsl(350 60% 76%)" /><path d="M96,24 L90,46 M104,24 L112,44 M98,62 l4,-8" stroke="hsl(355 70% 38%)" strokeWidth={3} /><ellipse cx={100} cy={52} rx={9} ry={5} fill="hsl(355 75% 34%)" /><text x={100} y={106} textAnchor="middle" fontSize={10} fill="currentColor">under the upper lip</text></svg>;
  return (
    <div className="mx-auto max-w-[260px]"><SkinPatch tone={tone} w={240} h={150} lesions={L} title={t}>
      {/Both feet/.test(f.injury) && <><rect x={0} y={52} width={240} height={98} fill="hsl(355 60% 45%)" opacity={0.55} /><path d="M0,52 H240" stroke="hsl(355 70% 30%)" strokeWidth={2.4} />{show && <text x={8} y={44} fontSize={12} fill="#111">level line, no splash</text>}</>}
    </SkinPatch></div>
  );
}
function FitsOrNot() {
  const q = useQuiz<'yes' | 'no'>(1); const order = useMemo(() => { const R = rng(41); const x = FITS.map((_, i) => i); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }, []);
  const i = order[(q.seed - 1) % order.length]; const f = FITS[i];
  return (
    <Frame id="fits-or-not" title="Does the story fit the injury?" sub="Three questions each time: can a child this age do that, does that force make this mark, and did they come when most parents would?" src={['pd-frac26', 'pd-burn', 'pd-sugar', 'pd-jama25', 'pd-slate']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><InjuryPicture i={i} show={!!q.guess} /><p className="mt-2 text-center text-sm font-medium">{f.injury}</p></div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>{f.age} old.</b> {f.story}</div>
          <Guess q={q} right={f.fits ? 'yes' : 'no'} ask="Your call" options={[{ v: 'yes', l: 'Fits the story' }, { v: 'no', l: 'Needs an evaluation' }]} />
          {q.guess && <><Verdict tone={f.fits ? 'ok' : 'warn'} title={f.fits ? 'Consistent' : 'Needs an evaluation'}>{f.why}</Verdict>{!f.fits && <p className="rounded-xl border p-3 text-sm"><b>What to say: </b>"This injury is unusual at this age. When we see it, we check the whole child and we always call the child protection team. I do this for every family."</p>}<Button onClick={q.next}><Shuffle className="h-4 w-4" /> Next child</Button></>}
          <ToneBar />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5c. work-up ───────────── */
function WorkUp() {
  const [age, setAge] = useState(5); const [inj, setInj] = useState<Injury[]>(['bruise']); const [skin, setSkin] = useState(true); const [big, setBig] = useState(false); const [hb, setHb] = useState(10.8);
  const list = workUp(age, inj); const L: Record<Injury, string> = { bruise: 'Bruise', fracture: 'Fracture', head: 'Head injury or sleepy', burn: 'Burn', mouth: 'Mouth injury' };
  const tag = { image: ['image', BLUE], blood: ['blood', RED], exam: ['exam', GREEN], act: ['act', VIOLET] } as const; const s = pibis(skin, age, big, hb); const applies = age >= 1 && age < 12;
  return (
    <Frame id="work-up" title="What to order, by age and injury" src={['pd-frac26', 'pd-jama25', 'pd-kempe', 'pd-fuss', 'pd-sibs', 'pd-bleed22', 'pd-pibis', 'pd-fl-hot']}>
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-3">
          <Slider label="Age" value={age} min={0} max={72} unit=" months" onChange={setAge} />
          <div><div className="mb-1 text-sm font-medium">What worries you</div><div className="flex flex-wrap gap-1.5">{(Object.keys(L) as Injury[]).map((x) => <Chip key={x} on={inj.includes(x)} onClick={() => setInj(inj.includes(x) ? inj.filter((y) => y !== x) : [...inj, x])}>{L[x]}</Chip>)}</div></div>
          <svg viewBox="0 0 340 74" className="h-auto w-full" role="img" aria-label={`Skeletal survey by age, child is ${age} months`}><title>{`Skeletal survey by age, child is ${age} months`}</title>
            {([[0, 24, RED, 'survey for all'], [24, 60, AMBER, 'consider'], [60, 72, GREEN, 'film']] as [number, number, string, string][]).map(([a, b, c, l]) => <g key={l}><rect x={10 + (a / 72) * 320} y={26} width={((b - a) / 72) * 320 - 2} height={18} rx={3} fill={c} opacity={0.75} /><text x={10 + ((a + b) / 144) * 320} y={39} fontSize={10.5} fontWeight={600} textAnchor="middle" fill="#fff">{l}</text></g>)}
            {[0, 24, 60].map((a) => <text key={a} x={10 + (a / 72) * 320} y={58} fontSize={10} fill="currentColor">{a === 0 ? 'birth' : `${a / 12} y`}</text>)}<path d={`M${10 + (age / 72) * 320},24 l-6,-10 h12Z`} fill="currentColor" />
          </svg>
          <Verdict tone="info" title="Florida: 1-800-962-2873">The hotline answers day and night (TTY 800-955-8771). Web reports (reportabuse.myflfamilies.com) are not for a child in danger now. You give your name; it stays confidential.</Verdict>
        </div>
        <ol className="space-y-1.5" aria-live="polite">{list.length ? list.map((x) => <li key={x.t} className="flex gap-2 rounded-xl border p-2 text-sm"><span className="mt-0.5 h-5 shrink-0 rounded px-1.5 text-xs font-bold leading-5 text-white" style={{ background: tag[x.k][1] }}>{tag[x.k][0]}</span><span className="min-w-0"><b>{x.t}</b><span className="block text-muted-foreground">{x.why}</span></span></li>) : <li className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Pick at least one injury.</li>}</ol>
      </div>
      <details className="mt-4 rounded-xl border p-3"><summary className="cursor-pointer text-sm font-semibold">Well-looking baby with vomiting, fussiness or a spell: scan the head? (Pittsburgh score)</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-3"><Toggle label="Any bruise or skin mark (2)" on={skin} onChange={setSkin} /><Toggle label="Head size over the 85th percentile (1)" on={big} onChange={setBig} /><Slider label="Hemoglobin (under 11.2: 1)" value={hb} min={7} max={16} step={0.1} unit=" g/dL" onChange={setHb} /></div>
        <p className="mt-2 text-sm" aria-live="polite">{applies ? <><b>{s} of 5</b> (age 3 months or more gives 1). {s >= 2 ? 'At 2 or more: image. Sensitivity 93.3% (89.0 to 96.3), specificity 53%.' : 'Under 2: imaging by judgment. About 7 in 100 abnormal scans sit below the cut.'}</> : 'Built for babies of 30 to 364 days, no fever, no injury told. Set the age between 1 and 11 months.'}</p>
      </details>
    </Frame>
  );
}

export const TOOLS_PD: Record<string, () => ReactElement> = {
  'airway-level': () => <AirwayLevel />,
  'croup-dose': () => <CroupDose />,
  'bronchiolitis-course': () => <BronchiolitisCourse />,
  'choking-steps': () => <ChokingSteps />,
  'vomit-by-age': () => <VomitByAge />,
  'rehydrate': () => <Rehydrate />,
  'target-scan': () => <TargetScan />,
  'hip-rule': () => <HipRule />,
  'limp-ages': () => <LimpAges />,
  'hip-probe': () => <HipProbe />,
  'crying-search': () => <CryingSearch />,
  'brue-path': () => <BruePath />,
  'crying-curve': () => <CryingCurve />,
  'ten4-map': () => <Ten4Map />,
  'fits-or-not': () => <FitsOrNot />,
  'work-up': () => <WorkUp />,
};
